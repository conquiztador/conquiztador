from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils.http import urlsafe_base64_decode
from django.utils.translation import gettext_lazy as _
from rest_framework import exceptions, serializers
from rest_framework.authtoken.models import Token

from .backends import is_current_password, too_many_logins
from .emails import send_confirmation
from .tokens import confirmation_token_generator

UserModel = get_user_model()


def check_password_rules(password, user, field):
    try:
        validate_password(password, user)
    except DjangoValidationError as error:
        raise serializers.ValidationError({field: error.messages})


class CurrentPasswordField(serializers.CharField):
    """The user's own password, asked again before a change that matters."""

    def __init__(self, **kwargs):
        # Not trimmed, like when logging in.
        super().__init__(
            max_length=128, write_only=True, trim_whitespace=False, **kwargs
        )

    def to_internal_value(self, data):
        password = super().to_internal_value(data)
        request = self.context["request"]
        if not is_current_password(request, request.user, password):
            if too_many_logins(request.user.email):
                raise exceptions.Throttled()
            raise serializers.ValidationError(_("Invalid current password"))
        return password


class UserSerializer(serializers.HyperlinkedModelSerializer):
    class Meta:
        model = UserModel
        fields = ("url", "email", "username", "password", "last_login", "date_joined")
        extra_kwargs = {
            "password": {"write_only": True},
            "username": {"required": False, "allow_null": True},
        }

    def validate_username(self, value):
        # Optional: blank means "show the email's local part" (display_name).
        return value or None

    def validate(self, attrs):
        user = UserModel(email=attrs["email"], username=attrs.get("username"))
        check_password_rules(attrs["password"], user, "password")
        return attrs

    def create(self, validated_data):
        password = validated_data.pop("password", None)
        instance = self.Meta.model(**validated_data, email_confirmed=False)

        if password is not None:
            instance.set_password(password)

        instance.save()
        send_confirmation(instance, self.context["request"].data.get("language"))
        return instance


class MeSerializer(serializers.ModelSerializer):
    display_name = serializers.CharField(read_only=True)

    class Meta:
        model = UserModel
        fields = ("uuid", "email", "username", "display_name", "points", "avatar")
        read_only_fields = ("uuid", "email", "username", "points")


class DeleteAccountSerializer(serializers.Serializer):
    current_password = CurrentPasswordField()


class UserUpdateSerializer(serializers.HyperlinkedModelSerializer):
    current_password = CurrentPasswordField()
    new_password = serializers.CharField(
        max_length=128, write_only=True, trim_whitespace=False
    )

    class Meta:
        model = UserModel
        fields = (
            "url",
            "email",
            "last_login",
            "date_joined",
            "current_password",
            "new_password",
        )
        extra_kwargs = {"email": {"read_only": True}}

    def validate(self, attrs):
        # PATCH makes every field optional, but neither may be left out.
        missing = {"current_password", "new_password"} - attrs.keys()
        if missing:
            raise serializers.ValidationError(
                {field: _("This field is required.") for field in missing}
            )
        check_password_rules(attrs["new_password"], self.instance, "new_password")
        return attrs

    def update(self, instance, validated_data):
        instance.set_password(validated_data["new_password"])
        instance.save()
        # Whoever was logged in with the old password has to log in again.
        Token.objects.filter(user=instance).delete()
        return instance


class AuthTokenSerializer(serializers.Serializer):
    email = serializers.EmailField(label=_("Email"))
    password = serializers.CharField(
        label=_("Password"),
        style={"input_type": "password"},
        trim_whitespace=False,
        write_only=True,
    )
    token = serializers.CharField(label=_("Token"), read_only=True)

    def validate(self, attrs):
        email = attrs.get("email")
        password = attrs.get("password")

        if email and password:
            user = authenticate(
                request=self.context.get("request"), email=email, password=password
            )

            # The authenticate call simply returns None for is_active=False
            # users. (Assuming the default ModelBackend authentication
            # backend.)
            if not user:
                if too_many_logins(email):
                    raise exceptions.Throttled()
                msg = _("Unable to log in with provided credentials.")
                raise serializers.ValidationError(msg, code="authorization")
        else:
            msg = _('Must include "username" and "password".')
            raise serializers.ValidationError(msg, code="authorization")

        # Only told to someone who knows the password.
        if not user.email_confirmed:
            send_confirmation(user, self.initial_data.get("language"))
            raise serializers.ValidationError(
                {"email_unconfirmed": [_("Confirm your email address first.")]}
            )

        attrs["user"] = user
        return attrs


class EmailLinkSerializer(serializers.Serializer):
    """The `uid` and `token` from an emailed link."""

    uid = serializers.CharField()
    token = serializers.CharField()
    generator = None

    def validate(self, attrs):
        try:
            pk = urlsafe_base64_decode(attrs["uid"]).decode()
            user = UserModel.objects.get(pk=pk, is_active=True)
        except (ValueError, OverflowError, UserModel.DoesNotExist):
            user = None
        if user is None or not self.generator.check_token(user, attrs["token"]):
            raise serializers.ValidationError(
                {"token": [_("This link is invalid or has expired.")]}
            )
        attrs["user"] = user
        return attrs


class ConfirmEmailSerializer(EmailLinkSerializer):
    generator = confirmation_token_generator


class PasswordResetSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(EmailLinkSerializer):
    generator = default_token_generator
    password = serializers.CharField(
        max_length=128, trim_whitespace=False, write_only=True
    )

    def validate(self, attrs):
        attrs = super().validate(attrs)
        check_password_rules(attrs["password"], attrs["user"], "password")
        return attrs
