from django.urls import reverse
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from conquiztador.mixins import TestMixin

from ..models import User


class TokenTestCase(APITestCase, TestMixin):
    def test_obtain_token_with_valid_credentials(self):
        user = self.create_user(password="secret")

        response = self.client.post(
            "/api/token/",
            data={"email": user.email, "password": "secret"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"token": Token.objects.get(user=user).key})

    def test_obtain_token_refuses_inactive_users(self):
        user = self.create_user(password="secret", is_active=False)

        response = self.client.post(
            "/api/token/",
            data={"email": user.email, "password": "secret"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)

    def test_obtain_token_requires_both_fields(self):
        response = self.client.post("/api/token/", data={}, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertEqual(set(response.json()), {"email", "password"})

    def test_me_requires_login(self):
        self.assertIn(self.client.get(reverse("user-me")).status_code, (401, 403))


class RegistrationTestCase(APITestCase, TestMixin):
    def test_registration_ignores_an_existing_session(self):
        # POST skips authentication, so the request always counts as anonymous.
        self.client.force_login(self.create_user())

        response = self.client.post(
            reverse("user-list"),
            data={"email": "new@example.com", "password": "secret"},
            format="json",
        )

        self.assertEqual(response.status_code, 201)

    def test_rejects_a_taken_email(self):
        self.create_user(email="taken@example.com")

        response = self.client.post(
            reverse("user-list"),
            data={"email": "taken@example.com", "password": "secret"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.json())

    def test_rejects_a_taken_username(self):
        self.create_user(email="a@example.com", username="ivan")

        response = self.client.post(
            reverse("user-list"),
            data={"email": "b@example.com", "password": "secret", "username": "ivan"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("username", response.json())

    def test_stores_a_hashed_password(self):
        self.client.post(
            reverse("user-list"),
            data={"email": "new@example.com", "password": "secret"},
            format="json",
        )

        user = User.objects.get(email="new@example.com")
        self.assertNotEqual(user.password, "secret")
        self.assertTrue(user.check_password("secret"))
