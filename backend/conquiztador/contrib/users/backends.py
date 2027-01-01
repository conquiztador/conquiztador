from django.contrib.auth import authenticate
from django.contrib.auth.backends import ModelBackend
from django.core.cache import cache
from django.core.exceptions import PermissionDenied

MAX_FAILED_LOGINS = 10
WINDOW_SECONDS = 60


def _key(email):
    return f"failed-logins:{email.strip().lower()}"


def too_many_logins(email):
    return cache.get(_key(email), 0) > MAX_FAILED_LOGINS


def forget_failed_logins(email):
    cache.delete(_key(email))


def is_current_password(request, user, password):
    """
    Whether it's the user's password. Wrong guesses count as failed logins,
    so a stolen login token can't be used to find the password.
    """
    return authenticate(request, email=user.email, password=password) == user


class LimitedLoginBackend(ModelBackend):
    """
    Refuses logins to an account for a while after too many wrong passwords.
    Applies to every way of logging in (API token, admin, browsable API).
    Counts per email, not per IP: behind the proxy all clients share one.
    """

    def authenticate(self, request, username=None, password=None, **kwargs):
        email = username or kwargs.get("email")
        if not email or password is None:
            return None

        # Counted before checking the password, so parallel guesses count too.
        key = _key(email)
        if not cache.add(key, 1, WINDOW_SECONDS):
            try:
                cache.incr(key)
            except ValueError:  # expired just now
                cache.set(key, 1, WINDOW_SECONDS)
        if too_many_logins(email):
            raise PermissionDenied

        user = super().authenticate(request, username=email, password=password)
        if user is not None:
            cache.delete(key)
        return user
