from django.core.exceptions import ObjectDoesNotExist, ValidationError
from django.test import TestCase

from conquiztador.mixins import TestMixin

from ..models import Question


class QuestionModelTestCase(TestCase, TestMixin):
    def setUp(self):
        self.user = self.create_user()
        self.question = self.create_question(text="Capital of Bulgaria?")

    def test_str(self):
        category = self.create_category(name="Geography")
        answer = self.create_answer(text="Sofia")

        self.assertEqual(str(self.question), "Capital of Bulgaria?")
        self.assertEqual(str(category), "Geography")
        self.assertEqual(str(answer), "Sofia")

    def test_correct_answer(self):
        self.assertIsNone(self.question.correct_answer)
        self.create_answer(text="Varna")
        sofia = self.create_answer(text="Sofia", is_correct=True)

        self.assertEqual(self.question.correct_answer, sofia)

    def test_only_one_correct_answer(self):
        self.create_answer(text="Sofia", is_correct=True)

        with self.assertRaises(ValueError):
            self.create_answer(text="Plovdiv", is_correct=True)
        self.create_answer(text="Varna")
        self.assertEqual(self.question.answers.count(), 2)

    def test_numeric_questions_need_a_numeric_answer(self):
        question = Question(
            text="How many?", author=self.user, kind=Question.Kind.NUMERIC
        )
        with self.assertRaises(ValidationError) as caught:
            question.clean()
        self.assertIn("numeric_answer", caught.exception.message_dict)

        question.numeric_answer = 28
        question.clean()
        self.question.clean()

    def test_defaults_to_multiple_choice_in_english(self):
        self.assertEqual(self.question.kind, Question.Kind.MULTIPLE_CHOICE)
        self.assertEqual(self.question.language, "en")


class GetRandomTestCase(TestCase, TestMixin):
    def setUp(self):
        self.user = self.create_user()
        self.geography = self.create_category(name="Geography")
        self.history = self.create_category(name="History")
        self.en_mcq = self.create_question(categories=[self.geography])
        self.bg_numeric = self.create_question(
            language="bg",
            kind=Question.Kind.NUMERIC,
            numeric_answer=1,
            categories=[self.history],
        )

    def test_filters(self):
        get = Question.objects.get_random
        self.assertEqual(get(language="bg"), self.bg_numeric)
        self.assertEqual(get(kind=Question.Kind.MULTIPLE_CHOICE), self.en_mcq)
        self.assertEqual(get(category=self.history), self.bg_numeric)
        self.assertIn(get(), [self.en_mcq, self.bg_numeric])

    def test_raises_when_nothing_matches(self):
        with self.assertRaises(ObjectDoesNotExist):
            Question.objects.get_random(category=self.history, language="en")
