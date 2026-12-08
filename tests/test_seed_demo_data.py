import unittest
from datetime import date

from seed_demo_data import (
    DEMO_DATA_CONFIRMATION,
    build_demo_dataset,
    validate_seed_environment,
)


class DemoDataSeedTests(unittest.TestCase):
    def test_dataset_has_requested_counts_and_valid_relationship_indexes(self):
        data = build_demo_dataset(date(2026, 6, 15))

        self.assertEqual(len(data["users"]), 5)
        self.assertEqual(len(data["departments"]), 10)
        self.assertEqual(len(data["doctors"]), 15)
        self.assertEqual(len(data["patients"]), 50)
        self.assertEqual(len(data["appointments"]), 100)
        self.assertEqual(len(data["medical_records"]), 30)
        self.assertEqual(len(data["prescriptions"]), 40)
        self.assertEqual(len(data["medicines"]), 20)
        self.assertEqual(len(data["inventory"]), 20)
        self.assertEqual(len(data["lab_tests"]), 15)
        self.assertEqual(len(data["rooms"]), 10)
        self.assertEqual(len(data["bills"]), 60)
        patient_names = {
            (patient["first_name"], patient["last_name"])
            for patient in data["patients"]
        }
        self.assertEqual(len(patient_names), 50)

        for _, _, _, department_index in data["doctors"]:
            self.assertIn(department_index, range(len(data["departments"])))
        for collection, parent_sizes in (
            ("appointments", {"patient_index": 50, "doctor_index": 15}),
            ("medical_records", {"patient_index": 50, "doctor_index": 15}),
            ("lab_tests", {"patient_index": 50, "doctor_index": 15}),
            ("prescriptions", {"record_index": 30, "medicine_index": 20}),
            ("rooms", {"patient_index": 50}),
            ("bills", {"patient_index": 50}),
        ):
            for record in data[collection]:
                for key, size in parent_sizes.items():
                    if record[key] is not None:
                        self.assertIn(record[key], range(size))

    def test_seed_requires_two_explicit_opt_ins(self):
        with self.assertRaisesRegex(ValueError, "HMS_ALLOW_DEMO_DATA"):
            validate_seed_environment({})

        with self.assertRaisesRegex(ValueError, "HMS_DEMO_DATA_CONFIRM"):
            validate_seed_environment({"HMS_ALLOW_DEMO_DATA": "true"})

        validate_seed_environment(
            {
                "HMS_ALLOW_DEMO_DATA": "true",
                "HMS_DEMO_DATA_CONFIRM": DEMO_DATA_CONFIRMATION,
            }
        )

    def test_seed_is_blocked_on_vercel_and_in_production(self):
        enabled_environment = {
            "HMS_ALLOW_DEMO_DATA": "true",
            "HMS_DEMO_DATA_CONFIRM": DEMO_DATA_CONFIRMATION,
        }
        with self.assertRaisesRegex(ValueError, "Vercel"):
            validate_seed_environment({**enabled_environment, "VERCEL": "1"})

        with self.assertRaisesRegex(ValueError, "production"):
            validate_seed_environment({**enabled_environment, "HMS_ENV": "production"})


if __name__ == "__main__":
    unittest.main()
