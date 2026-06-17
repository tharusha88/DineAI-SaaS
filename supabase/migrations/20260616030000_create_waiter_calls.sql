-- Table to log real-time waiter assistance calls
CREATE TABLE IF NOT EXISTS waiter_calls (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    table_number TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved')),
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE waiter_calls ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Allow public insert access to waiter_calls" ON waiter_calls FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read access to waiter_calls" ON waiter_calls FOR SELECT USING (true);
CREATE POLICY "Allow public update access to waiter_calls" ON waiter_calls FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete access to waiter_calls" ON waiter_calls FOR DELETE USING (true);
