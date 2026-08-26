'use client';

import React, { useState, useEffect, useTransition } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { addToCart } from '@/app/actions/cartActions';
import { supabase } from '@/utils/supabase/client';
import useSWR from 'swr';
import { getGuestProfile } from '@/utils/analyticsTracking';

// ─── Types ───────────────────────────────────────────────────────────────────
interface MenuItem {
  id: string;
  name: string;
  price: number;
  imageUrl: string;
  category: string;
  description: string;
  popular?: boolean;
  rating?: number | null;
  reviewsCount?: number | null;
}

interface CartItemData {
  name?: string;
  category?: string;
  price?: number;
  [key: string]: any;
}

interface AIRecommendationsProps {
  /** The item currently being viewed (detail page). Undefined on cart page. */
  currentItem?: MenuItem;
  /** All menu items — if not provided, component self-fetches from Supabase. */
  allMenuItems?: MenuItem[];
  /** Current cart items to analyze flavor profiles */
  cartItems?: CartItemData[];
  sessionId: string;
  tableNumber: string;
  /** Override the section heading. Defaults to 'AI Suggested Pairings'. */
  title?: string;
  /** IDs already shown in the cart — these are excluded from suggestions. */
  excludeIds?: string[];
}

interface RecommendationResponse {
  itemId: string;
  reason: string;
}

interface MergedRecommendation extends MenuItem {
  reason: string;
}

// ─── Component ───────────────────────────────────────────────────────────────
export default function AIRecommendations({
  currentItem,
  allMenuItems: allMenuItemsProp = [],
  cartItems = [],
  sessionId,
  tableNumber,
  title = 'Perfect Pairings',
  excludeIds = [],
}: AIRecommendationsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  // Self-fetch menu items if not provided by parent (i.e. server didn't pre-fetch)
  const [allMenuItems, setAllMenuItems] = useState<MenuItem[]>(allMenuItemsProp);
  useEffect(() => {
    if (allMenuItemsProp.length > 0) {
      setAllMenuItems(allMenuItemsProp);
      return;
    }
    supabase
      .from('menu_items')
      .select('id, name, price, category, description, image_url, popular, rating, reviews_count')
      .then(({ data }) => {
        if (data) {
          setAllMenuItems(
            data.map((m) => ({
              id: m.id,
              name: m.name,
              price: Number(m.price),
              category: m.category,
              description: m.description,
              imageUrl: m.image_url,
              popular: m.popular,
              rating: m.rating ?? null,
              reviewsCount: m.reviews_count ?? null,
            }))
          );
        }
      });
  // Only runs once on mount — allMenuItemsProp won't change after SSR
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── SWR Global Caching Strategy ────────────────────────────────────────────
  // 1. Derive the cache key using the cart items IDs/names and current item.
  // 2. We only fetch if the menu items are loaded AND we have either a currentItem or active cart items.
  // 3. If the cart is empty and there's no current item, SWR key resolves to null (fetching disabled).
  const cartKey = cartItems.map(c => c.id || c.item_id || c.name || '').join(',');
  const cacheKey = (allMenuItems.length > 0 && (currentItem || cartItems.length > 0))
    ? `ai-recommendations:${currentItem?.id || 'none'}:${cartKey}:${excludeIds.join(',')}`
    : null;

  const fetcher = async () => {
    // Build the cart context. If there is a current item, pretend it's in the cart
    // so the AI considers it for pairing.
    const effectiveCart = [...cartItems];
    if (currentItem && !effectiveCart.some(c => c.name === currentItem.name)) {
      effectiveCart.push({
        name: currentItem.name,
        category: currentItem.category,
        price: currentItem.price,
        description: currentItem.description,
      });
    }

    const excludedSet = new Set([...(currentItem ? [currentItem.id] : []), ...excludeIds]);
    const availableMenu = allMenuItems.filter(m => !excludedSet.has(m.id));

    const guestProfile = getGuestProfile();

    const res = await fetch('/api/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cartItems: effectiveCart,
        menuData: availableMenu,
        guestProfile,
      }),
    });

    if (!res.ok) throw new Error('AI Recommendations API failed');

    const data = await res.json();
    
    if (data.recommendations && Array.isArray(data.recommendations)) {
      // Merge API output with local menu item details
      return data.recommendations
        .map((rec: RecommendationResponse) => {
          const matchedItem = availableMenu.find(m => m.id === rec.itemId);
          if (!matchedItem) return null;
          return { ...matchedItem, reason: rec.reason };
        })
        .filter(Boolean) as MergedRecommendation[];
    }
    return [];
  };

  const { data: recommendations = [], error, isLoading } = useSWR<MergedRecommendation[]>(cacheKey, fetcher, {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    dedupingInterval: 600000, // Cache recommendation results for 10 minutes globally
  });

  // ── Error/Empty State ──────────────────────────────────────────────────────
  if (!isLoading && recommendations.length === 0) return null;

  // ── Add to cart ────────────────────────────────────────────────────────────
  const handleAdd = (itemId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const guestToken =
      typeof window !== 'undefined' ? localStorage.getItem('dineai_guest_token') : null;
    if (!guestToken) return;
    startTransition(async () => {
      await addToCart({ sessionId, guestToken, itemId, quantity: 1 });
    });
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
      aria-label="Perfect Pairings"
    >
      {/* ── Section header ─────────────────────────────────────────────── */}
      <div className="flex items-center gap-2.5 px-5 mb-3.5">
        {/* Glowing Sparkles icon */}
        <div
          className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
          style={{
            background: 'rgba(255,90,38,0.13)',
            border: '1px solid rgba(255,90,38,0.28)',
            boxShadow: '0 0 14px rgba(255,90,38,0.20), inset 0 0 8px rgba(255,90,38,0.07)',
          }}
        >
          <Sparkles size={13} className="text-[#FF5A26]" />
        </div>

        <div className="flex flex-col min-w-0">
          <span
            className="text-[9.5px] font-sans font-bold tracking-widest uppercase leading-none"
            style={{ color: 'rgba(255,90,38,0.75)' }}
          >
            Chef's Magic
          </span>
          <h3 className="text-[14px] font-sans font-semibold text-white/92 leading-tight tracking-tight mt-0.5">
            {title}
          </h3>
        </div>

        {/* AI badge pill */}
        <div
          className="ml-auto shrink-0 px-2 py-0.5 rounded-full select-none"
          style={{
            background: 'rgba(255,90,38,0.07)',
            border: '1px solid rgba(255,90,38,0.16)',
          }}
        >
          <span
            className="text-[8.5px] font-sans font-semibold uppercase tracking-widest"
            style={{ color: 'rgba(255,90,38,0.65)' }}
          >
            Chef's Pick
          </span>
        </div>
      </div>

      {/* ── Horizontal scroll rail ─────────────────────────────────────── */}
      <div
        className="flex gap-3 overflow-x-auto scrollbar-none pb-1.5 px-5"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {isLoading ? (
          /* ── Premium Skeleton Loading ── */
          <>
            {[1, 2, 3].map((key, idx) => (
              <motion.div
                key={key}
                className="shrink-0 w-[148px] h-[216px] rounded-2xl flex flex-col overflow-hidden bg-[#15171E]"
                style={{
                  border: '1px solid rgba(255,90,38,0.05)',
                  boxShadow: '0 4px 22px rgba(0,0,0,0.20)',
                }}
                animate={{ opacity: [0.4, 1, 0.4] }}
                transition={{ 
                  duration: 1.5, 
                  repeat: Infinity, 
                  ease: 'easeInOut',
                  delay: idx * 0.15 
                }}
              >
                {/* Image Placeholder */}
                <div className="w-full h-[86px] bg-white/5 shrink-0" />
                
                {/* Content Placeholder */}
                <div className="p-2.5 flex flex-col gap-2 flex-grow">
                  {/* Title */}
                  <div className="h-3.5 bg-white/10 w-3/4 rounded-full" />
                  
                  {/* Reason microcopy (2 lines) */}
                  <div className="mt-1 space-y-1.5">
                    <div className="h-2.5 bg-white/5 w-full rounded-full" />
                    <div className="h-2.5 bg-white/5 w-2/3 rounded-full" />
                  </div>
                  
                  {/* Footer */}
                  <div className="flex items-center justify-between mt-auto pt-1.5">
                    <div className="h-3.5 bg-[#FF5A26]/20 w-10 rounded-full" />
                    <div className="w-6 h-6 rounded-full bg-[#FF5A26]/20" />
                  </div>
                </div>
              </motion.div>
            ))}
          </>
        ) : (
          /* ── Real AI Recommendations ── */
          <>
            {recommendations.map((rec, idx) => {
              const ratingDisplay = rec.rating
                ? Number(rec.rating).toFixed(1)
                : (
                    ((rec.name.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % 5) * 0.1) +
                    4.5
                  ).toFixed(1);

              return (
                <motion.div
                  key={rec.id}
                  initial={{ opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.38, delay: idx * 0.065, ease: 'easeOut' }}
                  className="shrink-0 w-[148px] h-[216px] rounded-2xl flex flex-col overflow-hidden cursor-pointer group"
                  style={{
                    background: '#15171E',
                    border: '1px solid rgba(255,90,38,0.11)',
                    boxShadow:
                      '0 4px 22px rgba(0,0,0,0.40), 0 0 0 1px rgba(255,90,38,0.045)',
                  }}
                  onClick={() => router.push(`/t/${tableNumber}/menu/${rec.id}`)}
                  role="button"
                  aria-label={`View ${rec.name}`}
                >
                  {/* Top AI glow line */}
                  <div
                    className="w-full h-px shrink-0"
                    style={{
                      background:
                        'linear-gradient(to right, transparent, rgba(255,90,38,0.30), transparent)',
                    }}
                  />

                  {/* Thumbnail */}
                  <div className="relative w-full h-[86px] overflow-hidden shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={rec.imageUrl}
                      alt={rec.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
                    />

                    {/* Bottom fade-out gradient */}
                    <div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background:
                          'linear-gradient(to bottom, transparent 45%, rgba(21,23,30,0.88) 100%)',
                      }}
                    />

                    {/* Rating pill */}
                    <div
                      className="absolute bottom-1.5 left-1.5 flex items-center gap-0.5 px-1.5 py-0.5 rounded-full"
                      style={{
                        background: 'rgba(0,0,0,0.58)',
                        backdropFilter: 'blur(6px)',
                        border: '1px solid rgba(255,255,255,0.08)',
                      }}
                    >
                      <span className="text-[8px] text-amber-400">★</span>
                      <span className="text-[8px] font-sans font-semibold text-white/80">
                        {ratingDisplay}
                      </span>
                    </div>

                    {/* Popular badge */}
                    {rec.popular && (
                      <div
                        className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full"
                        style={{
                          background: 'rgba(255,90,38,0.18)',
                          backdropFilter: 'blur(6px)',
                          border: '1px solid rgba(255,90,38,0.28)',
                        }}
                      >
                        <span className="text-[7.5px] font-sans font-bold uppercase tracking-wide text-[#FF7A50]">
                          ★ Pop
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Card content */}
                  <div className="p-2.5 flex flex-col gap-1.5 flex-grow">
                    {/* Item name */}
                    <p className="text-[11.5px] font-sans font-semibold text-white/92 leading-snug line-clamp-2 shrink-0">
                      {rec.name}
                    </p>

                    {/* AI pairing reason — italic, muted */}
                    <p className="text-[9.5px] italic font-sans leading-snug line-clamp-2 flex-grow overflow-hidden text-ellipsis"
                      style={{ color: 'rgba(156,163,175,0.75)' }}>
                      {rec.reason}
                    </p>

                    {/* Footer: price + '+' add button */}
                    <div className="flex items-center justify-between mt-auto pt-1.5 shrink-0">
                      <span
                        className="text-[12px] font-sans font-bold"
                        style={{ color: '#FF5A26' }}
                      >
                        Rs. {rec.price.toFixed(2)}
                      </span>

                      <button
                        type="button"
                        id={`ai-add-${rec.id}`}
                        disabled={isPending}
                        onClick={(e) => handleAdd(rec.id, e)}
                        className="w-6 h-6 rounded-full flex items-center justify-center transition-all duration-200 active:scale-90 hover:brightness-110 cursor-pointer disabled:opacity-50 focus:outline-none"
                        style={{
                          background: '#FF5A26',
                          boxShadow: '0 0 10px rgba(255,90,38,0.35)',
                        }}
                        aria-label={`Add ${rec.name} to cart`}
                      >
                        <Plus size={11} className="text-white" strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>

                  {/* Bottom AI glow line */}
                  <div
                    className="w-full h-px shrink-0"
                    style={{
                      background:
                        'linear-gradient(to right, transparent, rgba(255,90,38,0.10), transparent)',
                    }}
                  />
                </motion.div>
              );
            })}
          </>
        )}
      </div>
    </motion.section>
  );
}
