import uuid

from django.contrib.auth.models import AbstractUser
from django.contrib.auth.validators import UnicodeUsernameValidator
from django.db import models
from django.utils.translation import gettext_lazy as _

from .fields import LowercaseEmailField
from .managers import UserManager


class Avatar(models.TextChoices):
    """
    The pictures a player can choose from. They're drawn by the web app:
    keep the ids in step with `AVATARS` in core/src/protocol.ts.
    """

    KNIGHT = "knight", _("Knight")
    KING = "king", _("King")
    QUEEN = "queen", _("Queen")
    HOPLITE = "hoplite", _("Hoplite")
    CENTURION = "centurion", _("Centurion")
    KHAN = "khan", _("Khan")
    GRENADIER = "grenadier", _("Grenadier")
    ADMIRAL = "admiral", _("Admiral")
    PILOT = "pilot", _("Pilot")
    COMMANDO = "commando", _("Commando")
    LION = "lion", _("Lion")
    OWL = "owl", _("Owl")


class User(AbstractUser):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True)

    username_validator = UnicodeUsernameValidator()

    email = LowercaseEmailField(verbose_name="Email", max_length=255, unique=True)
    username = models.CharField(
        _("Username"),
        max_length=150,
        unique=True,
        blank=True,
        null=True,
        help_text=_("150 characters or fewer. " "Letters, digits and @/./+/-/_ only."),
        validators=[username_validator],
        error_messages={"unique": _("A user with that username already exists.")},
    )

    # Blank: players see the first letter of the name instead.
    avatar = models.CharField(
        _("Avatar"), max_length=32, choices=Avatar.choices, blank=True, default=""
    )

    points = models.IntegerField(
        _("Points"),
        default=0,
        editable=False,
        help_text=_(
            "Current balance. Only changed together with a points ledger entry."
        ),
    )

    # False only between signing up and following the emailed link.
    email_confirmed = models.BooleanField(_("Email confirmed"), default=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    class Meta:
        verbose_name = _("User")
        verbose_name_plural = _("Users")

    def __str__(self):
        return self.email

    @property
    def display_name(self):
        """What other players see: the username, else the email's local part."""
        return self.username or self.email.split("@")[0]
