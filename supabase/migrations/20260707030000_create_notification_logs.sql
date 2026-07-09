-- Create notification_logs table
CREATE TABLE IF NOT EXISTS notification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable RLS
ALTER TABLE notification_logs ENABLE ROW LEVEL SECURITY;

-- Allow public read/write access for log reporting integration
CREATE POLICY "Allow public select access to notification logs" ON notification_logs FOR SELECT USING (true);
CREATE POLICY "Allow public insert access to notification logs" ON notification_logs FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update access to notification logs" ON notification_logs FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Allow public delete access to notification logs" ON notification_logs FOR DELETE USING (true);
