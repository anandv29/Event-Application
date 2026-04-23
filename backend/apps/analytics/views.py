from rest_framework.views import APIView
from rest_framework.response import Response
from apps.users.permissions import IsAdminOrManager
from .services import get_dashboard_metrics

class ManagerDashboardView(APIView):
    permission_classes = [IsAdminOrManager]
    
    def get(self, request):
        data = get_dashboard_metrics()
        return Response(data)
