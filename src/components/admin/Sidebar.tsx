'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  ChartBar, 
  LayoutGrid, 
  ClipboardList, 
  Utensils, 
  QrCode, 
  Palette,
  X 
} from 'lucide-react';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export default function Sidebar({ isOpen = false, onClose }: SidebarProps) {
  const pathname = usePathname();

  const navLinks = [
    { name: 'Overview', href: '/admin/dashboard', icon: ChartBar },
    { name: 'Live Tables', href: '/admin/tables', icon: LayoutGrid },
    { name: 'Order Hub', href: '/admin/orders', icon: ClipboardList },
    { name: 'Menu Editor', href: '/admin/menu', icon: Utensils },
    { name: 'QR Center', href: '/admin/qr', icon: QrCode },
    { name: 'Brand Settings', href: '/admin/settings', icon: Palette },
  ];

  return (
    <>
      {/* Mobile Drawer Overlay Backdrop */}
      {isOpen && (
        <div 
          onClick={onClose}
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm md:hidden transition-opacity duration-300"
        />
      )}

      {/* Sidebar Panel Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col w-64 border-r transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:h-screen shrink-0
          bg-white text-gray-900 border-gray-200
          dark:bg-[#0a0a0a] dark:text-white dark:border-gray-800
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* Brand Header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-gray-200 dark:border-gray-800">
          <Link href="/admin/dashboard" className="flex items-center gap-2" onClick={onClose}>
            <span className="font-syne font-extrabold text-lg text-primary tracking-tight">
              DineAI <span className="text-gray-900 dark:text-white">Admin</span>
            </span>
          </Link>
          
          {/* Close button on Mobile */}
          {onClose && (
            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-neutral-800 md:hidden text-gray-500 hover:text-gray-700 dark:text-neutral-400"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Navigation Section */}
        <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-1 scrollbar-none">
          {navLinks.map((link) => {
            const IconComponent = link.icon;
            const isActive = pathname === link.href || pathname.startsWith(link.href + '/');

            return (
              <Link
                key={link.name}
                href={link.href}
                onClick={onClose}
                className={`flex items-center gap-3.5 px-4.5 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group relative
                  ${isActive
                    ? 'bg-primary/10 text-primary border-r-4 border-primary dark:bg-primary/20'
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50 dark:text-neutral-400 dark:hover:text-white dark:hover:bg-neutral-900'
                  }
                `}
              >
                <IconComponent 
                  className={`w-5 h-5 shrink-0 transition-colors duration-200
                    ${isActive 
                      ? 'text-primary' 
                      : 'text-gray-400 group-hover:text-gray-900 dark:text-neutral-400 dark:group-hover:text-white'
                    }
                  `} 
                />
                <span className="truncate">{link.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Simple Footer/Profile info */}
        <div className="p-4 border-t border-gray-200 dark:border-gray-800 select-none">
          <div className="flex items-center gap-3 px-2">
            <div className="w-8 h-8 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center text-primary text-xs font-black">
              A
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold text-gray-900 dark:text-white truncate">
                Admin Panel
              </span>
              <span className="text-[10px] text-gray-400 truncate">
                system@dineai.com
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
