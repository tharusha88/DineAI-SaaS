import React from 'react';
import LiveTableGrid from '@/components/admin/LiveTableGrid';
import SalesAnalytics from '@/components/admin/SalesAnalytics';
import PredictiveDemandCard from '@/components/admin/PredictiveDemandCard';
import { createServerClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const supabase = await createServerClient();

  // Execute all queries in parallel for massive speed boost
  const [
    { data: payments },
    { data: tables },
    { count: totalGuests },
    { count: activePrepCount },
    { data: cartItems },
    { data: menuItems }
  ] = await Promise.all([
    supabase.from('payments').select('amount, created_at, session_id'),
    supabase.from('tables').select('status'),
    supabase.from('guests').select('*', { count: 'exact', head: true }),
    supabase.from('cooking_batches').select('*', { count: 'exact', head: true }).in('status', ['pending', 'cooking']),
    supabase.from('cart_items').select('item_id, quantity, status'),
    supabase.from('menu_items').select('id, name, price, imageUrl')
  ]);

  const totalTablesCount = tables?.length || 0;
  const occupiedTablesCount = tables?.filter((t) => t.status === 'occupied').length || 0;

  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-6 pb-6 select-none">
      {/* Dynamic Sales Analytics Charts, Cards and lists */}
      <section>
        <SalesAnalytics
          payments={payments || []}
          cartItems={cartItems || []}
          menuItems={menuItems || []}
          totalGuests={totalGuests || 0}
          activePrepCount={activePrepCount || 0}
          occupiedTablesCount={occupiedTablesCount}
          totalTablesCount={totalTablesCount}
          currentDate={currentDate}
        />
      </section>

      {/* AI Predictive Demand Forecasting */}
      <section>
        <PredictiveDemandCard />
      </section>

      {/* Live Table status map */}
      <section>
        <LiveTableGrid />
      </section>
    </div>
  );
}
