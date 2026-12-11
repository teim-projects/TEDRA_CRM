from django.apps import AppConfig


class ApiConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'api'
    verbose_name = ("Account Api")

    def ready(self):
        from .signals import register_cache_invalidation_signals
        register_cache_invalidation_signals()
