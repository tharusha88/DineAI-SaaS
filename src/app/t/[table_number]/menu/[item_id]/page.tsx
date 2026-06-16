import React from 'react';
import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/utils/supabase/admin';
import ItemDetailClient from './ItemDetailClient';

interface PageProps {
  params: Promise<{
    table_number: string;
    item_id: string;
  }>;
}

export default async function ItemDetailPage({ params }: PageProps) {
  const { table_number, item_id } = await params;

  // 1. Fetch table details
  const { data: table, error: tableError } = await supabaseAdmin
    .from('tables')
    .select('id')
    .eq('table_number', table_number)
    .maybeSingle();

  if (tableError || !table) {
    redirect(`/t/${table_number}`);
  }

  // 2. Fetch the currently active session
  const { data: activeSession, error: sessionError } = await supabaseAdmin
    .from('sessions')
    .select('id')
    .eq('table_id', table.id)
    .eq('is_active', true)
    .maybeSingle();

  if (sessionError || !activeSession) {
    redirect(`/t/${table_number}`);
  }

  // 3. Fetch the item from database strictly
  const { data: dbItem, error: dbError } = await supabaseAdmin
    .from('menu_items')
    .select('*')
    .eq('id', item_id)
    .maybeSingle();

  if (dbError || !dbItem) {
    redirect(`/t/${table_number}/menu`);
  }

  const item = {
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
  };

  return (
    <ItemDetailClient
      item={item}
      sessionId={activeSession.id}
      tableNumber={table_number}
    />
  );
}
