import uuid
from datetime import datetime
from django.utils import timezone
from django.utils.dateparse import parse_date, parse_datetime
from django.db import transaction
from django.db.models import Q
from rest_framework import status, viewsets
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import (
    ProductMaster,
    CustomerMaster,
    MotherBox,
    FGProduct,
    DispatchBatch,
    SisterConcernDispatchBatch,
    ContainmentNotice,
    AuditLogEntry
)
from .serializers import (
    ProductMasterSerializer,
    CustomerMasterSerializer,
    MotherBoxSerializer,
    FGProductSerializer,
    DispatchBatchSerializer,
    SisterConcernDispatchBatchSerializer,
    ContainmentNoticeSerializer,
    AuditLogEntrySerializer
)


class HealthCheckView(APIView):
    """
    Production Health Check Endpoint.
    Returns 200 OK when service and database are operational.
    Returns 503 Service Unavailable if database connection fails,
    enabling cloud load balancers / Kubernetes to trigger self-healing.
    """
    def get(self, request):
        import time
        from django.db import connection

        start_time = time.time()
        try:
            with connection.cursor() as cursor:
                cursor.execute("SELECT 1;")
                cursor.fetchone()
            latency_ms = round((time.time() - start_time) * 1000, 2)
            db_status = "connected"
            is_healthy = True
        except Exception as e:
            latency_ms = round((time.time() - start_time) * 1000, 2)
            db_status = f"unhealthy: {str(e)}"
            is_healthy = False

        res_data = {
            "status": "healthy" if is_healthy else "degraded",
            "service": "Trace - Automotive FG Traceability & Dispatch API",
            "version": "1.0.0",
            "environment": "production" if not connection.settings_dict.get('DEBUG') else "development",
            "database": {
                "engine": connection.settings_dict['ENGINE'].split('.')[-1],
                "name": connection.settings_dict['NAME'],
                "status": db_status,
                "latencyMs": latency_ms
            },
            "timestamp": timezone.now().isoformat()
        }

        resp_status = status.HTTP_200_OK if is_healthy else status.HTTP_503_SERVICE_UNAVAILABLE
        return Response(res_data, status=resp_status)


class InitialStateView(APIView):
    """
    Returns complete initial snapshot for the React TraceabilityProvider,
    eliminating multi-roundtrip overhead on initial page load.
    """
    def get(self, request):
        products = ProductMaster.objects.filter(is_active=True)
        customers = CustomerMaster.objects.all()
        boxes = MotherBox.objects.all().prefetch_related('items')
        fg_products = FGProduct.objects.all()
        dispatches = DispatchBatch.objects.all().prefetch_related('boxes')
        sc_dispatches = SisterConcernDispatchBatch.objects.all().prefetch_related('boxes')
        notices = ContainmentNotice.objects.all()
        audit_logs = AuditLogEntry.objects.all().order_by('-timestamp')[:200]

        return Response({
            "products": ProductMasterSerializer(products, many=True).data,
            "customers": CustomerMasterSerializer(customers, many=True).data,
            "boxes": MotherBoxSerializer(boxes, many=True).data,
            "fgProducts": FGProductSerializer(fg_products, many=True).data,
            "dispatches": DispatchBatchSerializer(dispatches, many=True).data,
            "scDispatches": SisterConcernDispatchBatchSerializer(sc_dispatches, many=True).data,
            "containmentNotices": ContainmentNoticeSerializer(notices, many=True).data,
            "auditLogs": AuditLogEntrySerializer(audit_logs, many=True).data,
        })


class ProductViewSet(viewsets.ModelViewSet):
    queryset = ProductMaster.objects.all()
    serializer_class = ProductMasterSerializer

    def perform_create(self, serializer):
        if not serializer.validated_data.get('id'):
            count = ProductMaster.objects.count() + 1
            generated_id = f"PROD-{count:03d}"
            serializer.save(id=generated_id)
        else:
            serializer.save()


class CustomerViewSet(viewsets.ModelViewSet):
    queryset = CustomerMaster.objects.all()
    serializer_class = CustomerMasterSerializer

    def perform_create(self, serializer):
        if not serializer.validated_data.get('id'):
            count = CustomerMaster.objects.count() + 1
            generated_id = f"CUST-{count:03d}"
            serializer.save(id=generated_id)
        else:
            serializer.save()


# ------------------------------------------------------------------------------
# STATION 1: PACKAGING & MOTHER QR VIEWS
# ------------------------------------------------------------------------------

class PackBoxView(APIView):
    """
    Station 1 Action: Aggregates scanned FG parts into a Mother Box,
    creates the MotherBox entity, and sets parts status to PACKED.
    """
    @transaction.atomic
    def post(self, request):
        data = request.data
        product_id = data.get('productId')
        production_date_str = data.get('productionDate')
        production_shift = data.get('productionShift', 'Shift A')
        item_serials = data.get('itemSerials', [])
        packed_by = data.get('packedBy', 'Operator')

        if not product_id or not item_serials:
            return Response(
                {"error": "productId and at least one itemSerial are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            product = ProductMaster.objects.get(id=product_id)
        except ProductMaster.DoesNotExist:
            return Response({"error": f"Product {product_id} not found."}, status=status.HTTP_404_NOT_FOUND)

        production_date = parse_date(production_date_str) or timezone.now().date()
        date_clean = production_date.strftime('%Y%m%d')

        # Generate unique Mother Box ID e.g. BOX-20260908-ALT-006
        part_prefix = ''.join([c for c in product.part_number.split('-')[-2:] if c.isalnum()])[:3].upper()
        if not part_prefix:
            part_prefix = 'BOX'
        
        existing_count = MotherBox.objects.filter(id__contains=f"BOX-{date_clean}").count() + 1
        box_id = f"BOX-{date_clean}-{part_prefix}-{existing_count:03d}"

        mother_box = MotherBox.objects.create(
            id=box_id,
            product=product,
            product_name=product.name,
            part_number=product.part_number,
            box_capacity=product.box_capacity,
            production_date=production_date,
            packed_at=timezone.now(),
            packed_by=packed_by,
            status='PACKED_IN_STOCK'
        )

        # Attach / create FG products
        for serial in item_serials:
            fg_obj, _ = FGProduct.objects.get_or_create(
                serial_number=serial,
                defaults={
                    'product': product,
                    'product_name': product.name,
                    'part_number': product.part_number,
                    'production_date': production_date,
                    'production_shift': production_shift,
                    'scanned_at': timezone.now()
                }
            )
            fg_obj.box = mother_box
            fg_obj.status = 'PACKED'
            fg_obj.save()

        # Log to Audit Trail
        AuditLogEntry.objects.create(
            id=f"AUD-{uuid.uuid4().hex[:8].upper()}",
            timestamp=timezone.now(),
            action_type='BOX_PACKED',
            action_title='Mother Box Sealed & Packaged',
            actor=packed_by,
            stage='STATION_1_PACKAGING',
            stage_name='Station 1: Packaging',
            entity_id=mother_box.id,
            entity_type='BOX',
            description=f"Mother Box {mother_box.id} packed with {len(item_serials)} FG units of {product.name} ({product.part_number}).",
            status_after='In Warehouse',
            location='Takwe Plant Line 1'
        )

        return Response(MotherBoxSerializer(mother_box).data, status=status.HTTP_201_CREATED)


class ScanItemView(APIView):
    """Records an item scan event in the audit trail."""
    def post(self, request):
        serial_number = request.data.get('serialNumber')
        product_name = request.data.get('productName', 'Automotive Component')
        scanner_model = request.data.get('scannerModel', 'Datalogic Gryphon GD4500')
        symbology = request.data.get('symbology', 'Data Matrix')
        interface_mode = request.data.get('interfaceMode', 'USB Keyboard Wedge')

        if not serial_number:
            return Response({"error": "serialNumber is required."}, status=status.HTTP_400_BAD_REQUEST)

        log = AuditLogEntry.objects.create(
            id=f"AUD-{uuid.uuid4().hex[:8].upper()}",
            timestamp=timezone.now(),
            action_type='ITEM_SCANNED',
            action_title=f"Part 2D Code Scanned ({scanner_model})",
            actor='Packaging Line Operator',
            stage='STATION_1_PACKAGING',
            stage_name='Station 1: Packaging',
            entity_id=serial_number,
            entity_type='ITEM',
            description=f"Scanned single FG unit {serial_number} for {product_name} using {scanner_model}.",
            status_after='Station 1 Buffer',
            location='Packaging Inward Bench',
            details={
                "device": scanner_model,
                "symbology": symbology,
                "interface": interface_mode,
                "iatf_standard": "IATF-16949 Ford Traceability"
            }
        )
        return Response(AuditLogEntrySerializer(log).data, status=status.HTTP_201_CREATED)


# ------------------------------------------------------------------------------
# STATION 2: FACTORY OUTBOUND DISPATCH VIEWS
# ------------------------------------------------------------------------------

class FactoryDispatchView(APIView):
    """
    Station 2 Action: Creates a factory dispatch batch (Direct OEM or Sister Concern),
    updates box statuses, moves FG parts, and registers audit log.
    """
    @transaction.atomic
    def post(self, request):
        data = request.data
        invoice_number = data.get('invoiceNumber')
        dispatch_type = data.get('dispatchType')  # 'DIRECT_SALE' | 'SISTER_CONCERN'
        dispatch_date_str = data.get('dispatchDate')
        customer_id = data.get('customerId')
        box_ids = data.get('boxIds', [])
        vehicle_number = data.get('vehicleNumber', '')
        notes = data.get('notes', '')
        created_by = data.get('createdBy', 'Dispatch Supervisor')

        if not invoice_number or not customer_id or not box_ids:
            return Response(
                {"error": "invoiceNumber, customerId, and boxIds are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            customer = CustomerMaster.objects.get(id=customer_id)
        except CustomerMaster.DoesNotExist:
            return Response({"error": f"Customer {customer_id} not found."}, status=status.HTTP_404_NOT_FOUND)

        dispatch_date = parse_date(dispatch_date_str) or timezone.now().date()
        dispatch_id = f"DISP-{DispatchBatch.objects.count() + 1:03d}"

        dispatch_batch = DispatchBatch.objects.create(
            id=dispatch_id,
            invoice_number=invoice_number,
            dispatch_type=dispatch_type,
            dispatch_date=dispatch_date,
            customer=customer,
            customer_name=customer.name,
            customer_email=customer.email,
            customer_address=customer.address,
            vehicle_number=vehicle_number,
            notes=notes,
            created_by=created_by,
            created_at=timezone.now()
        )

        new_box_status = 'DISPATCHED_DIRECT' if dispatch_type == 'DIRECT_SALE' else 'IN_TRANSIT_SISTER_CONCERN'
        new_fg_status = 'DISPATCHED_DIRECT' if dispatch_type == 'DIRECT_SALE' else 'DISPATCHED_TO_SISTER_CONCERN'

        boxes_to_link = MotherBox.objects.filter(id__in=box_ids)
        for box in boxes_to_link:
            box.status = new_box_status
            box.dispatch_type = dispatch_type
            box.factory_invoice_number = invoice_number
            box.factory_dispatch_date = dispatch_date
            box.initial_recipient = customer
            box.initial_recipient_name = customer.name
            box.save()

            # Update all FG items inside this box
            box.items.all().update(status=new_fg_status)

        dispatch_batch.boxes.set(boxes_to_link)

        # Audit log
        action_type = 'FACTORY_DISPATCH_DIRECT' if dispatch_type == 'DIRECT_SALE' else 'FACTORY_DISPATCH_INTERCOMPANY'
        action_title = 'Factory Direct OEM Dispatch' if dispatch_type == 'DIRECT_SALE' else 'Intercompany Dispatch to Sister Concern'
        status_after_desc = 'In Transit / Delivered to Customer' if dispatch_type == 'DIRECT_SALE' else 'In Transit'

        AuditLogEntry.objects.create(
            id=f"AUD-{uuid.uuid4().hex[:8].upper()}",
            timestamp=timezone.now(),
            action_type=action_type,
            action_title=action_title,
            actor=created_by,
            stage='STATION_2_FACTORY_DISPATCH',
            stage_name='Station 2: Factory Dispatch',
            entity_id=invoice_number,
            entity_type='DISPATCH',
            description=f"Factory dispatch confirmed under Invoice {invoice_number} to {customer.name}. Vehicle: {vehicle_number}. {len(box_ids)} Mother boxes dispatched.",
            status_after=status_after_desc,
            location='Takwe Plant Outbound Dock'
        )

        return Response(DispatchBatchSerializer(dispatch_batch).data, status=status.HTTP_201_CREATED)


class AddBoxesToDispatchView(APIView):
    """Appends additional boxes to an existing factory dispatch batch."""
    @transaction.atomic
    def post(self, request):
        dispatch_id = request.data.get('dispatchId')
        box_ids = request.data.get('boxIds', [])
        added_by = request.data.get('addedBy', 'Dispatch Supervisor')

        try:
            batch = DispatchBatch.objects.get(id=dispatch_id)
        except DispatchBatch.DoesNotExist:
            return Response({"error": "Dispatch batch not found."}, status=status.HTTP_404_NOT_FOUND)

        boxes = MotherBox.objects.filter(id__in=box_ids)
        new_box_status = 'DISPATCHED_DIRECT' if batch.dispatch_type == 'DIRECT_SALE' else 'IN_TRANSIT_SISTER_CONCERN'
        new_fg_status = 'DISPATCHED_DIRECT' if batch.dispatch_type == 'DIRECT_SALE' else 'DISPATCHED_TO_SISTER_CONCERN'

        for box in boxes:
            box.status = new_box_status
            box.dispatch_type = batch.dispatch_type
            box.factory_invoice_number = batch.invoice_number
            box.factory_dispatch_date = batch.dispatch_date
            box.initial_recipient = batch.customer
            box.initial_recipient_name = batch.customer.name
            box.save()
            box.items.all().update(status=new_fg_status)
            batch.boxes.add(box)

        AuditLogEntry.objects.create(
            id=f"AUD-{uuid.uuid4().hex[:8].upper()}",
            timestamp=timezone.now(),
            action_type='DISPATCH_BOXES_ADDED',
            action_title='Boxes Appended to Outbound Dispatch',
            actor=added_by,
            stage='STATION_2_FACTORY_DISPATCH',
            stage_name='Station 2: Factory Dispatch',
            entity_id=batch.invoice_number,
            entity_type='DISPATCH',
            description=f"Appended {len(box_ids)} box(es) to dispatch {batch.invoice_number}.",
            status_after='Dispatched',
            location='Takwe Plant Outbound Dock'
        )

        return Response(DispatchBatchSerializer(batch).data)


# ------------------------------------------------------------------------------
# STATION 3: SISTER CONCERN VIEWS
# ------------------------------------------------------------------------------

class SisterConcernReceiveView(APIView):
    """Station 3 Action: Scans and receives boxes arriving from factory in transit."""
    @transaction.atomic
    def post(self, request):
        box_ids = request.data.get('boxIds', [])
        scanned_by = request.data.get('scannedBy', 'Store In-charge')

        if not box_ids:
            return Response({"error": "boxIds list is required."}, status=status.HTTP_400_BAD_REQUEST)

        boxes = MotherBox.objects.filter(id__in=box_ids)
        for box in boxes:
            box.status = 'AT_SISTER_CONCERN'
            box.save()

            AuditLogEntry.objects.create(
                id=f"AUD-{uuid.uuid4().hex[:8].upper()}",
                timestamp=timezone.now(),
                action_type='SISTER_CONCERN_RECEIVED',
                action_title='Intake Scanned at Sister Concern',
                actor=scanned_by,
                stage='STATION_3_SISTER_CONCERN',
                stage_name='Station 3: Sister Concern',
                entity_id=box.id,
                entity_type='BOX',
                description=f"Mother Box {box.id} scanned upon arrival at Sister Concern distribution warehouse.",
                status_after='In Warehouse of Sister Concern',
                location='Sister Concern Hub'
            )

        return Response(MotherBoxSerializer(boxes, many=True).data)


class SisterConcernDispatchView(APIView):
    """
    Station 3 Action: Secondary dispatch from Sister Concern to Final OEM customer,
    marrying factory invoice to sister concern invoice.
    """
    @transaction.atomic
    def post(self, request):
        data = request.data
        sc_invoice_number = data.get('scInvoiceNumber')
        dispatch_date_str = data.get('dispatchDate')
        final_customer_id = data.get('finalCustomerId')
        box_ids = data.get('boxIds', [])
        vehicle_number = data.get('vehicleNumber', '')
        notes = data.get('notes', '')
        created_by = data.get('createdBy', 'Store In-charge')

        if not sc_invoice_number or not final_customer_id or not box_ids:
            return Response(
                {"error": "scInvoiceNumber, finalCustomerId, and boxIds are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            final_customer = CustomerMaster.objects.get(id=final_customer_id)
        except CustomerMaster.DoesNotExist:
            return Response({"error": f"Customer {final_customer_id} not found."}, status=status.HTTP_404_NOT_FOUND)

        boxes = MotherBox.objects.filter(id__in=box_ids)
        factory_ref = boxes.first().factory_invoice_number if boxes.exists() else ''
        dispatch_date = parse_date(dispatch_date_str) or timezone.now().date()
        sc_dispatch_id = f"SCDISP-{SisterConcernDispatchBatch.objects.count() + 1:03d}"

        sc_batch = SisterConcernDispatchBatch.objects.create(
            id=sc_dispatch_id,
            sc_invoice_number=sc_invoice_number,
            factory_invoice_reference=factory_ref or '',
            dispatch_date=dispatch_date,
            final_customer=final_customer,
            final_customer_name=final_customer.name,
            final_customer_email=final_customer.email,
            final_customer_address=final_customer.address,
            vehicle_number=vehicle_number,
            notes=notes,
            created_by=created_by,
            created_at=timezone.now()
        )

        for box in boxes:
            box.status = 'DISPATCHED_FINAL_CUSTOMER'
            box.sister_concern_invoice_number = sc_invoice_number
            box.sister_concern_dispatch_date = dispatch_date
            box.final_customer = final_customer
            box.final_customer_name = final_customer.name
            box.final_customer_email = final_customer.email
            box.save()

            box.items.all().update(status='DELIVERED_TO_CUSTOMER')

        sc_batch.boxes.set(boxes)

        AuditLogEntry.objects.create(
            id=f"AUD-{uuid.uuid4().hex[:8].upper()}",
            timestamp=timezone.now(),
            action_type='SISTER_CONCERN_DISPATCH',
            action_title='Outbound Dispatch to OEM Customer',
            actor=created_by,
            stage='STATION_3_SISTER_CONCERN',
            stage_name='Station 3: Sister Concern',
            entity_id=sc_invoice_number,
            entity_type='SC_DISPATCH',
            description=f"Sister Concern delivery note {sc_invoice_number} confirmed to {final_customer.name}.",
            status_after='In Transit / Delivered to Customer',
            location='Sister Concern Hub'
        )

        return Response(SisterConcernDispatchBatchSerializer(sc_batch).data, status=status.HTTP_201_CREATED)


# ------------------------------------------------------------------------------
# STATION 4: QA TRACEABILITY & CONTAINMENT RECALL VIEWS
# ------------------------------------------------------------------------------

class TraceabilitySearchView(APIView):
    """
    Station 4 Search: Bidirectional traceability by Serial Number, Box ID,
    or Date Range + Product.
    """
    def get(self, request):
        query = request.query_params.get('q', '').strip()
        start_date = request.query_params.get('startDate')
        end_date = request.query_params.get('endDate')
        product_id = request.query_params.get('productId')

        fg_qs = FGProduct.objects.all().select_related('box', 'product')

        if query:
            fg_qs = fg_qs.filter(
                Q(serial_number__iexact=query) |
                Q(box__id__iexact=query) |
                Q(part_number__iexact=query)
            )
        elif start_date and end_date:
            fg_qs = fg_qs.filter(production_date__gte=start_date, production_date__lte=end_date)
            if product_id and product_id != 'ALL':
                fg_qs = fg_qs.filter(product_id=product_id)

        return Response(FGProductSerializer(fg_qs, many=True).data)


class ContainmentNoticeView(APIView):
    """Station 4 Action: Issues a QA containment notice and quarantines parts."""
    def get(self, request):
        notices = ContainmentNotice.objects.all()
        return Response(ContainmentNoticeSerializer(notices, many=True).data)

    @transaction.atomic
    def post(self, request):
        data = request.data
        defect_description = data.get('defectDescription')
        severity = data.get('severity', 'CRITICAL')
        investigated_by = data.get('investigatedBy', 'QA Auditor')
        target_customer_name = data.get('targetCustomerName', 'OEM Quality')
        target_customer_email = data.get('targetCustomerEmail', '')
        suspected_serials = data.get('suspectedSerialNumbers', [])
        affected_box_ids = data.get('affectedBoxIds', [])
        product_name = data.get('productName', 'Automotive Component')
        part_number = data.get('partNumber', 'AUTO-PART')
        factory_invoice = data.get('factoryInvoiceNumber', '')
        quarantine_instructions = data.get('quarantineInstructions', '')

        notice_number = f"QA-RECALL-{timezone.now().strftime('%Y%m%d%H%M%S')}"
        notice_id = f"NOTC-{ContainmentNotice.objects.count() + 1:03d}"

        notice = ContainmentNotice.objects.create(
            id=notice_id,
            notice_number=notice_number,
            issue_date=timezone.now().date(),
            defect_description=defect_description,
            severity=severity,
            investigated_by=investigated_by,
            target_customer_name=target_customer_name,
            target_customer_email=target_customer_email,
            suspected_serial_numbers=suspected_serials,
            affected_box_ids=affected_box_ids,
            product_name=product_name,
            part_number=part_number,
            factory_invoice_number=factory_invoice,
            quarantine_instructions=quarantine_instructions,
            status='SENT'
        )

        # Mark suspected FG products as QUARANTINED
        FGProduct.objects.filter(serial_number__in=suspected_serials).update(
            status='QUARANTINED',
            is_suspected=True
        )

        AuditLogEntry.objects.create(
            id=f"AUD-{uuid.uuid4().hex[:8].upper()}",
            timestamp=timezone.now(),
            action_type='QA_CONTAINMENT_ISSUED',
            action_title='QA Containment & Recall Notice Issued',
            actor=investigated_by,
            stage='STATION_4_QA_RECALL',
            stage_name='Station 4: QA Containment Recall',
            entity_id=notice.notice_number,
            entity_type='NOTICE',
            description=f"Issued {severity} Containment Notice {notice.notice_number} for {len(suspected_serials)} part(s). Reason: {defect_description}",
            status_after='Quarantined',
            location='Plant Quality Assurance Lab'
        )

        return Response(ContainmentNoticeSerializer(notice).data, status=status.HTTP_201_CREATED)


# ------------------------------------------------------------------------------
# AUDIT LOG & SYSTEM ACTIONS
# ------------------------------------------------------------------------------

class AuditLogListView(APIView):
    """Query audit logs with filtering by stage, actor, or entity."""
    def get(self, request):
        logs = AuditLogEntry.objects.all().order_by('-timestamp')
        stage = request.query_params.get('stage')
        if stage:
            logs = logs.filter(stage=stage)
        return Response(AuditLogEntrySerializer(logs[:250], many=True).data)

    def post(self, request):
        data = request.data
        entry = AuditLogEntry.objects.create(
            id=f"AUD-{uuid.uuid4().hex[:8].upper()}",
            timestamp=timezone.now(),
            action_type=data.get('actionType', 'USER_ACTION'),
            action_title=data.get('actionTitle', 'System Event'),
            actor=data.get('actor', 'User'),
            stage=data.get('stage', 'SYSTEM'),
            stage_name=data.get('stageName', 'System Stage'),
            entity_id=data.get('entityId', ''),
            entity_type=data.get('entityType', 'SYSTEM'),
            description=data.get('description', ''),
            status_after=data.get('statusAfter', ''),
            location=data.get('location', ''),
            details=data.get('details', {})
        )
        return Response(AuditLogEntrySerializer(entry).data, status=status.HTTP_201_CREATED)


class SystemResetDemoDataView(APIView):
    """Resets the database back to clean automotive demo records."""
    def post(self, request):
        from django.core.management import call_command
        try:
            call_command('seed_traceability_data')
            return Response({"message": "Database successfully reset to initial demo state."})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
