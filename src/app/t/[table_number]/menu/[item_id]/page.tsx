import React from 'react';
import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { DUMMY_MENU } from '../menuData';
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

  // 3. Find the item in DUMMY_MENU
  const item = DUMMY_MENU.find((m) => m.id === item_id);
  if (!item) {
    redirect(`/t/${table_number}/menu`);
  }

  return (
    <ItemDetailClient
      item={item}
      sessionId={activeSession.id}
      tableNumber={table_number}
    />
  );
}
