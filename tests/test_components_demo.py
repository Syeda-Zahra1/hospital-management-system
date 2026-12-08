import re
import unittest
from unittest.mock import patch

import app as hms_app


class ComponentsDemoTests(unittest.TestCase):
    def test_admin_can_render_the_complete_component_showcase(self):
        with patch.dict(
            hms_app.app.config,
            {
                "TESTING": True,
                "WTF_CSRF_ENABLED": False,
                "CHATBOT_ENABLED": False,
            },
        ):
            client = hms_app.app.test_client()
            with client.session_transaction() as browser_session:
                browser_session.update(
                    user_id=12,
                    role="admin",
                    full_name="Demo Admin",
                )

            response = client.get("/admin/components")

        self.assertEqual(response.status_code, 200)
        html = response.data.decode()
        button_section = re.search(
            r'<section class="component-section" aria-labelledby="component-buttons-title">.*?</section>',
            html,
            re.S,
        )
        self.assertIsNotNone(button_section)
        self.assertEqual(
            len(
                re.findall(
                    r'class="btn btn-(?:primary|secondary|outline|success|danger) btn-(?:sm|md|lg)"',
                    button_section.group(0),
                )
            ),
            15,
        )
        table_body = re.search(r"<tbody>.*?</tbody>", html, re.S)
        self.assertIsNotNone(table_body)
        self.assertEqual(len(re.findall(r"<tr\b", table_body.group(0))), 8)
        self.assertIn('id="componentPreviewModal"', html)
        self.assertIn("/static/css/components.css", html)
        self.assertIn("/static/js/components-demo.js", html)

    def test_component_showcase_is_admin_only(self):
        with patch.dict(
            hms_app.app.config,
            {"TESTING": True, "WTF_CSRF_ENABLED": False},
        ):
            client = hms_app.app.test_client()
            self.assertEqual(client.get("/admin/components").status_code, 302)

            with client.session_transaction() as browser_session:
                browser_session.update(
                    user_id=13,
                    role="patient",
                    full_name="Demo Patient",
                )

            response = client.get("/admin/components")

        self.assertEqual(response.status_code, 302)


if __name__ == "__main__":
    unittest.main()
