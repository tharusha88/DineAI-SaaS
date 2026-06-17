'use client';

import React, { useState, useEffect, useRef } from 'react';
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

  // Slider State
  const [dragX, setDragX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLButtonElement>(null);

  const [containerWidth, setContainerWidth] = useState(340);


  // Track container width for precise animation offsets
  useEffect(() => {
    if (containerRef.current) {
      setContainerWidth(containerRef.current.offsetWidth);
    }
    const handleResize = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.offsetWidth);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const trackText = hasActiveSession ? 'Slide to Join Session' : 'Slide to Start Session';
  const characters = trackText.split('');

  const getCharOpacity = (index: number) => {
    const charWidth = 7.5;
    const estimatedTextWidth = characters.length * charWidth;
    const textStart = (containerWidth - estimatedTextWidth) / 2;
    const charPos = textStart + index * charWidth;
    const handleRight = dragX + 50; // dragX + handleWidth (44) + padding (6)

    const distance = charPos - handleRight;
    
    if (distance <= 0) return 0;
    if (distance >= 15) return 1;
    return distance / 15;
  };

  const executeJoin = async (nameVal: string) => {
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
      localStorage.setItem('dineai_guest_nickname', nameVal.trim());

      // 2. Call the Server Action
      const result = await joinTable({
        tableId,
        nickname: nameVal.trim(),
        guestToken,
      });

      if (result.success) {
        // 3. Redirect to the menu page on success
        router.push(`/t/${tableNumber}/menu`);
      } else {
        setErrorMessage(result.error || 'Failed to join table. Please try again.');
        setIsLoading(false);
        setDragX(0); // Reset slider
      }
    } catch (error) {
      console.error('Error joining table:', error);
      setErrorMessage('A network error occurred. Please check your connection.');
      setIsLoading(false);
      setDragX(0); // Reset slider
    }
  };

  const getClientX = (e: MouseEvent | TouchEvent | React.MouseEvent | React.TouchEvent) => {
    if ('touches' in e) {
      return e.touches[0].clientX;
    }
    return e.clientX;
  };

  const startDrag = (e: React.MouseEvent | React.TouchEvent) => {
    if (isLoading) return;
    if (!nickname.trim()) {
      const inputEl = document.getElementById('nickname');
      if (inputEl) {
        inputEl.focus();
      }
      setErrorMessage('Please enter a nickname first.');
      return;
    }
    setIsDragging(true);
    setStartX(getClientX(e) - dragX);
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleMove = (e: MouseEvent | TouchEvent) => {
      if (!containerRef.current || !handleRef.current) return;
      const containerWidth = containerRef.current.offsetWidth;
      const handleWidth = handleRef.current.offsetWidth;
      const maxDrag = containerWidth - handleWidth - 12; // 12px padding/border allowance
      
      const clientX = getClientX(e);
      let currentDrag = clientX - startX;
      if (currentDrag < 0) currentDrag = 0;
      if (currentDrag > maxDrag) currentDrag = maxDrag;
      setDragX(currentDrag);
    };

    const handleEnd = () => {
      setIsDragging(false);
      if (!containerRef.current || !handleRef.current) return;
      const containerWidth = containerRef.current.offsetWidth;
      const handleWidth = handleRef.current.offsetWidth;
      const maxDrag = containerWidth - handleWidth - 12;

      if (dragX >= maxDrag * 0.85) {
        // Snap to end & trigger action
        setDragX(maxDrag);
        executeJoin(nickname);
      } else {
        // Snap back to start
        setDragX(0);
      }
    };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleEnd);
    window.addEventListener('touchmove', handleMove, { passive: false });
    window.addEventListener('touchend', handleEnd);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleEnd);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleEnd);
    };
  }, [isDragging, startX, dragX, nickname, isLoading]);

  // Reset slider if loading is turned off (e.g. error)
  useEffect(() => {
    if (!isLoading && dragX > 0) {
      setDragX(0);
    }
  }, [isLoading]);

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
            onChange={(e) => setNickname(e.target.value)}
            placeholder="Guest Nickname"
            className="w-full px-5 py-4 bg-[#0D0E10] border border-neutral-800 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-[#FF5500]/60 focus:ring-1 focus:ring-[#FF5500]/25 transition-all text-sm disabled:opacity-60 font-sans shadow-inner"
            maxLength={20}
          />
        </div>

        {/* Interactive "Slide to Join" Button */}
        <div 
          ref={containerRef}
          className="relative w-full h-[58px] bg-[#0D0E10] border border-neutral-800 rounded-full flex items-center p-1.5 select-none overflow-hidden animate-slide-in-right delay-1000"
        >
          {/* Track Text with character-by-character fade out effect */}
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
            onMouseDown={startDrag}
            onTouchStart={startDrag}
            style={{ 
              transform: `translateX(${dragX}px)`,
              transition: isDragging ? 'none' : 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)'
            }}
            disabled={isLoading}
            className="w-11 h-11 rounded-full bg-[#FF5500] hover:bg-[#FF6611] flex items-center justify-center text-white shadow-lg active:scale-95 transition-colors cursor-grab active:cursor-grabbing z-10"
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
