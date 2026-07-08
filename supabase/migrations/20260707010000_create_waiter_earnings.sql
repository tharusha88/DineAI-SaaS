-- Create waiter_earnings table
CREATE TABLE IF NOT EXISTS waiter_earnings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    waiter_id UUID NOT NULL,
    table_number TEXT NOT NULL,
    bill_total NUMERIC NOT NULL,
    tip_amount NUMERIC NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE waiter_earnings ENABLE ROW LEVEL SECURITY;

-- Allow public read/write access for checkout flow integration
CREATE POLICY "Allow public select access to waiter earnings" ON waiter_earnings FOR SELECT USING (true);
CREATE POLICY "Allow public insert access to waiter earnings" ON waiter_earnings FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access to waiter earnings" ON waiter_earnings FOR UPDATE USING (true) WITH CHECK (true);
