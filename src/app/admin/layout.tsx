'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { ThemeProvider } from '@/components/ThemeProvider';
import Sidebar from '@/components/admin/Sidebar';
import TopHeader from '@/components/admin/TopHeader';
import { getCurrentUser, getUserRole } from '@/utils/authHelpers';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authorized, setAuthorized] = useState(false);

  const [mounted, setMounted] = useState(false);

  const isAuthPage = pathname === '/admin/login' || pathname === '/admin/setup';

  useEffect(() => {
    setMounted(true);
    if (isAuthPage) return;

    const checkAuth = async () => {
      const user = await getCurrentUser();
      const role = getUserRole(user);
      if (!user || role !== 'admin') {
        router.replace('/admin/login');
      } else {
        setAuthorized(true);
      }
    };
    checkAuth();
  }, [router, isAuthPage]);

  // Prevent hydration errors by not rendering on server
  if (!mounted) {
    return null;
  }

  if (isAuthPage) {
    return <ThemeProvider>{children}</ThemeProvider>;
  }

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <div className="w-5 h-5 rounded-full border-2 border-white/20 border-t-amber-400 animate-spin" />
      </div>
    );
  }

  return (
    <ThemeProvider>
      <div className="admin-font-override flex h-screen overflow-hidden bg-[#f8fafc] text-slate-900 transition-colors duration-500 dark:bg-[#050505] dark:text-white w-full">
        
        {/* Sidebar Navigation */}
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {/* Content Panel Area */}
        <div className="flex-grow flex flex-col overflow-hidden relative">
          
          {/* Header Bar */}
          <TopHeader onMenuClick={() => setSidebarOpen(true)} />

          {/* Main Content scrollable panel */}
          <main id="admin-main-scroll" className="flex-1 overflow-y-auto p-3 md:p-4 scrollbar-none">
            <div className="max-w-7xl mx-auto">
              {children}
            </div>
          </main>
        </div>
      </div>
    </ThemeProvider>
  );
}
