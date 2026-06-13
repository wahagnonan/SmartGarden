import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name='Greenhouse',
            fields=[
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('is_active', models.BooleanField(default=True)),
                (
                    'id',
                    models.UUIDField(
                        default=uuid.uuid4,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ('name', models.CharField(max_length=120)),
                (
                    'location',
                    models.CharField(blank=True, default='', max_length=255),
                ),
                ('description', models.TextField(blank=True, default='')),
                (
                    'pairing_code',
                    models.CharField(
                        editable=False,
                        max_length=32,
                        unique=True,
                    ),
                ),
                (
                    'owner',
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='greenhouses',
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={'ordering': ['-created_at']},
        ),
        migrations.AddConstraint(
            model_name='greenhouse',
            constraint=models.UniqueConstraint(
                fields=('owner', 'name'),
                name='unique_greenhouse_name_per_owner',
            ),
        ),
        migrations.CreateModel(
            name='SensorDevice',
            fields=[
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('is_active', models.BooleanField(default=True)),
                (
                    'id',
                    models.UUIDField(
                        default=uuid.uuid4,
                        editable=False,
                        primary_key=True,
                        serialize=False,
                    ),
                ),
                ('device_id', models.CharField(max_length=100, unique=True)),
                (
                    'sensor_type',
                    models.CharField(
                        choices=[
                            ('multi_sensor', 'Multi Sensor'),
                            ('temperature', 'Temperature'),
                            ('ph', 'PH'),
                            ('humidity', 'Humidity'),
                            ('soil_humidity', 'Soil Humidity'),
                            ('luminosity', 'Luminosity'),
                            ('gas', 'Gas'),
                            ('water_level', 'Water Level'),
                        ],
                        default='multi_sensor',
                        max_length=50,
                    ),
                ),
                ('last_seen_at', models.DateTimeField(blank=True, null=True)),
                (
                    'greenhouse',
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='sensors',
                        to='greenhouses.greenhouse',
                    ),
                ),
            ],
        ),
        migrations.CreateModel(
            name='SensorReading',
            fields=[
                (
                    'id',
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name='ID',
                    ),
                ),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('temperature', models.FloatField(blank=True, null=True)),
                ('ph', models.FloatField(blank=True, null=True)),
                ('humidity', models.FloatField(blank=True, null=True)),
                ('soil_humidity', models.FloatField(blank=True, null=True)),
                ('luminosity', models.FloatField(blank=True, null=True)),
                ('gas_state', models.BooleanField(blank=True, null=True)),
                ('water_level', models.FloatField(blank=True, null=True)),
                ('raw_payload', models.JSONField(default=dict)),
                (
                    'device',
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='readings',
                        to='greenhouses.sensordevice',
                    ),
                ),
                (
                    'greenhouse',
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='readings',
                        to='greenhouses.greenhouse',
                    ),
                ),
            ],
            options={'ordering': ['-created_at']},
        ),
        migrations.CreateModel(
            name='AutomationRule',
            fields=[
                (
                    'id',
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name='ID',
                    ),
                ),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('is_active', models.BooleanField(default=True)),
                (
                    'metric',
                    models.CharField(
                        choices=[
                            ('temperature', 'Temperature'),
                            ('ph', 'pH'),
                            ('humidity', 'Air humidity'),
                            ('soil_humidity', 'Soil humidity'),
                            ('luminosity', 'Luminosity'),
                            ('gas_state', 'Gas state'),
                            ('water_level', 'Water level'),
                        ],
                        max_length=50,
                    ),
                ),
                (
                    'operator',
                    models.CharField(
                        choices=[
                            ('<', '<'),
                            ('<=', '<='),
                            ('>', '>'),
                            ('>=', '>='),
                            ('==', '=='),
                        ],
                        max_length=10,
                    ),
                ),
                ('threshold', models.FloatField()),
                (
                    'action',
                    models.CharField(
                        choices=[
                            ('start_pump', 'Start Pump'),
                            ('stop_pump', 'Stop Pump'),
                            ('start_fan', 'Start Fan'),
                            ('stop_fan', 'Stop Fan'),
                            ('turn_light_on', 'Turn Light On'),
                            ('turn_light_off', 'Turn Light Off'),
                            ('send_alert', 'Send Alert'),
                        ],
                        max_length=50,
                    ),
                ),
                ('cooldown_seconds', models.PositiveIntegerField(default=300)),
                (
                    'last_triggered_at',
                    models.DateTimeField(blank=True, null=True),
                ),
                (
                    'greenhouse',
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name='automation_rules',
                        to='greenhouses.greenhouse',
                    ),
                ),
            ],
        ),
    ]
