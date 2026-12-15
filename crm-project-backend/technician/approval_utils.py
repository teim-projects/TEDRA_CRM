def _get_user_display_name(user):
    if not user:
        return ""
    name = f"{getattr(user, 'first_name', '') or ''} {getattr(user, 'last_name', '') or ''}".strip()
    return name or getattr(user, 'username', None) or getattr(user, 'email', '') or f"User #{user.id}"


def build_approval_summary(obj, current_user_id=None):
    """
    Build per-technician approval list and aggregate summary for an AMCService,
    AMCVisit, or Project using prefetched relations when available.
    """
    if obj is None:
        return {
            'technician_approvals': [],
            'approval_summary': {
                'assigned_count': 0,
                'approved_count': 0,
                'pending_count': 0,
                'all_approved': False,
                'any_approved': False,
                'my_approved': False,
                'my_approved_at': None,
                'is_assigned_to_me': False,
            },
        }

    assigned_users = []
    seen_ids = set()
    for u in obj.technicians.all():
        if u.id not in seen_ids:
            seen_ids.add(u.id)
            assigned_users.append(u)

    eng = getattr(obj, 'service_engineer', None)
    if eng and eng.id not in seen_ids:
        seen_ids.add(eng.id)
        assigned_users.append(eng)

    prefetched = getattr(obj, '_prefetched_objects_cache', None) or {}
    if 'technician_approvals' in prefetched:
        approvals = list(obj.technician_approvals.all())
    else:
        approvals = list(obj.technician_approvals.select_related('technician').all())

    approval_by_tech = {a.technician_id: a for a in approvals}

    approvals_list = []
    for u in assigned_users:
        app = approval_by_tech.get(u.id)
        approvals_list.append({
            'technician_id': u.id,
            'technician_name': _get_user_display_name(u),
            'approved': app is not None,
            'approved_at': app.approved_at.isoformat() if app and app.approved_at else None,
        })

    assigned_count = len(assigned_users)
    approved_count = sum(1 for item in approvals_list if item['approved'])
    my_entry = (
        next((item for item in approvals_list if item['technician_id'] == current_user_id), None)
        if current_user_id
        else None
    )

    return {
        'technician_approvals': approvals_list,
        'approval_summary': {
            'assigned_count': assigned_count,
            'approved_count': approved_count,
            'pending_count': max(0, assigned_count - approved_count),
            'all_approved': assigned_count > 0 and approved_count == assigned_count,
            'any_approved': approved_count > 0,
            'my_approved': bool(my_entry['approved']) if my_entry else False,
            'my_approved_at': my_entry['approved_at'] if my_entry else None,
            'is_assigned_to_me': my_entry is not None,
        },
    }


def prune_unassigned_approvals(instance, fk_field_name):
    """
    Remove stale TechnicianAssignmentApproval rows when a technician is
    unassigned from a service, visit, or project.
    """
    from .models import TechnicianAssignmentApproval

    assigned_ids = set(instance.technicians.values_list('id', flat=True))
    eng_id = getattr(instance, 'service_engineer_id', None)
    if eng_id:
        assigned_ids.add(eng_id)

    qs = TechnicianAssignmentApproval.objects.filter(**{fk_field_name: instance})
    if assigned_ids:
        qs.exclude(technician_id__in=assigned_ids).delete()
    else:
        qs.delete()
