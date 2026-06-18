-- Create 'menu_item_reviews' table
CREATE TABLE IF NOT EXISTS menu_item_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id TEXT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    guest_id UUID REFERENCES guests(id) ON DELETE SET NULL,
    reviewer_name TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE menu_item_reviews ENABLE ROW LEVEL SECURITY;

-- Allow public read access to menu item reviews (everyone can see reviews)
CREATE POLICY "Allow public read access to menu item reviews"
    ON menu_item_reviews FOR SELECT
    USING (true);

-- Allow authenticated staff / service_role to manage menu item reviews
CREATE POLICY "Allow authenticated staff to manage menu item reviews"
    ON menu_item_reviews FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Trigger to dynamically update menu_items' rating and reviews_count when reviews change
CREATE OR REPLACE FUNCTION update_menu_item_rating_stats()
RETURNS TRIGGER AS $$
DECLARE
    avg_rating NUMERIC(2,1);
    total_reviews INT;
    target_item_id TEXT;
BEGIN
    target_item_id := COALESCE(NEW.item_id, OLD.item_id);

    -- Calculate average rating and total review count for the item
    SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 4.5), COUNT(*)
    INTO avg_rating, total_reviews
    FROM menu_item_reviews
    WHERE item_id = target_item_id;

    -- Update the menu_items table
    IF total_reviews = 0 THEN
        UPDATE menu_items
        SET rating = 4.5,
            reviews_count = 0
        WHERE id = target_item_id;
    ELSE
        UPDATE menu_items
        SET rating = avg_rating,
            reviews_count = total_reviews
        WHERE id = target_item_id;
    END IF;

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_menu_item_rating_stats
AFTER INSERT OR UPDATE OR DELETE ON menu_item_reviews
FOR EACH ROW
EXECUTE FUNCTION update_menu_item_rating_stats();

-- Seed initial reviews for some popular items to populate the UI realistically
-- Wagyu Beef Ribeye ('m1')
INSERT INTO menu_item_reviews (item_id, reviewer_name, rating, comment, created_at)
VALUES 
    ('m1', 'Sandun', 5, 'Best Wagyu Ribeye I''ve ever had! Melt-in-your-mouth texture, cooked to absolute perfection.', now() - interval '2 days'),
    ('m1', 'Nilanka', 4, 'Amazing flavor, but a bit too rich for me. The presentation was top tier though!', now() - interval '5 days'),
    ('m1', 'Kasun', 5, 'The red wine reduction is a masterpiece. Highly recommended!', now() - interval '8 days')
ON CONFLICT DO NOTHING;

-- Lobster Fettuccine ('m2')
INSERT INTO menu_item_reviews (item_id, reviewer_name, rating, comment, created_at)
VALUES 
    ('m2', 'Dilini', 5, 'Generous portion of lobster, the pasta was perfectly al dente. Will order again!', now() - interval '1 day'),
    ('m2', 'Amara', 4, 'Very delicious and fresh, but the butter sauce was slightly heavy.', now() - interval '4 days')
ON CONFLICT DO NOTHING;

-- Matcha Lava Cake ('d1')
INSERT INTO menu_item_reviews (item_id, reviewer_name, rating, comment, created_at)
VALUES 
    ('d1', 'Ruwan', 5, 'The combination of warm matcha and black sesame gelato is heavenly!', now() - interval '3 hours'),
    ('d1', 'Priya', 5, 'Absolute highlight of the dinner. The molten center was perfect.', now() - interval '12 hours')
ON CONFLICT DO NOTHING;
