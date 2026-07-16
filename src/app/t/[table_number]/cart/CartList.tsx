'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { updateCartItemQuantity } from '@/app/actions/cartActions';
import { supabase } from '@/utils/supabase/client';
import CheckoutButton from '@/components/CheckoutButton';
import dynamic from 'next/dynamic';

const AIRecommendations = dynamic(() => import('@/components/AIRecommendations'), {
  ssr: false,
  loading: () => (
    <div className="mt-6 -mx-4 px-5">
      <div className="flex gap-3 overflow-hidden">
        {[1, 2, 3].map((i) => (
          <div key={i} className="shrink-0 w-[148px] h-[216px] rounded-2xl bg-[#15171E] border border-white/5 animate-pulse" />
        ))}
      </div>
    </div>
  )
});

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
  imageUrl: string;
  category: string;
  description: string;
  chef?: string;
  popular?: boolean;
  rating?: number | null;
  reviewsCount?: number | null;
}

interface Payment {
  id: string;
  session_id: string;
  guest_id?: string | null;
  amount: number;
  payment_method: string;
  created_at: string;
}

interface CartListProps {
  initialCartItems: CartItem[];
  menuItems: MenuItem[];
  sessionId: string;
  tableNumber: string;
  allMenuItems?: MenuItem[];
}

export default function CartList({ initialCartItems, menuItems, sessionId, tableNumber, allMenuItems = [] }: CartListProps) {
  const router = useRouter();
  const [cartItems, setCartItems] = useState<CartItem[]>(initialCartItems);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [currentGuestId, setCurrentGuestId] = useState<string | null>(null);
  const [guestCount, setGuestCount] = useState<number>(1);

  // Redirect to success page if all ordered/served items are fully paid for this guest (paid session)
  useEffect(() => {
    if (!currentGuestId) return;

    const myCartItems = cartItems.filter((item) => item.guest_id === currentGuestId);
    if (myCartItems.length === 0) return;

    const hasOrderedOrServedPaid = myCartItems.some(
      (item) => ['ordered', 'served'].includes(item.status) && item.is_paid
    );
    const hasUnpaidActive = myCartItems.some(
      (item) => item.status === 'added' || (['ordered', 'served'].includes(item.status) && !item.is_paid)
    );
    
    if (hasOrderedOrServedPaid && !hasUnpaidActive) {
      router.push(`/t/${tableNumber}/success`);
    }
  }, [cartItems, currentGuestId, tableNumber, router]);

  // Redirect to join page if not joined (no guest token in localStorage)
  useEffect(() => {
    const guestToken = localStorage.getItem('dineai_guest_token');
    if (!guestToken) {
      window.location.href = `/t/${tableNumber}`;
    }
  }, [tableNumber]);
  
  // ── OPTIMISTIC UI: Remove React useTransition blocking ─────────────────
  // Hardcoding isPending to false allows rapid +/- clicks without UI freezing.
  const isPending = false;
  const startTransition = (fn: () => void) => fn();

  // 1. Subscribe to Supabase Realtime changes on cart_items for this session
  useEffect(() => {
    const channel = supabase
      .channel(`cart_items_page_${sessionId}_${Math.random().toString(36).slice(2)}`)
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
              if (prev.some((item) => item.id === newRecord.id)) return prev;
              return [...prev, newRecord as CartItem];
            });
          } else if (eventType === 'UPDATE') {
            setCartItems((prev) =>
              prev.map((item) => (item.id === newRecord.id ? (newRecord as CartItem) : item))
            );
          } else if (eventType === 'DELETE') {
            setCartItems((prev) => {
              const deletedId = oldRecord?.id;
              if (!deletedId) return prev;
              return prev.filter((item) => item.id !== deletedId);
            });
          }
        }
      )
      .subscribe();

    return () => {
      setTimeout(() => {
        supabase.removeChannel(channel);
      }, 0);
    };
  }, [sessionId]);

  // 2. Subscribe to payments changes for this session
  useEffect(() => {
    const fetchPayments = async () => {
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('session_id', sessionId);
      if (!error && data) {
        setPayments(data);
      }
    };
    fetchPayments();

    const channel = supabase
      .channel(`cart_payments_page_${sessionId}_${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'payments',
          filter: `session_id=eq.${sessionId}`,
        },
        (payload) => {
          const { eventType, new: newRecord, old: oldRecord } = payload;
          if (eventType === 'INSERT') {
            setPayments((prev) => {
              const newPayment = newRecord as any; // Cast as any or Payment to fix the build error
              if (prev.some((p) => p.id === newPayment.id)) return prev;
              return [...prev, newPayment];
            });
          } else if (eventType === 'UPDATE') {
            setPayments((prev) =>
              prev.map((p) => (p.id === newRecord.id ? (newRecord as any) : p))
            );
          } else if (eventType === 'DELETE') {
            const deletedId = oldRecord?.id;
            setPayments((prev) => prev.filter((p) => p.id !== deletedId));
          }
        }
      )
      .subscribe();

    return () => {
      setTimeout(() => {
        supabase.removeChannel(channel);
      }, 0);
    };
  }, [sessionId]);



  // 3. Fetch guest ID and count
  useEffect(() => {
    const fetchGuestInfo = async () => {
      const guestToken = localStorage.getItem('dineai_guest_token');
      if (!guestToken) return;

      const { data: guestData, error: guestError } = await supabase
        .from('guests')
        .select('id')
        .eq('session_id', sessionId)
        .eq('guest_token', guestToken)
        .maybeSingle();

      if (!guestError && guestData) {
        setCurrentGuestId(guestData.id);
      }

      const { count, error: countError } = await supabase
        .from('guests')
        .select('id', { count: 'exact', head: true })
        .eq('session_id', sessionId);

      if (!countError && count !== null) {
        setGuestCount(count > 0 ? count : 1);
      }
    };

    fetchGuestInfo();
  }, [sessionId]);

  // 4. Subscribe to guests updates to keep count in sync
  useEffect(() => {
    const channel = supabase
      .channel(`cart_guests_${sessionId}_${Math.random().toString(36).slice(2)}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'guests',
          filter: `session_id=eq.${sessionId}`,
        },
        () => {
          const fetchCount = async () => {
            const { count } = await supabase
              .from('guests')
              .select('id', { count: 'exact', head: true })
              .eq('session_id', sessionId);
            if (count !== null) {
              setGuestCount(count > 0 ? count : 1);
            }
          };
          fetchCount();
        }
      )
      .subscribe();

    return () => {
      setTimeout(() => {
        supabase.removeChannel(channel);
      }, 0);
    };
  }, [sessionId]);

  const handleQuantityChange = (cartItemId: string, currentQty: number, delta: number) => {
    const nextQty = currentQty + delta;

    // Optimistic UI Update: change state locally first
    setCartItems((prev) => {
      if (nextQty <= 0) {
        return prev.filter((item) => item.id !== cartItemId);
      } else {
        return prev.map((item) =>
          item.id === cartItemId ? { ...item, quantity: nextQty } : item
        );
      }
    });

    startTransition(async () => {
      const result = await updateCartItemQuantity(cartItemId, nextQty);
      if (!result.success) {
        console.error('Failed to update cart item quantity on server:', result.error);
      }
    });
  };

  // Display unpaid, non-cancelled items in cart listing
  const activeCartItems = useMemo(() => {
    return cartItems.filter((item) =>
      item.status === 'added' ||
      (['ordered', 'served'].includes(item.status) && !item.is_paid)
    );
  }, [cartItems]);

  const totalPaid = useMemo(() => {
    const sessionTotalPaid = payments.reduce((sum, p) => sum + Number(p.amount), 0);

    // Find already paid items in ['ordered', 'served'] status
    const paidItems = cartItems.filter((item) => ['ordered', 'served'].includes(item.status) && item.is_paid);

    let paidItemsSubtotal = 0;
    paidItems.forEach((item) => {
      const matchedMenu = menuItems.find((menu) => menu.id === item.item_id);
      if (matchedMenu) {
        paidItemsSubtotal += matchedMenu.price * item.quantity;
      }
    });

    const paidBillTotal = paidItemsSubtotal > 0 ? (paidItemsSubtotal + 100.00) : 0;
    return Math.max(0, sessionTotalPaid - paidBillTotal);
  }, [payments, cartItems, menuItems]);

  const itemsWithPricing = useMemo(() => {
    return activeCartItems
      .map((item) => {
        const matchedMenu = menuItems.find((menu) => menu.id === item.item_id);
        if (!matchedMenu) return null;
        return {
          ...item,
          name: matchedMenu.name,
          price: matchedMenu.price,
          imageUrl: matchedMenu.imageUrl,
          category: matchedMenu.category,
          chef: matchedMenu.chef,
          rating: matchedMenu.rating,
          totalItemPrice: matchedMenu.price * item.quantity,
        };
      })
      .filter(Boolean) as Array<{
        id: string;
        session_id: string;
        guest_id: string;
        item_id: string;
        quantity: number;
        status: string;
        name: string;
        price: number;
        imageUrl: string;
        category: string;
        chef?: string;
        rating?: number | null;
        totalItemPrice: number;
      }>;
  }, [activeCartItems, menuItems]);

  const subtotal = useMemo(() => {
    return itemsWithPricing.reduce((sum, item) => sum + item.totalItemPrice, 0);
  }, [itemsWithPricing]);

  const deliveryFee = 100.00;
  const total = subtotal + deliveryFee;

  const myItemsTotal = useMemo(() => {
    if (!currentGuestId) return 0;

    // Filter unpaid items for the current guest
    const myUnpaidItems = itemsWithPricing.filter(
      (item) => item.guest_id === currentGuestId
    );

    const guestUnpaidSubtotal = myUnpaidItems.reduce((sum, item) => sum + item.totalItemPrice, 0);
    if (guestUnpaidSubtotal === 0) return 0;

    // Delivery fee share split equally
    const myDeliveryFeeShare = 100.00 / guestCount;
    return guestUnpaidSubtotal + myDeliveryFeeShare;
  }, [itemsWithPricing, currentGuestId, guestCount]);

  const hasAddedItems = useMemo(() => {
    return itemsWithPricing.some((item) => item.status === 'added');
  }, [itemsWithPricing]);

  if (itemsWithPricing.length === 0) {
    return (
      <div className="flex-grow flex flex-col items-center justify-center text-center p-8 border border-white/5 rounded-3xl bg-[#0B0D12] min-h-[350px] animate-scale-up font-sans text-white">
        <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mb-4 text-white/40">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="w-7 h-7"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
            />
          </svg>
        </div>
        <h2 className="text-xl font-syne font-bold">Your cart is empty</h2>
        <p className="text-xs text-white/60 mt-2 max-w-[240px] leading-relaxed">
          Select delicious items from our culinary menu to place an order.
        </p>
        <Link
          href={`/t/${tableNumber}/menu`}
          className="mt-6 inline-flex bg-[#FF5500] hover:bg-[#FF6611] text-white text-xs font-black uppercase tracking-widest px-6 py-3.5 rounded-full transition-all active:scale-95 shadow-md shadow-[#FF5500]/10"
        >
          Browse Menu
        </Link>
      </div>
    );
  }

  return (
    <div className={`flex-grow flex flex-col justify-between transition-opacity duration-300 ${isPending ? 'opacity-70' : 'opacity-100'}`}>

      {/* Partially paid status banner */}
      {totalPaid > 0 && totalPaid < (total - 0.01) && (
        <div className="p-3 bg-[#FF5500]/10 border border-[#FF5500]/20 text-[#FF5500] text-[11px] rounded-2xl text-center font-bold animate-pulse mb-4 font-sans">
          Partially Paid: Rs. {totalPaid.toFixed(2)} of Rs. {total.toFixed(2)} has been paid by your table. Please checkout to settle the remaining balance.
        </div>
      )}

      {/* 1. Items List */}
      <div className="flex-grow space-y-3">
        {itemsWithPricing.map((item, idx) => {
          // Get rating from DB, or use dynamic rating calculation matching the mockup as fallback
          const rating = item.rating !== undefined && item.rating !== null
            ? Number(item.rating).toFixed(1)
            : (((item.name.split('').reduce((acc: number, char: string) => acc + char.charCodeAt(0), 0) % 5) * 0.1) + 4.5).toFixed(1);

          const delayClass =
            idx % 3 === 0 ? 'delay-100' :
              idx % 3 === 1 ? 'delay-200' :
                'delay-300';

          return (
            <div
              key={item.id}
              className={`flex items-center gap-4 p-4 rounded-2xl bg-[#15171E] border border-white/5 w-full animate-slide-up ${delayClass}`}
            >
              {/* Item Image */}
              <div className="relative w-20 h-20 rounded-2xl overflow-hidden shrink-0 bg-white/5 border border-white/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Item Details */}
              <div className="flex-grow min-w-0 flex flex-col gap-1 font-sans">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-white font-bold text-[15px] leading-snug truncate">
                    {item.name}
                  </h3>
                  <div className="flex items-center gap-1 text-[11px] text-neutral-300 font-bold shrink-0 select-none">
                    <span className="text-[#FF5500]">★</span>
                    <span>{rating}</span>
                  </div>
                </div>

                <p className="text-xs text-neutral-400 font-semibold leading-none select-none">
                  By {item.chef || 'Taylor Lois'}
                </p>

                <div className="flex items-center justify-between mt-2">
                  <span className="font-sans font-black text-white text-base">
                    Rs. {item.price.toFixed(2)}
                  </span>

                  {item.status === 'added' ? (
                    /* Quantity controls pill shape */
                    <div className="flex items-center rounded-full shrink-0 bg-[#0B0D12] border border-white/5 p-1 gap-1">
                      <button
                        onClick={() => handleQuantityChange(item.id, item.quantity, -1)}
                        disabled={isPending}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-white/60 hover:text-white transition-all cursor-pointer disabled:opacity-35 focus:outline-none"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12h-15" /></svg>
                      </button>
                      <span className="text-sm font-medium text-white/90 min-w-[20px] text-center select-none">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => handleQuantityChange(item.id, item.quantity, 1)}
                        disabled={isPending}
                        className="w-7 h-7 rounded-full flex items-center justify-center text-white/60 hover:text-white transition-all cursor-pointer focus:outline-none"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
                      </button>
                    </div>
                  ) : (
                    /* Sleek Status badge for ordered/served items */
                    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full uppercase text-[10px] tracking-wider font-bold select-none ${item.status === 'served' ? 'bg-green-500/10 text-green-400' : 'bg-orange-500/10 text-orange-400'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${item.status === 'served' ? 'bg-green-400' : 'bg-orange-400 animate-pulse'}`} />
                      <span>{item.status}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Voucher Code Section */}
      <div className="bg-white/5 border border-white/5 rounded-2xl p-3.5 flex items-center gap-3 mt-6 w-full select-none animate-slide-up delay-200 hover:bg-white/10 focus-within:bg-white/10 focus-within:border-white/10 transition-all cursor-text">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5 text-[#FF5A26] shrink-0">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 6v.75m0 3v.75m0 3v.75m0 3V18m-9-12h12c1.38 0 2.5 1.12 2.5 2.5V10c0 .28-.22.5-.5.5h-.75a2.25 2.25 0 0 0-2.25 2.25v.5a2.25 2.25 0 0 0 2.25 2.25h.75c.28 0 .5.22.5.5v2c0 1.38-1.12 2.5-2.5 2.5H7.5A2.5 2.5 0 0 1 5 16.5V14c0-.28.22-.5.5-.5h.75A2.25 2.25 0 0 0 8.5 11.25v-.5A2.25 2.25 0 0 0 6.25 8.5H5.5a.5.5 0 0 1-.5-.5V8A2.5 2.5 0 0 1 7.5 5.5Z" />
        </svg>
        <input
          type="text"
          placeholder="Enter your voucher code"
          className="flex-grow bg-transparent border-none outline-none text-[13px] font-medium text-white placeholder-gray-500 font-sans"
        />
        <button className="text-gray-300 hover:text-[#FF5A26] transition-colors shrink-0 cursor-pointer">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
          </svg>
        </button>
      </div>

      {/* AI Smart Pairings — between voucher and subtotal receipt */}
      {allMenuItems.length > 0 && (
        <div className="mt-6 -mx-4 px-0">
          <AIRecommendations
            allMenuItems={allMenuItems}
            cartItems={itemsWithPricing}
            excludeIds={itemsWithPricing.map((i) => i.item_id)}
            sessionId={sessionId}
            tableNumber={tableNumber}
            title="Frequently Ordered Together"
          />
        </div>
      )}

      {/* 3. Price Calculations Summary */}
      <div className="mt-8 space-y-3 font-sans text-sm select-none animate-slide-up delay-300 px-1">
        <div className="flex justify-between items-center">
          <span className="text-gray-300 font-medium">Subtotal</span>
          <span className="font-bold text-white">Rs. {subtotal.toFixed(2)}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-300 font-medium">Service Charge</span>
          <span className="font-bold text-white">Rs. {deliveryFee.toFixed(2)}</span>
        </div>
        <div className="flex justify-between items-center pt-4 border-t border-white/10 mt-4">
          <span className="text-lg font-bold text-white">Total Amount</span>
          <span className="text-2xl font-black text-white">Rs. {total.toFixed(2)}</span>
        </div>
      </div>

      {/* 4. Checkout Action Bar */}
      <div className="pt-6">
        <CheckoutButton
          session_id={sessionId}
          total={total}
          totalPaid={totalPaid}
          myItemsTotal={myItemsTotal}
          hasAddedItems={hasAddedItems}
          payments={payments}
        />
      </div>
    </div>
  );
}
