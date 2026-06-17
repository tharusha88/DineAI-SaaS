'use client';

import { useState, useEffect, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { startCookingBatch, completeCookingBatch } from '@/app/actions/kitchenActions';
import { supabase } from '@/utils/supabase/client';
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

  useEffect(() => {
    const interval = setInterval(() => {
      router.refresh();
    }, 8000); // refresh every 8 seconds to fetch new orders

    return () => clearInterval(interval);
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

  // 1. Initial load of active pending waiter calls
  useEffect(() => {
    const fetchCalls = async () => {
      const { data, error } = await supabase
        .from('waiter_calls')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });
      
      if (!error && data) {
        setActiveCalls(data);
      }
    };
    
    fetchCalls();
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
        (payload) => {
          const { eventType, new: newRecord, old: oldRecord } = payload;
          
          if (eventType === 'INSERT') {
            if (newRecord.status === 'pending') {
              playNotificationSound();
              setActiveCalls((prev) => {
                if (prev.some((c) => c.id === newRecord.id)) return prev;
                return [newRecord, ...prev];
              });
            }
          } else if (eventType === 'UPDATE') {
            if (newRecord.status === 'resolved') {
              setActiveCalls((prev) => prev.filter((c) => c.id !== newRecord.id));
            } else if (newRecord.status === 'pending') {
              playNotificationSound();
              setActiveCalls((prev) => {
                const filtered = prev.filter((c) => c.id !== newRecord.id);
                return [newRecord, ...filtered];
              });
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

  if (activeCalls.length === 0) return null;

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
      {activeCalls.map((call) => (
        <div
          key={call.id}
          className="pointer-events-auto bg-[#111113]/95 border-2 border-amber-500/35 hover:border-amber-500/50 text-[#F7F5F2] p-4.5 rounded-2xl shadow-[0_10px_35px_rgba(245,158,11,0.15)] flex items-start gap-4 transition-all duration-200 animate-scale-up backdrop-blur-md"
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
          <button
            onClick={() => handleResolve(call.id)}
            className="shrink-0 w-8 h-8 rounded-full bg-amber-500/15 text-amber-400 hover:bg-amber-500 hover:text-black flex items-center justify-center transition-all duration-200 cursor-pointer active:scale-95 border border-amber-500/25 select-none"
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
          </button>
        </div>
      ))}
    </div>
  );
}
