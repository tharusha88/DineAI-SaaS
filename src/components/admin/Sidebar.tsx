'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  LayoutDashboard,
  TableProperties,
  ClipboardList,
  UtensilsCrossed,
  QrCode,
  Settings2,
  X,
  Users,
  LogOut
} from 'lucide-react';
import { getCurrentUser, signOut } from '@/utils/authHelpers';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ isOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [userEmail, setUserEmail] = useState<string>('Loading...');

  useEffect(() => {
    const fetchUser = async () => {
      const user = await getCurrentUser();
      if (user?.email) setUserEmail(user.email);
    };
    fetchUser();
  }, []);

  const handleLogout = async () => {
    await signOut();
    router.replace('/admin/login');
  };

  const navLinks = [
    { name: 'Overview', href: '/admin/dashboard', icon: LayoutDashboard },
    { name: 'Live Tables', href: '/admin/tables', icon: TableProperties },
    { name: 'Order Hub', href: '/admin/orders', icon: ClipboardList },
    { name: 'Menu Editor', href: '/admin/menu', icon: UtensilsCrossed },
    { name: 'QR Center', href: '/admin/qr', icon: QrCode },
    { name: 'Brand Settings', href: '/admin/settings', icon: Settings2 },
    { name: 'Staff Control', href: '/admin/staff', icon: Users },
  ];

  return (
    <>
      {/* Mobile Drawer Overlay Backdrop */}
      {isOpen && (
        <div 
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] md:hidden"
        />
      )}

      {/* Sidebar Panel Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col w-60 transition-all duration-500 cubic-bezier(0.22, 1, 0.36, 1) md:translate-x-0 md:static md:h-screen shrink-0
          bg-white/80 backdrop-blur-xl border-r border-gray-100 shadow-[4px_0_24px_-12px_rgba(0,0,0,0.03)]
          dark:bg-[#050505]/80 dark:backdrop-blur-xl dark:border-white/5 dark:shadow-none
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* Brand Header */}
        <div className="h-14 flex items-center justify-between px-4 border-b border-gray-105 dark:border-white/5">
          <Link href="/admin/dashboard" className="flex items-center gap-2.5 group" onClick={onClose}>
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-gray-900 to-gray-800 dark:from-white dark:to-gray-200 flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform duration-300">
              <span className="text-white dark:text-gray-950 text-[10px] font-black tracking-tighter select-none">DA</span>
            </div>
            <span className="font-sans font-black text-xs text-gray-900 dark:text-white tracking-tight select-none">
              DineAI <span className="text-gray-400 dark:text-neutral-500 font-semibold">Admin</span>
            </span>
          </Link>
          
          {/* Close button on Mobile */}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded-md hover:bg-gray-105 dark:hover:bg-neutral-800 md:hidden text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Navigation Section */}
        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5 scrollbar-none">
          <p className="text-[9px] font-bold text-gray-400/80 dark:text-neutral-600 uppercase tracking-[0.12em] px-3 pb-2 select-none">
            Main Navigation
          </p>
          {navLinks.map((link) => {
            const IconComponent = link.icon;
            const isActive = pathname === link.href || pathname.startsWith(link.href + '/');

            return (
              <Link
                key={link.name}
                href={link.href}
                onClick={onClose}
                className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg transition-all duration-200 border-l-2 group
                  ${isActive 
                    ? 'border-primary bg-primary/[0.04] text-primary font-semibold dark:bg-primary/10 dark:text-primary shadow-sm' 
                    : 'border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-50/50 dark:text-neutral-450 dark:hover:text-white dark:hover:bg-white/5 font-medium'
                  }
                `}
              >
                <IconComponent className={`w-4 h-4 transition-transform duration-200 ${isActive ? 'scale-105' : 'group-hover:scale-105'}`} />
                <span className="text-[12px] tracking-wide">{link.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* User Profile Footer */}
        <div className="p-2.5 border-t border-gray-105 dark:border-white/5">
          <div className="flex items-center gap-2.5 px-2.5 py-1.5 mb-1.5 rounded-lg bg-gray-55 dark:bg-white/5 border border-gray-100 dark:border-white/10">
            <div className="w-7 h-7 rounded-md bg-gray-200 dark:bg-neutral-800 flex items-center justify-center shrink-0 select-none">
              <span className="text-[9px] font-black text-gray-700 dark:text-neutral-350 tracking-tighter">AD</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[11px] font-bold text-gray-900 dark:text-white truncate leading-tight">
                Admin Panel
              </span>
              <span className="text-[9px] text-gray-400 dark:text-neutral-500 truncate font-sans">
                {userEmail}
              </span>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-lg text-gray-500 hover:text-red-655 hover:bg-red-50 dark:text-neutral-400 dark:hover:text-red-400 dark:hover:bg-red-950/30 transition-all duration-200 font-medium text-[12px] group"
          >
            <LogOut className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}
