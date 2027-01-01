from django.urls import reverse
from django.utils.translation import gettext_lazy as _
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient, APITestCase

from conquiztador.mixins import TestMixin

from ..models import User


class UserDetailTestCase(APITestCase, TestMixin):
    def setUp(self):
        self.user = self.create_user()

        token, created = Token.objects.get_or_create(user=self.user)
        self.client = APIClient(HTTP_AUTHORIZATION="Token " + token.key)

        self.client.force_login(self.user)  # Needed for last_login check

    def test_get(self):
        url = reverse("user-detail", args=[self.user.pk])
        response = self.client.get(url, format="json")

        # Assert status code is correct
        self.assertEqual(response.status_code, 200)

        # Assert correct data is returned
        expected_response = {
            "url": response.wsgi_request.build_absolute_uri(
                reverse("user-detail", args=[self.user.pk])
            ),
            "email": self.user.email,
            "username": None,
            "last_login": self.user.last_login.astimezone().isoformat(),
            "date_joined": self.user.date_joined.astimezone().isoformat(),
        }

        self.assertDictEqual(response.json(), expected_response)

    def test_cannot_get_other_users(self):
        user = self.create_user(email="richard.roe@example.com", password="password")

        url = reverse("user-detail", args=[user.pk])

        response = self.client.get(url, format="json")

        # Assert status code is correct
        self.assertEqual(response.status_code, 404)

        # Assert correct data is returned
        expected_response = {"detail": _("Not found.")}

        self.assertDictEqual(response.json(), expected_response)

    def test_patch(self):
        url = reverse("user-detail", args=[self.user.pk])

        data = {"current_password": "password", "new_password": "new_password"}

        response = self.client.patch(url, data=data, format="json")

        # Assert status code is correct
        self.assertEqual(response.status_code, 200)

        # Assert user is updated
        user = User.objects.get(pk=self.user.pk)
        self.assertNotEqual(user.password, self.user.password)

        # Assert correct data is returned
        expected_response = {
            "url": response.wsgi_request.build_absolute_uri(
                reverse("user-detail", args=[self.user.pk])
            ),
            "email": self.user.email,
            "last_login": self.user.last_login.astimezone().isoformat(),
            "date_joined": self.user.date_joined.astimezone().isoformat(),
        }

        self.assertDictEqual(response.json(), expected_response)

    def test_cannot_patch_other_users(self):
        user = self.create_user(email="richard.roe@example.com", password="password")

        url = reverse("user-detail", args=[user.pk])

        data = {"current_password": "password", "new_password": "new_password"}

        response = self.client.patch(url, data=data, format="json")

        # Assert status code is correct
        self.assertEqual(response.status_code, 404)

        # Assert user is not updated
        retrieved_user = User.objects.get(pk=user.pk)
        self.assertEqual(retrieved_user.password, user.password)

        # Assert correct data is returned
        expected_response = {"detail": _("Not found.")}

        self.assertDictEqual(response.json(), expected_response)

    def test_cannot_patch_with_invalid_current_password(self):
        url = reverse("user-detail", args=[self.user.pk])

        data = {"current_password": "wrong-password", "new_password": "new_password"}

        response = self.client.patch(url, data=data, format="json")

        self.assertEqual(response.status_code, 400)
        self.assertIn("current_password", response.json())
        self.assertEqual(
            response.json()["current_password"], ["Invalid current password"]
        )

    def test_password_change_needs_both_passwords(self):
        url = reverse("user-detail", args=[self.user.pk])

        for sent, missing in [
            ({"new_password": "plovdiv-4000"}, "current_password"),
            ({"current_password": "password"}, "new_password"),
        ]:
            with self.subTest(missing=missing):
                response = self.client.patch(url, data=sent, format="json")

                self.assertEqual(response.status_code, 400)
                self.assertEqual(set(response.json()), {missing})
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("password"))

    def test_rejects_a_weak_new_password(self):
        response = self.client.patch(
            reverse("user-detail", args=[self.user.pk]),
            data={"current_password": "password", "new_password": "123"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(set(response.json()), {"new_password"})

    def test_cannot_patch_other_fields(self):
        url = reverse("user-detail", args=[self.user.pk])

        data = {
            "current_password": "password",
            "new_password": "new_password",
            "email": "richard.roe@example.com",
        }

        response = self.client.patch(url, data=data, format="json")

        # Assert status code is correct
        self.assertEqual(response.status_code, 200)

        # Assert user email is not updated
        user = User.objects.get(pk=self.user.pk)
        self.assertEqual(user.email, self.user.email)

        # Assert correct data is returned
        expected_response = {
            "url": response.wsgi_request.build_absolute_uri(
                reverse("user-detail", args=[self.user.pk])
            ),
            "email": self.user.email,
            "last_login": self.user.last_login.astimezone().isoformat(),
            "date_joined": self.user.date_joined.astimezone().isoformat(),
        }

        self.assertDictEqual(response.json(), expected_response)

    def test_delete(self):
        old_user_count = User.objects.count()

        url = reverse("user-detail", args=[self.user.pk])
        response = self.client.delete(
            url, data={"current_password": "password"}, format="json"
        )

        # Assert status code is correct
        self.assertEqual(response.status_code, 204)

        # Assert user is deleted
        new_user_count = User.objects.count()
        self.assertEqual(new_user_count, old_user_count - 1)

        with self.assertRaises(User.DoesNotExist):
            User.objects.get(pk=self.user.pk)

    def test_delete_needs_the_password(self):
        url = reverse("user-detail", args=[self.user.pk])

        for data in ({}, {"current_password": "wrong-password"}):
            response = self.client.delete(url, data=data, format="json")

            self.assertEqual(response.status_code, 400)
            self.assertEqual(set(response.json()), {"current_password"})
        self.assertTrue(User.objects.filter(pk=self.user.pk).exists())

    def test_cannot_delete_other_users(self):
        user = self.create_user(email="richard.roe@example.com", password="password")
        old_user_count = User.objects.count()

        url = reverse("user-detail", args=[user.pk])
        response = self.client.delete(url, format="json")

        # Assert status code is correct
        self.assertEqual(response.status_code, 404)

        # Assert user is not deleted
        new_user_count = User.objects.count()
        self.assertEqual(new_user_count, old_user_count)
