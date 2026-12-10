import os
import multiprocessing

# Gunicorn Production Configuration for Trace Backend

bind = f"0.0.0.0:{os.getenv('BACKEND_PORT', '8005')}"

# Concurrency: 2 * CPU cores + 1 is typical standard, configurable via env
default_workers = (multiprocessing.cpu_count() * 2) + 1
workers = int(os.getenv('GUNICORN_WORKERS', default_workers))
threads = int(os.getenv('GUNICORN_THREADS', '2'))
worker_class = 'gthread'

# Timeouts & Keep-Alive
timeout = int(os.getenv('GUNICORN_TIMEOUT', '60'))
keepalive = int(os.getenv('GUNICORN_KEEPALIVE', '5'))

# Memory Leak Prevention: Periodically restart workers after handling requests
max_requests = int(os.getenv('GUNICORN_MAX_REQUESTS', '1000'))
max_requests_jitter = int(os.getenv('GUNICORN_MAX_REQUESTS_JITTER', '100'))

# Logging
accesslog = '-'  # Standard output
errorlog = '-'   # Standard error
loglevel = os.getenv('GUNICORN_LOG_LEVEL', 'info')

# Process naming
proc_name = 'trace_django_backend'
