'use client';

import React, { useState, useMemo, useEffect, ViewTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShoppingCart,
  Flame,
  Utensils,
  Soup,
  GlassWater,
  IceCreamCone,
  Star,
  ChevronRight,
  UtensilsCrossed,
} from 'lucide-react';
import AddToCartButton from '@/components/AddToCartButton';
import { MenuItem } from './menuData';
import { supabase } from '@/utils/supabase/client';
import CallWaiterButton from '@/components/CallWaiterButton';

// ─── Image with graceful fallback ──────────────────────────────────────────
function MenuImage({ src, alt }: { src: string; alt: string }) {
  const [hasError, setHasError] = useState(false);
  if (hasError || !src) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-2"
        style={{ background: 'rgba(255,255,255,0.03)' }}>
        <UtensilsCrossed className="w-7 h-7 opacity-20 text-white" />
        <span className="text-[9px] font-sans font-semibold uppercase tracking-widest text-white/20 truncate max-w-[80%] text-center">
          {alt}
        </span>
      </div>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      onError={() => setHasError(true)}
      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
    />
  );
}

// ─── Category definitions ───────────────────────────────────────────────────
const CATEGORIES = ['Popular', 'Mains', 'Starters', 'Beverages', 'Desserts'] as const;

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Popular:   <Flame size={13} />,
  Mains:     <Utensils size={13} />,
  Starters:  <Soup size={13} />,
  Beverages: <GlassWater size={13} />,
  Desserts:  <IceCreamCone size={13} />,
};

// ─── Props ──────────────────────────────────────────────────────────────────
interface MenuClientProps {
  tableNumber: string;
  sessionId: string;
  menuItems: MenuItem[];
}

// ─── Component ──────────────────────────────────────────────────────────────
export default function MenuClient({ tableNumber, sessionId, menuItems }: MenuClientProps) {
  const router = useRouter();
  const [selectedCategory, setSelectedCategory] = useState('Popular');
  const [cartItems, setCartItems] = useState<any[]>([]);

  const runShatterAnimation = (imgEl: HTMLImageElement, rect: DOMRect, onComplete: () => void) => {
    imgEl.style.opacity = '0';
    imgEl.style.transition = 'none';

    const canvas = document.createElement('canvas');
    canvas.style.position = 'fixed';
    canvas.style.top = '0';
    canvas.style.left = '0';
    canvas.style.width = '100vw';
    canvas.style.height = '100vh';
    canvas.style.zIndex = '99999';
    canvas.style.pointerEvents = 'none';
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      document.body.removeChild(canvas);
      imgEl.style.opacity = '1';
      onComplete();
      return;
    }

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const ROWS = 6;
    const COLS = 6;
    const pieces: Array<{
      sx: number; sy: number; sw: number; sh: number;
      x: number; y: number; w: number; h: number;
      vx: number; vy: number;
      angle: number; va: number;
      opacity: number;
    }> = [];

    const sw = imgEl.naturalWidth / COLS;
    const sh = imgEl.naturalHeight / ROWS;
    const dw = rect.width / COLS;
    const dh = rect.height / ROWS;

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        const pX = rect.left + c * dw + dw / 2;
        const pY = rect.top + r * dh + dh / 2;
        const angle = Math.atan2(pY - centerY, pX - centerX);
        const speed = Math.random() * 4 + 2;

        pieces.push({
          sx: c * sw,
          sy: r * sh,
          sw: sw,
          sh: sh,
          x: rect.left + c * dw,
          y: rect.top + r * dh,
          w: dw,
          h: dh,
          vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 2,
          vy: Math.sin(angle) * speed - Math.random() * 5 - 2,
          angle: 0,
          va: (Math.random() - 0.5) * 0.15,
          opacity: 1,
        });
      }
    }

    let startTime: number | null = null;
    const duration = 650;
    const gravity = 0.45;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += gravity;
        p.angle += p.va;
        p.opacity = 1 - progress;

        ctx.save();
        ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
        ctx.rotate(p.angle);
        ctx.globalAlpha = p.opacity;
        ctx.drawImage(imgEl, p.sx, p.sy, p.sw, p.sh, -p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        document.body.removeChild(canvas);
        onComplete();
        setTimeout(() => {
          if (imgEl) imgEl.style.opacity = '1';
        }, 1200);
      }
    };

    requestAnimationFrame(animate);
  };

  const handleCardClick = (href: string, event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const cardEl = event.currentTarget;
    const imgEl = cardEl.querySelector('img');
    if (!imgEl) {
      router.push(href);
      return;
    }

    const rect = imgEl.getBoundingClientRect();
    runShatterAnimation(imgEl, rect, () => {
      router.push(href);
    });
  };

  // Apply premium dark theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'obsidian');

    // Proactively restore all image opacities on mount/BFcache reload
    const images = document.querySelectorAll('img');
    images.forEach((img) => {
      (img as HTMLImageElement).style.opacity = '1';
    });

    return () => { document.documentElement.removeAttribute('data-theme'); };
  }, []);

  // Fetch cart on mount
  useEffect(() => {
    async function fetchCart() {
      const { data, error } = await supabase
        .from('cart_items')
        .select('*')
        .eq('session_id', sessionId);
      if (!error && data) setCartItems(data);
    }
    fetchCart();
  }, [sessionId]);

  // Realtime cart sync
  useEffect(() => {
    const channel = supabase
      .channel(`menu_cart_items_${sessionId}`)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'cart_items',
        filter: `session_id=eq.${sessionId}`,
      }, (payload) => {
        const { eventType, new: newRecord, old: oldRecord } = payload;
        if (eventType === 'INSERT') {
          setCartItems((prev) => prev.some((i) => i.id === newRecord.id) ? prev : [...prev, newRecord]);
        } else if (eventType === 'UPDATE') {
          setCartItems((prev) => prev.map((i) => (i.id === newRecord.id ? newRecord : i)));
        } else if (eventType === 'DELETE') {
          setCartItems((prev) => prev.filter((i) => i.id !== oldRecord.id));
        }
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [sessionId]);

  // Cart count (unpaid)
  const cartItemCount = useMemo(() => {
    return cartItems.reduce((count, item) => {
      const isUnpaid = !item.is_paid;
      if (item.status === 'added' || (['ordered', 'served'].includes(item.status) && isUnpaid)) {
        return count + item.quantity;
      }
      return count;
    }, 0);
  }, [cartItems]);

  // Filter items by category
  const filteredItems = useMemo(() => {
    return menuItems.filter((item) =>
      selectedCategory === 'Popular' ? item.popular : item.category === selectedCategory
    );
  }, [selectedCategory, menuItems]);

  return (
    <div
      className="h-full flex flex-col antialiased overflow-hidden relative"
      style={{ background: '#0B0D12' }}
    >
      {/* ── Ambient glow blobs ─────────────────────────────────── */}
      <div
        className="absolute top-0 right-0 w-80 h-80 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(255,90,38,0.07) 0%, transparent 70%)' }}
      />
      <div
        className="absolute bottom-40 left-0 w-72 h-72 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(255,90,38,0.05) 0%, transparent 70%)' }}
      />

      {/* ── HEADER ──────────────────────────────────────────────── */}
      <header className="w-full px-5 pt-11 pb-3 shrink-0">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div className="space-y-0.5">
            {/* Overline label */}
            <p className="text-[9px] font-sans font-semibold uppercase tracking-[0.22em]"
              style={{ color: 'rgba(255,90,38,0.75)' }}>
              Table {tableNumber}
            </p>
            {/* Elegant mixed-weight headline */}
            <h1 className="text-[22px] leading-tight tracking-tight text-white/90 font-sans font-semibold">
              Explore Our{' '}
              <span style={{ color: '#FF5A26' }}>Menu</span>
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <CallWaiterButton sessionId={sessionId} tableNumber={tableNumber} size="md" />

            {/* Cart icon — glass pill */}
            <Link
              href={`/t/${tableNumber}/cart`}
              className="relative w-10 h-10 rounded-2xl flex items-center justify-center text-white/80 hover:text-white transition-all cursor-pointer select-none"
              style={{
                background: 'rgba(255,255,255,0.07)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255,255,255,0.10)',
              }}
            >
              <ShoppingCart className="w-[18px] h-[18px]" strokeWidth={2} />
              {cartItemCount > 0 && (
                <span
                  className="absolute -top-1.5 -right-1.5 text-white text-[8px] font-bold w-[18px] h-[18px] rounded-full flex items-center justify-center border border-[#0B0D12] animate-scale-up"
                  style={{ background: '#FF5A26' }}
                >
                  {cartItemCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* ── CATEGORY PILL TABS ─────────────────────────────────── */}
      <nav className="w-full shrink-0 px-4 pb-3 pt-1">
        <div className="max-w-md mx-auto">
          <div className="flex gap-2 overflow-x-auto scrollbar-none py-1 px-0.5">
            {CATEGORIES.map((cat, idx) => {
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-[11px] font-sans font-semibold whitespace-nowrap transition-all duration-300 cursor-pointer shrink-0 animate-slide-in-left`}
                  style={{
                    animationDelay: `${idx * 50}ms`,
                    background: isActive
                      ? 'rgba(255,90,38,0.12)'
                      : 'rgba(255,255,255,0.04)',
                    border: isActive
                      ? '1px solid rgba(255,90,38,0.25)'
                      : '1px solid rgba(255,255,255,0.07)',
                    color: isActive ? '#FF5A26' : 'rgba(255,255,255,0.40)',
                    boxShadow: isActive ? '0 0 12px rgba(255,90,38,0.15)' : 'none',
                  }}
                >
                  <span style={{ color: isActive ? '#FF5A26' : 'rgba(255,255,255,0.28)' }}>
                    {CATEGORY_ICONS[cat]}
                  </span>
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* ── MENU GRID ───────────────────────────────────────────── */}
      <main className="flex-grow overflow-y-auto scrollbar-none max-w-md mx-auto w-full px-4 pt-2 pb-36">

        {/* Section header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-[15px] font-sans font-semibold text-white/90 leading-tight tracking-tight">
              {selectedCategory === 'Popular' ? 'Popular Picks' : selectedCategory}
            </h2>
            <p className="text-[10px] text-white/35 font-sans mt-0.5">
              {filteredItems.length} {filteredItems.length === 1 ? 'dish' : 'dishes'} available
            </p>
          </div>
          <span
            className="text-[10px] font-sans font-medium tracking-wide cursor-pointer transition-colors flex items-center gap-0.5"
            style={{ color: 'rgba(255,90,38,0.80)' }}
          >
            See all <ChevronRight size={11} />
          </span>
        </div>

        {/* Cards */}
        <div className="space-y-4">
          {filteredItems.length > 0 ? (
            filteredItems.map((item, index) => {
              const animClass = index % 2 === 0 ? 'animate-slide-in-left' : 'animate-slide-in-right';

              const rating = item.rating !== undefined && item.rating !== null
                ? Number(item.rating).toFixed(1)
                : (((item.name.split('').reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0) % 5) * 0.1) + 4.5).toFixed(1);

              const reviews = item.reviewsCount !== undefined && item.reviewsCount !== null
                ? item.reviewsCount
                : Math.floor((item.name.split('').reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0) * 7) % 400 + 80);

              return (
                <Link
                  key={item.id}
                  href={`/t/${tableNumber}/menu/${item.id}`}
                  onClick={(e) => handleCardClick(`/t/${tableNumber}/menu/${item.id}`, e)}
                  className={`relative w-full rounded-3xl overflow-hidden cursor-pointer group block transition-all duration-300 active:scale-[0.98] ${animClass}`}
                  style={{
                    aspectRatio: '4 / 3.2',
                    animationDelay: `${index * 90}ms`,
                    background: '#15171E',
                    border: '1px solid rgba(255,255,255,0.07)',
                    boxShadow: '0 8px 40px rgba(0,0,0,0.45), 0 2px 8px rgba(0,0,0,0.3)',
                  }}
                >
                  {/* Full-bleed food image */}
                  <div className="absolute inset-0 block z-0">
                    <MenuImage src={item.imageUrl} alt={item.name} />
                  </div>

                  {/* Subtle drop-shadow glow behind image */}
                  <div
                    className="absolute inset-0 z-[1] pointer-events-none"
                    style={{
                      background: 'radial-gradient(ellipse at center 60%, rgba(255,90,38,0.06) 0%, transparent 70%)',
                    }}
                  />

                  {/* Full gradient vignette */}
                  <div
                    className="absolute inset-0 z-10 pointer-events-none"
                    style={{
                      background: 'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0) 50%, rgba(11,13,18,0.20) 80%, rgba(11,13,18,0.95) 100%)',
                    }}
                  />

                  {/* Top-left: price + rating */}
                  <div className="absolute top-3.5 left-3.5 z-20 pointer-events-none">
                    <p
                      className="text-white font-sans font-semibold text-lg leading-none tracking-tight"
                      style={{ textShadow: '0 1px 8px rgba(0,0,0,0.7)' }}
                    >
                      ${item.price.toFixed(2)}
                    </p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Star size={9} className="fill-amber-400 text-amber-400" />
                      <span className="text-white/70 text-[10px] font-sans">
                        {rating} · {reviews}+ reviews
                      </span>
                    </div>
                  </div>

                  {/* Popular badge */}
                  {item.popular && (
                    <div className="absolute top-3.5 right-3.5 z-20 pointer-events-none">
                      <span
                        className="text-[8px] font-sans font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full flex items-center gap-1"
                        style={{
                          background: 'rgba(255,90,38,0.18)',
                          backdropFilter: 'blur(8px)',
                          border: '1px solid rgba(255,90,38,0.30)',
                          color: '#FF7A50',
                        }}
                      >
                        <Flame size={8} /> Popular
                      </span>
                    </div>
                  )}

                  {/* Bottom frosted tray */}
                  <div
                    className="absolute bottom-0 left-0 right-0 z-20 p-3.5 flex items-end justify-between gap-3"
                    style={{
                      background: 'linear-gradient(0deg, rgba(11,13,18,0.92) 0%, rgba(11,13,18,0.55) 60%, transparent 100%)',
                    }}
                  >
                    <div className="flex-grow min-w-0">
                      <h3 className="font-sans font-semibold text-white/95 text-[15px] leading-snug truncate tracking-tight">
                        {item.name}
                      </h3>
                      <p className="text-[11px] text-white/45 font-sans leading-snug mt-0.5 line-clamp-1">
                        {item.description}
                      </p>
                    </div>

                    {/* Arrow CTA */}
                    <div
                      className="shrink-0 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:shadow-[0_0_12px_rgba(255,90,38,0.40)]"
                      style={{
                        background: '#FF5A26',
                        border: '1px solid rgba(255,255,255,0.15)',
                      }}
                    >
                      <ChevronRight size={14} className="text-white" strokeWidth={2.5} />
                    </div>
                  </div>
                </Link>
              );
            })
          ) : (
            <div
              className="text-center py-16 rounded-3xl animate-scale-up"
              style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)' }}
            >
              <span className="text-4xl opacity-30">🍽</span>
              <h3 className="font-sans font-semibold text-white/50 mt-3 text-base">Nothing here yet</h3>
              <p className="text-xs text-white/25 mt-1 max-w-[200px] mx-auto font-sans leading-relaxed">
                No dishes in this category currently.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
