-- Alter kitchen_staff to support email and role for staff onboarding
ALTER TABLE kitchen_staff 
    ADD COLUMN IF NOT EXISTS email TEXT,
    ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'waiter';
