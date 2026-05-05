from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from .simulation import (
    get_simulation,
    get_history,
    set_simulation_enabled,
    is_simulation_enabled,
    SimulationConfig
)
from .serializers import (
    SimulationDataSerializer,
    SimulationHistorySerializer,
    SimulationStatusSerializer,
    SimulationConfigSerializer
)


class SimulationDataView(APIView):
    """API endpoint for getting current simulation data."""
    permission_classes = [AllowAny]
    
    def get(self, request):
        if not is_simulation_enabled():
            return Response({
                'error': 'Simulation is disabled',
                'enabled': False
            }, status=403)
        
        simulation = get_simulation()
        data = simulation.generate()
        
        history = get_history()
        history.add(data)
        
        serializer = SimulationDataSerializer(data)
        return Response(serializer.data)


class SimulationHistoryView(APIView):
    """API endpoint for getting simulation history."""
    permission_classes = [AllowAny]
    
    def get(self, request):
        if not is_simulation_enabled():
            return Response({
                'error': 'Simulation is disabled',
                'enabled': False
            }, status=403)
        
        limit = int(request.query_params.get('limit', 50))
        limit = min(limit, 100)
        
        history = get_history()
        data = history.get_history(limit)
        
        serializer = SimulationHistorySerializer(data, many=True)
        return Response({
            'count': len(data),
            'results': serializer.data
        })


class SimulationStatusView(APIView):
    """API endpoint for getting/setting simulation status."""
    permission_classes = [AllowAny]
    
    def get(self, request):
        serializer = SimulationStatusSerializer({
            'enabled': is_simulation_enabled(),
            'message': 'Simulation is running' if is_simulation_enabled() else 'Simulation is disabled'
        })
        return Response(serializer.data)
    
    def post(self, request):
        enabled = request.data.get('enabled', True)
        set_simulation_enabled(enabled)
        
        if enabled:
            get_history().clear()
        
        serializer = SimulationStatusSerializer({
            'enabled': is_simulation_enabled(),
            'message': 'Simulation enabled' if enabled else 'Simulation disabled'
        })
        return Response(serializer.data)


class SimulationConfigView(APIView):
    """API endpoint for getting simulation configuration."""
    permission_classes = [AllowAny]
    
    def get(self, request):
        config = SimulationConfig()
        serializer = SimulationConfigSerializer({
            'sensors': config.SENSORS,
            'aeration': config.AERATION
        })
        return Response(serializer.data)