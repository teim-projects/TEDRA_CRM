"""
Graceful Redis / Django cache helpers and cached lookup tables.
Falls back cleanly without raising if Redis is temporarily unavailable.
"""
from django.core.cache import cache

PUBLIC_METRICS_CACHE_KEY = "public_metrics_summary"
PRODUCT_NAME_MAP_CACHE_KEY = "product_id_name_map"
ACTIVE_TERMS_CACHE_KEY = "active_terms_lookup"


def safe_cache_get(key, default=None):
    try:
        val = cache.get(key)
        return default if val is None else val
    except Exception:
        return default


def safe_cache_set(key, value, timeout=300):
    try:
        cache.set(key, value, timeout=timeout)
    except Exception:
        pass


def safe_cache_delete(*keys):
    try:
        for k in keys:
            cache.delete(k)
    except Exception:
        pass


def get_product_name_map():
    """
    Returns {int(product_id): product_name} cached in Redis for 5 minutes.
    """
    cached = safe_cache_get(PRODUCT_NAME_MAP_CACHE_KEY)
    if isinstance(cached, dict):
        return cached

    from product_management.models import Product
    mapping = {
        p_id: p_name
        for p_id, p_name in Product.objects.values_list("id", "name")
        if p_name
    }
    safe_cache_set(PRODUCT_NAME_MAP_CACHE_KEY, mapping, timeout=300)
    return mapping


def get_active_terms_lookup():
    """
    Returns (by_id, by_name_lower) dict pair of active TermsConditions
    cached in Redis for 5 minutes.
    """
    cached = safe_cache_get(ACTIVE_TERMS_CACHE_KEY)
    if isinstance(cached, dict) and "by_id" in cached and "by_name" in cached:
        return cached["by_id"], cached["by_name"]

    from quotation.models import TermsConditions
    qs = TermsConditions.objects.filter(
        is_active=True, category__is_active=True
    ).select_related("category")

    by_id = {}
    by_name = {}
    for t in qs:
        entry = {
            "id": t.id,
            "category_id": t.category_id,
            "category_name": t.category.name if t.category else "",
            "name": t.name,
            "description": t.description or "",
            "table_data": getattr(t, "table_data", None),
        }
        by_id[t.id] = entry
        if t.name:
            by_name[t.name.strip().lower()] = entry

    safe_cache_set(ACTIVE_TERMS_CACHE_KEY, {"by_id": by_id, "by_name": by_name}, timeout=300)
    return by_id, by_name
