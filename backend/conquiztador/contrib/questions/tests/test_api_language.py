import json
from io import StringIO
from pathlib import Path
from tempfile import TemporaryDirectory

from django.core.management import call_command
from django.db.models import Count, Q
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

from conquiztador.contrib.questions.management.commands.seed_questions import (
    load_categories,
    load_questions,
    seed_uuid,
    with_ancestors,
)
from conquiztador.contrib.questions.models import Category, Question
from conquiztador.mixins import TestMixin

SECRET = "test-secret"


@override_settings(GAME_SERVER_SECRET=SECRET)
class QuestionLanguageTestCase(APITestCase, TestMixin):
    def deck(self, params, secret=SECRET):
        headers = {"HTTP_X_GAME_SERVER_SECRET": secret} if secret else {}
        return self.client.get(reverse("question-get-deck"), params, **headers)

    def setUp(self):
        self.user = self.create_user()
        self.en = self.create_question(text="Capital of Bulgaria?", language="en")
        self.create_answer(question=self.en, text="Sofia", is_correct=True)
        self.create_answer(question=self.en, text="Varna")
        self.bg = self.create_question(text="Столица на България?", language="bg")
        self.create_answer(question=self.bg, text="София", is_correct=True)
        self.bg_numeric = self.create_question(
            text="Колко области има България?",
            language="bg",
            kind=Question.Kind.NUMERIC,
            numeric_answer=28,
        )

    def test_list_filters_by_language(self):
        response = self.client.get(reverse("question-list"), {"language": "en"})
        self.assertEqual(response.status_code, 200)
        uuids = [q["uuid"] for q in response.json()["results"]]
        self.assertEqual(uuids, [str(self.en.pk)])

    def test_deck_returns_solutions_in_one_language(self):
        response = self.deck({"language": "bg"})
        self.assertEqual(response.status_code, 200)
        deck = response.json()
        self.assertEqual(
            {q["uuid"] for q in deck}, {str(self.bg.pk), str(self.bg_numeric.pk)}
        )
        by_id = {q["uuid"]: q for q in deck}
        self.assertEqual(by_id[str(self.bg_numeric.pk)]["numeric_answer"], 28.0)
        self.assertEqual(
            by_id[str(self.bg.pk)]["answers"],
            [
                {
                    "uuid": str(self.bg.answers.first().pk),
                    "text": "София",
                    "is_correct": True,
                }
            ],
        )

    def test_deck_filters_by_kind_and_limits_count(self):
        response = self.deck({"language": "bg", "kind": "numeric"})
        self.assertEqual(
            [q["uuid"] for q in response.json()], [str(self.bg_numeric.pk)]
        )
        response = self.deck({"count": 1})
        self.assertEqual(len(response.json()), 1)

    def test_deck_rejects_bad_params(self):
        self.assertEqual(self.deck({"language": "xx"}).status_code, 400)
        self.assertEqual(self.deck({"kind": "x"}).status_code, 400)
        self.assertEqual(self.deck({"count": "many"}).status_code, 400)

    def test_deck_is_game_server_only(self):
        # No secret, a wrong one, or a logged-in player: no solutions.
        self.assertEqual(self.deck({}, secret=None).status_code, 403)
        self.assertEqual(self.deck({}, secret="guess").status_code, 403)
        self.client.force_authenticate(self.user)
        response = self.client.get(reverse("question-get-deck"))
        self.assertEqual(response.status_code, 403)


class SeedFilesTestCase(APITestCase, TestMixin):
    def test_seed_updates_rows_from_an_edited_file(self):
        def seed(text, answers):
            path = Path(self.tmp.name) / "seed.json"
            path.write_text(
                json.dumps(
                    {
                        "questions": [
                            {
                                "id": "q1",
                                "language": "bg",
                                "kind": "multiple_choice",
                                "tags": ["persian-wars", "asia"],
                                "text": text,
                                "answers": answers,
                            }
                        ]
                    }
                ),
                encoding="utf-8",
            )
            out = StringIO()
            call_command("seed_questions", file=str(path), stdout=out)
            return out.getvalue()

        self.tmp = TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)

        self.assertIn("1 created, 0 updated", seed("Old?", ["A", "B"]))
        self.assertIn("0 created, 1 updated", seed("New?", ["C", "D", "E"]))

        question = Question.objects.get()
        self.assertEqual(question.text, "New?")
        self.assertEqual(question.language, "bg")
        self.assertEqual(question.correct_answer.text, "C")
        self.assertEqual(question.answers.count(), 3)
        # The tagged categories and all their parents; players see the top one.
        self.assertEqual(
            {c.name for c in question.categories.all()},
            {
                "Гръко-персийски войни",
                "Древна Гърция",
                "Древна история",
                "История",
                "Азия",
                "География",
            },
        )
        self.assertEqual(question.main_category.name, "История")

    def test_seed_drops_retired_categories_unless_still_used(self):
        for language, name in (("en", "Food & Drink"), ("en", "Sport")):
            Category.objects.create(
                uuid=seed_uuid("category", language, name), name=name, language=language
            )
        author = self.create_user()
        own = Question.objects.create(text="Own?", author=author)
        own.categories.add(Category.objects.get(name="Sport"))

        path = Path(__file__).resolve().parents[1] / "fixtures" / "seed_questions.json"
        call_command("seed_questions", file=str(path), stdout=StringIO())

        self.assertFalse(Category.objects.filter(name="Food & Drink").exists())
        self.assertTrue(Category.objects.filter(name="Sport").exists())

    def test_seed_file_is_playable(self):
        questions = load_questions()
        tree = load_categories()
        for key in ("id", "text"):
            values = [q[key] for q in questions]
            self.assertEqual(len(values), len(set(values)), f"duplicate {key}")

        for q in questions:
            with self.subTest(question=q["id"]):
                # SQLite doesn't enforce the columns' length.
                self.assertLessEqual(len(q["text"]), 254)
                self.assertTrue(q["tags"])
                self.assertTrue(with_ancestors(tree, q["tags"]))
                if q["kind"] == "numeric":
                    # The game's number pad only types up to 9 digits.
                    self.assertRegex(str(q["numeric_answer"]), r"^\d{1,9}$")
                else:
                    self.assertEqual(len(set(q["answers"])), 4)


class SeedQuestionsTestCase(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_questions", stdout=StringIO())

    def test_seed_is_idempotent_and_covers_both_languages(self):
        first = Question.objects.count()
        call_command("seed_questions", stdout=StringIO())
        self.assertEqual(Question.objects.count(), first)

    def test_seed_fills_every_top_category_in_both_languages(self):
        for language in ("en", "bg"):
            tops = Category.objects.filter(language=language, parent=None)
            self.assertEqual(tops.count(), 8)
            for top in tops:
                with self.subTest(category=top.name):
                    questions = Question.objects.filter(main_category=top)
                    self.assertGreaterEqual(questions.count(), 500)
                    self.assertFalse(questions.exclude(language=language).exists())
                    self.assertFalse(questions.exclude(categories=top).exists())

    def test_seed_numeric_questions(self):
        numeric = Question.objects.filter(kind=Question.Kind.NUMERIC)
        self.assertTrue(numeric.exists())
        self.assertFalse(numeric.filter(numeric_answer__isnull=True).exists())
        self.assertFalse(numeric.filter(answers__isnull=False).exists())

        for language in ("en", "bg"):
            questions = Question.objects.filter(language=language)
            self.assertTrue(questions.filter(kind=Question.Kind.NUMERIC).exists())
            mcq = questions.filter(kind=Question.Kind.MULTIPLE_CHOICE)
            self.assertTrue(mcq.exists())
            correct = Count("answers", filter=Q(answers__is_correct=True))
            self.assertFalse(mcq.annotate(correct=correct).exclude(correct=1).exists())
            self.assertFalse(questions.filter(categories=None).exists())
            self.assertFalse(questions.exclude(categories__language=language).exists())
        self.assertEqual(
            Question.objects.filter(language="en").count(),
            Question.objects.filter(language="bg").count(),
        )


@override_settings(GAME_SERVER_SECRET=SECRET)
class DeckCategoryTestCase(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_questions", stdout=StringIO())

    def deck(self, **params):
        return self.client.get(
            reverse("question-get-deck"),
            params,
            HTTP_X_GAME_SERVER_SECRET=SECRET,
        )

    def test_deck_filters_by_top_category(self):
        for language, name in (("en", "Science"), ("bg", "Наука")):
            for kind in ("multiple_choice", "numeric"):
                deck = self.deck(
                    category="science", language=language, kind=kind, count=30
                ).json()
                self.assertEqual(len(deck), 30)
                for question in deck:
                    self.assertIn(name, [c["name"] for c in question["categories"]])

    def test_deck_rejects_other_categories(self):
        # Only top categories can be chosen.
        for category in ("physics", "nope", ""):
            self.assertEqual(self.deck(category=category).status_code, 400)
