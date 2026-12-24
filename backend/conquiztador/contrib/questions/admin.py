from django.contrib import admin

from .models import Answer, Category, Question


class AnswerInline(admin.TabularInline):
    model = Answer


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_filter = ("language", "kind", "author", "created_at", "updated_at")
    list_display = ("text", "language", "kind", "author", "created_at", "updated_at")
    list_per_page = 15
    date_hierarchy = "created_at"
    search_fields = ("text", "author__email")
    inlines = [
        AnswerInline,
    ]


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_filter = ("language",)
    list_display = ("name", "language", "created_at", "updated_at")
    list_per_page = 15
    search_fields = ("name",)
