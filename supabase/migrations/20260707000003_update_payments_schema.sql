-- Add transaction_id, status columns to payments table if they don't exist
ALTER TABLE payments ADD COLUMN IF NOT EXISTS transaction_id TEXT;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'completed';

-- Allow service role to insert payments (webhook)
CREATE POLICY IF NOT EXISTS "Allow service role full access to payments"
  ON payments FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
