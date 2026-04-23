from django.contrib import admin
from django.urls import path, include
from django.http import JsonResponse


def health_check(request):
    return JsonResponse({"status": "ok", "message": "Django Backend is live!"})


urlpatterns = [
    path('admin/',                   admin.site.urls),
    path('api/v1/health/',           health_check,                         name='health-check'),
    path('api/v1/auth/',             include('apps.users.urls')),
    path('api/v1/events/',           include('apps.events.urls')),
    path('api/v1/registrations/',    include('apps.registrations.urls')),
    path('api/v1/analytics/',        include('apps.analytics.urls')),
]
