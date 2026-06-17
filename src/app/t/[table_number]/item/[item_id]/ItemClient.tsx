'use client';

import React, { useState, useEffect, useMemo, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { addToCart } from '@/app/actions/cartActions';
import { supabase } from '@/utils/supabase/client';

interface MenuItem {
  id: string;
  name: string;
  price: number;
  rating: number;
  description: string;
  kcal: string;
  time: string;
  location: string;
  chef: string;
  imageUrl: string;
  chefAvatar?: string;
  chefEmail?: string;
  reviewsCount?: number | null;
}

interface ItemClientProps {
  item: MenuItem;
  sessionId: string;
  tableNumber: string;
}

interface CartItem {
  id: string;
  session_id: string;
  guest_id: string;
  item_id: string;
  quantity: number;
  status: string;
}

export default function ItemClient({
  item,
  sessionId,
  tableNumber,
}: ItemClientProps) {
  const router = useRouter();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  // Set root theme to obsidian on mount and restore on unmount
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'obsidian');
    return () => {
      document.documentElement.removeAttribute('data-theme');
    };
  }, []);

  // Fetch current cart items on mount to display badge count
  useEffect(() => {
    async function fetchCart() {
      const { data, error } = await supabase
        .from('cart_items')
        .select('*')
        .eq('session_id', sessionId);

      if (!error && data) {
        setCartItems(data);
      }
    }
    fetchCart();
  }, [sessionId]);

  // Subscribe to Supabase Realtime changes for cart items badge sync
  useEffect(() => {
    const channel = supabase
      .channel(`cart_items_item_details_${sessionId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'cart_items',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const { eventType, new: newRecord, old: oldRecord } = payload;
          
          if (eventType === 'INSERT') {
            setCartItems((prev) => {
              if (prev.some((c) => c.id === newRecord.id)) return prev;
              return [...prev, newRecord as CartItem];
            });
          } else if (eventType === 'UPDATE') {
            setCartItems((prev) =>
              prev.map((c) => (c.id === newRecord.id ? (newRecord as CartItem) : c))
            );
          } else if (eventType === 'DELETE') {
            setCartItems((prev) => prev.filter((c) => c.id !== oldRecord.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionId]);

  // Compute total dynamic items in the cart
  const cartCount = useMemo(() => {
    return cartItems
      .filter((c) => c.status === 'added')
      .reduce((sum, c) => sum + c.quantity, 0);
  }, [cartItems]);

  const handleAction = (type: 'add' | 'order') => {
    setError(null);
    const guestToken = localStorage.getItem('dineai_guest_token');

    if (!guestToken) {
      setError('Session expired. Please join the table again.');
      return;
    }

    startTransition(async () => {
      const result = await addToCart({
        sessionId,
        guestToken,
        itemId: item.id,
        quantity: 1,
      });

      if (result.success) {
        if (type === 'order') {
          // Immediately redirect to cart page
          router.push(`/t/${tableNumber}/cart`);
        } else {
          // Stay on page and show brief success or route to menu
          router.push(`/t/${tableNumber}/menu`);
        }
      } else {
        setError(result.error || 'Failed to update selection.');
      }
    });
  };

  return (
    <div className="flex-grow min-h-full bg-background text-text flex flex-col antialiased overflow-hidden relative">
      
      {/* Dark Ambient Glows */}
      <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-primary/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full bg-primary/5 blur-[120px] pointer-events-none" />

      {/* 1. Top Navigation Bar (Absolute Positioned / Transparent) */}
      <header className="absolute top-0 left-0 right-0 z-30 bg-transparent px-5 pt-8 pb-4 flex items-center justify-between">
        <Link
          href={`/t/${tableNumber}/menu`}
          className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:bg-black/60 transition-all cursor-pointer shadow-md"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
        </Link>
        
        <span className="text-white font-syne font-black text-xs tracking-widest uppercase select-none">
          Details
        </span>

        <Link
          href={`/t/${tableNumber}/cart`}
          className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:bg-black/60 transition-all cursor-pointer shadow-md relative"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
          </svg>
          {cartCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[9px] font-black text-white ring-2 ring-black">
              {cartCount}
            </span>
          )}
        </Link>
      </header>

      {/* 2. Hero Image Section (Takes top 45vh) */}
      <div className="relative w-full h-[45vh] overflow-hidden shrink-0 select-none">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.imageUrl}
          alt={item.name}
          className="w-full h-full object-cover"
        />
        {/* Soft Vignette Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent pointer-events-none" />
      </div>

      {/* 3. Content Sheet Overlay */}
      <main className="flex-grow bg-background rounded-t-[2.5rem] relative -mt-10 z-10 px-5 pt-8 pb-32 flex flex-col gap-6 overflow-y-auto scrollbar-none">
        
        {/* Floating Info Card */}
        <div className="w-full bg-[#121316] border border-white/10 rounded-[2rem] p-5 flex items-center gap-5 shadow-xl animate-scale-up">
          {/* Circular Thumbnail */}
          <div className="w-24 h-24 rounded-full overflow-hidden shrink-0 border border-white/10 relative shadow-inner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-full h-full object-cover"
            />
          </div>
          
          {/* Right Info Box */}
          <div className="flex-grow min-w-0 flex flex-col justify-center gap-1.5">
            <h2 className="font-syne font-extrabold text-white text-xl md:text-2xl leading-snug tracking-tight">
              {item.name}
            </h2>
            
            <div className="flex items-center gap-2 select-none">
              <span className="font-sans font-black text-[#FF7A00] text-lg">
                ${item.price.toFixed(0)}
              </span>
              <span className="text-[11px] text-neutral-400 font-sans font-semibold flex items-center gap-0.5">
                <span className="text-[#FF7A00]">★</span>
                <span>{item.rating.toFixed(1)}/5</span>
                <span className="text-neutral-500 font-normal ml-0.5">
                  ({item.reviewsCount !== undefined && item.reviewsCount !== null ? item.reviewsCount : 120}+ Reviews)
                </span>
              </span>
            </div>

            {/* Chef/Author Section */}
            <div className="flex items-center gap-2 mt-1 select-none">
              <div className="w-9 h-9 rounded-full overflow-hidden border border-white/10 shrink-0 bg-amber-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.chefAvatar || 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor'}
                  alt={item.chef}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-white leading-tight truncate">
                  {item.chef}
                </span>
                <span className="text-[9px] text-neutral-500 font-semibold leading-none truncate">
                  {item.chefEmail || `${item.chef.toLowerCase().replace(/\s+/g, '')}@gmail.com`}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Description Text */}
        <div className="space-y-2 animate-slide-up delay-100">
          <h3 className="font-syne font-extrabold text-xl text-white tracking-wide select-none">
            Description
          </h3>
          <p className="text-sm text-neutral-400 leading-relaxed font-sans">
            {isExpanded ? item.description : `${item.description.slice(0, 140)}...`}
            {item.description.length > 140 && (
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-white font-bold hover:underline ml-1 cursor-pointer focus:outline-none"
              >
                {isExpanded ? 'Show less' : 'Show more'}
              </button>
            )}
          </p>
        </div>

        {/* Tags Row */}
        <div className="flex gap-2.5 flex-wrap pt-1 animate-slide-up delay-200 select-none">
          <div className="px-4.5 py-2.5 bg-[#1C1D21] border border-neutral-800/80 rounded-full flex items-center gap-1.5 text-[11px] text-neutral-300 font-sans font-bold shadow-sm">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-neutral-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
            </svg>
            <span>{item.location}</span>
          </div>
          <div className="px-4.5 py-2.5 bg-[#1C1D21] border border-neutral-800/80 rounded-full flex items-center gap-1.5 text-[11px] text-neutral-300 font-sans font-bold shadow-sm">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-neutral-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.362 5.214A8.252 8.252 0 0 1 12 21 8.25 8.25 0 0 1 6.038 7.047 8.287 8.287 0 0 0 9 9.601a8.983 8.983 0 0 1 3.361-6.867 8.21 8.21 0 0 0 3 2.48Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 18a3.75 3.75 0 0 0 .495-7.467 5.99 5.99 0 0 0-1.925 3.546 5.974 5.974 0 0 1-2.133-1A3.75 3.75 0 0 0 12 18Z" />
            </svg>
            <span>{item.kcal}</span>
          </div>
          <div className="px-4.5 py-2.5 bg-[#1C1D21] border border-neutral-800/80 rounded-full flex items-center gap-1.5 text-[11px] text-neutral-300 font-sans font-bold shadow-sm">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-neutral-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
            <span>{item.time}</span>
          </div>
        </div>
      </main>

      {/* 4. Fixed Bottom Action Bar */}
      <footer className="fixed bottom-0 left-0 right-0 md:left-1/2 md:-translate-x-1/2 md:max-w-md bg-background/90 backdrop-blur-md border-t border-white/10 px-5 pt-4 pb-8 z-20 space-y-4 shadow-[0_-10px_30px_rgba(0,0,0,0.5)]">
        {error && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl text-center font-bold font-sans">
            {error}
          </div>
        )}

        <div className="flex items-center gap-4 w-full">
          {/* Add to Cart button (Secondary) */}
          <button
            type="button"
            onClick={() => handleAction('add')}
            disabled={isPending}
            className="flex-1 h-[52px] bg-[#1C1D21] hover:bg-[#2A2B30] border border-white/5 hover:border-white/10 text-white font-extrabold rounded-full px-6 flex items-center justify-center gap-1.5 text-xs uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer disabled:opacity-70"
          >
            {isPending ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              'Add to Cart'
            )}
          </button>

          {/* Order button (Primary, bg-primary) */}
          <button
            type="button"
            onClick={() => handleAction('order')}
            disabled={isPending}
            className="flex-1 h-[52px] bg-gradient-to-r from-[#FF5500] to-[#E03D00] hover:from-[#FF6611] hover:to-[#FF5500] text-white font-extrabold rounded-full px-6 flex items-center justify-center gap-1.5 text-xs uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer shadow-[0_8px_30px_rgba(255,85,0,0.35)] disabled:opacity-70"
          >
            {isPending ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              'Order Now'
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}
