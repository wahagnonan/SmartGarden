import json
import logging
from django.conf import settings
from django.core.management.base import BaseCommand
import paho.mqtt.client as mqtt

from apps.greenhouses.mqtt import process_message, get_mqtt_client

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = "Listen MQTT messages and save sensor readings"

    def handle(self, *args, **options):
        self.stdout.write(self.style.SUCCESS(
            f"Connecting to MQTT broker at {settings.MQTT_BROKER_HOST}:{settings.MQTT_BROKER_PORT}..."
        ))

        topic = f"{settings.MQTT_TOPIC_PREFIX}/devices/+/data"
        client = get_mqtt_client()

        def on_connect(client, userdata, flags, reason_code, properties):
            self.stdout.write(self.style.SUCCESS("Connected to MQTT broker"))
            client.subscribe(topic)
            self.stdout.write(f"Subscribed to {topic}")

        def on_message(client, userdata, message):
            try:
                payload = json.loads(message.payload.decode("utf-8"))
            except json.JSONDecodeError:
                self.stderr.write("Invalid JSON payload")
                return

            try:
                process_message(payload)
            except Exception as exc:
                self.stderr.write(f"Error processing message: {exc}")

        client.on_connect = on_connect
        client.on_message = on_message

        client.connect(settings.MQTT_BROKER_HOST, settings.MQTT_BROKER_PORT, 60)
        client.loop_forever()
