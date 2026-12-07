from django.core.management.base import BaseCommand
from django.utils.dateparse import parse_datetime, parse_date
from django.utils import timezone
from datetime import datetime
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


class Command(BaseCommand):
    help = 'Clears all dummy data and optionally seeds demo records if --with-demo flag is provided.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--with-demo',
            action='store_true',
            help='Populate sample automotive records (used for automated tests).',
        )

    def handle(self, *args, **options):
        self.stdout.write(self.style.NOTICE('Clearing all existing entries from database...'))
        AuditLogEntry.objects.all().delete()
        ContainmentNotice.objects.all().delete()
        SisterConcernDispatchBatch.objects.all().delete()
        DispatchBatch.objects.all().delete()
        FGProduct.objects.all().delete()
        MotherBox.objects.all().delete()
        CustomerMaster.objects.all().delete()
        ProductMaster.objects.all().delete()

        if not options.get('with_demo'):
            self.stdout.write(self.style.SUCCESS('All dummy entries removed! Database is now completely clean and empty.'))
            return

        self.stdout.write('Seeding test demo data for automated verification...')
        # Demo data for testing only
        products_data = [
            {
                'id': 'PROD-001',
                'part_number': 'AUTO-BRK-402',
                'name': 'Disc Brake Caliper Assembly - Front LH',
                'category': 'Braking Systems',
                'box_capacity': 4,
                'unit': 'Pieces',
                'weight_kg': 3.4,
                'description': 'Hydraulic disc brake caliper'
            },
            {
                'id': 'PROD-002',
                'part_number': 'AUTO-FP-108',
                'name': 'High Pressure Fuel Pump 12V',
                'category': 'Fuel Systems',
                'box_capacity': 2,
                'unit': 'Pieces',
                'weight_kg': 1.8,
                'description': 'Electric fuel pump module'
            },
            {
                'id': 'PROD-003',
                'part_number': 'AUTO-STR-890',
                'name': 'Forged Steering Knuckle Hub',
                'category': 'Steering & Suspension',
                'box_capacity': 6,
                'unit': 'Pieces',
                'weight_kg': 5.2,
                'description': 'Machined knuckle'
            },
            {
                'id': 'PROD-004',
                'part_number': 'AUTO-ALT-550',
                'name': 'Heavy Duty Alternator 14V',
                'category': 'Electricals',
                'box_capacity': 2,
                'unit': 'Pieces',
                'weight_kg': 6.5,
                'description': 'Brushless alternator'
            },
            {
                'id': 'PROD-005',
                'part_number': 'AUTO-TC-330',
                'name': 'Turbocharger Actuator VNT',
                'category': 'Powertrain',
                'box_capacity': 5,
                'unit': 'Pieces',
                'weight_kg': 1.1,
                'description': 'Electronic boost control actuator'
            }
        ]
        products_map = {p['id']: ProductMaster.objects.create(**p) for p in products_data}

        customers_data = [
            {
                'id': 'CUST-001',
                'name': 'Apex Motors OEM Plant (Pune)',
                'code': 'OEM-APEX-01',
                'email': 'qa.logistics@apexmotors.example.com',
                'address': 'Plot 45, Chakan, Pune 410501',
                'city': 'Pune',
                'contact_person': 'Rajesh Sharma',
                'phone': '+91 98230 11223',
                'is_sister_concern': False
            },
            {
                'id': 'CUST-002',
                'name': 'Bharat Dynamics Commercial Vehicles',
                'code': 'OEM-BDCV-02',
                'email': 'receipts@bdcv.example.com',
                'address': 'Sector 8, Sriperumbudur, Tamil Nadu',
                'city': 'Chennai',
                'contact_person': 'Anand Krishnan',
                'phone': '+91 94440 98765',
                'is_sister_concern': False
            },
            {
                'id': 'CUST-003',
                'name': 'Horizon Auto Sister Concern GmbH',
                'code': 'SIS-DE-01',
                'email': 'logistik@horizon.de',
                'address': 'Industriestraße 12, Stuttgart',
                'city': 'Stuttgart',
                'contact_person': 'Klaus Weber',
                'phone': '+49 711 4902-880',
                'is_sister_concern': True
            },
            {
                'id': 'CUST-004',
                'name': 'Nexus Auto Tier-1 Assembly',
                'code': 'OEM-NX-04',
                'email': 'supply@nexus.example.com',
                'address': 'Peenya 4th Phase, Bengaluru',
                'city': 'Bengaluru',
                'contact_person': 'Vikram Mehta',
                'phone': '+91 98450 76543',
                'is_sister_concern': False
            },
            {
                'id': 'CUST-005',
                'name': 'Bavaria OEM Automobilwerk',
                'code': 'OEM-BAV-05',
                'email': 'qs@bavaria.de',
                'address': 'Werksallee 1, Dingolfing',
                'city': 'Dingolfing',
                'contact_person': 'Stefan Schneider',
                'phone': '+49 89 382-0199',
                'is_sister_concern': False
            }
        ]
        customers_map = {c['id']: CustomerMaster.objects.create(**c) for c in customers_data}

        # Box 1
        box1 = MotherBox.objects.create(
            id='BOX-20260901-BRK-001',
            product=products_map['PROD-001'],
            product_name=products_map['PROD-001'].name,
            part_number=products_map['PROD-001'].part_number,
            box_capacity=4,
            production_date=parse_date('2026-09-01'),
            packed_at=timezone.now(),
            packed_by='Operator Suresh K.',
            status='DISPATCHED_DIRECT',
            dispatch_type='DIRECT_SALE',
            factory_invoice_number='SAP-INV-98102',
            factory_dispatch_date=parse_date('2026-09-01'),
            initial_recipient=customers_map['CUST-001'],
            initial_recipient_name=customers_map['CUST-001'].name
        )

        # Box 2 (In transit to Sister Concern)
        box2 = MotherBox.objects.create(
            id='BOX-20260907-STR-005',
            product=products_map['PROD-003'],
            product_name=products_map['PROD-003'].name,
            part_number=products_map['PROD-003'].part_number,
            box_capacity=6,
            production_date=parse_date('2026-09-07'),
            packed_at=timezone.now(),
            packed_by='Operator Suresh K.',
            status='IN_TRANSIT_SISTER_CONCERN',
            dispatch_type='SISTER_CONCERN',
            factory_invoice_number='SAP-IC-77405',
            factory_dispatch_date=parse_date('2026-09-07'),
            initial_recipient=customers_map['CUST-003'],
            initial_recipient_name=customers_map['CUST-003'].name
        )

        # Box 3 (In stock)
        box3 = MotherBox.objects.create(
            id='BOX-20260908-ALT-004',
            product=products_map['PROD-004'],
            product_name=products_map['PROD-004'].name,
            part_number=products_map['PROD-004'].part_number,
            box_capacity=2,
            production_date=parse_date('2026-09-08'),
            packed_at=timezone.now(),
            packed_by='Operator Dinesh G.',
            status='PACKED_IN_STOCK'
        )

        # FG Products for test
        FGProduct.objects.create(
            serial_number='FG-BRK-20260901-001',
            product=products_map['PROD-001'],
            product_name=products_map['PROD-001'].name,
            part_number=products_map['PROD-001'].part_number,
            production_date=parse_date('2026-09-01'),
            production_shift='Shift A',
            box=box1,
            scanned_at=timezone.now(),
            status='DISPATCHED_DIRECT'
        )
        FGProduct.objects.create(
            serial_number='FG-BRK-20260901-002',
            product=products_map['PROD-001'],
            product_name=products_map['PROD-001'].name,
            part_number=products_map['PROD-001'].part_number,
            production_date=parse_date('2026-09-01'),
            production_shift='Shift A',
            box=box1,
            scanned_at=timezone.now(),
            status='DISPATCHED_DIRECT'
        )

        AuditLogEntry.objects.create(
            id='AUD-TEST-001',
            timestamp=timezone.now(),
            action_type='SYSTEM_INIT',
            action_title='System Initialized',
            actor='System',
            stage='SYSTEM',
            stage_name='System',
            entity_id='SYSTEM',
            entity_type='SYSTEM',
            description='System initialized for automated verification.',
            status_after='Ready'
        )
        self.stdout.write(self.style.SUCCESS('Successfully loaded demo test data.'))
