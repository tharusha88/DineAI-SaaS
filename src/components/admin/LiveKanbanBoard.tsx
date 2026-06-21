'use client';

import React, { useState, useEffect } from 'react';
import { ChefHat, CheckCircle2, Clock, ArrowRight, Loader2 } from 'lucide-react';
import { supabase } from '@/utils/supabase/client';

export interface LiveOrder {
  id: string;
  tableNumber: string;
  items: { name: string; qty: number }[];
  status: 'pending' | 'preparing' | 'ready';
  minutesElapsed: number;
}

export default function LiveKanbanBoard() {
  const [orders, setOrders] = useState<LiveOrder[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLiveOrders = async (isInitial = false) => {
    try {
      if (isInitial) setLoading(true);
      const { data, error } = await supabase
        .from('cooking_batches')
        .select(`
          id,
          status,
          created_at,
          total_quantity,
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
        .in('status', ['pending', 'cooking', 'ready'])
        .order('created_at', { ascending: true });

      if (error) throw error;

      if (data) {
        const mapped: LiveOrder[] = data.map((batch: any) => {
          const tableNumRaw = batch.cart_items?.[0]?.sessions?.tables?.table_number || 'T01';
          const displayTable = tableNumRaw.startsWith('Table') ? tableNumRaw : `Table ${tableNumRaw}`;
          let uiStatus: LiveOrder['status'] = 'pending';
          if (batch.status === 'cooking') uiStatus = 'preparing';
          else if (batch.status === 'ready') uiStatus = 'ready';
          const items = [{ name: batch.menu_items?.name || 'Unknown Item', qty: batch.total_quantity }];
          const elapsedMs = Date.now() - new Date(batch.created_at).getTime();
          const minutesElapsed = Math.max(1, Math.floor(elapsedMs / 60000));
          return { id: batch.id, tableNumber: displayTable, items, status: uiStatus, minutesElapsed };
        });
        setOrders(mapped);
      }
    } catch (err) {
      console.error('Error fetching live orders:', err);
    } finally {
      if (isInitial) setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveOrders(true);
    const interval = setInterval(() => fetchLiveOrders(false), 5000);
    return () => clearInterval(interval);
  }, []);

  const advanceOrderStatus = async (id: string, currentStatus: LiveOrder['status']) => {
    let nextStatus: LiveOrder['status'] = currentStatus;
    if (currentStatus === 'pending') nextStatus = 'preparing';
    else if (currentStatus === 'preparing') nextStatus = 'ready';

    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: nextStatus } : o)));

    try {
      const dbStatus = nextStatus === 'preparing' ? 'cooking' : 'ready';
      const { error } = await supabase.from('cooking_batches').update({ status: dbStatus }).eq('id', id);
      if (error) throw error;
      if (nextStatus === 'ready') {
        await supabase.from('cart_items').update({ status: 'served' }).eq('batch_id', id);
      }
    } catch (err: any) {
      console.error('Error updating status:', err);
      setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: currentStatus } : o)));
    }
  };

  const handleServeOrder = async (id: string) => {
    const originalOrders = [...orders];
    setOrders((prev) => prev.filter((o) => o.id !== id));
    try {
      const { error } = await supabase.from('cooking_batches').delete().eq('id', id);
      if (error) throw error;
    } catch (err: any) {
      console.error('Error serving order:', err);
      setOrders(originalOrders);
    }
  };

  const pendingOrders = orders.filter((o) => o.status === 'pending');
  const preparingOrders = orders.filter((o) => o.status === 'preparing');
  const readyOrders = orders.filter((o) => o.status === 'ready');

  if (loading && orders.length === 0) {
    return (
      <div className="h-80 flex flex-col items-center justify-center gap-2 text-gray-400 dark:text-neutral-600 select-none">
        <Loader2 className="w-6 h-6 animate-spin" />
        <span className="text-[11px] font-bold uppercase tracking-widest">Loading Live KOTs...</span>
      </div>
    );
  }

  type ColDef = {
    title: string;
    count: number;
    orders: LiveOrder[];
    dotColor: string;
    countStyle: string;
    emptyLabel: string;
    emptySubLabel: string;
    actionLabel: string;
    actionStyle: string;
    onAction: (id: string, status: LiveOrder['status']) => void;
  };

  const columns: ColDef[] = [
    {
      title: 'Pending',
      count: pendingOrders.length,
      orders: pendingOrders,
      dotColor: 'bg-amber-400',
      countStyle: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/30',
      emptyLabel: 'Queue Clear',
      emptySubLabel: 'No pending orders.',
      actionLabel: 'Start Preparing',
      actionStyle: 'border border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300 hover:bg-gray-50 dark:hover:bg-neutral-800/60',
      onAction: (id) => advanceOrderStatus(id, 'pending'),
    },
    {
      title: 'In Kitchen',
      count: preparingOrders.length,
      orders: preparingOrders,
      dotColor: 'bg-blue-400',
      countStyle: 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/20 border border-blue-200/60 dark:border-blue-900/30',
      emptyLabel: 'Station Idle',
      emptySubLabel: 'Nothing is cooking.',
      actionLabel: 'Mark Ready',
      actionStyle: 'border border-gray-200 dark:border-neutral-700 text-gray-700 dark:text-neutral-300 hover:bg-gray-50 dark:hover:bg-neutral-800/60',
      onAction: (id) => advanceOrderStatus(id, 'preparing'),
    },
    {
      title: 'Ready to Serve',
      count: readyOrders.length,
      orders: readyOrders,
      dotColor: 'bg-emerald-400',
      countStyle: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/30',
      emptyLabel: 'No Ready Orders',
      emptySubLabel: 'Nothing waiting to be served.',
      actionLabel: 'Serve Table',
      actionStyle: 'bg-gray-950 dark:bg-white text-white dark:text-gray-950 hover:bg-gray-800 dark:hover:bg-gray-100',
      onAction: (id) => handleServeOrder(id),
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {columns.map((col) => (
        <div key={col.title} className="flex flex-col bg-white dark:bg-neutral-900/20 border border-gray-100 dark:border-neutral-800/60 rounded-2xl overflow-hidden min-h-[480px]">
          
          {/* Column Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-neutral-800/60 select-none">
            <div className="flex items-center gap-2.5">
              <span className={`w-2 h-2 rounded-full ${col.dotColor} ${col.count > 0 ? 'animate-pulse' : 'opacity-40'}`} />
              <h4 className="font-sans font-black text-[12px] text-gray-800 dark:text-neutral-200 uppercase tracking-[0.08em]">
                {col.title}
              </h4>
            </div>
            <span className={`text-[9px] font-black px-2 py-0.5 rounded-md uppercase tracking-wider select-none ${col.countStyle}`}>
              {col.count} KOTs
            </span>
          </div>

          {/* Cards */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-none">
            {col.orders.length > 0 ? (
              col.orders.map((order) => (
                <div
                  key={order.id}
                  className="bg-gray-50/60 dark:bg-neutral-900/40 border border-gray-200/60 dark:border-neutral-800/60 rounded-xl p-4 flex flex-col gap-3"
                >
                  {/* Card Header */}
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-[9px] font-mono font-bold text-gray-400 dark:text-neutral-600 block">
                        #{order.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span className="text-[13px] font-black text-gray-900 dark:text-white block mt-0.5">
                        {order.tableNumber}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-gray-400 dark:text-neutral-600">
                      <Clock className="w-3 h-3" />
                      <span>{order.minutesElapsed}m</span>
                    </div>
                  </div>

                  {/* Items */}
                  <div className="space-y-1.5 border-t border-gray-100 dark:border-neutral-800/60 pt-2.5">
                    {order.items.map((item, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <span className="text-[11px] text-gray-600 dark:text-neutral-400 font-sans">{item.name}</span>
                        <span className="text-[10px] font-mono font-bold text-gray-500 dark:text-neutral-500 bg-gray-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">
                          ×{item.qty}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Action Button */}
                  <button
                    onClick={() => col.onAction(order.id, order.status)}
                    className={`w-full h-8 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-all select-none ${col.actionStyle}`}
                  >
                    {col.title === 'Ready to Serve' ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <ArrowRight className="w-3.5 h-3.5" />
                    )}
                    <span>{col.actionLabel}</span>
                  </button>
                </div>
              ))
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center py-16 select-none">
                <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-neutral-800/60 border border-gray-100 dark:border-neutral-800 flex items-center justify-center mb-3">
                  <ChefHat className="w-4.5 h-4.5 text-gray-300 dark:text-neutral-700 stroke-[1.5]" />
                </div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-neutral-600">{col.emptyLabel}</p>
                <p className="text-[9px] text-gray-300 dark:text-neutral-700 mt-0.5 font-sans">{col.emptySubLabel}</p>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
