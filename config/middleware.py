import logging
from time import perf_counter


request_logger = logging.getLogger('stark.requests')


class RequestLoggingMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        started_at = perf_counter()
        response = self.get_response(request)
        duration_ms = (perf_counter() - started_at) * 1000
        status_code = response.status_code
        log_level = (
            logging.ERROR
            if status_code >= 500
            else logging.WARNING
            if status_code >= 400
            else logging.INFO
        )
        request_logger.log(
            log_level,
            '%s %r returned %s in %.1f ms',
            request.method,
            request.path_info,
            status_code,
            duration_ms,
        )
        return response
