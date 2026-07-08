'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { ShoppingCart, ChevronRight, ArrowRight } from 'lucide-react';
import { supabase } from '@/utils/supabase/client';

interface CartItem {
  id: string;
  session_id: string;
  guest_id: string;
  item_id: string;
  quantity: number;
  status: string;
  is_paid?: boolean;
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
  tableNumber: string;
}

export default function FloatingCartBar({ session_id, menuItems, tableNumber }: FloatingCartBarProps) {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  useEffect(() => {
    async function fetchCart() {
      const { data, error } = await supabase.from('cart_items').select('*').eq('session_id', session_id);
      if (!error && data) setCartItems(data);
    }
    fetchCart();
  }, [session_id]);

  useEffect(() => {
    const channel = supabase
      .channel(`cart_items_realtime_${session_id}_${Math.random().toString(36).slice(2)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'cart_items', filter: `session_id=eq.${session_id}` },
        (payload) => {
          const { eventType, new: newRecord, old: oldRecord } = payload;
          if (eventType === 'INSERT') {
            setCartItems((prev) => prev.some((item) => item.id === newRecord.id) ? prev : [...prev, newRecord as CartItem]);
          } else if (eventType === 'UPDATE') {
            setCartItems((prev) => prev.map((item) => (item.id === newRecord.id ? (newRecord as CartItem) : item)));
          } else if (eventType === 'DELETE') {
            setCartItems((prev) => prev.filter((item) => item.id !== oldRecord.id));
          }
        }
      ).subscribe();
    return () => {
      setTimeout(() => {
        supabase.removeChannel(channel);
      }, 0);
    };
  }, [session_id]);

  const totals = useMemo(() => {
    let totalItems = 0;
    let totalPrice = 0;
    let hasUnpaidOrdered = false;
    cartItems.forEach((item) => {
      const isUnpaid = !item.is_paid;
      const isAdded = item.status === 'added';
      const isOrderedOrServed = ['ordered', 'served'].includes(item.status);
      if (isAdded || (isOrderedOrServed && isUnpaid)) {
        totalItems += item.quantity;
        const matchedMenu = menuItems.find((menu) => menu.id === item.item_id);
        if (matchedMenu) totalPrice += matchedMenu.price * item.quantity;
        if (isOrderedOrServed) hasUnpaidOrdered = true;
      }
    });
    return { totalItems, totalPrice, hasUnpaidOrdered };
  }, [cartItems, menuItems]);

  if (totals.totalItems === 0) return null;

  return (
    /* ── Elevated Floating Pill ─────────────────────────────────────────── */
    <div
      className="absolute bottom-0 left-0 right-0 w-full z-50 px-5 py-4 pb-8 animate-slide-up"
      style={{
        background: 'transparent',
        pointerEvents: 'none',
      }}
    >
      <Link
        href={`/t/${tableNumber}/cart`}
        className="relative flex items-center justify-between rounded-full px-5 py-3.5 transition-all active:scale-[0.97] cursor-pointer select-none overflow-hidden"
        style={{
          pointerEvents: 'all',
          background: 'rgba(28,31,38,0.85)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          border: '1px solid rgba(255,255,255,0.10)',
          boxShadow: '0 8px 40px rgba(0,0,0,0.55), 0 0 0 0.5px rgba(255,255,255,0.06) inset, 0 -4px 24px rgba(0,0,0,0.4)',
        }}
      >
        {/* Subtle top highlight line */}
        <div
          className="absolute inset-x-0 top-0 h-px pointer-events-none"
          style={{ background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.12) 50%, transparent 100%)' }}
        />

        {/* Left: badge + labels */}
        <div className="flex items-center gap-3">
          {/* Item count badge */}
          <div
            className="relative w-8 h-8 rounded-full flex items-center justify-center shrink-0"
            style={{
              background: '#FF5A26',
              boxShadow: '0 0 16px rgba(255,90,38,0.45)',
            }}
          >
            <ShoppingCart size={14} className="text-white" strokeWidth={2.5} />
            <span
              className="absolute -top-1 -right-1 text-white text-[8px] font-bold w-4 h-4 rounded-full flex items-center justify-center"
              style={{ background: '#FF5A26', border: '1.5px solid rgba(28,31,38,0.9)' }}
            >
              {totals.totalItems}
            </span>
          </div>

          <div className="flex flex-col">
            <span className="text-[12px] font-sans font-semibold text-white/90 leading-tight tracking-wide">
              {totals.hasUnpaidOrdered ? 'View Cart & Pay' : 'View Cart'}
            </span>
            {totals.hasUnpaidOrdered && (
              <span className="text-[9px] text-white/35 font-sans leading-none mt-0.5">
                Unpaid orders included
              </span>
            )}
          </div>
        </div>

        {/* Right: price + CTA button */}
        <div className="flex items-center gap-3">
          <span className="font-sans font-semibold text-white/90 text-[15px] tracking-tight">
            Rs. {totals.totalPrice.toFixed(2)}
          </span>

          {/* Glowing action button */}
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform"
            style={{
              background: '#FF5A26',
              boxShadow: '0 0 16px rgba(255,90,38,0.35)',
            }}
          >
            <ArrowRight size={14} className="text-white" strokeWidth={2.5} />
          </div>
        </div>
      </Link>
    </div>
  );
}
