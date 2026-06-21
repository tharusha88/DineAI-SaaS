'use client';

import React, { useState } from 'react';
import { ThemeProvider } from '@/components/ThemeProvider';
import Sidebar from '@/components/admin/Sidebar';
import TopHeader from '@/components/admin/TopHeader';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <ThemeProvider>
      <div className="admin-font-override flex h-screen overflow-hidden bg-gray-50 text-gray-900 transition-colors duration-200 dark:bg-black/95 dark:text-white w-full">
        
        {/* Sidebar Navigation */}
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {/* Content Panel Area */}
        <div className="flex-grow flex flex-col overflow-hidden relative">
          
          {/* Header Bar */}
          <TopHeader onMenuClick={() => setSidebarOpen(true)} />

          {/* Main Content scrollable panel */}
          <main className="flex-1 overflow-y-auto p-6 scrollbar-none">
            <div className="max-w-7xl mx-auto">
              {children}
            </div>
          </main>
        </div>
      </div>
    </ThemeProvider>
  );
}
