-- Add rating and reviews_count columns to 'menu_items'
ALTER TABLE menu_items 
    ADD COLUMN IF NOT EXISTS rating NUMERIC(2,1) DEFAULT 4.5 CHECK (rating >= 1.0 AND rating <= 5.0),
    ADD COLUMN IF NOT EXISTS reviews_count INTEGER DEFAULT 120 CHECK (reviews_count >= 0);

-- Update seed menu items with realistic ratings and review counts
UPDATE menu_items SET rating = 4.7, reviews_count = 339 WHERE id = 'm1'; -- Truffle Butter Burger / Wagyu Beef Ribeye
UPDATE menu_items SET rating = 4.8, reviews_count = 220 WHERE id = 'm2'; -- Lobster Fettuccine / Spicy Rigatoni
UPDATE menu_items SET rating = 4.6, reviews_count = 180 WHERE id = 's2'; -- Tuna Tartare Tacos / Salmon Avocado Tartare
UPDATE menu_items SET rating = 4.5, reviews_count = 95 WHERE id = 'b1';  -- Hibiscus Ginger / Rosemary Paloma
UPDATE menu_items SET rating = 4.7, reviews_count = 130 WHERE id = 'b2'; -- Smoked Rose / Cold Brew Espresso
UPDATE menu_items SET rating = 4.8, reviews_count = 190 WHERE id = 'd1'; -- Matcha Lava Cake / Warm Lava Cake
