'use client';

import React, { useState, useEffect } from 'react';
import { useTheme } from 'next-themes';
import { Menu, Sun, Moon, Bell } from 'lucide-react';

interface TopHeaderProps {
  onMenuClick: () => void;
}

export default function TopHeader({ onMenuClick }: TopHeaderProps) {
  const [mounted, setMounted] = useState(false);
  const { theme, setTheme } = useTheme();

  // Avoid hydration mismatch by waiting until mounted client-side
  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    if (!mounted) return;
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  return (
    <header className="sticky top-0 z-30 h-16 w-full flex items-center justify-between px-6 transition-colors duration-200
      bg-white/95 border-b border-gray-200 backdrop-blur-sm
      dark:bg-[#0a0a0a]/95 dark:border-gray-800
    ">
      {/* Left side: Hamburger Toggle & Title placeholder */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="p-2 -ml-2 rounded-xl text-gray-500 hover:text-gray-700 hover:bg-gray-100 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-900 md:hidden cursor-pointer"
          aria-label="Toggle Sidebar"
        >
          <Menu className="w-5 h-5" />
        </button>
        
        <span className="hidden md:inline-block text-xs font-semibold text-gray-400 dark:text-neutral-500 font-sans select-none">
          SaaS Restaurant Management Platform
        </span>
      </div>

      {/* Right side controls */}
      <div className="flex items-center gap-3">
        
        {/* Theme Toggle Button */}
        <button
          onClick={toggleTheme}
          className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-900 transition-colors cursor-pointer"
          title="Toggle Color Theme"
        >
          {mounted ? (
            theme === 'dark' ? (
              <Sun className="w-5 h-5 text-amber-500" />
            ) : (
              <Moon className="w-5 h-5" />
            )
          ) : (
            <div className="w-5 h-5 border border-dashed border-gray-300 dark:border-neutral-700 rounded-full animate-spin" />
          )}
        </button>

        {/* Waiter Calls Alerts Icon */}
        <button
          className="w-10 h-10 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-900 transition-colors cursor-pointer relative"
          title="Waiter Calls Notifications"
        >
          <Bell className="w-5 h-5" />
          {/* Notification Red Badge */}
          <span className="absolute top-2.5 right-2.5 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
          </span>
        </button>

        {/* Divider */}
        <span className="h-5 w-px bg-gray-200 dark:bg-gray-800" />

        {/* Admin Profile Avatar */}
        <div className="flex items-center gap-2">
          <div className="w-8.5 h-8.5 rounded-full overflow-hidden border border-gray-200 dark:border-gray-800 bg-gray-100 flex items-center justify-center select-none cursor-pointer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://api.dicebear.com/7.x/bottts/svg?seed=Admin"
              alt="Admin User Profile"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>
    </header>
  );
}
