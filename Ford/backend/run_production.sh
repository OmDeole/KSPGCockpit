#!/usr/bin/env bash
set -e

# Change directory to backend root
cd "$(dirname "$0")"

# Load ports_and_services.env if present (without overriding already-exported env vars)
if [ -f "ports_and_services.env" ]; then
    set -a
    # shellcheck disable=SC1091
    source ports_and_services.env
    set +a
fi

export BACKEND_PORT="${BACKEND_PORT:-8005}"

# Activate Python virtual environment
if [ -d "venv" ]; then
    source venv/bin/activate
fi

echo "=================================================================="
echo " Starting Trace Backend in Production Mode (Gunicorn WSGI)        "
echo " Configuration: gunicorn.conf.py                                  "
echo " Static Files:  staticfiles/ (Served via WhiteNoise)              "
echo " Port:          ${BACKEND_PORT}                                   "
echo " Health Check:  http://localhost:${BACKEND_PORT}/api/v1/health/   "
echo "=================================================================="

# Apply database migrations
python manage.py migrate --noinput

# Collect static assets
python manage.py collectstatic --noinput

# Run Gunicorn production server
exec gunicorn -c gunicorn.conf.py backend_config.wsgi:application
