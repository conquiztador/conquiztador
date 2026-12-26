import json
import uuid
from pathlib import Path

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand
from django.db import transaction

from conquiztador.contrib.questions.models import Answer, Category, Question

FIXTURES = Path(__file__).resolve().parents[2] / "fixtures"
CATEGORY_FILE = FIXTURES / "categories.txt"
QUESTION_FILES = [
    FIXTURES / "seed_questions.json",
    *sorted((FIXTURES / "questions").glob("*.jsonl")),
]
# Stable ids: re-running the command updates seeded rows instead of duplicating.
NAMESPACE = uuid.UUID("6f3b8f0e-6a0e-4f6c-9d3e-2a1f4b9c7e10")
SEED_AUTHOR_EMAIL = "questions@conquiztador.local"
# Categories of earlier seeds that the tree no longer has under these names.
RETIRED_CATEGORIES = [
    ("en", "Nature"),
    ("bg", "Природа"),
    ("en", "Sport"),
    ("bg", "Спорт"),
    ("en", "Food & Drink"),
    ("bg", "Храна и напитки"),
]
BATCH = 500


def seed_uuid(*parts):
    return uuid.uuid5(NAMESPACE, ":".join(parts))


def load_categories(path=CATEGORY_FILE):
    """{slug: {"parent": slug or None, "en": name, "bg": name}}, parents first."""
    tree, branch = {}, []
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        depth = (len(line) - len(line.lstrip())) // 2
        slug, en, bg = (part.strip() for part in line.split("|"))
        if slug in tree or depth > len(branch):
            raise ValueError(f"Repeated or badly indented category: {line.strip()}")
        branch[depth:] = [slug]
        tree[slug] = {
            "parent": branch[depth - 1] if depth else None,
            "en": en,
            "bg": bg,
        }
    return tree


def with_ancestors(tree, slugs):
    """The categories and everything above them, without repeats."""
    found = []
    for slug in slugs:
        while slug:
            if slug not in found:
                found.append(slug)
            slug = tree[slug]["parent"]
    return found


def load_questions(paths=QUESTION_FILES):
    """
    Every question, one entry per language. A .jsonl file has both languages
    on one line; the .json file has separate entries.
    """
    questions = []
    for path in map(Path, paths):
        text = path.read_text(encoding="utf-8")
        if path.suffix == ".json":
            questions += json.loads(text)["questions"]
            continue
        for line in filter(str.strip, text.splitlines()):
            item = json.loads(line)
            for language, _ in settings.LANGUAGES:
                question = {
                    "id": f"{item['id']}-{language}",
                    "language": language,
                    "tags": item["tags"],
                    "text": item[language],
                }
                if "answer" in item:
                    question.update(kind="numeric", numeric_answer=item["answer"])
                else:
                    question.update(
                        kind="multiple_choice", answers=item[f"{language}_options"]
                    )
                questions.append(question)
    return questions


class Command(BaseCommand):
    help = (
        "Create or update the built-in categories and questions (all languages). "
        "In the seed files the first answer of a multiple-choice question is "
        "the correct one."
    )

    def add_arguments(self, parser):
        parser.add_argument("--file", help="Seed the questions of this file only.")

    @transaction.atomic
    def handle(self, *args, **options):
        tree = load_categories()
        items = load_questions([options["file"]] if options["file"] else QUESTION_FILES)
        author = self.seed_author()
        self.seed_categories(tree)

        ids = {item["id"]: seed_uuid("question", item["id"]) for item in items}
        existing = set(Question.objects.values_list("pk", flat=True))
        questions, links, answers = [], [], []
        for item in items:
            pk, language = ids[item["id"]], item["language"]
            slugs = with_ancestors(tree, item["tags"])
            # The top of the first tag: a narrower one could give away the answer.
            main = with_ancestors(tree, item["tags"][:1])[-1]
            questions.append(
                Question(
                    uuid=pk,
                    text=item["text"],
                    language=language,
                    kind=item["kind"],
                    numeric_answer=item.get("numeric_answer"),
                    main_category_id=self.category_id(tree, language, main),
                    author=author,
                )
            )
            links += [
                Question.categories.through(
                    question_id=pk, category_id=self.category_id(tree, language, slug)
                )
                for slug in slugs
            ]
            answers += [
                Answer(
                    uuid=seed_uuid("answer", item["id"], str(index)),
                    question_id=pk,
                    text=text,
                    is_correct=index == 0,
                    author=author,
                )
                for index, text in enumerate(item.get("answers", []))
            ]
        self.save(
            questions,
            ["text", "language", "kind", "numeric_answer", "main_category", "author"],
        )

        # Replace links and answers wholesale so edits to the files apply cleanly.
        pks = list(ids.values())
        for start in range(0, len(pks), BATCH):
            batch = pks[start : start + BATCH]
            Question.categories.through.objects.filter(question__in=batch).delete()
            Answer.objects.filter(question__in=batch).delete()
        Question.categories.through.objects.bulk_create(links, batch_size=BATCH)
        Answer.objects.bulk_create(answers, batch_size=BATCH)

        Category.objects.filter(
            pk__in=[seed_uuid("category", *key) for key in RETIRED_CATEGORIES],
            questions=None,
        ).delete()

        updated = len(existing.intersection(pks))
        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded questions: {len(pks) - updated} created, {updated} updated"
            )
        )

    @staticmethod
    def category_id(tree, language, slug):
        return seed_uuid("category", language, tree[slug][language])

    def seed_categories(self, tree):
        self.save(
            [
                Category(
                    uuid=self.category_id(tree, language, slug),
                    name=node[language],
                    language=language,
                    parent_id=node["parent"]
                    and self.category_id(tree, language, node["parent"]),
                )
                for language, _ in settings.LANGUAGES
                for slug, node in tree.items()
            ],
            ["name", "language", "parent"],
        )

    @staticmethod
    def save(rows, fields):
        """Inserts the rows, or updates `fields` of the ones already there."""
        type(rows[0]).objects.bulk_create(
            rows,
            batch_size=BATCH,
            update_conflicts=True,
            unique_fields=["uuid"],
            update_fields=[*fields, "updated_at"],
        )

    def seed_author(self):
        UserModel = get_user_model()
        author = UserModel.objects.filter(email=SEED_AUTHOR_EMAIL).first()
        if author is None:
            author = UserModel.objects.create_user(
                email=SEED_AUTHOR_EMAIL, password=None
            )
        return author
