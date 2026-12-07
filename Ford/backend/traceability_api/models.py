import uuid
from django.db import models


class ProductMaster(models.Model):
    """Product master table storing part specifications and default packaging capacities."""
    id = models.CharField(max_length=64, primary_key=True)  # e.g. 'PROD-001'
    part_number = models.CharField(max_length=100, unique=True, db_index=True)
    name = models.CharField(max_length=255)
    category = models.CharField(max_length=100)
    box_capacity = models.PositiveIntegerField(default=1)
    unit = models.CharField(max_length=50, default='Pieces')
    weight_kg = models.DecimalField(max_digits=8, decimal_places=2, default=0.0)
    description = models.TextField(blank=True, default='')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'products'
        ordering = ['id']

    def __str__(self):
        return f"{self.part_number} - {self.name}"


class CustomerMaster(models.Model):
    """Customer & Facility master table storing OEM plants and sister concern hubs."""
    id = models.CharField(max_length=64, primary_key=True)  # e.g. 'CUST-001'
    name = models.CharField(max_length=255)
    code = models.CharField(max_length=100, unique=True, db_index=True)
    email = models.EmailField()
    address = models.TextField()
    city = models.CharField(max_length=100)
    contact_person = models.CharField(max_length=150)
    phone = models.CharField(max_length=50)
    is_sister_concern = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'customers'
        ordering = ['id']

    def __str__(self):
        return f"{self.name} ({self.code})"


class MotherBox(models.Model):
    """Mother Box aggregate packaging entity storing Mother QR and transit lifecycle."""
    BOX_STATUS_CHOICES = [
        ('PACKED_IN_STOCK', 'In Warehouse'),
        ('DISPATCHED_DIRECT', 'In Transit / Delivered to Customer'),
        ('IN_TRANSIT_SISTER_CONCERN', 'In Transit / Sister Concern Warehouse'),
        ('AT_SISTER_CONCERN', 'At Sister Concern Warehouse'),
        ('DISPATCHED_FINAL_CUSTOMER', 'Dispatched to Final Customer'),
    ]

    DISPATCH_TYPE_CHOICES = [
        ('DIRECT_SALE', 'Direct OEM Sale'),
        ('SISTER_CONCERN', 'Intercompany Transfer'),
    ]

    id = models.CharField(max_length=100, primary_key=True, db_index=True)  # e.g. 'BOX-20260901-BRK-001'
    product = models.ForeignKey(ProductMaster, on_delete=models.CASCADE, related_name='mother_boxes')
    product_name = models.CharField(max_length=255)
    part_number = models.CharField(max_length=100)
    box_capacity = models.PositiveIntegerField()
    production_date = models.DateField(db_index=True)
    packed_at = models.DateTimeField()
    packed_by = models.CharField(max_length=150)
    status = models.CharField(max_length=50, choices=BOX_STATUS_CHOICES, default='PACKED_IN_STOCK', db_index=True)

    # Factory Dispatch Details (Station 2)
    dispatch_type = models.CharField(max_length=50, choices=DISPATCH_TYPE_CHOICES, blank=True, null=True)
    factory_invoice_number = models.CharField(max_length=100, blank=True, null=True, db_index=True)
    factory_dispatch_date = models.DateField(blank=True, null=True)
    initial_recipient = models.ForeignKey(
        CustomerMaster, on_delete=models.SET_NULL, null=True, blank=True, related_name='initial_boxes'
    )
    initial_recipient_name = models.CharField(max_length=255, blank=True, null=True)

    # Sister Concern Dispatch Details (Station 3)
    sister_concern_invoice_number = models.CharField(max_length=100, blank=True, null=True, db_index=True)
    sister_concern_dispatch_date = models.DateField(blank=True, null=True)
    final_customer = models.ForeignKey(
        CustomerMaster, on_delete=models.SET_NULL, null=True, blank=True, related_name='final_boxes'
    )
    final_customer_name = models.CharField(max_length=255, blank=True, null=True)
    final_customer_email = models.EmailField(blank=True, null=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'mother_boxes'
        ordering = ['-packed_at']

    def __str__(self):
        return f"{self.id} ({self.part_number}) - {self.status}"


class FGProduct(models.Model):
    """Finished Goods individual serialized component scanned with QR code."""
    STATUS_CHOICES = [
        ('PACKED', 'Packed'),
        ('DISPATCHED_DIRECT', 'Dispatched Direct'),
        ('DISPATCHED_TO_SISTER_CONCERN', 'Dispatched to Sister Concern'),
        ('DELIVERED_TO_CUSTOMER', 'Delivered to Customer'),
        ('QUARANTINED', 'Quarantined'),
    ]

    SHIFT_CHOICES = [
        ('Shift A', 'Shift A'),
        ('Shift B', 'Shift B'),
        ('Shift C', 'Shift C'),
    ]

    serial_number = models.CharField(max_length=100, primary_key=True, db_index=True)  # e.g. 'FG-BRK-20260901-001'
    product = models.ForeignKey(ProductMaster, on_delete=models.CASCADE, related_name='fg_products')
    product_name = models.CharField(max_length=255)
    part_number = models.CharField(max_length=100)
    production_date = models.DateField(db_index=True)
    production_shift = models.CharField(max_length=20, choices=SHIFT_CHOICES, default='Shift A')
    box = models.ForeignKey(MotherBox, on_delete=models.SET_NULL, null=True, blank=True, related_name='items')
    scanned_at = models.DateTimeField()
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default='PACKED', db_index=True)
    is_suspected = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'fg_products'
        ordering = ['-scanned_at']

    def __str__(self):
        return f"{self.serial_number} - {self.part_number} [{self.status}]"


class DispatchBatch(models.Model):
    """Factory outbound dispatch batch record from Station 2."""
    id = models.CharField(max_length=64, primary_key=True)  # e.g. 'DISP-001'
    invoice_number = models.CharField(max_length=100, unique=True, db_index=True)
    dispatch_type = models.CharField(max_length=50)  # 'DIRECT_SALE' | 'SISTER_CONCERN'
    dispatch_date = models.DateField(db_index=True)
    customer = models.ForeignKey(CustomerMaster, on_delete=models.CASCADE, related_name='factory_dispatches')
    customer_name = models.CharField(max_length=255)
    customer_email = models.EmailField()
    customer_address = models.TextField()
    boxes = models.ManyToManyField(MotherBox, related_name='dispatch_batches')
    vehicle_number = models.CharField(max_length=50, blank=True, default='')
    notes = models.TextField(blank=True, default='')
    created_by = models.CharField(max_length=150)
    created_at = models.DateTimeField()

    class Meta:
        db_table = 'dispatch_batches'
        ordering = ['-created_at']

    def __str__(self):
        return f"Factory Dispatch {self.invoice_number} ({self.dispatch_type})"


class SisterConcernDispatchBatch(models.Model):
    """Sister Concern outbound dispatch batch record from Station 3."""
    id = models.CharField(max_length=64, primary_key=True)  # e.g. 'SCDISP-001'
    sc_invoice_number = models.CharField(max_length=100, unique=True, db_index=True)
    factory_invoice_reference = models.CharField(max_length=100, blank=True, default='')
    dispatch_date = models.DateField(db_index=True)
    final_customer = models.ForeignKey(CustomerMaster, on_delete=models.CASCADE, related_name='sc_dispatches')
    final_customer_name = models.CharField(max_length=255)
    final_customer_email = models.EmailField()
    final_customer_address = models.TextField()
    boxes = models.ManyToManyField(MotherBox, related_name='sister_concern_dispatches')
    vehicle_number = models.CharField(max_length=50, blank=True, default='')
    notes = models.TextField(blank=True, default='')
    created_by = models.CharField(max_length=150)
    created_at = models.DateTimeField()

    class Meta:
        db_table = 'sister_concern_dispatches'
        ordering = ['-created_at']

    def __str__(self):
        return f"SC Dispatch {self.sc_invoice_number} -> {self.final_customer_name}"


class ContainmentNotice(models.Model):
    """QA Containment and Recall record from Station 4."""
    SEVERITY_CHOICES = [
        ('CRITICAL', 'Critical'),
        ('MAJOR', 'Major'),
        ('MODERATE', 'Moderate'),
    ]

    STATUS_CHOICES = [
        ('SENT', 'Sent'),
        ('ACKNOWLEDGED', 'Acknowledged'),
    ]

    id = models.CharField(max_length=64, primary_key=True)  # e.g. 'NOTC-001'
    notice_number = models.CharField(max_length=100, unique=True, db_index=True)
    issue_date = models.DateField(db_index=True)
    defect_description = models.TextField()
    severity = models.CharField(max_length=20, choices=SEVERITY_CHOICES, default='CRITICAL')
    investigated_by = models.CharField(max_length=150)
    target_customer_name = models.CharField(max_length=255)
    target_customer_email = models.EmailField()
    suspected_serial_numbers = models.JSONField(default=list)
    affected_box_ids = models.JSONField(default=list)
    product_name = models.CharField(max_length=255)
    part_number = models.CharField(max_length=100)
    factory_invoice_number = models.CharField(max_length=100, blank=True, default='')
    quarantine_instructions = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='SENT')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'containment_notices'
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.notice_number} [{self.severity}] - {self.product_name}"


class AuditLogEntry(models.Model):
    """Immutable audit trail log for automotive compliance and traceability."""
    id = models.CharField(max_length=64, primary_key=True)  # e.g. 'AUD-001' or UUID
    timestamp = models.DateTimeField(db_index=True)
    action_type = models.CharField(max_length=100, db_index=True)
    action_title = models.CharField(max_length=255)
    actor = models.CharField(max_length=150)
    stage = models.CharField(max_length=100, db_index=True)
    stage_name = models.CharField(max_length=150)
    entity_id = models.CharField(max_length=100, db_index=True)
    entity_type = models.CharField(max_length=50, db_index=True)
    description = models.TextField()
    status_after = models.CharField(max_length=100)
    location = models.CharField(max_length=255, blank=True, default='')
    details = models.JSONField(blank=True, default=dict)

    class Meta:
        db_table = 'audit_logs'
        ordering = ['-timestamp']

    def __str__(self):
        return f"[{self.timestamp}] {self.action_type} - {self.entity_id}"
