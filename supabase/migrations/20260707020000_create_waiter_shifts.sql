-- Create waiter_shifts table
CREATE TABLE IF NOT EXISTS waiter_shifts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    waiter_id UUID NOT NULL,
    clock_in TEXT,
    clock_out TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE waiter_shifts ENABLE ROW LEVEL SECURITY;

-- Allow public read/write access for shift management integration
CREATE POLICY "Allow public select access to waiter shifts" ON waiter_shifts FOR SELECT USING (true);
CREATE POLICY "Allow public insert access to waiter shifts" ON waiter_shifts FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access to waiter shifts" ON waiter_shifts FOR UPDATE USING (true) WITH CHECK (true);
