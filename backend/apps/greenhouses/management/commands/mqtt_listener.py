import json

from django.conf import settings
from django.core.management.base import BaseCommand

from apps.greenhouses.mqtt import get_mqtt_client, process_message


class Command(BaseCommand):
    help = 'Listen for MQTT messages and save sensor readings'

    def handle(self, *args, **options):
        self.stdout.write(
            f'Connecting to MQTT broker at '
            f'{settings.MQTT_BROKER_HOST}:{settings.MQTT_BROKER_PORT}...',
        )

        topic = f'{settings.MQTT_TOPIC_PREFIX}/devices/+/data'
        client = get_mqtt_client()
        if client is None:
            self.stderr.write(
                self.style.ERROR(
                    'paho-mqtt is not installed. Install it with: pip install paho-mqtt'
                )
            )
            return

        def on_connect(client, userdata, flags, reason_code, properties):
            if reason_code != 0:
                self.stderr.write(f'MQTT connection failed: {reason_code}')
                return
            client.subscribe(topic)
            self.stdout.write(self.style.SUCCESS(f'Subscribed to {topic}'))

        def on_message(client, userdata, message):
            try:
                payload = json.loads(message.payload.decode('utf-8'))
                process_message(payload)
            except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
                self.stderr.write(f'Invalid MQTT payload: {exc}')
            except Exception as exc:
                self.stderr.write(f'Error processing MQTT message: {exc}')

        client.on_connect = on_connect
        client.on_message = on_message
        client.connect(
            settings.MQTT_BROKER_HOST,
            settings.MQTT_BROKER_PORT,
            60,
        )
        client.loop_forever()
