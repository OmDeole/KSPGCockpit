#!/usr/bin/env bash
set -e

# Change directory to backend root
cd "$(dirname "$0")"

# Load ports_and_services.env if present
if [ -f "ports_and_services.env" ]; then
    set -a
    # shellcheck disable=SC1091
    source ports_and_services.env
    set +a
fi

BACKEND_PORT="${BACKEND_PORT:-8005}"

# Activate Python virtual environment
if [ -d "venv" ]; then
    source venv/bin/activate
else
    echo "Creating virtual environment..."
    python3 -m venv venv
    source venv/bin/activate
    pip install -r requirements.txt
fi

echo "=================================================================="
echo " Starting Trace FG Traceability & Dispatch Django Backend Server  "
echo " Ports: ${BACKEND_PORT} (API), 5432 (PostgreSQL)                  "
echo " API Docs & Base: http://localhost:${BACKEND_PORT}/api/v1/        "
echo " Health Check:    http://localhost:${BACKEND_PORT}/api/v1/health/ "
echo "=================================================================="

# Apply migrations
python manage.py migrate --noinput

# Start development server on port ${BACKEND_PORT}
exec python manage.py runserver "0.0.0.0:${BACKEND_PORT}"
