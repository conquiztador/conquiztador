from rest_framework import mixins, permissions, viewsets
from rest_framework.authentication import TokenAuthentication
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from conquiztador.permissions import IsGameServer

from . import leaderboards, serializers, services
from .models import PointsEntry


class PointsViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    """
    GET  /api/points/        the current user's ledger (newest first)
    POST /api/points/award/  credit a match's points (game server only)
    """

    serializer_class = serializers.PointsEntrySerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        return PointsEntry.objects.filter(user=self.request.user)

    @action(
        detail=False,
        methods=("post",),
        url_path="award",
        permission_classes=(IsGameServer,),
        authentication_classes=(),
    )
    def award(self, request):
        serializer = serializers.AwardSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        balances = services.award_match_points(
            serializer.validated_data["match_id"],
            serializer.validated_data["players"],
            serializer.validated_data["against_humans"],
        )
        return Response({"balances": balances})


class LeaderboardView(APIView):
    """
    GET /api/leaderboard/?board=wins&period=week

    The best players, and the current user's own place. Players only: names
    may come from email addresses, so they aren't for the whole internet.
    """

    # Token only, so that an admin session in the browser isn't "you".
    authentication_classes = (TokenAuthentication,)
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        query = serializers.LeaderboardQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        return Response(leaderboards.standings(request.user, **query.validated_data))
