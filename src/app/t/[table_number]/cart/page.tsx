import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { DUMMY_MENU } from '../menu/menuData';
import CartList from './CartList';

interface PageProps {
  params: Promise<{
    table_number: string;
  }>;
}

export default async function CartPage({ params }: PageProps) {
  const { table_number } = await params;

  // 1. Fetch table details where table_number matches the URL parameter
  const { data: table, error: tableError } = await supabaseAdmin
    .from('tables')
    .select('id')
    .eq('table_number', table_number)
    .maybeSingle();

  if (tableError || !table) {
    redirect(`/t/${table_number}`);
  }

  // 2. Fetch the currently active session for this table
  const { data: activeSession, error: sessionError } = await supabaseAdmin
    .from('sessions')
    .select('id')
    .eq('table_id', table.id)
    .eq('is_active', true)
    .maybeSingle();

  if (sessionError || !activeSession) {
    redirect(`/t/${table_number}`);
  }

  // 3. Fetch all cart_items for this session where status == 'added'
  const { data: cartItems, error: cartError } = await supabaseAdmin
    .from('cart_items')
    .select('*')
    .eq('session_id', activeSession.id)
    .eq('status', 'added');

  if (cartError) {
    console.error('Error fetching cart items:', cartError);
  }

  return (
    <div className="flex-grow bg-background text-text flex flex-col antialiased relative overflow-hidden">
      {/* Background Decorative Gradients (constrained to fixed px sizes) */}
      <div className="absolute top-[-80px] left-[-80px] w-80 h-80 rounded-full bg-primary/5 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-80px] right-[-80px] w-80 h-80 rounded-full bg-primary/5 blur-[100px] pointer-events-none" />

      {/* 1. Header (padded to clear notch) */}
      <header className="sticky top-0 z-45 w-full bg-background/80 backdrop-blur-md border-b border-border-custom px-4 pt-8 pb-4 transition-all animate-fade-in shrink-0">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <Link
            href={`/t/${table_number}/menu`}
            className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-text/70 hover:text-primary transition-colors cursor-pointer select-none group"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={3}
              stroke="currentColor"
              className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
            <span>Back to Menu</span>
          </Link>
          <div className="text-right">
            <span className="text-[10px] uppercase font-black tracking-widest text-primary">
              Table {table_number}
            </span>
          </div>
        </div>
      </header>

      {/* 2. Content Body (Scrollable independently) */}
      <main className="flex-grow overflow-y-auto scrollbar-none max-w-md mx-auto w-full px-4 pt-6 pb-6 relative z-10 flex flex-col">
        <h1 className="text-4xl font-serif font-bold tracking-tight mb-6 flex items-baseline gap-2 animate-slide-in-left">
          <span>Your Cart</span>
        </h1>

        <CartList
          initialCartItems={cartItems || []}
          menuItems={DUMMY_MENU}
          sessionId={activeSession.id}
        />
      </main>
    </div>
  );
}
