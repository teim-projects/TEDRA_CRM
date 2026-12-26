from decimal import Decimal

VALID_GST_TYPES = ("CGST_SGST", "IGST", "NO_GST")


def _normalize_gst_type(validated_data, instance=None):
    gst_type = (
        validated_data.get("gst_type")
        or (getattr(instance, "gst_type", None) if instance is not None else None)
        or "CGST_SGST"
    ).strip().upper()
    if gst_type not in VALID_GST_TYPES:
        gst_type = "CGST_SGST"
    return gst_type


def _compute_items_gst_totals(items, gst_type):
    subtotal = 0.0
    gst_total = 0.0
    has_item_gst = False

    for it in (items or []):
        if not isinstance(it, dict):
            continue
        qty = max(0.0, float(it.get("quantity") or 1))
        price = max(0.0, float(it.get("price") or 0))
        row_sub = round(qty * price, 2)
        subtotal += row_sub
        if "gst_percentage" in it and it.get("gst_percentage") is not None:
            has_item_gst = True
            pct = max(0.0, min(100.0, float(it.get("gst_percentage") or 0)))
        else:
            pct = 0.0
        if gst_type != "NO_GST" and pct > 0:
            gst_total += round((row_sub * pct) / 100.0, 2)

    subtotal = round(subtotal, 2)
    gst_total = 0.0 if gst_type == "NO_GST" else round(gst_total, 2)
    return subtotal, gst_total, has_item_gst


def apply_product_tax_totals(validated_data, instance=None, total_field="annual_value"):
    """Compute per-product GST + extra tax and synchronize total_field & tax_amount."""
    items = validated_data.get(
        "product_items",
        getattr(instance, "product_items", None) or [],
    )
    gst_type = _normalize_gst_type(validated_data, instance=instance)
    validated_data["gst_type"] = gst_type
    products_total, gst_total, _ = _compute_items_gst_totals(items, gst_type)

    if products_total > 0:
        tax_base = products_total
    elif total_field in ("service_cost", "project_value"):
        try:
            tax_base = max(
                0.0,
                float(validated_data.get(total_field, getattr(instance, total_field, 0)) or 0),
            )
        except (TypeError, ValueError):
            tax_base = 0.0
    else:
        tax_base = 0.0

    if "has_extra_tax" in validated_data:
        has_extra_tax = bool(validated_data.get("has_extra_tax"))
    elif instance is not None:
        has_extra_tax = bool(
            getattr(instance, "has_extra_tax", False)
            or getattr(instance, "tax_type", "")
            or float(getattr(instance, "tax_value", 0) or 0) > 0
        )
    else:
        has_extra_tax = bool(
            validated_data.get("tax_type")
            or float(validated_data.get("tax_value", 0) or 0) > 0
        )
    validated_data["has_extra_tax"] = has_extra_tax

    if not has_extra_tax:
        validated_data["tax_type"] = ""
        validated_data["tax_mode"] = "percentage"
        validated_data["tax_value"] = Decimal("0.00")
        extra_tax = 0.0
    else:
        tax_mode = (
            validated_data.get("tax_mode", getattr(instance, "tax_mode", "percentage"))
            or "percentage"
        ).strip().lower()
        if tax_mode not in ("percentage", "fixed"):
            tax_mode = "percentage"
        validated_data["tax_mode"] = tax_mode

        raw_tax_val = validated_data.get("tax_value", getattr(instance, "tax_value", 0))
        try:
            tax_val = max(0.0, float(raw_tax_val or 0))
        except (TypeError, ValueError):
            tax_val = 0.0
        validated_data["tax_value"] = Decimal(f"{tax_val:.2f}")

        if tax_mode == "fixed":
            extra_tax = round(tax_val, 2)
        else:
            extra_tax = round((tax_base * tax_val) / 100.0, 2)

    combined_tax = round(gst_total + extra_tax, 2)
    validated_data["tax_amount"] = Decimal(f"{combined_tax:.2f}")

    if products_total > 0 and total_field not in validated_data:
        validated_data[total_field] = Decimal(f"{round(products_total + combined_tax, 2):.2f}")


def apply_project_gst_totals(validated_data, instance=None):
    """Compute GST tax_amount from per-product gst_percentage and common gst_type."""
    items = validated_data.get(
        "product_items",
        getattr(instance, "product_items", None) or [],
    )
    gst_type = _normalize_gst_type(validated_data, instance=instance)
    validated_data["gst_type"] = gst_type

    subtotal, gst_total, has_item_gst = _compute_items_gst_totals(items, gst_type)

    if has_item_gst or gst_type == "NO_GST" or "gst_type" in validated_data:
        validated_data["tax_amount"] = Decimal(f"{gst_total:.2f}")
        if subtotal > 0 and "project_value" not in validated_data:
            validated_data["project_value"] = Decimal(f"{round(subtotal + gst_total, 2):.2f}")
    elif validated_data.get("has_extra_tax") or (
        instance is not None and getattr(instance, "has_extra_tax", False)
    ):
        apply_product_tax_totals(validated_data, instance=instance, total_field="project_value")
