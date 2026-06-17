-- Create 'menu_items' table
CREATE TABLE IF NOT EXISTS menu_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    price NUMERIC NOT NULL,
    category TEXT NOT NULL,
    description TEXT NOT NULL,
    image_url TEXT NOT NULL,
    popular BOOLEAN NOT NULL DEFAULT false,
    kcal TEXT NOT NULL DEFAULT '580 Kcal',
    time TEXT NOT NULL DEFAULT '25 min',
    location TEXT NOT NULL DEFAULT 'Kitchen',
    chef TEXT NOT NULL DEFAULT 'Taylor Lois',
    chef_email TEXT NOT NULL DEFAULT 'taylorlois@gmail.com',
    chef_avatar TEXT NOT NULL DEFAULT 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor',
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE menu_items ENABLE ROW LEVEL SECURITY;

-- Allow public read access (SELECT) for everyone
CREATE POLICY "Allow public read access to menu items" 
    ON menu_items FOR SELECT 
    USING (true);

-- Allow authenticated staff to manage menu items
CREATE POLICY "Allow authenticated staff to manage menu items" 
    ON menu_items FOR ALL 
    TO authenticated 
    USING (true) 
    WITH CHECK (true);

-- Insert Seed Data
INSERT INTO menu_items (id, name, price, category, description, image_url, popular, kcal, time, location, chef, chef_email, chef_avatar)
VALUES 
    ('s1', 'Truffle Mushroom Arancini', 14.00, 'Starters', 'Crispy risotto balls stuffed with wild mushrooms and truffle-infused mozzarella, served with garlic aioli.', 'https://images.unsplash.com/photo-1541532713592-79a0317b6b77?auto=format&fit=crop&w=600&q=80', true, '380 Kcal', '12 min', 'Appetizer Station', 'Taylor Lois', 'taylorlois@gmail.com', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor'),
    ('s2', 'Salmon Avocado Tartare', 18.00, 'Starters', 'Raw sashimi-grade Atlantic salmon, avocado, capers, citrus vinaigrette, served with crispy wonton chips.', 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80', false, '290 Kcal', '10 min', 'Cold Bar', 'Taylor Lois', 'taylorlois@gmail.com', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor'),
    ('m1', 'Wagyu Beef Ribeye', 65.00, 'Mains', 'Pan-seared A5 Wagyu ribeye steak with red wine reduction, roasted asparagus, and potato purée.', 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80', true, '850 Kcal', '25 min', 'Grill Station', 'Taylor Lois', 'taylorlois@gmail.com', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor'),
    ('m2', 'Lobster Fettuccine', 38.00, 'Mains', 'Fresh house-made fettuccine pasta with half lobster tail, cherry tomatoes, and rich butter sauce.', 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80', false, '680 Kcal', '18 min', 'Pasta Station', 'Taylor Lois', 'taylorlois@gmail.com', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor'),
    ('b1', 'Hibiscus Ginger Mocktail', 9.00, 'Beverages', 'Infused hibiscus flowers, fresh lime juice, organic ginger beer, and mint sprig.', 'https://images.unsplash.com/photo-1497534446932-c925b458314e?auto=format&fit=crop&w=600&q=80', false, '110 Kcal', '5 min', 'Cocktail Bar', 'Taylor Lois', 'taylorlois@gmail.com', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor'),
    ('b2', 'Smoked Rose Old Fashioned', 16.00, 'Beverages', 'Premium bourbon, angostura bitters, house rose syrup, smoked with cedar wood.', 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?auto=format&fit=crop&w=600&q=80', false, '160 Kcal', '6 min', 'Cocktail Bar', 'Taylor Lois', 'taylorlois@gmail.com', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor'),
    ('d1', 'Matcha Lava Cake', 15.00, 'Desserts', 'Warm white chocolate and premium Uji matcha lava cake with black sesame gelato.', 'https://images.unsplash.com/photo-1536680465769-2365207b035e?auto=format&fit=crop&w=600&q=80', true, '420 Kcal', '15 min', 'Dessert Bar', 'Taylor Lois', 'taylorlois@gmail.com', 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor')
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    price = EXCLUDED.price,
    category = EXCLUDED.category,
    description = EXCLUDED.description,
    image_url = EXCLUDED.image_url,
    popular = EXCLUDED.popular,
    kcal = EXCLUDED.kcal,
    time = EXCLUDED.time,
    location = EXCLUDED.location,
    chef = EXCLUDED.chef,
    chef_email = EXCLUDED.chef_email,
    chef_avatar = EXCLUDED.chef_avatar;
