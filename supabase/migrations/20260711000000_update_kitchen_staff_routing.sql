-- Add authentication and routing columns to kitchen_staff
ALTER TABLE kitchen_staff
ADD COLUMN IF NOT EXISTS auth_id UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS email TEXT,
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'kds',
ADD COLUMN IF NOT EXISTS assigned_categories TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS assigned_items TEXT[] DEFAULT '{}';
