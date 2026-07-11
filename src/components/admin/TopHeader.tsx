'use client';

import React, { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { Menu, SunMedium, Moon } from 'lucide-react';

interface TopHeaderProps {
  onMenuClick: () => void;
}

export default function TopHeader({ onMenuClick }: TopHeaderProps) {
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    if (!mounted) return;
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <header className="sticky top-0 z-30 h-14 w-full flex items-center justify-between px-5 md:px-6 transition-all duration-300
      bg-white/80 backdrop-blur-xl border-b border-gray-100 shadow-[0_4px_24px_-12px_rgba(0,0,0,0.05)]
      dark:bg-[#050505]/80 dark:backdrop-blur-xl dark:border-white/5 dark:shadow-none
    ">
      {/* Left side: Hamburger Toggle & breadcrumb */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="p-2 -ml-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:text-neutral-600 dark:hover:text-white dark:hover:bg-neutral-800/60 md:hidden cursor-pointer transition-colors"
          aria-label="Toggle Sidebar"
        >
          <Menu className="w-4.5 h-4.5" />
        </button>
        
        <span className="hidden md:inline-block text-[11px] font-bold text-gray-400 dark:text-neutral-500 font-sans select-none tracking-widest uppercase">
          DineAI SaaS <span className="text-gray-300 dark:text-neutral-700 px-2">•</span> Restaurant Platform
        </span>
      </div>

      {/* Right side controls */}
      <div className="flex items-center gap-1.5">
        
        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:text-neutral-600 dark:hover:text-white dark:hover:bg-neutral-800/60 transition-colors cursor-pointer"
          title="Toggle Color Theme"
        >
          {mounted ? (
            theme === 'dark' ? (
              <SunMedium className="w-4 h-4 text-amber-500" />
            ) : (
              <Moon className="w-4 h-4" />
            )
          ) : (
            <div className="w-4 h-4 border border-dashed border-gray-300 dark:border-neutral-700 rounded-full animate-spin" />
          )}
        </button>

        {/* Divider */}
        <span className="h-4 w-px bg-gray-200 dark:bg-neutral-800 mx-1" />

        {/* Admin Monogram Badge */}
        <div className="w-8 h-8 rounded-[10px] bg-gradient-to-br from-gray-900 to-gray-800 dark:from-white dark:to-gray-200 flex items-center justify-center select-none cursor-pointer hover:scale-105 transition-transform duration-300 shadow-sm ml-1">
          <span className="text-[10px] font-black text-white dark:text-gray-950 tracking-tighter">AD</span>
        </div>
      </div>
    </header>
  );
}
