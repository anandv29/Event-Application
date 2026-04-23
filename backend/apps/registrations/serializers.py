from rest_framework import serializers
from .models import Registration


class RegistrationSerializer(serializers.ModelSerializer):
    # Flatten nested event fields for easy frontend consumption
    event_title    = serializers.CharField(source='event.title',      read_only=True)
    event_location = serializers.CharField(source='event.location',   read_only=True)
    event_start    = serializers.DateTimeField(source='event.start_time', read_only=True)
    event_status   = serializers.CharField(source='event.status',     read_only=True)
    username       = serializers.CharField(source='user.username',    read_only=True)

    class Meta:
        model  = Registration
        fields = [
            'id', 'event', 'event_title', 'event_location',
            'event_start', 'event_status', 'username',
            'status', 'registered_at',
        ]
        read_only_fields = ['id', 'username', 'event_status', 'status', 'registered_at']
