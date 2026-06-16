-- Create 'payments' table to track transaction records for tables
CREATE TABLE IF NOT EXISTS payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    guest_id UUID REFERENCES guests(id) ON DELETE SET NULL,
    amount NUMERIC NOT NULL,
    payment_method TEXT NOT NULL DEFAULT 'payhere',
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

-- Allow public read access to payments
CREATE POLICY "Allow public read access to payments" 
    ON payments FOR SELECT 
    USING (true);

-- Allow authenticated staff / service role to manage payments
CREATE POLICY "Allow authenticated staff to manage payments" 
    ON payments FOR ALL 
    TO authenticated 
    USING (true) 
    WITH CHECK (true);
