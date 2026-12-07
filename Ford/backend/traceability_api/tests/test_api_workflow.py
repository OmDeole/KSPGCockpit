from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status
from django.core.management import call_command
from traceability_api.models import (
    ProductMaster,
    CustomerMaster,
    MotherBox,
    FGProduct,
    DispatchBatch,
    SisterConcernDispatchBatch,
    ContainmentNotice,
    AuditLogEntry
)


class AutomotiveTraceabilityWorkflowTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        call_command('seed_traceability_data', with_demo=True)

    def test_01_health_check(self):
        response = self.client.get(reverse('health-check'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['status'], 'healthy')
        self.assertIn('database', response.data)

    def test_02_initial_state_snapshot(self):
        response = self.client.get(reverse('initial-state'))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['products']), 5)
        self.assertEqual(len(response.data['customers']), 5)
        self.assertGreaterEqual(len(response.data['boxes']), 3)
        self.assertGreaterEqual(len(response.data['auditLogs']), 1)

    def test_03_station1_pack_box(self):
        payload = {
            "productId": "PROD-001",
            "productionDate": "2026-09-10",
            "productionShift": "Shift A",
            "packedBy": "Operator Rajesh K.",
            "itemSerials": [
                "FG-BRK-20260910-901",
                "FG-BRK-20260910-902",
                "FG-BRK-20260910-903",
                "FG-BRK-20260910-904"
            ]
        }
        response = self.client.post(reverse('pack-box'), payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['status'], 'PACKED_IN_STOCK')
        self.assertEqual(len(response.data['itemSerials']), 4)

        # Check DB
        box_id = response.data['id']
        box = MotherBox.objects.get(id=box_id)
        self.assertEqual(box.items.count(), 4)
        for item in box.items.all():
            self.assertEqual(item.status, 'PACKED')

        # Check Audit log
        self.assertTrue(AuditLogEntry.objects.filter(entity_id=box_id, action_type='BOX_PACKED').exists())

    def test_04_station2_factory_dispatch_direct(self):
        # Dispatch the available in-stock box BOX-20260908-ALT-004
        payload = {
            "invoiceNumber": "SAP-INV-99001",
            "dispatchType": "DIRECT_SALE",
            "dispatchDate": "2026-09-08",
            "customerId": "CUST-001",
            "boxIds": ["BOX-20260908-ALT-004"],
            "vehicleNumber": "MH-12-AB-1234",
            "notes": "Direct OEM dispatch test",
            "createdBy": "Supervisor Test"
        }
        response = self.client.post(reverse('factory-dispatch'), payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

        box = MotherBox.objects.get(id="BOX-20260908-ALT-004")
        self.assertEqual(box.status, 'DISPATCHED_DIRECT')
        self.assertEqual(box.factory_invoice_number, "SAP-INV-99001")
        for item in box.items.all():
            self.assertEqual(item.status, 'DISPATCHED_DIRECT')

    def test_05_station3_sister_concern_inward_and_dispatch(self):
        # 1. Inward receive box BOX-20260907-STR-005 (which was IN_TRANSIT_SISTER_CONCERN)
        box_id = "BOX-20260907-STR-005"
        rx_response = self.client.post(
            reverse('sister-concern-receive'),
            {"boxIds": [box_id], "scannedBy": "Karan Patel"},
            format='json'
        )
        self.assertEqual(rx_response.status_code, status.HTTP_200_OK)
        box = MotherBox.objects.get(id=box_id)
        self.assertEqual(box.status, 'AT_SISTER_CONCERN')

        # 2. Outbound dispatch to final customer
        tx_payload = {
            "scInvoiceNumber": "SC-INV-9999",
            "dispatchDate": "2026-09-09",
            "finalCustomerId": "CUST-005",
            "boxIds": [box_id],
            "vehicleNumber": "M-DE-9988",
            "createdBy": "Store Lead"
        }
        tx_response = self.client.post(reverse('sister-concern-dispatch'), tx_payload, format='json')
        self.assertEqual(tx_response.status_code, status.HTTP_201_CREATED)

        box.refresh_from_db()
        self.assertEqual(box.status, 'DISPATCHED_FINAL_CUSTOMER')
        self.assertEqual(box.sister_concern_invoice_number, 'SC-INV-9999')
        for item in box.items.all():
            self.assertEqual(item.status, 'DELIVERED_TO_CUSTOMER')

    def test_06_station4_qa_containment_recall(self):
        # Issue recall on suspected items
        suspected = ["FG-BRK-20260901-001", "FG-BRK-20260901-002"]
        payload = {
            "defectDescription": "Micro-crack porosity detected during burst test",
            "severity": "CRITICAL",
            "investigatedBy": "Lead Auditor",
            "targetCustomerName": "Apex Motors",
            "targetCustomerEmail": "qa@apexmotors.com",
            "suspectedSerialNumbers": suspected,
            "affectedBoxIds": ["BOX-20260901-BRK-001"],
            "productName": "Disc Brake Caliper Assembly - Front LH",
            "partNumber": "AUTO-BRK-402",
            "quarantineInstructions": "Immediately segregate in red bin"
        }
        response = self.client.post(reverse('containment-notices'), payload, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('noticeNumber', response.data)

        # Check that suspected FG products are marked QUARANTINED
        for s in suspected:
            fg = FGProduct.objects.get(serial_number=s)
            self.assertEqual(fg.status, 'QUARANTINED')
            self.assertTrue(fg.is_suspected)
