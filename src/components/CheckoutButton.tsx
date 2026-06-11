'use client';

import React, { useState, useTransition } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { placeOrder } from '@/app/actions/cartActions';

interface CheckoutButtonProps {
  session_id: string;
}

export default function CheckoutButton({ session_id }: CheckoutButtonProps) {
  const router = useRouter();
  const params = useParams();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleCheckout = () => {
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

    startTransition(async () => {
      try {
        const result = await placeOrder(session_id, guestToken);

        if (result.success) {
          router.push(`/t/${tableNumber}/success`);
        } else {
          setError(result.error || 'Failed to place order. Please try again.');
        }
      } catch (err) {
        console.error('Error in checkout:', err);
        setError('A network or server error occurred. Please try again.');
      }
    });
  };

  return (
    <div className="w-full space-y-3 font-sans">
      {error && (
        <div className="p-3 bg-primary/10 border border-primary/20 text-primary text-xs rounded-xl text-center font-bold animate-fade-in">
          {error}
        </div>
      )}
      
      <button
        onClick={handleCheckout}
        disabled={isPending}
        className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-black rounded-xl py-4.5 px-6 shadow-md hover:shadow-lg active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs uppercase tracking-widest cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed select-none"
      >
        {isPending ? (
          <>
            <svg
              className="animate-spin h-4 w-4 text-current"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span>Sending to Kitchen</span>
          </>
        ) : (
          <>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={3}
              stroke="currentColor"
              className="w-4 h-4 shrink-0"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
              />
            </svg>
            <span>Send to Kitchen</span>
          </>
        )}
      </button>
    </div>
  );
}
