'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard,
  TableProperties,
  ClipboardList,
  UtensilsCrossed,
  QrCode,
  Settings2,
  X,
  Users
} from 'lucide-react';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ isOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();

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
        className={`fixed inset-y-0 left-0 z-50 flex flex-col w-60 transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:h-screen shrink-0
          bg-white border-r border-gray-100
          dark:bg-[#080808] dark:border-neutral-900
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* Brand Header */}
        <div className="h-14 flex items-center justify-between px-5 border-b border-gray-100 dark:border-neutral-900">
          <Link href="/admin/dashboard" className="flex items-center gap-2.5" onClick={onClose}>
            <div className="w-7 h-7 rounded-lg bg-gray-950 dark:bg-white flex items-center justify-center shrink-0">
              <span className="text-white dark:text-gray-950 text-[10px] font-black tracking-tighter select-none">DA</span>
            </div>
            <span className="font-sans font-black text-[13px] text-gray-900 dark:text-white tracking-tight select-none">
              DineAI <span className="text-gray-400 dark:text-neutral-500 font-semibold">Admin</span>
            </span>
          </Link>
          
          {/* Close button on Mobile */}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-800 md:hidden text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Section */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-0.5 scrollbar-none">
          <p className="text-[9px] font-black text-gray-400 dark:text-neutral-600 uppercase tracking-[0.12em] px-3 pb-2 select-none">
            Navigation
          </p>
          {navLinks.map((link) => {
            const IconComponent = link.icon;
            const isActive = pathname === link.href || pathname.startsWith(link.href + '/');

            return (
              <Link
                key={link.name}
                href={link.href}
                onClick={onClose}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all duration-150 group relative
                  ${isActive
                    ? 'bg-gray-950 text-white dark:bg-neutral-800 dark:text-white shadow-sm'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50 dark:text-neutral-500 dark:hover:text-white dark:hover:bg-neutral-900/60'
                  }
                `}
              >
                <IconComponent 
                  className={`w-4 h-4 shrink-0 transition-colors duration-150
                    ${isActive 
                      ? 'text-white dark:text-white' 
                      : 'text-gray-400 group-hover:text-gray-700 dark:text-neutral-600 dark:group-hover:text-neutral-300'
                    }
                  `}
                  strokeWidth={isActive ? 2.5 : 2}
                />
                <span className="truncate">{link.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer Profile Badge */}
        <div className="p-3 border-t border-gray-100 dark:border-neutral-900">
          <div className="flex items-center gap-3 px-2 py-2 rounded-xl">
            <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-neutral-800 border border-gray-200 dark:border-neutral-700 flex items-center justify-center shrink-0 select-none">
              <span className="text-[10px] font-black text-gray-700 dark:text-neutral-300 tracking-tighter">AD</span>
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-[12px] font-bold text-gray-900 dark:text-white truncate leading-tight">
                Admin Panel
              </span>
              <span className="text-[10px] text-gray-400 dark:text-neutral-600 truncate font-sans">
                system@dineai.com
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
