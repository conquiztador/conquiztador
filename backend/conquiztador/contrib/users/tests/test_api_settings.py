import uuid

from django.core.cache import cache
from django.urls import reverse
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient, APITestCase

from conquiztador.contrib.points.services import award_match_points
from conquiztador.contrib.questions.models import Answer, Question
from conquiztador.mixins import TestMixin

from ..backends import MAX_FAILED_LOGINS
from ..models import User


class SettingsTestCase(APITestCase, TestMixin):
    def setUp(self):
        cache.clear()
        self.addCleanup(cache.clear)
        self.user = self.create_user(email="ivan@example.com")
        self.token = Token.objects.create(user=self.user)
        self.client = APIClient(HTTP_AUTHORIZATION=f"Token {self.token.key}")
        self.me = reverse("user-me")
        self.password = reverse("user-password")


class AvatarTestCase(SettingsTestCase):
    def choose(self, avatar):
        return self.client.patch(self.me, {"avatar": avatar}, format="json")

    def test_chooses_and_removes_an_avatar(self):
        for avatar in ("knight", ""):
            response = self.choose(avatar)

            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.json()["avatar"], avatar)
            self.user.refresh_from_db()
            self.assertEqual(self.user.avatar, avatar)

    def test_only_from_the_preselected_ones(self):
        response = self.choose("https://example.com/me.png")

        self.assertEqual(response.status_code, 400)
        self.assertEqual(set(response.json()), {"avatar"})

    def test_changes_nothing_else(self):
        self.client.patch(
            self.me,
            {"avatar": "owl", "points": 9999, "email": "x@example.com"},
            format="json",
        )

        self.user.refresh_from_db()
        self.assertEqual(
            (self.user.avatar, self.user.points, self.user.email),
            ("owl", 0, "ivan@example.com"),
        )

    def test_an_admin_session_in_the_same_browser_is_ignored(self):
        admin = self.create_user(email="admin@example.com", is_staff=True)
        self.client.force_login(admin)

        self.assertEqual(self.choose("king").status_code, 200)

        admin.refresh_from_db()
        self.user.refresh_from_db()
        self.assertEqual((admin.avatar, self.user.avatar), ("", "king"))

    def test_needs_a_login(self):
        self.client = APIClient()

        self.assertEqual(self.choose("king").status_code, 401)


class ChangePasswordTestCase(SettingsTestCase):
    def change(self, current="password", new="plovdiv-4000"):
        return self.client.put(
            self.password,
            {"current_password": current, "new_password": new},
            format="json",
        )

    def test_changes_the_password_and_ends_other_logins(self):
        response = self.change()

        self.assertEqual(response.status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("plovdiv-4000"))
        self.assertEqual(self.client.get(self.me).status_code, 401)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {response.json()['token']}")
        self.assertEqual(self.client.get(self.me).status_code, 200)

    def test_keeps_spaces_like_logging_in_does(self):
        self.change(new=" plovdiv-4000 ")

        response = APIClient().post(
            "/api/token/",
            {"email": self.user.email, "password": " plovdiv-4000 "},
            format="json",
        )
        self.assertEqual(response.status_code, 200)

    def test_refuses_a_wrong_or_weak_password(self):
        for passwords, field in [
            ({"current": "wrong"}, "current_password"),
            ({"new": "123"}, "new_password"),
        ]:
            with self.subTest(field=field):
                response = self.change(**passwords)

                self.assertEqual(response.status_code, 400)
                self.assertEqual(set(response.json()), {field})
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("password"))
        self.assertEqual(self.client.get(self.me).status_code, 200)

    def test_guessing_the_current_password_is_limited(self):
        for _ in range(MAX_FAILED_LOGINS):
            self.assertEqual(self.change(current="wrong").status_code, 400)

        self.assertEqual(self.change().status_code, 429)


class DeleteAccountTestCase(SettingsTestCase):
    def delete(self, password="password"):
        return self.client.delete(
            self.me, {"current_password": password}, format="json"
        )

    def test_deletes_the_account_and_its_points(self):
        entry = {"reason": "victory", "count": 1, "amount": 200}
        award_match_points(uuid.uuid4(), [{"user": self.user.uuid, "entries": [entry]}])

        self.assertEqual(self.delete().status_code, 204)

        self.assertFalse(User.objects.filter(pk=self.user.pk).exists())
        self.assertEqual(self.client.get(self.me).status_code, 401)

    def test_needs_the_password(self):
        self.assertEqual(self.delete("wrong").status_code, 400)
        self.assertEqual(self.client.delete(self.me).status_code, 400)

        self.assertTrue(User.objects.filter(pk=self.user.pk).exists())

    def test_questions_they_wrote_stay_in_the_game(self):
        question = self.create_question(author=self.user)
        answer = self.create_answer(question=question, author=self.user)

        self.delete()

        self.assertIsNone(Question.objects.get(pk=question.pk).author)
        self.assertIsNone(Answer.objects.get(pk=answer.pk).author)
