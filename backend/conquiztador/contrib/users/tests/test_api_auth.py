from django.core.cache import cache
from django.urls import reverse
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from conquiztador.mixins import TestMixin

from ..backends import MAX_FAILED_LOGINS
from ..models import User

GOOD = "plovdiv-4000"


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
            data={"email": "new@example.com", "password": GOOD},
            format="json",
        )

        self.assertEqual(response.status_code, 201)

    def test_rejects_a_taken_email(self):
        self.create_user(email="taken@example.com")

        response = self.client.post(
            reverse("user-list"),
            data={"email": "taken@example.com", "password": GOOD},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("email", response.json())

    def test_rejects_a_taken_username(self):
        self.create_user(email="a@example.com", username="ivan")

        response = self.client.post(
            reverse("user-list"),
            data={"email": "b@example.com", "password": GOOD, "username": "ivan"},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertIn("username", response.json())

    def test_stores_a_hashed_password(self):
        self.client.post(
            reverse("user-list"),
            data={"email": "new@example.com", "password": GOOD},
            format="json",
        )

        user = User.objects.get(email="new@example.com")
        self.assertNotEqual(user.password, GOOD)
        self.assertTrue(user.check_password(GOOD))

    def test_rejects_weak_passwords(self):
        for password in ("1", "password", "8301746592", "ivan.petrov"):
            with self.subTest(password=password):
                response = self.client.post(
                    reverse("user-list"),
                    data={"email": "ivan.petrov@example.com", "password": password},
                    format="json",
                )

                self.assertEqual(response.status_code, 400)
                self.assertEqual(set(response.json()), {"password"})
        self.assertEqual(User.objects.count(), 0)

    def test_email_case_does_not_matter(self):
        response = self.client.post(
            reverse("user-list"),
            data={"email": "Ivan@Example.com", "password": GOOD},
            format="json",
        )
        self.assertEqual(response.json()["email"], "ivan@example.com")

        again = self.client.post(
            reverse("user-list"),
            data={"email": "IVAN@example.com", "password": GOOD},
            format="json",
        )
        self.assertEqual(again.status_code, 400)
        self.assertIn("email", again.json())

        User.objects.update(email_confirmed=True)
        login = self.client.post(
            "/api/token/",
            data={"email": "iVan@example.com", "password": GOOD},
            format="json",
        )
        self.assertEqual(login.status_code, 200)


class LoginLimitTestCase(APITestCase, TestMixin):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        self.create_user(email="ivan@example.com", password=GOOD, is_staff=True)

    def login(self, password, email="ivan@example.com"):
        return self.client.post(
            "/api/token/", data={"email": email, "password": password}, format="json"
        ).status_code

    def test_blocks_the_account_after_too_many_wrong_passwords(self):
        for i in range(MAX_FAILED_LOGINS):
            email = "ivan@example.com" if i % 2 else " IVAN@example.com"
            self.assertEqual(self.login("wrong", email), 400)

        self.assertEqual(self.login("wrong"), 429)
        self.assertEqual(self.login(GOOD), 429)

        # The admin login shares the limit; other accounts aren't affected.
        self.client.post(
            reverse("admin:login"), {"username": "ivan@example.com", "password": GOOD}
        )
        self.assertNotIn("_auth_user_id", self.client.session)
        self.assertEqual(self.login("wrong", "maria@example.com"), 400)

    def test_a_successful_login_starts_the_count_again(self):
        for _ in range(2):
            for _ in range(MAX_FAILED_LOGINS - 1):
                self.assertEqual(self.login("wrong"), 400)
            self.assertEqual(self.login(GOOD), 200)
