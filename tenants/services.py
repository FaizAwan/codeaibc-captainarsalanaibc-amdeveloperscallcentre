from django.db import transaction

from accounts.models import User


def _sync_subscription(tenant):
    """Return the tenant's subscription, or None if it has none."""
    return getattr(tenant, 'subscription', None)


@transaction.atomic
def block_tenant(tenant):
    """
    Block a tenant: deactivate the tenant and every user that belongs to it.
    Each user's own record is updated so login is refused everywhere.
    """
    tenant.is_active = False
    tenant.save(update_fields=['is_active'])
    tenant.users.update(is_active=False)
    return tenant


@transaction.atomic
def unblock_tenant(tenant):
    """
    Unblock a tenant only if its subscription is ACTIVE.

    - Tenant is re-activated.
    - The Tenant Admin is re-activated.
    - Supervisors and Agents are NOT re-activated automatically; they keep
      whatever is_active value they had (they may have been disabled
      individually by an administrator).

    Returns (True, None) on success or (False, reason) on failure.
    """
    subscription = _sync_subscription(tenant)
    if subscription is None or subscription.status != 'ACTIVE':
        return False, 'An ACTIVE subscription is required before unblocking this tenant.'

    tenant.is_active = True
    tenant.save(update_fields=['is_active'])
    tenant.users.filter(role=User.TENANT_ADMIN).update(is_active=True)
    return True, None