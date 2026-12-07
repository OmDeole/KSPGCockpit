# Ford Automotive FG Traceability & Dispatch — Django Backend

This backend service implements the complete business logic, data models, and REST APIs for the 4-station automotive finished goods traceability system.

---

## 1. Quick Start (Running Independently)

### Prerequisites
- Python 3.11+
- PostgreSQL (or automatic fallback to SQLite)

### Installation & Launch in 3 Steps

1. **Activate Virtual Environment & Install Dependencies**:
   ```bash
   cd backend
   source venv/bin/activate
   pip install -r requirements.txt
   ```

2. **Apply Migrations & Seed Initial Master Data**:
   ```bash
   python manage.py migrate
   python manage.py seed_traceability_data
   ```

3. **Run Development Server on Port 8005**:
   ```bash
   python manage.py runserver 0.0.0.0:8005
   ```

The backend is now accessible at:
- **API Base**: `http://localhost:8005/api/v1/`
- **Health Check**: `http://localhost:8005/api/v1/health/`
- **Initial Data State**: `http://localhost:8005/api/v1/initial-state/`
- **Django Admin**: `http://localhost:8005/admin/`

---

## 2. Ports and Configuration Reference
All service ports and connection credentials are centrally defined in:
[`backend/ports_and_services.env`](file:///Users/omdeole/Downloads/For_Cursor/Ford/backend/ports_and_services.env)

| Service | Host Port | Purpose |
| :--- | :--- | :--- |
| **Frontend UI** | `3000` | React / Vite SPA |
| **Django Backend API** | `8005` | Django REST Framework |
| **PostgreSQL Database** | `5432` | Relational Storage (`ford_traceability_db`) |

---

## 3. Running Automated Tests
To run the automated end-to-end workflow test suite:
```bash
python manage.py test traceability_api
```
All 6 tests verify Station 1 (Packaging), Station 2 (Factory Dispatch), Station 3 (Sister Concern), Station 4 (QA Recall), and Audit Trails against PostgreSQL.

---

## 4. Integration & Merging Guide (Merging into Large Project)

When merging this module into a larger project:

1. **Frontend Integration**:
   - Copy or mount `<FordTraceabilityModule embedded apiBaseUrl="http://localhost:8005/api/v1" />` (or `src/` module) into the larger project frontend (see [`MONOLITH_MERGE_GUIDE.md`](file:///Users/omdeole/Downloads/For_Cursor/Ford/MONOLITH_MERGE_GUIDE.md)).
   - Point the frontend API base URL in your parent `.env`:
     ```env
     VITE_TRACEABILITY_API_URL=http://localhost:8005/api/v1
     ```

2. **Backend Separation**:
   - The Django backend is 100% decoupled and can run as an independent microservice or container.
   - It has CORS preconfigured to allow requests from any frontend origin specified in `ports_and_services.env`.
   - Serializers output standard JSON with camelCase field naming matching the React data types.
