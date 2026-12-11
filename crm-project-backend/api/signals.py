from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from .cache_utils import (
    PUBLIC_METRICS_CACHE_KEY,
    PRODUCT_NAME_MAP_CACHE_KEY,
    ACTIVE_TERMS_CACHE_KEY,
    safe_cache_delete,
)


def register_cache_invalidation_signals():
    from product_management.models import Product
    from quotation.models import TermCategory, TermsConditions
    from lead_management.models import Customer, lead_management, Project

    @receiver([post_save, post_delete], sender=Product, weak=False)
    def _invalidate_product_cache(**kwargs):
        safe_cache_delete(PRODUCT_NAME_MAP_CACHE_KEY)

    @receiver([post_save, post_delete], sender=TermCategory, weak=False)
    @receiver([post_save, post_delete], sender=TermsConditions, weak=False)
    def _invalidate_terms_cache(**kwargs):
        safe_cache_delete(ACTIVE_TERMS_CACHE_KEY)

    @receiver([post_save, post_delete], sender=Customer, weak=False)
    @receiver([post_save, post_delete], sender=lead_management, weak=False)
    @receiver([post_save, post_delete], sender=Project, weak=False)
    def _invalidate_public_metrics(**kwargs):
        safe_cache_delete(PUBLIC_METRICS_CACHE_KEY)
