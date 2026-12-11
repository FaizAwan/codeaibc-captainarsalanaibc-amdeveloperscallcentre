from datetime import timedelta

from django.contrib.auth.models import AbstractUser
from django.core.exceptions import ValidationError
from django.db import models
from django.utils import timezone

MAX_FAILED_ATTEMPTS = 5
LOCK_DURATION = timedelta(minutes=15)


class User(AbstractUser):
    SUPER_ADMIN = 'SUPER_ADMIN'
    TENANT_ADMIN = 'TENANT_ADMIN'
    SUPERVISOR = 'SUPERVISOR'
    AGENT = 'AGENT'

    ROLE_CHOICES = [
        (SUPER_ADMIN, 'Super Admin'),
        (TENANT_ADMIN, 'Tenant Admin'),
        (SUPERVISOR, 'Supervisor'),
        (AGENT, 'Agent'),
    ]
    # Roles that must belong to a tenant. Super Admin is platform-wide.
    TENANT_SCOPED_ROLES = (TENANT_ADMIN, SUPERVISOR, AGENT)

    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default=AGENT)
    phone = models.CharField(max_length=20, blank=True, default='')
    failed_login_attempts = models.PositiveIntegerField(default=0)
    locked_until = models.DateTimeField(null=True, blank=True)
    tenant = models.ForeignKey(
        'tenants.Tenant',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='users',
    )

    # ----- Lock handling -------------------------------------------------
    def is_locked(self):
        """True while a lock is active. Expired locks are cleared lazily."""
        if self.locked_until is None:
            return False
        if timezone.now() < self.locked_until:
            return True
        # Lock expired: clear it so the next attempt starts fresh.
        self.locked_until = None
        self.failed_login_attempts = 0
        self.save(update_fields=['locked_until', 'failed_login_attempts'])
        return False

    def record_failed_login(self):
        """Count one failed attempt; lock for 15 minutes at the 5th failure."""
        if self.is_locked():
            return
        self.failed_login_attempts += 1
        if self.failed_login_attempts >= MAX_FAILED_ATTEMPTS:
            self.locked_until = timezone.now() + LOCK_DURATION
        self.save(update_fields=['failed_login_attempts', 'locked_until'])

    def reset_failed_login(self):
        self.failed_login_attempts = 0
        self.locked_until = None
        self.save(update_fields=['failed_login_attempts', 'locked_until'])

    # ----- Roles ---------------------------------------------------------
    def is_super_admin(self):
        return self.role == self.SUPER_ADMIN

    def clean(self):
        super().clean()
        if self.role not in dict(self.ROLE_CHOICES):
            raise ValidationError({'role': 'Invalid role.'})
        if self.role in self.TENANT_SCOPED_ROLES and self.tenant_id is None:
            raise ValidationError({'tenant': 'This role must be assigned to a tenant.'})
        if self.role == self.SUPER_ADMIN:
            # Super Admin is platform-wide and never belongs to a tenant.
            self.tenant = None