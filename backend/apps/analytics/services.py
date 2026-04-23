from django.db.models import Count, Q, Avg, Sum
from apps.events.models import Event
from apps.registrations.models import Registration

def get_dashboard_metrics():
    # 1. Total active events
    total_events = Event.objects.filter(status='published').count()
    
    # 2. Total registrations
    total_registrations = Registration.objects.filter(status='confirmed').count()
    
    # 3. Occupancy rates per event (top 5)
    occupancy_data = []
    events = Event.objects.filter(status='published').order_by('-start_time')[:5]
    for ev in events:
        registered = Registration.objects.filter(event=ev, status='confirmed').count()
        fill_rate = (registered / ev.capacity * 100) if ev.capacity > 0 else 0
        occupancy_data.append({
            'title': ev.title,
            'capacity': ev.capacity,
            'registered': registered,
            'fill_rate': round(fill_rate, 1)
        })
        
    # 4. Status distribution of registrations
    status_distribution = list(
        Registration.objects.values('status')
        .annotate(count=Count('id'))
    )
    
    return {
        'overview': {
            'total_events': total_events,
            'total_registrations': total_registrations,
        },
        'occupancy': occupancy_data,
        'status_distribution': status_distribution,
    }
