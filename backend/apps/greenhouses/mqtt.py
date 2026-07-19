import json
import logging
from datetime import timedelta

from django.conf import settings
from django.utils import timezone

from .models import AutomationRule, SensorDevice, SensorReading


logger = logging.getLogger(__name__)
_client = None


def _get_mqtt_module():
    try:
        import paho.mqtt.client as mqtt
        return mqtt
    except ImportError:
        logger.warning("paho-mqtt is not installed. MQTT features will be unavailable.")
        return None


def get_mqtt_client():
    global _client
    mqtt_module = _get_mqtt_module()
    if mqtt_module is None:
        return None
    if _client is None:
        _client = mqtt_module.Client(
            mqtt_module.CallbackAPIVersion.VERSION2,
            client_id='smartgarden-backend',
        )
    return _client


def publish_command(device_id: str, action: str, reason: str = ''):
    client = get_mqtt_client()
    if client is None:
        logger.warning('MQTT client unavailable, cannot publish command')
        return
    mqtt_module = _get_mqtt_module()
    topic = f'{settings.MQTT_TOPIC_PREFIX}/devices/{device_id}/commands'
    payload = json.dumps({
        'action': action,
        'reason': reason,
        'timestamp': timezone.now().isoformat(),
    })
    result = client.publish(topic, payload, qos=1)
    if mqtt_module and result.rc != mqtt_module.MQTT_ERR_SUCCESS:
        logger.error('Failed to publish command %s to %s', action, topic)


def check_automation_rules(reading: SensorReading):
    rules = AutomationRule.objects.filter(
        greenhouse=reading.greenhouse,
        is_active=True,
    )

    operations = {
        '<': lambda value, threshold: value < threshold,
        '<=': lambda value, threshold: value <= threshold,
        '>': lambda value, threshold: value > threshold,
        '>=': lambda value, threshold: value >= threshold,
        '==': lambda value, threshold: value == threshold,
    }

    for rule in rules:
        metric_value = getattr(reading, rule.metric, None)
        if metric_value is None:
            metric_value = reading.raw_payload.get(rule.metric)
        if metric_value is None or not operations[rule.operator](
            metric_value,
            rule.threshold,
        ):
            continue

        now = timezone.now()
        if (
            rule.last_triggered_at
            and now - rule.last_triggered_at
            < timedelta(seconds=rule.cooldown_seconds)
        ):
            continue

        AutomationRule.objects.filter(id=rule.id).update(
            last_triggered_at=now,
        )
        publish_command(
            reading.device.device_id,
            rule.action,
            f'{rule.metric}_{rule.operator}_{rule.threshold}',
        )


def _optional_bool(value):
    if value is None or isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return bool(value)
    if isinstance(value, str):
        normalized = value.strip().lower()
        if normalized in {'1', 'true', 'yes', 'on'}:
            return True
        if normalized in {'0', 'false', 'no', 'off'}:
            return False
    raise ValueError('gas_state must be a boolean value')


def process_message(payload: dict):
    try:
        device_id = payload.get('device_id')
        if not device_id:
            logger.warning('Missing device_id in payload')
            return None

        try:
            device = SensorDevice.objects.select_related('greenhouse').get(
                device_id=device_id,
                is_active=True,
                greenhouse__is_active=True,
            )
        except SensorDevice.DoesNotExist:
            logger.warning('Unknown device_id: %s', device_id)
            return None

        gas_state = None
        try:
            gas_state = _optional_bool(payload.get('gas_state'))
        except (ValueError, TypeError) as e:
            logger.warning('Invalid gas_state in payload from %s: %s', device_id, e)

        reading = SensorReading.objects.create(
            greenhouse=device.greenhouse,
            device=device,
            temperature=payload.get('temperature'),
            ph=payload.get('ph'),
            humidity=payload.get('humidity'),
            soil_humidity=payload.get('soil_humidity'),
            luminosity=payload.get('luminosity'),
            gas_state=gas_state,
            water_level=payload.get('water_level'),
            raw_payload=payload,
        )

        device.last_seen_at = timezone.now()
        device.save(update_fields=['last_seen_at', 'updated_at'])
        check_automation_rules(reading)
        return reading

    except Exception as e:
        logger.exception('Unhandled error processing MQTT message: %s', e)
        return None
