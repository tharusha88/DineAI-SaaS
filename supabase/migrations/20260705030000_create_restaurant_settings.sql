-- Table to store global restaurant settings
CREATE TABLE IF NOT EXISTS restaurant_settings (
    id INTEGER PRIMARY KEY DEFAULT 1,
    enable_kds_alerts BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Seed row with ID 1
INSERT INTO restaurant_settings (id, enable_kds_alerts)
VALUES (1, true)
ON CONFLICT (id) DO NOTHING;

-- Enable Row Level Security (RLS)
ALTER TABLE restaurant_settings ENABLE ROW LEVEL SECURITY;

-- Policies for public access (development)
CREATE POLICY "Allow public read access to restaurant settings" 
    ON restaurant_settings FOR SELECT 
    USING (true);

CREATE POLICY "Allow public update access to restaurant settings" 
    ON restaurant_settings FOR UPDATE 
    USING (true)
    WITH CHECK (true);
