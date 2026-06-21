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
    <header className="sticky top-0 z-30 h-14 w-full flex items-center justify-between px-5 transition-colors duration-200
      bg-white/95 border-b border-gray-100 backdrop-blur-sm
      dark:bg-[#080808]/95 dark:border-neutral-900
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
        
        <span className="hidden md:inline-block text-[11px] font-semibold text-gray-400 dark:text-neutral-600 font-sans select-none tracking-wide">
          DineAI SaaS · Restaurant Platform
        </span>
      </div>

      {/* Right side controls */}
      <div className="flex items-center gap-1.5">
        
        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 dark:text-neutral-600 dark:hover:text-white dark:hover:bg-neutral-800/60 transition-colors cursor-pointer"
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
        <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 flex items-center justify-center select-none cursor-pointer hover:border-gray-300 dark:hover:border-neutral-600 transition-colors">
          <span className="text-[10px] font-black text-gray-700 dark:text-neutral-300 tracking-tighter">AD</span>
        </div>
      </div>
    </header>
  );
}
