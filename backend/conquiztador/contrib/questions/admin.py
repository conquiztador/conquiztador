from django.contrib import admin

from .models import Answer, Category, Question


class AnswerInline(admin.TabularInline):
    model = Answer


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_filter = (
        "language",
        "kind",
        "main_category",
        "author",
        "created_at",
        "updated_at",
    )
    list_display = ("text", "language", "kind", "author", "created_at", "updated_at")
    list_per_page = 15
    date_hierarchy = "created_at"
    search_fields = ("text", "author__email")
    autocomplete_fields = ("categories", "main_category")
    inlines = [
        AnswerInline,
    ]


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_filter = ("language",)
    list_display = ("name", "parent", "language", "created_at", "updated_at")
    list_per_page = 15
    list_select_related = ("parent",)
    search_fields = ("name",)
    autocomplete_fields = ("parent",)
