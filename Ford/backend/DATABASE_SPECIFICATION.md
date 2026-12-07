# Database & Architecture Specification

## 1. System Overview & Architecture
This database is purpose-built for the **Automotive Finished Goods (FG) Traceability & Dispatch System**, complying with **IATF 16949 / ISO 9001** standards for parts genealogy, outbound dispatch, and quarantine containment.

- **Primary Database Engine**: PostgreSQL 17+ (Production)
- **Fallback / Standalone Engine**: SQLite 3 (Automatic fallback support)
- **Backend Framework**: Django 5.2 / Django REST Framework
- **Service Port**: `8005` (API), `5432` (PostgreSQL)

---

## 2. Ports and Services Configuration Reference
All ports and service credentials are centralized in:
[`backend/ports_and_services.env`](file:///Users/omdeole/Downloads/For_Cursor/Ford/backend/ports_and_services.env)

```ini
FRONTEND_PORT=3000
BACKEND_PORT=8005
DATABASE_PORT=5432
DB_NAME=ford_traceability_db
DB_USER=omdeole
DB_HOST=localhost
DB_PORT=5432
BACKEND_API_BASE_URL=http://localhost:8005/api/v1
```

---

## 3. Relational Schema & Tables Specification

### 3.1 `products` (`ProductMaster`)
Stores automotive component definitions, part numbers, and box packing constraints.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(64)` | `PRIMARY KEY` | e.g. `PROD-001` |
| `part_number` | `VARCHAR(100)` | `UNIQUE`, `INDEX` | OEM Part number (e.g. `AUTO-BRK-402`) |
| `name` | `VARCHAR(255)` | `NOT NULL` | Description / Component name |
| `category` | `VARCHAR(100)` | `NOT NULL` | e.g. `Braking Systems` |
| `box_capacity` | `INTEGER` | `NOT NULL`, `CHECK >= 1` | Units per Mother Box |
| `unit` | `VARCHAR(50)` | `DEFAULT 'Pieces'` | Measurement unit |
| `weight_kg` | `NUMERIC(8,2)` | `NOT NULL` | Weight per piece in kg |
| `description` | `TEXT` | `BLANK` | Engineering specification notes |
| `is_active` | `BOOLEAN` | `DEFAULT TRUE` | Soft-deletion flag |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Record creation timestamp |
| `updated_at` | `TIMESTAMP` | `AUTO NOW` | Last update timestamp |

---

### 3.2 `customers` (`CustomerMaster`)
Stores manufacturing plant destinations, OEM customers, and sister concern distribution hubs.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(64)` | `PRIMARY KEY` | e.g. `CUST-001` |
| `name` | `VARCHAR(255)` | `NOT NULL` | Customer or sister entity name |
| `code` | `VARCHAR(100)` | `UNIQUE`, `INDEX` | e.g. `OEM-APEX-01`, `SIS-DE-01` |
| `email` | `VARCHAR(255)` | `NOT NULL` | QA / Inward receipt notification email |
| `address` | `TEXT` | `NOT NULL` | Facility address |
| `city` | `VARCHAR(100)` | `NOT NULL` | City name |
| `contact_person`| `VARCHAR(150)` | `NOT NULL` | Receiving manager or quality lead |
| `phone` | `VARCHAR(50)` | `NOT NULL` | Facility phone |
| `is_sister_concern`| `BOOLEAN` | `DEFAULT FALSE`| Flags intercompany transfer nodes |
| `created_at` | `TIMESTAMP` | `DEFAULT NOW()` | Record creation timestamp |
| `updated_at` | `TIMESTAMP` | `AUTO NOW` | Last update timestamp |

---

### 3.3 `mother_boxes` (`MotherBox`)
Primary aggregate container entity holding multiple serialized parts and tracking cross-dock journey.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(100)`| `PRIMARY KEY`, `INDEX` | Mother QR ID e.g. `BOX-20260901-BRK-001` |
| `product_id` | `VARCHAR(64)` | `FK -> products.id` | Associated product |
| `product_name`| `VARCHAR(255)` | `NOT NULL` | Cached product name for speed |
| `part_number` | `VARCHAR(100)` | `NOT NULL` | Cached part number |
| `box_capacity`| `INTEGER` | `NOT NULL` | Expected capacity |
| `production_date`| `DATE` | `INDEX` | Manufacturing date |
| `packed_at` | `TIMESTAMP` | `NOT NULL` | Packaging completion time |
| `packed_by` | `VARCHAR(150)` | `NOT NULL` | Packing operator name |
| `status` | `VARCHAR(50)` | `INDEX` | Lifecycle status (see below) |
| `dispatch_type`| `VARCHAR(50)` | `NULLABLE` | `DIRECT_SALE` or `SISTER_CONCERN` |
| `factory_invoice_number` | `VARCHAR(100)` | `INDEX`, `NULLABLE` | Primary dispatch SAP invoice |
| `factory_dispatch_date` | `DATE` | `NULLABLE` | Factory dispatch date |
| `initial_recipient_id` | `VARCHAR(64)` | `FK -> customers.id` | First destination entity |
| `initial_recipient_name` | `VARCHAR(255)`| `NULLABLE` | First destination name |
| `sister_concern_invoice_number` | `VARCHAR(100)` | `INDEX`, `NULLABLE` | Secondary dispatch invoice |
| `sister_concern_dispatch_date` | `DATE` | `NULLABLE` | Sister concern dispatch date |
| `final_customer_id` | `VARCHAR(64)` | `FK -> customers.id` | Ultimate OEM customer |
| `final_customer_name` | `VARCHAR(255)`| `NULLABLE` | Ultimate OEM customer name |
| `final_customer_email` | `VARCHAR(255)`| `NULLABLE` | Ultimate OEM QA email |

**Status Transitions for `mother_boxes`:**
1. `PACKED_IN_STOCK` (Station 1: Sealed in factory warehouse)
2. `DISPATCHED_DIRECT` (Station 2 Direct Sale: In transit to OEM)
3. `IN_TRANSIT_SISTER_CONCERN` (Station 2 Intercompany: In transit to Sister Concern)
4. `AT_SISTER_CONCERN` (Station 3 Inbound: Received at distribution hub)
5. `DISPATCHED_FINAL_CUSTOMER` (Station 3 Outbound: Shipped to final customer)

---

### 3.4 `fg_products` (`FGProduct`)
Atomic Finished Good serialized part bearing individual QR code.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `serial_number` | `VARCHAR(100)` | `PRIMARY KEY`, `INDEX` | Unique part QR (e.g. `FG-BRK-20260901-001`)|
| `product_id` | `VARCHAR(64)` | `FK -> products.id` | Product reference |
| `product_name` | `VARCHAR(255)` | `NOT NULL` | Component name |
| `part_number` | `VARCHAR(100)` | `NOT NULL` | Component part number |
| `production_date` | `DATE` | `INDEX` | Production date |
| `production_shift`| `VARCHAR(20)` | `Shift A/B/C` | Manufacturing shift |
| `box_id` | `VARCHAR(100)` | `FK -> mother_boxes.id` | Parent Mother Box |
| `scanned_at` | `TIMESTAMP` | `NOT NULL` | Scan timestamp |
| `status` | `VARCHAR(50)` | `INDEX` | `PACKED`, `DISPATCHED_DIRECT`, `DISPATCHED_TO_SISTER_CONCERN`, `DELIVERED_TO_CUSTOMER`, `QUARANTINED` |
| `is_suspected` | `BOOLEAN` | `DEFAULT FALSE` | Quality quarantine flag |

---

### 3.5 `dispatch_batches` & `dispatch_batches_boxes` (`DispatchBatch`)
Factory outbound dispatch batches created in Station 2.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(64)` | `PRIMARY KEY` | e.g. `DISP-001` |
| `invoice_number` | `VARCHAR(100)` | `UNIQUE`, `INDEX` | SAP Outbound Invoice Number |
| `dispatch_type` | `VARCHAR(50)` | `NOT NULL` | `DIRECT_SALE` or `SISTER_CONCERN` |
| `dispatch_date` | `DATE` | `INDEX` | Shipment dispatch date |
| `customer_id` | `VARCHAR(64)` | `FK -> customers.id` | Destination customer/sister unit |
| `customer_name` | `VARCHAR(255)` | `NOT NULL` | Name |
| `customer_email`| `VARCHAR(255)` | `NOT NULL` | Notification email |
| `customer_address`| `TEXT` | `NOT NULL` | Destination address |
| `vehicle_number`| `VARCHAR(50)` | `BLANK` | Transport vehicle / truck number |
| `notes` | `TEXT` | `BLANK` | Shipping instructions / dock notes |
| `created_by` | `VARCHAR(150)` | `NOT NULL` | Dispatch supervisor name |
| `created_at` | `TIMESTAMP` | `NOT NULL` | Dispatch timestamp |

---

### 3.6 `sister_concern_dispatches` (`SisterConcernDispatchBatch`)
Secondary outbound marriage dispatches created in Station 3.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(64)` | `PRIMARY KEY` | e.g. `SCDISP-001` |
| `sc_invoice_number` | `VARCHAR(100)` | `UNIQUE`, `INDEX` | Sister Concern invoice |
| `factory_invoice_reference` | `VARCHAR(100)` | `INDEX` | Upstream factory invoice |
| `dispatch_date` | `DATE` | `INDEX` | Sister concern dispatch date |
| `final_customer_id` | `VARCHAR(64)` | `FK -> customers.id` | Final OEM customer |
| `final_customer_name` | `VARCHAR(255)` | `NOT NULL` | Customer name |
| `final_customer_email` | `VARCHAR(255)` | `NOT NULL` | Customer email |
| `final_customer_address` | `TEXT` | `NOT NULL` | Delivery address |
| `vehicle_number` | `VARCHAR(50)` | `BLANK` | Delivery vehicle number |
| `notes` | `TEXT` | `BLANK` | Delivery notes |
| `created_by` | `VARCHAR(150)` | `NOT NULL` | Distribution store in-charge |
| `created_at` | `TIMESTAMP` | `NOT NULL` | Creation timestamp |

---

### 3.7 `containment_notices` (`ContainmentNotice`)
Quality containment and recall records issued from Station 4.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(64)` | `PRIMARY KEY` | e.g. `NOTC-001` |
| `notice_number` | `VARCHAR(100)` | `UNIQUE`, `INDEX` | e.g. `QA-RECALL-20260908` |
| `issue_date` | `DATE` | `INDEX` | Notice issue date |
| `defect_description` | `TEXT` | `NOT NULL` | Root cause / defect details |
| `severity` | `VARCHAR(20)` | `CRITICAL / MAJOR / MODERATE` | Defect severity level |
| `investigated_by` | `VARCHAR(150)` | `NOT NULL` | QA Lead auditor name |
| `target_customer_name`| `VARCHAR(255)` | `NOT NULL` | Recipient OEM name |
| `target_customer_email`| `VARCHAR(255)` | `NOT NULL` | Recipient QA email |
| `suspected_serial_numbers` | `JSONB` | `DEFAULT []` | Serial numbers quarantined |
| `affected_box_ids` | `JSONB` | `DEFAULT []` | Affected Mother Box IDs |
| `product_name` | `VARCHAR(255)` | `NOT NULL` | Product name |
| `part_number` | `VARCHAR(100)` | `NOT NULL` | Part number |
| `factory_invoice_number` | `VARCHAR(100)` | `BLANK` | Upstream invoice reference |
| `quarantine_instructions` | `TEXT` | `NOT NULL` | 8D containment directives |
| `status` | `VARCHAR(20)` | `SENT / ACKNOWLEDGED` | Recall status |

---

### 3.8 `audit_logs` (`AuditLogEntry`)
Immutable audit log maintaining a complete ledger of every packaging, shipping, intake, and recall transaction.

| Column | Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | `VARCHAR(64)` | `PRIMARY KEY` | e.g. `AUD-001` |
| `timestamp` | `TIMESTAMP` | `INDEX`, `NOT NULL` | ISO transaction timestamp |
| `action_type` | `VARCHAR(100)` | `INDEX` | Action enum (e.g. `BOX_PACKED`, `FACTORY_DISPATCH_DIRECT`) |
| `action_title` | `VARCHAR(255)` | `NOT NULL` | Human-readable title |
| `actor` | `VARCHAR(150)` | `NOT NULL` | Operator / supervisor who performed action |
| `stage` | `VARCHAR(100)` | `INDEX` | Station identifier |
| `stage_name` | `VARCHAR(150)` | `NOT NULL` | Station title |
| `entity_id` | `VARCHAR(100)` | `INDEX` | Associated Box, Invoice, or Serial ID |
| `entity_type` | `VARCHAR(50)` | `INDEX` | `BOX`, `DISPATCH`, `SC_DISPATCH`, `NOTICE`, `ITEM` |
| `description` | `TEXT` | `NOT NULL` | Full narrative |
| `status_after` | `VARCHAR(100)` | `NOT NULL` | Entity status after transaction |
| `location` | `VARCHAR(255)` | `BLANK` | Physical location (e.g. `Takwe Plant Dock`) |
| `details` | `JSONB` | `DEFAULT {}` | Key-value transaction payload |
