import secrets
import uuid

from django.conf import settings
from django.db import models

from core.models import ActiveModel, TimeStampedModel


class Greenhouse(TimeStampedModel, ActiveModel):
    GREENHOUSE_TYPES = (
        ('tunnel', 'Tunnel'),
        ('glass', 'Verre'),
        ('multi_span', 'Multichapelle'),
        ('dome', 'Dôme'),
        ('vertical', 'Verticale'),
    )
    STATUSES = (
        ('active', 'Active'),
        ('maintenance', 'Maintenance'),
        ('offline', 'Hors ligne'),
        ('setup', 'Configuration'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='greenhouses',
    )
    name = models.CharField(max_length=120)
    greenhouse_type = models.CharField(
        max_length=20,
        choices=GREENHOUSE_TYPES,
        default='tunnel',
    )
    status = models.CharField(
        max_length=20,
        choices=STATUSES,
        default='active',
    )
    surface = models.FloatField(null=True, blank=True, help_text='Surface en m²')
    city = models.CharField(max_length=120, blank=True, default='')
    country = models.CharField(max_length=120, blank=True, default='')
    location = models.CharField(max_length=255, blank=True, default='')
    description = models.TextField(blank=True, default='')
    pairing_code = models.CharField(max_length=32, unique=True, editable=False)
    equipment_states = models.JSONField(default=dict, blank=True, help_text='État des équipements: {"pump": false, "fan": false, "light": false}')
    auto_mode = models.BooleanField(default=True, help_text='Mode automatique')
    temp_min = models.FloatField(null=True, blank=True, default=15.0)
    temp_max = models.FloatField(null=True, blank=True, default=35.0)
    humidity_min = models.FloatField(null=True, blank=True, default=30.0)
    humidity_max = models.FloatField(null=True, blank=True, default=80.0)
    soil_humidity_min = models.FloatField(null=True, blank=True, default=25.0)
    soil_humidity_max = models.FloatField(null=True, blank=True, default=70.0)
    light_hours_per_day = models.FloatField(null=True, blank=True, default=12.0)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['owner', 'name'],
                name='unique_greenhouse_name_per_owner',
            ),
        ]
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.pairing_code:
            self.pairing_code = f'SG-{secrets.token_hex(8).upper()}'
        super().save(*args, **kwargs)

    def __str__(self):
        return f'{self.name} ({self.owner.username})'


class SensorDevice(TimeStampedModel, ActiveModel):
    SENSOR_TYPES = (
        ('multi_sensor', 'Multi Sensor'),
        ('temperature', 'Temperature'),
        ('ph', 'PH'),
        ('humidity', 'Humidity'),
        ('soil_humidity', 'Soil Humidity'),
        ('luminosity', 'Luminosity'),
        ('gas', 'Gas'),
        ('water_level', 'Water Level'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    greenhouse = models.ForeignKey(
        Greenhouse,
        on_delete=models.CASCADE,
        related_name='sensors',
    )
    device_id = models.CharField(max_length=100, unique=True)
    sensor_type = models.CharField(
        max_length=50,
        choices=SENSOR_TYPES,
        default='multi_sensor',
    )
    last_seen_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f'{self.device_id} -> {self.greenhouse.name}'


class SensorReading(TimeStampedModel):
    greenhouse = models.ForeignKey(
        Greenhouse,
        on_delete=models.CASCADE,
        related_name='readings',
    )
    device = models.ForeignKey(
        SensorDevice,
        on_delete=models.CASCADE,
        related_name='readings',
    )
    temperature = models.FloatField(null=True, blank=True)
    ph = models.FloatField(null=True, blank=True)
    humidity = models.FloatField(null=True, blank=True)
    soil_humidity = models.FloatField(null=True, blank=True)
    luminosity = models.FloatField(null=True, blank=True)
    gas_state = models.BooleanField(null=True, blank=True)
    water_level = models.FloatField(null=True, blank=True)
    raw_payload = models.JSONField(default=dict)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f'{self.device.device_id} @ {self.created_at}'

#pas neccessaire pour le moment 

class AutomationRule(TimeStampedModel, ActiveModel):
    METRICS = (
        ('temperature', 'Temperature'),
        ('ph', 'pH'),
        ('humidity', 'Air humidity'),
        ('soil_humidity', 'Soil humidity'),
        ('luminosity', 'Luminosity'),
        ('gas_state', 'Gas state'),
        ('water_level', 'Water level'),
    )
    OPERATORS = (
        ('<', '<'),
        ('<=', '<='),
        ('>', '>'),
        ('>=', '>='),
        ('==', '=='),
    )
    ACTIONS = (
        ('start_pump', 'Start Pump'),
        ('stop_pump', 'Stop Pump'),
        ('start_fan', 'Start Fan'),
        ('stop_fan', 'Stop Fan'),
        ('turn_light_on', 'Turn Light On'),
        ('turn_light_off', 'Turn Light Off'),
        ('send_alert', 'Send Alert'),
    )
    TRIGGER_TYPES = (
        ('sensor_threshold', 'Seuil capteur'),
        ('time_schedule', 'Programmation horaire'),
        ('crop_stage', 'Stade de culture'),
    )
    ACTION_TYPES = (
        ('actuator_control', 'Contrôle actionneur'),
        ('send_alert', 'Envoyer alerte'),
        ('adjust_settings', 'Ajuster consignes'),
    )

    greenhouse = models.ForeignKey(
        Greenhouse,
        on_delete=models.CASCADE,
        related_name='automation_rules',
    )
    name = models.CharField(max_length=200, blank=True, default='')
    description = models.TextField(blank=True, default='')
    metric = models.CharField(max_length=50, choices=METRICS)
    operator = models.CharField(max_length=10, choices=OPERATORS)
    threshold = models.FloatField()
    action = models.CharField(max_length=50, choices=ACTIONS)
    trigger_type = models.CharField(max_length=50, choices=TRIGGER_TYPES, default='sensor_threshold')
    trigger_conditions = models.JSONField(default=dict, blank=True)
    action_type = models.CharField(max_length=50, choices=ACTION_TYPES, default='actuator_control')
    action_config = models.JSONField(default=dict, blank=True)
    cooldown_seconds = models.PositiveIntegerField(default=300)
    trigger_count = models.PositiveIntegerField(default=0)
    last_triggered_at = models.DateTimeField(null=True, blank=True)

    @property
    def cooldown_minutes(self):
        return self.cooldown_seconds // 60

    @cooldown_minutes.setter
    def cooldown_minutes(self, value):
        self.cooldown_seconds = value * 60

    def __str__(self):
        return self.name or f'{self.metric} {self.operator} {self.threshold} -> {self.action}'


class Culture(TimeStampedModel, ActiveModel):
    STATUS_CHOICES = (
        ('planned', 'Planifiée'),
        ('seedling', 'Semis'),
        ('growing', 'Croissance'),
        ('flowering', 'Floraison'),
        ('maturation', 'Maturation'),
        ('harvested', 'Récoltée'),
        ('finished', 'Terminée'),
    )
    CATEGORY_CHOICES = (
        ('legumes', 'Légumes'),
        ('fruits', 'Fruits'),
        ('herbes', 'Herbes aromatiques'),
        ('fleurs', 'Fleurs'),
        ('plants', 'Plants'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    greenhouse = models.ForeignKey(
        Greenhouse,
        on_delete=models.CASCADE,
        related_name='cultures',
    )
    name = models.CharField(max_length=120)
    variety = models.CharField(max_length=120, blank=True, default='')
    category = models.CharField(
        max_length=20,
        choices=CATEGORY_CHOICES,
        default='legumes',
    )
    zone = models.CharField(max_length=50, blank=True, default='')
    quantity = models.PositiveIntegerField(null=True, blank=True)
    health_score = models.IntegerField(null=True, blank=True, help_text='Score de santé 0-100')
    notes = models.TextField(blank=True, default='')
    planted_at = models.DateField(null=True, blank=True)
    estimated_harvest_date = models.DateField(null=True, blank=True)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='planned',
    )

    class Meta:
        ordering = ['estimated_harvest_date', 'name']
        verbose_name = 'Culture'
        verbose_name_plural = 'Cultures'

    def __str__(self):
        return f'{self.name} ({self.get_status_display()})'


class Equipment(TimeStampedModel, ActiveModel):
    EQUIPMENT_TYPES = (
        ('irrigation', 'Arrosage'),
        ('ventilation', 'Ventilation'),
        ('lighting', 'Éclairage'),
        ('heating', 'Chauffage'),
        ('cooling', 'Refroidissement'),
        ('shading', 'Ombrage'),
        ('misting', 'Brumisation'),
    )
    MODES = (
        ('manual', 'Manuel'),
        ('auto', 'Automatique'),
        ('scheduled', 'Programmée'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    greenhouse = models.ForeignKey(
        Greenhouse,
        on_delete=models.CASCADE,
        related_name='equipment',
    )
    name = models.CharField(max_length=120, blank=True, default='')
    equipment_type = models.CharField(max_length=20, choices=EQUIPMENT_TYPES)
    mode = models.CharField(max_length=20, choices=MODES, default='manual')
    intensity = models.PositiveIntegerField(default=0, help_text='Intensité 0-100%')
    is_on = models.BooleanField(default=False)

    class Meta:
        ordering = ['equipment_type', 'name']
        verbose_name = 'Équipement'
        verbose_name_plural = 'Équipements'

    def __str__(self):
        return f'{self.get_equipment_type_display()} - {self.greenhouse.name}'


class EquipmentSchedule(TimeStampedModel):
    DAYS = (
        (0, 'Lundi'),
        (1, 'Mardi'),
        (2, 'Mercredi'),
        (3, 'Jeudi'),
        (4, 'Vendredi'),
        (5, 'Samedi'),
        (6, 'Dimanche'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    equipment = models.ForeignKey(
        Equipment,
        on_delete=models.CASCADE,
        related_name='schedules',
    )
    day_of_week = models.IntegerField(choices=DAYS)
    start_time = models.TimeField()
    end_time = models.TimeField()
    intensity = models.PositiveIntegerField(default=100, help_text='Intensité 0-100%')

    class Meta:
        ordering = ['day_of_week', 'start_time']
        verbose_name = 'Programmation'
        verbose_name_plural = 'Programmations'
        constraints = [
            models.UniqueConstraint(
                fields=['equipment', 'day_of_week', 'start_time'],
                name='unique_schedule_per_equipment',
            ),
        ]

    def __str__(self):
        return f'{self.equipment} {self.get_day_of_week_display()} {self.start_time}-{self.end_time}'


class Alert(TimeStampedModel):
    SEVERITIES = (
        ('info', 'Info'),
        ('attention', 'Attention'),
        ('critical', 'Critique'),
        ('emergency', 'Urgence'),
    )
    ALERT_TYPES = (
        ('temperature', 'Température'),
        ('humidity', 'Humidité'),
        ('soil', 'Sol'),
        ('equipment', 'Équipement'),
        ('battery', 'Batterie'),
        ('connection', 'Connexion'),
    )
    STATUSES = (
        ('active', 'Active'),
        ('in_progress', 'En cours'),
        ('resolved', 'Résolue'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    greenhouse = models.ForeignKey(
        Greenhouse,
        on_delete=models.CASCADE,
        related_name='alerts',
    )
    severity = models.CharField(max_length=20, choices=SEVERITIES, default='info')
    alert_type = models.CharField(max_length=20, choices=ALERT_TYPES)
    title = models.CharField(max_length=200)
    message = models.TextField(blank=True, default='')
    metric = models.CharField(max_length=50, blank=True, default='')
    measured_value = models.FloatField(null=True, blank=True)
    threshold_value = models.FloatField(null=True, blank=True)
    operator = models.CharField(max_length=10, blank=True, default='')
    status = models.CharField(max_length=20, choices=STATUSES, default='active')
    auto_action = models.CharField(max_length=200, blank=True, default='')
    resolved_at = models.DateTimeField(null=True, blank=True)
    resolved_by = models.CharField(max_length=100, blank=True, default='')

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Alerte'
        verbose_name_plural = 'Alertes'

    def __str__(self):
        return f'[{self.get_severity_display()}] {self.title}'


class MaintenanceTicket(TimeStampedModel):
    PRIORITIES = (
        ('low', 'Basse'),
        ('medium', 'Moyenne'),
        ('high', 'Haute'),
        ('emergency', 'Urgence'),
    )
    STATUSES = (
        ('open', 'Ouvert'),
        ('assigned', 'Assigné'),
        ('in_progress', 'En cours'),
        ('resolved', 'Résolu'),
        ('closed', 'Fermé'),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    client = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='maintenance_tickets',
    )
    greenhouse = models.ForeignKey(
        Greenhouse,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='maintenance_tickets',
    )
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default='')
    priority = models.CharField(max_length=20, choices=PRIORITIES, default='medium')
    status = models.CharField(max_length=20, choices=STATUSES, default='open')
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='assigned_tickets',
    )
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Ticket maintenance'
        verbose_name_plural = 'Tickets maintenance'

    def __str__(self):
        return f'[{self.get_priority_display()}] {self.title}'


class PlatformSettings(models.Model):
    site_name = models.CharField(max_length=120, default='SmartGarden')
    support_email = models.EmailField(blank=True, default='')
    max_greenhouses_per_user = models.PositiveIntegerField(default=10)
    max_sensors_per_greenhouse = models.PositiveIntegerField(default=20)
    maintenance_contact = models.CharField(max_length=200, blank=True, default='')
    alert_auto_resolve_hours = models.PositiveIntegerField(default=48)
    enable_registration = models.BooleanField(default=True)
    api_rate_limit = models.PositiveIntegerField(default=100, help_text='Requêtes/min')

    class Meta:
        verbose_name = 'Paramètre plateforme'
        verbose_name_plural = 'Paramètres plateforme'

    def __str__(self):
        return self.site_name
