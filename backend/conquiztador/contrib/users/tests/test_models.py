from django.contrib.auth.models import AnonymousUser
from django.test import TestCase
from rest_framework.test import APIRequestFactory

from conquiztador.mixins import TestMixin

from ..models import User
from ..permissions import IsHimself, IsNotAuthenticated


class UserManagerTestCase(TestCase):
    def test_create_user_normalizes_email_and_hashes_password(self):
        user = User.objects.create_user(email="Jane@EXAMPLE.com", password="secret")

        self.assertEqual(user.email, "Jane@example.com")
        self.assertTrue(user.check_password("secret"))
        self.assertNotEqual(user.password, "secret")
        self.assertFalse(user.is_staff)

    def test_create_user_requires_an_email(self):
        with self.assertRaises(ValueError):
            User.objects.create_user(email="", password="secret")

    def test_create_superuser(self):
        user = User.objects.create_superuser(email="root@example.com", password="pw")

        self.assertTrue(user.is_staff)
        self.assertTrue(user.is_superuser)

    def test_create_superuser_refuses_non_staff_flags(self):
        with self.assertRaises(ValueError):
            User.objects.create_superuser(
                email="root@example.com", password="pw", is_staff=False
            )
        with self.assertRaises(ValueError):
            User.objects.create_superuser(
                email="root@example.com", password="pw", is_superuser=False
            )


class UserModelTestCase(TestCase, TestMixin):
    def test_display_name_prefers_the_username(self):
        self.assertEqual(
            self.create_user(email="ivan@example.com", username="Ivo").display_name,
            "Ivo",
        )
        self.assertEqual(
            self.create_user(email="maria@example.com").display_name, "maria"
        )

    def test_str_is_the_email(self):
        self.assertEqual(str(self.create_user()), "john.doe@example.com")

    def test_starts_with_no_points_and_a_uuid(self):
        user = self.create_user()

        self.assertEqual(user.points, 0)
        self.assertIsNotNone(user.uuid)
        self.assertNotEqual(user.uuid, self.create_user(email="x@example.com").uuid)


class PermissionsTestCase(TestCase, TestMixin):
    def setUp(self):
        self.user = self.create_user()
        self.request = APIRequestFactory().get("/")

    def test_is_himself(self):
        self.request.user = self.user
        other = self.create_user(email="other@example.com")

        self.assertTrue(IsHimself().has_object_permission(self.request, None, self.user))
        self.assertFalse(IsHimself().has_object_permission(self.request, None, other))

    def test_is_not_authenticated(self):
        self.request.user = AnonymousUser()
        self.assertTrue(IsNotAuthenticated().has_permission(self.request, None))
        self.request.user = self.user
        self.assertFalse(IsNotAuthenticated().has_permission(self.request, None))
