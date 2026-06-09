-- 1. Create helper function for automatically updating the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 2. Create 'tables' table (Physical restaurant tables)
CREATE TABLE IF NOT EXISTS tables (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_number TEXT NOT NULL UNIQUE,
    qr_code_url TEXT,
    status TEXT NOT NULL DEFAULT 'vacant' CHECK (status IN ('vacant', 'occupied', 'cleaning', 'maintenance')),
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Trigger for 'tables' updated_at
CREATE TRIGGER update_tables_updated_at
    BEFORE UPDATE ON tables
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 3. Create 'sessions' table (Dining sessions for tables)
CREATE TABLE IF NOT EXISTS sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_id UUID NOT NULL REFERENCES tables(id) ON DELETE CASCADE,
    start_time TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    end_time TIMESTAMPTZ,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'cancelled')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Partial index: Ensure only one active session per table at a time
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_session_per_table 
    ON sessions (table_id) 
    WHERE (is_active = true);

-- Trigger for 'sessions' updated_at
CREATE TRIGGER update_sessions_updated_at
    BEFORE UPDATE ON sessions
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 4. Create 'guests' table (Anonymous users participating in a session)
CREATE TABLE IF NOT EXISTS guests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    guest_token TEXT NOT NULL,
    nickname TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT unique_session_guest_token UNIQUE (session_id, guest_token)
);

-- 5. Create 'cart_items' table (Items added by guests)
CREATE TABLE IF NOT EXISTS cart_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    guest_id UUID NOT NULL REFERENCES guests(id) ON DELETE CASCADE,
    item_id TEXT NOT NULL, -- Reference to menu items
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    status TEXT NOT NULL DEFAULT 'added' CHECK (status IN ('added', 'ordered', 'served', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Trigger for 'cart_items' updated_at
CREATE TRIGGER update_cart_items_updated_at
    BEFORE UPDATE ON cart_items
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();


-- ==========================================================
-- ROW LEVEL SECURITY (RLS) CONFIGURATION
-- ==========================================================

-- Enable RLS on all tables
ALTER TABLE tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------
-- RLS Policies for 'tables'
-- ----------------------------------------------------------

-- Allow public read access to tables
CREATE POLICY "Allow public read access to tables" 
    ON tables FOR SELECT 
    USING (true);

-- Restrict write access to authenticated users (restaurant staff/admin) or service_role
CREATE POLICY "Allow authenticated staff to manage tables" 
    ON tables FOR ALL 
    TO authenticated 
    USING (true) 
    WITH CHECK (true);

-- ----------------------------------------------------------
-- RLS Policies for 'sessions'
-- ----------------------------------------------------------

-- Allow public read access to sessions (so client WebSockets can read data in real-time)
CREATE POLICY "Allow public read access to sessions" 
    ON sessions FOR SELECT 
    USING (true);

-- Restrict INSERT, UPDATE, and DELETE strictly to authenticated users (service_role bypasses RLS)
CREATE POLICY "Allow authenticated staff to manage sessions" 
    ON sessions FOR INSERT UPDATE DELETE
    TO authenticated 
    USING (true)
    WITH CHECK (true);

-- ----------------------------------------------------------
-- RLS Policies for 'guests'
-- ----------------------------------------------------------

-- Allow public read access to guests (so client WebSockets can read data in real-time)
CREATE POLICY "Allow public read access to guests" 
    ON guests FOR SELECT 
    USING (true);

-- Restrict INSERT, UPDATE, and DELETE strictly to authenticated users (service_role bypasses RLS)
CREATE POLICY "Allow authenticated staff to manage guests" 
    ON guests FOR INSERT UPDATE DELETE
    TO authenticated 
    USING (true)
    WITH CHECK (true);

-- ----------------------------------------------------------
-- RLS Policies for 'cart_items'
-- ----------------------------------------------------------

-- Allow public read access to cart_items (so client WebSockets can read data in real-time)
CREATE POLICY "Allow public read access to cart items" 
    ON cart_items FOR SELECT 
    USING (true);

-- Restrict INSERT, UPDATE, and DELETE strictly to authenticated users (service_role bypasses RLS)
CREATE POLICY "Allow authenticated staff to manage cart items" 
    ON cart_items FOR INSERT UPDATE DELETE
    TO authenticated 
    USING (true)
    WITH CHECK (true);
