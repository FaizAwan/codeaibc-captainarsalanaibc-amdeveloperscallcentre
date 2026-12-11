from django.contrib import messages
from django.contrib.auth import authenticate, login, logout
from django.contrib.auth.decorators import login_required
from django.shortcuts import redirect, render

from .middleware import LoginRateLimitMiddleware
from .models import User

RATE_LIMITER = LoginRateLimitMiddleware()


def _guard_super_admin_self_change(actor, target, new_role=None, deactivate=False):
    """
    Return an error message if actor would strip their own Super Admin
    role or disable their own account; otherwise return None.
    """
    if actor.pk != target.pk or not target.is_super_admin():
        return None
    if new_role is not None and new_role != User.SUPER_ADMIN:
        return 'You cannot remove your own Super Admin role.'
    if deactivate:
        return 'You cannot disable your own account.'
    return None


def _is_super_admin(user):
    return user.is_authenticated and user.is_super_admin()


@login_required
def profile_view(request):
    return render(request, 'accounts/profile.html', {'user_obj': request.user})


def login_view(request):
    if request.user.is_authenticated:
        return redirect('core:dashboard')

    if request.method == 'POST':
        username = request.POST.get('username', '').strip()
        password = request.POST.get('password', '')

        # 1. Refuse early if the account is already locked.
        if RATE_LIMITER.is_locked(username):
            messages.error(request, 'Account is locked after too many failed attempts. Try again in 15 minutes.')
            return render(request, 'accounts/login.html')

        user = authenticate(request, username=username, password=password)

        if user is None:
            # 2. Count the failure (may lock the account at the 5th attempt).
            RATE_LIMITER.record_failed(username)
            messages.error(request, 'Invalid username or password.')
            return render(request, 'accounts/login.html')

        # 3. Authenticated, but the account may still be unusable.
        if not user.is_active:
            messages.error(request, 'Your account is disabled.')
            return render(request, 'accounts/login.html')
        if user.tenant_id and not user.tenant.is_active:
            messages.error(request, 'Your tenant is not active. Contact your Super Admin.')
            return render(request, 'accounts/login.html')

        # 4. Success: reset counters and log in.
        user.reset_failed_login()
        login(request, user)
        messages.success(request, f'Welcome back, {user.username}!')
        return redirect('core:dashboard')

    return render(request, 'accounts/login.html')


def logout_view(request):
    logout(request)
    messages.info(request, 'You have been logged out.')
    return redirect('accounts:login')