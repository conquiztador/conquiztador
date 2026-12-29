"""Account emails, in the player's language."""

import logging

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.cache import cache
from django.core.mail import send_mail
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

from .tokens import confirmation_token_generator

logger = logging.getLogger(__name__)

# How soon the same kind of email may be sent to an address again.
RESEND_SECONDS = 60

TEXTS = {
    "confirm": {
        "en": (
            "Confirm your Conquiztador account",
            "Welcome to Conquiztador!\n\nOpen this link to confirm your email "
            "address:\n{link}\n\nIf you didn't create an account, ignore this "
            "message.\n",
        ),
        "bg": (
            "Потвърдете профила си в Conquiztador",
            "Добре дошли в Conquiztador!\n\nОтворете тази връзка, за да "
            "потвърдите имейла си:\n{link}\n\nАко не сте създавали профил, "
            "не обръщайте внимание на това съобщение.\n",
        ),
    },
    "reset": {
        "en": (
            "Reset your Conquiztador password",
            "Open this link to choose a new password:\n{link}\n\nIf you didn't "
            "ask for this, ignore this message. Your password stays the same.\n",
        ),
        "bg": (
            "Нова парола за Conquiztador",
            "Отворете тази връзка, за да изберете нова парола:\n{link}\n\n"
            "Ако не сте поискали това, не обръщайте внимание на съобщението. "
            "Паролата ви остава същата.\n",
        ),
    },
}


def _send(kind, user, generator, language):
    if not cache.add(f"email:{kind}:{user.pk}", True, RESEND_SECONDS):
        return
    subject, body = TEXTS[kind]["bg" if language == "bg" else "en"]
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    # In the fragment, so the token never reaches a web server's logs. Built
    # from a setting: the request's Host header can be forged.
    link = f"{settings.APP_URL}/#{kind}={uid}/{generator.make_token(user)}"
    try:
        send_mail(subject, body.format(link=link), None, [user.email])
    except OSError:  # includes SMTP errors
        # The player can ask again (logging in, or another reset request).
        cache.delete(f"email:{kind}:{user.pk}")
        logger.exception("Could not send the %s email to user %s", kind, user.pk)


def send_confirmation(user, language):
    _send("confirm", user, confirmation_token_generator, language)


def send_password_reset(user, language):
    _send("reset", user, default_token_generator, language)
