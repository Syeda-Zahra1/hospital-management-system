import unittest
from unittest.mock import patch

import app as hms_app


class DashboardStatsCacheTests(unittest.TestCase):
    def setUp(self):
        hms_app.cache.clear()

    def tearDown(self):
        hms_app.cache.clear()

    def test_dashboard_uses_a_60_second_cache_for_stats_only(self):
        stats = {
            "appointments": {"current_count": 4, "previous_count": 2},
            "patients": {"current_count": 3, "previous_count": 1},
            "lab_tests": {"current_count": 5, "previous_count": 5},
            "revenue": {"current_total": 1200.0, "previous_total": 900.0},
            "visit_data": [{"month": "Jun 2026", "visit_count": 2}],
            "room_data": {"occupied": 4, "available": 6, "other": 0},
            "activity_data": [],
            "low_stock_data": [],
        }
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

            with patch.object(
                hms_app,
                "_query_admin_dashboard_stats",
                return_value=stats,
            ) as query_stats:
                first_response = client.get("/admin/dashboard")
                second_response = client.get("/admin/dashboard")

        self.assertEqual(first_response.status_code, 200)
        self.assertIn(b"Appointments this month", first_response.data)
        self.assertEqual(second_response.status_code, 200)
        query_stats.assert_called_once_with()
        self.assertEqual(hms_app.app.config["CACHE_DEFAULT_TIMEOUT"], 60)
        self.assertEqual(hms_app.app.config["CACHE_TYPE"], "SimpleCache")


if __name__ == "__main__":
    unittest.main()
