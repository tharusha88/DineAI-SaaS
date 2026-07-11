const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://nezviolbmarctrcchiko.supabase.co';
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5lenZpb2xibWFyY3RyY2NoaWtvIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MDg0OTAyMiwiZXhwIjoyMDk2NDI1MDIyfQ.cZGZ8m3hfn11nwuBW2GBhuCyeRYT3KgmqEc8ZE2m0eo';

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function main() {
  const { data: rawBatches, error } = await supabase
        .from('cooking_batches')
        .select(`
            id,
            item_id,
            total_quantity,
            chef_id,
            status,
            created_at,
            kitchen_staff ( name ),
            menu_items ( name, category )
        `)
        .in('status', ['pending', 'cooking']);

  console.log('Query result:', JSON.stringify(rawBatches, null, 2));
}

main().catch(err => console.error(err));
