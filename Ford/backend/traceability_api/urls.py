from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    HealthCheckView,
    InitialStateView,
    ProductViewSet,
    CustomerViewSet,
    PackBoxView,
    ScanItemView,
    FactoryDispatchView,
    AddBoxesToDispatchView,
    SisterConcernReceiveView,
    SisterConcernDispatchView,
    TraceabilitySearchView,
    ContainmentNoticeView,
    AuditLogListView,
    SystemResetDemoDataView
)

router = DefaultRouter()
router.register(r'products', ProductViewSet, basename='products')
router.register(r'customers', CustomerViewSet, basename='customers')

urlpatterns = [
    # System & Health
    path('health/', HealthCheckView.as_view(), name='health-check'),
    path('initial-state/', InitialStateView.as_view(), name='initial-state'),
    path('system/reset-demo-data/', SystemResetDemoDataView.as_view(), name='reset-demo-data'),

    # Station 1: Packaging & Mother QR
    path('packaging/pack-box/', PackBoxView.as_view(), name='pack-box'),
    path('packaging/scan-item/', ScanItemView.as_view(), name='scan-item'),

    # Station 2: Factory Outbound Dispatch
    path('dispatch/factory/', FactoryDispatchView.as_view(), name='factory-dispatch'),
    path('dispatch/factory/add-boxes/', AddBoxesToDispatchView.as_view(), name='add-boxes-to-dispatch'),

    # Station 3: Sister Concern Inbound & Outbound Marriage
    path('sister-concern/receive/', SisterConcernReceiveView.as_view(), name='sister-concern-receive'),
    path('sister-concern/dispatch/', SisterConcernDispatchView.as_view(), name='sister-concern-dispatch'),

    # Station 4: QA Traceability & Containment Recall
    path('traceability/search/', TraceabilitySearchView.as_view(), name='traceability-search'),
    path('qa/containment/', ContainmentNoticeView.as_view(), name='containment-notices'),

    # Audit Trail
    path('audit-logs/', AuditLogListView.as_view(), name='audit-logs'),

    # Router endpoints (Products & Customers CRUD)
    path('', include(router.urls)),
]
