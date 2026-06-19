-- Update RLS policies on 'menu_items' to allow public (anonymous) management during development
DROP POLICY IF EXISTS "Allow authenticated staff to manage menu items" ON menu_items;

CREATE POLICY "Allow public manage menu items" 
    ON menu_items FOR ALL 
    USING (true) 
    WITH CHECK (true);
