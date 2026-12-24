from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils.translation import gettext_lazy as _
from rest_framework import exceptions, serializers

from .backends import too_many_logins

UserModel = get_user_model()


def check_password_rules(password, user, field):
    try:
        validate_password(password, user)
    except DjangoValidationError as error:
        raise serializers.ValidationError({field: error.messages})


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
        instance = self.Meta.model(**validated_data)

        if password is not None:
            instance.set_password(password)

        instance.save()
        return instance


class MeSerializer(serializers.ModelSerializer):
    display_name = serializers.CharField(read_only=True)

    class Meta:
        model = UserModel
        fields = ("uuid", "email", "username", "display_name", "points")
        read_only_fields = fields


class UserUpdateSerializer(serializers.HyperlinkedModelSerializer):
    current_password = serializers.CharField(max_length=128, write_only=True)
    new_password = serializers.CharField(max_length=128, write_only=True)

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
        new_password = validated_data.get("new_password")
        instance.set_password(new_password)
        instance.save()
        return instance

    def validate_current_password(self, value):
        if not self.instance.check_password(value):
            message = _("Invalid current password")
            raise serializers.ValidationError({"current_password": message})
        return value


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

        attrs["user"] = user
        return attrs
