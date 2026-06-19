'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/utils/supabase/client';
import { startCookingBatch, completeCookingBatch } from '@/app/actions/kitchenActions';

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
    <button
      onClick={handleStart}
      disabled={loading}
      className="w-full bg-[#B83A1B] hover:bg-[#a03217] text-[#F7F5F2] font-semibold py-4 px-6 rounded-lg transition-all duration-200 uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 select-none shadow-lg hover:shadow-orange-950/20 active:scale-[0.98]"
    >
      {loading ? (
        <span className="animate-spin rounded-full h-4 w-4 border-2 border-t-transparent border-white"></span>
      ) : null}
      {loading ? 'Starting...' : 'Start Cooking'}
    </button>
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
    <button
      onClick={handleComplete}
      disabled={loading || !chefId}
      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-4 px-6 rounded-lg transition-all duration-200 uppercase tracking-wider text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 select-none shadow-lg hover:shadow-emerald-900/20 active:scale-[0.98]"
    >
      {loading ? (
        <span className="animate-spin rounded-full h-4 w-4 border-2 border-t-transparent border-white"></span>
      ) : null}
      {loading ? 'Completing...' : 'Mark as Ready'}
    </button>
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

  // Fetch the latest pending count directly from Supabase to compare
  const checkPendingCount = async (shouldPlaySound = false) => {
    const { count } = await supabase
      .from('cooking_batches')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending');

    const newCount = count || 0;

    if (shouldPlaySound && pendingCount !== null && newCount > pendingCount) {
      playSound();
    }

    setPendingCount(newCount);
  };

  // Initial count load
  useEffect(() => {
    checkPendingCount(false);
  }, []);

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
  }, [router, pendingCount]);

  return null;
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
    <div className="bg-black/10 backdrop-blur-[2px] border border-white/10 p-5 rounded-2xl shadow-xl mb-8">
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
              <div key={chefName} className="border p-3.5 rounded-xl flex flex-col gap-2 bg-zinc-950/40 border-white/5 shadow-sm transition-all duration-200 hover:border-white/15">
                <div className="flex justify-between items-center gap-2">
                  <span className="font-semibold text-sm truncate text-zinc-200">{chefName}</span>
                  <span className={`font-mono font-bold text-[10px] px-2 py-0.5 rounded border ${badgeColor}`}>
                    {count} Active
                  </span>
                </div>
                <div className="w-full bg-zinc-900 rounded-full h-1.5 overflow-hidden">
                  <div className={`h-1.5 rounded-full transition-all duration-300 ${progressColor}`} style={{ width: `${percentage}%` }}></div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
