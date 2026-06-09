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
    <div className="flex flex-col items-end gap-1">
      {errorMessage && (
        <span className="text-[10px] text-red-500 font-semibold max-w-[150px] text-right">
          {errorMessage}
        </span>
      )}
      <button
        onClick={handleAdd}
        disabled={isPending}
        className={`px-3.5 py-1.5 font-bold text-xs rounded-full shadow-sm active:scale-95 transition-all duration-200 cursor-pointer flex items-center gap-1 border border-transparent select-none ${
          isAdded
            ? 'bg-emerald-500 text-white hover:bg-emerald-600'
            : 'bg-primary text-primary-foreground hover:bg-primary/95'
        } disabled:opacity-75 disabled:cursor-not-allowed`}
      >
        {isPending ? (
          <>
            <span className="w-3 h-3 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin shrink-0" />
            Adding...
          </>
        ) : isAdded ? (
          <>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={3}
              stroke="currentColor"
              className="w-3.5 h-3.5"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
            </svg>
            Added ✓
          </>
        ) : (
          <>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={3}
              stroke="currentColor"
              className="w-3 h-3"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add
          </>
        )}
      </button>
    </div>
  );
}
