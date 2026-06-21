import React from 'react';
import LiveTableGrid from '@/components/admin/LiveTableGrid';
import SalesAnalytics from '@/components/admin/SalesAnalytics';
import { createServerClient } from '@/utils/supabase/server';
import { CalendarDays } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const supabase = await createServerClient();

  // 1. Fetch payments
  const { data: payments } = await supabase
    .from('payments')
    .select('amount, created_at, session_id');

  // 2. Fetch tables status
  const { data: tables } = await supabase
    .from('tables')
    .select('status');

  const totalTablesCount = tables?.length || 0;
  const occupiedTablesCount = tables?.filter((t) => t.status === 'occupied').length || 0;

  // 3. Fetch unique guests count
  const { count: totalGuests } = await supabase
    .from('guests')
    .select('*', { count: 'exact', head: true });

  // 4. Fetch active preparation queues
  const { count: activePrepCount } = await supabase
    .from('cooking_batches')
    .select('*', { count: 'exact', head: true })
    .in('status', ['pending', 'cooking']);

  // 5. Fetch cart items for sales ranking
  const { data: cartItems } = await supabase
    .from('cart_items')
    .select('item_id, quantity, status');

  // 6. Fetch menu items for details mapping
  const { data: menuItems } = await supabase
    .from('menu_items')
    .select('id, name, price, imageUrl');

  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="space-y-8 pb-12 select-none">
      
      {/* Dashboard Header Title & Date */}
      <div className="flex flex-col gap-1.5 md:flex-row md:items-center md:justify-between border-b border-gray-100 dark:border-neutral-900 pb-5">
        <div className="space-y-0.5">
          <h2 className="text-xl font-sans font-black text-gray-900 dark:text-white tracking-tight">
            Dashboard Overview
          </h2>
          <p className="text-[11px] text-gray-400 dark:text-neutral-500 font-sans">
            Here is what&apos;s happening at your restaurant today.
          </p>
        </div>
        
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200/80 dark:bg-neutral-900/60 dark:border-neutral-800 select-none">
          <CalendarDays className="w-3.5 h-3.5 text-gray-400 dark:text-neutral-500" />
          <span className="text-[11px] font-sans font-semibold text-gray-600 dark:text-neutral-400">{currentDate}</span>
        </div>
      </div>

      {/* Dynamic Sales Analytics Charts, Cards and lists */}
      <section className="space-y-4">
        <SalesAnalytics
          payments={payments || []}
          cartItems={cartItems || []}
          menuItems={menuItems || []}
          totalGuests={totalGuests || 0}
          activePrepCount={activePrepCount || 0}
          occupiedTablesCount={occupiedTablesCount}
          totalTablesCount={totalTablesCount}
        />
      </section>

      {/* Live Table status map */}
      <section className="space-y-4">
        <LiveTableGrid />
      </section>

    </div>
  );
}
