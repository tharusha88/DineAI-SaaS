import React from 'react';
import { redirect } from 'next/navigation';
import { supabase } from '@/utils/supabase/client';
import MenuClient from './MenuClient';
import FloatingCartBar from '@/components/FloatingCartBar';
import { DUMMY_MENU } from './menuData';

interface PageProps {
  params: Promise<{
    table_number: string;
  }>;
}

export default async function MenuPage({ params }: PageProps) {
  const { table_number } = await params;

  // 1. Fetch table details where table_number matches the URL parameter
  const { data: table, error: tableError } = await supabase
    .from('tables')
    .select('id')
    .eq('table_number', table_number)
    .maybeSingle();

  if (tableError || !table) {
    redirect(`/t/${table_number}`);
  }

  // 2. Fetch the currently active session for this table (if any)
  const { data: activeSession, error: sessionError } = await supabase
    .from('sessions')
    .select('id')
    .eq('table_id', table.id)
    .eq('is_active', true)
    .maybeSingle();

  if (sessionError || !activeSession) {
    // If no active session exists, redirect back to join/start session portal
    redirect(`/t/${table_number}`);
  }

  return (
    <>
      <MenuClient tableNumber={table_number} sessionId={activeSession.id} />
      <FloatingCartBar session_id={activeSession.id} menuItems={DUMMY_MENU} tableNumber={table_number} />
    </>
  );
}
