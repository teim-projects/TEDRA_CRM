import re
from django.conf import settings
from django.core.mail import get_connection


def normalize_smtp_password(raw_password):
    """Strip outer whitespace and remove spaces inside 4x4 Google App Passwords."""
    if raw_password is None:
        return ""
    val = str(raw_password).strip()
    compact = re.sub(r"\s+", "", val)
    if re.fullmatch(r"[A-Za-z0-9]{16}", compact) and " " in val:
        return compact
    return val


def _extract_customer_branch(customer):
    if not customer:
        return None
    if getattr(customer, "branch", None):
        return customer.branch
    lead = getattr(customer, "lead", None)
    if lead and getattr(lead, "branch", None):
        return lead.branch
    return None


def resolve_branch_from_context(branch_id=None, category=None, record_id=None):
    """Resolve BranchManagement from explicit branch_id or linked CRM entity."""
    from .models import BranchManagement

    if branch_id not in (None, "", "null", "undefined"):
        try:
            branch = BranchManagement.objects.filter(id=int(branch_id)).first()
            if branch:
                return branch
        except (TypeError, ValueError):
            pass

    if not record_id:
        return None

    try:
        rec_pk = int(record_id)
    except (TypeError, ValueError):
        return None

    cat = (category or "").strip().lower()

    if cat in ("lead", "leads"):
        from lead_management.models import lead_management

        lead = lead_management.objects.select_related("branch").filter(id=rec_pk).first()
        return lead.branch if lead else None

    if cat in ("customer", "customers"):
        from lead_management.models import Customer

        cust = (
            Customer.objects.select_related("branch", "lead__branch")
            .filter(id=rec_pk)
            .first()
        )
        return _extract_customer_branch(cust)

    if cat in ("followup", "followups", "follow-up"):
        from lead_management.models import LeadFollowUp

        fu = LeadFollowUp.objects.select_related("lead__branch").filter(id=rec_pk).first()
        return fu.lead.branch if fu and fu.lead else None

    if cat in ("quotation", "quotations"):
        from quotation.models import Quotation

        quot = (
            Quotation.objects.select_related(
                "lead__branch", "lead__converted_to_customer__branch"
            )
            .filter(id=rec_pk)
            .first()
        )
        if quot and quot.lead:
            if getattr(quot.lead, "branch", None):
                return quot.lead.branch
            if getattr(quot.lead, "converted_to_customer", None):
                return _extract_customer_branch(quot.lead.converted_to_customer)
        return None

    if cat in ("project", "projects"):
        from lead_management.models import Project

        proj = (
            Project.objects.select_related("customer__branch", "customer__lead__branch")
            .filter(id=rec_pk)
            .first()
        )
        return _extract_customer_branch(proj.customer) if proj else None

    if cat in ("amc", "amcs", "amc_contract"):
        from amc.models import AMCContract

        amc = (
            AMCContract.objects.select_related(
                "customer__branch",
                "customer__lead__branch",
                "project__customer__branch",
            )
            .filter(id=rec_pk)
            .first()
        )
        if amc:
            return _extract_customer_branch(amc.customer) or (
                _extract_customer_branch(amc.project.customer) if amc.project else None
            )
        return None

    if cat in ("service", "services", "amc_service"):
        from amc.models import AMCService

        svc = (
            AMCService.objects.select_related(
                "customer__branch",
                "customer__lead__branch",
                "amc_contract__customer__branch",
                "project__customer__branch",
            )
            .filter(id=rec_pk)
            .first()
        )
        if svc:
            return (
                _extract_customer_branch(svc.customer)
                or (_extract_customer_branch(svc.amc_contract.customer) if svc.amc_contract else None)
                or (_extract_customer_branch(svc.project.customer) if svc.project else None)
            )
        return None

    if cat in ("invoice", "invoices"):
        from invoice_billing.models import Invoice

        inv = (
            Invoice.objects.select_related(
                "customer__branch",
                "customer__lead__branch",
                "project__customer__branch",
                "amc_contract__customer__branch",
            )
            .filter(id=rec_pk)
            .first()
        )
        if inv:
            return (
                _extract_customer_branch(inv.customer)
                or (_extract_customer_branch(inv.project.customer) if inv.project else None)
                or (_extract_customer_branch(inv.amc_contract.customer) if inv.amc_contract else None)
            )
        return None

    if cat in ("ticket", "tickets"):
        from customer.models import CustomerTicket

        tkt = (
            CustomerTicket.objects.select_related("customer__branch", "customer__lead__branch")
            .filter(id=rec_pk)
            .first()
        )
        return _extract_customer_branch(tkt.customer) if tkt else None

    return None


def build_branch_smtp_connection(branch):
    """Build a Django SMTP connection and formatted From address for a BranchManagement."""
    sender_email = branch.effective_smtp_email
    password = branch.smtp_app_password
    if not sender_email or not password:
        return None, None

    conn = get_connection(
        backend="django.core.mail.backends.smtp.EmailBackend",
        host=(branch.smtp_host or getattr(settings, "EMAIL_HOST", "smtp.gmail.com")).strip(),
        port=int(branch.smtp_port or getattr(settings, "EMAIL_PORT", 587)),
        username=sender_email,
        password=password,
        use_tls=bool(branch.smtp_use_tls),
        fail_silently=False,
    )
    from_email = f"{branch.name} <{sender_email}>" if branch.name else sender_email
    return conn, from_email


def resolve_email_connection(branch_id=None, category=None, record_id=None):
    """
    Resolve (connection, from_email, branch) for sending CRM email.
    Raises ValueError with an actionable message if a target branch lacks mail credentials
    or if no SMTP configuration is available outside console mode.
    """
    from .models import BranchManagement

    branch = resolve_branch_from_context(
        branch_id=branch_id,
        category=category,
        record_id=record_id,
    )

    if branch is not None:
        if branch.has_mail_config:
            conn, from_email = build_branch_smtp_connection(branch)
            return conn, from_email, branch
        raise ValueError(
            f"Mail integration is not configured for branch '{branch.name}'. "
            f"Please add Sender Email ID and App Password in Administration -> Branches."
        )

    # No explicit/record branch linked: try .env settings first, then configured active Head Office/Branch
    env_password = getattr(settings, "EMAIL_HOST_PASSWORD", "")
    if env_password:
        return (
            get_connection(fail_silently=False),
            getattr(settings, "DEFAULT_FROM_EMAIL", "test@example.com"),
            None,
        )

    fallback_branch = (
        BranchManagement.objects.filter(is_active=True)
        .exclude(smtp_app_password__isnull=True)
        .exclude(smtp_app_password="")
        .order_by("-is_head_office", "id")
        .first()
    )
    if fallback_branch and fallback_branch.has_mail_config:
        conn, from_email = build_branch_smtp_connection(fallback_branch)
        return conn, from_email, fallback_branch

    if "console" in getattr(settings, "EMAIL_BACKEND", "").lower():
        return (
            get_connection(fail_silently=False),
            getattr(settings, "DEFAULT_FROM_EMAIL", "test@example.com"),
            None,
        )

    raise ValueError(
        "No Branch Email & App Password or system SMTP credentials are configured."
    )


def test_smtp_connection(host, port, username, password, use_tls=True):
    """Open and immediately close an SMTP connection to verify credentials."""
    if not username or not password:
        raise ValueError("Both Sender Email ID and App Password are required to test SMTP.")

    conn = get_connection(
        backend="django.core.mail.backends.smtp.EmailBackend",
        host=(host or "smtp.gmail.com").strip(),
        port=int(port or 587),
        username=username.strip(),
        password=password,
        use_tls=bool(use_tls),
        timeout=15,
        fail_silently=False,
    )
    conn.open()
    conn.close()
    return True
