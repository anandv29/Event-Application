from django.contrib import admin
from django.urls import path
from django.http import JsonResponse


# Test health endpoint — confirms the backend is reachable by the frontend
def health_check(request):
    return JsonResponse({"status": "ok", "message": "Django Backend is live!"})


urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/v1/health/', health_check, name='health-check'),
]

