-- Supplemental indexes for the admin dashboard queries.
-- Run after SCHEMA_HMS_ERP.sql and INDEX_HMS_ERP.sql.
BEGIN;

CREATE INDEX IF NOT EXISTS idx_dashboard_patients_registration_date
    ON patients (registration_date);

CREATE INDEX IF NOT EXISTS idx_dashboard_lab_tests_test_date
    ON lab_tests (test_date);

CREATE INDEX IF NOT EXISTS idx_dashboard_paid_bills_date
    ON billing (bill_date)
    INCLUDE (total_amount)
    WHERE payment_status = 'Paid';

CREATE INDEX IF NOT EXISTS idx_dashboard_audit_latest
    ON audit_logs ("timestamp" DESC NULLS LAST, log_id DESC);

CREATE INDEX IF NOT EXISTS idx_dashboard_inventory_low_stock
    ON inventory (quantity, medicine_id)
    INCLUDE (reorder_level)
    WHERE quantity < reorder_level;

COMMIT;
