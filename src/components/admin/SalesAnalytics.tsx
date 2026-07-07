'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { TrendingUp, ShoppingBag, Users, ArrowUpRight, Clock, CalendarRange, BarChart2, TrendingDown, Minus } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

interface Payment {
  amount: number;
  created_at: string;
  session_id: string;
}

interface CartItem {
  item_id: string;
  quantity: number;
  status: string;
}

interface MenuItem {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
}

interface SalesAnalyticsProps {
  payments: Payment[];
  cartItems: CartItem[];
  menuItems: MenuItem[];
  totalGuests: number;
  activePrepCount: number;
  occupiedTablesCount: number;
  totalTablesCount: number;
}

type FilterType = 'daily' | 'weekly' | 'monthly';

export default function SalesAnalytics({
  payments = [],
  cartItems = [],
  menuItems = [],
  totalGuests = 0,
  activePrepCount = 0,
  occupiedTablesCount = 0,
  totalTablesCount = 0,
}: SalesAnalyticsProps) {
  const USD_TO_LKR = 300;
  const [timeFilter, setTimeFilter] = useState<FilterType>('weekly');
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-LK', {
      style: 'currency',
      currency: 'LKR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(val);
  };

  const metrics = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    let filteredPayments: Payment[] = [];
    let label = '';

    if (timeFilter === 'daily') {
      filteredPayments = payments.filter((p) => p.created_at.startsWith(todayStr));
      label = "Today's";
    } else if (timeFilter === 'weekly') {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(now.getDate() - 7);
      filteredPayments = payments.filter((p) => new Date(p.created_at) >= sevenDaysAgo);
      label = "Weekly";
    } else if (timeFilter === 'monthly') {
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(now.getMonth() - 6);
      filteredPayments = payments.filter((p) => new Date(p.created_at) >= sixMonthsAgo);
      label = "6-Month";
    }

    const totalRevLkr = filteredPayments.reduce((sum, p) => sum + Number(p.amount), 0) * USD_TO_LKR;
    const avgOrderValLkr = filteredPayments.length > 0 ? totalRevLkr / filteredPayments.length : 0;

    return {
      revenue: totalRevLkr,
      orders: filteredPayments.length,
      avgOrderValue: avgOrderValLkr,
      label,
    };
  }, [payments, timeFilter]);

  const chartData = useMemo(() => {
    const now = new Date();
    const result = [];

    if (timeFilter === 'daily') {
      const slots = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00', '22:00'];
      const todayStr = now.toISOString().split('T')[0];
      const todayPayments = payments.filter((p) => p.created_at.startsWith(todayStr));

      slots.forEach((slot) => {
        const slotHour = parseInt(slot.split(':')[0]);
        const slotRev = todayPayments
          .filter((p) => {
            const hr = new Date(p.created_at).getHours();
            return hr >= slotHour && hr < slotHour + 2;
          })
          .reduce((sum, p) => sum + Number(p.amount), 0) * USD_TO_LKR;
        result.push({ label: slot, subLabel: `${slotHour + 2}:00`, revenue: slotRev });
      });
    } else if (timeFilter === 'weekly') {
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const dayRev = payments
          .filter((p) => p.created_at.startsWith(dateStr))
          .reduce((sum, p) => sum + Number(p.amount), 0) * USD_TO_LKR;
        result.push({
          label: d.toLocaleDateString('en-US', { weekday: 'short' }),
          subLabel: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
          revenue: dayRev,
        });
      }
    } else if (timeFilter === 'monthly') {
      for (let i = 5; i >= 0; i--) {
        const d = new Date();
        d.setMonth(now.getMonth() - i);
        const monthRev = payments
          .filter((p) => {
            const date = new Date(p.created_at);
            return date.getMonth() === d.getMonth() && date.getFullYear() === d.getFullYear();
          })
          .reduce((sum, p) => sum + Number(p.amount), 0) * USD_TO_LKR;
        result.push({
          label: d.toLocaleDateString('en-US', { month: 'short' }),
          subLabel: d.getFullYear().toString(),
          revenue: monthRev,
        });
      }
    }

    const maxRevenue = Math.max(...result.map((d) => d.revenue), 1000);
    return result.map((d) => ({
      ...d,
      heightPercentage: Math.max(8, Math.round((d.revenue / maxRevenue) * 100)),
    }));
  }, [payments, timeFilter]);

  const topSellingItems = useMemo(() => {
    const counts: Record<string, number> = {};
    cartItems
      .filter((c) => ['ordered', 'served'].includes(c.status))
      .forEach((c) => {
        counts[c.item_id] = (counts[c.item_id] || 0) + (c.quantity || 1);
      });

    const items = Object.entries(counts)
      .map(([itemId, qty]) => {
        const menu = menuItems.find((m) => m.id === itemId);
        if (!menu) return null;
        const itemRevenue = qty * menu.price * USD_TO_LKR;
        return {
          id: itemId,
          name: menu.name,
          imageUrl: menu.imageUrl || 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=150&q=80',
          quantity: qty,
          revenue: itemRevenue,
        };
      })
      .filter(Boolean) as Array<{ id: string; name: string; imageUrl: string; quantity: number; revenue: number }>;

    const sorted = items.sort((a, b) => b.quantity - a.quantity).slice(0, 4);
    const maxQty = sorted.length > 0 ? sorted[0].quantity : 1;
    return sorted.map((item) => ({
      ...item,
      percentage: Math.round((item.quantity / maxQty) * 100),
    }));
  }, [cartItems, menuItems]);

  const recentTransactions = useMemo(() => {
    const sorted = [...payments]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 5);

    return sorted.map((p, idx) => {
      const date = new Date(p.created_at);
      const timeStr = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
      const dateStr = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return {
        id: `TXN-${p.session_id.slice(0, 4).toUpperCase()}-${idx}`,
        time: `${dateStr} · ${timeStr}`,
        amount: Number(p.amount) * USD_TO_LKR,
        status: 'Completed',
      };
    });
  }, [payments]);

  const filterOptions: { key: FilterType; label: string; icon: React.ReactNode }[] = [
    { key: 'daily', label: 'Today', icon: <Clock className="w-3 h-3" /> },
    { key: 'weekly', label: 'Weekly', icon: <CalendarRange className="w-3 h-3" /> },
    { key: 'monthly', label: '6-Month', icon: <BarChart2 className="w-3 h-3" /> },
  ];

  return (
    <div className="space-y-6 font-sans">
      
      {/* ── Time Filter Segmented Control ── */}
      <div className="flex items-center gap-1 bg-gray-100/70 dark:bg-neutral-900/60 p-1 rounded-xl w-fit border border-gray-200/50 dark:border-neutral-800/50 select-none">
        {filterOptions.map(({ key, label, icon }) => (
          <button
            key={key}
            onClick={() => setTimeFilter(key)}
            className={`h-8 px-4 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-all duration-150
              ${timeFilter === key
                ? 'bg-white dark:bg-neutral-800 text-gray-900 dark:text-white shadow-sm border border-gray-200/60 dark:border-neutral-700/60'
                : 'text-gray-500 hover:text-gray-700 dark:text-neutral-500 dark:hover:text-neutral-300'
              }
            `}
          >
            <span className={timeFilter === key ? 'text-gray-500 dark:text-neutral-400' : 'text-gray-400 dark:text-neutral-600'}>{icon}</span>
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* ── Metrics Cards Row ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Revenue */}
        <div className="bg-white dark:bg-neutral-900/30 border border-gray-100 dark:border-neutral-800/60 rounded-2xl p-5 flex flex-col justify-between gap-3 hover:border-gray-200 dark:hover:border-neutral-700/60 transition-colors group">
          <div className="flex items-start justify-between">
            <span className="text-[10px] font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-[0.1em]">
              {metrics.label} Revenue
            </span>
            <div className="w-7 h-7 rounded-lg bg-gray-100 dark:bg-neutral-800 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5 text-gray-400 dark:text-neutral-500" />
            </div>
          </div>
          <div>
            <p className="text-[22px] font-black text-gray-900 dark:text-white tracking-tight leading-none">
              {formatCurrency(metrics.revenue)}
            </p>
            <div className="flex items-center gap-1 mt-2">
              <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-500">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live sync
              </span>
            </div>
          </div>
        </div>

        {/* Orders */}
        <div className="bg-white dark:bg-neutral-900/30 border border-gray-100 dark:border-neutral-800/60 rounded-2xl p-5 flex flex-col justify-between gap-3 hover:border-gray-200 dark:hover:border-neutral-700/60 transition-colors group">
          <div className="flex items-start justify-between">
            <span className="text-[10px] font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-[0.1em]">
              {metrics.label} Orders
            </span>
            <div className="w-7 h-7 rounded-lg bg-gray-100 dark:bg-neutral-800 flex items-center justify-center">
              <ShoppingBag className="w-3.5 h-3.5 text-gray-400 dark:text-neutral-500" />
            </div>
          </div>
          <div>
            <p className="text-[22px] font-black text-gray-900 dark:text-white tracking-tight leading-none">
              {metrics.orders} <span className="text-base font-semibold text-gray-400 dark:text-neutral-500">tickets</span>
            </p>
            <p className="text-[10px] text-gray-400 dark:text-neutral-500 mt-2 font-sans">
              Avg: <span className="font-bold text-gray-600 dark:text-neutral-400">{formatCurrency(metrics.avgOrderValue)}</span>
            </p>
          </div>
        </div>

        {/* Dining Occupancy */}
        <div className="bg-white dark:bg-neutral-900/30 border border-gray-100 dark:border-neutral-800/60 rounded-2xl p-5 flex flex-col justify-between gap-3 hover:border-gray-200 dark:hover:border-neutral-700/60 transition-colors group">
          <div className="flex items-start justify-between">
            <span className="text-[10px] font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-[0.1em]">
              Dining Occupancy
            </span>
            <div className="w-7 h-7 rounded-lg bg-gray-100 dark:bg-neutral-800 flex items-center justify-center">
              <Users className="w-3.5 h-3.5 text-gray-400 dark:text-neutral-500" />
            </div>
          </div>
          <div>
            <p className="text-[22px] font-black text-gray-900 dark:text-white tracking-tight leading-none">
              {occupiedTablesCount}<span className="text-base font-semibold text-gray-400 dark:text-neutral-500"> / {totalTablesCount}</span>
            </p>
            <p className="text-[10px] text-gray-400 dark:text-neutral-500 mt-2">
              {occupiedTablesCount > 0 ? (
                <span className="flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  Tables in service
                </span>
              ) : 'All tables available'}
            </p>
          </div>
        </div>

        {/* Kitchen */}
        <div className="bg-white dark:bg-neutral-900/30 border border-gray-100 dark:border-neutral-800/60 rounded-2xl p-5 flex flex-col justify-between gap-3 hover:border-gray-200 dark:hover:border-neutral-700/60 transition-colors group">
          <div className="flex items-start justify-between">
            <span className="text-[10px] font-bold text-gray-400 dark:text-neutral-500 uppercase tracking-[0.1em]">
              Kitchen Queue
            </span>
            <div className="w-7 h-7 rounded-lg bg-gray-100 dark:bg-neutral-800 flex items-center justify-center">
              <BarChart2 className="w-3.5 h-3.5 text-gray-400 dark:text-neutral-500" />
            </div>
          </div>
          <div>
            <p className="text-[22px] font-black text-gray-900 dark:text-white tracking-tight leading-none">
              {activePrepCount} <span className="text-base font-semibold text-gray-400 dark:text-neutral-500">KOTs</span>
            </p>
            <p className="text-[10px] text-gray-400 dark:text-neutral-500 mt-2">
              Pending or cooking batches
            </p>
          </div>
        </div>

      </div>

      {/* ── Chart & Top Dishes ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* Chart Panel */}
        <div className="bg-white dark:bg-neutral-900/30 border border-gray-100 dark:border-neutral-800/60 rounded-2xl p-6 lg:col-span-2 flex flex-col min-h-[360px] relative overflow-hidden">
          {/* Subtle ambient glow */}
          <div className="absolute top-0 right-0 w-64 h-64 rounded-full bg-primary/[0.03] filter blur-[80px] pointer-events-none" />

          <div className="flex items-start justify-between mb-5 z-10">
            <div>
              <h3 className="font-sans font-black text-[13px] text-gray-900 dark:text-white tracking-tight">
                Revenue Analysis
              </h3>
              <p className="text-[10px] text-gray-400 dark:text-neutral-500 mt-0.5">
                {timeFilter === 'daily' ? 'Hourly breakdown' : timeFilter === 'weekly' ? 'Last 7 days' : 'Last 6 months'}
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[10px] bg-gray-50 dark:bg-neutral-900 text-gray-500 dark:text-neutral-400 border border-gray-200/60 dark:border-neutral-800 px-2.5 py-1.5 rounded-lg font-semibold select-none">
              <TrendingUp className="w-3 h-3" />
              <span className="capitalize">{timeFilter}</span>
            </div>
          </div>

          <div className="flex-grow min-h-[220px] select-none z-10">
            {!isMounted ? (
              <div className="w-full h-full flex items-center justify-center">
                <span className="text-[11px] text-gray-400 dark:text-neutral-500 animate-pulse">Loading chart data...</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0.0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid 
                    strokeDasharray="2 4" 
                    vertical={false} 
                    stroke="currentColor" 
                    className="text-gray-100 dark:text-neutral-800"
                    opacity={1}
                  />
                  <XAxis 
                    dataKey="label" 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'currentColor', fontSize: 10, fontWeight: 600, className: 'text-gray-400 dark:text-neutral-600' }}
                    dy={8}
                  />
                  <YAxis 
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: 'currentColor', fontSize: 10, fontWeight: 600 }}
                    tickFormatter={(val) => {
                      if (val >= 1000000) return `${(val / 1000000).toFixed(1)}M`;
                      if (val >= 1000) return `${(val / 1000).toFixed(0)}k`;
                      return val.toString();
                    }}
                    dx={-3}
                  />
                  <Tooltip 
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0].payload;
                        return (
                          <div className="bg-gray-950 dark:bg-white text-white dark:text-gray-950 text-[11px] font-sans py-2.5 px-3.5 rounded-xl shadow-2xl border border-neutral-800 dark:border-neutral-200">
                            <div className="text-[9px] text-neutral-400 dark:text-neutral-500 uppercase tracking-widest font-bold mb-1">
                              {timeFilter === 'daily' ? `${data.label} – ${data.subLabel}` : `${data.label} (Rs. {data.subLabel})`}
                            </div>
                            <div className="text-primary font-black">{formatCurrency(data.revenue)}</div>
                          </div>
                        );
                      }
                      return null;
                    }}
                    cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 1, strokeDasharray: '3 3', opacity: 0.5 }} 
                  />
                  <Area 
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={2}
                    fillOpacity={1} 
                    fill="url(#colorRevenue)" 
                    activeDot={{ r: 5, strokeWidth: 2, stroke: '#ffffff', fill: 'hsl(var(--primary))' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Top Selling Dishes */}
        <div className="bg-white dark:bg-neutral-900/30 border border-gray-100 dark:border-neutral-800/60 rounded-2xl p-6 flex flex-col min-h-[360px]">
          <div className="mb-5">
            <h3 className="font-sans font-black text-[13px] text-gray-900 dark:text-white tracking-tight">
              Top Selling
            </h3>
            <p className="text-[10px] text-gray-400 dark:text-neutral-500 mt-0.5">
              Ranked by order volume
            </p>
          </div>

          <div className="flex-1 flex flex-col gap-3">
            {topSellingItems.length > 0 ? (
              topSellingItems.map((item, rank) => (
                <div key={item.id} className="flex items-center gap-3 group/item">
                  <span className="text-[10px] font-black text-gray-300 dark:text-neutral-700 w-4 text-center shrink-0 select-none">
                    {rank + 1}
                  </span>
                  <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0 border border-gray-100 dark:border-neutral-800 bg-gray-50 dark:bg-neutral-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-grow min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-bold text-gray-800 dark:text-neutral-200 truncate">{item.name}</span>
                      <span className="text-[10px] font-black text-gray-500 dark:text-neutral-400 shrink-0 font-mono">{item.quantity}×</span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1 h-1 bg-gray-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                        <div
                          style={{ width: `${item.percentage}%` }}
                          className="h-full rounded-full bg-gray-300 dark:bg-neutral-600 transition-all duration-500"
                        />
                      </div>
                      <span className="text-[9px] text-gray-400 dark:text-neutral-600 shrink-0 font-mono">{formatCurrency(item.revenue)}</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center gap-2.5 select-none py-8">
                <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-neutral-800 flex items-center justify-center border border-gray-100 dark:border-neutral-800">
                  <ShoppingBag className="w-4.5 h-4.5 text-gray-300 dark:text-neutral-600 stroke-[1.5]" />
                </div>
                <div>
                  <p className="text-[11px] font-bold text-gray-400 dark:text-neutral-500">No sales yet</p>
                  <p className="text-[10px] text-gray-300 dark:text-neutral-600 mt-0.5">Orders will appear here after checkout</p>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* ── Recent Transactions Table ── */}
      <div className="bg-white dark:bg-neutral-900/30 border border-gray-100 dark:border-neutral-800/60 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-neutral-800/60">
          <div>
            <h3 className="font-sans font-black text-[13px] text-gray-900 dark:text-white tracking-tight">
              Recent Billing Records
            </h3>
            <p className="text-[10px] text-gray-400 dark:text-neutral-500 mt-0.5">
              Latest payment events captured on-site
            </p>
          </div>
          <button className="text-[10px] font-bold bg-gray-50 hover:bg-gray-100 border border-gray-200/60 text-gray-500 hover:text-gray-700 px-3 py-1.5 rounded-lg flex items-center gap-1.5 select-none transition-colors dark:bg-neutral-900 dark:border-neutral-800 dark:text-neutral-500 dark:hover:text-neutral-300 cursor-pointer">
            <span>View All</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-100 dark:border-neutral-800/60">
                <th className="px-6 py-3 text-[9px] font-black text-gray-400 dark:text-neutral-600 uppercase tracking-[0.12em]">Transaction</th>
                <th className="px-6 py-3 text-[9px] font-black text-gray-400 dark:text-neutral-600 uppercase tracking-[0.12em]">Timestamp</th>
                <th className="px-6 py-3 text-[9px] font-black text-gray-400 dark:text-neutral-600 uppercase tracking-[0.12em] text-right">Amount</th>
                <th className="px-6 py-3 text-[9px] font-black text-gray-400 dark:text-neutral-600 uppercase tracking-[0.12em]">Status</th>
              </tr>
            </thead>
            <tbody>
              {recentTransactions.length > 0 ? (
                recentTransactions.map((txn) => (
                  <tr key={txn.id} className="border-b border-gray-50 dark:border-neutral-800/30 last:border-0 hover:bg-gray-50/50 dark:hover:bg-neutral-800/20 transition-colors group">
                    <td className="px-6 py-3.5 font-mono text-[11px] font-bold text-gray-900 dark:text-white group-hover:text-primary transition-colors">
                      {txn.id}
                    </td>
                    <td className="px-6 py-3.5 text-[11px] text-gray-400 dark:text-neutral-500">
                      {txn.time}
                    </td>
                    <td className="px-6 py-3.5 text-[11px] font-bold text-gray-900 dark:text-neutral-100 text-right font-mono">
                      {formatCurrency(txn.amount)}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-[9px] font-bold text-emerald-600 dark:text-emerald-500 uppercase tracking-wider">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        {txn.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-gray-400 dark:text-neutral-600 select-none text-[11px]">
                    No payment history logged yet.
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
