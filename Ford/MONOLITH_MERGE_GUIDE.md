# Monolith Merge Guide — Ford Automotive FG Traceability & Dispatch

This guide explains how to merge this frontend cleanly into a larger React monolith while running the Django backend separately on **port `8005`**.

---

## 1. Architecture Summary

- **Frontend Module (`src/`)**: Zero path-alias (`@/`) dependencies — every internal import is relative (`./` or `../`), so the entire `src/` folder can be copied straight into a subfolder of any monolith without breaking imports.
- **Single Entry Component**: [`src/index.ts`](file:///Users/omdeole/Downloads/For_Cursor/Ford/src/index.ts) exports `<FordTraceabilityModule />`, individual station views, providers, and API helpers.
- **Separate Backend on Port `8005`**:
  - The Django REST backend runs independently on **`0.0.0.0:8005`** (`/api/v1/...`).
  - Uses dedicated env var **`VITE_TRACEABILITY_API_URL`** (never generic `VITE_API_BASE_URL`) so it will **not** collide with the host monolith's own backend URL.
  - If `VITE_TRACEABILITY_API_URL` and `apiBaseUrl` prop are omitted, [`getApiBaseUrl()`](file:///Users/omdeole/Downloads/For_Cursor/Ford/src/services/api.ts) automatically targets `http(s)://<current-hostname>:8005/api/v1`.
  - All state updates also mirror to `localStorage` (`trace_v1_*` keys), so UI workflows stay responsive even if the backend is temporarily unreachable.

---

## 2. Step-by-Step Frontend Merge (Into Host Monolith)

### Step 1: Install Required NPM Dependencies in the Monolith
Ensure the host `package.json` includes:
```json
{
  "lucide-react": "^0.546.0",
  "qrcode": "^1.5.4",
  "html5-qrcode": "^2.3.8",
  "recharts": "^3.10.1",
  "motion": "^12.23.24"
}
```
Dev/types if using TypeScript: `@types/qrcode`.  
Styling uses **Tailwind CSS v4** (`@import "tailwindcss";` in `src/index.css`) plus standard utility classes. Merge the `@media print` rules from [`src/index.css`](file:///Users/omdeole/Downloads/For_Cursor/Ford/src/index.css) into the monolith's global CSS if label printing is needed.

### Step 2: Copy the Frontend Module Directory
Copy `src/` from this repo into a dedicated module folder inside your monolith, for example:
```text
<monolith>/src/modules/ford-traceability/
```
(You can omit `src/test/` if your monolith test runner differs, and omit `src/main.tsx` / `src/App.tsx`.)

### Step 3: Mount `<FordTraceabilityModule />` in the Monolith Router/Layout
Use `embedded={true}` so the module does **not** render a competing full-screen sidebar inside your monolith's existing layout:

```tsx
import { FordTraceabilityModule } from './modules/ford-traceability';

// Option A: Mount full 4-station hub inside a monolith route
export function TraceabilityPage() {
  return (
    <FordTraceabilityModule
      embedded
      apiBaseUrl={import.meta.env.VITE_TRACEABILITY_API_URL || 'http://localhost:8005/api/v1'}
      initialActor="actor1" // 'actor1' | 'actor2' | 'actor3' | 'actor4' | 'dashboard'
    />
  );
}
```

Or map monolith routes directly to specific stations using `initialActor`:
- `/traceability/packaging` -> `initialActor="actor1"`
- `/traceability/dispatch` -> `initialActor="actor2"`
- `/traceability/sister-concern` -> `initialActor="actor3"`
- `/traceability/qa` -> `initialActor="actor4"`
- `/traceability/dashboard` -> `initialActor="dashboard"`

### Step 4: Configure the Backend Endpoint in the Monolith Frontend
Set in the host monolith's `.env` (or pass `apiBaseUrl` prop directly):
```env
VITE_TRACEABILITY_API_URL=http://localhost:8005/api/v1
```
Supported env variable names (checked in order):
1. `apiBaseUrl` prop on `<FordTraceabilityModule />` / `configureTraceabilityApi({ baseUrl })`
2. `window.__TRACEABILITY_API_BASE_URL__`
3. `VITE_TRACEABILITY_API_URL` / `VITE_FORD_TRACE_API_URL` / `NEXT_PUBLIC_TRACEABILITY_API_URL` / `REACT_APP_TRACEABILITY_API_URL`
4. Automatic fallback: `${window.location.protocol}//${window.location.hostname}:8005/api/v1`

> **Datalogic GD4500 Scanner Safety in Monoliths:** `DatalogicGryphonScannerService` only intercepts hardware keyboard-wedge bursts while at least one traceability view/listener is mounted (`subscribers.length > 0`), so navigating to other monolith pages will never interfere with forms elsewhere in the host app.

---

## 3. Running the Separate Django Backend on Port `8005`

All backend configs default to **`BACKEND_PORT=8005`**:
- [`backend/ports_and_services.env`](file:///Users/omdeole/Downloads/For_Cursor/Ford/backend/ports_and_services.env)
- [`backend/gunicorn.conf.py`](file:///Users/omdeole/Downloads/For_Cursor/Ford/backend/gunicorn.conf.py)
- [`backend/run_production.sh`](file:///Users/omdeole/Downloads/For_Cursor/Ford/backend/run_production.sh)
- [`backend/start_backend.sh`](file:///Users/omdeole/Downloads/For_Cursor/Ford/backend/start_backend.sh)
- [`backend/Dockerfile`](file:///Users/omdeole/Downloads/For_Cursor/Ford/backend/Dockerfile) & [`docker-compose.prod.yml`](file:///Users/omdeole/Downloads/For_Cursor/Ford/docker-compose.prod.yml)

### Start Commands
```bash
# Development server (port 8005)
./backend/start_backend.sh

# Production Gunicorn WSGI server (port 8005)
./backend/run_production.sh
```

### Multi-Project Server Notes (CORS & Hosts)
If the monolith frontend runs on a different server IP/domain/port, update `backend/ports_and_services.env` (or container env):
```env
BACKEND_PORT=8005
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1,0.0.0.0,<YOUR_SERVER_IP_OR_DOMAIN>
CORS_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173,http://<YOUR_MONOLITH_HOST_AND_PORT>
CSRF_TRUSTED_ORIGINS=http://localhost:3000,http://localhost:5173,http://<YOUR_MONOLITH_HOST_AND_PORT>
```
Or set `CORS_ALLOW_ALL_ORIGINS=True` in trusted internal network environments.

Verify backend health at:
```bash
curl http://localhost:8005/api/v1/health/
```
