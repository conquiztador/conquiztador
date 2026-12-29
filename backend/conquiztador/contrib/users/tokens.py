from django.contrib.auth.tokens import PasswordResetTokenGenerator


class ConfirmationTokenGenerator(PasswordResetTokenGenerator):
    """For email confirmation links; stops working once confirmed."""

    key_salt = "conquiztador.users.ConfirmationTokenGenerator"

    def _make_hash_value(self, user, timestamp):
        value = super()._make_hash_value(user, timestamp)
        return f"{value}{user.email_confirmed}"


confirmation_token_generator = ConfirmationTokenGenerator()
