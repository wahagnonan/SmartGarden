from django.urls import path
from .views import (
    SimulationDataView,
    SimulationHistoryView,
    SimulationStatusView,
    SimulationConfigView
)

urlpatterns = [
    path('data/', SimulationDataView.as_view(), name='simulation-data'),
    path('history/', SimulationHistoryView.as_view(), name='simulation-history'),
    path('status/', SimulationStatusView.as_view(), name='simulation-status'),
    path('config/', SimulationConfigView.as_view(), name='simulation-config'),
]