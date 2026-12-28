import uuid

from django.conf import settings
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from conquiztador.permissions import IsGameServer

from . import models, serializers
from .management.commands.seed_questions import Command as Seed
from .management.commands.seed_questions import load_categories

LANGUAGE_CODES = [code for code, _ in settings.LANGUAGES]
DECK_MAX_SIZE = 200


def language_param(request):
    """
    Reads `?language=`. Returns (language or None, error response or None).
    """
    language = request.query_params.get("language")
    if language is not None and language not in LANGUAGE_CODES:
        return None, Response(
            {"language": f"Must be one of {LANGUAGE_CODES}"},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return language, None


def category_param(request, language):
    """
    Reads `?category=`, a top category's slug in `categories.txt`. Returns
    (category ids or None, error response or None).
    """
    slug = request.query_params.get("category")
    if slug is None:
        return None, None
    tree = load_categories()
    top = [key for key, node in tree.items() if node["parent"] is None]
    if slug not in top:
        return None, Response(
            {"category": f"Must be one of {top}"},
            status=status.HTTP_400_BAD_REQUEST,
        )
    languages = [language] if language else LANGUAGE_CODES
    return [Seed.category_id(tree, code, slug) for code in languages], None


def kind_param(request):
    kind = request.query_params.get("kind")
    if kind is not None and kind not in models.Question.Kind.values:
        return None, Response(
            {"kind": f"Must be one of {models.Question.Kind.values}"},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return kind, None


class QuestionViewSet(
    mixins.RetrieveModelMixin,
    mixins.ListModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = serializers.QuestionSerializer
    http_method_names = ("get",)
    queryset = models.Question.objects.all()

    def get_queryset(self):
        queryset = super().get_queryset()

        category = self.request.query_params.get("category")
        if category:
            try:
                category = uuid.UUID(category)
            except ValueError:
                raise ValidationError({"category": "Must be a valid UUID"})
            categories = models.Category.objects.filter(pk=category)
            if categories:
                queryset = queryset.filter(categories__in=categories)

        language = self.request.query_params.get("language")
        if language in LANGUAGE_CODES:
            queryset = queryset.filter(language=language)

        return queryset

    @action(
        detail=False,
        methods=("get",),
        url_path="deck",
        permission_classes=(IsGameServer,),
        authentication_classes=(),
    )
    def get_deck(self, request):
        """
        A shuffled batch of questions with their solutions, for one match:
        `?language=bg&kind=numeric&category=history&count=50`. Game server only: the
        solutions must never reach a browser (agents.md §3.1).
        """
        kind, error = kind_param(request)
        if error:
            return error
        language, error = language_param(request)
        if error:
            return error
        categories, error = category_param(request, language)
        if error:
            return error
        try:
            count = int(request.query_params.get("count", 50))
        except ValueError:
            return Response(
                {"count": "Must be an integer"}, status=status.HTTP_400_BAD_REQUEST
            )
        count = max(1, min(count, DECK_MAX_SIZE))

        queryset = models.Question.objects.select_related(
            "main_category"
        ).prefetch_related("answers", "categories")
        if language:
            queryset = queryset.filter(language=language)
        if kind:
            queryset = queryset.filter(kind=kind)
        if categories:
            queryset = queryset.filter(categories__in=categories).distinct()
        questions = queryset.order_by("?")[:count]

        serializer = serializers.DeckQuestionSerializer(questions, many=True)
        return Response(serializer.data)


class CategoryViewSet(
    mixins.RetrieveModelMixin,
    mixins.ListModelMixin,
    viewsets.GenericViewSet,
):
    serializer_class = serializers.CategorySerializer
    http_method_names = ("get",)
    queryset = models.Category.objects.all()

    def get_queryset(self):
        queryset = super().get_queryset()
        language = self.request.query_params.get("language")
        if language in LANGUAGE_CODES:
            queryset = queryset.filter(language=language)
        return queryset
