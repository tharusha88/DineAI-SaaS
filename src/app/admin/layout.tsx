'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { ThemeProvider } from '@/components/ThemeProvider';
import Sidebar from '@/components/admin/Sidebar';
import TopHeader from '@/components/admin/TopHeader';
import { getCurrentUser, getUserRole } from '@/utils/authHelpers';
import { supabase } from '@/utils/supabase/client';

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

    let active = true;

    const checkAuth = async () => {
      // 1. Get session (fast localStorage lookup)
      const { data: { session } } = await supabase.auth.getSession();
      if (!active) return;

      if (session?.user) {
        const role = getUserRole(session.user);
        if (role === 'admin') {
          setAuthorized(true);
          return;
        }
      }

      // 2. Fetch user directly from network fallback
      const { data: { user } } = await supabase.auth.getUser();
      if (!active) return;

      if (user) {
        const role = getUserRole(user);
        if (role === 'admin') {
          setAuthorized(true);
          return;
        }
      }

      // 3. Listen to auth state transitions
      let resolved = false;
      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
        if (!active) return;
        if (newSession?.user) {
          const role = getUserRole(newSession.user);
          if (role === 'admin') {
            resolved = true;
            setAuthorized(true);
            subscription.unsubscribe();
            return;
          }
        }
        if (event === 'INITIAL_SESSION' && !newSession) {
          resolved = true;
          router.replace('/admin/login');
          subscription.unsubscribe();
        }
      });

      // 4. Fallback timeout to prevent blank screens
      setTimeout(() => {
        if (!active || resolved) return;
        subscription.unsubscribe();
        router.replace('/admin/login');
      }, 1200);
    };

    checkAuth();

    return () => {
      active = false;
    };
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
