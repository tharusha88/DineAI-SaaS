'use client';

import React from 'react';
import Link from 'next/link';
import {
  ChefHat,
  LayoutDashboard,
  QrCode,
  UserCheck,
  CircleDollarSign,
  ArrowRight,
  Sparkles,
  Utensils,
  Layers,
  Zap
} from 'lucide-react';

export default function Home() {
  const portals = [
    {
      title: 'Customer Self-Service',
      description: 'Place orders, split bills, and pay directly from the dining table.',
      link: '/t/Table-01',
      icon: <QrCode className="w-5 h-5" />,
      badge: 'Table Portal',
      color: 'from-orange-500/20 to-amber-500/10 border-orange-500/20 text-[#FF5A26]'
    },
    {
      title: 'Admin Dashboard',
      description: 'Manage digital menus, table layouts, staff, and view live sales analytics.',
      link: '/admin/dashboard',
      icon: <LayoutDashboard className="w-5 h-5" />,
      badge: 'Restaurant Manager',
      color: 'from-blue-500/20 to-indigo-500/10 border-blue-500/20 text-blue-400'
    },
    {
      title: 'Kitchen Console (KDS)',
      description: 'Real-time order prep queues, batch updates, and ticket dispatch.',
      link: '/kds',
      icon: <ChefHat className="w-5 h-5" />,
      badge: 'Culinary Team',
      color: 'from-green-500/20 to-emerald-500/10 border-green-500/20 text-green-400'
    },
    {
      title: 'Waiter Station',
      description: 'Respond to service calls, track tables, and monitor shifts and tips.',
      link: '/waiter/dashboard',
      icon: <UserCheck className="w-5 h-5" />,
      badge: 'Service Staff',
      color: 'from-purple-500/20 to-pink-500/10 border-purple-500/20 text-purple-400'
    },
    {
      title: 'Cashier Terminal',
      description: 'Settle manual billing requests, process cash payments, and checkout tables.',
      link: '/cashier/dashboard',
      icon: <CircleDollarSign className="w-5 h-5" />,
      badge: 'Billing Clerk',
      color: 'from-cyan-500/20 to-teal-500/10 border-cyan-500/20 text-cyan-400'
    }
  ];

  return (
    <div className="min-h-screen bg-[#0B0D12] text-white flex flex-col justify-between overflow-x-hidden relative font-sans">
      {/* Decorative Glow Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] rounded-full bg-[#FF5A26]/5 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-[#FF5A26]/3 blur-[150px] pointer-events-none" />
      
      {/* Top Navbar */}
      <header className="w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between relative z-10">
        <div className="flex items-center gap-2 select-none">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF5500] to-[#FF8800] flex items-center justify-center shadow-lg shadow-[#FF5500]/20">
            <Utensils className="w-5 h-5 text-white" />
          </div>
          <span className="font-syne font-black text-xl tracking-wider uppercase bg-gradient-to-r from-white via-white to-gray-400 bg-clip-text text-transparent">
            Dine<span className="text-[#FF5A26]">AI</span>
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-[10px] uppercase font-bold tracking-widest text-white/40 bg-white/5 border border-white/5 rounded-full px-3 py-1 select-none">
            v1.2.0
          </span>
        </div>
      </header>

      {/* Hero Header */}
      <main className="flex-grow max-w-7xl mx-auto px-6 pt-10 pb-20 relative z-10 w-full flex flex-col items-center">
        <div className="text-center max-w-3xl space-y-5 mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[#FF7A50] text-[10px] font-bold uppercase tracking-wider select-none animate-pulse">
            <Sparkles className="w-3.5 h-3.5" /> Core Portal Directory
          </div>
          <h1 className="text-4xl md:text-6xl font-syne font-extrabold tracking-tight leading-tight uppercase">
            Smart QR Dining <br className="hidden md:block"/> 
            <span className="bg-gradient-to-r from-[#FF5500] to-[#FF8800] bg-clip-text text-transparent">
              SaaS Platform
            </span>
          </h1>
          <p className="text-sm md:text-base text-neutral-400 font-sans max-w-2xl mx-auto leading-relaxed">
            Welcome to DineAI. Access specific device terminals and portal views to experience or manage autonomous, real-time guest operations.
          </p>
        </div>

        {/* Portals Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-6xl">
          {portals.map((portal, idx) => (
            <Link
              key={idx}
              href={portal.link}
              className="group relative flex flex-col justify-between p-6 rounded-3xl bg-white/[0.02] border border-white/5 hover:border-white/10 hover:bg-white/[0.04] transition-all duration-300 shadow-2xl cursor-pointer hover:-translate-y-1"
            >
              {/* Inner ambient glow on card hover */}
              <div className="absolute inset-0 bg-gradient-to-br from-white/[0.01] to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-3xl" />
              
              <div className="space-y-4 relative z-10">
                <div className="flex justify-between items-start">
                  <div className={`p-3 rounded-2xl bg-gradient-to-br border flex items-center justify-center ${portal.color}`}>
                    {portal.icon}
                  </div>
                  <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-neutral-400 bg-white/5 border border-white/5 px-2.5 py-1 rounded-lg">
                    {portal.badge}
                  </span>
                </div>
                <div className="space-y-2">
                  <h3 className="font-syne font-bold text-lg text-white group-hover:text-[#FF7A50] transition-colors uppercase tracking-wide">
                    {portal.title}
                  </h3>
                  <p className="text-xs text-neutral-400 font-sans leading-relaxed">
                    {portal.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-xs font-bold text-white group-hover:text-[#FF5500] transition-colors mt-6 select-none relative z-10">
                <span>Launch Portal</span> 
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
          ))}
        </div>

        {/* Feature Highlights Banner */}
        <div className="mt-20 w-full max-w-5xl rounded-[32px] p-6 md:p-8 bg-gradient-to-br from-white/[0.03] to-white/[0.01] border border-white/5 grid grid-cols-1 md:grid-cols-3 gap-6 relative select-none">
          <div className="flex items-start gap-4">
            <div className="p-2.5 rounded-xl bg-orange-500/10 border border-orange-500/20 text-[#FF5A26]">
              <Zap className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-xs uppercase text-white">Realtime Operations</h4>
              <p className="text-[11px] text-neutral-500 leading-relaxed font-sans">
                Cart synchronization and status propagation across all devices powered by Supabase WebSockets.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <CircleDollarSign className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-xs uppercase text-white">Secure Checkout</h4>
              <p className="text-[11px] text-neutral-500 leading-relaxed font-sans">
                LKR payment processing and webhook reconciliation natively integrated via PayHere sandbox.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-4">
            <div className="p-2.5 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <Layers className="w-4 h-4" />
            </div>
            <div className="space-y-1">
              <h4 className="font-bold text-xs uppercase text-white">SaaS Control Center</h4>
              <p className="text-[11px] text-neutral-500 leading-relaxed font-sans">
                Create table configurations, edit restaurant profiles, adjust menus, and review earnings on-the-fly.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-white/5 py-6 bg-black/30 select-none relative z-10 text-center text-[11px] text-neutral-500 font-sans">
        <p>&copy; {new Date().getFullYear()} DineAI Restaurant SaaS. All rights reserved. Designed for premium table self-service.</p>
      </footer>
    </div>
  );
}
