'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '@/utils/supabase/client';
import { Bell, Loader2 } from 'lucide-react';

interface CallWaiterFABProps {
  tableNumber?: string;
  sessionId?: string;
}

export default function CallWaiterFAB({ tableNumber: propTableNumber, sessionId: propSessionId }: CallWaiterFABProps) {
  const [tableId, setTableId] = useState<string | null>(null);
  const [tableNumber, setTableNumber] = useState<string | null>(propTableNumber || null);
  const [sessionId, setSessionId] = useState<string | null>(propSessionId || null);
  const [loading, setLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Dynamic parameters extraction from search URL or props on mount
  useEffect(() => {
    const resolveIDs = async () => {
      // 1. Try to get table number from search URL query parameters first (e.g. ?table=T01)
      const searchParams = new URLSearchParams(window.location.search);
      let targetTableNumber = searchParams.get('table') || propTableNumber;

      // 2. If table number is still null, try to extract from table_number path if present in URL
      if (!targetTableNumber && typeof window !== 'undefined') {
        const pathSegments = window.location.pathname.split('/');
        // URL is typically /t/[table_number]/menu
        const tIndex = pathSegments.indexOf('t');
        if (tIndex !== -1 && pathSegments[tIndex + 1]) {
          targetTableNumber = decodeURIComponent(pathSegments[tIndex + 1]);
        }
      }

      if (!targetTableNumber) {
        console.warn('CallWaiterFAB: Table number could not be resolved from props or URL.');
        return;
      }

      setTableNumber(targetTableNumber);

      try {
        // Query database to resolve table_id (UUID)
        const { data: tableData, error: tableError } = await supabase
          .from('tables')
          .select('id')
          .eq('table_number', targetTableNumber)
          .maybeSingle();

        if (tableError) throw tableError;

        if (tableData) {
          setTableId(tableData.id);

          // If sessionId wasn't passed, query the active session for this table
          if (!propSessionId) {
            const { data: sessionData, error: sessionError } = await supabase
              .from('sessions')
              .select('id')
              .eq('table_id', tableData.id)
              .eq('is_active', true)
              .maybeSingle();

            if (!sessionError && sessionData) {
              setSessionId(sessionData.id);
            }
          }
        }
      } catch (err) {
        console.error('CallWaiterFAB: Failed to resolve database IDs:', err);
      }
    };

    resolveIDs();
  }, [propTableNumber, propSessionId]);

  const handleCallWaiter = async () => {
    if (loading) return;
    setLoading(true);

    try {
      // Verify table ID is resolved
      if (!tableId) {
        throw new Error('Table ID could not be determined.');
      }

      // If session ID is not resolved, try to check active session again
      let activeSessionId = sessionId;
      if (!activeSessionId) {
        const { data: sessionData } = await supabase
          .from('sessions')
          .select('id')
          .eq('table_id', tableId)
          .eq('is_active', true)
          .maybeSingle();

        if (sessionData) {
          activeSessionId = sessionData.id;
          setSessionId(sessionData.id);
        }
      }

      const insertPayload: any = {
        table_number: tableNumber || 'T01',
        status: 'pending'
      };

      if (activeSessionId) {
        insertPayload.session_id = activeSessionId;
      }

      const { error } = await supabase
        .from('waiter_calls')
        .insert(insertPayload);

      if (error) throw error;

      // Show smooth glassmorphic success toast
      setToastMessage(`🔔 Waiter has been called to Table ${tableNumber || 'T01'}!`);
      setTimeout(() => {
        setToastMessage(null);
      }, 3000);

    } catch (err: any) {
      console.error('CallWaiterFAB: Error requesting assistance:', err);
      setToastMessage(`⚠️ Error: ${err.message || 'Could not call waiter'}`);
      setTimeout(() => {
        setToastMessage(null);
      }, 4000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 350, damping: 25 }}
            className="fixed bottom-24 right-6 z-[999] bg-[#0E1015]/90 border border-amber-500/35 text-amber-400 py-3.5 px-6 rounded-2xl shadow-[0_15px_40px_rgba(0,0,0,0.6),0_0_20px_rgba(245,158,11,0.15)] flex items-center gap-3 backdrop-blur-xl font-sans text-xs font-semibold leading-none max-w-sm"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping shrink-0" />
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Action Button */}
      <button
        onClick={handleCallWaiter}
        disabled={loading}
        className="fixed bottom-6 right-6 z-50 bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold p-4 rounded-full shadow-[0_4px_20px_rgba(245,158,11,0.4)] hover:shadow-[0_0_30px_rgba(245,158,11,0.6)] hover:scale-105 active:scale-95 transition-all duration-300 flex items-center gap-2 cursor-pointer border border-amber-400/20 select-none transform-gpu"
      >
        {loading ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <Bell className="w-5 h-5 fill-white/10" />
        )}
        <span>Call Waiter</span>
      </button>
    </>
  );
}
