'use client';

import React, { useState, useEffect } from 'react';
import { supabase } from '@/utils/supabase/client';
import { Loader2 } from 'lucide-react';

interface TableStatus {
  id: string;
  number: string;
  status: 'occupied' | 'available';
  bill: string;
  guestsCount?: number;
  timeElapsed?: string;
}

export default function LiveTableGrid() {
  const [tables, setTables] = useState<TableStatus[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchLiveTables = async (isInitial = false) => {
    try {
      if (isInitial) {
        setLoading(true);
      }

      // Fetch all tables, sessions, and guests
      const { data: tablesData, error: tablesError } = await supabase
        .from('tables')
        .select(`
          id,
          table_number,
          status,
          sessions (
            id,
            is_active,
            created_at,
            guests (
              id
            )
          )
        `);

      if (tablesError) throw tablesError;

      // Fetch all active/added/served cart items
      const { data: cartItemsData, error: cartItemsError } = await supabase
        .from('cart_items')
        .select('id, session_id, item_id, quantity, status')
        .in('status', ['added', 'ordered', 'served']);

      if (cartItemsError) throw cartItemsError;

      // Fetch all menu items for pricing
      const { data: menuItemsData, error: menuItemsError } = await supabase
        .from('menu_items')
        .select('id, price');

      if (menuItemsError) throw menuItemsError;

      if (tablesData && cartItemsData && menuItemsData) {
        const USD_TO_LKR = 300;
        
        // Sort tables logically by table number digits
        const sortedData = [...tablesData].sort((a, b) => {
          const numA = parseInt(a.table_number.replace(/\D/g, '')) || 0;
          const numB = parseInt(b.table_number.replace(/\D/g, '')) || 0;
          return numA - numB;
        });

        const mapped: TableStatus[] = sortedData.map((table: any) => {
          const activeSession = table.sessions?.find((s: any) => s.is_active === true);
          const isOccupied = table.status === 'occupied' || !!activeSession;

          let billAmount = 0;
          let guestsCount = 0;
          let timeElapsed = '';

          if (activeSession) {
            guestsCount = activeSession.guests?.length || 0;

            if (activeSession.created_at) {
              const elapsedMs = Date.now() - new Date(activeSession.created_at).getTime();
              const minutes = Math.floor(elapsedMs / 60000);
              if (minutes < 1) {
                timeElapsed = 'Just now';
              } else if (minutes < 60) {
                timeElapsed = `${minutes} mins ago`;
              } else {
                const hours = Math.floor(minutes / 60);
                const remainingMins = minutes % 60;
                timeElapsed = `${hours}h ${remainingMins}m ago`;
              }
            }

            // Find all cart items for this active session
            const activeCartItems = cartItemsData.filter((c: any) => c.session_id === activeSession.id);

            const billTotalUSD = activeCartItems.reduce((sum: number, item: any) => {
              const menu = menuItemsData.find((m: any) => m.id === item.item_id);
              const price = Number(menu?.price) || 0;
              const qty = Number(item.quantity) || 0;
              return sum + (price * qty);
            }, 0);
            billAmount = billTotalUSD * USD_TO_LKR;
          }

          // Format currency helper
          const formatCurrency = (val: number) => {
            return new Intl.NumberFormat('en-LK', {
              style: 'currency',
              currency: 'LKR',
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            }).format(val);
          };

          const numberStr = table.table_number.startsWith('Table')
            ? table.table_number
            : `Table ${table.table_number.padStart(2, '0')}`;

          return {
            id: table.id,
            number: numberStr,
            status: isOccupied ? 'occupied' : 'available',
            bill: isOccupied ? formatCurrency(billAmount) : 'LKR 0',
            guestsCount: isOccupied ? guestsCount : undefined,
            timeElapsed: isOccupied && timeElapsed ? timeElapsed : undefined,
          };
        });

        setTables(mapped);
      }
    } catch (err) {
      console.error('Error fetching live tables status:', err);
    } finally {
      if (isInitial) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchLiveTables(true);

    // Poll tables status every 5 seconds
    const interval = setInterval(() => {
      fetchLiveTables(false);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  const occupiedCount = tables.filter((t) => t.status === 'occupied').length;

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-sans font-extrabold text-lg text-gray-900 dark:text-white tracking-tight">
            Live Table Status
          </h3>
        </div>
        <div className="flex items-center justify-center py-12 bg-white/40 dark:bg-black/20 rounded-2xl border border-gray-200/50 dark:border-neutral-850/50 backdrop-blur-md">
          <Loader2 className="w-6 h-6 animate-spin text-primary" />
          <span className="ml-2 text-xs font-sans text-gray-400 dark:text-neutral-500 font-bold animate-pulse">Synchronizing Live Tables...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header section with count */}
      <div className="flex items-center justify-between">
        <h3 className="font-sans font-extrabold text-lg text-gray-900 dark:text-white tracking-tight">
          Live Table Status
        </h3>
        <span className="px-2.5 py-1 rounded-lg bg-gray-100/80 border border-gray-200 text-[10px] font-sans font-bold text-gray-500 dark:bg-neutral-900 dark:border-gray-800 dark:text-neutral-400 select-none">
          {occupiedCount} Occupied
        </span>
      </div>

      {/* Grid Container */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {tables.map((table) => {
          const isOccupied = table.status === 'occupied';

          return (
            <div
              key={table.id}
              className={`rounded-2xl p-5 border shadow-sm transition-all duration-350 flex flex-col justify-between h-44 select-none relative overflow-hidden group
                ${isOccupied
                  ? 'bg-white border-primary/30 dark:bg-[#0a0a0a] dark:border-primary/40 shadow-[0_4px_25px_rgba(255,85,0,0.08)] scale-[1.01]'
                  : 'bg-white/60 border-gray-200 dark:bg-[#0a0a0a]/30 dark:border-gray-800/80 hover:border-gray-300 dark:hover:border-neutral-700'
                }
              `}
            >
              {/* Optional Subtle glow overlay on hover for occupied */}
              {isOccupied && (
                <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-primary/5 blur-xl pointer-events-none group-hover:bg-primary/10 transition-colors" />
              )}

              {/* Card Top Row */}
              <div className="flex items-start justify-between">
                <div className="space-y-0.5">
                  <span className={`text-[10px] font-bold uppercase tracking-widest font-sans
                    ${isOccupied ? 'text-primary' : 'text-gray-400 dark:text-neutral-500'}
                  `}>
                    DineAI System
                  </span>
                  <h4 className={`text-lg font-sans font-extrabold leading-tight
                    ${isOccupied ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-neutral-500'}
                  `}>
                    {table.number}
                  </h4>
                </div>

                {/* Status Badge */}
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-sans font-black uppercase tracking-wider flex items-center gap-1.5 border
                  ${isOccupied
                    ? 'bg-primary/10 text-primary border-primary/20 animate-pulse'
                    : 'bg-gray-100 text-gray-400 border-gray-200 dark:bg-neutral-800/20 dark:text-neutral-500 dark:border-gray-800'
                  }
                `}>
                  <span className={`w-1.5 h-1.5 rounded-full
                    ${isOccupied ? 'bg-primary' : 'bg-gray-400 dark:bg-neutral-600'}
                  `} />
                  {table.status}
                </span>
              </div>

              {/* Card Center Info (Only for Occupied) */}
              {isOccupied && (
                <div className="text-[10px] font-sans font-semibold text-gray-400 dark:text-neutral-400 space-y-0.5 mt-2">
                  <div className="flex items-center justify-between">
                    <span>Active Guests:</span>
                    <span className="text-gray-900 dark:text-white font-bold">{table.guestsCount} Pax</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Session:</span>
                    <span className="text-gray-900 dark:text-white font-bold">{table.timeElapsed}</span>
                  </div>
                </div>
              )}

              {/* Card Bottom Row */}
              <div className={`flex items-end justify-between border-t pt-3 mt-auto
                ${isOccupied ? 'border-primary/10' : 'border-gray-100 dark:border-gray-900'}
              `}>
                <span className="text-[10px] font-sans font-bold text-gray-400 dark:text-neutral-500">
                  Current Billing
                </span>
                <span className={`text-base font-black font-sans leading-none
                  ${isOccupied ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-neutral-500'}
                `}>
                  {table.bill}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
