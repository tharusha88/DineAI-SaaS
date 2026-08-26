'use client';

import { useEffect } from 'react';
import { supabase } from '@/utils/supabase/client';

/**
 * useRealtimeTable — Centralized Supabase Realtime subscription hook.
 *
 * Design Pattern: Custom Hook (Extract & Reuse) + Facade
 *
 * Fixes applied vs. the old inline pattern:
 *  1. Static, deterministic channel names (no Math.random() → no orphaned sockets)
 *  2. Synchronous cleanup (no setTimeout wrapper → guaranteed teardown)
 *  3. INSERT deduplication (prevents duplicate rows on rapid reconnects)
 *  4. Single source of truth — any future fix applies everywhere
 *
 * @param channelName  A unique, deterministic string for the channel (e.g. `menu_cart_${sessionId}`)
 * @param table        The Postgres table to listen to (e.g. 'cart_items')
 * @param filter       A Supabase Realtime filter string (e.g. `session_id=eq.${sessionId}`)
 * @param setState     The React state setter for the target array
 */
export function useRealtimeTable<T extends { id: string }>(
  channelName: string,
  table: string,
  filter: string,
  setState: React.Dispatch<React.SetStateAction<T[]>>
) {
  useEffect(() => {
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table, filter },
        (payload) => {
          const { eventType, new: newRecord, old: oldRecord } = payload;

          if (eventType === 'INSERT') {
            setState((prev) => {
              // Deduplication guard — prevent double-inserts on rapid reconnects
              if (prev.some((item) => item.id === (newRecord as T).id)) return prev;
              return [...prev, newRecord as T];
            });
          } else if (eventType === 'UPDATE') {
            setState((prev) =>
              prev.map((item) =>
                item.id === (newRecord as T).id ? (newRecord as T) : item
              )
            );
          } else if (eventType === 'DELETE') {
            const deletedId = (oldRecord as T)?.id;
            if (!deletedId) return;
            setState((prev) => prev.filter((item) => item.id !== deletedId));
          }
        }
      )
      .subscribe();

    // Synchronous cleanup — no setTimeout wrapper
    return () => {
      supabase.removeChannel(channel);
    };
  }, [channelName, table, filter, setState]);
}
