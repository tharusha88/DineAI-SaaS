'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/utils/supabase/client';
import CallWaiterButton from '@/components/CallWaiterButton';
import CheckoutButton from '@/components/CheckoutButton';
import { recordPayHereReturn } from '@/app/actions/paymentActions';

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
  chef?: string;
}

interface SuccessClientProps {
  tableNumber: string;
  sessionId: string;
  initialCartItems: CartItem[];
  menuItems: MenuItem[];
}

export default function SuccessClient({
  tableNumber,
  sessionId,
  initialCartItems,
  menuItems,
}: SuccessClientProps) {
  const [cartItems, setCartItems] = useState<CartItem[]>(initialCartItems);
  const [payments, setPayments] = useState<any[]>([]);
  const [brandName, setBrandName] = useState('DineAI');
  const [showCompletePopup, setShowCompletePopup] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();

  // Handle PayHere return - record payment when redirected back from PayHere
  useEffect(() => {
    const orderId = searchParams.get('order_id');
    if (!orderId) return;

    const guestToken = localStorage.getItem('dineai_guest_token');
    if (!guestToken) return;

    // Record the PayHere return (idempotent - safe to call multiple times)
    recordPayHereReturn(orderId, sessionId, guestToken).then((result) => {
      if (result.success) {
        console.log('Payment record processed:', orderId);
        // Immediately refresh the local payments list
        supabase
          .from('payments')
          .select('*')
          .eq('session_id', sessionId)
          .then(({ data }) => {
            if (data) setPayments(data);
          });
      }
    }).catch(console.error);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Redirect to join page if not joined (no guest token in localStorage)
  useEffect(() => {
    const guestToken = localStorage.getItem('dineai_guest_token');
    if (!guestToken) {
      window.location.href = `/t/${tableNumber}`;
    }
  }, [tableNumber]);

  useEffect(() => {
    const savedName = localStorage.getItem('dineai_brand_name');
    if (savedName) setBrandName(savedName);
  }, []);

  // Sync with Supabase Realtime to update status (e.g. from 'ordered' to 'served')
  useEffect(() => {
    const channel = supabase
      .channel(`success_cart_changes_${sessionId}`)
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
      supabase.removeChannel(channel);
    };
  }, [sessionId]);

  // Fetch initial payments and subscribe to updates
  useEffect(() => {
    const fetchPayments = async () => {
      const { data, error } = await supabase
        .from('payments')
        .select('*')
        .eq('session_id', sessionId);
      if (error) {
        console.error('Error fetching payments:', error);
      } else if (data) {
        setPayments(data);
      }
    };
    fetchPayments();

    const channel = supabase
      .channel(`success_payments_changes_${sessionId}`)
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
              if (prev.some((p) => p.id === newRecord.id)) return prev;
              return [...prev, newRecord];
            });
          } else if (eventType === 'UPDATE') {
            setPayments((prev) =>
              prev.map((p) => (p.id === newRecord.id ? newRecord : p))
            );
          } else if (eventType === 'DELETE') {
            setPayments((prev) => {
              const deletedId = oldRecord?.id;
              if (!deletedId) return prev;
              return prev.filter((p) => p.id !== deletedId);
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [sessionId]);

  // Set the theme to obsidian on mount
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'obsidian');
    return () => {
      document.documentElement.removeAttribute('data-theme');
    };
  }, []);

  // Filter items that have been ordered, served, or cancelled
  const orderedItems = useMemo(() => {
    return cartItems.filter((item) => ['ordered', 'served', 'cancelled'].includes(item.status));
  }, [cartItems]);

  const addedCount = useMemo(() => {
    return cartItems
      .filter((item) => item.status === 'added')
      .reduce((sum, item) => sum + item.quantity, 0);
  }, [cartItems]);

  const itemsWithPricing = useMemo(() => {
    return orderedItems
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
          totalItemPrice: matchedMenu.price * item.quantity,
        };
      })
      .filter(Boolean) as Array<CartItem & {
        name: string;
        price: number;
        imageUrl: string;
        category: string;
        chef?: string;
        totalItemPrice: number;
      }>;
  }, [orderedItems, menuItems]);

  const subtotal = useMemo(() => {
    return itemsWithPricing.reduce((sum, item) => sum + item.totalItemPrice, 0);
  }, [itemsWithPricing]);

  const groupedItems = useMemo(() => {
    const groups: { [key: string]: typeof itemsWithPricing[0] } = {};
    for (const item of itemsWithPricing) {
      if (groups[item.item_id]) {
        groups[item.item_id].quantity += item.quantity;
        groups[item.item_id].totalItemPrice += item.totalItemPrice;
      } else {
        groups[item.item_id] = { ...item };
      }
    }
    return Object.values(groups);
  }, [itemsWithPricing]);

  const deliveryFee = 100.00;
  const total = subtotal + deliveryFee;

  const currentPayment = useMemo(() => {
    const orderId = searchParams.get('order_id');
    if (!orderId) return null;
    return payments.find((p) => p.payment_method === `payhere:${orderId}`);
  }, [payments, searchParams]);

  const hasPaidShare = useMemo(() => {
    const guestToken = typeof window !== 'undefined' ? localStorage.getItem('dineai_guest_token') : null;
    if (!guestToken) return false;
    const shortToken = guestToken.slice(0, 8);
    return payments.some((p) => p.payment_method && p.payment_method.includes(`Guest-${shortToken}`));
  }, [payments]);

  // Determine current preparation stage
  // Stage 1: Order Confirmed (always true once placed)
  // Stage 2: Culinary Prep (any item has status 'ordered')
  // Stage 3: Served (all items have status 'served' or 'cancelled')
  const currentStage = useMemo(() => {
    if (itemsWithPricing.length === 0) return 1;
    const allServed = itemsWithPricing.every((item) => item.status === 'served' || item.status === 'cancelled');
    if (allServed) return 3;
    const hasOrdered = itemsWithPricing.some((item) => item.status === 'ordered');
    if (hasOrdered) return 2;
    return 2; // Default to prep stage
  }, [itemsWithPricing]);

  // Calculate dynamic maximum prep time estimation
  const estPrepTime = useMemo(() => {
    // Basic dynamic mock based on item count, e.g. 15-20 min base plus 2 mins per item
    if (itemsWithPricing.length === 0) return '15-20 min';
    const totalQty = itemsWithPricing.reduce((sum, item) => sum + item.quantity, 0);
    const minutes = Math.max(12, 10 + totalQty * 3);
    return `${minutes} min`;
  }, [itemsWithPricing]);

  const totalPaid = useMemo(() => {
    return payments.reduce((sum, p) => sum + Number(p.amount), 0);
  }, [payments]);

  const paymentStatus = useMemo(() => {
    const allPaid = itemsWithPricing.length > 0 && itemsWithPricing.every((item) => item.is_paid === true);
    if (allPaid || (total > 100.00 && totalPaid >= total - 0.05)) {
      return 'paid';
    }
    if (totalPaid > 0) {
      return 'partial';
    }
    return 'pending';
  }, [itemsWithPricing, totalPaid, total]);

  const isPaid = paymentStatus === 'paid';

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;
    if (currentStage === 3 && isPaid) {
      setShowCompletePopup(true);
      timeoutId = setTimeout(() => {
        handleLogout();
      }, 120000); // 2 minutes auto-logout
    } else {
      setShowCompletePopup(false);
    }
    return () => clearTimeout(timeoutId);
  }, [currentStage, isPaid]);

  const handleLogout = () => {
    localStorage.removeItem('dineai_guest_token');
    localStorage.removeItem('dineai_guest_nickname');
    router.push(`/t/${tableNumber}`);
  };

  const handleOrderMore = () => {
    setShowCompletePopup(false);
    router.push(`/t/${tableNumber}/menu`);
  };

  return (
    <div className="flex-grow bg-[#0B0D12] text-white flex flex-col antialiased relative overflow-y-auto overflow-x-hidden scrollbar-none pb-12 w-full h-full select-none">
      {/* Background Decorative Glows */}
      <div className="absolute top-[-80px] left-[-80px] w-80 h-80 rounded-full bg-[#FF5A26]/8 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-80px] right-[-80px] w-80 h-80 rounded-full bg-[#FF5A26]/5 blur-[120px] pointer-events-none" />

      {/* Decorative vertical lines / grid styling */}
      <div className="absolute right-6 top-0 bottom-0 w-[1px] bg-white/5 pointer-events-none hidden md:block" />

      {/* Header Section */}
      <header className="w-full bg-[#0B0D12]/80 backdrop-blur-md border-b border-white/5 sticky top-0 z-50 px-4 py-4 transition-all shrink-0">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <Link
            href={`/t/${tableNumber}/menu`}
            className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-all cursor-pointer shadow-md group"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={3}
              stroke="currentColor"
              className="w-4 h-4 transition-transform group-hover:-translate-x-0.5"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </Link>
          
          <h1 className="text-lg font-sans font-bold tracking-tight text-white select-none">
            Tracker
          </h1>

          <div className="flex items-center gap-2">
            <CallWaiterButton sessionId={sessionId} tableNumber={tableNumber} size="sm" />
            
            <Link
              href={`/t/${tableNumber}/cart`}
              className="w-8 h-8 rounded-full bg-white/10 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-all cursor-pointer shadow-md select-none relative"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2.2}
                stroke="currentColor"
                className="w-4.5 h-4.5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"
                />
              </svg>
              {addedCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-primary text-white text-[8px] font-black w-4.5 h-4.5 rounded-full flex items-center justify-center border border-[#061E29] animate-scale-up">
                  {addedCount}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>

      {/* Content wrapper */}
      <main className="flex-grow max-w-md mx-auto w-full px-4 pt-8 space-y-6 relative z-10 flex flex-col justify-start">
        
        {/* Animated Checkmark and Success title */}
        <div className="text-center space-y-4 pt-4 animate-scale-up">
          <div className="flex justify-center">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-[#FF5A26]/10 text-[#FF5A26] border border-[#FF5A26]/20 relative shadow-[0_0_40px_rgba(255,90,38,0.2)] animate-bounce-check">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={3}
                stroke="currentColor"
                className="w-10 h-10 text-[#FF5A26]"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
              </svg>
              {/* Outer pulsing ring */}
              <div className="absolute inset-0 rounded-full border border-[#FF5A26]/30 animate-ping opacity-20 pointer-events-none" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="inline-flex px-3.5 py-1.5 rounded-full bg-[#FF5A26]/10 text-[#FF5A26] border border-[#FF5A26]/25 text-[10px] font-bold uppercase tracking-widest font-sans">
              Success
            </div>
            <h1 className="text-3xl font-sans font-extrabold tracking-tight text-white">
              Sent to Kitchen!
            </h1>
            <p className="text-xs text-neutral-400 max-w-[290px] mx-auto leading-relaxed font-sans font-medium">
              We have received your culinary choices. Chef is starting prep shortly. Enjoy your experience at station <span className="text-white font-bold">Table {tableNumber}</span>.
            </p>
          </div>
        </div>

        {/* Dynamic Stepper Section */}
        <div className="bg-[#15171E] border border-white/5 rounded-3xl p-5 space-y-4 shadow-xl animate-slide-up delay-200">
          <div className="flex justify-between items-center pb-2 border-b border-white/5">
            <h2 className="text-sm font-sans font-bold uppercase tracking-widest text-white">
              Live Order Tracker
            </h2>
            <div className="flex items-center gap-1.5 bg-green-500/10 text-green-400 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-green-500/20">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
              <span>Real-time Sync</span>
            </div>
          </div>

          {/* Stepper Timeline */}
          <div className="space-y-5 relative pl-4">
            {/* Vertical Connector Line */}
            <div className="absolute left-[23px] top-2 bottom-2 w-0.5 bg-neutral-800" />
            
            {/* Step 1: Confirmed */}
            <div className="flex gap-4 relative">
              <div className="absolute left-[-1px] flex items-center justify-center">
                <div className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center shadow-md shadow-primary/25 z-10">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-3 h-3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                  </svg>
                </div>
              </div>
              <div className="pl-6 flex flex-col gap-0.5">
                <span className="text-xs font-sans font-bold text-white">Order Confirmed</span>
                <span className="text-[10px] text-neutral-400 font-medium">Kitchen has registered your selection</span>
              </div>
            </div>

            {/* Step 2: Culinary Prep */}
            <div className="flex gap-4 relative">
              <div className="absolute left-[-1px] flex items-center justify-center">
                {currentStage === 2 ? (
                  <div className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center shadow-md shadow-primary/30 animate-pulse z-10">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3 h-3 animate-spin">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
                    </svg>
                  </div>
                ) : currentStage > 2 ? (
                  <div className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center shadow-md shadow-primary/25 z-10">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-3 h-3">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                    </svg>
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded-full bg-neutral-800 border border-neutral-700 text-neutral-500 flex items-center justify-center z-10" />
                )}
              </div>
              <div className="pl-6 flex flex-col gap-0.5">
                <span className={`text-xs font-sans font-bold ${currentStage >= 2 ? 'text-white' : 'text-neutral-500'}`}>
                  Gastronomy Preparation
                </span>
                <span className="text-[10px] text-neutral-400 font-medium">
                  {currentStage === 2 
                    ? `Active cooking · Est. waiting: ${estPrepTime}`
                    : currentStage > 2 
                      ? 'Culinary prep finished' 
                      : 'Waiting in queue'}
                </span>
              </div>
            </div>

            {/* Step 3: Served */}
            <div className="flex gap-4 relative">
              <div className="absolute left-[-1px] flex items-center justify-center">
                {currentStage === 3 ? (
                  <div className="w-5 h-5 rounded-full bg-green-500 text-white flex items-center justify-center shadow-md shadow-green-500/25 z-10 animate-bounce">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-3 h-3">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                    </svg>
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded-full bg-neutral-800 border border-neutral-700 text-neutral-500 flex items-center justify-center z-10">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-2.5 h-2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a9.04 9.04 0 0 1-5.714 0M3.124 7.5A8.969 8.969 0 0 1 5.292 3m13.416 0a8.969 8.969 0 0 1 2.168 4.5M12 5.75V3m-7.5 12h15M6 21a1 1 0 0 1-1-1v-4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H6Z" />
                    </svg>
                  </div>
                )}
              </div>
              <div className="pl-6 flex flex-col gap-0.5">
                <span className={`text-xs font-sans font-bold ${currentStage === 3 ? 'text-white' : 'text-neutral-500'}`}>
                  Delivered to Station
                </span>
                <span className="text-[10px] text-neutral-400 font-medium">
                  {currentStage === 3 
                    ? 'All selections served at your table. Enjoy!' 
                    : 'Served freshly at table when hot'}
                </span>
              </div>
            </div>

            {/* Step 4: Payment Status */}
            <div className="flex gap-4 relative">
              <div className="absolute left-[-1px] flex items-center justify-center">
                {paymentStatus === 'paid' ? (
                  <div className="w-5 h-5 rounded-full bg-green-500 text-white flex items-center justify-center shadow-md shadow-green-500/25 z-10 animate-scale-up">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-3 h-3">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
                    </svg>
                  </div>
                ) : paymentStatus === 'partial' ? (
                  <div className="w-5 h-5 rounded-full bg-primary/20 border border-primary/40 text-primary flex items-center justify-center shadow-md shadow-primary/15 z-10 animate-pulse">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3.5 h-3.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
                    </svg>
                  </div>
                ) : (
                  <div className="w-5 h-5 rounded-full bg-primary/10 border border-primary/40 text-primary flex items-center justify-center shadow-md shadow-primary/15 z-10 animate-pulse">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                    </svg>
                  </div>
                )}
              </div>
              <div className="pl-6 flex flex-col gap-0 w-full pr-2">
                <div className="flex items-center justify-between w-full">
                  <span className={`text-xs font-sans font-bold ${
                    paymentStatus === 'paid' ? 'text-white' : 
                    paymentStatus === 'partial' ? 'text-primary font-black' : 'text-neutral-500'
                  }`}>
                    {paymentStatus === 'paid' ? 'Payment Verified (PayHere)' : 
                     paymentStatus === 'partial' ? 'Partially Paid' : 'Awaiting Payment'}
                  </span>
                  {paymentStatus !== 'paid' && (
                    <CheckoutButton
                      session_id={sessionId}
                      total={total}
                      totalPaid={totalPaid}
                      payments={payments}
                      renderButton={(onClick) => (
                        <button 
                          onClick={onClick}
                          className="bg-[#FF5A26] hover:bg-[#FF6B3D] text-white text-[9px] font-bold px-2.5 py-1 rounded-full shadow-[0_0_10px_rgba(255,90,38,0.2)] transition-all active:scale-95 ml-2 whitespace-nowrap"
                        >
                          {hasPaidShare ? 'Pay for Others' : 'Pay Now'}
                        </button>
                      )}
                    />
                  )}
                </div>
                <span className="text-[10px] text-neutral-400 font-medium mt-1">
                  {paymentStatus === 'paid' && 'All shares paid successfully. Thank you!'}
                  {paymentStatus === 'partial' && `Paid Rs. ${totalPaid.toFixed(2)} of Rs. ${total.toFixed(2)}`}
                  {paymentStatus === 'pending' && 'Awaiting Cash/Manual Payment'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Digital Receipt Breakdown Card */}
        {itemsWithPricing.length > 0 && (
          <div className="bg-[#15171E] border border-white/5 rounded-3xl p-6 relative overflow-hidden animate-slide-up delay-300 shadow-xl">
            {/* Top Zig-zag / Decorative Border Effect */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-primary/20 via-transparent to-primary/20 pointer-events-none" />

            {/* Receipt Watermark header */}
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-[10px] font-sans font-bold uppercase tracking-widest text-[#FF5A26]">
                  GUEST RECEIPT
                </h3>
                <span className="text-[9px] text-neutral-400 font-medium">Session: {sessionId.substring(0, 8).toUpperCase()}</span>
              </div>
              <div className="text-right">
                <span className="text-xs font-sans font-bold text-white">{brandName}</span>
              </div>
            </div>

            {/* Items list */}
            <div className="space-y-4 max-h-[300px] overflow-y-auto scrollbar-none pr-1">
              {groupedItems.map((item) => (
                <div key={item.item_id} className="flex justify-between items-center py-2 border-b border-dashed border-white/5">
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Thumbnail Image */}
                    <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 border border-white/10 bg-white/5">
                      <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                    </div>
                    {/* Details */}
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-white truncate max-w-[150px]">{item.name}</h4>
                      <p className="text-[10px] text-neutral-400 font-semibold">Qty: {item.quantity}</p>
                    </div>
                  </div>
                  <div className="text-right font-sans font-bold text-xs text-white">
                    Rs. {item.totalItemPrice.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>

            {/* Price Calculations */}
            <div className="mt-6 pt-4 border-t border-dashed border-white/10 space-y-2.5 text-xs">
              <div className="flex justify-between text-neutral-400">
                <span>Subtotal</span>
                <span className="text-white font-bold">Rs. {subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-neutral-400">
                <span>Service Fee</span>
                <span className="text-white font-bold">Rs. {deliveryFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between items-center pt-3 border-t border-white/5">
                <span className="font-bold text-neutral-200">
                  {currentPayment ? 'Your Share Charged' : 'Amount Charged'}
                </span>
                <span className="text-base font-black text-[#FF5A26]">
                  Rs. {currentPayment ? Number(currentPayment.amount).toFixed(2) : total.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Back to Menu Action Button */}
        <div className="pt-4 animate-slide-up delay-400">
          <Link
            href={`/t/${tableNumber}/menu`}
            className="w-full inline-flex items-center justify-center bg-primary hover:bg-primary/95 text-white font-black rounded-full py-4 px-6 shadow-lg shadow-primary/15 hover:shadow-primary/25 hover:scale-[1.01] active:scale-[0.99] transition-all gap-2 text-xs uppercase tracking-widest font-sans cursor-pointer select-none"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={3}
              stroke="currentColor"
              className="w-3.5 h-3.5"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
            <span>Return to Menu</span>
          </Link>
        </div>

        {/* Complete Order Popup */}
        {showCompletePopup && (
          <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
            <div className="bg-[#15171E]/95 backdrop-blur-2xl border border-white/10 rounded-[28px] p-6 w-full max-w-[280px] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)] relative animate-scale-up text-center">
              <div className="w-12 h-12 mx-auto bg-green-500/20 text-green-400 rounded-full flex items-center justify-center mb-4">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h2 className="text-[16px] font-extrabold tracking-wide text-white/90 font-sans mb-1">
                Meal Complete!
              </h2>
              <p className="text-[11px] text-neutral-400 mb-6 font-medium leading-relaxed">
                Thank you for dining with us. We hope you enjoyed your experience!
                <br /><span className="opacity-70 mt-1 block">Auto-closing in 2 mins</span>
              </p>
              
              <div className="flex flex-col gap-2.5">
                <button
                  onClick={handleOrderMore}
                  className="w-full bg-[#FF5A26] hover:bg-[#FF6B3D] text-white text-[13px] font-bold tracking-wide rounded-[14px] py-2.5 active:scale-[0.98] transition-all cursor-pointer shadow-[0_0_15px_rgba(255,90,38,0.2)] select-none"
                >
                  Order More
                </button>
                <button
                  onClick={handleLogout}
                  className="w-full bg-white/5 border border-white/5 hover:bg-white/10 text-white/90 rounded-[14px] py-2.5 text-[13px] font-bold tracking-wide active:scale-[0.98] transition-all cursor-pointer select-none"
                >
                  Close & Logout
                </button>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
