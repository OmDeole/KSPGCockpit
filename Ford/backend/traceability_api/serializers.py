from rest_framework import serializers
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


class ProductMasterSerializer(serializers.ModelSerializer):
    partNumber = serializers.CharField(source='part_number')
    boxCapacity = serializers.IntegerField(source='box_capacity')
    weightKg = serializers.FloatField(source='weight_kg')

    class Meta:
        model = ProductMaster
        fields = [
            'id',
            'partNumber',
            'name',
            'category',
            'boxCapacity',
            'unit',
            'weightKg',
            'description',
            'is_active',
        ]

    def create(self, validated_data):
        return ProductMaster.objects.create(**validated_data)

    def update(self, instance, validated_data):
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        return instance


class CustomerMasterSerializer(serializers.ModelSerializer):
    contactPerson = serializers.CharField(source='contact_person')
    isSisterConcern = serializers.BooleanField(source='is_sister_concern', required=False, default=False)

    class Meta:
        model = CustomerMaster
        fields = [
            'id',
            'name',
            'code',
            'email',
            'address',
            'city',
            'contactPerson',
            'phone',
            'isSisterConcern',
        ]


class FGProductSerializer(serializers.ModelSerializer):
    serialNumber = serializers.CharField(source='serial_number')
    productId = serializers.CharField(source='product_id')
    productName = serializers.CharField(source='product_name')
    partNumber = serializers.CharField(source='part_number')
    productionDate = serializers.DateField(source='production_date', format='%Y-%m-%d')
    productionShift = serializers.CharField(source='production_shift')
    boxId = serializers.CharField(source='box_id', allow_null=True, required=False)
    scannedAt = serializers.DateTimeField(source='scanned_at', format='%Y-%m-%d %H:%M:%S')
    isSuspected = serializers.BooleanField(source='is_suspected', default=False)

    class Meta:
        model = FGProduct
        fields = [
            'serialNumber',
            'productId',
            'productName',
            'partNumber',
            'productionDate',
            'productionShift',
            'boxId',
            'scannedAt',
            'status',
            'isSuspected',
        ]


class MotherBoxSerializer(serializers.ModelSerializer):
    productId = serializers.CharField(source='product_id')
    productName = serializers.CharField(source='product_name')
    partNumber = serializers.CharField(source='part_number')
    boxCapacity = serializers.IntegerField(source='box_capacity')
    productionDate = serializers.DateField(source='production_date', format='%Y-%m-%d')
    packedAt = serializers.DateTimeField(source='packed_at', format='%Y-%m-%d %H:%M:%S')
    packedBy = serializers.CharField(source='packed_by')
    itemSerials = serializers.SerializerMethodField()

    dispatchType = serializers.CharField(source='dispatch_type', allow_null=True, required=False)
    factoryInvoiceNumber = serializers.CharField(source='factory_invoice_number', allow_null=True, required=False)
    factoryDispatchDate = serializers.DateField(source='factory_dispatch_date', allow_null=True, required=False, format='%Y-%m-%d')
    initialRecipientId = serializers.CharField(source='initial_recipient_id', allow_null=True, required=False)
    initialRecipientName = serializers.CharField(source='initial_recipient_name', allow_null=True, required=False)

    sisterConcernInvoiceNumber = serializers.CharField(source='sister_concern_invoice_number', allow_null=True, required=False)
    sisterConcernDispatchDate = serializers.DateField(source='sister_concern_dispatch_date', allow_null=True, required=False, format='%Y-%m-%d')
    finalCustomerId = serializers.CharField(source='final_customer_id', allow_null=True, required=False)
    finalCustomerName = serializers.CharField(source='final_customer_name', allow_null=True, required=False)
    finalCustomerEmail = serializers.EmailField(source='final_customer_email', allow_null=True, required=False)

    class Meta:
        model = MotherBox
        fields = [
            'id',
            'productId',
            'productName',
            'partNumber',
            'boxCapacity',
            'productionDate',
            'packedAt',
            'packedBy',
            'itemSerials',
            'status',
            'dispatchType',
            'factoryInvoiceNumber',
            'factoryDispatchDate',
            'initialRecipientId',
            'initialRecipientName',
            'sisterConcernInvoiceNumber',
            'sisterConcernDispatchDate',
            'finalCustomerId',
            'finalCustomerName',
            'finalCustomerEmail',
        ]

    def get_itemSerials(self, obj):
        return list(obj.items.values_list('serial_number', flat=True))


class DispatchBatchSerializer(serializers.ModelSerializer):
    invoiceNumber = serializers.CharField(source='invoice_number')
    dispatchType = serializers.CharField(source='dispatch_type')
    dispatchDate = serializers.DateField(source='dispatch_date', format='%Y-%m-%d')
    customerId = serializers.CharField(source='customer_id')
    customerName = serializers.CharField(source='customer_name')
    customerEmail = serializers.EmailField(source='customer_email')
    customerAddress = serializers.CharField(source='customer_address')
    boxIds = serializers.SerializerMethodField()
    vehicleNumber = serializers.CharField(source='vehicle_number', required=False, allow_blank=True)
    createdBy = serializers.CharField(source='created_by')
    createdAt = serializers.DateTimeField(source='created_at', format='%Y-%m-%d %H:%M:%S')

    class Meta:
        model = DispatchBatch
        fields = [
            'id',
            'invoiceNumber',
            'dispatchType',
            'dispatchDate',
            'customerId',
            'customerName',
            'customerEmail',
            'customerAddress',
            'boxIds',
            'vehicleNumber',
            'notes',
            'createdBy',
            'createdAt',
        ]

    def get_boxIds(self, obj):
        return list(obj.boxes.values_list('id', flat=True))


class SisterConcernDispatchBatchSerializer(serializers.ModelSerializer):
    scInvoiceNumber = serializers.CharField(source='sc_invoice_number')
    factoryInvoiceReference = serializers.CharField(source='factory_invoice_reference', required=False, allow_blank=True)
    dispatchDate = serializers.DateField(source='dispatch_date', format='%Y-%m-%d')
    finalCustomerId = serializers.CharField(source='final_customer_id')
    finalCustomerName = serializers.CharField(source='final_customer_name')
    finalCustomerEmail = serializers.EmailField(source='final_customer_email')
    finalCustomerAddress = serializers.CharField(source='final_customer_address')
    boxIds = serializers.SerializerMethodField()
    vehicleNumber = serializers.CharField(source='vehicle_number', required=False, allow_blank=True)
    createdBy = serializers.CharField(source='created_by')
    createdAt = serializers.DateTimeField(source='created_at', format='%Y-%m-%d %H:%M:%S')

    class Meta:
        model = SisterConcernDispatchBatch
        fields = [
            'id',
            'scInvoiceNumber',
            'factoryInvoiceReference',
            'dispatchDate',
            'finalCustomerId',
            'finalCustomerName',
            'finalCustomerEmail',
            'finalCustomerAddress',
            'boxIds',
            'vehicleNumber',
            'notes',
            'createdBy',
            'createdAt',
        ]

    def get_boxIds(self, obj):
        return list(obj.boxes.values_list('id', flat=True))


class ContainmentNoticeSerializer(serializers.ModelSerializer):
    noticeNumber = serializers.CharField(source='notice_number')
    issueDate = serializers.DateField(source='issue_date', format='%Y-%m-%d')
    defectDescription = serializers.CharField(source='defect_description')
    investigatedBy = serializers.CharField(source='investigated_by')
    targetCustomerName = serializers.CharField(source='target_customer_name')
    targetCustomerEmail = serializers.EmailField(source='target_customer_email')
    suspectedSerialNumbers = serializers.ListField(source='suspected_serial_numbers', child=serializers.CharField())
    affectedBoxIds = serializers.ListField(source='affected_box_ids', child=serializers.CharField())
    productName = serializers.CharField(source='product_name')
    partNumber = serializers.CharField(source='part_number')
    factoryInvoiceNumber = serializers.CharField(source='factory_invoice_number', required=False, allow_blank=True)
    quarantineInstructions = serializers.CharField(source='quarantine_instructions')

    class Meta:
        model = ContainmentNotice
        fields = [
            'id',
            'noticeNumber',
            'issueDate',
            'defectDescription',
            'severity',
            'investigatedBy',
            'targetCustomerName',
            'targetCustomerEmail',
            'suspectedSerialNumbers',
            'affectedBoxIds',
            'productName',
            'partNumber',
            'factoryInvoiceNumber',
            'quarantineInstructions',
            'status',
        ]


class AuditLogEntrySerializer(serializers.ModelSerializer):
    timestamp = serializers.DateTimeField(format='%Y-%m-%d %H:%M:%S')
    actionType = serializers.CharField(source='action_type')
    actionTitle = serializers.CharField(source='action_title')
    stageName = serializers.CharField(source='stage_name')
    entityId = serializers.CharField(source='entity_id')
    entityType = serializers.CharField(source='entity_type')
    statusAfter = serializers.CharField(source='status_after')

    class Meta:
        model = AuditLogEntry
        fields = [
            'id',
            'timestamp',
            'actionType',
            'actionTitle',
            'actor',
            'stage',
            'stageName',
            'entityId',
            'entityType',
            'description',
            'statusAfter',
            'location',
            'details',
        ]
