-- Drop the old constraint restricting status to 'pending', 'cooking', 'ready'
ALTER TABLE cooking_batches DROP CONSTRAINT IF EXISTS cooking_batches_status_check;

-- Add updated constraint including 'delivered'
ALTER TABLE cooking_batches ADD CONSTRAINT cooking_batches_status_check CHECK (status IN ('pending', 'cooking', 'ready', 'delivered'));
