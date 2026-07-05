import React from 'react';
import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { getCachedTable, getCachedMenuItems } from '@/utils/supabase/cachedQueries';
import ItemDetailClient from './ItemDetailClient';

/**
 * PERFORMANCE ARCHITECTURE
 * ─────────────────────────────────────────────────────────────────────────────
 * This page only fetches what is strictly necessary to render the item detail
 * shell — table validation, the item itself, and the active session.
 *
 * Previously this page also fetched:
 *   - ALL menu_items (for AI recommendations)   ← +1 Supabase query
 *   - ALL kitchen_staff (for chef assignment)    ← +1 Supabase query
 *
 * Those were removed. AIRecommendations is a 'use client' component that
 * self-fetches its menu data from Supabase on the client after the page
 * renders, so it never blocks the server render path.
 *
 * Critical path queries (all parallel except session):
 *   1. tables          ─┐
 *   2. menu_items (1)  ─┤ Promise.all
 *                      ─┘
 *   3. sessions        ← sequential (needs table.id)
 *
 * Total blocking fetches: 2 parallel + 1 sequential = ~2 round-trips
 * Previous: 4 parallel + 1 sequential = ~2 round-trips but with larger payloads
 */

interface PageProps {
  params: Promise<{
    table_number: string;
    item_id: string;
  }>;
}

export default async function ItemDetailPage({ params }: PageProps) {
  const { table_number, item_id } = await params;

  // ── Parallelize table and menu items fetches using cached queries ──────────
  const [table, dbItems] = await Promise.all([
    getCachedTable(table_number),
    getCachedMenuItems()
  ]);

  if (!table) redirect(`/t/${table_number}`);

  // Find the specific menu item from the cached list (0ms database call)
  const dbItem = dbItems.find((m) => m.id === item_id);
  if (!dbItem) redirect(`/t/${table_number}/menu`);

  // ── Session depends on table.id — must be sequential ─────────────────────
  const { data: activeSession, error: sessionError } = await supabaseAdmin
    .from('sessions')
    .select('id')
    .eq('table_id', table.id)
    .eq('is_active', true)
    .maybeSingle();

  if (sessionError || !activeSession) redirect(`/t/${table_number}`);

  // ── Build item — no chef resolution needed (client handles it) ─────────────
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
    chef: dbItem.chef || 'Taylor Lois',
    chefEmail: dbItem.chef_email || 'taylorlois@gmail.com',
    chefAvatar: dbItem.chef_avatar || 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor',
    rating: dbItem.rating !== undefined ? dbItem.rating : null,
    reviewsCount: dbItem.reviews_count !== undefined ? dbItem.reviews_count : null,
  };

  // ── Render immediately — AIRecommendations self-fetches on the client ──────
  return (
    <ItemDetailClient
      item={item}
      sessionId={activeSession.id}
      tableNumber={table_number}
    />
  );
}
