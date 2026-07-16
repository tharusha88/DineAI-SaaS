'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/utils/supabase/client';
import { resolveWaiterCallAction } from '@/app/actions/waiterActions';
import { getCurrentUser, getUserRole } from '@/utils/authHelpers';
import { Bell, Clock, Check, Utensils, ClipboardCheck, Volume2, VolumeX, ShieldAlert, Search, MessageSquare, HelpCircle, LayoutDashboard, Grid, ClipboardList, Settings, User, BookOpen, DollarSign, LogOut } from 'lucide-react';

// Interfaces for our component state
export interface WaiterCall {
    id: string;
    table_number: string;
    status: 'pending' | 'resolved';
    created_at: string;
}

export interface ReadyBatch {
    id: string;
    total_quantity: number;
    status: 'pending' | 'cooking' | 'ready' | 'delivered';
    created_at: string;
    menu_items?: {
        name: string;
    } | null;
    cart_items?: Array<{
        id: string;
        quantity: number;
        sessions?: {
            id: string;
            tables?: {
                table_number: string;
            } | null;
        } | null;
    }> | null;
}

interface WaiterDashboardProps {
    initialCalls: WaiterCall[];
    initialBatches: ReadyBatch[];
}

export function ElapsedTime({ createdAt }: { createdAt: string }) {
    const [elapsed, setElapsed] = useState('');

    useEffect(() => {
        const updateTime = () => {
            const created = new Date(createdAt).getTime();
            const diffMs = Date.now() - created;
            const diffSecs = Math.floor(diffMs / 1000);
            const diffMins = Math.floor(diffSecs / 60);

            if (diffMins === 0) {
                setElapsed(`${diffSecs}s ago`);
            } else if (diffMins < 60) {
                const displaySecs = diffSecs % 60;
                setElapsed(`${diffMins}m ${displaySecs}s ago`);
            } else if (diffMins < 1440) {
                const displayMins = diffMins % 60;
                const displayHours = Math.floor(diffMins / 60);
                setElapsed(`${displayHours}h ${displayMins}m ago`);
            } else {
                const displayDays = Math.floor(diffMins / 1440);
                setElapsed(`${displayDays}d ago`);
            }
        };

        updateTime();
        const timer = setInterval(updateTime, 1000);
        return () => clearInterval(timer);
    }, [createdAt]);

    return (
        <div className="flex items-center gap-1.5 text-zinc-400 font-mono text-xs">
            <Clock className="w-3.5 h-3.5 text-zinc-500" />
            {elapsed}
        </div>
    );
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

export default function WaiterClientDashboard({ initialCalls, initialBatches }: WaiterDashboardProps) {
    const pathname = usePathname();
    const router = useRouter();
    const [activeCalls, setActiveCalls] = useState<WaiterCall[]>(initialCalls);
    const [readyBatches, setReadyBatches] = useState<ReadyBatch[]>(initialBatches);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [authChecked, setAuthChecked] = useState(false);

    // Auth guard — redirect to waiter login if not authenticated
    useEffect(() => {
        let active = true;

        const checkAuth = async () => {
            // 1. Get session (fast localStorage lookup)
            const { data: { session } } = await supabase.auth.getSession();
            if (!active) return;

            if (session?.user) {
                const role = getUserRole(session.user);
                if (role === 'waiter') {
                    setAuthChecked(true);
                    return;
                }
            }

            // 2. Fetch user directly from network fallback
            const { data: { user } } = await supabase.auth.getUser();
            if (!active) return;

            if (user) {
                const role = getUserRole(user);
                if (role === 'waiter') {
                    setAuthChecked(true);
                    return;
                }
            }

            // 3. Listen to auth state transitions
            let resolved = false;
            const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
                if (!active) return;
                if (newSession?.user) {
                    const role = getUserRole(newSession.user);
                    if (role === 'waiter') {
                        resolved = true;
                        setAuthChecked(true);
                        subscription.unsubscribe();
                        return;
                    }
                }
                if (event === 'INITIAL_SESSION' && !newSession) {
                    resolved = true;
                    router.replace('/waiter/login');
                    subscription.unsubscribe();
                }
            });

            // 4. Fallback timeout to prevent blank screens
            setTimeout(() => {
                if (!active || resolved) return;
                subscription.unsubscribe();
                router.replace('/waiter/login');
            }, 1200);
        };

        checkAuth();

        return () => {
            active = false;
        };
    }, [router]);

    // Ref to store latest soundEnabled state to bypass stale closure issues in subscriptions and intervals
    const soundEnabledRef = useRef(soundEnabled);
    useEffect(() => {
        soundEnabledRef.current = soundEnabled;
    }, [soundEnabled]);

    const [currentWaiter, setCurrentWaiter] = useState<any>(null);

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

    // Refs for tracking previous sizes to trigger audio notifications
    const prevCallsCountRef = useRef(initialCalls.length);
    const prevBatchesCountRef = useRef(initialBatches.length);

    // Synthesize notification chime with fallback
    const playNotificationSound = () => {
        if (!soundEnabledRef.current) return;
        try {
            const audio = new Audio('/sounds/notification.mp3');
            audio.volume = 0.3;
            audio.play().catch(() => {
                synthesizeChime();
            });
        } catch (err) {
            synthesizeChime();
        }
    };

    const synthesizeChime = () => {
        if (!soundEnabledRef.current) return;
        try {
            const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
            if (!AudioContext) return;
            const audioCtx = new AudioContext();

            const playNote = (timeOffset: number, frequency: number, duration: number, volume: number) => {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(frequency, audioCtx.currentTime + timeOffset);
                gain.gain.setValueAtTime(volume, audioCtx.currentTime + timeOffset);
                gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + timeOffset + duration);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(audioCtx.currentTime + timeOffset);
                osc.stop(audioCtx.currentTime + timeOffset + duration);
            };

            playNote(0, 880, 0.35, 0.12);
            playNote(0.12, 1109.73, 0.45, 0.12);
        } catch (err) {
            console.warn('Audio Context synthesis blocked or failed:', err);
        }
    };

    // Fetch functions for refreshing data
    const fetchActiveCalls = async (triggerSound = false) => {
        try {
            const { data, error } = await supabase
                .from('waiter_calls')
                .select('*')
                .eq('status', 'pending')
                .order('created_at', { ascending: false });

            if (error) throw error;
            if (data) {
                if (triggerSound && data.length > prevCallsCountRef.current) {
                    playNotificationSound();
                }
                setActiveCalls(data);
                prevCallsCountRef.current = data.length;
            }
        } catch (err: any) {
            console.error('Error fetching active waiter calls:', err);
            setErrorMsg(err.message);
        }
    };

    const fetchReadyBatches = async (triggerSound = false) => {
        try {
            const { data, error } = await supabase
                .from('cooking_batches')
                .select(`
          id,
          total_quantity,
          status,
          created_at,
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
                .eq('status', 'ready')
                .order('created_at', { ascending: true });

            if (error) throw error;
            if (data) {
                const castedData = data as unknown as ReadyBatch[];
                if (triggerSound && castedData.length > prevBatchesCountRef.current) {
                    playNotificationSound();
                }
                setReadyBatches(castedData);
                prevBatchesCountRef.current = castedData.length;
            }
        } catch (err: any) {
            console.error('Error fetching ready batches:', err);
            setErrorMsg(err.message);
        }
    };

    // Fetch data on mount and fallback polling
    useEffect(() => {
        fetchActiveCalls(false);
        fetchReadyBatches(false);

        const interval = setInterval(() => {
            fetchActiveCalls(true);
            fetchReadyBatches(true);
        }, 6000);

        return () => clearInterval(interval);
    }, []);

    // Realtime Subscriptions
    useEffect(() => {
        const callsChannel = supabase
            .channel(`waiter_dashboard_calls_${Math.random().toString(36).substring(7)}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'waiter_calls' },
                async (payload) => {
                    const { eventType, new: newRecord, old: oldRecord } = payload;

                    if (eventType === 'INSERT') {
                        if (newRecord.status === 'pending') {
                            playNotificationSound();
                            setActiveCalls((prev) => {
                                if (prev.some((c) => c.id === newRecord.id)) return prev;
                                const updated = [newRecord as WaiterCall, ...prev];
                                prevCallsCountRef.current = updated.length;
                                return updated;
                            });
                        }
                    } else if (eventType === 'UPDATE') {
                        if (newRecord.status === 'resolved' || newRecord.status === 'attended') {
                            setActiveCalls((prev) => {
                                const updated = prev.filter((c) => c.id !== newRecord.id);
                                prevCallsCountRef.current = updated.length;
                                return updated;
                            });
                        } else if (newRecord.status === 'pending') {
                            playNotificationSound();
                            setActiveCalls((prev) => {
                                const filtered = prev.filter((c) => c.id !== newRecord.id);
                                const updated = [newRecord as WaiterCall, ...filtered];
                                prevCallsCountRef.current = updated.length;
                                return updated;
                            });
                        }
                    } else if (eventType === 'DELETE') {
                        const deletedId = oldRecord?.id;
                        if (deletedId) {
                            setActiveCalls((prev) => {
                                const updated = prev.filter((c) => c.id !== deletedId);
                                prevCallsCountRef.current = updated.length;
                                return updated;
                            });
                        }
                    }
                }
            )
            .subscribe();

        const batchesChannel = supabase
            .channel(`waiter_dashboard_batches_${Math.random().toString(36).substring(7)}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'cooking_batches' },
                async () => {
                    await fetchReadyBatches(true);
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(callsChannel);
            supabase.removeChannel(batchesChannel);
        };
    }, []);

    // Action handlers
    const handleResolveCall = async (callId: string) => {
        if (!currentWaiter?.id) {
            setErrorMsg("Verification failed: Logged-in staff waiter credentials not found.");
            return;
        }

        const callItem = activeCalls.find((c) => c.id === callId);
        const tableNumber = callItem?.table_number;

        setActiveCalls((prev) => {
            const updated = prev.filter((c) => c.id !== callId);
            prevCallsCountRef.current = updated.length;
            return updated;
        });

        try {
            const { error: callError } = await supabase
                .from('waiter_calls')
                .update({
                    status: 'resolved',
                    attended_by: currentWaiter.id
                })
                .eq('id', callId);

            if (callError) throw callError;

            if (tableNumber) {
                const { error: tableError } = await supabase
                    .from('tables')
                    .update({
                        assigned_waiter_id: currentWaiter.id
                    })
                    .eq('table_number', tableNumber);

                if (tableError) {
                    console.warn(`Graceful Warning: Failed to update table assignment for table ${tableNumber}:`, tableError);
                }
            }
        } catch (err: any) {
            console.error('Error resolving waiter call:', err);
            setErrorMsg(err.message);
            fetchActiveCalls(false);
        }
    };

    const handleMarkServed = async (batchId: string) => {
        setReadyBatches((prev) => {
            const updated = prev.filter((b) => b.id !== batchId);
            prevBatchesCountRef.current = updated.length;
            return updated;
        });

        try {
            // 1. Update cooking batch status to 'delivered'
            const { error: batchError } = await supabase
                .from('cooking_batches')
                .update({ status: 'delivered' })
                .eq('id', batchId);

            if (batchError) throw batchError;

            // 2. Update cart_items status to 'served'
            const { error: itemsError } = await supabase
                .from('cart_items')
                .update({ status: 'served' })
                .eq('batch_id', batchId);

            if (itemsError) throw itemsError;
        } catch (err: any) {
            console.error('Error marking batch as served:', err);
            setErrorMsg(err.message);
            fetchReadyBatches(false);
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

    const getTableNumber = (batch: ReadyBatch) => {
        const rawTable = batch.cart_items?.[0]?.sessions?.tables?.table_number;
        if (!rawTable) return 'Table ?';
        return rawTable.startsWith('Table') ? rawTable : `Table ${rawTable}`;
    };

    if (!authChecked) {
        return (
            <div className="min-h-screen bg-[#0a0c0f] flex items-center justify-center">
                <div className="w-5 h-5 rounded-full border-2 border-white/20 border-t-[#dfa547] animate-spin" />
            </div>
        );
    }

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
                            <button className="text-slate-400 hover:text-slate-200 transition-colors hidden sm:block">
                                <Search className="w-4 h-4" />
                            </button>
                            <button className="text-slate-400 hover:text-slate-200 transition-colors relative">
                                <MessageSquare className="w-4 h-4" />
                                <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-[#dfa547]"></span>
                            </button>
                            <button className="text-slate-400 hover:text-slate-200 transition-colors hidden sm:block">
                                <HelpCircle className="w-4 h-4" />
                            </button>
                            <div className="w-px h-5 bg-slate-700/40 hidden sm:block"></div>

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

                    {/* Sound Alert Toggle banner on Mobile (since Sidebar is hidden) */}
                    <div className="md:hidden flex justify-between items-center bg-[#1e2327]/80 backdrop-blur-md border border-slate-700/30 p-3 rounded-xl mb-4 shrink-0">
                        <span className="text-[10px] font-bold text-slate-350 tracking-wider uppercase">Chime Alerts</span>
                        <button
                            onClick={() => setSoundEnabled(!soundEnabled)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold border uppercase transition-colors ${soundEnabled ? 'border-amber-500/30 text-[#dfa547] bg-amber-500/10' : 'border-slate-700 text-slate-500 bg-slate-800/10'
                                }`}
                        >
                            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                            <span>{soundEnabled ? 'ON' : 'MUTED'}</span>
                        </button>
                    </div>

                    {/* Error Message banner */}
                    {errorMsg && (
                        <div className="mb-6 bg-red-950/20 border border-red-900/30 text-red-400 px-4 py-3 rounded-xl flex items-center gap-3 text-xs shadow-lg shrink-0">
                            <ShieldAlert className="w-5 h-5 text-red-500 shrink-0" />
                            <div className="flex-1 font-medium">{errorMsg}</div>
                            <button
                                onClick={() => setErrorMsg(null)}
                                className="text-red-400 hover:text-red-300 font-bold uppercase tracking-wider text-[10px] px-2 py-1 rounded hover:bg-red-950/40"
                            >
                                Dismiss
                            </button>
                        </div>
                    )}

                    {/* Content Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 flex-1 min-h-0 overflow-y-auto md:overflow-hidden pb-4">

                        {/* Live Assistance Queue Column */}
                        <section className="flex flex-col bg-[#2d3339]/80 backdrop-blur-sm rounded-2xl p-5 border border-slate-700/30 shadow-xl h-auto md:h-full min-h-[350px] md:min-h-0 overflow-hidden">
                            <div className="flex items-center justify-between border-b border-slate-700/20 pb-4 mb-4 shrink-0">
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-[#dfa547] animate-pulse"></span>
                                    <h2 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-sans">
                                        Live Assistance Queue
                                    </h2>
                                </div>
                                <span className="text-[#dfa547] font-mono text-xs px-2 py-0.5 rounded bg-[#dfa547]/10 border border-[#dfa547]/20 uppercase font-semibold">
                                    {activeCalls.length} SOS
                                </span>
                            </div>

                            <div className="flex-1 md:overflow-y-auto overflow-visible space-y-3 pr-1 scrollbar-none">
                                <AnimatePresence initial={false}>
                                    {activeCalls.length === 0 ? (
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            className="flex flex-col items-center justify-center text-center py-20 text-slate-500 h-full"
                                        >
                                            <Bell className="w-6 h-6 text-slate-600 mb-3" />
                                            <p className="text-xs font-semibold text-slate-400">All clear</p>
                                            <p className="text-[10px] text-slate-500 mt-1 max-w-[200px]">No active waiter assistance requests.</p>
                                        </motion.div>
                                    ) : (
                                        activeCalls.map((call) => (
                                            <motion.div
                                                key={call.id}
                                                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                                                whileHover={{ scale: 1.01 }}
                                                transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                                                className="bg-[#343a40]/90 border border-slate-700/50 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all hover:bg-[#3d434a] shadow-sm relative overflow-hidden"
                                            >
                                                <div className="flex items-start gap-3 min-w-0">
                                                    <div className="relative shrink-0 flex items-center justify-center w-8 h-8 rounded-lg bg-[#dfa547]/10 text-[#dfa547] border border-[#dfa547]/20 mt-0.5">
                                                        <span className="absolute inline-flex h-full w-full rounded-lg bg-[#dfa547]/10 animate-ping"></span>
                                                        <Bell className="w-4 h-4" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h3 className="text-sm font-bold text-slate-200 leading-tight">
                                                            Table {call.table_number}
                                                        </h3>
                                                        <span className="text-[9px] text-slate-400 font-mono tracking-wider uppercase block mt-1">
                                                            Assistance Request Pending
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 border-slate-700/30 pt-3 md:pt-0 shrink-0">
                                                    <ElapsedTime createdAt={call.created_at} />
                                                    <button
                                                        onClick={() => handleResolveCall(call.id)}
                                                        className="border border-[#dfa547]/50 text-[#dfa547] bg-transparent hover:bg-[#dfa547]/10 text-[10px] uppercase tracking-wider px-3.5 py-1.5 rounded-lg font-medium transition-all w-full md:w-auto text-center cursor-pointer select-none"
                                                    >
                                                        Mark as Attended
                                                    </button>
                                                </div>
                                            </motion.div>
                                        ))
                                    )}
                                </AnimatePresence>
                            </div>
                        </section>

                        {/* Food Pickup Queue Column */}
                        <section className="flex flex-col bg-[#2d3339]/80 backdrop-blur-sm rounded-2xl p-5 border border-slate-700/30 shadow-xl h-auto md:h-full min-h-[350px] md:min-h-0 overflow-hidden">
                            <div className="flex items-center justify-between border-b border-slate-700/20 pb-4 mb-4 shrink-0">
                                <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-[#48bb9c] animate-pulse"></span>
                                    <h2 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-sans">
                                        Food Pickup Queue
                                    </h2>
                                </div>
                                <span className="text-[#48bb9c] font-mono text-xs px-2 py-0.5 rounded bg-[#48bb9c]/10 border border-[#48bb9c]/20 uppercase font-semibold">
                                    {readyBatches.length} Ready
                                </span>
                            </div>

                            <div className="flex-1 md:overflow-y-auto overflow-visible space-y-3 pr-1 scrollbar-none">
                                <AnimatePresence initial={false}>
                                    {readyBatches.length === 0 ? (
                                        <motion.div
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            className="flex flex-col items-center justify-center text-center py-20 text-slate-500 h-full"
                                        >
                                            <Utensils className="w-6 h-6 text-slate-600 mb-3" />
                                            <p className="text-xs font-semibold text-slate-400">All served</p>
                                            <p className="text-[10px] text-slate-500 mt-1 max-w-[200px]">No food batches waiting to be served.</p>
                                        </motion.div>
                                    ) : (
                                        readyBatches.map((batch) => (
                                            <motion.div
                                                key={batch.id}
                                                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                                exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.2 } }}
                                                whileHover={{ scale: 1.01 }}
                                                transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                                                className="bg-[#343a40]/90 border border-slate-700/50 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all hover:bg-[#3d434a] shadow-sm relative overflow-hidden"
                                            >
                                                <div className="flex items-start gap-3 min-w-0">
                                                    <div className="relative shrink-0 flex items-center justify-center w-8 h-8 rounded-lg bg-[#48bb9c]/10 text-[#48bb9c] border border-[#48bb9c]/20 mt-0.5">
                                                        <span className="absolute inline-flex h-full w-full rounded-lg bg-[#48bb9c]/10 animate-ping"></span>
                                                        <Utensils className="w-4 h-4" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <h3 className="text-sm font-bold text-slate-200 leading-tight w-full max-w-[220px] md:max-w-none">
                                                            {batch.menu_items?.name || 'Unknown Item'}
                                                        </h3>
                                                        <span className="text-[9px] text-[#48bb9c] font-mono tracking-wider uppercase block mt-1">
                                                            {getTableNumber(batch)} • Ready
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 border-slate-700/30 pt-3 md:pt-0 shrink-0">
                                                    <div className="flex items-center gap-3">
                                                        <ElapsedTime createdAt={batch.created_at} />
                                                        <div className="bg-[#48bb9c]/10 text-[#48bb9c] font-bold border border-[#48bb9c]/20 px-2 py-0.5 rounded text-xs flex items-center gap-1 shrink-0">
                                                            <span className="text-[9px] font-semibold opacity-60">QTY</span>
                                                            {batch.total_quantity}
                                                        </div>
                                                    </div>

                                                    <button
                                                        onClick={() => handleMarkServed(batch.id)}
                                                        className="border border-[#48bb9c]/50 text-[#48bb9c] bg-transparent hover:bg-[#48bb9c]/10 text-[10px] uppercase tracking-wider px-3.5 py-1.5 rounded-lg font-medium transition-all w-full md:w-auto text-center cursor-pointer select-none"
                                                    >
                                                        Mark as Served
                                                    </button>
                                                </div>
                                            </motion.div>
                                        ))
                                    )}
                                </AnimatePresence>
                            </div>
                        </section>

                    </div>
                </main>
            </div>
        </div>
    );
}
