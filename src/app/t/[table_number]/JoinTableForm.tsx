'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { joinTable } from '@/app/actions/joinTable';

interface JoinTableFormProps {
  tableNumber: string;
  tableId: string;
  hasActiveSession: boolean;
}

export default function JoinTableForm({
  tableNumber,
  tableId,
  hasActiveSession,
}: JoinTableFormProps) {
  const router = useRouter();
  const [nickname, setNickname] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Pre-fill nickname from localStorage if it exists for return customers
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedNickname = localStorage.getItem('dineai_guest_nickname');
      if (savedNickname) {
        const timer = setTimeout(() => {
          setNickname(savedNickname);
        }, 0);
        return () => clearTimeout(timer);
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nickname.trim()) return;

    setIsLoading(true);
    setErrorMessage(null);

    try {
      // 1. Get or generate a unique guest token
      let guestToken = localStorage.getItem('dineai_guest_token');
      if (!guestToken) {
        guestToken = typeof crypto?.randomUUID === 'function' 
          ? crypto.randomUUID() 
          : `${Math.random().toString(36).substring(2, 15)}-${Date.now()}`;
        localStorage.setItem('dineai_guest_token', guestToken);
      }

      // Save nickname for future visits
      localStorage.setItem('dineai_guest_nickname', nickname.trim());

      // 2. Call the Server Action
      const result = await joinTable({
        tableId,
        nickname: nickname.trim(),
        guestToken,
      });

      if (result.success) {
        // 3. Redirect to the menu page on success
        router.push(`/t/${tableNumber}/menu`);
      } else {
        setErrorMessage(result.error || 'Failed to join table. Please try again.');
        setIsLoading(false);
      }
    } catch (error) {
      console.error('Error joining table:', error);
      setErrorMessage('A network error occurred. Please check your connection.');
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full bg-background/80 backdrop-blur-xl rounded-2xl shadow-xl border border-text/10 p-6 md:p-8 transition-all">
      <div className="text-center mb-6">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary/10 text-primary mb-3">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="w-6 h-6"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z"
            />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-text tracking-tight">
          {hasActiveSession ? 'Join Dining Table' : 'Start Dining Session'}
        </h2>
        <p className="text-sm text-text/60 mt-2">
          {hasActiveSession
            ? 'There is an active session. Join your friends to start ordering!'
            : `Be the first to scan. Start a session for Table ${tableNumber}`}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMessage && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs rounded-xl flex items-start gap-2 animate-fade-in">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-4 h-4 mt-0.5 shrink-0"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
              />
            </svg>
            <span>{errorMessage}</span>
          </div>
        )}

        <div>
          <label htmlFor="nickname" className="block text-xs font-semibold uppercase tracking-wider text-text/50 mb-2">
            Your Nickname
          </label>
          <input
            type="text"
            id="nickname"
            required
            disabled={isLoading}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            placeholder="e.g. Alex, Emma, Sarah"
            className="w-full px-4 py-3 bg-accent/5 border border-text/10 rounded-xl text-text placeholder-text/40 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-base disabled:opacity-60"
            maxLength={20}
          />
        </div>

        <button
          type="submit"
          disabled={isLoading || !nickname.trim()}
          className="w-full py-3.5 px-4 bg-primary hover:bg-primary/95 text-primary-foreground font-semibold rounded-xl shadow-lg shadow-primary/10 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50 disabled:cursor-not-allowed transform active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          {isLoading ? (
            <span className="w-5 h-5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
          ) : hasActiveSession ? (
            'Join Session'
          ) : (
            'Start Session'
          )}
        </button>
      </form>
    </div>
  );
}
