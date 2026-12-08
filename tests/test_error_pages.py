import unittest
from unittest.mock import patch

from werkzeug.exceptions import Forbidden, InternalServerError

import app as hms_app


class ErrorPageTests(unittest.TestCase):
    def test_not_found_page_is_friendly_and_has_public_theme_toggle(self):
        with patch.dict(
            hms_app.app.config,
            {"TESTING": True, "WTF_CSRF_ENABLED": False},
        ):
            response = hms_app.app.test_client().get("/__missing_error_page")

        self.assertEqual(response.status_code, 404)
        self.assertIn(b"We can\xe2\x80\x99t find that page.", response.data)
        self.assertIn(b"data-theme-toggle", response.data)
        self.assertIn(b"/static/css/dark-mode.css", response.data)

    def test_forbidden_page_keeps_the_403_status(self):
        with hms_app.app.test_request_context("/__forbidden_error_page"):
            response = hms_app.app.make_response(
                hms_app.app.handle_http_exception(Forbidden())
            )

        self.assertEqual(response.status_code, 403)
        self.assertIn(b"workspace is not available", response.data)

    def test_internal_error_page_does_not_expose_exception_details(self):
        with patch.dict(
            hms_app.app.config,
            {
                "TESTING": True,
                "WTF_CSRF_ENABLED": False,
                "PROPAGATE_EXCEPTIONS": False,
            },
        ):
            with hms_app.app.test_request_context("/__internal_error_page"):
                response = hms_app.app.make_response(
                    hms_app.app.handle_http_exception(
                        InternalServerError(
                            description="internal detail must not be shown"
                        )
                    )
                )

        self.assertEqual(response.status_code, 500)
        self.assertIn(b"We couldn\xe2\x80\x99t complete that request.", response.data)
        self.assertNotIn(b"internal detail must not be shown", response.data)


if __name__ == "__main__":
    unittest.main()
