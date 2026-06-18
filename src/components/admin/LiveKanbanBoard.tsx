'use client';

import React, { useState, useEffect } from 'react';
import { ChefHat, Play, CheckCircle2, Clock, Utensils, Loader2 } from 'lucide-react';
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

  // Fetch Live Orders from Supabase
  const fetchLiveOrders = async () => {
    try {
      setLoading(true);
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

      if (error) {
        throw error;
      }

      if (data) {
        const mapped: LiveOrder[] = data.map((batch: any) => {
          // Extract table number from the first linked cart item
          const tableNumRaw = batch.cart_items?.[0]?.sessions?.tables?.table_number || 'T01';
          const displayTable = tableNumRaw.startsWith('Table') ? tableNumRaw : `Table ${tableNumRaw}`;

          // Map database status ('cooking' in DB maps to 'preparing' in KOT UI)
          let uiStatus: LiveOrder['status'] = 'pending';
          if (batch.status === 'cooking') uiStatus = 'preparing';
          else if (batch.status === 'ready') uiStatus = 'ready';

          const items = [{
            name: batch.menu_items?.name || 'Unknown Item',
            qty: batch.total_quantity,
          }];

          const elapsedMs = Date.now() - new Date(batch.created_at).getTime();
          const minutesElapsed = Math.max(1, Math.floor(elapsedMs / 60000));

          return {
            id: batch.id,
            tableNumber: displayTable,
            items,
            status: uiStatus,
            minutesElapsed,
          };
        });
        setOrders(mapped);
      }
    } catch (err) {
      console.error('Error fetching live orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLiveOrders();

    // Set up polling interval to check for new orders every 5 seconds
    const interval = setInterval(() => {
      fetchLiveOrders();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // Transition helper to advance order status
  const advanceOrderStatus = async (id: string, currentStatus: LiveOrder['status']) => {
    let nextStatus: LiveOrder['status'] = currentStatus;
    if (currentStatus === 'pending') nextStatus = 'preparing';
    else if (currentStatus === 'preparing') nextStatus = 'ready';

    // Optimistic Update
    setOrders((prev) =>
      prev.map((order) => (order.id === id ? { ...order, status: nextStatus } : order))
    );

    try {
      const dbStatus = nextStatus === 'preparing' ? 'cooking' : 'ready';
      const { error } = await supabase
        .from('cooking_batches')
        .update({ status: dbStatus })
        .eq('id', id);

      if (error) {
        throw error;
      }

      if (nextStatus === 'ready') {
        // Update all linked cart items status to 'served'
        const { error: cartError } = await supabase
          .from('cart_items')
          .update({ status: 'served' })
          .eq('batch_id', id);
        
        if (cartError) {
          console.error('Error updating cart items to served status:', cartError);
        }
      }
    } catch (err: any) {
      console.error('Error updating status:', err);
      // Revert Optimistic Update
      setOrders((prev) =>
        prev.map((order) => (order.id === id ? { ...order, status: currentStatus } : order))
      );
      alert('Failed to update status: ' + (err.message || err));
    }
  };

  // Complete/Serve order and remove from live board
  const handleServeOrder = async (id: string) => {
    // Optimistic Update
    const originalOrders = [...orders];
    setOrders((prev) => prev.filter((order) => order.id !== id));

    try {
      const { error } = await supabase
        .from('cooking_batches')
        .delete()
        .eq('id', id);

      if (error) {
        throw error;
      }
    } catch (err: any) {
      console.error('Error serving order:', err);
      setOrders(originalOrders);
      alert('Failed to serve order: ' + (err.message || err));
    }
  };

  // Filter orders by column
  const pendingOrders = orders.filter((o) => o.status === 'pending');
  const preparingOrders = orders.filter((o) => o.status === 'preparing');
  const readyOrders = orders.filter((o) => o.status === 'ready');

  if (loading && orders.length === 0) {
    return (
      <div className="h-96 flex flex-col items-center justify-center gap-2.5 text-gray-450 dark:text-neutral-500 select-none">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="text-xs font-bold uppercase tracking-widest font-syne">Loading Live KOTs...</span>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* Column 1: Pending Orders */}
      <div className="flex flex-col h-full bg-gray-50/50 dark:bg-neutral-900/10 border border-gray-200 dark:border-gray-800/80 rounded-2xl p-4 min-h-[500px]">
        <div className="flex items-center justify-between pb-3.5 border-b border-gray-250/60 dark:border-gray-800/60 select-none">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
            <h4 className="font-syne font-black text-sm text-gray-900 dark:text-white uppercase tracking-wider">
              Pending Tickets
            </h4>
          </div>
          <span className="text-[10px] font-sans font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/20 dark:text-amber-400 px-2 py-0.5 rounded-full">
            {pendingOrders.length} KOTs
          </span>
        </div>

        <div className="flex-1 overflow-y-auto pt-4 space-y-4 scrollbar-none">
          {pendingOrders.length > 0 ? (
            pendingOrders.map((order) => (
              <div 
                key={order.id}
                className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-gray-800/80 rounded-xl p-4 shadow-sm hover:shadow transition-all relative flex flex-col gap-3.5"
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-850 pb-2 select-none">
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-sans font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest block truncate max-w-[120px]" title={order.id}>
                      Ticket ID: {order.id.slice(0, 8)}...
                    </span>
                    <h5 className="font-syne font-black text-xs text-gray-900 dark:text-white uppercase">
                      {order.tableNumber}
                    </h5>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-gray-400 font-sans font-bold">
                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                    <span>{order.minutesElapsed}m ago</span>
                  </div>
                </div>

                {/* Items */}
                <ul className="space-y-2">
                  {order.items.map((item, i) => (
                    <li key={i} className="flex justify-between items-center text-xs font-medium">
                      <span className="text-gray-500 dark:text-neutral-400 font-sans">{item.name}</span>
                      <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-neutral-900 text-gray-800 dark:text-neutral-300 font-bold font-sans">
                        x{item.qty}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Button */}
                <button
                  onClick={() => advanceOrderStatus(order.id, 'pending')}
                  className="w-full h-9 mt-1 bg-amber-500 hover:bg-amber-600 active:scale-[0.98] text-white text-[10px] font-sans font-black uppercase tracking-wider rounded-lg flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-amber-500/10 transition-all select-none"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Start Preparing</span>
                </button>
              </div>
            ))
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 select-none py-12">
              <ChefHat className="w-7 h-7 stroke-[1.5] text-gray-300 mb-2" />
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">All clear</p>
              <p className="text-[9px] text-gray-455 dark:text-neutral-500 font-sans mt-0.5">No pending orders.</p>
            </div>
          )}
        </div>
      </div>

      {/* Column 2: Preparing Orders */}
      <div className="flex flex-col h-full bg-gray-50/50 dark:bg-neutral-900/10 border border-gray-200 dark:border-gray-800/80 rounded-2xl p-4 min-h-[500px]">
        <div className="flex items-center justify-between pb-3.5 border-b border-gray-250/60 dark:border-gray-800/60 select-none">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
            <h4 className="font-syne font-black text-sm text-gray-900 dark:text-white uppercase tracking-wider">
              Cooking
            </h4>
          </div>
          <span className="text-[10px] font-sans font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/20 dark:text-blue-400 px-2 py-0.5 rounded-full">
            {preparingOrders.length} Preparing
          </span>
        </div>

        <div className="flex-1 overflow-y-auto pt-4 space-y-4 scrollbar-none">
          {preparingOrders.length > 0 ? (
            preparingOrders.map((order) => (
              <div 
                key={order.id}
                className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-gray-800/80 rounded-xl p-4 shadow-sm hover:shadow transition-all relative flex flex-col gap-3.5"
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-850 pb-2 select-none">
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-sans font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest block truncate max-w-[120px]" title={order.id}>
                      Ticket ID: {order.id.slice(0, 8)}...
                    </span>
                    <h5 className="font-syne font-black text-xs text-gray-900 dark:text-white uppercase">
                      {order.tableNumber}
                    </h5>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-gray-400 font-sans font-bold">
                    <Clock className="w-3.5 h-3.5 text-blue-550" />
                    <span>{order.minutesElapsed}m cooking</span>
                  </div>
                </div>

                {/* Items */}
                <ul className="space-y-2">
                  {order.items.map((item, i) => (
                    <li key={i} className="flex justify-between items-center text-xs font-medium">
                      <span className="text-gray-500 dark:text-neutral-400 font-sans">{item.name}</span>
                      <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-neutral-900 text-gray-800 dark:text-neutral-300 font-bold font-sans">
                        x{item.qty}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Button */}
                <button
                  onClick={() => advanceOrderStatus(order.id, 'preparing')}
                  className="w-full h-9 mt-1 bg-blue-500 hover:bg-blue-600 active:scale-[0.98] text-white text-[10px] font-sans font-black uppercase tracking-wider rounded-lg flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-blue-500/10 transition-all select-none"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Mark Ready</span>
                </button>
              </div>
            ))
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 select-none py-12">
              <ChefHat className="w-7 h-7 stroke-[1.5] text-gray-300 mb-2" />
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Station Idle</p>
              <p className="text-[9px] text-gray-455 dark:text-neutral-500 font-sans mt-0.5">Nothing is cooking.</p>
            </div>
          )}
        </div>
      </div>

      {/* Column 3: Ready Orders */}
      <div className="flex flex-col h-full bg-gray-50/50 dark:bg-neutral-900/10 border border-gray-200 dark:border-gray-800/80 rounded-2xl p-4 min-h-[500px]">
        <div className="flex items-center justify-between pb-3.5 border-b border-gray-250/60 dark:border-gray-800/60 select-none">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
            <h4 className="font-syne font-black text-sm text-gray-900 dark:text-white uppercase tracking-wider">
              Ready to Serve
            </h4>
          </div>
          <span className="text-[10px] font-sans font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-400 px-2 py-0.5 rounded-full">
            {readyOrders.length} Ready
          </span>
        </div>

        <div className="flex-1 overflow-y-auto pt-4 space-y-4 scrollbar-none">
          {readyOrders.length > 0 ? (
            readyOrders.map((order) => (
              <div 
                key={order.id}
                className="bg-white dark:bg-[#0a0a0a] border border-emerald-250 dark:border-emerald-900/30 rounded-xl p-4 shadow-sm hover:shadow transition-all relative flex flex-col gap-3.5"
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-emerald-100 dark:border-emerald-950/10 pb-2 select-none">
                  <div className="space-y-0.5">
                    <span className="text-[9px] font-sans font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-widest block truncate max-w-[120px]" title={order.id}>
                      Ticket ID: {order.id.slice(0, 8)}...
                    </span>
                    <h5 className="font-syne font-black text-xs text-gray-900 dark:text-white uppercase">
                      {order.tableNumber}
                    </h5>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-emerald-650 dark:text-emerald-450 font-sans font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-555" />
                    <span>Ready</span>
                  </div>
                </div>

                {/* Items */}
                <ul className="space-y-2">
                  {order.items.map((item, i) => (
                    <li key={i} className="flex justify-between items-center text-xs font-medium">
                      <span className="text-gray-500 dark:text-neutral-400 font-sans">{item.name}</span>
                      <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-neutral-900 text-gray-800 dark:text-neutral-300 font-bold font-sans">
                        x{item.qty}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* Button */}
                <button
                  onClick={() => handleServeOrder(order.id)}
                  className="w-full h-9 mt-1 bg-emerald-500 hover:bg-emerald-600 active:scale-[0.98] text-white text-[10px] font-sans font-black uppercase tracking-wider rounded-lg flex items-center justify-center gap-1.5 cursor-pointer shadow-sm shadow-emerald-500/10 transition-all select-none"
                >
                  <Utensils className="w-3.5 h-3.5" />
                  <span>Serve Table</span>
                </button>
              </div>
            ))
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 select-none py-12">
              <ChefHat className="w-7 h-7 stroke-[1.5] text-gray-300 mb-2" />
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Empty Window</p>
              <p className="text-[9px] text-gray-455 dark:text-neutral-500 font-sans mt-0.5">Nothing is ready yet.</p>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
