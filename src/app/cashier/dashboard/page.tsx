import { supabaseAdmin } from '@/utils/supabase/admin';
import CashierClientDashboard, { CashierRequest } from './CashierClientComponents';

export const revalidate = 0;

export default async function CashierDashboardPage() {
    // Fetch initial pending cashier requests
    const { data: rawRequests } = await supabaseAdmin
        .from('cashier_requests')
        .select(`
            id,
            session_id,
            amount,
            status,
            created_at,
            tables ( table_number )
        `)
        .eq('status', 'pending')
        .order('created_at', { ascending: true });

    // Format the data
    const initialRequests: CashierRequest[] = (rawRequests || []).map((req: any) => ({
        id: req.id,
        session_id: req.session_id,
        amount: req.amount,
        status: req.status,
        created_at: req.created_at,
        table_number: req.tables?.table_number || 'Unknown'
    }));

    return (
        <div className="min-h-screen bg-[#0A0C10] font-sans">
            <CashierClientDashboard initialRequests={initialRequests} />
        </div>
    );
}
