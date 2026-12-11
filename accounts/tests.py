from datetime import timedelta
from unittest.mock import MagicMock

from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from django.test import Client, TestCase
from django.urls import reverse
from django.utils import timezone

from accounts.models import LOCK_DURATION, MAX_FAILED_ATTEMPTS, User
from tenants.services import block_tenant, unblock_tenant

UserModel = get_user_model()


def _make_tenant(name='Acme Call Centre', active=True):
    """Create a minimal tenant. Imported lazily so tests survive app load order."""
    from tenants.models import Tenant
    return Tenant.objects.create(name=name, is_active=active)


def _make_subscription(tenant, status):
    from subscriptions.models import Subscription
    return Subscription.objects.create(
        tenant=tenant, plan_name='Monthly', price=6000, status=status,
    )


class LoginSecurityTests(TestCase):
    def setUp(self):
        self.client = Client()
        self.user = User.objects.create_user(
            username='agent1', password='correct-pass-123', role=User.AGENT,
        )
        self.login_url = reverse('accounts:login')

    def _post(self, password):
        return self.client.post(self.login_url, {'username': 'agent1', 'password': password})

    def test_failed_login_increments_counter(self):
        self._post('wrong')
        self.user.refresh_from_db()
        self.assertEqual(self.user.failed_login_attempts, 1)
        self.assertIsNone(self.user.locked_until)

    def test_account_locks_after_five_failures(self):
        for _ in range(MAX_FAILED_ATTEMPTS):
            self._post('wrong')
        self.user.refresh_from_db()
        self.assertEqual(self.user.failed_login_attempts, MAX_FAILED_ATTEMPTS)
        self.assertIsNotNone(self.user.locked_until)
        self.assertTrue(self.user.is_locked())

    def test_locked_account_cannot_log_in_even_with_correct_password(self):
        for _ in range(MAX_FAILED_ATTEMPTS):
            self._post('wrong')
        response = self._post('correct-pass-123')
        self.assertNotIn('_auth_user_id', self.client.session)
        self.assertEqual(response.status_code, 200)

    def test_lock_expires_after_fifteen_minutes(self):
        self.user.failed_login_attempts = MAX_FAILED_ATTEMPTS
        self.user.locked_until = timezone.now() - timedelta(seconds=1)
        self.user.save()
        self.assertFalse(self.user.is_locked())
        self.user.refresh_from_db()
        self.assertEqual(self.user.failed_login_attempts, 0)

    def test_lock_duration_is_fifteen_minutes(self):
        self.assertEqual(LOCK_DURATION, timedelta(minutes=15))

    def test_successful_login_resets_counter(self):
        self._post('wrong')
        self._post('wrong')
        self._post('correct-pass-123')
        self.user.refresh_from_db()
        self.assertEqual(self.user.failed_login_attempts, 0)
        self.assertIsNone(self.user.locked_until)
        self.assertIn('_auth_user_id', self.client.session)


class TenantBlockingTests(TestCase):
    def setUp(self):
        self.tenant = _make_tenant()
        self.admin = User.objects.create_user(
            username='tadmin', password='pass-12345', role=User.TENANT_ADMIN, tenant=self.tenant,
        )
        self.agent = User.objects.create_user(
            username='agent2', password='pass-12345', role=User.AGENT, tenant=self.tenant,
        )
        self.client = Client()

    def test_blocking_tenant_disables_users_and_blocks_login(self):
        block_tenant(self.tenant)
        self.tenant.refresh_from_db()
        self.assertFalse(self.tenant.is_active)
        self.admin.refresh_from_db()
        self.agent.refresh_from_db()
        self.assertFalse(self.admin.is_active)
        self.assertFalse(self.agent.is_active)

        response = self.client.post(
            reverse('accounts:login'), {'username': 'tadmin', 'password': 'pass-12345'},
        )
        self.assertNotIn('_auth_user_id', self.client.session)

    def test_unblock_requires_active_subscription(self):
        _make_subscription(self.tenant, status='PENDING')
        block_tenant(self.tenant)
        ok, reason = unblock_tenant(self.tenant)
        self.assertFalse(ok)
        self.assertIsNotNone(reason)
        self.tenant.refresh_from_db()
        self.assertFalse(self.tenant.is_active)

    def test_unblock_with_active_subscription_reactivates_admin_only(self):
        _make_subscription(self.tenant, status='ACTIVE')
        block_tenant(self.tenant)
        ok, reason = unblock_tenant(self.tenant)
        self.assertTrue(ok)
        self.assertIsNone(reason)
        self.tenant.refresh_from_db()
        self.admin.refresh_from_db()
        self.agent.refresh_from_db()
        self.assertTrue(self.tenant.is_active)
        self.assertTrue(self.admin.is_active)
        self.assertFalse(self.agent.is_active)  # not auto-reactivated


class UserValidationTests(TestCase):
    def setUp(self):
        self.tenant = _make_tenant(name='Validation Tenant')

    def test_invalid_role_is_rejected(self):
        user = User(username='x1', role='HACKER')
        with self.assertRaises(ValidationError):
            user.full_clean()

    def test_tenant_scoped_roles_require_tenant(self):
        for role in (User.TENANT_ADMIN, User.SUPERVISOR, User.AGENT):
            user = User(username=f'no-tenant-{role}', role=role)
            with self.assertRaises(ValidationError):
                user.full_clean()

    def test_super_admin_does_not_need_tenant(self):
        user = User(username='boss', role=User.SUPER_ADMIN)
        user.full_clean()  # should not raise

    def test_super_admin_tenant_is_cleared(self):
        user = User(username='boss2', role=User.SUPER_ADMIN, tenant=self.tenant)
        user.full_clean()
        self.assertIsNone(user.tenant)


class SuperAdminProtectionTests(TestCase):
    def setUp(self):
        from accounts.views import _guard_super_admin_self_change
        self.guard = _guard_super_admin_self_change
        self.admin = User.objects.create_user(
            username='root', password='pass-12345', role=User.SUPER_ADMIN,
        )
        self.other_admin = User.objects.create_user(
            username='root2', password='pass-12345', role=User.SUPER_ADMIN,
        )

    def test_cannot_remove_own_super_admin_role(self):
        self.assertIsNotNone(self.guard(self.admin, self.admin, new_role=User.AGENT))

    def test_cannot_disable_own_account(self):
        self.assertIsNotNone(self.guard(self.admin, self.admin, deactivate=True))

    def test_other_super_admin_change_is_allowed(self):
        self.assertIsNone(self.guard(self.admin, self.other_admin, new_role=User.AGENT))

    def test_self_change_that_keeps_role_is_allowed(self):
        self.assertIsNone(self.guard(self.admin, self.admin, new_role=User.SUPER_ADMIN))