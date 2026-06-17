'use client';

import React, { useState, useTransition } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Script from 'next/script';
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
  const [isPending, startTransition] = useTransition();
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [showSplitSelector, setShowSplitSelector] = useState(false);
  const [splitCount, setSplitCount] = useState(2);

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

    const tableNumber = params?.table_number;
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
          router.push(`/t/${tableNumber}/success`);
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

  return (
    <div className="w-full space-y-3 font-sans">
      {error && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl text-center font-bold animate-fade-in">
          {error}
        </div>
      )}

      <div className="w-full bg-[#FF5500] rounded-full p-2.5 flex items-center justify-between shadow-[0_8px_30px_rgba(255,85,0,0.35)] select-none animate-slide-up delay-300">
        {totalPaid > 0 ? (
          <div className="flex flex-col ml-4 font-sans select-none">
            <span className="font-sans font-black text-white text-sm md:text-base leading-none">
              ${Math.max(0, total - totalPaid).toFixed(2)}
            </span>
            <span className="text-[8px] text-white/80 font-extrabold uppercase tracking-wider mt-0.5 leading-none">
              Remaining
            </span>
          </div>
        ) : (
          <span className="font-sans font-black text-white text-base md:text-lg ml-4">
            ${total.toFixed(2)}
          </span>
        )}

        <div className="flex items-center gap-1.5">
          {hasAddedItems && (
            <button
              onClick={handleSendToKitchen}
              disabled={isPending}
              className="bg-white/15 hover:bg-white/25 border border-white/20 text-white font-extrabold text-[9.5px] md:text-[10px] uppercase tracking-wider rounded-full px-3.5 py-3 flex items-center justify-center gap-1 transition-all active:scale-[0.98] cursor-pointer select-none disabled:opacity-50"
            >
              {isPending ? 'Ordering...' : 'Confirm Order'}
            </button>
          )}

          <button
            onClick={handleCheckoutClick}
            className="bg-white hover:bg-neutral-50 text-black font-extrabold text-[9.5px] md:text-[10px] uppercase tracking-wider rounded-full px-4 py-3 flex items-center justify-center gap-1 transition-all active:scale-[0.98] cursor-pointer select-none"
          >
            Checkout
          </button>
        </div>
      </div>

      {isModalOpen && (
        <div className="absolute inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#0A0A0C]/98 border border-white/10 rounded-[2rem] p-4.5 w-full max-w-[240px] shadow-2xl relative animate-scale-up">
            <h2 className="text-[12.5px] font-syne font-black text-white text-center tracking-wider uppercase">
              {showSplitSelector ? 'Split Equally' : 'How to pay?'}
            </h2>

            {!showSplitSelector ? (
              <div className="flex flex-col gap-2 mt-3.5">
                {totalPaid > 0 ? (
                  <>
                    <button
                      onClick={handlePayRemainingBalance}
                      disabled={isPending}
                      className="w-full bg-[#FF5500] hover:bg-[#FF6611] text-white font-extrabold text-[9.5px] uppercase tracking-wider rounded-2xl py-2.5 active:scale-[0.98] transition-all cursor-pointer shadow-md select-none border border-transparent disabled:opacity-50"
                    >
                      {isPending ? 'Processing...' : `Pay Remaining ($${Math.max(0, total - totalPaid).toFixed(2)})`}
                    </button>

                    <button
                      onClick={() => setShowSplitSelector(true)}
                      disabled={isPending}
                      className="w-full bg-white/5 border border-white/10 hover:border-[#FF5500] text-white hover:text-[#FF5500] rounded-2xl py-2.5 font-sans font-bold text-[9.5px] uppercase tracking-wider active:scale-[0.98] transition-all cursor-pointer text-center select-none shadow-sm disabled:opacity-50"
                    >
                      Pay Split Share
                    </button>

                    {myItemsTotal > 0 && (
                      <button
                        onClick={handlePayMyItemsOnly}
                        disabled={isPending}
                        className="w-full bg-white/5 border border-white/10 hover:border-[#FF5500] text-white hover:text-[#FF5500] rounded-2xl py-2.5 font-sans font-bold text-[9.5px] uppercase tracking-wider active:scale-[0.98] transition-all cursor-pointer text-center select-none shadow-sm disabled:opacity-50"
                      >
                        Pay My Items (${myItemsTotal.toFixed(2)})
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      onClick={handlePayFullBill}
                      disabled={isPending}
                      className="w-full bg-[#FF5500] hover:bg-[#FF6611] text-white font-extrabold text-[9.5px] uppercase tracking-wider rounded-2xl py-2.5 active:scale-[0.98] transition-all cursor-pointer shadow-md select-none border border-transparent disabled:opacity-50"
                    >
                      {isPending ? 'Processing...' : 'Pay Full Bill'}
                    </button>

                    <button
                      onClick={() => setShowSplitSelector(true)}
                      disabled={isPending}
                      className="w-full bg-white/5 border border-white/10 hover:border-[#FF5500] text-white hover:text-[#FF5500] rounded-2xl py-2.5 font-sans font-bold text-[9.5px] uppercase tracking-wider active:scale-[0.98] transition-all cursor-pointer text-center select-none shadow-sm disabled:opacity-50"
                    >
                      Split Equally
                    </button>

                    {myItemsTotal > 0 && (
                      <button
                        onClick={handlePayMyItemsOnly}
                        disabled={isPending}
                        className="w-full bg-white/5 border border-white/10 hover:border-[#FF5500] text-white hover:text-[#FF5500] rounded-2xl py-2.5 font-sans font-bold text-[9.5px] uppercase tracking-wider active:scale-[0.98] transition-all cursor-pointer text-center select-none shadow-sm disabled:opacity-50"
                      >
                        Pay My Items (${myItemsTotal.toFixed(2)})
                      </button>
                    )}
                  </>
                )}

                <button
                  onClick={handlePayManually}
                  disabled={isPending}
                  className="w-full bg-white/5 border border-white/15 hover:border-[#FF5500] text-neutral-200 hover:text-[#FF5500] rounded-2xl py-2.5 font-sans font-bold text-[9.5px] uppercase tracking-wider active:scale-[0.98] transition-all cursor-pointer text-center select-none shadow-sm disabled:opacity-50"
                >
                  {isPending ? 'Processing...' : 'Pay Manually'}
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center mt-3.5 space-y-4">
                <div className="text-center w-full">
                  <p className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider mb-2">
                    Number of splits
                  </p>
                  <div className="flex items-center justify-center gap-4">
                    <button
                      onClick={() => setSplitCount((prev) => Math.max(2, prev - 1))}
                      disabled={isPending}
                      className="w-8 h-8 rounded-full bg-white/5 border border-white/10 hover:border-[#FF5500] hover:text-[#FF5500] text-white flex items-center justify-center font-bold text-sm transition-all active:scale-95 cursor-pointer disabled:opacity-50 select-none"
                    >
                      -
                    </button>
                    <span className="text-white font-syne font-black text-lg w-6 text-center select-none">
                      {splitCount}
                    </span>
                    <button
                      onClick={() => setSplitCount((prev) => Math.min(10, prev + 1))}
                      disabled={isPending}
                      className="w-8 h-8 rounded-full bg-white/5 border border-white/10 hover:border-[#FF5500] hover:text-[#FF5500] text-white flex items-center justify-center font-bold text-sm transition-all active:scale-95 cursor-pointer disabled:opacity-50 select-none"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="w-full bg-white/5 rounded-2xl p-3 border border-white/5 space-y-1 font-sans">
                  <div className="flex justify-between text-[8px] text-neutral-400 font-semibold uppercase">
                    <span>Total Bill:</span>
                    <span>${(total + 2.00).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-[8.5px] text-neutral-200 font-bold uppercase">
                    <span>Your Share:</span>
                    <span className="text-[#FF5500]">${splitShareAmount.toFixed(2)}</span>
                  </div>
                </div>

                <button
                  onClick={handlePaySplitShare}
                  disabled={isPending}
                  className="w-full bg-[#FF5500] hover:bg-[#FF6611] text-white font-extrabold text-[9.5px] uppercase tracking-wider rounded-2xl py-2.5 active:scale-[0.98] transition-all cursor-pointer shadow-md select-none border border-transparent disabled:opacity-50"
                >
                  {isPending ? 'Processing...' : `Pay $${splitShareAmount.toFixed(2)}`}
                </button>

                <button
                  onClick={() => setShowSplitSelector(false)}
                  disabled={isPending}
                  className="text-neutral-400 hover:text-white text-[8px] font-bold tracking-widest text-center w-full cursor-pointer transition-colors block uppercase"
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
                className="mt-3 text-neutral-400 hover:text-white text-[9px] font-bold tracking-widest text-center w-full cursor-pointer transition-colors block uppercase disabled:opacity-50"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}
      <Script src="https://www.payhere.lk/lib/payhere.js" strategy="lazyOnload" />

      {isFinalizing && (
        <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-fade-in">
          <div className="w-12 h-12 rounded-full border-4 border-[#FF5500]/10 border-t-[#FF5500] animate-spin mb-4" />
          <h3 className="text-white font-syne font-black text-sm tracking-widest uppercase">
            Finalizing Payment
          </h3>
          <p className="text-xs text-neutral-400 mt-2 max-w-[240px] leading-relaxed font-sans font-medium">
            Verifying transaction and sending your order to the kitchen. Please do not close this window.
          </p>
        </div>
      )}
    </div>
  );
}