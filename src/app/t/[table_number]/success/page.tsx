import React from 'react';
import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/utils/supabase/admin';
import SuccessClient from './SuccessClient';

interface PageProps {
  params: Promise<{
    table_number: string;
  }>;
}

export default async function SuccessPage({ params }: PageProps) {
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

  // 3. Fetch all cart items for this session
  const { data: cartItems, error: cartError } = await supabaseAdmin
    .from('cart_items')
    .select('*')
    .eq('session_id', activeSession.id);

  if (cartError) {
    console.error('Error fetching success page cart items:', cartError);
  }

  // 4. Fetch menu items strictly from database
  const { data: dbItems, error: dbError } = await supabaseAdmin
    .from('menu_items')
    .select('*');

  if (dbError) {
    console.error('Error fetching menu items:', dbError);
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

  const safeCartItems = (cartItems || []).map((item) => ({
    id: item.id,
    session_id: item.session_id,
    guest_id: item.guest_id,
    item_id: item.item_id,
    quantity: item.quantity,
    status: item.status,
    is_paid: item.is_paid,
  }));

  return (
    <SuccessClient
      tableNumber={table_number}
      sessionId={activeSession.id}
      initialCartItems={safeCartItems}
      menuItems={menuItems}
    />
  );
}

