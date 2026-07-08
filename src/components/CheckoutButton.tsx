'use client';

import React, { useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Script from 'next/script';
import { supabase } from '@/utils/supabase/client';
import { placeOrder, finalizePaymentAndOrder, recordPayment, finalizeMyItemsPayment } from '@/app/actions/cartActions';
import { initiateFullPayment, initiateSplitPayment, initiateRemainingPayment, initiateMyItemsPayment } from '@/app/actions/paymentActions';
import { processOrderToKDS } from '@/app/actions/kitchenActions';

// Declare payhere property on window for TypeScript safety
declare global {
  interface Window {
    payhere: any;
  }
}

interface CheckoutButtonProps {
  session_id: string;
  total: number;
  totalPaid?: number;
  myItemsTotal?: number;
  hasAddedItems?: boolean;
}

export default function CheckoutButton({
  session_id,
  total,
  totalPaid = 0,
  myItemsTotal = 0,
  hasAddedItems = false
}: CheckoutButtonProps) {
  const router = useRouter();
  const params = useParams();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ── OPTIMISTIC UI: Remove React useTransition blocking ─────────────────
  // By hardcoding isPending to false and instantly invoking startTransition,
  // we bypass the 3-4s concurrent render pause and "Processing..." button traps.
  const isPending = false;
  const startTransition = (fn: () => void) => fn();

  const [isFinalizing, setIsFinalizing] = useState(false);
  const [showSplitSelector, setShowSplitSelector] = useState(false);
  const [splitCount, setSplitCount] = useState(2);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [tipAmount, setTipAmount] = useState<number>(0);
  const [selectedTipPercent, setSelectedTipPercent] = useState<string>('none');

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
    setTipAmount(0);
    setSelectedTipPercent('none');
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

  const handlePayFullBill = () => {
    setError(null);
    const tableNumber = params?.table_number as string;

    if (!tableNumber) {
      setError('Table information is missing from the URL.');
      setIsModalOpen(false);
      return;
    }

    startTransition(async () => {
      try {
        const result = await initiateFullPayment(session_id, tableNumber);

        if (result.success && result.paymentData) {
          if (typeof window !== 'undefined' && window.payhere) {
            window.payhere.onCompleted = function (orderId: string) {
              console.log("Payment completed. OrderID:" + orderId);
              setIsFinalizing(true);

              startTransition(async () => {
                try {
                  const guestToken = localStorage.getItem('dineai_guest_token');
                  if (guestToken) {
                    const result = await finalizePaymentAndOrder(session_id, guestToken);
                    if (result.success && result.orderedItems) {
                      await safeRouteToKDS(result.orderedItems);
                    }
                  }

                  try {
                    const { data: tableData } = await supabase
                      .from('tables')
                      .select('assigned_waiter_id')
                      .eq('table_number', tableNumber)
                      .single();

                    const waiterId = tableData?.assigned_waiter_id;
                    if (waiterId) {
                      const formattedTableNum = tableNumber.startsWith('Table') ? tableNumber : `Table ${tableNumber}`;
                      await supabase
                        .from('waiter_earnings')
                        .insert({
                          waiter_id: waiterId,
                          table_number: formattedTableNum,
                          bill_total: total,
                          tip_amount: tipAmount
                        });
                    }
                  } catch (dbErr) {
                    console.error('Error querying table assignment or writing earnings:', dbErr);
                  }

                  router.push(`/t/${tableNumber}/success`);
                } catch (err) {
                  console.error('Error finalizing order:', err);
                  setError('Failed to finalize your order in database. Please contact staff.');
                  setIsFinalizing(false);
                }
              });
            };

            window.payhere.onDismissed = function () {
              console.log("Payment dismissed");
              setError("Payment was cancelled by the user.");
            };

            window.payhere.onError = function (err: string) {
              console.log("Payment error: " + err);
              setError("PayHere error: " + err);
            };

            const payment = {
              sandbox: true,
              ...result.paymentData,
            };

            setIsModalOpen(false);
            window.payhere.startPayment(payment);
          } else {
            setError('Payment library not loaded yet. Please try again.');
          }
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
        const result = await initiateSplitPayment(session_id, tableNumber, splitCount);

        if (result.success && result.paymentData) {
          if (typeof window !== 'undefined' && window.payhere) {
            const splitAmount = total / splitCount;

            window.payhere.onCompleted = function (orderId: string) {
              console.log("Split payment completed. OrderID:" + orderId);
              setIsFinalizing(true);

              startTransition(async () => {
                try {
                  const result = await recordPayment(session_id, guestToken, splitAmount);
                  if (result.success && result.orderedItems) {
                    await safeRouteToKDS(result.orderedItems);
                  }

                  try {
                    const { data: tableData } = await supabase
                      .from('tables')
                      .select('assigned_waiter_id')
                      .eq('table_number', tableNumber)
                      .single();

                    const waiterId = tableData?.assigned_waiter_id;
                    if (waiterId) {
                      const formattedTableNum = tableNumber.startsWith('Table') ? tableNumber : `Table ${tableNumber}`;
                      await supabase
                        .from('waiter_earnings')
                        .insert({
                          waiter_id: waiterId,
                          table_number: formattedTableNum,
                          bill_total: total / splitCount,
                          tip_amount: tipAmount / splitCount
                        });
                    }
                  } catch (dbErr) {
                    console.error('Error logging split waiter earnings:', dbErr);
                  }

                  router.push(`/t/${tableNumber}/success`);
                } catch (err) {
                  console.error('Error recording split payment:', err);
                  setError('Failed to record payment in database. Please contact staff.');
                  setIsFinalizing(false);
                }
              });
            };

            window.payhere.onDismissed = function () {
              console.log("Payment dismissed");
              setError("Payment was cancelled by the user.");
            };

            window.payhere.onError = function (err: string) {
              console.log("Payment error: " + err);
              setError("PayHere error: " + err);
            };

            const payment = {
              sandbox: true,
              ...result.paymentData,
            };

            setIsModalOpen(false);
            setShowSplitSelector(false);
            window.payhere.startPayment(payment);
          } else {
            setError('Payment library not loaded yet. Please try again.');
          }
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
        const result = await initiateRemainingPayment(session_id, tableNumber);

        if (result.success && result.paymentData) {
          if (typeof window !== 'undefined' && window.payhere) {
            const remainingUSD = Math.max(0, total - totalPaid);

            window.payhere.onCompleted = function (orderId: string) {
              console.log("Remaining payment completed. OrderID:" + orderId);
              setIsFinalizing(true);

              startTransition(async () => {
                try {
                  const result = await recordPayment(session_id, guestToken, remainingUSD);
                  if (result.success && result.orderedItems) {
                    await safeRouteToKDS(result.orderedItems);
                  }

                  try {
                    const { data: tableData } = await supabase
                      .from('tables')
                      .select('assigned_waiter_id')
                      .eq('table_number', tableNumber)
                      .single();

                    const waiterId = tableData?.assigned_waiter_id;
                    if (waiterId) {
                      const formattedTableNum = tableNumber.startsWith('Table') ? tableNumber : `Table ${tableNumber}`;
                      await supabase
                        .from('waiter_earnings')
                        .insert({
                          waiter_id: waiterId,
                          table_number: formattedTableNum,
                          bill_total: remainingUSD,
                          tip_amount: remainingUSD * activeTipPercent
                        });
                    }
                  } catch (dbErr) {
                    console.error('Error logging remaining waiter earnings:', dbErr);
                  }

                  router.push(`/t/${tableNumber}/success`);
                } catch (err) {
                  console.error('Error recording remaining payment:', err);
                  setError('Failed to record payment in database. Please contact staff.');
                  setIsFinalizing(false);
                }
              });
            };

            window.payhere.onDismissed = function () {
              console.log("Payment dismissed");
              setError("Payment was cancelled by the user.");
            };

            window.payhere.onError = function (err: string) {
              console.log("Payment error: " + err);
              setError("PayHere error: " + err);
            };

            const payment = {
              sandbox: true,
              ...result.paymentData,
            };

            setIsModalOpen(false);
            window.payhere.startPayment(payment);
          } else {
            setError('Payment library not loaded yet. Please try again.');
          }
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
        const result = await initiateMyItemsPayment(session_id, guestToken, tableNumber);

        if (result.success && result.paymentData && result.amountUSD) {
          if (typeof window !== 'undefined' && window.payhere) {
            const amountUSD = result.amountUSD;

            window.payhere.onCompleted = function (orderId: string) {
              console.log("My items payment completed. OrderID:" + orderId);
              setIsFinalizing(true);

              startTransition(async () => {
                try {
                  const result = await finalizeMyItemsPayment(session_id, guestToken, amountUSD);
                  if (result.success && result.orderedItems) {
                    await safeRouteToKDS(result.orderedItems);
                  }

                  try {
                    const { data: tableData } = await supabase
                      .from('tables')
                      .select('assigned_waiter_id')
                      .eq('table_number', tableNumber)
                      .single();

                    const waiterId = tableData?.assigned_waiter_id;
                    if (waiterId) {
                      const formattedTableNum = tableNumber.startsWith('Table') ? tableNumber : `Table ${tableNumber}`;
                      await supabase
                        .from('waiter_earnings')
                        .insert({
                          waiter_id: waiterId,
                          table_number: formattedTableNum,
                          bill_total: amountUSD,
                          tip_amount: amountUSD * activeTipPercent
                        });
                    }
                  } catch (dbErr) {
                    console.error('Error logging personal items waiter earnings:', dbErr);
                  }

                  router.push(`/t/${tableNumber}/success`);
                } catch (err) {
                  console.error('Error finalizing my items payment:', err);
                  setError('Failed to record payment in database. Please contact staff.');
                  setIsFinalizing(false);
                }
              });
            };

            window.payhere.onDismissed = function () {
              console.log("Payment dismissed");
              setError("Payment was cancelled by the user.");
            };

            window.payhere.onError = function (err: string) {
              console.log("Payment error: " + err);
              setError("PayHere error: " + err);
            };

            const payment = {
              sandbox: true,
              ...result.paymentData,
            };

            setIsModalOpen(false);
            window.payhere.startPayment(payment);
          } else {
            setError('Payment library not loaded yet. Please try again.');
          }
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
        const result = await placeOrder(session_id, guestToken);

        if (result.success) {
          if (result.orderedItems) {
            await safeRouteToKDS(result.orderedItems);
          }

          try {
            const { data: tableData } = await supabase
              .from('tables')
              .select('assigned_waiter_id')
              .eq('table_number', tableNumber)
              .single();

            const waiterId = tableData?.assigned_waiter_id;
            if (waiterId) {
              const formattedTableNum = tableNumber.startsWith('Table') ? tableNumber : `Table ${tableNumber}`;
              await supabase
                .from('waiter_earnings')
                .insert({
                  waiter_id: waiterId,
                  table_number: formattedTableNum,
                  bill_total: total,
                  tip_amount: tipAmount
                });
            }
          } catch (dbErr) {
            console.error('Error querying table assignment or writing manual earnings:', dbErr);
          }

          setIsModalOpen(false);
          router.push(`/t/${tableNumber}/success`);
        } else {
          setError(result.error || 'Failed to place order. Please try again.');
          setIsModalOpen(false);
        }
      } catch (err) {
        console.error('Error in checkout:', err);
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

  const activeTipPercent = selectedTipPercent === 'none' ? 0 : (selectedTipPercent === 'custom' ? (total > 0 ? tipAmount / total : 0) : parseFloat(selectedTipPercent) / 100);
  const splitShareAmount = (total + tipAmount) / splitCount;
  const myItemsTippedTotal = myItemsTotal * (1 + activeTipPercent);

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

      {/* Sleek floating glassmorphic bottom bar */}
      <div className="fixed bottom-0 w-full max-w-md mx-auto left-0 right-0 z-50 bg-[#1C1F26]/90 backdrop-blur-md border-t border-white/10 px-6 py-3 pb-safe flex items-center justify-between gap-4 animate-slide-up" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>

        <div className="flex flex-col select-none shrink-0 pr-2">
          {totalPaid > 0 ? (
            <>
              <span className="text-[9px] sm:text-[10px] text-neutral-400 font-semibold uppercase tracking-wider mb-0.5">
                Remaining
              </span>
              <span className="text-base sm:text-lg font-bold text-white tracking-tight leading-none whitespace-nowrap">
                ${Math.max(0, total - totalPaid).toFixed(2)}
              </span>
            </>
          ) : (
            <>
              <span className="text-[9px] sm:text-[10px] text-neutral-400 font-semibold uppercase tracking-wider mb-0.5">
                Total
              </span>
              <span className="text-base sm:text-lg font-bold text-white tracking-tight leading-none whitespace-nowrap">
                ${total.toFixed(2)}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0 justify-end">
          {hasAddedItems && (
            <button
              onClick={handleCheckoutClick}
              disabled={isPending}
              className="bg-white/5 border border-white/10 hover:bg-white/10 text-white text-xs sm:text-[13px] font-bold px-3 sm:px-4 py-2.5 rounded-xl whitespace-nowrap transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 select-none flex items-center justify-center min-w-0"
            >
              Checkout
            </button>
          )}
          <button
            onClick={hasAddedItems ? handleSendToKitchen : handleCheckoutClick}
            disabled={isPending}
            className="bg-[#FF5A26] hover:bg-[#FF6B3D] shadow-[0_0_15px_rgba(255,90,38,0.25)] rounded-xl px-3.5 sm:px-4 py-2.5 text-white font-bold text-xs sm:text-[13px] whitespace-nowrap transition-all active:scale-[0.98] cursor-pointer disabled:opacity-50 select-none flex items-center justify-center min-w-0"
          >
            {isPending ? 'Processing...' : (hasAddedItems ? 'Confirm Order' : 'Proceed to Checkout')}
          </button>
        </div>
      </div>

      {isModalOpen && (
        <div className="absolute inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#15171E]/95 backdrop-blur-xl border border-white/10 rounded-3xl p-6 w-full max-w-xs shadow-2xl relative animate-scale-up">
            <h2 className="text-xl font-bold tracking-tight text-white text-center font-sans uppercase">
              {showSplitSelector ? 'Split Equally' : 'How to pay?'}
            </h2>

            {!showSplitSelector ? (
              <div className="flex flex-col gap-2.5 mt-5">
                {totalPaid > 0 ? (
                  <>
                    <button
                      onClick={handlePayRemainingBalance}
                      disabled={isPending}
                      className="w-full bg-[#FF5A26] hover:bg-[#FF6B3D] text-white text-sm font-semibold tracking-wide rounded-xl py-3.5 active:scale-[0.98] transition-all cursor-pointer shadow-[0_0_15px_rgba(255,90,38,0.2)] select-none border border-transparent disabled:opacity-50"
                    >
                      {isPending ? 'Processing...' : `Pay Remaining ($${Math.max(0, total - totalPaid).toFixed(2)})`}
                    </button>

                    <button
                      onClick={() => setShowSplitSelector(true)}
                      disabled={isPending}
                      className="w-full bg-white/5 border border-white/5 hover:bg-white/10 text-white rounded-xl py-3.5 text-sm font-semibold tracking-wide active:scale-[0.98] transition-all cursor-pointer text-center select-none disabled:opacity-50"
                    >
                      Split Equally
                    </button>

                    {myItemsTotal > 0 && (
                      <button
                        onClick={handlePayMyItemsOnly}
                        disabled={isPending}
                        className="w-full bg-white/5 border border-white/5 hover:bg-white/10 text-white rounded-xl py-3.5 text-sm font-semibold tracking-wide active:scale-[0.98] transition-all cursor-pointer text-center select-none disabled:opacity-50 flex items-center justify-center gap-1"
                      >
                        <span>Pay My Items (${myItemsTippedTotal.toFixed(2)})</span>
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    {/* Waiter Tipping UI Row */}
                    <div className="w-full mb-3.5 px-1 text-left font-sans select-none">
                      <label className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider block mb-1.5">
                        Add a Tip for Waiter
                      </label>
                      <div className="grid grid-cols-4 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTipPercent('none');
                            setTipAmount(0);
                          }}
                          className={`py-2 rounded-xl text-[10px] font-bold uppercase transition-all select-none text-center cursor-pointer border ${selectedTipPercent === 'none'
                              ? 'bg-neutral-800 text-white border-[#FF5A26] ring-1 ring-[#FF5A26]/35'
                              : 'bg-white/5 text-neutral-400 border-white/5 hover:text-white hover:border-neutral-700'
                            }`}
                        >
                          No Tip
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTipPercent('10');
                            setTipAmount(total * 0.10);
                          }}
                          className={`py-2 rounded-xl text-[10px] font-bold uppercase transition-all select-none text-center cursor-pointer border ${selectedTipPercent === '10'
                              ? 'bg-neutral-800 text-white border-[#FF5A26] ring-1 ring-[#FF5A26]/35'
                              : 'bg-white/5 text-neutral-400 border-white/5 hover:text-white hover:border-neutral-700'
                            }`}
                        >
                          10%
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTipPercent('15');
                            setTipAmount(total * 0.15);
                          }}
                          className={`py-2 rounded-xl text-[10px] font-bold uppercase transition-all select-none text-center cursor-pointer border ${selectedTipPercent === '15'
                              ? 'bg-neutral-800 text-white border-[#FF5A26] ring-1 ring-[#FF5A26]/35'
                              : 'bg-white/5 text-neutral-400 border-white/5 hover:text-white hover:border-neutral-700'
                            }`}
                        >
                          15%
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTipPercent('custom');
                            setTipAmount(0);
                          }}
                          className={`py-2 rounded-xl text-[10px] font-bold uppercase transition-all select-none text-center cursor-pointer border ${selectedTipPercent === 'custom'
                              ? 'bg-neutral-800 text-white border-[#FF5A26] ring-1 ring-[#FF5A26]/35'
                              : 'bg-white/5 text-neutral-400 border-white/5 hover:text-white hover:border-neutral-700'
                            }`}
                        >
                          Custom
                        </button>
                      </div>
                      {selectedTipPercent === 'custom' && (
                        <input
                          type="number"
                          placeholder="Enter amount ($)"
                          value={tipAmount > 0 ? tipAmount : ''}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            setTipAmount(isNaN(val) || val < 0 ? 0 : val);
                          }}
                          className="w-full bg-[#181a20] border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF5A26] focus:ring-1 focus:ring-[#FF5A26]/30 transition-all mt-2"
                        />
                      )}
                    </div>

                    <button
                      onClick={handlePayFullBill}
                      disabled={isPending}
                      className="w-full bg-[#FF5A26] hover:bg-[#FF6B3D] text-white text-sm font-semibold tracking-wide rounded-xl py-3.5 active:scale-[0.98] transition-all cursor-pointer shadow-[0_0_15px_rgba(255,90,38,0.2)] select-none border border-transparent disabled:opacity-50"
                    >
                      {isPending ? 'Processing...' : `Pay Full Bill ($${(total + tipAmount).toFixed(2)})`}
                    </button>

                    <button
                      onClick={() => setShowSplitSelector(true)}
                      disabled={isPending}
                      className="w-full bg-white/5 border border-white/5 hover:bg-white/10 text-white rounded-xl py-3.5 text-sm font-semibold tracking-wide active:scale-[0.98] transition-all cursor-pointer text-center select-none disabled:opacity-50"
                    >
                      Split Equally
                    </button>

                    {myItemsTotal > 0 && (
                      <button
                        onClick={handlePayMyItemsOnly}
                        disabled={isPending}
                        className="w-full bg-white/5 border border-white/5 hover:bg-white/10 text-white rounded-xl py-3.5 text-sm font-semibold tracking-wide active:scale-[0.98] transition-all cursor-pointer text-center select-none disabled:opacity-50 flex items-center justify-center gap-1"
                      >
                        <span>Pay My Items (${myItemsTippedTotal.toFixed(2)})</span>
                      </button>
                    )}
                  </>
                )}

                <button
                  onClick={handlePayManually}
                  disabled={isPending}
                  className="w-full bg-white/5 border border-white/5 hover:bg-white/10 text-white rounded-xl py-3.5 text-sm font-semibold tracking-wide active:scale-[0.98] transition-all cursor-pointer text-center select-none disabled:opacity-50"
                >
                  {isPending ? 'Processing...' : 'Pay Manually'}
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center mt-5 space-y-4">
                <div className="text-center w-full">
                  <p className="text-xs text-neutral-400 font-bold uppercase tracking-wider mb-2">
                    Number of splits
                  </p>
                  <div className="flex items-center justify-center gap-4">
                    <button
                      onClick={() => setSplitCount((prev) => Math.max(2, prev - 1))}
                      disabled={isPending}
                      className="w-8 h-8 rounded-full bg-white/5 border border-white/10 hover:border-[#FF5A26] hover:text-[#FF5A26] text-white flex items-center justify-center font-bold text-sm transition-all active:scale-95 cursor-pointer disabled:opacity-50 select-none"
                    >
                      -
                    </button>
                    <span className="text-white font-sans font-bold text-lg w-6 text-center select-none">
                      {splitCount}
                    </span>
                    <button
                      onClick={() => setSplitCount((prev) => Math.min(10, prev + 1))}
                      disabled={isPending}
                      className="w-8 h-8 rounded-full bg-white/5 border border-white/10 hover:border-[#FF5A26] hover:text-[#FF5A26] text-white flex items-center justify-center font-bold text-sm transition-all active:scale-95 cursor-pointer disabled:opacity-50 select-none"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="w-full bg-white/5 rounded-2xl p-3 border border-white/5 space-y-1 font-sans">
                  <div className="flex justify-between text-xs text-neutral-400 font-semibold uppercase">
                    <span>Total Bill:</span>
                    <span>${(total + 2.00).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm text-neutral-200 font-bold uppercase">
                    <span>Your Share:</span>
                    <span className="text-[#FF5A26]">${splitShareAmount.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  onClick={handlePaySplitShare}
                  disabled={isPending}
                  className="w-full bg-[#FF5A26] hover:bg-[#FF6B3D] text-white font-semibold text-sm tracking-wide rounded-xl py-3.5 active:scale-[0.98] transition-all cursor-pointer shadow-[0_0_15px_rgba(255,90,38,0.2)] select-none border border-transparent disabled:opacity-50"
                >
                  {isPending ? 'Processing...' : `Pay $${splitShareAmount.toFixed(2)}`}
                </button>

                <button
                  onClick={() => setShowSplitSelector(false)}
                  disabled={isPending}
                  className="text-neutral-400 hover:text-white text-xs font-semibold tracking-wider text-center w-full cursor-pointer transition-colors block uppercase mt-1"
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
                className="mt-3 text-gray-400 hover:text-white text-sm font-medium tracking-wide text-center w-full cursor-pointer transition-colors block uppercase disabled:opacity-50"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}
      <Script src="https://www.payhere.lk/lib/payhere.js" strategy="lazyOnload" />

      {isFinalizing && (
        <div className="fixed inset-0 z-[100] bg-[#0B0D12] flex flex-col items-center justify-center p-6 text-center animate-fade-in">
          {/* Glowing orange spinner */}
          <div className="relative mb-6">
            <div className="w-14 h-14 rounded-full border-4 border-[#FF5A26]/15 border-t-[#FF5A26] animate-spin drop-shadow-[0_0_10px_rgba(255,90,38,0.5)]" />
            <div className="absolute inset-0 rounded-full blur-md bg-[#FF5A26]/10 pointer-events-none" />
          </div>
          <h3 className="text-2xl font-bold tracking-tight text-white font-sans">
            Finalizing Payment
          </h3>
          <p className="text-sm text-neutral-400 mt-3 max-w-[260px] leading-relaxed font-sans">
            Verifying transaction and sending your order to the kitchen. Please do not close this window.
          </p>
        </div>
      )}
    </div>
  );
}