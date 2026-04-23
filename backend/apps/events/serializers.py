from rest_framework import serializers
from .models import Event


class EventSerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)
    spots_remaining     = serializers.IntegerField(read_only=True)
    is_full             = serializers.BooleanField(read_only=True)

    class Meta:
        model  = Event
        fields = [
            'id', 'title', 'description', 'location',
            'start_time', 'end_time', 'capacity', 'status',
            'created_by_username', 'spots_remaining', 'is_full',
            'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'created_by_username', 'spots_remaining',
            'is_full', 'created_at', 'updated_at',
        ]

    def validate(self, data):
        start = data.get('start_time', getattr(self.instance, 'start_time', None))
        end   = data.get('end_time',   getattr(self.instance, 'end_time', None))
        if start and end and end <= start:
            raise serializers.ValidationError(
                {'end_time': 'End time must be after start time.'}
            )
        return data


class EventListSerializer(serializers.ModelSerializer):
    """Lighter serializer used for list views — omits full description."""
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)
    spots_remaining     = serializers.IntegerField(read_only=True)

    class Meta:
        model  = Event
        fields = [
            'id', 'title', 'location', 'start_time',
            'capacity', 'spots_remaining', 'status', 'created_by_username',
        ]
