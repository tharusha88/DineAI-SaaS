'use client';

import React, { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { placeOrder, recordPayment, finalizeMyItemsPayment } from '@/app/actions/cartActions';
import { initiateFullPayment, initiateSplitPayment, initiateRemainingPayment, initiateMyItemsPayment } from '@/app/actions/paymentActions';
import { requestManualPayment } from '@/app/actions/cashierActions';
import { processOrderToKDS } from '@/app/actions/kitchenActions';
import LankaQRModal from '@/components/LankaQRModal';

interface CheckoutButtonProps {
  session_id: string;
  total: number;
  totalPaid?: number;
  myItemsTotal?: number;
  hasAddedItems?: boolean;
  renderButton?: (onClick: () => void) => React.ReactNode;
  payments?: any[];
}

export default function CheckoutButton({
  session_id,
  total,
  totalPaid = 0,
  myItemsTotal = 0,
  hasAddedItems = false,
  renderButton,
  payments = []
}: CheckoutButtonProps) {
  const router = useRouter();
  const params = useParams();
  const tableNumber = params?.table_number as string;
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLankaQROpen, setIsLankaQROpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualPaySuccess, setManualPaySuccess] = useState(false);
  
  // Find any payment in this session that is a split payment
  const activeSplitPayment = payments?.find(
    (p) => p.payment_method && p.payment_method.startsWith('payhere:Order-Split-Count-')
  );

  // Parse split count from the active split payment if it exists
  const activeSplitCount = React.useMemo(() => {
    if (!activeSplitPayment) return null;
    const match = activeSplitPayment.payment_method.match(/Order-Split-Count-(\d+)/);
    return match ? parseInt(match[1], 10) : null;
  }, [activeSplitPayment]);

  // Check if current guest has already paid a split share
  const hasPaidShare = React.useMemo(() => {
    const guestToken = typeof window !== 'undefined' ? localStorage.getItem('dineai_guest_token') : null;
    if (!guestToken) return false;
    const shortToken = guestToken.slice(0, 8);
    return payments.some((p) => p.payment_method && p.payment_method.includes(`Guest-${shortToken}`));
  }, [payments]);
  
  // ── OPTIMISTIC UI: Remove React useTransition blocking ─────────────────
  // By hardcoding isPending to false and instantly invoking startTransition,
  // we bypass the 3-4s concurrent render pause and "Processing..." button traps.
  const isPending = false;
  const startTransition = (fn: () => void) => fn();
  
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [showSplitSelector, setShowSplitSelector] = useState(false);
  const [splitCount, setSplitCount] = useState(2);
  const [orderSuccess, setOrderSuccess] = useState(false);

  // Automatically sync splitCount with the active split count if it exists
  React.useEffect(() => {
    if (activeSplitCount) {
      setSplitCount(activeSplitCount);
    }
  }, [activeSplitCount]);
  
  const [selectedTip, setSelectedTip] = useState<number>(0);
  const [customTipAmount, setCustomTipAmount] = useState<string>('');

  const getTipAmountForMode = (mode: 'full' | 'split' | 'remaining' | 'myItems') => {
    let base = 0;
    if (mode === 'full') {
      base = total;
    } else if (mode === 'split') {
      base = total / splitCount;
    } else if (mode === 'remaining') {
      base = Math.max(0, total - totalPaid);
    } else if (mode === 'myItems') {
      base = myItemsTotal;
    }

    if (selectedTip === -1) {
      return Number(customTipAmount) || 0;
    }
    return (base * selectedTip) / 100;
  };

  // 🔄 Common helper function to securely route items to the KDS
  const safeRouteToKDS = async (orderedItems: any[]) => {
    if (!orderedItems || !Array.isArray(orderedItems)) {
      console.log("⚠️ No valid ordered items array found to route to KDS.");
      return;
    }

    console.log("📦 RAW Ordered Items received from Server Action:", orderedItems);

    for (const item of orderedItems) {
      console.log("🔍 Inspecting item properties:", item);

      // 🧩 Safety fallbacks to capture dynamic or variations of database keys
      const cartItemId = item.id || item.cart_item_id || item.cartItemId;
      const itemId = item.item_id || item.itemId;
      const qty = item.quantity || item.qty || 1;

      // Category fallback mechanism, accommodating potential table joins (e.g., menu_items relation object)
      const category = item.category || item.itemCategory || item.menu_items?.category || 'Main Course';

      if (!cartItemId || !itemId) {
        console.error("❌ Cannot route to KDS. Missing crucial IDs:", { cartItemId, itemId });
        continue; // Skip faulty item records to prevent runtime application crashes
      }

      console.log(`🚀 Dispatching to KDS Load Balancer -> ID: ${cartItemId}, Item: ${itemId}, Qty: ${qty}, Cat: ${category}`);

      try {
        const kdsResult = await processOrderToKDS(cartItemId, itemId, qty, category);
        console.log("✅ KDS Load Balancer response:", kdsResult);
      } catch (kdsErr) {
        console.error("❌ Exception thrown while routing to KDS:", kdsErr);
      }
    }
  };

  const handleCheckoutClick = () => {
    setError(null);
    const guestToken = localStorage.getItem('dineai_guest_token');

    if (!guestToken) {
      setError('Guest session not found. Please scan the QR code and join the table.');
      return;
    }

    const tableNumber = params?.table_number;
    if (!tableNumber) {
      setError('Table information is missing from the URL.');
      return;
    }

    setIsModalOpen(true);
    setShowSplitSelector(false);
    setSplitCount(2);
  };

  const submitPayHereForm = (paymentData: Record<string, string>, isSandbox: boolean) => {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = isSandbox
      ? 'https://sandbox.payhere.lk/pay/checkout'
      : 'https://www.payhere.lk/pay/checkout';
    form.style.display = 'none';

    Object.entries(paymentData).forEach(([key, value]) => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = key;
      input.value = String(value ?? '');
      form.appendChild(input);
    });

    document.body.appendChild(form);
    form.submit();
  };

  const handlePayFullBill = () => {
    setError(null);
    const tableNumber = params?.table_number as string;

    if (!tableNumber) {
      setError('Table information is missing from the URL.');
      setIsModalOpen(false);
      return;
    }

    const guestToken = localStorage.getItem('dineai_guest_token');
    if (!guestToken) {
      setError('Guest session not found.');
      setIsModalOpen(false);
      return;
    }

    startTransition(async () => {
      try {
        const orderResult = await placeOrder(session_id, guestToken);
        if (orderResult.success && orderResult.orderedItems) {
          await safeRouteToKDS(orderResult.orderedItems);
        }

        const result = await initiateFullPayment(session_id, tableNumber, getTipAmountForMode('full'));

        if (result.success && result.paymentData) {
          setIsModalOpen(false);
          const isSandbox = process.env.NEXT_PUBLIC_PAYHERE_ENV === 'sandbox';
          submitPayHereForm(result.paymentData as unknown as Record<string, string>, isSandbox);
        } else {
          setError(result.error || 'Failed to initiate full bill payment.');
          setIsModalOpen(false);
        }
      } catch (err) {
        console.error('Error in initiating full bill payment:', err);
        setError('A network or server error occurred. Please try again.');
        setIsModalOpen(false);
      }
    });
  };

  const handlePaySplitShare = () => {
    setError(null);
    const tableNumber = params?.table_number as string;

    if (!tableNumber) {
      setError('Table information is missing from the URL.');
      setIsModalOpen(false);
      return;
    }

    const guestToken = localStorage.getItem('dineai_guest_token');
    if (!guestToken) {
      setError('Guest session not found. Please scan the QR code and join the table.');
      setIsModalOpen(false);
      return;
    }

    startTransition(async () => {
      try {
        const orderResult = await placeOrder(session_id, guestToken);
        if (orderResult.success && orderResult.orderedItems) {
          await safeRouteToKDS(orderResult.orderedItems);
        }

        const result = await initiateSplitPayment(session_id, tableNumber, guestToken, splitCount, getTipAmountForMode('split'));

        if (result.success && result.paymentData) {
          setIsModalOpen(false);
          setShowSplitSelector(false);
          const isSandbox = process.env.NEXT_PUBLIC_PAYHERE_ENV === 'sandbox';
          submitPayHereForm(result.paymentData as unknown as Record<string, string>, isSandbox);
        } else {
          setError(result.error || 'Failed to initiate split payment.');
          setIsModalOpen(false);
          setShowSplitSelector(false);
        }
      } catch (err) {
        console.error('Error in initiating split payment:', err);
        setError('A network or server error occurred. Please try again.');
        setIsModalOpen(false);
        setShowSplitSelector(false);
      }
    });
  };

  const handlePayRemainingBalance = () => {
    setError(null);
    const tableNumber = params?.table_number as string;

    if (!tableNumber) {
      setError('Table information is missing from the URL.');
      setIsModalOpen(false);
      return;
    }

    const guestToken = localStorage.getItem('dineai_guest_token');
    if (!guestToken) {
      setError('Guest session not found. Please scan the QR code and join the table.');
      setIsModalOpen(false);
      return;
    }

    startTransition(async () => {
      try {
        const orderResult = await placeOrder(session_id, guestToken);
        if (orderResult.success && orderResult.orderedItems) {
          await safeRouteToKDS(orderResult.orderedItems);
        }

        const result = await initiateRemainingPayment(session_id, tableNumber, getTipAmountForMode('remaining'));

        if (result.success && result.paymentData) {
          setIsModalOpen(false);
          const isSandbox = process.env.NEXT_PUBLIC_PAYHERE_ENV === 'sandbox';
          submitPayHereForm(result.paymentData as unknown as Record<string, string>, isSandbox);
        } else {
          setError(result.error || 'Failed to initiate remaining bill payment.');
          setIsModalOpen(false);
        }
      } catch (err) {
        console.error('Error in initiating remaining payment:', err);
        setError('A network or server error occurred. Please try again.');
        setIsModalOpen(false);
      }
    });
  };

  const handlePayMyItemsOnly = () => {
    setError(null);
    const tableNumber = params?.table_number as string;

    if (!tableNumber) {
      setError('Table information is missing from the URL.');
      setIsModalOpen(false);
      return;
    }

    const guestToken = localStorage.getItem('dineai_guest_token');
    if (!guestToken) {
      setError('Guest session not found. Please scan the QR code and join the table.');
      setIsModalOpen(false);
      return;
    }

    startTransition(async () => {
      try {
        const orderResult = await placeOrder(session_id, guestToken);
        if (orderResult.success && orderResult.orderedItems) {
          await safeRouteToKDS(orderResult.orderedItems);
        }

        const result = await initiateMyItemsPayment(session_id, guestToken, tableNumber, getTipAmountForMode('myItems'));

        if (result.success && result.paymentData) {
          setIsModalOpen(false);
          const isSandbox = process.env.NEXT_PUBLIC_PAYHERE_ENV === 'sandbox';
          submitPayHereForm(result.paymentData as unknown as Record<string, string>, isSandbox);
        } else {
          setError(result.error || 'Failed to initiate guest items payment.');
          setIsModalOpen(false);
        }
      } catch (err) {
        console.error('Error in initiating guest items payment:', err);
        setError('A network or server error occurred. Please try again.');
        setIsModalOpen(false);
      }
    });
  };

  const handlePayManually = () => {
    setError(null);
    setManualPaySuccess(false);
    const guestToken = localStorage.getItem('dineai_guest_token');

    if (!guestToken) {
      setError('Guest session not found. Please scan the QR code and join the table.');
      setIsModalOpen(false);
      return;
    }

    const tableNumber = params?.table_number as string;
    if (!tableNumber) {
      setError('Table information is missing from the URL.');
      setIsModalOpen(false);
      return;
    }

    startTransition(async () => {
      try {
        const result = await requestManualPayment(session_id, guestToken);

        if (result.success) {
          setIsModalOpen(false);
          router.push(`/t/${tableNumber}/success`);
        } else {
          setError(result.error || 'Failed to notify cashier. Please try again.');
          setIsModalOpen(false);
        }
      } catch (err) {
        console.error('Error in manual payment request:', err);
        setError('A network or server error occurred. Please try again.');
        setIsModalOpen(false);
      }
    });
  };

  const handleSendToKitchen = () => {
    setError(null);
    setOrderSuccess(false);
    const guestToken = localStorage.getItem('dineai_guest_token');

    if (!guestToken) {
      setError('Guest session not found. Please scan the QR code and join the table.');
      return;
    }

    const tableNumber = params?.table_number as string;
    if (!tableNumber) {
      setError('Table information is missing from the URL.');
      return;
    }

    startTransition(async () => {
      try {
        const result = await placeOrder(session_id, guestToken);

        if (result.success) {
          if (result.orderedItems) {
            await safeRouteToKDS(result.orderedItems);
          }
          setOrderSuccess(true);
          setTimeout(() => setOrderSuccess(false), 5000);
        } else {
          setError(result.error || 'Failed to place order. Please try again.');
        }
      } catch (err) {
        console.error('Error in send to kitchen:', err);
        setError('A network or server error occurred. Please try again.');
      }
    });
  };

  const splitShareAmount = total / splitCount;

  if (totalPaid >= (total - 0.01) && !hasAddedItems && !renderButton) {
    return null;
  }

  return (
    <div className="w-full space-y-3 font-sans">
      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl text-center font-bold animate-fade-in">
          {error}
        </div>
      )}

      {orderSuccess && (
        <div className="p-3 bg-green-500/10 border border-green-500/20 text-green-400 text-xs rounded-xl text-center font-bold animate-fade-in flex items-center justify-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-4 h-4 shrink-0 text-green-400">
            <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
          </svg>
          <span>Order sent to kitchen! Please checkout to pay your bill.</span>
        </div>
      )}

      {manualPaySuccess && (
        <div className="p-3 bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs rounded-xl text-center font-bold animate-fade-in flex items-center justify-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" className="w-4 h-4 shrink-0 text-amber-400">
            <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
          </svg>
          <span>Cashier has been notified! They will collect your payment shortly.</span>
        </div>
      )}

      {renderButton ? (
        renderButton(handleCheckoutClick)
      ) : (
      <div className="fixed bottom-0 w-full max-w-md mx-auto left-0 right-0 z-50 bg-[#1C1F26]/90 backdrop-blur-md border-t border-white/10 px-6 py-3 pb-safe flex items-center justify-between gap-4 animate-slide-up" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
        
        <div className="flex flex-col select-none shrink-0 pr-2">
          {hasPaidShare ? (
            <>
              <span className="text-[9px] sm:text-[10px] text-emerald-400 font-bold uppercase tracking-wider mb-0.5 animate-pulse flex items-center gap-1 select-none">
                ✓ Share Paid
              </span>
              <span className="text-base sm:text-lg font-bold text-white tracking-tight leading-none whitespace-nowrap">
                Rs. {(total / (activeSplitCount || 2)).toFixed(2)}
              </span>
            </>
          ) : activeSplitCount ? (
            <>
              <span className="text-[9px] sm:text-[10px] text-neutral-400 font-semibold uppercase tracking-wider mb-0.5">
                Your Share ({activeSplitCount}-way Split)
              </span>
              <span className="text-base sm:text-lg font-bold text-white tracking-tight leading-none whitespace-nowrap">
                Rs. {(total / activeSplitCount).toFixed(2)}
              </span>
            </>
          ) : totalPaid > 0 ? (
            <>
              <span className="text-[9px] sm:text-[10px] text-neutral-400 font-semibold uppercase tracking-wider mb-0.5">
                Remaining
              </span>
              <span className="text-base sm:text-lg font-bold text-white tracking-tight leading-none whitespace-nowrap">
                Rs. {Math.max(0, total - totalPaid).toFixed(2)}
              </span>
            </>
          ) : (
            <>
              <span className="text-[9px] sm:text-[10px] text-neutral-400 font-semibold uppercase tracking-wider mb-0.5">
                Total
              </span>
              <span className="text-base sm:text-lg font-bold text-white tracking-tight leading-none whitespace-nowrap">
                Rs. {total.toFixed(2)}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 justify-end">
          <Link
            href={`/t/${tableNumber}/menu`}
            className="bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl px-3 sm:px-3.5 py-2.5 text-white font-bold text-xs sm:text-[13px] whitespace-nowrap transition-all active:scale-[0.98] cursor-pointer select-none flex items-center justify-center min-w-0"
          >
            Add More
          </Link>
          <button
            onClick={hasAddedItems ? handleSendToKitchen : handleCheckoutClick}
            disabled={isPending}
            className="bg-[#FF5A26] hover:bg-[#FF6B3D] shadow-[0_0_15px_rgba(255,90,38,0.25)] rounded-xl px-3.5 sm:px-4 py-2.5 text-white font-bold text-xs sm:text-[13px] whitespace-nowrap transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 select-none flex items-center justify-center min-w-0"
          >
            {isPending ? 'Processing...' : (hasAddedItems ? 'Confirm Order' : hasPaidShare ? 'Pay for Others' : 'Proceed to Checkout')}
          </button>
        </div>
      </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#15171E]/95 backdrop-blur-2xl border border-white/10 rounded-[28px] p-5 w-full max-w-[280px] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.7)] relative animate-scale-up">
            <h2 className="text-[13px] font-extrabold tracking-[0.15em] text-white/90 text-center font-sans uppercase mb-4">
              {showSplitSelector ? 'Split Equally' : 'How to pay?'}
            </h2>

            {!showSplitSelector ? (
              <div className="flex flex-col gap-2">
                {/* Premium Tipping Row/Grid */}
                <div className="mb-3 bg-white/5 border border-white/5 rounded-2xl p-2.5">
                  <p className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider mb-2 text-center select-none">
                    Support our Waiter
                  </p>
                  <div className="grid grid-cols-5 gap-1">
                    {[
                      { label: '0%', value: 0 },
                      { label: '5%', value: 5 },
                      { label: '10%', value: 10 },
                      { label: '15%', value: 15 },
                      { label: 'Custom', value: -1 }
                    ].map((opt) => {
                      const isActive = selectedTip === opt.value;
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setSelectedTip(opt.value)}
                          className={`text-[9px] font-bold py-1.5 rounded-lg border transition-all cursor-pointer select-none text-center ${
                            isActive
                              ? 'bg-[#FF5A26] border-[#FF5A26] text-white shadow-[0_0_8px_rgba(255,90,38,0.3)]'
                              : 'bg-[#1C1F26] border-white/5 text-neutral-300 hover:bg-white/5'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {selectedTip === -1 && (
                    <div className="mt-2 animate-fade-in">
                      <input
                        type="number"
                        placeholder="Enter custom tip (Rs.)"
                        value={customTipAmount}
                        onChange={(e) => setCustomTipAmount(e.target.value)}
                        className="w-full bg-[#1C1F26] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF5A26] text-center"
                      />
                    </div>
                  )}

                  <div className="text-center mt-1.5 min-h-[14px]">
                    {getTipAmountForMode(totalPaid > 0 ? 'remaining' : 'full') > 0 && (
                      <span className="text-[9px] text-emerald-400 font-bold">
                        + Rs. {getTipAmountForMode(totalPaid > 0 ? 'remaining' : 'full').toFixed(2)} Tip added
                      </span>
                    )}
                  </div>
                </div>

                {activeSplitCount ? (
                  <>
                    <button
                      onClick={handlePaySplitShare}
                      disabled={isPending}
                      className="w-full bg-[#FF5A26] hover:bg-[#FF6B3D] text-white text-[13px] font-semibold tracking-wide rounded-[14px] py-2.5 active:scale-[0.98] transition-all cursor-pointer shadow-[0_0_15px_rgba(255,90,38,0.2)] select-none border border-transparent disabled:opacity-50"
                    >
                      {isPending ? 'Processing...' : `Pay Your Split Share (Rs. ${(splitShareAmount + getTipAmountForMode('split')).toFixed(2)})`}
                    </button>

                    {totalPaid > 0 && Math.max(0, total - totalPaid) > 0.01 && (
                      <button
                        onClick={handlePayRemainingBalance}
                        disabled={isPending}
                        className="w-full bg-white/5 border border-white/5 hover:bg-white/10 text-white/90 rounded-[14px] py-2.5 text-[13px] font-semibold tracking-wide active:scale-[0.98] transition-all cursor-pointer text-center select-none disabled:opacity-50"
                      >
                        {isPending ? 'Processing...' : `Pay Full Remaining (Rs. ${(Math.max(0, total - totalPaid) + getTipAmountForMode('remaining')).toFixed(2)})`}
                      </button>
                    )}
                  </>
                ) : totalPaid > 0 ? (
                  <>
                    <button
                      onClick={handlePayRemainingBalance}
                      disabled={isPending}
                      className="w-full bg-[#FF5A26] hover:bg-[#FF6B3D] text-white text-[13px] font-semibold tracking-wide rounded-[14px] py-2.5 active:scale-[0.98] transition-all cursor-pointer shadow-[0_0_15px_rgba(255,90,38,0.2)] select-none border border-transparent disabled:opacity-50"
                    >
                      {isPending ? 'Processing...' : `Pay Remaining (Rs. ${(Math.max(0, total - totalPaid) + getTipAmountForMode('remaining')).toFixed(2)})`}
                    </button>

                    <button
                      onClick={() => setShowSplitSelector(true)}
                      disabled={isPending}
                      className="w-full bg-white/5 border border-white/5 hover:bg-white/10 text-white/90 rounded-[14px] py-2.5 text-[13px] font-semibold tracking-wide active:scale-[0.98] transition-all cursor-pointer text-center select-none disabled:opacity-50"
                    >
                      Split Equally
                    </button>

                    {myItemsTotal > 0 && (
                      <button
                        onClick={handlePayMyItemsOnly}
                        disabled={isPending}
                        className="w-full bg-white/5 border border-white/5 hover:bg-white/10 text-white/90 rounded-[14px] py-2.5 text-[13px] font-semibold tracking-wide active:scale-[0.98] transition-all cursor-pointer text-center select-none disabled:opacity-50 flex items-center justify-center gap-1"
                      >
                        <span>Pay My Items</span>
                        <span className="text-[#FF5A26] font-bold">(Rs. {(myItemsTotal + getTipAmountForMode('myItems')).toFixed(2)})</span>
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      onClick={handlePayFullBill}
                      disabled={isPending}
                      className="w-full bg-[#FF5A26] hover:bg-[#FF6B3D] text-white text-[13px] font-semibold tracking-wide rounded-[14px] py-2.5 active:scale-[0.98] transition-all cursor-pointer shadow-[0_0_15px_rgba(255,90,38,0.2)] select-none border border-transparent disabled:opacity-50"
                    >
                      {isPending ? 'Processing...' : `Pay Full Bill (Rs. ${(total + getTipAmountForMode('full')).toFixed(2)})`}
                    </button>

                    <button
                      onClick={() => setShowSplitSelector(true)}
                      disabled={isPending}
                      className="w-full bg-white/5 border border-white/5 hover:bg-white/10 text-white/90 rounded-[14px] py-2.5 text-[13px] font-semibold tracking-wide active:scale-[0.98] transition-all cursor-pointer text-center select-none disabled:opacity-50"
                    >
                      Split Equally
                    </button>

                    {myItemsTotal > 0 && (
                      <button
                        onClick={handlePayMyItemsOnly}
                        disabled={isPending}
                        className="w-full bg-white/5 border border-white/5 hover:bg-white/10 text-white/90 rounded-[14px] py-2.5 text-[13px] font-semibold tracking-wide active:scale-[0.98] transition-all cursor-pointer text-center select-none disabled:opacity-50 flex items-center justify-center gap-1"
                      >
                        <span>Pay My Items</span>
                        <span className="text-[#FF5A26] font-bold">(Rs. {(myItemsTotal + getTipAmountForMode('myItems')).toFixed(2)})</span>
                      </button>
                    )}
                  </>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      setIsModalOpen(false);
                      setIsLankaQROpen(true);
                    }}
                    className="w-full bg-[#FF5A26]/10 border border-[#FF5A26]/30 hover:bg-[#FF5A26]/20 text-[#FF5A26] rounded-[14px] py-2.5 text-[12px] font-bold tracking-wide active:scale-[0.98] transition-all cursor-pointer text-center select-none flex items-center justify-center gap-1.5"
                  >
                    <span>Pay via LANKAQR</span>
                  </button>

                  <button
                    onClick={handlePayManually}
                    disabled={isPending}
                    className="w-full bg-white/5 border border-white/5 hover:bg-white/10 text-white/90 rounded-[14px] py-2.5 text-[12px] font-semibold tracking-wide active:scale-[0.98] transition-all cursor-pointer text-center select-none disabled:opacity-50"
                  >
                    {isPending ? 'Processing...' : 'Pay Manually'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center mt-3 space-y-4">
                <div className="text-center w-full">
                  <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider mb-2">
                    Number of splits
                  </p>
                  <div className="flex items-center justify-center gap-3">
                    <button
                      onClick={() => setSplitCount((prev) => Math.max(2, prev - 1))}
                      disabled={isPending}
                      className="w-7 h-7 rounded-full bg-white/5 border border-white/10 hover:border-[#FF5A26] hover:text-[#FF5A26] text-white flex items-center justify-center font-bold text-sm transition-all active:scale-95 cursor-pointer disabled:opacity-50 select-none"
                    >
                      -
                    </button>
                    <span className="text-white font-sans font-bold text-base w-6 text-center select-none">
                      {splitCount}
                    </span>
                    <button
                      onClick={() => setSplitCount((prev) => Math.min(10, prev + 1))}
                      disabled={isPending}
                      className="w-7 h-7 rounded-full bg-white/5 border border-white/10 hover:border-[#FF5A26] hover:text-[#FF5A26] text-white flex items-center justify-center font-bold text-sm transition-all active:scale-95 cursor-pointer disabled:opacity-50 select-none"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="w-full bg-white/5 rounded-xl p-3 border border-white/5 space-y-1 font-sans">
                  <div className="flex justify-between text-[11px] text-neutral-400 font-semibold uppercase">
                    <span>Total Bill:</span>
                    <span>Rs. {total.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[11px] text-neutral-400 font-semibold uppercase">
                    <span>Your Share:</span>
                    <span>Rs. {splitShareAmount.toFixed(2)}</span>
                  </div>
                  {getTipAmountForMode('split') > 0 && (
                    <div className="flex justify-between text-[11px] text-neutral-400 font-semibold uppercase">
                      <span>Selected Tip:</span>
                      <span className="text-emerald-400">Rs. {getTipAmountForMode('split').toFixed(2)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[13px] text-neutral-200 font-bold uppercase">
                    <span>Total Share:</span>
                    <span className="text-[#FF5A26]">Rs. {(splitShareAmount + getTipAmountForMode('split')).toFixed(2)}</span>
                  </div>
                </div>

                <button
                  onClick={handlePaySplitShare}
                  disabled={isPending}
                  className="w-full bg-[#FF5A26] hover:bg-[#FF6B3D] text-white font-semibold text-[13px] tracking-wide rounded-[14px] py-2.5 active:scale-[0.98] transition-all cursor-pointer shadow-[0_0_15px_rgba(255,90,38,0.2)] select-none border border-transparent disabled:opacity-50"
                >
                  {isPending ? 'Processing...' : `Pay Rs. ${(splitShareAmount + getTipAmountForMode('split')).toFixed(2)}`}
                </button>

                <button
                  onClick={() => setShowSplitSelector(false)}
                  disabled={isPending}
                  className="text-neutral-500 hover:text-white/80 text-[10px] font-bold tracking-widest text-center w-full cursor-pointer transition-colors block uppercase mt-1"
                >
                  Back
                </button>
              </div>
            )}

            {!showSplitSelector && (
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setShowSplitSelector(false);
                }}
                disabled={isPending}
                className="mt-3 text-neutral-500 hover:text-white/80 text-[10px] font-bold tracking-widest text-center w-full cursor-pointer transition-colors block uppercase disabled:opacity-50"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}

      {/* Dynamic LANKAQR Modal */}
      <LankaQRModal
        isOpen={isLankaQROpen}
        onClose={() => setIsLankaQROpen(false)}
        amount={totalPaid > 0 ? Math.max(0, total - totalPaid) : total}
        tableNumber={tableNumber || '1'}
        sessionId={session_id}
        onPaymentSuccess={() => {
          recordPayment(session_id, localStorage.getItem('dineai_guest_token') || '', total);
          router.push(`/t/${tableNumber}/success`);
        }}
      />
    </div>
  );
}