from django.contrib import admin
from .models import Event


@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display  = ('title', 'status', 'location', 'start_time', 'capacity', 'created_by')
    list_filter   = ('status',)
    search_fields = ('title', 'location', 'created_by__username')
    readonly_fields = ('created_at', 'updated_at')
    ordering      = ('-start_time',)
