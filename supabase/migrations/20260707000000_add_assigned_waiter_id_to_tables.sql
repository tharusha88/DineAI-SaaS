-- Add assigned_waiter_id column to tables table linking to the logged-in waiter's account
ALTER TABLE tables ADD COLUMN IF NOT EXISTS assigned_waiter_id UUID;
