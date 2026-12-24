import uuid

from django.contrib import admin
from django.test import TestCase
from django.urls import reverse

from conquiztador.contrib.points.models import PointsEntry
from conquiztador.mixins import TestMixin


class AdminSmokeTestCase(TestCase, TestMixin):
    """Every admin page of our models renders for a superuser."""

    def setUp(self):
        self.user = self.create_user(is_staff=True, is_superuser=True)
        self.client.force_login(self.user)
        category = self.create_category()
        self.question = self.create_question(categories=[category])
        self.create_answer(is_correct=True)
        PointsEntry.objects.create(
            user=self.user,
            match_id=uuid.uuid4(),
            reason=PointsEntry.Reason.VICTORY,
            count=1,
            amount=200,
        )

    def models(self):
        return [
            model
            for model in admin.site._registry
            if model.__module__.startswith("conquiztador.")
        ]

    def url(self, model, view, *args):
        meta = model._meta
        return reverse(f"admin:{meta.app_label}_{meta.model_name}_{view}", args=args)

    def test_changelists_and_searches(self):
        for model in self.models():
            with self.subTest(model=model.__name__):
                url = self.url(model, "changelist")
                self.assertEqual(self.client.get(url).status_code, 200)
                if admin.site._registry[model].search_fields:
                    response = self.client.get(url, {"q": "example"})
                    self.assertEqual(response.status_code, 200)

    def test_change_pages(self):
        for model in self.models():
            with self.subTest(model=model.__name__):
                obj = model.objects.first()
                url = self.url(model, "change", obj.pk)
                self.assertEqual(self.client.get(url).status_code, 200)

    def test_add_pages(self):
        for model in self.models():
            if not admin.site._registry[model].has_add_permission(
                self.client.request().wsgi_request
            ):
                continue
            with self.subTest(model=model.__name__):
                url = self.url(model, "add")
                self.assertEqual(self.client.get(url).status_code, 200)
