from collections import defaultdict

from django.db import migrations

import conquiztador.contrib.users.fields


def lowercase_emails(apps, schema_editor):
    User = apps.get_model("users", "User")
    by_email = defaultdict(list)
    for pk, email in User.objects.order_by("pk").values_list("pk", "email"):
        by_email[email.lower()].append((pk, email))

    clashes = [[pk for pk, _ in users] for users in by_email.values() if len(users) > 1]
    if clashes:
        raise RuntimeError(
            "These users' emails differ only by case; change or delete all but "
            f"one of each group, then migrate again (user ids): {clashes}"
        )

    for lowered, [(pk, email)] in by_email.items():
        if email != lowered:
            User.objects.filter(pk=pk).update(email=lowered)


class Migration(migrations.Migration):

    dependencies = [
        ("users", "0003_user_points"),
    ]

    operations = [
        migrations.RunPython(lowercase_emails, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="user",
            name="email",
            field=conquiztador.contrib.users.fields.LowercaseEmailField(
                max_length=255, unique=True, verbose_name="Email"
            ),
        ),
    ]
