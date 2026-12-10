import logging
from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status
from django.utils import timezone

logger = logging.getLogger('traceability.errors')


def custom_exception_handler(exc, context):
    """
    Standardized DRF Exception Handler for Production.
    Ensures all error responses across the API conform to a clean,
    structured JSON format and are logged with request context.
    """
    # Call REST framework's default exception handler first to get the standard error response
    response = exception_handler(exc, context)

    view_name = context.get('view').__class__.__name__ if context.get('view') else 'UnknownView'
    request = context.get('request')
    path = request.path if request else 'UnknownPath'
    method = request.method if request else 'UnknownMethod'

    if response is not None:
        # Standard DRF exception (e.g. ValidationError, NotFound, PermissionDenied)
        error_detail = response.data
        if isinstance(error_detail, dict):
            # Format dict errors into readable string if needed
            first_err = next(iter(error_detail.values()), None)
            if isinstance(first_err, list) and len(first_err) > 0:
                msg = str(first_err[0])
            else:
                msg = str(error_detail)
        elif isinstance(error_detail, list) and len(error_detail) > 0:
            msg = str(error_detail[0])
        else:
            msg = str(error_detail)

        response.data = {
            "success": False,
            "error": msg,
            "details": response.data,
            "statusCode": response.status_code,
            "path": path,
            "timestamp": timezone.now().isoformat()
        }
        logger.warning(f"Handled API error in {view_name} [{method} {path}]: {msg}")
    else:
        # Unhandled 500 error
        logger.exception(f"Unhandled critical exception in {view_name} [{method} {path}]: {str(exc)}")
        response = Response(
            {
                "success": False,
                "error": "An internal server error occurred. Please contact the administrator.",
                "details": str(exc) if hasattr(exc, 'message') else "Internal error",
                "statusCode": status.HTTP_500_INTERNAL_SERVER_ERROR,
                "path": path,
                "timestamp": timezone.now().isoformat()
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    return response
