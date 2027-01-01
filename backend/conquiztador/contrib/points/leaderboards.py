from datetime import timedelta

from django.contrib.auth import get_user_model
from django.db.models import Sum
from django.utils import timezone

from .models import PointsEntry

UserModel = get_user_model()

#: How many players a leaderboard shows.
SIZE = 50

Reason = PointsEntry.Reason

#: What each board adds up: (ledger field, reason or None for all of them).
BOARDS = {
    "wins": ("count", Reason.VICTORY),
    "points": ("amount", None),
    "capitals": ("count", Reason.CAPITAL_CAPTURED),
    "answers": ("count", Reason.CORRECT_ANSWER),
}

#: The first day of each period, given today's date.
PERIODS = {
    "today": lambda today: today,
    "week": lambda today: today - timedelta(days=today.weekday()),
    "month": lambda today: today.replace(day=1),
    # The last twelve months, so that January doesn't start out empty.
    "year": lambda today: today - timedelta(days=365),
}


def period_start(period):
    """Midnight (server time zone) of the period's first day."""
    midnight = timezone.localtime().replace(hour=0, minute=0, second=0, microsecond=0)
    day = PERIODS[period](midnight.date())
    # From the date, so that a clock change in between doesn't shift it.
    return midnight.replace(year=day.year, month=day.month, day=day.day)


def standings(user, board, period):
    """
    The top players and `user`'s own place (None without a score). Players
    with the same score share a place.
    """
    field, reason = BOARDS[board]
    entries = PointsEntry.objects.filter(
        against_humans=True, created_at__gte=period_start(period), user__is_active=True
    )
    if reason:
        entries = entries.filter(reason=reason)
    scores = entries.values("user").annotate(score=Sum(field))

    top = list(scores.order_by("-score", "user")[:SIZE])
    users = UserModel.objects.in_bulk([row["user"] for row in top])
    players = []
    for index, row in enumerate(top):
        tied = index > 0 and row["score"] == top[index - 1]["score"]
        player = users[row["user"]]
        players.append(
            {
                "place": players[-1]["place"] if tied else index + 1,
                "score": row["score"],
                "display_name": player.display_name,
                "avatar": player.avatar,
                "you": player == user,
            }
        )

    own = scores.filter(user=user).order_by("user").first()
    return {
        "players": players,
        "you": own
        and {
            "place": scores.filter(score__gt=own["score"]).count() + 1,
            "score": own["score"],
        },
    }
