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
    AlertCircle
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

export default function WaiterHelpPage() {
    const pathname = usePathname();
    const [currentWaiter, setCurrentWaiter] = useState<any>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [soundEnabled, setSoundEnabled] = useState(true);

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
                                Technical support and operational documentation guidelines.
                            </p>
                        </div>

                        {/* Waiter profile */}
                        <div className="flex items-center gap-2.5 select-none">
                            <div className="flex flex-col items-end hidden sm:flex">
                                <span className="text-[10px] font-bold text-slate-200">
                                    {currentWaiter?.user_metadata?.display_name || currentWaiter?.email || 'Staff Waiter'}
                                </span>
                                <span className="text-[8px] text-slate-500 font-semibold tracking-wider uppercase">
                                    Support Guide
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

                    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pb-4 space-y-6 max-w-4xl">
                        {/* Header Block */}
                        <div className="shrink-0 mb-2">
                            <span className="text-[10px] font-bold text-[#dfa547] uppercase tracking-[0.2em] block mb-1">
                                Support Center
                            </span>
                            <div className="flex items-center gap-3">
                                <HelpCircle className="w-6 h-6 text-[#dfa547]" />
                                <h2 className="text-xl font-bold tracking-wider uppercase font-syne text-[#dfa547]">
                                    Terminal Help & Guide
                                </h2>
                            </div>
                        </div>

                        {/* Banner Alert message if error */}
                        {errorMsg && (
                            <div className="bg-red-950/20 border border-red-900/30 text-red-400 px-4 py-3 rounded-xl flex items-center gap-3 text-xs shadow-lg shrink-0">
                                <ShieldAlert className="w-5 h-5 text-red-500 shrink-0" />
                                <div className="flex-1 font-medium">{errorMsg}</div>
                            </div>
                        )}

                        {/* FAQ Guide Cards Stack */}
                        <div className="space-y-4">
                            {/* FAQ 1: Floor Assistance */}
                            <div className="bg-[#181f25] border border-slate-800/80 rounded-2xl p-6 shadow-md hover:border-slate-700/80 transition-all duration-300">
                                <div className="flex items-center gap-3 mb-3 text-[#dfa547]">
                                    <BookOpen className="w-5 h-5 shrink-0" />
                                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                                        How to handle Floor Assistance Requests?
                                    </h3>
                                </div>
                                <p className="text-xs text-slate-400 font-medium leading-relaxed">
                                    When a customer requests waiter assistance from their table, active pings flash instantly in the Live Assistance queue. Waiters should attend to the table as soon as possible. Once the service request is resolved, click the <strong className="text-slate-300">"Mark as Attended"</strong> button on the notification row to claim and clear the assistance ping, registering your waiter user ID with the table assignment history.
                                </p>
                            </div>

                            {/* FAQ 2: Kitchen Dispatches */}
                            <div className="bg-[#181f25] border border-slate-800/80 rounded-2xl p-6 shadow-md hover:border-slate-700/80 transition-all duration-300">
                                <div className="flex items-center gap-3 mb-3 text-[#dfa547]">
                                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                                        Serving Kitchen Dispatches
                                    </h3>
                                </div>
                                <p className="text-xs text-slate-400 font-medium leading-relaxed">
                                    When dishes are completed by kitchen chefs, ready dispatches pulse green inside the Food Pickup Queue. Upon delivering the meals directly to the table, waiters must click the <strong className="text-slate-300">"Mark as Served"</strong> button on the order card to switch the database status to <code className="text-[11px] font-bold text-slate-300 bg-slate-900 px-1 py-0.5 rounded border border-slate-800">served</code>. This reliably logs service timestamps for performance analytics.
                                </p>
                            </div>

                            {/* FAQ 3: Tips & Pay */}
                            <div className="bg-[#181f25] border border-slate-800/80 rounded-2xl p-6 shadow-md hover:border-slate-700/80 transition-all duration-300">
                                <div className="flex items-center gap-3 mb-3 text-[#dfa547]">
                                    <DollarSign className="w-5 h-5 shrink-0" />
                                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-200">
                                        How do I track my Tips & Dynamic Pay?
                                    </h3>
                                </div>
                                <p className="text-xs text-slate-400 font-medium leading-relaxed">
                                    Daily tips collected and orders served counts update in real-time inside the Tips & Earnings tab when guests check out. Tipping calculations are dynamically factored across all payment options (Pay Full Bill, Split Equally, Pay My Items). Any custom tip values directly translate to statistical entries in the waiter ledger.
                                </p>
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
