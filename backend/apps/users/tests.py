import json
from django.test import TestCase
from django.urls import reverse
from django.contrib.auth.models import User
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken


class AuthTestBase(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.register_url = reverse("auth_register")
        self.token_url = reverse("token_obtain_pair")
        self.refresh_url = reverse("token_refresh")
        self.logout_url = reverse("auth_logout")
        self.me_url = reverse("user_detail")

        self.user_data = {
            "username": "testuser",
            "email": "test@example.com",
            "password": "TestPass123!",
        }

    def _register(self, **overrides):
        data = {**self.user_data, "password2": self.user_data["password"], **overrides}
        return self.client.post(self.register_url, data, format="json")

    def _login(self, username=None, password=None):
        data = {
            "username": username or self.user_data["username"],
            "password": password or self.user_data["password"],
        }
        return self.client.post(self.token_url, data, format="json")

    def _get_cookie(self, response, name="sg_refresh_token"):
        return response.cookies.get(name)


class RegistrationTest(AuthTestBase):
    def test_register_success(self):
        response = self._register()
        self.assertEqual(response.status_code, 201)
        self.assertIn("user", response.data)
        self.assertEqual(response.data["user"]["username"], "testuser")
        self.assertEqual(response.data["user"]["email"], "test@example.com")
        self.assertIn("message", response.data)
        self.assertTrue(User.objects.filter(username="testuser").exists())

    def test_register_duplicate_username(self):
        self._register()
        response = self._register()
        self.assertEqual(response.status_code, 400)

    def test_register_missing_password(self):
        response = self._register(password="", password2="")
        self.assertEqual(response.status_code, 400)

    def test_register_password_mismatch(self):
        data = {**self.user_data, "password2": "different"}
        response = self.client.post(self.register_url, data, format="json")
        self.assertEqual(response.status_code, 400)


class LoginTest(AuthTestBase):
    def test_login_success(self):
        self._register()
        response = self._login()
        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("user", response.data)
        cookie = self._get_cookie(response)
        self.assertIsNotNone(cookie)
        self.assertTrue(cookie.value)

    def test_login_wrong_password(self):
        self._register()
        response = self._login(password="wrong")
        self.assertEqual(response.status_code, 401)

    def test_login_nonexistent_user(self):
        response = self._login()
        self.assertEqual(response.status_code, 401)

    def test_login_returns_user_data(self):
        self._register()
        response = self._login()
        self.assertEqual(response.data["user"]["username"], "testuser")
        self.assertEqual(response.data["user"]["email"], "test@example.com")


class TokenRefreshTest(AuthTestBase):
    def test_refresh_success(self):
        self._register()
        login_resp = self._login()
        refresh_token = login_resp.cookies["sg_refresh_token"].value

        self.client.cookies["sg_refresh_token"] = refresh_token
        response = self.client.post(self.refresh_url, format="json")

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)

    def test_refresh_no_cookie(self):
        self.client.cookies.clear()
        response = self.client.post(self.refresh_url, format="json")
        self.assertEqual(response.status_code, 401)

    def test_refresh_invalid_token(self):
        self.client.cookies["sg_refresh_token"] = "invalid-token"
        response = self.client.post(self.refresh_url, format="json")
        self.assertEqual(response.status_code, 401)
        self.assertEqual(response.cookies["sg_refresh_token"].value, "")

    def test_refresh_sets_new_cookie(self):
        self._register()
        login_resp = self._login()
        old_refresh = login_resp.cookies["sg_refresh_token"].value

        self.client.cookies["sg_refresh_token"] = old_refresh
        response = self.client.post(self.refresh_url, format="json")

        new_cookie = response.cookies.get("sg_refresh_token")
        self.assertIsNotNone(new_cookie)
        self.assertTrue(new_cookie.value)
        self.assertNotEqual(new_cookie.value, old_refresh)

    def test_refresh_blacklisted_token_fails(self):
        self._register()
        login_resp = self._login()
        old_refresh = login_resp.cookies["sg_refresh_token"].value

        self.client.cookies["sg_refresh_token"] = old_refresh
        resp1 = self.client.post(self.refresh_url, format="json")
        self.assertEqual(resp1.status_code, 200)

        self.client.cookies["sg_refresh_token"] = old_refresh
        resp2 = self.client.post(self.refresh_url, format="json")
        self.assertEqual(resp2.status_code, 401)


class CurrentUserTest(AuthTestBase):
    def test_get_user_authenticated(self):
        self._register()
        login_resp = self._login()
        access = login_resp.data["access"]

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        response = self.client.get(self.me_url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["username"], "testuser")
        self.assertEqual(response.data["email"], "test@example.com")

    def test_get_user_unauthenticated(self):
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, 401)

    def test_get_user_wrong_token(self):
        self.client.credentials(HTTP_AUTHORIZATION="Bearer invalid-token")
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, 401)


class LogoutTest(AuthTestBase):
    def test_logout_success(self):
        self._register()
        login_resp = self._login()
        access = login_resp.data["access"]
        refresh = login_resp.cookies["sg_refresh_token"].value

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        self.client.cookies["sg_refresh_token"] = refresh
        response = self.client.post(self.logout_url, format="json")

        self.assertEqual(response.status_code, 200)

        self.client.cookies["sg_refresh_token"] = refresh
        refresh_resp = self.client.post(self.refresh_url, format="json")
        self.assertEqual(refresh_resp.status_code, 401)

    def test_logout_without_access_token_still_revokes_refresh(self):
        self._register()
        login_resp = self._login()
        refresh = login_resp.cookies["sg_refresh_token"].value

        self.client.cookies["sg_refresh_token"] = refresh
        response = self.client.post(self.logout_url, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.cookies["sg_refresh_token"].value, "")

        self.client.cookies["sg_refresh_token"] = refresh
        refresh_resp = self.client.post(self.refresh_url, format="json")
        self.assertEqual(refresh_resp.status_code, 401)
