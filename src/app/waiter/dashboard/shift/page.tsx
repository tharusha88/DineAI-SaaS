'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { supabase } from '@/utils/supabase/client';
import {
    Calendar,
    Clock,
    Play,
    Square,
    CheckCircle2,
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
    BookOpen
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

const weeklyRoster = [
    { day: 'Monday', date: '2026-07-06', type: 'Morning Shift', timings: '08:00 AM - 04:00 PM', status: 'Completed' },
    { day: 'Tuesday (Today)', date: '2026-07-07', type: 'Morning Shift', timings: '08:00 AM - 04:00 PM', status: 'Scheduled' },
    { day: 'Wednesday', date: '2026-07-08', type: 'Evening Shift', timings: '04:00 PM - 12:00 AM', status: 'Scheduled' },
    { day: 'Thursday', date: '2026-07-09', type: 'Day Off', timings: 'N/A', status: 'Rest Day' },
    { day: 'Friday', date: '2026-07-10', type: 'Morning Shift', timings: '08:00 AM - 04:00 PM', status: 'Scheduled' },
    { day: 'Saturday', date: '2026-07-11', type: 'Weekend Double', timings: '10:00 AM - 10:00 PM', status: 'Scheduled' },
    { day: 'Sunday', date: '2026-07-12', type: 'Day Off', timings: 'N/A', status: 'Rest Day' },
];

export default function WaiterShiftPage() {
    const pathname = usePathname();
    const [currentTime, setCurrentTime] = useState<string>('');
    const [currentDate, setCurrentDate] = useState<string>('');
    const [isClockedIn, setIsClockedIn] = useState(false);
    const [clockInTime, setClockInTime] = useState<string | null>(null);
    const [clockOutTime, setClockOutTime] = useState<string | null>(null);
    const [loadingShiftAction, setLoadingShiftAction] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [currentWaiter, setCurrentWaiter] = useState<any>(null);
    const [todayShift, setTodayShift] = useState<any | null>(null);

    // Live clock ticking mechanism
    useEffect(() => {
        const updateClock = () => {
            const now = new Date();
            setCurrentTime(now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }));
            setCurrentDate(now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }));
        };
        updateClock();
        const interval = setInterval(updateClock, 1000);
        return () => clearInterval(interval);
    }, []);

    // Load active staff session and query today's shift row
    useEffect(() => {
        const fetchTodayShift = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                setCurrentWaiter(user);

                if (user) {
                    const now = new Date();
                    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0).toISOString();
                    const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).toISOString();

                    const { data: shiftData, error } = await supabase
                        .from('waiter_shifts')
                        .select('*')
                        .eq('waiter_id', user.id)
                        .gte('created_at', startOfDay)
                        .lte('created_at', endOfDay)
                        .maybeSingle();

                    if (error) throw error;

                    if (shiftData) {
                        setTodayShift(shiftData);
                        setClockInTime(shiftData.clock_in);
                        setClockOutTime(shiftData.clock_out);
                        setIsClockedIn(!!shiftData.clock_in && !shiftData.clock_out);
                    }
                }
            } catch (err) {
                console.error("Failed to load today's shift:", err);
            }
        };
        fetchTodayShift();
    }, []);

    const handleClockIn = async () => {
        if (!currentWaiter) {
            setErrorMsg("No active session found. Please log in first.");
            return;
        }

        setLoadingShiftAction(true);
        setErrorMsg(null);
        setSuccessMsg(null);

        const timeStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
        try {
            const { data: shiftData, error } = await supabase
                .from('waiter_shifts')
                .insert({
                    waiter_id: currentWaiter.id,
                    clock_in: timeStr
                })
                .select()
                .single();

            if (error) throw error;

            if (shiftData) {
                setTodayShift(shiftData);
                setIsClockedIn(true);
                setClockInTime(timeStr);
                setSuccessMsg("Clocked In successfully!");
            }
        } catch (err: any) {
            console.error("Database save failed:", err);
            setErrorMsg(err.message || "Failed to clock in.");
        } finally {
            setLoadingShiftAction(false);
        }
    };

    const handleClockOut = async () => {
        if (!currentWaiter || !todayShift?.id) {
            setErrorMsg("No active today's shift row found to clock out.");
            return;
        }

        setLoadingShiftAction(true);
        setErrorMsg(null);
        setSuccessMsg(null);

        const timeStr = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
        try {
            const { data: shiftData, error } = await supabase
                .from('waiter_shifts')
                .update({
                    clock_out: timeStr
                })
                .eq('id', todayShift.id)
                .select()
                .single();

            if (error) throw error;

            if (shiftData) {
                setTodayShift(shiftData);
                setIsClockedIn(false);
                setClockOutTime(timeStr);
                setSuccessMsg("Clocked Out successfully!");
            }
        } catch (err: any) {
            console.error("Database update failed:", err);
            setErrorMsg(err.message || "Failed to clock out.");
        } finally {
            setLoadingShiftAction(false);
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

    const formatTimeDisplay = (val: string | null) => {
        if (!val) return '--:--';
        if (val.includes('AM') || val.includes('PM')) {
            return val;
        }
        try {
            return new Date(val).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
        } catch (e) {
            return val;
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

                    {/* Main Content Panel: Shift Tracker */}
                    <div className="flex-1 flex flex-col min-h-0 overflow-y-auto pb-4 space-y-6">
                        {/* Title Row */}
                        <div className="flex items-center gap-3 mb-2 shrink-0">
                            <Calendar className="w-6 h-6 text-[#dfa547]" />
                            <h2 className="text-xl font-bold tracking-wider uppercase font-syne text-[#dfa547]">
                                Shift & Attendance
                            </h2>
                        </div>

                        {/* Banner Messages */}
                        {errorMsg && (
                            <div className="bg-red-950/20 border border-red-900/30 text-red-400 px-4 py-3 rounded-xl flex items-center gap-3 text-xs shadow-lg shrink-0">
                                <ShieldAlert className="w-5 h-5 text-red-500 shrink-0" />
                                <div className="flex-1 font-medium">{errorMsg}</div>
                            </div>
                        )}

                        {successMsg && (
                            <div className="bg-emerald-950/20 border border-emerald-900/30 text-emerald-400 px-4 py-3 rounded-xl flex items-center gap-3 text-xs shadow-lg shrink-0">
                                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                                <div className="flex-1 font-medium">{successMsg}</div>
                            </div>
                        )}

                        {/* Top Section: Live Clock & Today's Shift Card */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 shrink-0">
                            {/* Live Clock Card */}
                            <div className="bg-[#181f25] border border-slate-800/80 rounded-2xl p-6 flex flex-col justify-center items-center text-center shadow-lg relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-1.5 h-full bg-[#dfa547]" />
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-2">
                                    Current Local Time
                                </span>
                                <h3 className="text-3xl font-black text-slate-100 font-mono tracking-tight">
                                    {currentTime || '--:--:-- --'}
                                </h3>
                                <p className="text-xs text-slate-400 mt-2 font-medium">
                                    {currentDate}
                                </p>
                            </div>

                            {/* Today's Roster Shift Details Card */}
                            <div className="lg:col-span-2 bg-[#181f25] border border-slate-800/80 rounded-2xl p-6 flex flex-col justify-between shadow-lg relative overflow-hidden">
                                <div className="absolute top-0 left-0 w-1.5 h-full bg-[#dfa547]/50" />
                                <div>
                                    <span className="text-[10px] font-bold text-[#dfa547] uppercase tracking-widest block mb-2">
                                        Today's Roster Assignment
                                    </span>
                                    <h3 className="text-lg font-bold text-slate-200">
                                        Morning Shift Station
                                    </h3>
                                    <p className="text-xs text-slate-400 mt-1">
                                        Schedule: 08:00 AM - 04:00 PM • Zone B (Floor Tables 5-12)
                                    </p>
                                </div>

                                <div className="border-t border-slate-800/60 pt-4 mt-4 grid grid-cols-2 gap-4">
                                    <div>
                                        <span className="text-[10px] text-slate-500 uppercase tracking-wider block">
                                            Clock In Registered
                                        </span>
                                        <span className="text-sm font-bold text-slate-350 font-mono">
                                            {formatTimeDisplay(clockInTime)}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="text-[10px] text-slate-500 uppercase tracking-wider block">
                                            Clock Out Registered
                                        </span>
                                        <span className="text-sm font-bold text-slate-350 font-mono">
                                            {formatTimeDisplay(clockOutTime)}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Middle Section: Attendance Punching Action Buttons */}
                        <div className="bg-[#181f25] border border-slate-800/80 rounded-2xl p-6 shadow-lg shrink-0">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-4">
                                Attendance Register & Shift Punching
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* Clock In Button */}
                                <button
                                    onClick={handleClockIn}
                                    disabled={isClockedIn || loadingShiftAction}
                                    className={`flex items-center justify-center gap-3 p-4 rounded-xl border font-bold uppercase tracking-wider text-sm transition-all duration-300 cursor-pointer shadow-md select-none ${isClockedIn
                                            ? 'bg-zinc-900/40 border-zinc-800/60 text-slate-500 cursor-not-allowed'
                                            : 'bg-emerald-950/20 border-emerald-900/45 text-emerald-450 hover:bg-emerald-950/30 hover:border-emerald-800 shadow-emerald-900/10'
                                        }`}
                                >
                                    <span className="relative flex h-3 w-3">
                                        {!isClockedIn && (
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-450 opacity-75"></span>
                                        )}
                                        <span className={`relative inline-flex rounded-full h-3 w-3 ${isClockedIn ? 'bg-zinc-600' : 'bg-emerald-500'}`}></span>
                                    </span>
                                    <Play className="w-4 h-4 shrink-0" />
                                    <span>{loadingShiftAction ? 'Processing...' : isClockedIn ? 'Shift In Active' : 'Clock In'}</span>
                                </button>

                                {/* Clock Out Button */}
                                <button
                                    onClick={handleClockOut}
                                    disabled={!isClockedIn || loadingShiftAction}
                                    className={`flex items-center justify-center gap-3 p-4 rounded-xl border font-bold uppercase tracking-wider text-sm transition-all duration-300 cursor-pointer shadow-md select-none ${!isClockedIn
                                            ? 'bg-zinc-900/40 border-zinc-800/60 text-slate-500 cursor-not-allowed'
                                            : 'bg-rose-950/20 border-rose-900/45 text-rose-450 hover:bg-rose-950/30 hover:border-rose-800 shadow-rose-900/10'
                                        }`}
                                >
                                    <Square className="w-4 h-4 shrink-0" />
                                    <span>{loadingShiftAction ? 'Processing...' : 'Clock Out'}</span>
                                </button>
                            </div>
                        </div>

                        {/* Bottom Section: Weekly Roster Table */}
                        <div className="bg-[#181f25] border border-slate-800/80 rounded-2xl shadow-lg overflow-hidden">
                            <div className="p-6 border-b border-slate-800/80">
                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">
                                    Weekly Shift Schedule (Mon - Sun)
                                </span>
                            </div>

                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse text-sm">
                                    <thead>
                                        <tr className="border-b border-slate-800/60 bg-[#1e2327]/40">
                                            <th className="p-4 font-bold text-slate-400 text-xs uppercase tracking-wider">Day & Date</th>
                                            <th className="p-4 font-bold text-slate-400 text-xs uppercase tracking-wider">Shift Type</th>
                                            <th className="p-4 font-bold text-slate-400 text-xs uppercase tracking-wider">Timings</th>
                                            <th className="p-4 font-bold text-slate-400 text-xs uppercase tracking-wider">Status</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-800/40">
                                        {weeklyRoster.map((roster, idx) => (
                                            <tr key={idx} className="hover:bg-[#1e2327]/30 transition-colors">
                                                <td className="p-4 font-semibold text-slate-200">
                                                    <div className="flex flex-col">
                                                        <span>{roster.day}</span>
                                                        <span className="text-[10px] text-slate-500 font-mono mt-0.5">{roster.date}</span>
                                                    </div>
                                                </td>
                                                <td className="p-4 text-slate-300 font-medium">
                                                    {roster.type}
                                                </td>
                                                <td className="p-4 text-slate-350 font-mono">
                                                    {roster.timings}
                                                </td>
                                                <td className="p-4">
                                                    {roster.status === 'Completed' && (
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-450 bg-emerald-500/10 px-2.5 py-0.5 rounded-lg border border-emerald-500/20 uppercase tracking-wider">
                                                            Completed
                                                        </span>
                                                    )}
                                                    {roster.status === 'Scheduled' && (
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#dfa547] bg-[#dfa547]/10 px-2.5 py-0.5 rounded-lg border border-[#dfa547]/20 uppercase tracking-wider">
                                                            Scheduled
                                                        </span>
                                                    )}
                                                    {roster.status === 'Rest Day' && (
                                                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-450 bg-slate-800 px-2.5 py-0.5 rounded-lg border border-slate-700/45 uppercase tracking-wider">
                                                            Rest Day
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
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
