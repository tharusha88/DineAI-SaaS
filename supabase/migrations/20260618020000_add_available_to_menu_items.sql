-- Add 'available' column to 'menu_items' table
ALTER TABLE menu_items 
ADD COLUMN IF NOT EXISTS available BOOLEAN NOT NULL DEFAULT true;
