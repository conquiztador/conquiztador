from importlib import import_module

from django.apps import apps
from django.db import connection
from django.test import TestCase

from conquiztador.mixins import TestMixin

from ..models import User

migration = import_module("conquiztador.contrib.users.migrations.0004_lowercase_emails")


class LowercaseEmailsTestCase(TestCase, TestMixin):
    def store_raw(self, user, email):
        with connection.cursor() as cursor:
            cursor.execute(
                "UPDATE users_user SET email = %s WHERE id = %s", [email, user.pk]
            )

    def test_lowercases_existing_emails(self):
        user = self.create_user(email="ivan@example.com")
        self.store_raw(user, "Ivan@example.com")

        migration.lowercase_emails(apps, None)

        self.assertEqual(User.objects.get(pk=user.pk).email, "ivan@example.com")

    def test_stops_when_accounts_differ_only_by_case(self):
        first = self.create_user(email="ivan@example.com")
        second = self.create_user(email="other@example.com")
        self.store_raw(second, "Ivan@example.com")

        with self.assertRaisesMessage(RuntimeError, str([first.pk, second.pk])):
            migration.lowercase_emails(apps, None)
