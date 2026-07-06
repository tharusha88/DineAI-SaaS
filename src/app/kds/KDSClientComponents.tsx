'use client';

import { motion, AnimatePresence } from 'framer-motion';
import React, { useState, useEffect, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/utils/supabase/client';
import { startCookingBatch, completeCookingBatch } from '@/app/actions/kitchenActions';

import { resolveWaiterCallAction } from '@/app/actions/waiterActions';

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
      } else {
        const displaySecs = diffSecs % 60;
        setElapsed(`${diffMins}m ${displaySecs}s ago`);
      }
    };

    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, [createdAt]);

  return (
    <div className="flex items-center gap-1.5 text-zinc-400 font-mono text-sm">
      <svg className="w-4 h-4 text-zinc-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      {elapsed}
    </div>
  );
}

export function StartCookingButton({ batchId }: { batchId: string }) {
  const [loading, setLoading] = useState(false);

  const handleStart = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const res = await startCookingBatch(batchId);
      if (!res.success) {
        alert(res.error || 'Failed to start cooking batch');
      }
    } catch (err) {
      console.error(err);
      alert('An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.button
      onClick={handleStart}
      disabled={loading}
      whileHover={loading ? {} : { scale: 1.03, y: -2, boxShadow: "0 0 30px rgba(217,78,43,0.5)" }}
      whileTap={loading ? {} : ({ scale: 0.95, brightness: 0.9 } as any)}
      transition={{ type: "spring", stiffness: 500, damping: 15 }}
      className="w-full relative group overflow-hidden rounded-xl bg-gradient-to-b from-[#E65430] to-[#B83A1B] hover:to-[#A33115] text-[#F7F5F2] font-bold py-4 px-6 uppercase tracking-widest text-xs flex items-center justify-center gap-2 border-t border-white/20 border-x border-white/5 shadow-[0_1px_2px_rgba(0,0,0,0.4),0_4px_12px_rgba(184,58,27,0.2)] hover:shadow-[0_0_25px_rgba(230,84,48,0.45)] transition-all duration-300 ease-out active:scale-[0.97] cursor-pointer select-none disabled:opacity-50"
    >
      <div className="absolute inset-0 w-1/2 h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-12 -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />
      {loading ? (
        <span className="animate-spin rounded-full h-4 w-4 border-2 border-t-transparent border-white"></span>
      ) : null}
      {loading ? 'Starting...' : 'Start Cooking'}
    </motion.button>
  );
}

export function CompleteBatchButton({ batchId, chefId }: { batchId: string; chefId: string | null }) {
  const [loading, setLoading] = useState(false);

  const handleComplete = async () => {
    if (loading) return;
    if (!chefId) {
      alert('Cannot complete batch: no assigned chef found.');
      return;
    }
    setLoading(true);
    try {
      const res = await completeCookingBatch(batchId, chefId);
      if (!res.success) {
        alert(res.error || 'Failed to complete cooking batch');
      }
    } catch (err) {
      console.error(err);
      alert('An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.button
      onClick={handleComplete}
      disabled={loading || !chefId}
      whileHover={loading || !chefId ? {} : { scale: 1.03, y: -2, boxShadow: "0 0 30px rgba(16,185,129,0.5)" }}
      whileTap={loading || !chefId ? {} : ({ scale: 0.95, brightness: 0.9 } as any)}
      transition={{ type: "spring", stiffness: 500, damping: 15 }}
      className="w-full relative group overflow-hidden rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-700 hover:to-emerald-800 text-white font-bold py-4 px-6 uppercase tracking-widest text-xs flex items-center justify-center gap-2 border-t border-white/20 border-x border-white/5 shadow-[0_1px_2px_rgba(0,0,0,0.4),0_4px_12px_rgba(16,185,129,0.2)] hover:shadow-[0_0_25px_rgba(16,185,129,0.45)] transition-all duration-300 ease-out active:scale-[0.97] cursor-pointer select-none disabled:opacity-50"
    >
      <div className="absolute inset-0 w-1/2 h-full bg-gradient-to-r from-transparent via-white/10 to-transparent -skew-x-12 -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]" />
      {loading ? (
        <span className="animate-spin rounded-full h-4 w-4 border-2 border-t-transparent border-white"></span>
      ) : null}
      {loading ? 'Completing...' : 'Mark as Ready'}
    </motion.button>
  );
}

export function KDSRefresher() {
  const router = useRouter();
  const [pendingCount, setPendingCount] = useState<number | null>(null);

  const playSound = () => {
    try {
      console.log("🔔 GENERATING NATIVE KITCHEN BELL TONE...");
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;

      const ctx = new AudioContext();
      const playNote = (timeOffset: number, frequency: number, duration: number) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(frequency, ctx.currentTime + timeOffset);
        gain.gain.setValueAtTime(0.4, ctx.currentTime + timeOffset);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + timeOffset + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(ctx.currentTime + timeOffset);
        osc.stop(ctx.currentTime + timeOffset + duration);
      };

      // Crisp double-chime kitchen bell (Ding-Ding)
      playNote(0, 880, 0.4);
      playNote(0.12, 1109.73, 0.5);
    } catch (err) {
      console.error("Native bell generation failed:", err);
    }
  };

  const pendingCountRef = React.useRef<number | null>(null);

  useEffect(() => {
    pendingCountRef.current = pendingCount;
  }, [pendingCount]);

  // Fetch the latest pending count directly from Supabase to compare
  const checkPendingCount = async (shouldPlaySound = false) => {
    const { count } = await supabase
      .from('cooking_batches')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending');

    const newCount = count || 0;

    if (shouldPlaySound && pendingCountRef.current !== null && newCount > pendingCountRef.current) {
      playSound();
    }

    setPendingCount(newCount);
  };

  // Initial count load and polling fallback
  useEffect(() => {
    checkPendingCount(false);

    const interval = setInterval(async () => {
      await checkPendingCount(true);
      router.refresh();
    }, 5000);

    return () => clearInterval(interval);
  }, [router]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    console.log("🔥 KDS REALTIME COUNTER SUBSCRIPTION INITIALIZING...");

    const channel = supabase
      .channel('custom-insert-channel')
      .on('postgres_changes', { event: '*', table: 'cooking_batches', schema: 'public' }, async (payload) => {
        console.log("📡 REALTIME EVENT CAUGHT, CHECKING COUNTS...");

        // Check the database counts and only play sound if pending count increased
        await checkPendingCount(true);

        // Refresh server layout components
        router.refresh();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [router]);

  return null;
}

export function KDSNotificationCenter() {
  const [activeCalls, setActiveCalls] = useState<any[]>([]);

  // Synthesize notification sound
  const playNotificationSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();

      // Tone 1: High chime
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
      gain1.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
      osc1.start(audioCtx.currentTime);
      osc1.stop(audioCtx.currentTime + 0.35);

      // Tone 2: Harmonious high chime (slightly delayed)
      const osc2 = audioCtx.createOscillator();
      const gain2 = audioCtx.createGain();
      osc2.connect(gain2);
      gain2.connect(audioCtx.destination);
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1046.50, audioCtx.currentTime + 0.12); // C6
      gain2.gain.setValueAtTime(0.15, audioCtx.currentTime + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
      osc2.start(audioCtx.currentTime + 0.12);
      osc2.stop(audioCtx.currentTime + 0.5);
    } catch (err) {
      console.warn('Audio Context sound play blocked by browser autoplay policy:', err);
    }
  };
  // Fetch calls helper
  const fetchCalls = async (playSoundOnNew = false) => {
    try {
      const { data: settings } = await supabase
        .from('restaurant_settings')
        .select('enable_kds_alerts')
        .eq('id', 1)
        .single();

      if (settings && !settings.enable_kds_alerts) {
        setActiveCalls([]);
        return;
      }
    } catch (err) {
      console.warn("Failed to check KDS settings in fetchCalls:", err);
    }

    const { data, error } = await supabase
      .from('waiter_calls')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (!error && data) {
      if (playSoundOnNew) {
        setActiveCalls((prevCalls) => {
          const hasNewCall = data.some((newCall: any) =>
            !prevCalls.some((oldCall: any) => oldCall.id === newCall.id)
          );
          if (hasNewCall) {
            playNotificationSound();
          }
          return data;
        });
      } else {
        setActiveCalls(data);
      }
    }
  };

  // 1. Initial load and polling of active pending waiter calls
  useEffect(() => {
    fetchCalls(false);

    // Set up polling interval as a robust fallback for realtime replication
    const interval = setInterval(() => {
      fetchCalls(true);
    }, 5000);

    return () => clearInterval(interval);
  }, []);
  // 2. Realtime listener
  useEffect(() => {
    const channel = supabase
      .channel('kds_waiter_calls')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'waiter_calls',
        },
        async (payload) => {
          const { eventType, new: newRecord, old: oldRecord } = payload;

          if (eventType === 'INSERT') {
            if (newRecord.status === 'pending') {
              // Fetch settings state dynamically on new event
              const { data: settings } = await supabase
                .from('restaurant_settings')
                .select('enable_kds_alerts')
                .eq('id', 1)
                .single();

              if (settings && settings.enable_kds_alerts) {
                playNotificationSound();
                setActiveCalls((prev) => {
                  if (prev.some((c) => c.id === newRecord.id)) return prev;
                  return [newRecord, ...prev];
                });
              }
            }
          } else if (eventType === 'UPDATE') {
            if (newRecord.status === 'resolved') {
              setActiveCalls((prev) => prev.filter((c) => c.id !== newRecord.id));
            } else if (newRecord.status === 'pending') {
              // Fetch settings state dynamically on new event
              const { data: settings } = await supabase
                .from('restaurant_settings')
                .select('enable_kds_alerts')
                .eq('id', 1)
                .single();

              if (settings && settings.enable_kds_alerts) {
                playNotificationSound();
                setActiveCalls((prev) => {
                  const filtered = prev.filter((c) => c.id !== newRecord.id);
                  return [newRecord, ...filtered];
                });
              }
            }
          } else if (eventType === 'DELETE') {
            const deletedId = oldRecord?.id;
            if (deletedId) {
              setActiveCalls((prev) => prev.filter((c) => c.id !== deletedId));
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleResolve = async (callId: string) => {
    // Optimistic UI update
    setActiveCalls((prev) => prev.filter((c) => c.id !== callId));

    const res = await resolveWaiterCallAction(callId);
    if (!res.success) {
      console.error('Failed to resolve waiter call:', res.error);
    }
  };

  return (
    <div className="fixed top-6 right-6 z-[99999] flex flex-col gap-3.5 max-w-sm w-full pointer-events-none">
      <style>{`
        @keyframes wiggle {
          0%, 100% { transform: rotate(-8deg); }
          50% { transform: rotate(8deg); }
        }
        .animate-wiggle {
          animation: wiggle 0.5s ease-in-out infinite;
        }
      `}</style>
      <AnimatePresence>
        {activeCalls.map((call) => (
          <motion.div
            key={call.id}
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.15 } }}
            whileHover={{ scale: 1.02, borderColor: "rgba(245, 158, 11, 0.5)", boxShadow: "0 10px 35px rgba(245, 158, 11, 0.25)" }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
            className="pointer-events-auto bg-[#111113]/95 border-2 border-amber-500/35 text-[#F7F5F2] p-4.5 rounded-2xl shadow-[0_10px_35px_rgba(245,158,11,0.15)] flex items-start gap-4 backdrop-blur-md"
          >
            {/* Glowing Animated Icon */}
            <div className="relative shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <span className="absolute inline-flex h-full w-full rounded-full bg-amber-400/20 animate-ping"></span>
              <svg
                className="w-5.5 h-5.5 animate-wiggle"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
            </div>

            {/* Details */}
            <div className="flex-grow min-w-0">
              <h4 className="text-[10px] text-amber-500 font-mono font-bold tracking-widest uppercase">
                Assistance Request
              </h4>
              <h3 className="text-[16px] font-bold text-zinc-100 mt-0.5 tracking-tight">
                Table {call.table_number} Needs Help
              </h3>
              <p className="text-[11px] text-zinc-400 mt-1 flex items-center gap-1 leading-none font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                Awaiting assistance
              </p>
            </div>

            {/* Resolve / Check Button */}
            <motion.button
              onClick={() => handleResolve(call.id)}
              whileHover={{ scale: 1.15, rotate: 5, boxShadow: "0 0 15px rgba(245,158,11,0.5)" }}
              whileTap={{ scale: 0.85 }}
              transition={{ type: "spring", stiffness: 500, damping: 15 }}
              className="shrink-0 w-8 h-8 rounded-full bg-amber-500/15 text-amber-400 hover:bg-amber-500 hover:text-black flex items-center justify-center cursor-pointer border border-amber-500/25 select-none focus:outline-none focus:ring-2 focus:ring-amber-500/50"
              title="Mark as Responded"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth="2.5"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </motion.button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function ChefWorkloadDisplay({ batches }: { batches: any[] }) {
  const getChefName = (staff: any) => {
    if (!staff) return null;
    if (Array.isArray(staff)) return staff[0]?.name || null;
    return staff.name || null;
  };

  const chefWorkload = batches.reduce((acc: { [key: string]: number }, batch) => {
    const name = batch.chef_name || getChefName(batch.kitchen_staff);
    if (batch.status !== 'COMPLETED' && batch.status !== 'DELIVERED' && name && name !== 'Unassigned') {
      acc[name] = (acc[name] || 0) + 1;
    }
    return acc;
  }, {});

  const chefs = Object.entries(chefWorkload);

  return (
    <div className="bg-zinc-900/30 backdrop-blur-xl border border-white/[0.06] shadow-[0_30px_60px_-15px_rgba(0,0,0,0.8)] p-6 rounded-2xl mb-8 transition-all duration-300 hover:border-white/[0.12]">
      <div className="flex items-center gap-2 mb-4">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <h3 className="text-sm font-bold font-syne uppercase tracking-wider text-zinc-300 flex items-center gap-2">
          ⚖️ Real-time Cooking Load Balancer
        </h3>
      </div>

      {chefs.length === 0 ? (
        <div className="text-sm text-zinc-400 italic bg-zinc-950/30 border border-white/5 p-4 rounded-xl text-center">
          👨‍🍳 All kitchen chefs are currently idle. Standing by for incoming orders...
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {chefs.map(([chefName, count]) => {
            let badgeColor = "text-emerald-400 border-emerald-500/30 bg-emerald-950/20";
            let progressColor = "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]";

            if (count >= 5) {
              badgeColor = "text-red-400 border-red-500/30 bg-red-950/20";
              progressColor = "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]";
            } else if (count >= 3) {
              badgeColor = "text-amber-400 border-amber-500/30 bg-amber-950/20";
              progressColor = "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]";
            }

            const percentage = Math.min((count / 6) * 100, 100);

            return (
              <motion.div
                key={chefName}
                whileHover={{ scale: 1.03, y: -2 }}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
                className="border p-3.5 rounded-xl flex flex-col gap-2 bg-zinc-950/40 border-white/5 shadow-sm hover:border-white/20 hover:bg-zinc-950/60"
              >
                <div className="flex justify-between items-center gap-2">
                  <span className="font-semibold text-sm truncate text-zinc-200">{chefName}</span>
                  <span className={`font-mono font-bold text-[10px] px-2 py-0.5 rounded border ${badgeColor}`}>
                    {count} Active
                  </span>
                </div>
                <div className="w-full bg-zinc-900 rounded-full h-1.5 overflow-hidden">
                  <div className={`h-1.5 rounded-full transition-all duration-300 ${progressColor}`} style={{ width: `${percentage}%` }}></div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
