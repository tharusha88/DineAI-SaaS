'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '@/utils/supabase/client';
import {
    Search,
    BookOpen,
    Check,
    X,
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
    DollarSign,
    Clock,
    CheckCircle2,
    Loader2,
    Coffee
} from 'lucide-react';

interface TableRecord {
    id: string;
    table_number: string;
    status: string;
    assigned_waiter_id?: string | null;
}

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

export default function WaiterTablesPage() {
    const pathname = usePathname();
    const [tables, setTables] = useState<TableRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [currentWaiter, setCurrentWaiter] = useState<any>(null);
    const [updatingTableId, setUpdatingTableId] = useState<string | null>(null);

    // Fetch active waiter session
    useEffect(() => {
        const fetchWaiterSession = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                setCurrentWaiter(user);
            } catch (err) {
                console.error("Failed to load waiter session:", err);
            }
        };
        fetchWaiterSession();
    }, []);

    // Function to load all tables dynamically
    const fetchTables = async () => {
        try {
            const { data, error } = await supabase
                .from('tables')
                .select('id, table_number, status, assigned_waiter_id')
                .order('table_number', { ascending: true });

            if (error) throw error;
            if (data) {
                setTables(data as TableRecord[]);
            }
        } catch (err: any) {
            console.error("Failed to load tables:", err);
            setErrorMsg(err.message || "Failed to load tables from database.");
        } finally {
            setLoading(false);
        }
    };

    // Load tables on mount and subscribe to real-time changes
    useEffect(() => {
        fetchTables();

        const channel = supabase
            .channel(`realtime_tables_visualizer_${Math.random().toString(36).substring(7)}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'tables' },
                () => {
                    fetchTables();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const handleClearTable = async (tableId: string, tableNumber: string) => {
        setUpdatingTableId(tableId);
        setErrorMsg(null);
        setSuccessMsg(null);

        try {
            const { error } = await supabase
                .from('tables')
                .update({ status: 'vacant' })
                .eq('id', tableId);

            if (error) throw error;

            setSuccessMsg(`Table ${tableNumber} cleared and set to Vacant / Ready!`);
            // Update local view state instantly
            setTables((prev) =>
                prev.map((t) => (t.id === tableId ? { ...t, status: 'vacant' } : t))
            );
        } catch (err: any) {
            console.error("Failed to clear table:", err);
            setErrorMsg(err.message || "Failed to reset table status.");
        } finally {
            setUpdatingTableId(null);
        }
    };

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

            {/* Main Content Panel: Table Visualizer Grid */}
            <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
                <main className="flex-1 p-4 md:p-8 overflow-y-auto relative z-10 flex flex-col min-h-0">
                    {/* Top Utility Header Bar */}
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
                                Live dining room monitor and payment assistance.
                            </p>
                        </div>

                        {/* Waiter profile */}
                        <div className="flex items-center gap-2.5 select-none">
                            <div className="flex flex-col items-end hidden sm:flex">
                                <span className="text-[10px] font-bold text-slate-200">
                                    {currentWaiter?.user_metadata?.display_name || currentWaiter?.email || 'Staff Waiter'}
                                </span>
                                <span className="text-[8px] text-slate-500 font-semibold tracking-wider uppercase">
                                    Active Visualizer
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

                    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pb-4 space-y-6">
                        {/* Title Row */}
                        <div className="flex items-center gap-3 mb-2 shrink-0">
                            <Grid className="w-6 h-6 text-[#dfa547]" />
                            <h2 className="text-xl font-bold tracking-wider uppercase font-syne text-[#dfa547]">
                                Table Visualizer Grid
                            </h2>
                        </div>

                        {/* Banner Alerts */}
                        {errorMsg && (
                            <div className="bg-red-950/20 border border-red-900/30 text-red-400 px-4 py-3 rounded-xl flex items-center gap-3 text-xs shadow-lg shrink-0">
                                <ShieldAlert className="w-5 h-5 text-red-500 shrink-0" />
                                <div className="flex-1 font-medium">{errorMsg}</div>
                                <button onClick={() => setErrorMsg(null)} className="text-slate-500 hover:text-slate-300">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        )}

                        {successMsg && (
                            <div className="bg-emerald-950/20 border border-emerald-900/30 text-emerald-400 px-4 py-3 rounded-xl flex items-center gap-3 text-xs shadow-lg shrink-0">
                                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                                <div className="flex-1 font-medium">{successMsg}</div>
                                <button onClick={() => setSuccessMsg(null)} className="text-slate-500 hover:text-slate-300">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        )}

                        {/* Table Layout Grid Panel */}
                        {loading ? (
                            <div className="flex-1 flex flex-col items-center justify-center py-20">
                                <Loader2 className="w-8 h-8 text-[#dfa547] animate-spin mb-4" />
                                <p className="text-slate-400 font-sans text-sm font-medium">
                                    Loading dining floor tables map...
                                </p>
                            </div>
                        ) : tables.length === 0 ? (
                            <div className="flex-grow flex flex-col items-center justify-center text-center p-8 bg-[#181f25] border border-slate-800/80 rounded-2xl">
                                <Coffee className="w-12 h-12 text-slate-600 mb-3" />
                                <h3 className="text-base font-bold text-slate-300">No tables configured</h3>
                                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                                    It looks like there are no tables defined in the tables table.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                                {tables.map((table) => {
                                    const isBillRequested = table.status === 'bill_requested';
                                    const isOccupied = table.status === 'occupied';
                                    const isAvailable = table.status === 'vacant';

                                    let cardStyle = "bg-[#181f25] border border-slate-800/80";
                                    let statusLabel = "Unknown";
                                    let statusColorClass = "text-slate-400 bg-slate-500/10 border-slate-500/20";
                                    let glowIndicator = null;

                                    if (isAvailable) {
                                        cardStyle = "bg-[#181f25] border border-emerald-900/30 hover:border-emerald-800/50 shadow-[0_0_15px_rgba(16,185,129,0.02)]";
                                        statusLabel = "Vacant / Ready";
                                        statusColorClass = "text-emerald-400 bg-emerald-500/10 border-emerald-500/20";
                                        glowIndicator = <span className="absolute top-4 right-4 flex h-2.5 w-2.5">
                                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                                        </span>;
                                    } else if (isOccupied) {
                                        cardStyle = "bg-[#181f25] border border-blue-900/30 hover:border-blue-800/50";
                                        statusLabel = "Guests Dining";
                                        statusColorClass = "text-blue-400 bg-blue-500/10 border-blue-500/20";
                                        glowIndicator = <span className="absolute top-4 right-4 flex h-2.5 w-2.5">
                                            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-blue-500"></span>
                                        </span>;
                                    } else if (isBillRequested) {
                                        cardStyle = "bg-[#1d1b18] border-2 border-amber-600/80 shadow-[0_0_20px_rgba(217,119,6,0.15)] animate-pulse";
                                        statusLabel = "Bill Requested!";
                                        statusColorClass = "text-amber-400 bg-amber-500/15 border-amber-500/30 font-extrabold uppercase animate-bounce";
                                        glowIndicator = <span className="absolute top-4 right-4 flex h-3 w-3">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                                        </span>;
                                    }

                                    return (
                                        <div
                                            key={table.id}
                                            className={`${cardStyle} rounded-2xl p-6 relative flex flex-col justify-between transition-all duration-300 min-h-[180px] overflow-hidden`}
                                        >
                                            {glowIndicator}

                                            <div>
                                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
                                                    Station
                                                </span>
                                                <h3 className="text-2xl font-black text-slate-100 font-sans tracking-tight mb-3">
                                                    Table {table.table_number}
                                                </h3>

                                                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] tracking-wider font-bold border ${statusColorClass}`}>
                                                    {statusLabel}
                                                </span>
                                            </div>

                                            {/* Button Actions */}
                                            {isBillRequested && (
                                                <div className="mt-4 pt-4 border-t border-slate-800/40">
                                                    <button
                                                        onClick={() => handleClearTable(table.id, table.table_number)}
                                                        disabled={updatingTableId === table.id}
                                                        className="w-full bg-[#dfa547] hover:bg-[#f1b453] disabled:opacity-50 text-neutral-950 font-bold py-2.5 px-4 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer select-none transition-all active:scale-[0.98]"
                                                    >
                                                        {updatingTableId === table.id ? (
                                                            <>
                                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                                <span>Clearing...</span>
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Check className="w-3.5 h-3.5 stroke-[3]" />
                                                                <span>Clear Table & Reset</span>
                                                            </>
                                                        )}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </div>
    );
}
