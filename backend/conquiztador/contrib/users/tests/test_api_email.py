import re

from django.core import mail
from django.core.cache import cache
from django.urls import reverse
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from conquiztador.mixins import TestMixin

from ..models import User

EMAIL = "ivan@example.com"
GOOD = "plovdiv-4000"
NEW = "veliko-tarnovo-5000"


class EmailTestCase(APITestCase, TestMixin):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)

    def post(self, url, **data):
        return self.client.post(url, data=data, format="json")

    def register(self, **extra):
        return self.post(reverse("user-list"), email=EMAIL, password=GOOD, **extra)

    def login(self, password=GOOD):
        return self.post("/api/token/", email=EMAIL, password=password)

    def link(self, kind):
        """The uid and token from the last email."""
        body = mail.outbox[-1].body
        uid, token = re.search(rf"/#{kind}=([^/]+)/(\S+)", body).groups()
        return {"uid": uid, "token": token}


class ConfirmationTestCase(EmailTestCase):
    def test_registration_sends_a_link_that_allows_logging_in(self):
        self.assertEqual(self.register().status_code, 201)
        self.assertEqual(mail.outbox[0].to, [EMAIL])
        self.assertIn("Confirm", mail.outbox[0].subject)

        refused = self.login()
        self.assertEqual(refused.status_code, 400)
        self.assertIn("email_unconfirmed", refused.json())

        link = self.link("confirm")
        self.assertEqual(self.post("/api/confirm-email/", **link).status_code, 204)
        self.assertEqual(self.login().status_code, 200)
        # A link works once.
        self.assertEqual(self.post("/api/confirm-email/", **link).status_code, 400)

    def test_the_email_follows_the_language(self):
        self.register(language="bg")

        self.assertIn("Потвърдете", mail.outbox[0].subject)

    def test_logging_in_sends_the_link_again_but_not_too_often(self):
        self.register()
        self.login()
        self.assertEqual(len(mail.outbox), 1)

        cache.clear()
        self.login()
        self.assertEqual(len(mail.outbox), 2)

    def test_a_wrong_password_learns_nothing(self):
        self.register()
        cache.clear()

        response = self.login("wrong")

        self.assertEqual(set(response.json()), {"non_field_errors"})
        self.assertEqual(len(mail.outbox), 1)

    def test_rejects_a_bad_link(self):
        self.register()
        for link in (
            {"uid": "!!", "token": "x"},
            {"uid": self.link("confirm")["uid"], "token": "x"},
        ):
            response = self.post("/api/confirm-email/", **link)
            self.assertEqual(response.status_code, 400)
        self.assertFalse(User.objects.get().email_confirmed)


class PasswordResetTestCase(EmailTestCase):
    def request(self, email=EMAIL):
        return self.post("/api/password-reset/", email=email)

    def confirm(self, password=NEW):
        return self.post(
            "/api/password-reset/confirm/", password=password, **self.link("reset")
        )

    def test_sets_a_new_password_and_logs_others_out(self):
        user = self.create_user(email=EMAIL, password=GOOD)
        Token.objects.create(user=user)

        self.assertEqual(self.request("IVAN@example.com").status_code, 204)
        self.assertEqual(self.confirm().status_code, 204)

        self.assertFalse(Token.objects.exists())
        self.assertEqual(self.login(GOOD).status_code, 400)
        self.assertEqual(self.login(NEW).status_code, 200)
        self.assertEqual(self.confirm().status_code, 400)

    def test_confirms_an_unconfirmed_address(self):
        self.register()
        self.request()
        self.confirm()

        self.assertEqual(self.login(NEW).status_code, 200)

    def test_rejects_a_weak_password(self):
        self.create_user(email=EMAIL, password=GOOD)
        self.request()

        response = self.confirm("123")

        self.assertEqual(set(response.json()), {"password"})
        self.assertEqual(self.login(GOOD).status_code, 200)

    def test_answers_the_same_without_an_account(self):
        self.create_user(email="off@example.com", is_active=False)

        for email in (EMAIL, "off@example.com"):
            self.assertEqual(self.request(email).status_code, 204)
        self.assertEqual(mail.outbox, [])
