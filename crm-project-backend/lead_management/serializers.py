from rest_framework import serializers
from .models import (
    lead_management, LeadFollowUp, LeadFAQ, 
    LeadFollowUpFAQAnswer, Customer, LeadSource, IndustryType, 
    Priority, PipelineStage, LeadStatus, Project
)
from api.serializers import CustomUserDetailsSerializer
from api.cache_utils import get_product_name_map
from django.contrib.auth import get_user_model
from django.contrib.auth.hashers import make_password
from django.db import transaction

User = get_user_model()


def resolve_product_names_list(items):
    """
    Normalizes a list of products (which might contain IDs, dicts, or strings)
    into a clean list of product name strings. Drops unresolvable raw digits or empty values.
    """
    if not items:
        return []
    if not isinstance(items, list):
        items = [items]

    has_digit_ids = False
    for item in items:
        if isinstance(item, int) or (isinstance(item, str) and item.strip().isdigit()):
            has_digit_ids = True
            break
        if isinstance(item, dict):
            val = item.get("name") or item.get("product") or item.get("product_name") or ""
            if isinstance(val, int) or (isinstance(val, str) and str(val).strip().isdigit()):
                has_digit_ids = True
                break

    prod_map = get_product_name_map() if has_digit_ids else {}

    resolved = []
    for item in items:
        if not item:
            continue
        if isinstance(item, dict):
            val = item.get("name") or item.get("product") or item.get("product_name") or ""
            val_str = str(val).strip()
            if val_str.isdigit():
                name = prod_map.get(int(val_str))
                if name:
                    resolved.append(name)
            elif val_str:
                resolved.append(val_str)
        elif isinstance(item, int) or (isinstance(item, str) and str(item).strip().isdigit()):
            name = prod_map.get(int(str(item).strip()))
            if name:
                resolved.append(name)
        elif isinstance(item, str):
            val_str = item.strip()
            if val_str and not val_str.isdigit():
                resolved.append(val_str)

    seen = set()
    out = []
    for x in resolved:
        if x not in seen:
            seen.add(x)
            out.append(x)
    return out


def normalize_product_items(raw_items):
    """
    Normalize a list of product-pricing rows into clean dicts:
    [{"product_id": int|None, "name": str, "quantity": float, "price": float}, ...]
    """
    if not raw_items:
        return []
    if isinstance(raw_items, str):
        import json
        try:
            raw_items = json.loads(raw_items)
        except Exception:
            raw_items = [x.strip() for x in raw_items.split(",") if x.strip()]
    if not isinstance(raw_items, list):
        raw_items = [raw_items]

    needs_map = False
    for item in raw_items:
        if isinstance(item, int) or (isinstance(item, str) and item.strip().isdigit()):
            needs_map = True
            break
        if isinstance(item, dict):
            raw_name = item.get("name") or item.get("product") or item.get("product_name") or ""
            if isinstance(raw_name, int) or (isinstance(raw_name, str) and raw_name.strip().isdigit()):
                needs_map = True
                break

    prod_map = get_product_name_map() if needs_map else {}
    normalized = []

    for item in raw_items:
        if not item:
            continue
        pid = None
        name = ""
        qty = 1
        price = 0.0

        if isinstance(item, dict):
            raw_pid = item.get("product_id") or item.get("id")
            if raw_pid is not None and str(raw_pid).strip().isdigit():
                pid = int(str(raw_pid).strip())
            raw_name = item.get("name") or item.get("product") or item.get("product_name") or ""
            raw_name_str = str(raw_name).strip()
            if raw_name_str.isdigit():
                pid = pid or int(raw_name_str)
                name = prod_map.get(int(raw_name_str), "")
            else:
                name = raw_name_str
            try:
                raw_qty = item.get("quantity") if item.get("quantity") is not None else item.get("qty", 1)
                qty = float(raw_qty) if raw_qty not in ("", None) else 1
                if qty <= 0:
                    qty = 1
                if qty == int(qty):
                    qty = int(qty)
            except (TypeError, ValueError):
                qty = 1
            try:
                raw_price = (
                    item.get("price")
                    if item.get("price") not in ("", None)
                    else item.get("unit_price", item.get("value", 0))
                )
                price = round(max(0.0, float(raw_price or 0)), 2)
            except (TypeError, ValueError):
                price = 0.0
        elif isinstance(item, int) or (isinstance(item, str) and item.strip().isdigit()):
            pid = int(str(item).strip())
            name = prod_map.get(pid, "")
        elif isinstance(item, str):
            name = item.strip()

        if name and name.lower() not in ("product", "null", "undefined", "none"):
            entry = {
                "product_id": pid,
                "name": name,
                "quantity": qty,
                "price": price,
            }
            if isinstance(item, dict):
                raw_dlp_start = str(item.get("dlp_start_date") or "").strip() or None
                raw_dlp_end = str(item.get("dlp_end_date") or "").strip() or None
                raw_dlp_months = item.get("dlp_duration_months")
                dlp_months = None
                if raw_dlp_months not in ("", None):
                    try:
                        parsed_m = int(raw_dlp_months)
                        if parsed_m > 0:
                            dlp_months = parsed_m
                    except (TypeError, ValueError):
                        dlp_months = None
                if raw_dlp_start or raw_dlp_end or dlp_months:
                    entry["dlp_duration_months"] = dlp_months
                    entry["dlp_start_date"] = raw_dlp_start
                    entry["dlp_end_date"] = raw_dlp_end
                raw_gst = (
                    item.get("gst_percentage")
                    if item.get("gst_percentage") not in ("", None)
                    else item.get("gst_percent")
                )
                if raw_gst not in ("", None):
                    try:
                        gst_pct = round(max(0.0, min(100.0, float(raw_gst))), 2)
                        entry["gst_percentage"] = int(gst_pct) if gst_pct == int(gst_pct) else gst_pct
                    except (TypeError, ValueError):
                        pass
            normalized.append(entry)

    return normalized


def _serialize_branch_brief(obj):
    branch = getattr(obj, "branch", None)
    if not branch:
        return None
    return {
        "id": branch.id,
        "name": branch.name,
        "branch_code": branch.branch_code,
        "city": branch.city,
        "state": branch.state,
        "is_head_office": branch.is_head_office,
    }


class CustomerSerializer(serializers.ModelSerializer):
    sales_executive_details = CustomUserDetailsSerializer(
        source="sales_executive",
        read_only=True
    )
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    branch_details = serializers.SerializerMethodField()

    def get_branch_details(self, obj):
        return _serialize_branch_brief(obj)
    customer_status_display = serializers.CharField(
        source="get_customer_status_display",
        read_only=True
    )
    payment_terms_display = serializers.CharField(
        source="get_payment_terms_display",
        read_only=True
    )
    industry_category = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
        allow_null=True
    )
    lead_source = serializers.CharField(
        max_length=100,
        required=False,
        allow_blank=True,
        allow_null=True
    )
    city = serializers.CharField(max_length=100, required=False, allow_blank=True, allow_null=True)
    state = serializers.CharField(max_length=100, required=False, allow_blank=True, allow_null=True)
    contact_person = serializers.CharField(max_length=200, required=False, allow_blank=True, allow_null=True)
    billing_address = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    password = serializers.CharField(
        max_length=255,
        required=False,
        allow_blank=True,
        allow_null=True,
        write_only=True
    )
    industry_category_display = serializers.SerializerMethodField()
    lead_source_display = serializers.SerializerMethodField()

    def get_industry_category_display(self, obj):
        val = getattr(obj, "industry_category", "") or ""
        return dict(IndustryType.choices).get(val, val)

    def get_lead_source_display(self, obj):
        val = getattr(obj, "lead_source", "") or ""
        return dict(LeadSource.choices).get(val, val)

    has_project = serializers.SerializerMethodField()

    def get_has_project(self, obj):
        cache = getattr(obj, "_prefetched_objects_cache", {})
        if "projects" in cache:
            return len(cache["projects"]) > 0
        return obj.projects.exists()

    referral_points = serializers.SerializerMethodField()
    referred_leads = serializers.SerializerMethodField()

    def get_referral_points(self, obj):
        cache = getattr(obj, "_prefetched_objects_cache", {})
        if "referred_leads" in cache:
            return len(cache["referred_leads"])
        return obj.referred_leads.count()

    def get_referred_leads(self, obj):
        cache = getattr(obj, "_prefetched_objects_cache", {})
        if "referred_leads" in cache:
            leads = sorted(
                cache["referred_leads"],
                key=lambda l: l.created_at.timestamp() if l.created_at else 0,
                reverse=True,
            )
        else:
            leads = obj.referred_leads.all().order_by('-created_at')
        return [
            {
                'id': l.id,
                'enquiry_date': str(l.enquiry_date) if l.enquiry_date else None,
                'company_name': l.company_name or 'N/A',
                'contact_person': l.contact_person or '',
                'mobile_number': l.mobile_number or '',
                'email_address': l.email_address or '',
                'lead_source': l.lead_source or '',
                'pipeline_stage': l.pipeline_stage,
                'pipeline_stage_display': l.get_pipeline_stage_display(),
                'status': l.status,
                'status_display': l.get_status_display(),
                'is_converted': l.is_converted,
                'converted_customer_id': l.converted_to_customer_id,
                'created_at': l.created_at.isoformat() if l.created_at else None,
                'points': 1,
            }
            for l in leads
        ]

    class Meta:
        model = Customer
        fields = "__all__"
        read_only_fields = ('id', 'customer_code', 'created_at', 'updated_at')

    def create(self, validated_data):
        raw_password = validated_data.pop("password", None)
        if raw_password is not None and str(raw_password).strip():
            validated_data["password"] = make_password(str(raw_password))
        else:
            validated_data["password"] = None
        if not validated_data.get("branch") and validated_data.get("lead"):
            lead_obj = validated_data["lead"]
            if getattr(lead_obj, "branch", None):
                validated_data["branch"] = lead_obj.branch
        return super().create(validated_data)

    def update(self, instance, validated_data):
        raw_password = validated_data.pop("password", None)
        if raw_password is not None and str(raw_password).strip():
            validated_data["password"] = make_password(str(raw_password))
        return super().update(instance, validated_data)

    def validate_email(self, value):
        if value:
            return str(value).strip().lower()
        return value

    def validate_contact_number(self, value):
        if value:
            value = value.strip()
            qs = Customer.objects.filter(contact_number=value)
            if self.instance:
                qs = qs.exclude(id=self.instance.id)
            if qs.exists():
                raise serializers.ValidationError(
                    "Customer with this contact number already exists."
                )
        return value

    def to_representation(self, instance):
        data = super().to_representation(instance)
        raw_purchased = instance.product_purchased
        if raw_purchased and isinstance(raw_purchased, list):
            prod_map = None
            resolved = []
            for item in raw_purchased:
                if isinstance(item, dict):
                    p_name = item.get("product") or item.get("name") or item.get("product_name") or ""
                    p_str = str(p_name).strip()
                    if p_str.isdigit():
                        if prod_map is None:
                            prod_map = get_product_name_map()
                        resolved_name = prod_map.get(int(p_str))
                        if resolved_name:
                            item_copy = dict(item)
                            item_copy["product"] = resolved_name
                            resolved.append(item_copy)
                    elif p_str:
                        resolved.append(item)
                elif isinstance(item, (int, float)) or (isinstance(item, str) and str(item).strip().isdigit()):
                    if prod_map is None:
                        prod_map = get_product_name_map()
                    resolved_name = prod_map.get(int(str(item).strip()))
                    if resolved_name:
                        resolved.append({"product": resolved_name, "value": None})
                elif isinstance(item, str) and item.strip() and not item.strip().isdigit():
                    resolved.append({"product": item.strip(), "value": None})
            data['product_purchased'] = resolved
        return data


class LeadFAQSerializer(serializers.ModelSerializer):
    class Meta:
        model = LeadFAQ
        fields = ["id", "question", "is_active", "sort_order"]


class LeadFollowUpFAQAnswerSerializer(serializers.ModelSerializer):
    faq_question = serializers.CharField(source="faq.question", read_only=True)

    class Meta:
        model = LeadFollowUpFAQAnswer
        fields = ["id", "faq", "faq_question", "answer"]
        read_only_fields = ["id", "faq_question"]


class LeadFollowUpSerializer(serializers.ModelSerializer):
    faq_answers = LeadFollowUpFAQAnswerSerializer(many=True, required=False)
    created_by_details = CustomUserDetailsSerializer(
        source="created_by",
        read_only=True
    )
    lead_company_name = serializers.CharField(
        source="lead.company_name",
        read_only=True
    )
    site_name = serializers.CharField(
        source="site.name",
        read_only=True
    )
    site_shortcut = serializers.CharField(
        source="site.site_shortcut",
        read_only=True
    )
    site_details = serializers.SerializerMethodField()

    def get_site_details(self, obj):
        if not obj.site:
            return None
        return {
            "id": obj.site.id,
            "name": obj.site.name,
            "site_shortcut": obj.site.site_shortcut,
            "city": obj.site.city,
            "state": obj.site.state,
        }
    # Display fields
    followup_mode_display = serializers.CharField(
        source="get_followup_mode_display", 
        read_only=True
    )
    client_response_display = serializers.CharField(
        source="get_client_response_display", 
        read_only=True
    )
    decision_maker_contacted_display = serializers.CharField(
        source="get_decision_maker_contacted_display", 
        read_only=True
    )
    budget_status_display = serializers.CharField(
        source="get_budget_status_display", 
        read_only=True
    )
    timeline_urgency_display = serializers.CharField(
        source="get_timeline_urgency_display", 
        read_only=True
    )
    pain_point_urgency_display = serializers.CharField(
        source="get_pain_point_urgency_display", 
        read_only=True
    )
    next_followup_mode_display = serializers.CharField(
        source="get_next_followup_mode_display", 
        read_only=True
    )
    current_stage_display = serializers.CharField(
        source="get_current_stage_display", 
        read_only=True
    )
    move_to_stage_display = serializers.CharField(
        source="get_move_to_stage_display", 
        read_only=True
    )

    class Meta:
        model = LeadFollowUp
        fields = [
            "id",
            "followup_number",
            "lead",
            "lead_company_name",
            "site",
            "site_name",
            "site_shortcut",
            "site_details",
            # Follow-up Details
            "followup_date",
            "followup_time",
            "followup_mode",
            "followup_mode_display",
            # Stage & Response
            "current_stage",
            "current_stage_display",
            "move_to_stage",
            "move_to_stage_display",
            "client_response",
            "client_response_display",
            # Discussion Notes
            "discussion_summary",
            "commitment_client",
            "commitment_us",
            # Qualifying Questions
            "decision_maker_contacted",
            "decision_maker_contacted_display",
            "timeline_urgency",
            "timeline_urgency_display",
            "pain_point_urgency",
            "pain_point_urgency_display",
            "budget_status",
            "budget_status_display",
            "competition",
            "number_of_users",
            "competitors_list",
            # Next Follow-up
            "next_followup_date",
            "next_followup_mode",
            "next_followup_mode_display",
            "additional_remarks",
            "ready_to_send_quotation",
            "products_interested",
            "amount",
            # System fields
            "status",
            "created_by",
            "created_by_details",
            "created_at",
            "faq_answers",
        ]
        read_only_fields = ["id", "followup_number", "created_by", "created_at"]

    def validate(self, attrs):
        if self.instance is None and not attrs.get("next_followup_date"):
            raise serializers.ValidationError({"next_followup_date": "Next follow-up date is required."})
        if "next_followup_date" in attrs and not attrs.get("next_followup_date"):
            raise serializers.ValidationError({"next_followup_date": "Next follow-up date is required."})
        return super().validate(attrs)

    @transaction.atomic
    def create(self, validated_data):
        request = self.context.get("request")
        faq_data = validated_data.pop("faq_answers", [])
        
        if request and request.user.is_authenticated:
            validated_data["created_by"] = request.user
            
        if "products_interested" in validated_data and validated_data["products_interested"] is not None:
            validated_data["products_interested"] = resolve_product_names_list(validated_data["products_interested"])

        followup = LeadFollowUp.objects.create(**validated_data)
        
        # ✅ Update lead's products if provided
        if followup.products_interested is not None:
            lead = followup.lead
            lead.product_interested = followup.products_interested
            lead.save(update_fields=['product_interested'])
        
        for item in faq_data:
            LeadFollowUpFAQAnswer.objects.create(followup=followup, **item)
        
        return followup

    @transaction.atomic
    def update(self, instance, validated_data):
        faq_data = validated_data.pop("faq_answers", None)
        
        if "products_interested" in validated_data and validated_data["products_interested"] is not None:
            validated_data["products_interested"] = resolve_product_names_list(validated_data["products_interested"])

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        
        instance.save()
        
        # ✅ Update lead's products if provided
        if instance.products_interested is not None:
            lead = instance.lead
            lead.product_interested = instance.products_interested
            lead.save(update_fields=['product_interested'])
        
        if faq_data is not None:
            instance.faq_answers.all().delete()
            for item in faq_data:
                LeadFollowUpFAQAnswer.objects.create(followup=instance, **item)
        
        return instance

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if instance.products_interested is not None:
            data["products_interested"] = resolve_product_names_list(instance.products_interested)
        return data



class LeadSerializer(serializers.ModelSerializer):
    assigned_executive_details = CustomUserDetailsSerializer(
        source="assigned_executive", 
        read_only=True
    )
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    branch_details = serializers.SerializerMethodField()

    def get_branch_details(self, obj):
        return _serialize_branch_brief(obj)
    created_by_details = CustomUserDetailsSerializer(
        source="created_by", 
        read_only=True
    )
    followups = LeadFollowUpSerializer(many=True, read_only=True)
    ready_to_send_quotation = serializers.SerializerMethodField()

    def get_ready_to_send_quotation(self, obj):
        cache = getattr(obj, "_prefetched_objects_cache", {})
        if "followups" in cache:
            has_ready_followup = any(f.ready_to_send_quotation for f in cache["followups"])
        else:
            has_ready_followup = obj.followups.filter(ready_to_send_quotation=True).exists()
        if not has_ready_followup:
            return False

        if "quotations" in cache:
            if len(cache["quotations"]) > 0:
                return False
        elif obj.quotations.exists():
            return False

        if obj.mobile_number:
            digits = "".join(filter(str.isdigit, str(obj.mobile_number)))
            if digits:
                mobile_digits_set = self.context.get("quotation_mobile_digits")
                if mobile_digits_set is None:
                    from quotation.models import Quotation
                    raw_mobiles = Quotation.objects.exclude(mobile_number__isnull=True).exclude(mobile_number="").values_list("mobile_number", flat=True)
                    mobile_digits_set = set()
                    for m in raw_mobiles:
                        qd = "".join(filter(str.isdigit, str(m)))
                        if qd:
                            mobile_digits_set.add(qd)
                            if len(qd) >= 10:
                                mobile_digits_set.add(qd[-10:])
                    self.context["quotation_mobile_digits"] = mobile_digits_set

                target_10 = digits[-10:] if len(digits) >= 10 else digits
                if digits in mobile_digits_set or target_10 in mobile_digits_set:
                    return False

        return True

    # Display fields - now just return the value directly
    lead_source_display = serializers.CharField(source="lead_source", read_only=True)
    referred_by_customer_details = serializers.SerializerMethodField()

    def get_referred_by_customer_details(self, obj):
        cust = getattr(obj, "referred_by_customer", None)
        if not cust:
            return None
        return {
            "id": cust.id,
            "customer_code": cust.customer_code,
            "name": cust.name,
            "contact_person": cust.contact_person,
            "contact_number": cust.contact_number,
        }

    industry_type_display = serializers.CharField(source="industry_type", read_only=True)
    priority_display = serializers.CharField(
        source="get_priority_display", 
        read_only=True
    )
    pipeline_stage_display = serializers.CharField(
        source="get_pipeline_stage_display", 
        read_only=True
    )
    status_display = serializers.CharField(
        source="get_status_display", 
        read_only=True
    )

    class Meta:
        model = lead_management
        fields = [
            "id",
            "enquiry_date",
            "company_name",
            "mobile_number",
            "linkedin_profile_url",
            "state",
            "product_interested",
            "amount",
            "expected_closure_date",
            "lead_source",
            "lead_source_display",
            "referred_by_customer",
            "referred_by_customer_details",
            "contact_person",
            "email_address",
            "city",
            "industry_type",
            "industry_type_display",
            "expected_budget",
            "priority",
            "priority_display",
            "assigned_executive",
            "assigned_executive_details",
            "branch",
            "branch_name",
            "branch_details",
            "followup_date",
            "last_followup_date",
            "pipeline_stage",
            "pipeline_stage_display",
            "is_tally_user",
            "tally_number",
            "requirement_details",
            "remarks",
            "status",
            "status_display",
            "gst_number",
            "pan_number",
            "msme_number",
            "address",
            "created_by",
            "created_by_details",
            "created_at",
            "updated_at",
            "converted_to_customer",
            "is_converted",
            "ready_to_send_quotation",
            "followups",
        ]
        read_only_fields = ("id", "created_by", "created_at", "updated_at")

    def validate_mobile_number(self, value):
        if not value:
            return value

        digits = "".join(filter(str.isdigit, str(value)))
        if not digits:
            return value

        target_digits = digits[-10:] if len(digits) >= 10 else digits

        qs = lead_management.objects.exclude(mobile_number__isnull=True).exclude(mobile_number="").select_related('created_by', 'assigned_executive')
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)

        for existing_lead in qs:
            existing_digits = "".join(filter(str.isdigit, str(existing_lead.mobile_number)))
            if existing_digits:
                if existing_digits == digits or (
                    len(existing_digits) >= 10 and len(digits) >= 10 and existing_digits[-10:] == target_digits
                ):
                    assigned_user = existing_lead.assigned_executive
                    creator = existing_lead.created_by
                    target_user = assigned_user or creator
                    first_last = f"{getattr(target_user, 'first_name', '')} {getattr(target_user, 'last_name', '')}".strip() if target_user else ""
                    person_name = first_last if first_last else (getattr(target_user, 'email', '') if target_user and getattr(target_user, 'email', '') else "Staff")
                    person_email = getattr(target_user, 'email', '') if target_user and getattr(target_user, 'email', '') else "No email"
                    if assigned_user:
                        msg = f"This lead is already assigned to {person_name} ({person_email})."
                    else:
                        msg = f"This lead has already been added by {person_name} ({person_email})."
                    raise serializers.ValidationError(msg)

        return value

    @transaction.atomic
    def create(self, validated_data):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            validated_data["created_by"] = request.user
        if "product_interested" in validated_data and validated_data["product_interested"] is not None:
            validated_data["product_interested"] = resolve_product_names_list(validated_data["product_interested"])
        lead = lead_management.objects.create(**validated_data)
        return lead

    @transaction.atomic
    def update(self, instance, validated_data):
        if "product_interested" in validated_data and validated_data["product_interested"] is not None:
            validated_data["product_interested"] = resolve_product_names_list(validated_data["product_interested"])
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if instance.product_interested is not None:
            data["product_interested"] = resolve_product_names_list(instance.product_interested)
        return data


class ProjectSerializer(serializers.ModelSerializer):
    customer_details = CustomerSerializer(source="customer", read_only=True)
    site_details = serializers.SerializerMethodField()
    project_executive_details = CustomUserDetailsSerializer(
        source="project_executive",
        read_only=True
    )
    created_by_details = CustomUserDetailsSerializer(
        source="created_by",
        read_only=True
    )
    project_stage_display = serializers.CharField(
        source="get_project_stage_display",
        read_only=True
    )
    priority_display = serializers.CharField(
        source="get_priority_display",
        read_only=True
    )
    technicians_details = CustomUserDetailsSerializer(
        source="technicians",
        many=True,
        read_only=True
    )
    has_amc = serializers.SerializerMethodField()
    amc_contract_number = serializers.SerializerMethodField()
    amc_contract_id = serializers.SerializerMethodField()
    amc_service_frequency = serializers.SerializerMethodField()
    amc_no_of_visits = serializers.SerializerMethodField()
    technician_approvals = serializers.SerializerMethodField()
    approval_summary = serializers.SerializerMethodField()

    def _get_approval_payload(self, obj):
        from technician.approval_utils import build_approval_summary
        cache_attr = '_cached_approval_payload'
        if hasattr(obj, cache_attr):
            return getattr(obj, cache_attr)
        req = self.context.get('request') if self.context else None
        uid = getattr(req.user, 'id', None) if req and getattr(req, 'user', None) and req.user.is_authenticated else None
        payload = build_approval_summary(obj, current_user_id=uid)
        setattr(obj, cache_attr, payload)
        return payload

    def get_technician_approvals(self, obj):
        return self._get_approval_payload(obj)['technician_approvals']

    def get_approval_summary(self, obj):
        return self._get_approval_payload(obj)['approval_summary']

    def _get_latest_amc_contract(self, obj):
        cache_attr = '_cached_latest_amc_contract'
        if hasattr(obj, cache_attr):
            return getattr(obj, cache_attr)
        prefetched = getattr(obj, '_prefetched_objects_cache', None) or {}
        if 'amc_contracts' in prefetched:
            amcs = list(obj.amc_contracts.all())
            latest = max(amcs, key=lambda a: a.id) if amcs else None
        else:
            latest = obj.amc_contracts.order_by('-id').first()
        setattr(obj, cache_attr, latest)
        return latest

    def get_has_amc(self, obj):
        try:
            return hasattr(obj, 'amc_contracts') and self._get_latest_amc_contract(obj) is not None
        except Exception:
            return False

    def get_amc_contract_number(self, obj):
        try:
            amc = self._get_latest_amc_contract(obj)
            if amc:
                return amc.contract_id
        except Exception:
            pass
        return None

    def get_amc_contract_id(self, obj):
        try:
            amc = self._get_latest_amc_contract(obj)
            if amc:
                return amc.id
        except Exception:
            pass
        return None

    def get_amc_service_frequency(self, obj):
        try:
            amc = self._get_latest_amc_contract(obj)
            if amc:
                return amc.get_service_frequency_display() if hasattr(amc, 'get_service_frequency_display') else amc.service_frequency
        except Exception:
            pass
        return None

    def get_amc_no_of_visits(self, obj):
        try:
            amc = self._get_latest_amc_contract(obj)
            if amc:
                return amc.no_of_visits
        except Exception:
            pass
        return None

    def get_site_details(self, obj):
        if not obj.site:
            return None
        return {
            "id": obj.site.id,
            "name": obj.site.name,
            "site_shortcut": obj.site.site_shortcut,
            "city": obj.site.city,
            "state": obj.site.state,
            "address": obj.site.address,
            "pincode": obj.site.pincode,
            "capacity_cars": obj.site.capacity_cars,
            "amount": str(obj.site.amount) if obj.site.amount is not None else "0",
            "model": obj.site.model or "",
            "width": obj.site.width or "",
            "length": obj.site.length or "",
            "height": obj.site.height or "",
            "pit_depth": obj.site.pit_depth or "",
            "types_of_car": obj.site.types_of_car or "",
            "weight": obj.site.weight or "",
            "remark": obj.site.remark or "",
        }

    class Meta:
        model = Project
        fields = "__all__"
        read_only_fields = ('id', 'project_code', 'created_at', 'updated_at')

    @transaction.atomic
    def create(self, validated_data):
        request = self.context.get("request")
        if request and request.user.is_authenticated and "created_by" not in validated_data:
            validated_data["created_by"] = request.user
        if "product_items" in validated_data:
            items = normalize_product_items(validated_data.get("product_items"))
            validated_data["product_items"] = items
            if items and not validated_data.get("product"):
                validated_data["product"] = [it["name"] for it in items]
            elif "product" in validated_data and validated_data["product"] is not None:
                validated_data["product"] = resolve_product_names_list(validated_data["product"])
            dlp_starts = [it["dlp_start_date"] for it in items if it.get("dlp_start_date")]
            dlp_ends = [it["dlp_end_date"] for it in items if it.get("dlp_end_date")]
            dlp_months_vals = [it["dlp_duration_months"] for it in items if it.get("dlp_duration_months")]
            if dlp_starts and not validated_data.get("dlp_start_date"):
                validated_data["dlp_start_date"] = min(dlp_starts)
            if dlp_ends and not validated_data.get("dlp_end_date"):
                validated_data["dlp_end_date"] = max(dlp_ends)
            if dlp_months_vals and not validated_data.get("dlp_duration_months") and len(set(dlp_months_vals)) == 1:
                validated_data["dlp_duration_months"] = dlp_months_vals[0]
        elif "product" in validated_data and validated_data["product"] is not None:
            validated_data["product"] = resolve_product_names_list(validated_data["product"])
        from api.tax_utils import apply_project_gst_totals
        apply_project_gst_totals(validated_data, instance=None)
        technicians_data = validated_data.pop('technicians', None)
        project = Project.objects.create(**validated_data)
        if technicians_data is not None:
            project.technicians.set(technicians_data)
        return project

    @transaction.atomic
    def update(self, instance, validated_data):
        if "product_items" in validated_data:
            items = normalize_product_items(validated_data.get("product_items"))
            validated_data["product_items"] = items
            if "product" not in validated_data:
                validated_data["product"] = [it["name"] for it in items]
            dlp_starts = [it["dlp_start_date"] for it in items if it.get("dlp_start_date")]
            dlp_ends = [it["dlp_end_date"] for it in items if it.get("dlp_end_date")]
            dlp_months_vals = [it["dlp_duration_months"] for it in items if it.get("dlp_duration_months")]
            if "dlp_start_date" not in validated_data or validated_data.get("dlp_start_date") is None:
                validated_data["dlp_start_date"] = min(dlp_starts) if dlp_starts else None
            if "dlp_end_date" not in validated_data or validated_data.get("dlp_end_date") is None:
                validated_data["dlp_end_date"] = max(dlp_ends) if dlp_ends else None
            if "dlp_duration_months" not in validated_data or validated_data.get("dlp_duration_months") is None:
                validated_data["dlp_duration_months"] = (
                    dlp_months_vals[0] if dlp_months_vals and len(set(dlp_months_vals)) == 1 else None
                )
        if "product" in validated_data and validated_data["product"] is not None:
            validated_data["product"] = resolve_product_names_list(validated_data["product"])
        from api.tax_utils import apply_project_gst_totals
        apply_project_gst_totals(validated_data, instance=instance)
        technicians_data = validated_data.pop('technicians', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if technicians_data is not None:
            instance.technicians.set(technicians_data)
            from technician.approval_utils import prune_unassigned_approvals
            prune_unassigned_approvals(instance, 'project')
        return instance

    def to_representation(self, instance):
        data = super().to_representation(instance)
        if instance.product is not None:
            data["product"] = resolve_product_names_list(instance.product)
        data["product_items"] = normalize_product_items(getattr(instance, "product_items", None))
        return data