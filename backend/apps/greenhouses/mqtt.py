import json
import logging
from datetime import timedelta
from django.conf import settings
from django.utils import timezone
import paho.mqtt.client as mqtt

from apps.greenhouses.models import SensorDevice, SensorReading, AutomationRule

logger = logging.getLogger(__name__)

_client = None


def get_mqtt_client() -> mqtt.Client:
    global _client
    if _client is not None:
        return _client

    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="smartgarden-backend")
    _client = client
    return client


def publish_command(device_id: str, action: str, reason: str = ""):
    client = get_mqtt_client()
    topic = f"{settings.MQTT_TOPIC_PREFIX}/devices/{device_id}/commands"
    payload = json.dumps({"action": action, "reason": reason, "timestamp": timezone.now().isoformat()})
    try:
        client.publish(topic, payload, qos=1)
        logger.info("Published command %s to %s", action, topic)
    except Exception as exc:
        logger.error("Failed to publish command: %s", exc)


def check_automation_rules(reading: SensorReading):
    rules = AutomationRule.objects.filter(
        greenhouse=reading.greenhouse,
        is_active=True,
    )
    value = getattr(reading, reading.device.sensor_type, None)
    if value is None:
        value = getattr(reading, reading.device.sensor_type if reading.device.sensor_type != "multi_sensor" else None, None)

    for rule in rules:
        metric_value = getattr(reading, rule.metric, None)
        if metric_value is None:
            if rule.metric in reading.raw_payload:
                metric_value = reading.raw_payload[rule.metric]
        if metric_value is None:
            continue

        triggered = False
        if rule.operator == "<":
            triggered = metric_value < rule.threshold
        elif rule.operator == "<=":
            triggered = metric_value <= rule.threshold
        elif rule.operator == ">":
            triggered = metric_value > rule.threshold
        elif rule.operator == ">=":
            triggered = metric_value >= rule.threshold
        elif rule.operator == "==":
            triggered = metric_value == rule.threshold

        if triggered:
            now = timezone.now()
            if rule.last_triggered_at and (now - rule.last_triggered_at) < timedelta(seconds=rule.cooldown_seconds):
                logger.info(
                    "Rule %s still in cooldown (%ss)", rule.id, rule.cooldown_seconds,
                )
                continue

            logger.info(
                "Rule triggered: %s %s %s → %s (value=%s)",
                rule.metric, rule.operator, rule.threshold, rule.action, metric_value,
            )

            AutomationRule.objects.filter(id=rule.id).update(last_triggered_at=now)
            publish_command(reading.device.device_id, rule.action, f"{rule.metric}_{rule.operator}_{rule.threshold}")


def process_message(payload: dict):
    device_id = payload.get("device_id")
    if not device_id:
        logger.warning("Missing device_id in payload")
        return

    try:
        device = SensorDevice.objects.select_related("greenhouse").get(
            device_id=device_id, is_active=True
        )
    except SensorDevice.DoesNotExist:
        logger.warning("Unknown device_id: %s", device_id)
        return

    reading = SensorReading.objects.create(
        greenhouse=device.greenhouse,
        device=device,
        temperature=payload.get("temperature"),
        ph=payload.get("ph"),
        humidity=payload.get("humidity"),
        soil_humidity=payload.get("soil_humidity"),
        luminosity=payload.get("luminosity"),
        gas_state=bool(payload.get("gas_state")) if payload.get("gas_state") is not None else None,
        water_level=payload.get("water_level"),
        raw_payload=payload,
    )

    device.last_seen_at = timezone.now()
    device.save(update_fields=["last_seen_at"])

    logger.info("Saved reading from %s (greenhouse=%s)", device_id, device.greenhouse.name)

    check_automation_rules(reading)
