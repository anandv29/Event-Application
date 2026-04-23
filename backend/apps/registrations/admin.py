from django.contrib import admin
from .models import Registration


@admin.register(Registration)
class RegistrationAdmin(admin.ModelAdmin):
    list_display  = ('user', 'event', 'status', 'registered_at')
    list_filter   = ('status',)
    search_fields = ('user__username', 'event__title')
    readonly_fields = ('registered_at',)
