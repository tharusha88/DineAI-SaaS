-- Create waiters table
CREATE TABLE IF NOT EXISTS waiters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL DEFAULT 'waiter',
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE waiters ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Allow public read access to waiters" 
    ON waiters FOR SELECT 
    USING (true);

CREATE POLICY "Allow public insert access to waiters" 
    ON waiters FOR INSERT 
    WITH CHECK (true);

CREATE POLICY "Allow public update access to waiters" 
    ON waiters FOR UPDATE 
    USING (true)
    WITH CHECK (true);
