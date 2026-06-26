'use client';

import React, { useState, useTransition, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ViewTransition } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronLeft,
  ShoppingCart,
  Star,
  MapPin,
  Flame,
  Clock,
  Minus,
  Plus,
  ArrowRight,
  Send,
} from 'lucide-react';
import { addToCart } from '@/app/actions/cartActions';
import { getMenuItemReviews, submitMenuItemReview } from '@/app/actions/reviewActions';
import { supabase } from '@/utils/supabase/client';
import CallWaiterButton from '@/components/CallWaiterButton';
import dynamic from 'next/dynamic';

const AIRecommendations = dynamic(() => import('@/components/AIRecommendations'), {
  ssr: false,
  loading: () => (
    <div className="mt-8">
      <div className="flex gap-3 overflow-hidden px-5">
        {[1, 2, 3].map((i) => (
          <div key={i} className="shrink-0 w-[148px] h-[216px] rounded-2xl bg-[#15171E] border border-white/5 animate-pulse" />
        ))}
      </div>
    </div>
  )
});

// ─── Types ──────────────────────────────────────────────────────────────────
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
  imageUrl: string;
  category: string;
  description: string;
  popular: boolean;
  kcal?: string;
  time?: string;
  location?: string;
  chef?: string;
  chefEmail?: string;
  chefAvatar?: string;
  rating?: number | null;
  reviewsCount?: number | null;
}

interface ItemDetailClientProps {
  item: MenuItem;
  sessionId: string;
  tableNumber: string;
  allMenuItems?: MenuItem[];
}

// ─── Component ──────────────────────────────────────────────────────────────
export default function ItemDetailClient({ item, sessionId, tableNumber, allMenuItems = [] }: ItemDetailClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [quantity, setQuantity] = useState(1);

  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // ── Reviews state ──────────────────────────────────────────────────────────
  interface Review {
    id: string;
    item_id: string;
    reviewer_name: string;
    rating: number;
    comment?: string;
    created_at: string;
  }
  const [reviewsList, setReviewsList] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [localRating, setLocalRating] = useState<string>('');
  const [localReviewsCount, setLocalReviewsCount] = useState<number>(0);
  const [ratingInput, setRatingInput] = useState(5);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const [commentInput, setCommentInput] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // framer-motion handles all entrance animations declaratively — no manual state needed

  // Apply premium dark theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'obsidian');
    return () => { document.documentElement.removeAttribute('data-theme'); };
  }, []);

  // Cart fetch
  useEffect(() => {
    async function fetchCart() {
      const { data, error } = await supabase.from('cart_items').select('*').eq('session_id', sessionId);
      if (!error && data) setCartItems(data);
    }
    fetchCart();
  }, [sessionId]);

  // Realtime cart sync
  useEffect(() => {
    const channel = supabase
      .channel(`cart_items_item_details_${sessionId}`)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'cart_items',
        filter: `session_id=eq.${sessionId}`,
      }, (payload) => {
        const { eventType, new: newRecord, old: oldRecord } = payload;
        if (eventType === 'INSERT') {
          setCartItems((prev) => prev.some((c) => c.id === newRecord.id) ? prev : [...prev, newRecord as CartItem]);
        } else if (eventType === 'UPDATE') {
          setCartItems((prev) => prev.map((c) => (c.id === newRecord.id ? (newRecord as CartItem) : c)));
        } else if (eventType === 'DELETE') {
          setCartItems((prev) => prev.filter((c) => c.id !== oldRecord.id));
        }
      }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [sessionId]);

  const cartCount = useMemo(() => {
    return cartItems.filter((c) => c.status === 'added').reduce((sum, c) => sum + c.quantity, 0);
  }, [cartItems]);

  // ── Reviewer name pre-fill from localStorage ──
  const [reviewerNameInput, setReviewerNameInput] = useState<string>('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedName = localStorage.getItem('dineai_guest_nickname');
      if (savedName) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setReviewerNameInput(savedName);
      }
    }
  }, []);

  useEffect(() => {
    async function loadReviews() {
      // Seed from server props immediately so UI shows real values before DB response
      if (item.rating !== undefined && item.rating !== null) {
        setLocalRating(Number(item.rating).toFixed(1));
      }
      if (item.reviewsCount !== undefined && item.reviewsCount !== null) {
        setLocalReviewsCount(item.reviewsCount);
      }

      setLoadingReviews(true);
      const res = await getMenuItemReviews(item.id);
      if (res.success && res.reviews) {
        setReviewsList(res.reviews);
        if (res.reviews.length > 0) {
          const totalRating = res.reviews.reduce((sum: number, r: Review) => sum + r.rating, 0);
          setLocalRating((totalRating / res.reviews.length).toFixed(1));
          setLocalReviewsCount(res.reviews.length);
        } else if (item.rating === undefined || item.rating === null) {
          setLocalRating('');
          setLocalReviewsCount(0);
        }
      }
      setLoadingReviews(false);
    }
    loadReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(false);
    const guestToken = localStorage.getItem('dineai_guest_token');
    if (!guestToken) { setSubmitError('Session expired. Please join the table again.'); return; }
    if (!commentInput.trim()) { setSubmitError('Please write a comment.'); return; }
    setSubmittingReview(true);
    const result = await submitMenuItemReview({ itemId: item.id, guestToken, sessionId, rating: ratingInput, comment: commentInput, reviewerName: reviewerNameInput, tableNumber });
    setSubmittingReview(false);
    if (result.success) {
      setSubmitSuccess(true);
      setCommentInput('');
      if (reviewerNameInput.trim()) localStorage.setItem('dineai_guest_nickname', reviewerNameInput.trim());
      const res = await getMenuItemReviews(item.id);
      if (res.success && res.reviews) {
        setReviewsList(res.reviews);
        const totalRating = res.reviews.reduce((sum, r) => sum + r.rating, 0);
        setLocalRating((totalRating / res.reviews.length).toFixed(1));
        setLocalReviewsCount(res.reviews.length);
      }
      setTimeout(() => setSubmitSuccess(false), 3000);
    } else {
      setSubmitError(result.error || 'Failed to submit review.');
    }
  };

  // ── Derived rating display ─────────────────────────────────────────────────
  const { rating, reviews } = useMemo(() => {
    const finalRating = localRating || (item.rating !== undefined && item.rating !== null ? Number(item.rating).toFixed(1) : null);
    const finalReviewsCount = localReviewsCount || item.reviewsCount;
    if (finalRating !== null) return { rating: finalRating, reviews: finalReviewsCount || 0 };
    const charSum = item.name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return { rating: ((charSum % 5) * 0.1 + 4.5).toFixed(1), reviews: Math.floor((charSum * 7) % 400 + 80) };
  }, [item, localRating, localReviewsCount]);

  // ── Cart action ────────────────────────────────────────────────────────────
  const handleAction = (type: 'add' | 'order') => {
    setError(null);
    const guestToken = localStorage.getItem('dineai_guest_token');
    if (!guestToken) { setError('Session expired. Please join the table again.'); return; }
    startTransition(async () => {
      const result = await addToCart({ sessionId, guestToken, itemId: item.id, quantity });
      if (result.success) {
        if (type === 'order') router.push(`/t/${tableNumber}/cart`);
        else router.push(`/t/${tableNumber}/menu`, {
          transitionTypes: ['nav-back'],
        });
      } else {
        setError(result.error || 'Failed to add item to cart.');
      }
    });
  };

  // ── Back navigation ────────────────────────────────────────────────────────
  const handleBack = (e: React.MouseEvent) => {
    e.preventDefault();
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push(`/t/${tableNumber}/menu`, {
        transitionTypes: ['nav-back'],
      });
    }
  };

  // ── Meta tags ─────────────────────────────────────────────────────────────
  const metaTags = [
    { label: item.location || 'Boston', icon: <MapPin size={13} /> },
    { label: item.kcal || '580 Kcal', icon: <Flame size={13} /> },
    { label: item.time || '25 min', icon: <Clock size={13} /> },
  ];

  // ── Framer Motion animation variants ──────────────────────────────────────
  const pageVariants = {
    initial: { opacity: 0, y: 30 },
    animate: { opacity: 1, y: 0 },
  } as const;

  const heroVariants = {
    initial: { opacity: 0, scale: 0.95 },
    animate: { opacity: 1, scale: 1 },
  } as const;

  const contentVariants = {
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
  } as const;

  const EASE_PREMIUM = [0.22, 1, 0.36, 1] as const;

  return (
    <motion.div
      className="flex-grow min-h-full flex flex-col antialiased overflow-hidden relative"
      style={{ background: '#0B0D12' }}
      variants={pageVariants}
      initial="initial"
      animate="animate"
      transition={{ duration: 0.5, ease: EASE_PREMIUM }}
    >
      {/* ── Ambient glows ─────────────────────────────────────────────── */}
      <div
        className="absolute top-[35vh] left-1/2 -translate-x-1/2 w-96 h-48 rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(ellipse, rgba(255,90,38,0.09) 0%, transparent 70%)' }}
      />

      {/* ── TOP NAV — transparent, floats over hero ───────────────────── */}
      <header
        className="absolute top-0 left-0 right-0 z-30 px-5 pt-10 pb-4 flex items-center justify-between"
        style={{ viewTransitionName: 'detail-header' }}
      >
        <Link
          href={`/t/${tableNumber}/menu`}
          onClick={handleBack}
          className="w-10 h-10 rounded-2xl flex items-center justify-center text-white transition-all cursor-pointer hover:scale-105 active:scale-95 hover:bg-white/10"
          style={{
            background: 'rgba(0,0,0,0.45)',
            backdropFilter: 'blur(16px)',
            border: '1px solid rgba(255,255,255,0.15)',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
          }}
        >
          <ChevronLeft size={20} strokeWidth={2.5} />
        </Link>

        <div className="flex items-center gap-2.5">
          <CallWaiterButton sessionId={sessionId} tableNumber={tableNumber} size="sm" />

          <Link
            href={`/t/${tableNumber}/cart`}
            className="relative w-10 h-10 rounded-2xl flex items-center justify-center text-white transition-all cursor-pointer"
            style={{
              background: 'rgba(0,0,0,0.35)',
              backdropFilter: 'blur(16px)',
              border: '1px solid rgba(255,255,255,0.12)',
            }}
          >
            <ShoppingCart size={18} strokeWidth={2} />
            {cartCount > 0 && (
              <span
                className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full text-[8px] font-bold text-white"
                style={{ background: '#FF5A26', border: '1.5px solid #0B0D12' }}
              >
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </header>

      {/* ── HERO IMAGE — Framer Motion scale-in + shared element morph ────── */}
      <motion.div
        className="relative w-full shrink-0 select-none"
        style={{ height: '42vh' }}
        variants={heroVariants}
        initial="initial"
        animate="animate"
        transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
      >
        <ViewTransition name={`item-img-${item.id}`} share="morph">
          <div className="w-full h-full overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.imageUrl}
              alt={item.name}
              className="w-full h-full object-cover"
              style={{ filter: 'brightness(0.88) saturate(1.1)' }}
            />
          </div>
        </ViewTransition>

        {/* Bottom fade — image bleeds into content sheet */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(to bottom, rgba(0,0,0,0) 45%, rgba(11,13,18,0.6) 75%, rgba(11,13,18,1) 100%)',
          }}
        />

        {/* Subtle warm glow on the image itself */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: 'radial-gradient(ellipse at 50% 80%, rgba(255,90,38,0.08) 0%, transparent 65%)',
          }}
        />

        {/* Popular badge */}
        {item.popular && (
          <div className="absolute top-16 left-5 z-20">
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
      </motion.div>

      {/* ── CONTENT SHEET — framer-motion fade-in, staggered after hero ─── */}
      <motion.main
        className="flex-grow relative -mt-8 z-10 flex flex-col gap-5 overflow-y-auto scrollbar-none pb-36"
        style={{
          borderRadius: '2.5rem 2.5rem 0 0',
          background: '#0B0D12',
        }}
        variants={contentVariants}
        initial="initial"
        animate="animate"
        transition={{ duration: 0.5, delay: 0.2, ease: EASE_PREMIUM }}
      >
        {/* Subtle top drag handle indicator */}
        <div className="flex justify-center pt-3 pb-1 shrink-0">
          <div
            className="w-10 h-1 rounded-full"
            style={{ background: 'rgba(255,255,255,0.12)' }}
          />
        </div>

        {/* ── GLASSMORPHIC INFO CARD ── */}
        <div className="px-5">
          <div
            className="w-full rounded-[24px] p-5 flex items-start gap-4 relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.03) 100%)',
              border: '1px solid rgba(255,255,255,0.10)',
              backdropFilter: 'blur(24px)',
              WebkitBackdropFilter: 'blur(24px)',
              boxShadow: '0 8px 40px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.08)',
            }}
          >
            {/* Warm inner glow accent */}
            <div
              className="absolute inset-0 pointer-events-none rounded-[24px]"
              style={{ background: 'radial-gradient(ellipse at top left, rgba(255,90,38,0.06) 0%, transparent 60%)' }}
            />

            {/* Circular food thumbnail */}
            <div
              className="w-20 h-20 rounded-full overflow-hidden shrink-0"
              style={{
                border: '2px solid rgba(255,255,255,0.12)',
                boxShadow: '0 4px 20px rgba(0,0,0,0.5), 0 0 0 4px rgba(255,90,38,0.08)',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
            </div>

            {/* Right: name, price, rating, chef */}
            <div className="flex-grow min-w-0 flex flex-col gap-1.5">
              <h1 className="font-sans font-semibold text-white/95 text-[19px] leading-tight tracking-tight">
                {item.name}
              </h1>

              <div className="flex items-center gap-2.5 flex-wrap">
                {/* Price */}
                <span
                  className="font-sans font-semibold text-xl leading-none tracking-tight"
                  style={{ color: '#FF5A26' }}
                >
                  ${item.price.toFixed(2)}
                </span>

                {/* Rating */}
                <div className="flex items-center gap-1">
                  <Star size={11} className="fill-amber-400 text-amber-400" />
                  <span className="text-white/55 text-[11px] font-sans">{rating} / 5</span>
                  <span className="text-white/28 text-[10px] font-sans">({reviews} reviews)</span>
                </div>
              </div>

              {/* Chef */}
              <div className="flex items-center gap-2 mt-0.5">
                <div
                  className="w-7 h-7 rounded-full overflow-hidden shrink-0"
                  style={{ border: '1px solid rgba(255,255,255,0.10)' }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.chefAvatar || 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor'}
                    alt={item.chef || 'Chef'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-[11px] font-semibold text-white/75 leading-tight truncate">
                    {item.chef || 'Chef Taylor'}
                  </span>
                  <span className="text-[9px] text-white/30 font-sans truncate">
                    {item.chefEmail || 'chef@dineai.com'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── DESCRIPTION ─────────────────────────────────────────────── */}
        <div className="px-5 space-y-2">
          <h2 className="font-sans font-semibold text-[15px] text-white/90 tracking-tight">
            About this dish
          </h2>
          <p className="text-[13px] text-white/50 leading-[1.8] font-sans font-normal">
            {isExpanded ? item.description : `${item.description.slice(0, 140)}...`}
            {item.description.length > 140 && (
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="font-semibold hover:text-white ml-1.5 cursor-pointer focus:outline-none transition-colors"
                style={{ color: 'rgba(255,90,38,0.85)' }}
              >
                {isExpanded ? 'Show less' : 'Read more'}
              </button>
            )}
          </p>
        </div>

        {/* ── META TAGS ────────────────────────────────────────────────── */}
        <div className="px-5 flex gap-2 flex-wrap">
          {metaTags.map(({ label, icon }) => (
            <div
              key={label}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[11px] font-sans font-medium select-none"
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: 'rgba(255,255,255,0.50)',
              }}
            >
              <span style={{ color: 'rgba(255,90,38,0.65)' }}>{icon}</span>
              {label}
            </div>
          ))}
        </div>

        {/* ── AI SMART PAIRINGS ────────────────────────────────────────── */}
        {allMenuItems.length > 0 && (
          <AIRecommendations
            currentItem={item}
            allMenuItems={allMenuItems}
            cartItems={cartItems}
            sessionId={sessionId}
            tableNumber={tableNumber}
          />
        )}

        {/* ── ACTION BAR (Order Now / Add to Cart) ───────────────────────── */}
        <div className="px-5 w-full pt-3 pb-2">
          {error && (
            <div
              className="mb-3 p-2.5 rounded-xl text-xs font-semibold text-center font-sans"
              style={{ background: 'rgba(239,68,68,0.10)', border: '1px solid rgba(239,68,68,0.20)', color: '#fca5a5' }}
            >
              {error}
            </div>
          )}

          <div className="flex items-center gap-2 w-full">
            {/* ── Quantity selector ─────────────────────────────── */}
            <div
              className="flex items-center rounded-full shrink-0"
              style={{
                background: '#15171E',
                border: '1px solid rgba(255,255,255,0.10)',
              }}
            >
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                className="w-9 h-9 rounded-full flex items-center justify-center text-white/60 hover:text-white transition-all cursor-pointer disabled:opacity-35 focus:outline-none"
              >
                <Minus size={13} strokeWidth={2.5} />
              </button>
              <span className="w-5 text-center text-[13px] font-semibold text-white/90 select-none">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-white/60 hover:text-white transition-all cursor-pointer focus:outline-none"
              >
                <Plus size={13} strokeWidth={2.5} />
              </button>
            </div>

            {/* ── Add to Cart ────────────────────────────────────── */}
            <button
              type="button"
              onClick={() => handleAction('add')}
              disabled={isPending}
              className="flex-1 h-9 px-3 whitespace-nowrap flex items-center justify-center text-white/80 font-semibold rounded-full text-[10px] uppercase tracking-wide transition-all active:scale-[0.97] cursor-pointer disabled:opacity-60 focus:outline-none"
              style={{
                background: 'rgba(255,255,255,0.06)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255,255,255,0.12)',
              }}
            >
              {isPending
                ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : 'Add to Cart'
              }
            </button>

            {/* ── Order Now ──────────────────────────────────────── */}
            <button
              type="button"
              onClick={() => handleAction('order')}
              disabled={isPending}
              className="flex-[1.2] h-9 px-3 whitespace-nowrap flex items-center justify-center gap-1.5 text-white font-semibold rounded-full text-[10px] uppercase tracking-wide transition-all active:scale-[0.97] cursor-pointer disabled:opacity-60 focus:outline-none hover:brightness-110"
              style={{
                background: '#FF5A26',
                boxShadow: '0 0 24px rgba(255,90,38,0.35), 0 4px 16px rgba(255,90,38,0.20)',
              }}
            >
              {isPending
                ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <><span>Order Now</span><ArrowRight size={14} strokeWidth={2.5} /></>
              }
            </button>
          </div>
        </div>

        {/* ── REVIEWS SECTION ──────────────────────────────────────────── */}
        <div className="px-5 space-y-4">
          <div
            className="flex items-center justify-between pb-3"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.07)' }}
          >
            <h3 className="font-sans font-semibold text-[15px] text-white/90 tracking-tight">
              Reviews
            </h3>
            <span
              className="text-[10px] font-sans font-medium text-white/35 px-2.5 py-1 rounded-lg select-none"
              style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.07)' }}
            >
              {reviews} {Number(reviews) === 1 ? 'review' : 'reviews'}
            </span>
          </div>

          {/* Review form */}
          <form
            onSubmit={handleSubmitReview}
            className="rounded-2xl p-5 space-y-4"
            style={{
              background: '#15171E',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <h4 className="font-sans font-semibold text-sm text-white/85">Write a Review</h4>

            {submitError && (
              <div
                className="p-2.5 rounded-xl text-xs text-center font-semibold font-sans"
                style={{ background: 'rgba(239,68,68,0.10)', border: '1px solid rgba(239,68,68,0.20)', color: '#fca5a5' }}
              >
                {submitError}
              </div>
            )}
            {submitSuccess && (
              <div
                className="p-2.5 rounded-xl text-xs text-center font-semibold font-sans"
                style={{ background: 'rgba(16,185,129,0.10)', border: '1px solid rgba(16,185,129,0.20)', color: '#6ee7b7' }}
              >
                Review submitted! Thank you.
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="text-xs text-white/35 font-sans">Your Rating</span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRatingInput(star)}
                    onMouseEnter={() => setHoveredStar(star)}
                    onMouseLeave={() => setHoveredStar(null)}
                    className="text-xl cursor-pointer transition-transform active:scale-125 focus:outline-none"
                  >
                    <span className={star <= (hoveredStar ?? ratingInput) ? 'text-amber-400' : 'text-white/18'}>
                      ★
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              placeholder="Your name or nickname..."
              value={reviewerNameInput}
              onChange={(e) => setReviewerNameInput(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl text-xs text-white placeholder-white/20 focus:outline-none transition-colors font-sans"
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
              onFocus={(e) => { e.target.style.borderColor = 'rgba(255,90,38,0.40)'; }}
              onBlur={(e) => { e.target.style.borderColor = 'rgba(255,255,255,0.08)'; }}
            />
            <textarea
              placeholder="Share your thoughts on this dish..."
              value={commentInput}
              onChange={(e) => setCommentInput(e.target.value)}
              required
              rows={2}
              className="w-full px-4 py-2.5 rounded-xl text-xs text-white placeholder-white/20 focus:outline-none transition-colors font-sans resize-none h-20"
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.08)',
              }}
              onFocus={(e) => { e.target.style.borderColor = 'rgba(255,90,38,0.40)'; }}
              onBlur={(e) => { e.target.style.borderColor = 'rgba(255,255,255,0.08)'; }}
            />

            <button
              type="submit"
              disabled={submittingReview}
              className="w-full h-10 text-white font-semibold rounded-full flex items-center justify-center gap-2 text-xs uppercase tracking-wider transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50"
              style={{
                background: 'linear-gradient(135deg, #FF5A26 0%, #FF3D00 100%)',
                boxShadow: '0 0 16px rgba(255,90,38,0.25)',
              }}
            >
              {submittingReview
                ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <><Send size={12} /> Submit Review</>
              }
            </button>
          </form>

          {/* Reviews list */}
          <div className="space-y-3">
            {loadingReviews ? (
              <div className="py-8 flex flex-col items-center justify-center gap-2">
                <span className="w-5 h-5 border-2 border-white/10 border-t-[#FF5A26] rounded-full animate-spin" />
                <span className="text-xs text-white/25 font-sans">Loading reviews...</span>
              </div>
            ) : reviewsList.length === 0 ? (
              <div
                className="py-8 text-center text-xs text-white/22 font-sans rounded-2xl select-none"
                style={{ border: '1px dashed rgba(255,255,255,0.08)' }}
              >
                No reviews yet. Be the first!
              </div>
            ) : (
              reviewsList.map((rev) => {
                const initial = rev.reviewer_name ? rev.reviewer_name.charAt(0).toUpperCase() : 'G';
                const formattedDate = new Date(rev.created_at).toLocaleDateString(undefined, {
                  month: 'short', day: 'numeric', year: 'numeric',
                });
                return (
                  <div
                    key={rev.id}
                    className="rounded-2xl p-4 space-y-2"
                    style={{ background: '#15171E', border: '1px solid rgba(255,255,255,0.06)' }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold select-none"
                          style={{
                            background: 'rgba(255,90,38,0.15)',
                            border: '1px solid rgba(255,90,38,0.22)',
                            color: '#FF5A26',
                          }}
                        >
                          {initial}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-xs font-semibold text-white/80 leading-tight">
                            {rev.reviewer_name || 'Guest'}
                          </span>
                          <span className="text-[9px] text-white/28 font-sans">{formattedDate}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <span key={star} className={`text-[10px] ${star <= rev.rating ? 'text-amber-400' : 'text-white/14'}`}>
                            ★
                          </span>
                        ))}
                      </div>
                    </div>
                    {rev.comment && (
                      <p
                        className="text-[11px] text-white/45 leading-relaxed font-sans pl-1.5 border-l"
                        style={{ borderColor: 'rgba(255,255,255,0.07)' }}
                      >
                        {rev.comment}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </motion.main>
    </motion.div>
  );
}

