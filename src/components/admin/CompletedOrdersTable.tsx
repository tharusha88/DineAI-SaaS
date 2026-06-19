'use client';

import React, { useState, useEffect } from 'react';
import { Search, Calendar, FileDown, Loader2, ClipboardX } from 'lucide-react';
import { supabase } from '@/utils/supabase/client';

export interface CompletedOrder {
  id: string;
  tableNumber: string;
  itemsSummary: string;
  totalAmount: number;
  completedAt: string;
}

export default function CompletedOrdersTable() {
  const [completedOrders, setCompletedOrders] = useState<CompletedOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Fetch payments and reconstruct completed orders
  const fetchCompletedOrders = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('payments')
        .select(`
          id,
          amount,
          created_at,
          sessions (
            id,
            tables (
              table_number
            ),
            cart_items (
              item_id,
              quantity
            )
          )
        `)
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      if (data) {
        // Fetch all menu items to resolve item names client-side
        const { data: menuData } = await supabase
          .from('menu_items')
          .select('id, name');

        const menuMap: Record<string, string> = {};
        if (menuData) {
          menuData.forEach((item: any) => {
            menuMap[item.id] = item.name;
          });
        }

        const mapped: CompletedOrder[] = data.map((payment: any) => {
          const tableNumRaw = payment.sessions?.tables?.table_number || 'T01';
          const displayTable = tableNumRaw.startsWith('Table') ? tableNumRaw : `Table ${tableNumRaw}`;

          // Reconstruct items summary (e.g. '2x Burger, 1x Coke')
          const cartItems = payment.sessions?.cart_items || [];
          
          // Aggregate quantities per item
          const itemSummaryMap: Record<string, number> = {};
          cartItems.forEach((c: any) => {
            const name = menuMap[c.item_id] || c.item_id || 'Unknown Item';
            itemSummaryMap[name] = (itemSummaryMap[name] || 0) + (c.quantity || 1);
          });

          const itemsSummary = Object.entries(itemSummaryMap)
            .map(([name, qty]) => `${qty}x ${name}`)
            .join(', ') || 'No items';

          // Convert USD amount to LKR rate (which matches client-side rate of 300)
          const usdToLkrRate = 300;
          const totalAmountLKR = Number(payment.amount) * usdToLkrRate;

          return {
            id: `#${payment.id.slice(0, 6).toUpperCase()}`,
            tableNumber: displayTable,
            itemsSummary,
            totalAmount: totalAmountLKR,
            completedAt: payment.created_at,
          };
        });
        setCompletedOrders(mapped);
      }
    } catch (err) {
      console.error('Error fetching completed orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompletedOrders();
  }, []);

  // Format price helper
  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Format datetime helper
  const formatDateTime = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }) + ' | ' + d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  // Filter completed orders
  const filteredOrders = completedOrders.filter(
    (order) =>
      order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.tableNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.itemsSummary.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading && completedOrders.length === 0) {
    return (
      <div className="h-96 flex flex-col items-center justify-center gap-2.5 text-gray-450 dark:text-neutral-500 select-none">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <span className="text-xs font-bold uppercase tracking-widest font-syne">Loading Order History...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls & Search bar */}
      <div className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-gray-800 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        
        {/* Search */}
        <div className="relative flex-1 max-w-md w-full">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <Search className="h-4 h-4 text-gray-400 dark:text-neutral-550" />
          </span>
          <input
            type="text"
            placeholder="Search completed orders by ID, table, or items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-gray-50 border border-gray-200 dark:bg-neutral-900/60 dark:border-gray-800 rounded-xl px-4 h-11 text-xs text-gray-900 dark:text-white placeholder-neutral-500 focus:outline-none focus:border-primary/50 transition-colors font-sans w-full"
          />
        </div>

        {/* Date Filter & Export buttons */}
        <div className="flex items-center gap-3 self-end sm:self-auto">
          <button className="h-11 px-4 rounded-xl border border-gray-200 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-neutral-900 text-xs font-bold text-gray-600 dark:text-neutral-400 flex items-center gap-2 cursor-pointer transition-colors">
            <Calendar className="w-4 h-4 text-gray-400" />
            <span>Today</span>
          </button>
          
          <button className="h-11 px-4 rounded-xl bg-gray-900 dark:bg-neutral-800 dark:hover:bg-neutral-700 hover:bg-gray-800 text-white text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors">
            <FileDown className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>

      </div>

      {/* Data Table */}
      <div className="bg-white dark:bg-[#0a0a0a] border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/70 dark:bg-neutral-900/40 border-b border-gray-200 dark:border-gray-800">
                <th className="px-6 py-4.5 text-[10px] font-sans font-black text-gray-400 dark:text-neutral-500 uppercase tracking-wider">
                  Order ID
                </th>
                <th className="px-6 py-4.5 text-[10px] font-sans font-black text-gray-400 dark:text-neutral-500 uppercase tracking-wider">
                  Table
                </th>
                <th className="px-6 py-4.5 text-[10px] font-sans font-black text-gray-400 dark:text-neutral-500 uppercase tracking-wider">
                  Items Summary
                </th>
                <th className="px-6 py-4.5 text-[10px] font-sans font-black text-gray-400 dark:text-neutral-500 uppercase tracking-wider text-right">
                  Total (LKR)
                </th>
                <th className="px-6 py-4.5 text-[10px] font-sans font-black text-gray-400 dark:text-neutral-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4.5 text-[10px] font-sans font-black text-gray-400 dark:text-neutral-500 uppercase tracking-wider">
                  Completed At
                </th>
              </tr>
            </thead>
            
            <tbody className="divide-y divide-gray-100 dark:divide-gray-850">
              {filteredOrders.length > 0 ? (
                filteredOrders.map((order, idx) => (
                  <tr 
                    key={order.id}
                    className={`hover:bg-gray-55/50 dark:hover:bg-neutral-900/10 transition-colors font-sans text-xs
                      ${idx % 2 === 1 ? 'bg-gray-50/30 dark:bg-neutral-900/10' : ''}
                    `}
                  >
                    <td className="px-6 py-4 font-extrabold text-gray-900 dark:text-white">
                      {order.id}
                    </td>
                    
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 rounded-full bg-gray-105 dark:bg-neutral-900 text-gray-700 dark:text-neutral-300 font-bold font-sans">
                        {order.tableNumber}
                      </span>
                    </td>
                    
                    <td className="px-6 py-4 text-gray-600 dark:text-neutral-450 font-medium max-w-xs truncate" title={order.itemsSummary}>
                      {order.itemsSummary}
                    </td>
                    
                    <td className="px-6 py-4 text-right font-bold text-gray-950 dark:text-neutral-100">
                      {formatPrice(order.totalAmount)}
                    </td>
                    
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/20 text-emerald-600 dark:text-emerald-400 font-syne font-black text-[9px] uppercase tracking-wider">
                        Completed
                      </span>
                    </td>
                    
                    <td className="px-6 py-4 text-gray-400 dark:text-neutral-550">
                      {formatDateTime(order.completedAt)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-gray-400 dark:text-neutral-550 select-none">
                    <div className="flex flex-col items-center gap-2">
                      <ClipboardX className="w-8 h-8 text-gray-300 stroke-[1.5]" />
                      <span className="text-xs font-bold uppercase tracking-wider font-syne">No History Records</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
