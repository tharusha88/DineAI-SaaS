-- Add tip_amount and waiter_id columns to payments table
ALTER TABLE payments ADD COLUMN IF NOT EXISTS tip_amount NUMERIC NOT NULL DEFAULT 0.0;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS waiter_id UUID;

-- Add tip_amount column to waiter_earnings table if it is missing
ALTER TABLE waiter_earnings ADD COLUMN IF NOT EXISTS tip_amount NUMERIC NOT NULL DEFAULT 0.0;
