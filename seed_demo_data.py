"""Seed synthetic HMS training data into an explicitly enabled test database."""

import os
from datetime import date, datetime, time, timedelta
from decimal import Decimal

import psycopg2
from dotenv import load_dotenv
from psycopg2.extras import execute_values
from werkzeug.security import generate_password_hash

load_dotenv()

DEMO_PASSWORD = "demo123"
DEMO_DATA_CONFIRMATION = "seed-local-test-database"
DEMO_BRANCH_CODE = "HMS-DEMO"

DEMO_USERS = (
    ("demo_admin", "Demo Administrator", "admin"),
    ("demo_doctor", "Dr. Ahmed Raza", "doctor"),
    ("demo_receptionist", "Fatima Noor", "receptionist"),
    ("demo_pharmacist", "Usman Qureshi", "pharmacist"),
    ("demo_labtech", "Sana Iqbal", "labtech"),
)

DEPARTMENTS = (
    "Demo Cardiology",
    "Demo General Medicine",
    "Demo Pediatrics",
    "Demo Orthopedics",
    "Demo Dermatology",
    "Demo Neurology",
    "Demo Gynecology",
    "Demo ENT",
    "Demo Radiology",
    "Demo Emergency",
)

DOCTORS = (
    ("Ahmed", "Raza", "Cardiology", 0),
    ("Ayesha", "Khan", "General Medicine", 1),
    ("Bilal", "Hussain", "Pediatrics", 2),
    ("Hira", "Shah", "Orthopedics", 3),
    ("Hamza", "Malik", "Dermatology", 4),
    ("Sana", "Iqbal", "Neurology", 5),
    ("Usman", "Qureshi", "Gynecology", 6),
    ("Mariam", "Ali", "ENT", 7),
    ("Farhan", "Ahmed", "Radiology", 8),
    ("Zoya", "Siddiqui", "Emergency Medicine", 9),
    ("Omar", "Farooq", "Cardiology", 0),
    ("Nida", "Sheikh", "General Medicine", 1),
    ("Rehan", "Abbasi", "Pediatrics", 2),
    ("Mehwish", "Tariq", "Orthopedics", 3),
    ("Danish", "Raza", "Emergency Medicine", 9),
)

PATIENT_FIRST_NAMES = (
    "Ayesha", "Muhammad", "Fatima", "Ahmed", "Zainab",
    "Ali", "Hira", "Hassan", "Mariam", "Usman",
    "Sana", "Bilal", "Iqra", "Omar", "Noor",
    "Hamza", "Amna", "Farhan", "Laiba", "Rehan",
)

PATIENT_LAST_NAMES = (
    "Khan", "Raza", "Malik", "Hussain", "Shah",
    "Ahmed", "Qureshi", "Siddiqui", "Ali", "Sheikh",
    "Abbasi", "Farooq", "Tariq", "Iqbal", "Mirza",
)

MEDICINES = (
    ("Demo Paracetamol 500 mg", "HMS Demo Pharma", Decimal("12.50")),
    ("Demo Ibuprofen 200 mg", "HMS Demo Pharma", Decimal("18.00")),
    ("Demo Amoxicillin 500 mg", "HMS Demo Pharma", Decimal("35.00")),
    ("Demo Cetirizine 10 mg", "HMS Demo Pharma", Decimal("9.00")),
    ("Demo Omeprazole 20 mg", "HMS Demo Pharma", Decimal("22.00")),
    ("Demo Metformin 500 mg", "HMS Demo Pharma", Decimal("15.00")),
    ("Demo Amlodipine 5 mg", "HMS Demo Pharma", Decimal("14.00")),
    ("Demo Atorvastatin 10 mg", "HMS Demo Pharma", Decimal("28.00")),
    ("Demo Azithromycin 250 mg", "HMS Demo Pharma", Decimal("42.00")),
    ("Demo Salbutamol inhaler", "HMS Demo Pharma", Decimal("180.00")),
    ("Demo Oral rehydration salts", "HMS Demo Pharma", Decimal("25.00")),
    ("Demo Vitamin D3 1000 IU", "HMS Demo Pharma", Decimal("20.00")),
    ("Demo Calcium 500 mg", "HMS Demo Pharma", Decimal("17.00")),
    ("Demo Ferrous sulfate 200 mg", "HMS Demo Pharma", Decimal("11.00")),
    ("Demo Diclofenac gel", "HMS Demo Pharma", Decimal("95.00")),
    ("Demo Folic acid 5 mg", "HMS Demo Pharma", Decimal("8.00")),
    ("Demo Losartan 50 mg", "HMS Demo Pharma", Decimal("24.00")),
    ("Demo Pantoprazole 40 mg", "HMS Demo Pharma", Decimal("30.00")),
    ("Demo Cough syrup", "HMS Demo Pharma", Decimal("75.00")),
    ("Demo Antiseptic solution", "HMS Demo Pharma", Decimal("65.00")),
)

APPOINTMENT_STATUSES = ("Completed", "Scheduled", "Cancelled", "No-show")
LAB_TEST_NAMES = (
    "CBC",
    "Blood glucose",
    "Lipid profile",
    "Urinalysis",
    "Thyroid panel",
)


def validate_seed_environment(environment):
    if environment.get("VERCEL"):
        raise ValueError("Demo data seeding is disabled on Vercel.")

    deployment = next(
        (
            environment.get(name, "").strip().lower()
            for name in ("HMS_ENV", "APP_ENV", "FLASK_ENV")
            if environment.get(name, "").strip()
        ),
        "",
    )
    if deployment == "production":
        raise ValueError("Demo data seeding is disabled in production.")

    if environment.get("HMS_ALLOW_DEMO_DATA", "").strip().lower() != "true":
        raise ValueError("Set HMS_ALLOW_DEMO_DATA=true to enable demo data seeding.")

    if environment.get("HMS_DEMO_DATA_CONFIRM") != DEMO_DATA_CONFIRMATION:
        raise ValueError(
            "Set HMS_DEMO_DATA_CONFIRM=seed-local-test-database to confirm the target."
        )


def build_demo_dataset(today=None):
    today = today or date.today()

    patients = []
    for index in range(50):
        age = 18 + (index * 7) % 63
        patients.append(
            {
                "first_name": PATIENT_FIRST_NAMES[index % len(PATIENT_FIRST_NAMES)],
                "last_name": PATIENT_LAST_NAMES[(index * 7) % len(PATIENT_LAST_NAMES)],
                "dob": today - timedelta(days=age * 365 + (index % 12) * 30),
                "gender": "Female" if index % 2 == 0 else "Male",
                "phone": f"+92-300-000-{index + 1:04d}",
                "email": f"patient{index + 1:03d}@demo.invalid",
                "address": f"Demo address {index + 1}, Lahore, Pakistan",
                "blood_group": ("A+", "B+", "O+", "AB+", "A-", "O-")[index % 6],
                "registration_date": today - timedelta(days=(index * 17) % 365),
            }
        )

    appointments = []
    for index in range(100):
        appointment_day = today + timedelta(days=(index % 181) - 90)
        appointments.append(
            {
                "patient_index": index % len(patients),
                "doctor_index": index % len(DOCTORS),
                "appointment_date": datetime.combine(
                    appointment_day,
                    time(hour=8 + index % 9, minute=30 * (index % 2)),
                ),
                "status": APPOINTMENT_STATUSES[index % len(APPOINTMENT_STATUSES)],
                "reason": "Demo follow-up appointment for training only",
            }
        )

    medical_records = []
    for index in range(30):
        medical_records.append(
            {
                "patient_index": (index * 3) % len(patients),
                "doctor_index": (index * 7) % len(DOCTORS),
                "diagnosis": f"Demo record {index + 1} - training only",
                "prescription": "Synthetic training data; not for patient care.",
                "visit_date": today - timedelta(days=(index * 11) % 180),
            }
        )

    prescriptions = [
        {
            "record_index": index % len(medical_records),
            "medicine_index": index % len(MEDICINES),
            "dosage": ("Demo regimen A", "Demo regimen B", "Training only")[index % 3],
            "quantity": 10 + (index % 21),
            "status": "Dispensed" if index % 3 == 0 else "Pending",
        }
        for index in range(40)
    ]

    lab_tests = [
        {
            "patient_index": (index * 3) % len(patients),
            "doctor_index": (index * 2) % len(DOCTORS),
            "test_name": LAB_TEST_NAMES[index % len(LAB_TEST_NAMES)],
            "result": (
                "Synthetic training result - not for clinical use"
                if index % 3
                else None
            ),
            "status": "Completed" if index % 3 else "Pending",
            "test_date": datetime.combine(
                today - timedelta(days=(index * 9) % 180),
                time(hour=9 + index % 8),
            ),
        }
        for index in range(15)
    ]

    rooms = [
        {
            "room_number": f"D-{index + 1:03d}",
            "room_type": ("General", "Private", "Observation")[index % 3],
            "charges_per_day": Decimal(2500 + index * 500),
            "status": "Occupied" if index < 6 else "Available",
            "patient_index": index if index < 6 else None,
        }
        for index in range(10)
    ]

    bills = []
    for index in range(60):
        subtotal = Decimal(1200 + index * 175)
        tax = (subtotal * Decimal("0.15")).quantize(Decimal("0.01"))
        bills.append(
            {
                "patient_index": (index * 7) % len(patients),
                "subtotal_amount": subtotal,
                "tax_amount": tax,
                "total_amount": subtotal + tax,
                "payment_status": ("Paid", "Paid", "Pending", "Partially Paid", "Cancelled")[
                    index % 5
                ],
                "bill_date": today - timedelta(days=(index * 3) % 180),
                "invoice_number": f"DEMO-INV-{index + 1:04d}",
            }
        )

    return {
        "users": DEMO_USERS,
        "departments": DEPARTMENTS,
        "doctors": DOCTORS,
        "patients": patients,
        "appointments": appointments,
        "medical_records": medical_records,
        "prescriptions": prescriptions,
        "medicines": MEDICINES,
        "inventory": [
            {"quantity": 5 + (index * 7) % 80, "reorder_level": 15 + index % 10}
            for index in range(len(MEDICINES))
        ],
        "lab_tests": lab_tests,
        "rooms": rooms,
        "bills": bills,
    }


def _insert_returning_ids(cursor, statement, rows):
    return [
        result[0]
        for result in execute_values(cursor, statement, rows, fetch=True)
    ]


def seed_demo_database(connection, dataset=None):
    dataset = dataset or build_demo_dataset()
    with connection:
        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT branch_id FROM branches WHERE branch_code = %s",
                (DEMO_BRANCH_CODE,),
            )
            if cursor.fetchone():
                raise ValueError(
                    "The HMS demo branch already exists; refusing to duplicate seed data."
                )

            usernames = [user[0] for user in dataset["users"]]
            cursor.execute(
                "SELECT username FROM users WHERE username = ANY(%s)",
                (usernames,),
            )
            existing_usernames = [row[0] for row in cursor.fetchall()]
            if existing_usernames:
                raise ValueError(
                    "Demo usernames already exist; refusing to alter existing accounts."
                )

            cursor.execute(
                """INSERT INTO branches
                       (branch_code, branch_name, address, phone, email)
                   VALUES (%s, %s, %s, %s, %s)
                   RETURNING branch_id""",
                (
                    DEMO_BRANCH_CODE,
                    "HMS Demo Hospital",
                    "Training campus, Lahore, Pakistan",
                    "+92-21-555-0100",
                    "hms-demo@example.invalid",
                ),
            )
            branch_id = cursor.fetchone()[0]

            execute_values(
                cursor,
                """INSERT INTO users
                       (username, password_hash, full_name, role, branch_id)
                   VALUES %s""",
                [
                    (
                        username,
                        generate_password_hash(DEMO_PASSWORD),
                        full_name,
                        role,
                        branch_id,
                    )
                    for username, full_name, role in dataset["users"]
                ],
            )

            department_ids = _insert_returning_ids(
                cursor,
                """INSERT INTO departments
                       (dept_name, location, phone, branch_id)
                   VALUES %s
                   RETURNING dept_id""",
                [
                    (name, "Demo wing", "+92-21-555-0101", branch_id)
                    for name in dataset["departments"]
                ],
            )

            doctor_ids = _insert_returning_ids(
                cursor,
                """INSERT INTO doctors
                       (first_name, last_name, specialization, email, phone,
                        dept_id, hire_date, salary, branch_id)
                   VALUES %s
                   RETURNING doctor_id""",
                [
                    (
                        first_name,
                        last_name,
                        specialization,
                        f"doctor{index + 1:02d}@demo.invalid",
                        f"+92-301-000-{index + 1:04d}",
                        department_ids[department_index],
                        date.today() - timedelta(days=365 * (index + 1)),
                        Decimal(180000 + index * 5000),
                        branch_id,
                    )
                    for index, (first_name, last_name, specialization, department_index)
                    in enumerate(dataset["doctors"])
                ],
            )

            patient_ids = _insert_returning_ids(
                cursor,
                """INSERT INTO patients
                       (first_name, last_name, dob, gender, phone, email, address,
                        blood_group, registration_date, branch_id)
                   VALUES %s
                   RETURNING patient_id""",
                [
                    (
                        patient["first_name"],
                        patient["last_name"],
                        patient["dob"],
                        patient["gender"],
                        patient["phone"],
                        patient["email"],
                        patient["address"],
                        patient["blood_group"],
                        patient["registration_date"],
                        branch_id,
                    )
                    for patient in dataset["patients"]
                ],
            )

            execute_values(
                cursor,
                """INSERT INTO rooms
                       (room_number, room_type, charges_per_day, status,
                        current_patient_id, branch_id)
                   VALUES %s""",
                [
                    (
                        room["room_number"],
                        room["room_type"],
                        room["charges_per_day"],
                        room["status"],
                        patient_ids[room["patient_index"]]
                        if room["patient_index"] is not None
                        else None,
                        branch_id,
                    )
                    for room in dataset["rooms"]
                ],
            )

            execute_values(
                cursor,
                """INSERT INTO appointments
                       (patient_id, doctor_id, appointment_date, status, reason,
                        booked_by, branch_id)
                   VALUES %s""",
                [
                    (
                        patient_ids[appointment["patient_index"]],
                        doctor_ids[appointment["doctor_index"]],
                        appointment["appointment_date"],
                        appointment["status"],
                        appointment["reason"],
                        "Staff",
                        branch_id,
                    )
                    for appointment in dataset["appointments"]
                ],
            )

            record_ids = _insert_returning_ids(
                cursor,
                """INSERT INTO medical_records
                       (patient_id, doctor_id, diagnosis, prescription, visit_date,
                        branch_id)
                   VALUES %s
                   RETURNING record_id""",
                [
                    (
                        patient_ids[record["patient_index"]],
                        doctor_ids[record["doctor_index"]],
                        record["diagnosis"],
                        record["prescription"],
                        record["visit_date"],
                        branch_id,
                    )
                    for record in dataset["medical_records"]
                ],
            )

            medicine_ids = _insert_returning_ids(
                cursor,
                """INSERT INTO medicines
                       (medicine_name, manufacturer, price, expiry_date)
                   VALUES %s
                   RETURNING medicine_id""",
                [
                    (
                        name,
                        manufacturer,
                        price,
                        date.today() + timedelta(days=730 + index * 30),
                    )
                    for index, (name, manufacturer, price)
                    in enumerate(dataset["medicines"])
                ],
            )

            execute_values(
                cursor,
                """INSERT INTO inventory
                       (medicine_id, quantity, reorder_level, branch_id)
                   VALUES %s""",
                [
                    (
                        medicine_ids[index],
                        item["quantity"],
                        item["reorder_level"],
                        branch_id,
                    )
                    for index, item in enumerate(dataset["inventory"])
                ],
            )

            execute_values(
                cursor,
                """INSERT INTO prescriptions
                       (record_id, medicine_id, dosage, quantity, status, branch_id)
                   VALUES %s""",
                [
                    (
                        record_ids[prescription["record_index"]],
                        medicine_ids[prescription["medicine_index"]],
                        prescription["dosage"],
                        prescription["quantity"],
                        prescription["status"],
                        branch_id,
                    )
                    for prescription in dataset["prescriptions"]
                ],
            )

            execute_values(
                cursor,
                """INSERT INTO lab_tests
                       (patient_id, doctor_id, test_name, result, status, test_date,
                        branch_id)
                   VALUES %s""",
                [
                    (
                        patient_ids[test["patient_index"]],
                        doctor_ids[test["doctor_index"]],
                        test["test_name"],
                        test["result"],
                        test["status"],
                        test["test_date"],
                        branch_id,
                    )
                    for test in dataset["lab_tests"]
                ],
            )

            execute_values(
                cursor,
                """INSERT INTO billing
                       (patient_id, total_amount, payment_status, bill_date,
                        branch_id, subtotal_amount, tax_amount, invoice_number)
                   VALUES %s""",
                [
                    (
                        patient_ids[bill["patient_index"]],
                        bill["total_amount"],
                        bill["payment_status"],
                        bill["bill_date"],
                        branch_id,
                        bill["subtotal_amount"],
                        bill["tax_amount"],
                        bill["invoice_number"],
                    )
                    for bill in dataset["bills"]
                ],
            )

    return {
        name: len(dataset[name])
        for name in (
            "users",
            "departments",
            "doctors",
            "patients",
            "appointments",
            "medical_records",
            "prescriptions",
            "medicines",
            "lab_tests",
            "rooms",
            "bills",
        )
    }


def main():
    validate_seed_environment(os.environ)
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        raise ValueError("DATABASE_URL must be configured before seeding demo data.")

    connection = psycopg2.connect(database_url)
    try:
        counts = seed_demo_database(connection)
    finally:
        connection.close()

    print("Synthetic HMS training data seeded successfully.")
    print("⚠️ SECURITY: All demo users share the weak password demo123.")
    print("Use only in an isolated local/test database; never use these accounts in production.")
    print("Demo usernames: " + ", ".join(user[0] for user in DEMO_USERS))
    print("Counts: " + ", ".join(f"{name}={count}" for name, count in counts.items()))


if __name__ == "__main__":
    main()
