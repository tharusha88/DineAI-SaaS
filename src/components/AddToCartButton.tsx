'use client';

import React, { useState, useTransition } from 'react';
import { addToCart } from '@/app/actions/cartActions';

interface AddToCartButtonProps {
  sessionId: string;
  itemId: string;
}

export default function AddToCartButton({ sessionId, itemId }: AddToCartButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [isAdded, setIsAdded] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleAdd = () => {
    setErrorMessage(null);
    const guestToken = localStorage.getItem('dineai_guest_token');

    if (!guestToken) {
      setErrorMessage('Please join the table portal first.');
      return;
    }

    startTransition(async () => {
      try {
        const result = await addToCart({
          sessionId,
          guestToken,
          itemId,
          quantity: 1,
        });

        if (result.success) {
          setIsAdded(true);
          setTimeout(() => setIsAdded(false), 2000);
        } else {
          setErrorMessage(result.error || 'Failed to add.');
        }
      } catch (err) {
        console.error('Error adding to cart:', err);
        setErrorMessage('Network error occurred.');
      }
    });
  };

  return (
    <div className="flex flex-col items-end gap-1 font-sans">
      {errorMessage && (
        <span className="text-[9px] text-primary font-bold max-w-[150px] text-right animate-fade-in">
          {errorMessage}
        </span>
      )}
      <button
        onClick={handleAdd}
        disabled={isPending}
        className={`px-4 py-2 font-bold text-[10px] uppercase tracking-widest rounded-xl shadow-sm active:scale-[0.96] transition-all duration-300 cursor-pointer flex items-center gap-1.5 border select-none ${
          isAdded
            ? 'bg-emerald-600 text-white border-transparent hover:bg-emerald-700'
            : 'bg-transparent text-primary border-primary/35 hover:bg-primary hover:text-primary-foreground hover:border-transparent'
        } disabled:opacity-75 disabled:cursor-not-allowed`}
      >
        {isPending ? (
          <>
            <span className="w-3 h-3 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin shrink-0" />
            <span>Adding</span>
          </>
        ) : isAdded ? (
          <>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={3.5}
              stroke="currentColor"
              className="w-3 h-3 shrink-0 animate-scale-up"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
            </svg>
            <span>Added</span>
          </>
        ) : (
          <>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={3}
              stroke="currentColor"
              className="w-3 h-3 shrink-0"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            <span>Add</span>
          </>
        )}
      </button>
    </div>
  );
}
