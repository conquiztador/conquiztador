import uuid
from datetime import datetime
from importlib import import_module
from unittest import mock

from django.apps import apps
from django.urls import reverse
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from conquiztador.contrib.points import leaderboards
from conquiztador.contrib.points.models import PointsEntry
from conquiztador.contrib.points.services import award_match_points
from conquiztador.mixins import TestMixin


def local(*args):
    return timezone.make_aware(datetime(*args))


#: A Thursday.
NOW = local(2026, 10, 15, 12)


class LeaderboardTestCase(APITestCase, TestMixin):
    def setUp(self):
        self.alice = self.create_user(email="alice@example.com", avatar="queen")
        self.bob = self.create_user(email="bob@example.com", username="Bobby")
        self.carol = self.create_user(email="carol@example.com")
        self.log_in(self.alice)
        patcher = mock.patch.object(
            leaderboards.timezone, "localtime", return_value=timezone.localtime(NOW)
        )
        patcher.start()
        self.addCleanup(patcher.stop)

    def log_in(self, user):
        token, _ = Token.objects.get_or_create(user=user)
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {token.key}")

    def play(self, user, at=NOW, humans=True, **events):
        """A match that gave `user` these events, e.g. victory=1."""
        match_id = uuid.uuid4()
        entries = [
            {"reason": reason, "count": count, "amount": count * 10}
            for reason, count in events.items()
        ]
        award_match_points(match_id, [{"user": user.uuid, "entries": entries}], humans)
        PointsEntry.objects.filter(match_id=match_id).update(created_at=at)

    def get(self, **query):
        response = self.client.get(reverse("leaderboard"), query)
        self.assertEqual(response.status_code, 200)
        return response.json()

    def scores(self, **query):
        return {p["display_name"]: p["score"] for p in self.get(**query)["players"]}

    def test_ranks_players_best_first(self):
        self.play(self.alice, victory=1)
        self.play(self.bob, victory=1)
        self.play(self.bob, victory=1)

        self.assertEqual(
            self.get(board="wins", period="week"),
            {
                "players": [
                    {
                        "place": 1,
                        "score": 2,
                        "display_name": "Bobby",
                        "avatar": "",
                        "you": False,
                    },
                    {
                        "place": 2,
                        "score": 1,
                        "display_name": "alice",
                        "avatar": "queen",
                        "you": True,
                    },
                ],
                "you": {"place": 2, "score": 1},
            },
        )

    def test_each_board_adds_up_its_own_events(self):
        self.play(self.alice, victory=1, correct_answer=7, capital_captured=2)
        self.play(self.alice, correct_answer=3, region_taken=4)

        for board, score in [
            ("wins", 1),
            ("points", 170),
            ("capitals", 2),
            ("answers", 10),
        ]:
            with self.subTest(board=board):
                self.assertEqual(self.scores(board=board), {"alice": score})

    def test_only_matches_against_humans_count(self):
        self.play(self.alice, victory=1, humans=False)

        self.assertEqual(self.get(), {"players": [], "you": None})

    def test_periods(self):
        for at in [
            local(2026, 10, 15, 0),  # today
            local(2026, 10, 14, 23, 59),  # yesterday
            local(2026, 10, 12, 0),  # Monday
            local(2026, 10, 11, 23, 59),  # last week
            local(2026, 10, 1, 0),  # the 1st
            local(2026, 9, 30, 23, 59),  # last month
            local(2025, 10, 15, 0),  # a year ago
            local(2025, 10, 14, 23, 59),  # longer ago
        ]:
            self.play(self.alice, at=at, victory=1)

        for period, wins in [("today", 1), ("week", 3), ("month", 5), ("year", 7)]:
            with self.subTest(period=period):
                self.assertEqual(self.scores(period=period), {"alice": wins})

    def test_equal_scores_share_a_place(self):
        for user in (self.alice, self.bob):
            self.play(user, victory=2)
        self.play(self.carol, victory=1)
        self.log_in(self.carol)

        board = self.get()

        self.assertEqual([p["place"] for p in board["players"]], [1, 1, 3])
        self.assertEqual(board["you"], {"place": 3, "score": 1})

    def test_tells_your_place_below_the_ones_shown(self):
        self.play(self.alice, victory=1)
        self.play(self.bob, victory=2)
        self.play(self.carol, victory=3)

        with mock.patch.object(leaderboards, "SIZE", 2):
            board = self.get()

        self.assertEqual(
            [p["display_name"] for p in board["players"]], ["carol", "Bobby"]
        )
        self.assertEqual(board["you"], {"place": 3, "score": 1})

    def test_leaves_out_disabled_accounts(self):
        self.play(self.bob, victory=1)
        self.bob.is_active = False
        self.bob.save()

        self.assertEqual(self.get()["players"], [])

    def test_refuses_unknown_boards_and_visitors(self):
        for query in ({"board": "losses"}, {"period": "decade"}):
            response = self.client.get(reverse("leaderboard"), query)
            self.assertEqual(response.status_code, 400)
        self.client.credentials()
        self.assertEqual(self.client.get(reverse("leaderboard")).status_code, 401)


class MarkPastMatchesTestCase(APITestCase, TestMixin):
    def test_marks_matches_that_paid_two_players(self):
        alice = self.create_user(email="alice@example.com")
        bob = self.create_user(email="bob@example.com")
        entries = [
            {"reason": "victory", "count": 1, "amount": 200},
            {"reason": "region_taken", "count": 1, "amount": 25},
        ]
        shared, solo = uuid.uuid4(), uuid.uuid4()
        award_match_points(
            shared, [{"user": u.uuid, "entries": entries} for u in (alice, bob)]
        )
        award_match_points(solo, [{"user": alice.uuid, "entries": entries}])

        import_module(
            "conquiztador.contrib.points.migrations.0002_against_humans"
        ).mark_past_matches(apps, None)

        marked = PointsEntry.objects.filter(against_humans=True)
        self.assertEqual(set(marked.values_list("match_id", flat=True)), {shared})
