-- Create 'kitchen_staff' table
CREATE TABLE IF NOT EXISTS kitchen_staff (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    is_online BOOLEAN NOT NULL DEFAULT false,
    culinary_tags TEXT[] NOT NULL DEFAULT '{}',
    current_queue_weight INTEGER NOT NULL DEFAULT 0 CHECK (current_queue_weight >= 0),
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Trigger for 'kitchen_staff' updated_at
CREATE TRIGGER update_kitchen_staff_updated_at
    BEFORE UPDATE ON kitchen_staff
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Create 'cooking_batches' table
CREATE TABLE IF NOT EXISTS cooking_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id TEXT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    total_quantity INTEGER NOT NULL DEFAULT 1 CHECK (total_quantity > 0),
    chef_id UUID REFERENCES kitchen_staff(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'cooking', 'ready')),
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Trigger for 'cooking_batches' updated_at
CREATE TRIGGER update_cooking_batches_updated_at
    BEFORE UPDATE ON cooking_batches
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Alter 'cart_items' table to link ordered items to a batch
ALTER TABLE cart_items 
    ADD COLUMN IF NOT EXISTS batch_id UUID REFERENCES cooking_batches(id) ON DELETE SET NULL;

-- Enable Row Level Security (RLS)
ALTER TABLE kitchen_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE cooking_batches ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------
-- RLS Policies for 'kitchen_staff'
-- ----------------------------------------------------------

CREATE POLICY "Allow public read access to kitchen staff" 
    ON kitchen_staff FOR SELECT 
    USING (true);

CREATE POLICY "Allow authenticated staff to manage kitchen staff" 
    ON kitchen_staff FOR ALL 
    TO authenticated 
    USING (true) 
    WITH CHECK (true);

-- ----------------------------------------------------------
-- RLS Policies for 'cooking_batches'
-- ----------------------------------------------------------

CREATE POLICY "Allow public read access to cooking batches" 
    ON cooking_batches FOR SELECT 
    USING (true);

CREATE POLICY "Allow authenticated staff to manage cooking batches" 
    ON cooking_batches FOR ALL 
    TO authenticated 
    USING (true) 
    WITH CHECK (true);
