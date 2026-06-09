'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/utils/supabase/client';

interface CartItem {
  id: string;
  session_id: string;
  guest_id: string;
  item_id: string;
  quantity: number;
  status: string;
}

interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
}

interface FloatingCartBarProps {
  session_id: string;
  menuItems: MenuItem[];
}

export default function FloatingCartBar({ session_id, menuItems }: FloatingCartBarProps) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // 1. Fetch current cart items for the session on mount
  useEffect(() => {
    async function fetchCart() {
      const { data, error } = await supabase
        .from('cart_items')
        .select('*')
        .eq('session_id', session_id);

      if (!error && data) {
        setCartItems(data);
      }
    }
    fetchCart();
  }, [session_id]);

  // 2. Subscribe to Supabase Realtime changes on cart_items for this session
  useEffect(() => {
    const channel = supabase
      .channel(`cart_items_realtime_${session_id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'cart_items',
          filter: `session_id=eq.${session_id}`,
        },
        (payload) => {
          const { eventType, new: newRecord, old: oldRecord } = payload;
          
          if (eventType === 'INSERT') {
            setCartItems((prev) => {
              // Deduplicate inserts
              if (prev.some((item) => item.id === newRecord.id)) return prev;
              return [...prev, newRecord as CartItem];
            });
          } else if (eventType === 'UPDATE') {
            setCartItems((prev) =>
              prev.map((item) => (item.id === newRecord.id ? (newRecord as CartItem) : item))
            );
          } else if (eventType === 'DELETE') {
            setCartItems((prev) => prev.filter((item) => item.id !== oldRecord.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [session_id]);

  // 3. Compute totals dynamically
  const totals = useMemo(() => {
    let totalItems = 0;
    let totalPrice = 0;

    cartItems.forEach((item) => {
      totalItems += item.quantity;
      const matchedMenu = menuItems.find((menu) => menu.id === item.item_id);
      if (matchedMenu) {
        totalPrice += matchedMenu.price * item.quantity;
      }
    });

    return { totalItems, totalPrice };
  }, [cartItems, menuItems]);

  // Hide the bar if there are no items
  if (totals.totalItems === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-md border-t border-text/10 px-4 py-3 pb-6 md:pb-6 shadow-[0_-8px_24px_rgba(0,0,0,0.08)] animate-slide-up">
      <div className="max-w-md mx-auto">
        <button className="w-full bg-primary hover:bg-primary/95 text-primary-foreground font-bold rounded-xl py-3.5 px-4 shadow-lg shadow-primary/20 active:scale-[0.98] transition-all flex items-center justify-between text-sm cursor-pointer select-none">
          <div className="flex items-center gap-2">
            <span className="bg-primary-foreground/20 text-primary-foreground px-2.5 py-0.5 rounded-full text-xs font-black">
              {totals.totalItems}
            </span>
            <span className="text-primary-foreground font-bold">View Cart</span>
          </div>
          <span className="font-black text-primary-foreground">
            ${totals.totalPrice.toFixed(2)}
          </span>
        </button>
      </div>
    </div>
  );
}
