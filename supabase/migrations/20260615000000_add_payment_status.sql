-- Alter cart_items to add is_paid column
ALTER TABLE cart_items ADD COLUMN IF NOT EXISTS is_paid BOOLEAN DEFAULT false;
