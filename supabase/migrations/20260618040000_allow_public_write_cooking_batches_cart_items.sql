-- Update RLS policies to allow public (anonymous) management during development
DROP POLICY IF EXISTS "Allow authenticated staff to manage cooking batches" ON cooking_batches;
CREATE POLICY "Allow public manage cooking batches" 
    ON cooking_batches FOR ALL 
    USING (true) 
    WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated staff to manage cart items" ON cart_items;
CREATE POLICY "Allow public manage cart items" 
    ON cart_items FOR ALL 
    USING (true) 
    WITH CHECK (true);
