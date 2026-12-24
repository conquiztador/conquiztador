from django.urls import reverse
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient, APITestCase

from conquiztador.mixins import TestMixin

from ..models import User


class UserListTestCase(APITestCase, TestMixin):
    def test_get(self):
        url = reverse("user-list")

        user = self.create_user()

        # Creating another user to make sure the currently logged in user cannot see others
        self.create_user(email="richard.roe@example.com", password="password")

        token, created = Token.objects.get_or_create(user=user)
        self.client = APIClient(HTTP_AUTHORIZATION="Token " + token.key)

        self.client.force_login(user)  # Needed for last_login check

        response = self.client.get(url, format="json")

        # Assert status code is correct
        self.assertEqual(response.status_code, 200)

        # Assert correct data is returned
        expected_response = {
            "count": 1,
            "next": None,
            "previous": None,
            "results": [
                {
                    "url": response.wsgi_request.build_absolute_uri(
                        reverse("user-detail", args=[user.pk])
                    ),
                    "email": user.email,
                    "username": None,
                    "last_login": user.last_login.astimezone().isoformat(),
                    "date_joined": user.date_joined.astimezone().isoformat(),
                }
            ],
        }

        self.assertDictEqual(response.json(), expected_response)

    def test_post(self):
        url = reverse("user-list")

        data = {"email": "john.doe@example.com", "password": "plovdiv-4000"}

        response = self.client.post(url, data=data, format="json")

        # Assert status code is correct
        self.assertEqual(response.status_code, 201)

        # Assert correct data is returned
        user = User.objects.order_by("pk").last()

        expected_response = {
            "url": response.wsgi_request.build_absolute_uri(
                reverse("user-detail", args=[user.pk])
            ),
            "email": user.email,
            "username": None,
            "last_login": None,
            "date_joined": user.date_joined.astimezone().isoformat(),
        }

        self.assertDictEqual(response.json(), expected_response)

    def test_post_with_username(self):
        url = reverse("user-list")
        data = {"email": "jane@example.com", "username": "Jane", "password": "plovdiv-4000"}

        response = self.client.post(url, data=data, format="json")

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()["username"], "Jane")
        self.assertEqual(User.objects.get(email="jane@example.com").display_name, "Jane")

        # Usernames are unique.
        data = {"email": "other@example.com", "username": "Jane", "password": "plovdiv-4000"}
        response = self.client.post(url, data=data, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertIn("username", response.json())

    def test_post_blank_username_is_stored_as_null(self):
        url = reverse("user-list")
        for email in ("a@example.com", "b@example.com"):
            data = {"email": email, "username": "", "password": "plovdiv-4000"}
            response = self.client.post(url, data=data, format="json")
            self.assertEqual(response.status_code, 201)
        self.assertEqual(User.objects.filter(username__isnull=True).count(), 2)

    def test_obtain_token_requires_valid_credentials(self):
        url = "/api/token/"

        response = self.client.post(
            url,
            data={"email": "john.doe@example.com", "password": "wrong-password"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("non_field_errors", response.json())
        self.assertEqual(
            response.json()["non_field_errors"],
            ["Unable to log in with provided credentials."],
        )
