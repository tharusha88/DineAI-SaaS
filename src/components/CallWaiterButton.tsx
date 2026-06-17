'use client';

import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '@/utils/supabase/client';
import { callWaiterAction } from '@/app/actions/waiterActions';

interface CallWaiterButtonProps {
  sessionId: string;
  tableNumber: string;
  size?: 'sm' | 'md';
}

export default function CallWaiterButton({
  sessionId,
  tableNumber,
  size = 'md',
}: CallWaiterButtonProps) {
  const [isWaiterCalled, setIsWaiterCalled] = useState(false);
  const [isCallingWaiter, setIsCallingWaiter] = useState(false);
  const [waiterStatusMsg, setWaiterStatusMsg] = useState<string | null>(null);

  const cooldownTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Helper to start the 5-minute cooldown timer based on request timestamp
  const startCooldownTimer = (createdAtString: string) => {
    // Clear any existing timer first
    if (cooldownTimerRef.current) {
      clearTimeout(cooldownTimerRef.current);
      cooldownTimerRef.current = null;
    }

    const createdAt = new Date(createdAtString);
    const now = new Date();
    const diffMs = now.getTime() - createdAt.getTime();
    const cooldownMs = 5 * 60 * 1000; // 5 minutes in milliseconds

    if (diffMs < cooldownMs) {
      setIsWaiterCalled(true);
      const remainingMs = cooldownMs - diffMs;
      
      cooldownTimerRef.current = setTimeout(() => {
        setIsWaiterCalled(false);
      }, remainingMs);
    } else {
      setIsWaiterCalled(false);
    }
  };

  // 1. Fetch active waiter call state and apply cooldown timer on mount
  useEffect(() => {
    const checkActiveCall = async () => {
      const { data, error } = await supabase
        .from('waiter_calls')
        .select('id, status, created_at')
        .eq('session_id', sessionId)
        .eq('status', 'pending')
        .maybeSingle();

      if (!error && data) {
        startCooldownTimer(data.created_at);
      }
    };
    checkActiveCall();

    return () => {
      if (cooldownTimerRef.current) {
        clearTimeout(cooldownTimerRef.current);
      }
    };
  }, [sessionId]);

  // 2. Subscribe to waiter calls realtime updates
  useEffect(() => {
    const channel = supabase
      .channel(`waiter_calls_btn_${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'waiter_calls',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const { eventType, new: newRecord } = payload;
          if (eventType === 'INSERT' && newRecord.status === 'pending') {
            startCooldownTimer(newRecord.created_at);
          } else if (eventType === 'UPDATE') {
            if (newRecord.status === 'resolved') {
              setIsWaiterCalled(false);
              if (cooldownTimerRef.current) {
                clearTimeout(cooldownTimerRef.current);
                cooldownTimerRef.current = null;
              }
              setWaiterStatusMsg('Assistance completed. Thank you!');
              setTimeout(() => setWaiterStatusMsg(null), 4000);
            } else if (newRecord.status === 'pending') {
              // Nudged! Restart the cooldown timer with the updated created_at timestamp
              startCooldownTimer(newRecord.created_at);
            }
          } else if (eventType === 'DELETE') {
            setIsWaiterCalled(false);
            if (cooldownTimerRef.current) {
              clearTimeout(cooldownTimerRef.current);
              cooldownTimerRef.current = null;
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionId]);

  const handleCallWaiter = async () => {
    // If the button is already active, prevent calling again until cooldown or resolved
    if (isWaiterCalled) return;

    setIsCallingWaiter(true);
    try {
      const result = await callWaiterAction(sessionId, tableNumber);
      if (result.success) {
        setIsWaiterCalled(true);
        setWaiterStatusMsg(result.message || 'Assistance requested!');
      } else {
        setWaiterStatusMsg(result.error || 'Failed to call waiter.');
      }
      setTimeout(() => setWaiterStatusMsg(null), 4000);
    } catch (err) {
      console.error(err);
      setWaiterStatusMsg('An error occurred. Please try again.');
      setTimeout(() => setWaiterStatusMsg(null), 4000);
    } finally {
      setIsCallingWaiter(false);
    }
  };

  const btnClasses = size === 'sm' ? 'w-10 h-10' : 'w-11 h-11';
  const iconClasses = size === 'sm' ? 'w-4.5 h-4.5' : 'w-5.5 h-5.5';

  return (
    <>
      {/* Toast Alert */}
      {waiterStatusMsg && (
        <div className="fixed top-4 left-4 right-4 z-50 bg-[#0C0D10]/95 border border-emerald-500/35 text-emerald-400 text-xs rounded-2xl py-3 px-4 shadow-[0_12px_30px_rgba(0,0,0,0.5)] flex items-center gap-2.5 max-w-md mx-auto animate-scale-up font-sans">
          <span className="text-sm animate-bounce">🔔</span>
          <span className="font-bold flex-grow text-left leading-normal">{waiterStatusMsg}</span>
        </div>
      )}

      {/* Bell Button */}
      <button
        onClick={handleCallWaiter}
        disabled={isCallingWaiter}
        className={`rounded-full backdrop-blur-md border flex items-center justify-center transition-all cursor-pointer shadow-md select-none relative ${btnClasses} ${
          isWaiterCalled
            ? 'bg-[#FF5500]/20 border-[#FF5500]/40 text-[#FF5500]'
            : 'bg-white/10 border-white/10 text-white hover:bg-white/20'
        }`}
      >
        {isCallingWaiter ? (
          <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        ) : (
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2.2}
            stroke="currentColor"
            className={`${iconClasses} ${isWaiterCalled ? 'animate-bounce text-[#FF5500]' : ''}`}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
            />
          </svg>
        )}
      </button>
    </>
  );
}
