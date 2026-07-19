from django.conf import settings
from django.db import models


class UserProfile(models.Model):
    LANGUAGES = (
        ('fr', 'Français'),
        ('en', 'English'),
        ('es', 'Español'),
        ('de', 'Deutsch'),
    )

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='profile',
    )
    phone = models.CharField(max_length=30, blank=True, default='')
    company = models.CharField(max_length=120, blank=True, default='')
    avatar = models.URLField(blank=True, default='')
    language = models.CharField(max_length=5, choices=LANGUAGES, default='fr')
    timezone = models.CharField(max_length=60, default='Europe/Paris')
    notifications = models.JSONField(default=dict, blank=True)

    def __str__(self):
        return f'Profil de {self.user.username}'
