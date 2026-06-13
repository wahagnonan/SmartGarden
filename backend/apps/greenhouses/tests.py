from django.contrib.auth.models import User
from django.db import IntegrityError, transaction
from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from .models import AutomationRule, Greenhouse, SensorDevice, SensorReading


class GreenhouseApiTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='owner',
            password='TestPass123!',
        )
        self.other_user = User.objects.create_user(
            username='other',
            password='TestPass123!',
        )
        self.greenhouse = Greenhouse.objects.create(
            owner=self.user,
            name='Main greenhouse',
            location='Back garden',
        )
        self.other_greenhouse = Greenhouse.objects.create(
            owner=self.other_user,
            name='Private greenhouse',
        )
        self.client.force_authenticate(self.user)

    def test_list_only_returns_owned_greenhouses(self):
        response = self.client.get(reverse('greenhouse-list'))

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['id'], str(self.greenhouse.id))

    def test_create_assigns_authenticated_owner(self):
        response = self.client.post(
            reverse('greenhouse-list'),
            {
                'name': 'Second greenhouse',
                'location': 'North field',
                'description': 'Seedlings',
            },
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        created = Greenhouse.objects.get(id=response.data['id'])
        self.assertEqual(created.owner, self.user)
        self.assertTrue(created.pairing_code.startswith('SG-'))

    def test_detail_cannot_access_another_users_greenhouse(self):
        response = self.client.get(
            reverse(
                'greenhouse-detail',
                kwargs={'pk': self.other_greenhouse.id},
            ),
        )

        self.assertEqual(response.status_code, 404)

    def test_greenhouse_name_is_unique_per_owner(self):
        with self.assertRaises(IntegrityError), transaction.atomic():
            Greenhouse.objects.create(owner=self.user, name=self.greenhouse.name)

        duplicate_for_other_user = Greenhouse.objects.create(
            owner=self.other_user,
            name=self.greenhouse.name,
        )
        self.assertIsNotNone(duplicate_for_other_user.id)


class DeviceAndReadingApiTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='owner',
            password='TestPass123!',
        )
        self.other_user = User.objects.create_user(
            username='other',
            password='TestPass123!',
        )
        self.greenhouse = Greenhouse.objects.create(
            owner=self.user,
            name='Main greenhouse',
        )
        self.second_greenhouse = Greenhouse.objects.create(
            owner=self.user,
            name='Second greenhouse',
        )
        self.other_greenhouse = Greenhouse.objects.create(
            owner=self.other_user,
            name='Other greenhouse',
        )
        self.device = SensorDevice.objects.create(
            greenhouse=self.greenhouse,
            device_id='esp32-001',
        )
        self.other_device = SensorDevice.objects.create(
            greenhouse=self.other_greenhouse,
            device_id='esp32-private',
        )
        self.client.force_authenticate(self.user)

    def test_pair_device_requires_owned_pairing_code(self):
        response = self.client.post(
            reverse('pair_device'),
            {
                'pairing_code': self.other_greenhouse.pairing_code,
                'device_id': 'esp32-new',
                'sensor_type': 'temperature',
            },
            format='json',
        )

        self.assertEqual(response.status_code, 404)

    def test_pair_device_can_move_owned_device(self):
        response = self.client.post(
            reverse('pair_device'),
            {
                'pairing_code': self.second_greenhouse.pairing_code,
                'device_id': self.device.device_id,
                'sensor_type': 'humidity',
            },
            format='json',
        )

        self.assertEqual(response.status_code, 200)
        self.device.refresh_from_db()
        self.assertEqual(self.device.greenhouse, self.second_greenhouse)
        self.assertEqual(self.device.sensor_type, 'humidity')

    def test_devices_are_filtered_by_owner_and_greenhouse(self):
        response = self.client.get(
            reverse('device-list'),
            {'greenhouse_id': str(self.greenhouse.id)},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['device_id'], self.device.device_id)

    def test_latest_returns_one_reading_per_device(self):
        SensorReading.objects.create(
            greenhouse=self.greenhouse,
            device=self.device,
            temperature=20,
        )
        latest = SensorReading.objects.create(
            greenhouse=self.greenhouse,
            device=self.device,
            temperature=24,
        )
        SensorReading.objects.create(
            greenhouse=self.other_greenhouse,
            device=self.other_device,
            temperature=99,
        )

        response = self.client.get(
            reverse('reading-latest'),
            {'greenhouse_id': str(self.greenhouse.id)},
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['id'], latest.id)
        self.assertEqual(response.data[0]['temperature'], 24.0)


class AutomationRuleApiTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='owner',
            password='TestPass123!',
        )
        self.other_user = User.objects.create_user(
            username='other',
            password='TestPass123!',
        )
        self.greenhouse = Greenhouse.objects.create(
            owner=self.user,
            name='Main greenhouse',
        )
        self.other_greenhouse = Greenhouse.objects.create(
            owner=self.other_user,
            name='Other greenhouse',
        )
        self.client.force_authenticate(self.user)

    def test_create_rule_for_owned_greenhouse(self):
        response = self.client.post(
            reverse('rule-list'),
            {
                'greenhouse': str(self.greenhouse.id),
                'metric': 'soil_humidity',
                'operator': '<',
                'threshold': 35,
                'action': 'start_pump',
                'cooldown_seconds': 120,
            },
            format='json',
        )

        self.assertEqual(response.status_code, 201)
        rule = AutomationRule.objects.get(id=response.data['id'])
        self.assertEqual(rule.greenhouse, self.greenhouse)
        self.assertEqual(rule.cooldown_seconds, 120)

    def test_cannot_create_rule_for_another_users_greenhouse(self):
        response = self.client.post(
            reverse('rule-list'),
            {
                'greenhouse': str(self.other_greenhouse.id),
                'metric': 'temperature',
                'operator': '>',
                'threshold': 35,
                'action': 'start_fan',
            },
            format='json',
        )

        self.assertEqual(response.status_code, 400)
        self.assertFalse(AutomationRule.objects.exists())
