'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '@/utils/supabase/client';
import {
    DollarSign,
    TrendingUp,
    Utensils,
    ShieldAlert,
    LayoutDashboard,
    Grid,
    ClipboardList,
    Bell,
    Settings,
    HelpCircle,
    Volume2,
    VolumeX,
    LogOut,
    BookOpen,
    Clock
} from 'lucide-react';

const navSections = [
    {
        category: 'CORE NAV',
        items: [
            { label: 'Dashboard', href: '/waiter/dashboard', icon: LayoutDashboard },
            { label: 'Tables', href: '/waiter/dashboard/tables', icon: Grid },
            { label: 'Orders', href: '/waiter/dashboard/orders', icon: ClipboardList },
            { label: 'Digital Menu', href: '/waiter/dashboard/menu', icon: BookOpen },
        ],
    },
    {
        category: 'MY STATION',
        items: [
            { label: 'My Shift', href: '/waiter/dashboard/shift', icon: Clock },
            { label: 'Tips & Earnings', href: '/waiter/dashboard/earnings', icon: DollarSign },
            { label: 'Notifications', href: '/waiter/dashboard/notifications', icon: Bell },
        ],
    },
    {
        category: 'SYSTEM',
        items: [
            { label: 'Settings', href: '/waiter/dashboard/settings', icon: Settings },
            { label: 'Help', href: '/waiter/dashboard/help', icon: HelpCircle },
        ],
    },
];

export default function WaiterEarningsPage() {
    const pathname = usePathname();
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [currentWaiter, setCurrentWaiter] = useState<any>(null);
    const [earningsList, setEarningsList] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // Dynamic stats computation
    const totalTipsToday = earningsList.reduce((sum, item) => sum + Number(item.tipped_amount || 0), 0);
    const ordersServedCount = earningsList.length;
    const basePayRate = 5000; // Rs. 5000 Daily Shift Base

    useEffect(() => {
        let channel: any = null;
        const fetchWaiterSession = async () => {
            try {
                setLoading(true);
                const { data: { user } } = await supabase.auth.getUser();
                setCurrentWaiter(user);

                if (user) {
                    const { data: earningsData, error: earningsError } = await supabase
                        .from('waiter_earnings')
                        .select('id, table_number, bill_total, tipped_amount, created_at')
                        .eq('waiter_id', user.id)
                        .order('created_at', { ascending: false });

                    if (earningsError) throw earningsError;
                    if (earningsData) {
                        setEarningsList(earningsData);
                    }

                    // Subscribe to real-time updates for waiter_earnings
                    channel = supabase
                        .channel(`waiter_earnings_realtime_${user.id}_${Math.random().toString(36).substring(7)}`)
                        .on(
                            'postgres_changes',
                            {
                                event: 'INSERT',
                                schema: 'public',
                                table: 'waiter_earnings',
                                filter: `waiter_id=eq.${user.id}`
                            },
                            (payload: any) => {
                                console.log("Real-time tip received:", payload.new);
                                if (payload.new && payload.new.waiter_id === user.id) {
                                    setEarningsList(prev => {
                                        if (prev.some(item => item.id === payload.new.id)) return prev;
                                        return [payload.new, ...prev];
                                    });
                                }
                            }
                        )
                        .subscribe();
                }
            } catch (err: any) {
                console.error("Failed to load waiter session or earnings:", err);
                setErrorMsg(err.message || "Failed to fetch earnings ledger.");
            } finally {
                setLoading(false);
            }
        };
        fetchWaiterSession();

        return () => {
            if (channel) {
                supabase.removeChannel(channel);
            }
        };
    }, []);

    const handleLogout = async () => {
        try {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;
            window.location.href = '/';
        } catch (err: any) {
            console.error('Error logging out:', err);
            setErrorMsg(err.message);
        }
    };

    const formatPrice = (price: number) => {
        return `Rs. ${price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    };

    const formatTime = (isoString: string) => {
        try {
            return new Date(isoString).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
        } catch (e) {
            return '--:--';
        }
    };

    return (
        <div className="flex min-h-screen bg-[url('/bg-waiter.png')] bg-cover bg-center bg-no-repeat relative text-slate-100 font-sans selection:bg-[#dfa547] selection:text-black z-[99999] w-full overflow-hidden">
            {/* Blending glassmorphic backdrop overlay */}
            <div className="absolute inset-0 bg-[#252b31]/85 backdrop-blur-[4px] -z-10" />

            {/* Left Navigation Sidebar */}
            <aside className="w-64 bg-[#1e2327]/90 backdrop-blur-md border-r border-slate-700/30 flex flex-col p-5 space-y-6 hidden md:flex relative z-20 shrink-0">
                {/* Brand Logo Area */}
                <div className="flex items-center gap-2 px-2 py-4">
                    <span className="text-xl font-black tracking-wider uppercase font-syne text-[#dfa547]">
                        DineAI
                    </span>
                    <span className="text-[9px] bg-slate-800 text-slate-400 font-semibold px-1.5 py-0.5 rounded border border-slate-700/40 tracking-wider">
                        STAFF
                    </span>
                </div>

                {/* Nav Stack */}
                <nav className="flex-1 space-y-4">
                    {navSections.map((section, idx) => (
                        <div key={section.category} className="space-y-1">
                            <p className={`text-[9px] font-black text-slate-500 uppercase tracking-[0.12em] px-2.5 pb-1.5 select-none ${idx > 0 ? 'pt-4' : 'pt-0'}`}>
                                {section.category}
                            </p>
                            {section.items.map((item) => {
                                const IconComponent = item.icon;
                                const isActive = pathname === item.href;
                                return (
                                    <Link
                                        key={item.label}
                                        href={item.href}
                                        className={`flex items-center gap-3 py-2 text-sm transition-colors ${isActive
                                                ? 'border-l-2 border-[#dfa547] pl-2 text-[#dfa547] font-semibold'
                                                : 'text-slate-400 hover:text-slate-100 pl-2.5'
                                            }`}
                                    >
                                        <IconComponent className="w-4 h-4" />
                                        <span>{item.label}</span>
                                    </Link>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                {/* Sound Alert Toggle & Logout at sidebar bottom */}
                <div className="border-t border-slate-700/30 pt-4 space-y-2">
                    <button
                        onClick={() => setSoundEnabled(!soundEnabled)}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs font-bold tracking-wider uppercase transition-all duration-300 shadow-md cursor-pointer select-none ${soundEnabled
                            ? 'bg-zinc-800/60 border-zinc-700/50 text-[#dfa547] hover:bg-zinc-800 hover:border-zinc-600'
                            : 'bg-zinc-900/40 border-zinc-800/60 text-slate-500 hover:bg-zinc-900 hover:text-slate-400'
                            }`}
                    >
                        <div className="flex items-center gap-2">
                            {soundEnabled ? (
                                <Volume2 className="w-4 h-4 animate-pulse text-[#dfa547]" />
                            ) : (
                                <VolumeX className="w-4 h-4 text-slate-500" />
                            )}
                            <span>Chime</span>
                        </div>
                        <span className="text-[10px] opacity-75">{soundEnabled ? 'ON' : 'MUTED'}</span>
                    </button>

                    <button
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border border-zinc-800/60 bg-zinc-900/40 text-slate-400 hover:bg-zinc-800 hover:border-zinc-600 hover:text-slate-100 text-xs font-bold tracking-wider uppercase transition-all duration-300 shadow-md cursor-pointer select-none"
                    >
                        <LogOut className="w-4 h-4" />
                        <span>Logout</span>
                    </button>
                </div>
            </aside>

            {/* Main Content Workspace Panel */}
            <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
                <main className="flex-1 p-4 md:p-8 overflow-y-auto relative z-10 flex flex-col min-h-0">
                    {/* Top Global Actions Utility Bar */}
                    <div className="flex items-center justify-between w-full pb-4 mb-6 border-b border-slate-700/20 shrink-0">
                        <div>
                            <h1 className="text-xs font-bold text-slate-350 tracking-wider uppercase flex items-center gap-2">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                                </span>
                                Waiter Dashboard
                            </h1>
                            <p className="text-[10px] text-slate-400 mt-0.5 leading-none font-medium">
                                Live floor assistance and ready food tracking.
                            </p>
                        </div>

                        {/* Right Side Utilities */}
                        <div className="flex items-center gap-4">
                            {/* Waiter Profile Avatar */}
                            <div className="flex items-center gap-2.5 select-none">
                                <div className="flex flex-col items-end hidden sm:flex">
                                    <span className="text-[10px] font-bold text-slate-200">
                                        {currentWaiter?.user_metadata?.display_name || currentWaiter?.email || 'Staff Waiter'}
                                    </span>
                                    <span className="text-[8px] text-slate-500 font-semibold tracking-wider uppercase">
                                        On Shift
                                    </span>
                                </div>
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={currentWaiter?.user_metadata?.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"}
                                    alt="Waiter Profile"
                                    className="w-8 h-8 rounded-full border border-slate-600/50 object-cover"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Main Content Panel: Tips & Earnings */}
                    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pb-4 space-y-6">
                        {/* Title Row */}
                        <div className="flex items-center gap-3 mb-2 shrink-0">
                            <DollarSign className="w-6 h-6 text-[#dfa547]" />
                            <h2 className="text-xl font-bold tracking-wider uppercase font-syne text-[#dfa547]">
                                Tips & Earnings Ledger
                            </h2>
                        </div>

                        {/* Error Message banner */}
                        {errorMsg && (
                            <div className="bg-red-950/20 border border-red-900/30 text-red-400 px-4 py-3 rounded-xl flex items-center gap-3 text-xs shadow-lg shrink-0">
                                <ShieldAlert className="w-5 h-5 text-red-500 shrink-0" />
                                <div className="flex-1 font-medium">{errorMsg}</div>
                            </div>
                        )}

                        {/* High-Level Metrics Summary Row */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 shrink-0">
                            {/* Card 1: Today's Tips */}
                            <div className="bg-[#181f25] border border-slate-800/80 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
                                <div className="absolute top-0 left-0 w-1.5 h-full bg-[#dfa547]" />
                                <div className="flex justify-between items-start">
                                    <div>
                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                                            Tips Collected Today
                                        </span>
                                        <h3 className="text-2xl font-black text-slate-100 font-sans tracking-tight">
                                            {formatPrice(totalTipsToday)}
                                        </h3>
                                    </div>
                                    <div className="p-2 bg-[#dfa547]/10 rounded-lg text-[#dfa547] border border-[#dfa547]/20">
                                        <DollarSign className="w-5 h-5" />
                                    </div>
                                </div>
                                <div className="text-[10px] text-emerald-450 font-bold flex items-center gap-1 mt-4">
                                    <TrendingUp className="w-3.5 h-3.5" />
                                    <span>Real-time floor tips ledger</span>
                                </div>
                            </div>

                            {/* Card 2: Orders Served */}
                            <div className="bg-[#181f25] border border-slate-800/80 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
                                <div className="absolute top-0 left-0 w-1.5 h-full bg-[#dfa547]/50" />
                                <div className="flex justify-between items-start">
                                    <div>
                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                                            Orders Fully Served
                                        </span>
                                        <h3 className="text-2xl font-black text-slate-100 font-sans tracking-tight">
                                            {ordersServedCount} Orders
                                        </h3>
                                    </div>
                                    <div className="p-2 bg-blue-500/10 rounded-lg text-blue-400 border border-blue-500/20">
                                        <Utensils className="w-5 h-5" />
                                    </div>
                                </div>
                                <p className="text-[10px] text-slate-400 mt-4 font-semibold">
                                    Completed kitchen collection cycles
                                </p>
                            </div>

                            {/* Card 3: Base Pay Rate */}
                            <div className="bg-[#181f25] border border-slate-800/80 rounded-2xl p-5 shadow-lg relative overflow-hidden flex flex-col justify-between">
                                <div className="absolute top-0 left-0 w-1.5 h-full bg-slate-700/40" />
                                <div className="flex justify-between items-start">
                                    <div>
                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                                            Estimated Base Pay
                                        </span>
                                        <h3 className="text-2xl font-black text-slate-100 font-sans tracking-tight">
                                            {formatPrice(basePayRate)}
                                        </h3>
                                    </div>
                                    <div className="p-2 bg-slate-800 rounded-lg text-slate-400 border border-slate-700/40">
                                        <Clock className="w-5 h-5" />
                                    </div>
                                </div>
                                <p className="text-[10px] text-slate-400 mt-4 font-semibold">
                                    Guaranteed daily shift rate
                                </p>
                            </div>
                        </div>

                        {/* Bottom Section: Daily Performance Ledger Table */}
                        <div className="bg-[#181f25] border border-slate-800/80 rounded-2xl shadow-lg overflow-hidden">
                            <div className="p-6 border-b border-slate-800/80">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                                    Daily Active Stations Ledger (Today)
                                </span>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-sm">
                                    <thead>
                                        <tr className="border-b border-slate-800/60 bg-[#1e2327]/40">
                                            <th className="p-4 font-bold text-slate-400 text-xs uppercase tracking-wider">Served Time</th>
                                            <th className="p-4 font-bold text-slate-400 text-xs uppercase tracking-wider">Table Station</th>
                                            <th className="p-4 font-bold text-slate-400 text-xs uppercase tracking-wider">Bill Total</th>
                                            <th className="p-4 font-bold text-slate-400 text-xs uppercase tracking-wider">Tipped Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/40">
                                        {loading ? (
                                            <tr>
                                                <td colSpan={4} className="p-8 text-center text-slate-500 font-medium bg-[#1e2327]/10">
                                                    Fetching earnings ledger...
                                                </td>
                                            </tr>
                                        ) : earningsList.length === 0 ? (
                                            <tr>
                                                <td colSpan={4} className="p-8 text-center text-slate-500 font-medium bg-[#1e2327]/10">
                                                    No tips or earnings registered yet today.
                                                </td>
                                            </tr>
                                        ) : (
                                            earningsList.map((row) => (
                                                <tr key={row.id} className="hover:bg-[#1e2327]/30 transition-colors">
                                                    <td className="p-4 text-slate-350 font-mono">
                                                        {formatTime(row.created_at)}
                                                    </td>
                                                    <td className="p-4 font-bold text-slate-200">
                                                        {row.table_number}
                                                    </td>
                                                    <td className="p-4 text-slate-300 font-mono">
                                                        {formatPrice(row.bill_total)}
                                                    </td>
                                                    <td className="p-4">
                                                        {row.tipped_amount > 0 ? (
                                                            <span className="font-bold text-emerald-400 font-mono">
                                                                +{formatPrice(row.tipped_amount)}
                                                            </span>
                                                        ) : (
                                                            <span className="text-slate-500 font-mono font-medium">
                                                                --
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
