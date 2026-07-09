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
    User,
    Sliders,
    Eye,
    Activity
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

export default function WaiterSettingsPage() {
    const pathname = usePathname();
    const [currentWaiter, setCurrentWaiter] = useState<any>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [soundEnabled, setSoundEnabled] = useState(true);

    // Toggles for preference options
    const [chimeAlerts, setChimeAlerts] = useState(true);
    const [vibrationHaptics, setVibrationHaptics] = useState(true);
    const [layoutVariant, setLayoutVariant] = useState<'grid' | 'list'>('grid');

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

    const handleSavePreferences = () => {
        setSuccessMsg("Preferences saved successfully!");
        setTimeout(() => setSuccessMsg(null), 3000);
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
                                Configure profile and workspace settings.
                            </p>
                        </div>

                        {/* Waiter profile */}
                        <div className="flex items-center gap-2.5 select-none">
                            <div className="flex flex-col items-end hidden sm:flex">
                                <span className="text-[10px] font-bold text-slate-200">
                                    {currentWaiter?.user_metadata?.display_name || currentWaiter?.email || 'Staff Waiter'}
                                </span>
                                <span className="text-[8px] text-slate-500 font-semibold tracking-wider uppercase">
                                    Active Settings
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
                            <Settings className="w-6 h-6 text-[#dfa547]" />
                            <h2 className="text-xl font-bold tracking-wider uppercase font-syne text-[#dfa547]">
                                Profile & Settings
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

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start max-w-4xl w-full">
                            {/* Profile Info Card Column */}
                            <div className="bg-[#181f25] border border-slate-800/85 rounded-3xl p-6 shadow-xl relative overflow-hidden flex flex-col items-center text-center">
                                <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#dfa547]" />

                                <div className="relative mb-4 mt-2">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={currentWaiter?.user_metadata?.avatar_url || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80"}
                                        alt="Waiter Profile"
                                        className="w-20 h-20 rounded-full border-2 border-[#dfa547] object-cover shadow-lg"
                                    />
                                    <div className="absolute bottom-0 right-0 p-1.5 bg-emerald-500 rounded-full border border-neutral-900 shadow-sm animate-pulse" />
                                </div>

                                <h3 className="text-lg font-bold text-slate-100">
                                    {currentWaiter?.user_metadata?.display_name || 'Staff Waiter'}
                                </h3>
                                <p className="text-xs text-slate-450 font-medium mt-0.5">
                                    Senior Wait Staff • Floor Zone B
                                </p>

                                <div className="w-full border-t border-slate-800/60 pt-4 mt-5 space-y-3.5 text-left font-mono">
                                    <div>
                                        <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Email Address</span>
                                        <span className="text-xs font-bold text-slate-350">{currentWaiter?.email || 'N/A'}</span>
                                    </div>
                                    <div>
                                        <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Staff User ID</span>
                                        <span className="text-[11px] font-bold text-slate-400 select-all leading-tight block truncate">{currentWaiter?.id || 'N/A'}</span>
                                    </div>
                                    <div>
                                        <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Active Shift Session</span>
                                        <span className="text-xs font-bold text-slate-350">Morning Zone B</span>
                                    </div>
                                </div>
                            </div>

                            {/* Preferences Controls Column */}
                            <div className="lg:col-span-2 bg-[#181f25] border border-slate-800/85 rounded-3xl p-6 shadow-xl relative overflow-hidden flex flex-col justify-between h-full">
                                <div className="absolute top-0 left-0 right-0 h-1.5 bg-[#dfa547]/50" />

                                <div className="space-y-6">
                                    <div className="flex items-center gap-2">
                                        <Sliders className="w-5 h-5 text-[#dfa547]" />
                                        <h3 className="text-base font-bold text-slate-200">
                                            Workspace Preferences
                                        </h3>
                                    </div>

                                    {/* Preference Rows */}
                                    <div className="space-y-4 pt-2">
                                        {/* Chime alerts */}
                                        <div className="flex items-center justify-between p-4 bg-white/[0.02] border border-slate-800/50 rounded-2xl">
                                            <div className="flex items-center gap-3">
                                                {chimeAlerts ? (
                                                    <Volume2 className="w-5 h-5 text-[#dfa547]" />
                                                ) : (
                                                    <VolumeX className="w-5 h-5 text-slate-500" />
                                                )}
                                                <div>
                                                    <span className="text-sm font-semibold text-slate-250 block">Chime Audio Alerts</span>
                                                    <span className="text-[10px] text-slate-500 leading-none block mt-0.5">Sound notification on new table requests</span>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => setChimeAlerts(!chimeAlerts)}
                                                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${chimeAlerts ? 'bg-[#dfa547]' : 'bg-slate-800'}`}
                                            >
                                                <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${chimeAlerts ? 'translate-x-5' : 'translate-x-0'}`} />
                                            </button>
                                        </div>

                                        {/* Vibration haptics */}
                                        <div className="flex items-center justify-between p-4 bg-white/[0.02] border border-slate-800/50 rounded-2xl">
                                            <div className="flex items-center gap-3">
                                                <Activity className="w-5 h-5 text-[#dfa547]" />
                                                <div>
                                                    <span className="text-sm font-semibold text-slate-250 block">Vibration Haptics</span>
                                                    <span className="text-[10px] text-slate-500 leading-none block mt-0.5">Haptic feedback on alerts</span>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => setVibrationHaptics(!vibrationHaptics)}
                                                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${vibrationHaptics ? 'bg-[#dfa547]' : 'bg-slate-800'}`}
                                            >
                                                <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${vibrationHaptics ? 'translate-x-5' : 'translate-x-0'}`} />
                                            </button>
                                        </div>

                                        {/* Layout Variant shifts */}
                                        <div className="flex items-center justify-between p-4 bg-white/[0.02] border border-slate-800/50 rounded-2xl">
                                            <div className="flex items-center gap-3">
                                                <Eye className="w-5 h-5 text-[#dfa547]" />
                                                <div>
                                                    <span className="text-sm font-semibold text-slate-250 block">Default Grid Layout</span>
                                                    <span className="text-[10px] text-slate-500 leading-none block mt-0.5">Toggle default workspace panel display mode</span>
                                                </div>
                                            </div>
                                            <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-xl gap-1">
                                                <button
                                                    onClick={() => setLayoutVariant('grid')}
                                                    className={`px-3 py-1.5 text-[10px] font-bold uppercase rounded-lg transition-all cursor-pointer ${layoutVariant === 'grid' ? 'bg-[#dfa547] text-neutral-950 shadow-md' : 'text-slate-400 hover:text-slate-100'}`}
                                                >
                                                    Grid
                                                </button>
                                                <button
                                                    onClick={() => setLayoutVariant('list')}
                                                    className={`px-3 py-1.5 text-[10px] font-bold uppercase rounded-lg transition-all cursor-pointer ${layoutVariant === 'list' ? 'bg-[#dfa547] text-neutral-950 shadow-md' : 'text-slate-400 hover:text-slate-100'}`}
                                                >
                                                    List
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-8 pt-4 border-t border-slate-800/60">
                                    <button
                                        onClick={handleSavePreferences}
                                        className="w-full bg-[#dfa547] hover:bg-[#f1b453] text-neutral-950 font-bold py-3 px-6 rounded-xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer select-none transition-all active:scale-[0.98]"
                                    >
                                        <Check className="w-4 h-4 stroke-[3]" />
                                        <span>Save Preferences</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    );
}
