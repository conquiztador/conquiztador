from django.urls import reverse
from rest_framework.test import APITestCase

from conquiztador.mixins import TestMixin


class CategoryApiTestCase(APITestCase, TestMixin):
    def setUp(self):
        self.en = self.create_category(name="Geography", language="en")
        self.bg = self.create_category(name="География", language="bg")

    def test_list(self):
        response = self.client.get(reverse("category-list"))

        self.assertEqual(response.status_code, 200)
        names = {c["name"] for c in response.json()["results"]}
        self.assertEqual(names, {"Geography", "География"})

    def test_list_filters_by_language(self):
        response = self.client.get(reverse("category-list"), {"language": "bg"})

        self.assertEqual(
            [c["uuid"] for c in response.json()["results"]], [str(self.bg.pk)]
        )

    def test_unknown_language_lists_everything(self):
        response = self.client.get(reverse("category-list"), {"language": "xx"})

        self.assertEqual(response.json()["count"], 2)

    def test_detail(self):
        url = reverse("category-detail", args=[self.en.pk])

        response = self.client.get(url)

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["name"], "Geography")
        self.assertEqual(data["language"], "en")
        self.assertIsNone(data["parent"])
        self.assertEqual(data["url"], response.wsgi_request.build_absolute_uri(url))

    def test_subcategories_name_their_parent(self):
        capitals = self.create_category(name="Capitals", language="en")
        capitals.parent = self.en
        capitals.save()

        response = self.client.get(reverse("category-detail", args=[capitals.pk]))

        self.assertEqual(response.json()["parent"], str(self.en.pk))

    def test_is_read_only(self):
        response = self.client.post(
            reverse("category-list"), {"name": "New"}, format="json"
        )

        self.assertEqual(response.status_code, 405)


class QuestionApiTestCase(APITestCase, TestMixin):
    def setUp(self):
        self.user = self.create_user()

    def test_questions_cannot_be_created(self):
        response = self.client.post(
            reverse("question-list"), {"text": "New?"}, format="json"
        )

        self.assertEqual(response.status_code, 405)

    def test_unknown_question_is_404(self):
        response = self.client.get(
            reverse("question-detail", args=["00000000-0000-0000-0000-000000000000"])
        )

        self.assertEqual(response.status_code, 404)

    def test_list_filters_by_category(self):
        geography = self.create_category(name="Geography")
        mapped = self.create_question(text="Mapped", categories=[geography])
        self.create_question(text="Other")

        response = self.client.get(reverse("question-list"), {"category": geography.pk})

        self.assertEqual(
            [q["uuid"] for q in response.json()["results"]], [str(mapped.pk)]
        )

    def test_malformed_category_is_rejected(self):
        response = self.client.get(reverse("question-list"), {"category": "foo"})

        self.assertEqual(response.status_code, 400)
        self.assertIn("category", response.json())

    def test_answers_cannot_be_checked(self):
        question = self.create_question(kind="numeric", numeric_answer=28)
        url = reverse("question-detail", args=[question.pk])

        response = self.client.post(
            f"{url}validate-answer/", {"value": 1}, format="json"
        )

        self.assertEqual(response.status_code, 404)
        self.assertNotIn("numeric_answer", self.client.get(url).json())
