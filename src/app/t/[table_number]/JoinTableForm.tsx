'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { joinTable } from '@/app/actions/joinTable';

interface JoinTableFormProps {
  tableNumber: string;
  tableId: string;
  hasActiveSession: boolean;
}

const safeLocalStorage = {
  getItem(key: string): string | null {
    try {
      return typeof window !== 'undefined' ? localStorage.getItem(key) : null;
    } catch (e) {
      return null;
    }
  },
  setItem(key: string, value: string): void {
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(key, value);
      }
    } catch (e) {
      console.warn('localStorage is not available:', e);
    }
  }
};

export default function JoinTableForm({
  tableNumber,
  tableId,
  hasActiveSession,
}: JoinTableFormProps) {
  const router = useRouter();
  const [nickname, setNickname] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [containerWidth, setContainerWidth] = useState(340);

  const containerRef = useRef<HTMLDivElement>(null);

  // All mutable drag state lives in refs so listeners NEVER re-bind mid-drag
  const handleElRef = useRef<HTMLButtonElement | null>(null);
  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const dragXRef = useRef(0);
  const nicknameRef = useRef(nickname);
  const isLoadingRef = useRef(isLoading);

  // Keep nickname/loading refs in sync on every render
  nicknameRef.current = nickname;
  isLoadingRef.current = isLoading;

  // Callback ref – stores the DOM node in handleElRef
  const handleRef = useCallback((node: HTMLButtonElement | null) => {
    handleElRef.current = node;
  }, []);

  // Load saved nickname on mount
  useEffect(() => {
    const savedNickname = safeLocalStorage.getItem('dineai_guest_nickname');
    if (savedNickname) setNickname(savedNickname);
  }, []);

  // Track container width
  useEffect(() => {
    const update = () => {
      if (containerRef.current) setContainerWidth(containerRef.current.offsetWidth);
    };
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const executeJoin = useCallback(async (nameVal: string) => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      let guestToken = safeLocalStorage.getItem('dineai_guest_token');
      if (!guestToken) {
        guestToken = typeof crypto?.randomUUID === 'function'
          ? crypto.randomUUID()
          : `${Math.random().toString(36).substring(2, 15)}-${Date.now()}`;
        safeLocalStorage.setItem('dineai_guest_token', guestToken);
      }
      safeLocalStorage.setItem('dineai_guest_nickname', nameVal.trim());
      const result = await joinTable({ tableId, nickname: nameVal.trim(), guestToken });
      if (result.success) {
        router.push(`/t/${tableNumber}/menu`);
      } else {
        setErrorMessage(result.error || 'Failed to join table. Please try again.');
        setIsLoading(false);
        dragXRef.current = 0;
        setDragX(0);
      }
    } catch (error) {
      console.error('Error joining table:', error);
      setErrorMessage('A network error occurred. Please check your connection.');
      setIsLoading(false);
      dragXRef.current = 0;
      setDragX(0);
    }
  }, [tableId, tableNumber, router]);

  // ── Single permanent event-listener setup ─────────────────────────────────
  // Listeners are bound ONCE and never re-bind mid-drag.
  // All mutable values are read from refs only.
  useEffect(() => {
    const getMaxDrag = (): number => {
      const container = containerRef.current;
      const handle = handleElRef.current;
      if (!container || !handle) return 300;
      return container.offsetWidth - handle.offsetWidth - 12;
    };

    const onDragStart = (clientX: number) => {
      if (isLoadingRef.current) return;
      if (!nicknameRef.current.trim()) {
        const inputEl = document.getElementById('nickname');
        if (inputEl) (inputEl as HTMLInputElement).focus();
        document.dispatchEvent(new CustomEvent('slider-nickname-error'));
        return;
      }
      isDraggingRef.current = true;
      setIsDragging(true);
      startXRef.current = clientX - dragXRef.current;
    };

    const onDragMove = (clientX: number, cancelableEvent?: Event) => {
      if (!isDraggingRef.current) return;
      if (cancelableEvent?.cancelable) cancelableEvent.preventDefault();
      const maxDrag = getMaxDrag();
      let next = clientX - startXRef.current;
      if (next < 0) next = 0;
      if (next > maxDrag) next = maxDrag;
      dragXRef.current = next;
      setDragX(next);
    };

    const onDragEnd = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      setIsDragging(false);
      const maxDrag = getMaxDrag();
      if (dragXRef.current >= maxDrag * 0.85) {
        dragXRef.current = maxDrag;
        setDragX(maxDrag);
        executeJoin(nicknameRef.current);
      } else {
        dragXRef.current = 0;
        setDragX(0);
      }
    };

    // Mouse
    const onMouseDown = (e: MouseEvent) => { e.preventDefault(); onDragStart(e.clientX); };
    const onMouseMove = (e: MouseEvent) => onDragMove(e.clientX);
    const onMouseUp = () => onDragEnd();

    // Touch
    const onTouchStart = (e: TouchEvent) => onDragStart(e.touches[0].clientX);
    const onTouchMove = (e: TouchEvent) => onDragMove(e.touches[0].clientX, e);
    const onTouchEnd = () => onDragEnd();

    // Small delay for Next.js hydration
    const timer = setTimeout(() => {
      const handle = handleElRef.current;
      if (!handle) return;

      handle.addEventListener('mousedown', onMouseDown, { passive: false });
      handle.addEventListener('touchstart', onTouchStart, { passive: true });

      window.addEventListener('mousemove', onMouseMove, { passive: true });
      window.addEventListener('mouseup', onMouseUp, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: false });
      window.addEventListener('touchend', onTouchEnd, { passive: true });
      window.addEventListener('touchcancel', onTouchEnd, { passive: true });
    }, 100);

    return () => {
      clearTimeout(timer);
      const handle = handleElRef.current;
      if (handle) {
        handle.removeEventListener('mousedown', onMouseDown);
        handle.removeEventListener('touchstart', onTouchStart);
      }
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [executeJoin]);

  // Show error for empty nickname via custom event
  useEffect(() => {
    const handler = () => setErrorMessage('Please enter a nickname first.');
    document.addEventListener('slider-nickname-error', handler);
    return () => document.removeEventListener('slider-nickname-error', handler);
  }, []);

  // Reset slider when loading stops (e.g. after error)
  useEffect(() => {
    if (!isLoading && dragXRef.current > 0) {
      dragXRef.current = 0;
      setDragX(0);
    }
  }, [isLoading]);

  const trackText = hasActiveSession ? 'Slide to Join Session' : 'Slide to Start Session';
  const characters = trackText.split('');

  const getCharOpacity = (index: number) => {
    const charWidth = 7.5;
    const estimatedTextWidth = characters.length * charWidth;
    const textStart = (containerWidth - estimatedTextWidth) / 2;
    const charPos = textStart + index * charWidth;
    const handleRight = dragX + 50;
    const distance = charPos - handleRight;
    if (distance <= 0) return 0;
    if (distance >= 15) return 1;
    return distance / 15;
  };

  return (
    <div className="w-full flex flex-col transition-all bg-transparent relative justify-end">
      <div className="space-y-4 shrink-0 pb-4 w-full">
        {errorMessage && (
          <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl flex items-start gap-2 animate-fade-in font-sans">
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
            <span className="font-medium">{errorMessage}</span>
          </div>
        )}

        <div className="w-full animate-slide-in-left delay-500">
          <input
            type="text"
            id="nickname"
            required
            disabled={isLoading}
            value={nickname}
            onChange={(e) => {
              setNickname(e.target.value);
              if (errorMessage) setErrorMessage(null);
            }}
            placeholder="Guest Nickname"
            className="w-full px-5 py-4 bg-[#0D0E10] border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/25 transition-all text-sm disabled:opacity-60 font-sans shadow-inner"
            maxLength={20}
          />
        </div>

        {/* Interactive "Slide to Join" Button */}
        <div
          ref={containerRef}
          className="relative w-full h-[58px] bg-[#0D0E10] border border-neutral-800 rounded-full flex items-center p-1.5 select-none overflow-hidden animate-slide-in-right delay-1000"
        >
          {/* Track Text */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <span className="text-[13px] font-sans font-medium text-neutral-400 select-none flex">
              {isLoading ? (
                'Joining Session...'
              ) : (
                characters.map((char, idx) => (
                  <span
                    key={idx}
                    style={{
                      opacity: getCharOpacity(idx),
                      transition: isDragging ? 'none' : 'opacity 0.25s ease-out',
                      whiteSpace: char === ' ' ? 'pre' : 'normal'
                    }}
                  >
                    {char}
                  </span>
                ))
              )}
            </span>
          </div>

          {/* Slider Handle */}
          <button
            ref={handleRef}
            type="button"
            style={{
              transform: `translateX(Rs. {dragX}px)`,
              transition: isDragging ? 'none' : 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
            disabled={isLoading}
            className="w-11 h-11 rounded-full bg-primary hover:bg-primary/90 flex items-center justify-center text-white shadow-lg transition-colors cursor-grab active:cursor-grabbing z-10 touch-none select-none"
          >
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={3}
                stroke="currentColor"
                className="w-4 h-4 text-white"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
