from django.http import HttpResponse
from django.test import RequestFactory, SimpleTestCase

from config.middleware import RequestLoggingMiddleware


class RequestLoggingMiddlewareTests(SimpleTestCase):
    def test_logs_request_status_without_query_parameters(self):
        request = RequestFactory().get(
            '/api/transactions/?access_token=do-not-log',
        )
        middleware = RequestLoggingMiddleware(
            lambda _request: HttpResponse(status=404),
        )

        with self.assertLogs('stark.requests', level='WARNING') as captured:
            response = middleware(request)

        self.assertEqual(response.status_code, 404)
        self.assertIn("GET '/api/transactions/' returned 404", captured.output[0])
        self.assertNotIn('access_token', captured.output[0])
