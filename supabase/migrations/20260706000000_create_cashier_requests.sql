-- Create 'cashier_requests' table to track manual payment requests
CREATE TABLE IF NOT EXISTS cashier_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    table_id UUID NOT NULL REFERENCES tables(id) ON DELETE CASCADE,
    amount NUMERIC NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Trigger for 'cashier_requests' updated_at
CREATE TRIGGER update_cashier_requests_updated_at
    BEFORE UPDATE ON cashier_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE cashier_requests ENABLE ROW LEVEL SECURITY;

-- Allow public read access to cashier_requests
CREATE POLICY "Allow public read access to cashier_requests" 
    ON cashier_requests FOR SELECT 
    USING (true);

-- Allow public to insert cashier requests (from checkout button)
CREATE POLICY "Allow public to insert cashier_requests" 
    ON cashier_requests FOR INSERT 
    WITH CHECK (true);

-- Allow authenticated staff / service role to manage (update status)
CREATE POLICY "Allow authenticated staff to manage cashier_requests" 
    ON cashier_requests FOR ALL 
    TO authenticated 
    USING (true) 
    WITH CHECK (true);
