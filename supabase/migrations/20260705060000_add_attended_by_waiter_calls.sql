-- Drop the old status check constraint
ALTER TABLE waiter_calls DROP CONSTRAINT IF EXISTS waiter_calls_status_check;

-- Add updated check constraint to allow 'attended' status
ALTER TABLE waiter_calls ADD CONSTRAINT waiter_calls_status_check CHECK (status IN ('pending', 'resolved', 'attended'));

-- Add attended_by column linking to the waiter's account
ALTER TABLE waiter_calls ADD COLUMN IF NOT EXISTS attended_by UUID REFERENCES auth.users(id) ON DELETE SET NULL;
