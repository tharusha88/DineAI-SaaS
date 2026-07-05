import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { getCachedTable, getCachedMenuItems } from '@/utils/supabase/cachedQueries';
import CartList from './CartList';
import CallWaiterButton from '@/components/CallWaiterButton';

interface PageProps {
  params: Promise<{
    table_number: string;
  }>;
}

export default async function CartPage({ params }: PageProps) {
  const { table_number } = await params;

  // 1. Parallelize table and menu items fetches using cached queries
  const [table, dbItems] = await Promise.all([
    getCachedTable(table_number),
    getCachedMenuItems()
  ]);

  if (!table) {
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

  // 3. Fetch all non-cancelled cart items for this session
  const { data: cartItems, error: cartError } = await supabaseAdmin
    .from('cart_items')
    .select('*')
    .eq('session_id', activeSession.id)
    .neq('status', 'cancelled');

  if (cartError) {
    console.error('Error fetching cart items:', cartError);
  }

  if (!dbItems || dbItems.length === 0) {
    console.error('No menu items available or error fetching menu items');
    // If database fails, redirect or handle empty menu items array safely
  }

  const menuItems = (dbItems || []).map((dbItem) => ({
    id: dbItem.id,
    name: dbItem.name,
    price: Number(dbItem.price),
    category: dbItem.category,
    description: dbItem.description,
    imageUrl: dbItem.image_url,
    popular: dbItem.popular,
    kcal: dbItem.kcal,
    time: dbItem.time,
    location: dbItem.location,
    chef: dbItem.chef,
    chefEmail: dbItem.chef_email,
    chefAvatar: dbItem.chef_avatar,
    rating: dbItem.rating !== undefined ? dbItem.rating : null,
    reviewsCount: dbItem.reviews_count !== undefined ? dbItem.reviews_count : null,
  }));

  return (
    <div className="flex-grow bg-[#0B0D12] text-white flex flex-col antialiased relative overflow-hidden">
      {/* Background Decorative Glows */}
      <div className="absolute top-[-80px] left-[-80px] w-80 h-80 rounded-full bg-[#FF5A26]/5 blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-80px] right-[-80px] w-80 h-80 rounded-full bg-[#FF5A26]/5 blur-[100px] pointer-events-none" />

      {/* 1. Header (padded to clear notch) */}
      <header className="sticky top-0 z-45 w-full bg-[#0B0D12]/80 backdrop-blur-md border-b border-white/5 px-4 pt-8 pb-4 transition-all animate-fade-in shrink-0">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <Link
            href={`/t/${table_number}/menu`}
            prefetch={true}
            replace={false}
            className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-all cursor-pointer shadow-md select-none group"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={3}
              stroke="currentColor"
              className="w-5 h-5 transition-transform group-hover:-translate-x-0.5"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </Link>
          
          <h1 className="text-lg font-sans font-semibold tracking-tight text-white select-none">
            Cart
          </h1>

          <CallWaiterButton sessionId={activeSession.id} tableNumber={table_number} size="sm" />
        </div>
      </header>

      {/* 2. Content Body (Scrollable independently) */}
      <main className="flex-grow overflow-y-auto scrollbar-none max-w-md mx-auto w-full px-4 pt-6 pb-32 relative z-10 flex flex-col">

        <CartList
          initialCartItems={cartItems || []}
          menuItems={menuItems}
          sessionId={activeSession.id}
          tableNumber={table_number}
          allMenuItems={menuItems}
        />
      </main>
    </div>
  );
}
