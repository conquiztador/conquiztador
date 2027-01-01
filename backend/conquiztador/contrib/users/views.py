from django.contrib.auth import get_user_model
from django.http import Http404
from django.utils.translation import gettext_lazy as _
from rest_framework import permissions, viewsets
from rest_framework.authentication import TokenAuthentication
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.authtoken import views as authtoken_views
from rest_framework.exceptions import NotFound
from rest_framework.authtoken.models import Token
from rest_framework.views import APIView

from . import permissions as custom_permissions
from . import serializers
from .backends import forget_failed_logins
from .emails import send_password_reset

UserModel = get_user_model()


class UserViewSet(viewsets.ModelViewSet):
    serializer_class = serializers.UserSerializer
    http_method_names = ("get", "post", "put", "patch", "delete")

    def get_serializer_class(self):
        serializer_class = self.serializer_class

        if self.request.method in ("PUT", "PATCH"):
            serializer_class = serializers.UserUpdateSerializer

        return serializer_class

    def get_authenticators(self):
        if self.request.method == "POST":
            return ()

        return super().get_authenticators()

    def get_permissions(self):
        permission_classes = super().get_permissions()

        if self.request.method == "POST":
            permission_classes.append(custom_permissions.IsNotAuthenticated())
        else:
            permission_classes.append(permissions.IsAuthenticated())

            # This is usually not needed because the queryset will prohibit
            # editing other user's data but if the queryset is overrided for
            # whaterver reason this check will also prevent the modification.
            # The queryset will return 404 which is preferred while the lack
            # of permissions will cause 403 revealing the existence of the
            # user.
            permission_classes.append(custom_permissions.IsHimself())

        return permission_classes

    def get_queryset(self):
        return UserModel.objects.filter(pk=self.request.user.pk)

    def destroy(self, request, *args, **kwargs):
        user = self.get_object()
        self.check_password(request)
        user.delete()
        return Response(status=204)

    def check_password(self, request):
        serializer = serializers.DeleteAccountSerializer(
            data=request.data, context=self.get_serializer_context()
        )
        serializer.is_valid(raise_exception=True)

    # Token only: with an admin session in the same browser, the session would
    # win and these would act on the admin's account instead of the player's.
    @action(
        detail=False,
        methods=("get",),
        url_path="me",
        authentication_classes=(TokenAuthentication,),
    )
    def me(self, request):
        """
        GET    the player, incl. display name and points balance
        PATCH  choose an avatar
        DELETE the account, with `current_password`
        """
        return Response(serializers.MeSerializer(request.user).data)

    @me.mapping.patch
    def update_me(self, request):
        serializer = serializers.MeSerializer(
            request.user, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)

    @me.mapping.delete
    def delete_me(self, request):
        self.check_password(request)
        request.user.delete()
        return Response(status=204)

    @action(
        detail=False,
        methods=("put",),
        url_path="me/password",
        authentication_classes=(TokenAuthentication,),
    )
    def password(self, request):
        """
        Changes the password (`current_password`, `new_password`). Ends every
        login; the returned token keeps this one going.
        """
        serializer = serializers.UserUpdateSerializer(
            request.user, data=request.data, context=self.get_serializer_context()
        )
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token, _created = Token.objects.get_or_create(user=user)
        return Response({"token": token.key})

    def get_object(self):
        try:
            return super().get_object()
        except Http404:
            raise NotFound(detail=_("Not found."))


class ObtainAuthToken(authtoken_views.ObtainAuthToken):
    serializer_class = serializers.AuthTokenSerializer


class AnonymousPostView(APIView):
    """For people who can't log in; the emailed token is the credential."""

    authentication_classes = ()
    permission_classes = ()
    serializer_class = None

    def post(self, request):
        serializer = self.serializer_class(data=request.data)
        serializer.is_valid(raise_exception=True)
        self.perform(serializer.validated_data)
        return Response(status=204)


class ConfirmEmailView(AnonymousPostView):
    serializer_class = serializers.ConfirmEmailSerializer

    def perform(self, data):
        data["user"].email_confirmed = True
        data["user"].save(update_fields=["email_confirmed"])


class PasswordResetView(AnonymousPostView):
    serializer_class = serializers.PasswordResetSerializer

    def perform(self, data):
        # The same answer either way, so it doesn't reveal who has an account.
        user = UserModel.objects.filter(
            email=data["email"].lower(), is_active=True
        ).first()
        if user is not None:
            send_password_reset(user, self.request.data.get("language"))


class PasswordResetConfirmView(AnonymousPostView):
    serializer_class = serializers.PasswordResetConfirmSerializer

    def perform(self, data):
        user = data["user"]
        user.set_password(data["password"])
        # The link arrived by email, so the address is theirs.
        user.email_confirmed = True
        user.save(update_fields=["password", "email_confirmed"])
        # Whoever was logged in with the old password has to log in again.
        Token.objects.filter(user=user).delete()
        forget_failed_logins(user.email)
