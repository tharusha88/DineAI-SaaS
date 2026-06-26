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

  // 3b. Fetch all menu items for AI pairing recommendations
  const { data: allDbItems } = await supabaseAdmin
    .from('menu_items')
    .select('id, name, price, category, description, image_url, popular, rating, reviews_count');

  const allMenuItems = (allDbItems || []).map((m) => ({
    id: m.id,
    name: m.name,
    price: Number(m.price),
    category: m.category,
    description: m.description,
    imageUrl: m.image_url,
    popular: m.popular,
    rating: m.rating !== undefined ? m.rating : null,
    reviewsCount: m.reviews_count !== undefined ? m.reviews_count : null,
  }));

  // 4. Fetch online chefs to assign the item dynamically
  const { data: chefs } = await supabaseAdmin
    .from('kitchen_staff')
    .select('name, culinary_tags, current_queue_weight')
    .eq('is_online', true);

  let assignedChefName = dbItem.chef || 'Taylor Lois';
  let assignedChefEmail = dbItem.chef_email || 'taylorlois@gmail.com';
  let assignedChefAvatar = dbItem.chef_avatar || 'https://api.dicebear.com/7.x/adventurer/svg?seed=Taylor';

  if (chefs && chefs.length > 0) {
    // Check if any online chef matches the item's category (culinary tags)
    // We accommodate singular/plural variations (e.g. Starters vs Appetizer, Mains vs Main Course, Desserts vs Dessert)
    const normalizedCategory = dbItem.category.toLowerCase();
    
    let matchingChefs = chefs.filter(chef => {
      if (!chef.culinary_tags) return false;
      return chef.culinary_tags.some((tag: string) => {
        const t = tag.toLowerCase();
        return t.includes(normalizedCategory) || 
               normalizedCategory.includes(t) ||
               (normalizedCategory === 'starters' && t === 'appetizer') ||
               (normalizedCategory === 'mains' && t === 'main course') ||
               (normalizedCategory === 'desserts' && t === 'dessert');
      });
    });

    if (matchingChefs.length === 0) {
      matchingChefs = chefs; // Fallback to all online chefs if no specific tag matches
    }

    // Sort by lowest queue workload weight
    matchingChefs.sort((a, b) => (a.current_queue_weight || 0) - (b.current_queue_weight || 0));
    const selectedChef = matchingChefs[0];

    assignedChefName = selectedChef.name;
    assignedChefEmail = `${selectedChef.name.toLowerCase().replace(/\s+/g, '')}@dineai.com`;
    assignedChefAvatar = `https://api.dicebear.com/7.x/adventurer/svg?seed=${selectedChef.name.replace(/\s+/g, '')}`;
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
    chef: assignedChefName,
    chefEmail: assignedChefEmail,
    chefAvatar: assignedChefAvatar,
    rating: dbItem.rating !== undefined ? dbItem.rating : null,
    reviewsCount: dbItem.reviews_count !== undefined ? dbItem.reviews_count : null,
  };

  return (
    <ItemDetailClient
      item={item}
      sessionId={activeSession.id}
      tableNumber={table_number}
      allMenuItems={allMenuItems}
    />
  );
}
