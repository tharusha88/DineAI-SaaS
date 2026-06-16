import React from 'react';
import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/utils/supabase/admin';
import ItemClient from './ItemClient';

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

  const item = {
    id: item_id,
    name: 'Masterful Sushi',
    price: 80,
    rating: 4.5,
    description: 'Salmon sushi rolls combine buttery salmon with seasoned rice and crisp nori. A perfect blend of fresh flavors and textures in every bite. A must-try treat for food lovers.',
    kcal: '580 Kcal',
    time: '25 min',
    location: 'Boston',
    chef: 'Taylor Lois',
    chefEmail: 'taylorlois@gmail.com',
    chefAvatar: 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor',
    imageUrl: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=800&q=80',
  };

  return (
    <ItemClient
      item={item}
      sessionId={activeSession.id}
      tableNumber={table_number}
    />
  );
}
