import { supabaseAdmin } from '@/utils/supabase/admin';
import WaiterClientDashboard, { WaiterCall, ReadyBatch } from './WaiterClientComponents';

export const revalidate = 0;

export default async function WaiterDashboardPage() {
    // Fetch initial pending waiter calls using supabaseAdmin
    const { data: rawCalls } = await supabaseAdmin
        .from('waiter_calls')
        .select('id, table_number, status, created_at')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

    // Fetch initial ready cooking batches using supabaseAdmin
    const { data: rawBatches } = await supabaseAdmin
        .from('cooking_batches')
        .select(`
      id,
      total_quantity,
      status,
      created_at,
      menu_items (
        name
      ),
      cart_items (
        id,
        quantity,
        sessions (
          id,
          tables (
            table_number
          )
        )
      )
    `)
        .eq('status', 'ready')
        .order('created_at', { ascending: true });

    const initialCalls = (rawCalls || []) as WaiterCall[];
    const initialBatches = (rawBatches || []) as unknown as ReadyBatch[];

    return (
        <WaiterClientDashboard
            initialCalls={initialCalls}
            initialBatches={initialBatches}
        />
    );
}
