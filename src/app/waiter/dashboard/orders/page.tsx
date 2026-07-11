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
    UtensilsCrossed,
    ChefHat
} from 'lucide-react';

interface OrderBatch {
    id: string;
    item_id: string;
    total_quantity: number;
    status: string;
    created_at: string;
    menu_items?: {
        name: string;
    } | null;
    cart_items?: Array<{
        sessions?: {
            tables?: {
                table_number: string;
            } | null;
        } | null;
    }> | null;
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

export default function WaiterOrdersPage() {
    const pathname = usePathname();
    const [ordersList, setOrdersList] = useState<OrderBatch[]>([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [currentWaiter, setCurrentWaiter] = useState<any>(null);
    const [updatingBatchId, setUpdatingBatchId] = useState<string | null>(null);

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

    // Function to query all active cooking batches
    const fetchOrders = async () => {
        try {
            const { data, error } = await supabase
                .from('cooking_batches')
                .select(`
                    id,
                    item_id,
                    total_quantity,
                    status,
                    created_at,
                    menu_items (
                        name
                    ),
                    cart_items (
                        sessions (
                            tables (
                                table_number
                            )
                        )
                    )
                `)
                .neq('status', 'served')
                .order('created_at', { ascending: true });

            if (error) throw error;
            if (data) {
                setOrdersList(data as unknown as OrderBatch[]);
            }
        } catch (err: any) {
            console.error("Failed to fetch active orders:", err);
            setErrorMsg(err.message || "Failed to load active orders from database.");
        } finally {
            setLoading(false);
        }
    };

    // Load orders on mount and subscribe to real-time updates
    useEffect(() => {
        fetchOrders();

        const channel = supabase
            .channel(`realtime_orders_tracker_${Math.random().toString(36).substring(7)}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'cooking_batches' },
                () => {
                    fetchOrders();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const handleMarkAsServed = async (batchId: string) => {
        setUpdatingBatchId(batchId);
        setErrorMsg(null);
        setSuccessMsg(null);

        try {
            const { error } = await supabase
                .from('cooking_batches')
                .update({ status: 'served' })
                .eq('id', batchId);

            if (error) throw error;

            setSuccessMsg("Order successfully marked as served!");
            // Update local view state instantly
            setOrdersList((prev) => prev.filter((order) => order.id !== batchId));
        } catch (err: any) {
            console.error("Failed to update status to served:", err);
            setErrorMsg(err.message || "Failed to finalize order status.");
        } finally {
            setUpdatingBatchId(null);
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

    const getTableNumber = (order: OrderBatch) => {
        try {
            const cartItems = order.cart_items;
            if (cartItems && cartItems.length > 0) {
                const tableNum = cartItems[0]?.sessions?.tables?.table_number;
                if (tableNum) {
                    return tableNum.startsWith('Table') ? tableNum : `Table ${tableNum}`;
                }
            }
            return 'Table T01';
        } catch (e) {
            return 'Table T01';
        }
    };

    const getItemName = (order: OrderBatch) => {
        return order.menu_items?.name || 'Unknown Menu Item';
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
                    {/* Top Global Utility Header Bar */}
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
                                Track active dishes and service flow.
                            </p>
                        </div>

                        {/* Waiter profile */}
                        <div className="flex items-center gap-2.5 select-none">
                            <div className="flex flex-col items-end hidden sm:flex">
                                <span className="text-[10px] font-bold text-slate-200">
                                    {currentWaiter?.user_metadata?.display_name || currentWaiter?.email || 'Staff Waiter'}
                                </span>
                                <span className="text-[8px] text-slate-500 font-semibold tracking-wider uppercase">
                                    Active Orders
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
                            <ClipboardList className="w-6 h-6 text-[#dfa547]" />
                            <h2 className="text-xl font-bold tracking-wider uppercase font-syne text-[#dfa547]">
                                Live Orders Tracking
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

                        {/* Orders List Workspace */}
                        {loading ? (
                            <div className="flex-grow flex flex-col items-center justify-center py-20">
                                <Loader2 className="w-8 h-8 text-[#dfa547] animate-spin mb-4" />
                                <p className="text-slate-400 font-sans text-sm font-medium">
                                    Loading active kitchen orders...
                                </p>
                            </div>
                        ) : ordersList.length === 0 ? (
                            <div className="flex-grow flex flex-col items-center justify-center text-center p-8 bg-[#181f25] border border-slate-800/80 rounded-2xl">
                                <UtensilsCrossed className="w-12 h-12 text-slate-600 mb-3" />
                                <h3 className="text-base font-bold text-slate-300">No active orders</h3>
                                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                                    All current guest orders are served and completed.
                                </p>
                            </div>
                        ) : (
                            <div className="max-w-3xl w-full">
                                {ordersList.map((order) => {
                                    const isPending = order.status === 'pending';
                                    const isCooking = order.status === 'cooking' || order.status === 'preparing';
                                    const isReady = order.status === 'ready';

                                    let badgeStyle = "text-slate-400 bg-slate-500/10 border-slate-500/20";
                                    let statusLabel = "Ordered";

                                    if (isPending) {
                                        badgeStyle = "text-amber-400/85 bg-amber-500/5 border-amber-500/15";
                                        statusLabel = "Pending Queue";
                                    } else if (isCooking) {
                                        badgeStyle = "text-amber-400 bg-amber-500/15 border-amber-500/30 animate-pulse font-extrabold";
                                        statusLabel = "In Kitchen";
                                    } else if (isReady) {
                                        badgeStyle = "text-emerald-400 bg-emerald-500/15 border-emerald-500/30 font-black tracking-wide uppercase shadow-[0_0_10px_rgba(16,185,129,0.15)] animate-bounce";
                                        statusLabel = "Food Ready - Pick Up!";
                                    }

                                    return (
                                        <div
                                            key={order.id}
                                            className="bg-[#181f25] border border-slate-800/80 rounded-2xl p-5 mb-4 relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 transition-all duration-300 hover:border-slate-700/80"
                                        >
                                            <div className="flex items-start gap-4">
                                                <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/40 text-[#dfa547] shrink-0">
                                                    <ChefHat className="w-6 h-6" />
                                                </div>
                                                <div>
                                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-0.5">
                                                        {getTableNumber(order)}
                                                    </span>
                                                    <h3 className="text-base font-bold text-slate-200">
                                                        {getItemName(order)}
                                                    </h3>
                                                    <p className="text-xs text-slate-400 mt-1 font-mono">
                                                        Quantity: {order.total_quantity} • Batch ID: {order.id.slice(0, 8)}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3 sm:self-center">
                                                <span className={`inline-flex items-center px-3 py-1.5 rounded-xl text-[10px] tracking-wider font-bold border ${badgeStyle}`}>
                                                    {statusLabel}
                                                </span>

                                                {isReady && (
                                                    <button
                                                        onClick={() => handleMarkAsServed(order.id)}
                                                        disabled={updatingBatchId === order.id}
                                                        className="bg-[#dfa547] hover:bg-[#f1b453] disabled:opacity-50 text-neutral-950 font-bold py-2 px-3.5 rounded-xl text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer select-none transition-all active:scale-[0.98]"
                                                    >
                                                        {updatingBatchId === order.id ? (
                                                            <Loader2 className="w-3 h-3 animate-spin" />
                                                        ) : (
                                                            <Check className="w-3 h-3 stroke-[3]" />
                                                        )}
                                                        <span>Mark as Served</span>
                                                    </button>
                                                )}
                                            </div>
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
