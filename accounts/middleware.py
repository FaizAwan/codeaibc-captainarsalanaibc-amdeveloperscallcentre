from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.utils import timezone
from datetime import timedelta


def _user_model():
    # Resolve the user model lazily, at call time, so Django settings are
    # already configured. Calling get_user_model() at import time raises
    # ImproperlyConfigured.
    return get_user_model()


class LoginRateLimitMiddleware:
    """Tracks failed login attempts per username and locks accounts after too many failures."""

    MAX_FAILURES = 5
    LOCK_MINUTES = 15

    def __init__(self, get_response=None):
        self.get_response = get_response

    def __call__(self, request):
        if self.get_response is None:
            raise RuntimeError("LoginRateLimitMiddleware requires a get_response callable")
        return self.get_response(request)

    def get_user_for_username(self, username):
        User = _user_model()
        try:
            return User.objects.get(username=username)
        except User.DoesNotExist:
            return None

    def is_locked(self, user):
        if user is None:
            return False
        return user.is_locked()

    def record_failed(self, user):
        if user is None:
            return
        user.record_failed_login()