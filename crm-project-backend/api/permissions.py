from rest_framework.permissions import BasePermission

def is_admin_or_subadmin(user):
    """
    Helper to check if user has admin or sub-admin level access.
    """
    if not (user and user.is_authenticated):
        return False
    if user.is_superuser:
        return True
    role_name = getattr(getattr(user, 'role', None), 'name', '') or ''
    return role_name.lower() in ('admin', 'sub-admin', 'subadmin')


def can_view_all_module_records(user, module_key):
    """
    Return True if user is admin/subadmin or has explicit `view` permission
    for `module_key` on their assigned Role (excluding technician/customer).
    """
    if is_admin_or_subadmin(user):
        return True
    if not (user and user.is_authenticated):
        return False
    role = getattr(user, 'role', None)
    role_name = (getattr(role, 'name', '') or '').lower()
    if not role_name or role_name == 'customer' or 'technician' in role_name or getattr(user, 'is_customer', False):
        return False
    perms = getattr(role, 'permissions', None)
    if isinstance(perms, dict) and module_key in perms:
        return bool((perms.get(module_key) or {}).get('view'))
    return role_name == 'manager'


class IsAdminOrSubAdmin(BasePermission):
    """
    Allow access to:
      - superuser (treated as admin)
      - users with role 'admin'
      - users with role 'sub-admin'
    Deny others.
    """
    def has_permission(self, request, view):
        return is_admin_or_subadmin(request.user)
    

  
class StaffObjectPermission(BasePermission):
    """
    Object-level permissions:
      - superuser/admin (same power): full control (retrieve, update, delete)
      - sub-admin: can retrieve and update, but cannot delete
      - others: no object-level access
    """

    def has_object_permission(self, request, view, obj):
        user = request.user
        if not (user and user.is_authenticated):
            return False

        # is admin-like (superuser or role == 'admin')
        role_name = getattr(getattr(user, 'role', None), 'name', '') or ''
        is_admin_like = user.is_superuser or role_name.lower() == 'admin'
        is_subadmin = role_name.lower() == 'sub-admin'

        # Admin-like: allow everything
        if is_admin_like:
            return True

        # Subadmin: allow GET, PUT, PATCH but NOT DELETE
        if is_subadmin:
            if request.method == 'DELETE':
                return False
            return True

        # Others: deny
        return False