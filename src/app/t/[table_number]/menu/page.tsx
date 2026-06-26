import React from 'react';
import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/utils/supabase/admin';
import MenuClient from './MenuClient';
import FloatingCartBar from '@/components/FloatingCartBar';

interface PageProps {
  params: Promise<{
    table_number: string;
  }>;
}

export default async function MenuPage({ params }: PageProps) {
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

  // 2. Fetch the currently active session for this table (if any)
  const { data: activeSession, error: sessionError } = await supabaseAdmin
    .from('sessions')
    .select('id')
    .eq('table_id', table.id)
    .eq('is_active', true)
    .maybeSingle();

  if (sessionError || !activeSession) {
    // If no active session exists, redirect back to join/start session portal
    redirect(`/t/${table_number}`);
  }

  // 3. Fetch menu items strictly from database
  const { data: dbItems, error: dbError } = await supabaseAdmin
    .from('menu_items')
    .select('*');

  if (dbError || !dbItems || dbItems.length === 0) {
    console.error('Error fetching menu items:', dbError);
    // If database query failed or has no items, render empty state or redirect
    return (
      <div className="flex-grow bg-background text-text flex items-center justify-center p-6 text-center h-full">
        <div>
          <span className="text-3xl">⚠️</span>
          <h2 className="font-syne font-bold text-white mt-3 text-lg">Menu Unavilable</h2>
          <p className="text-xs text-neutral-400 mt-1 max-w-[220px] mx-auto font-sans leading-relaxed">
            Please run the SQL migration schema in the database to register menu items.
          </p>
        </div>
      </div>
    );
  }

  const menuItems = dbItems.map((dbItem) => ({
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
    <>
      <MenuClient tableNumber={table_number} sessionId={activeSession.id} menuItems={menuItems} />
      <FloatingCartBar session_id={activeSession.id} menuItems={menuItems} tableNumber={table_number} />
    </>
  );
}
