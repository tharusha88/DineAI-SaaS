import { supabaseAdmin } from './admin';

// Simple, size-limit-free in-memory cache store (Server-side runtime only)
const tableCache = new Map<string, { id: string }>();
let menuItemsCache: any[] | null = null;
let menuItemsLastFetched = 0;

/**
 * Cache Table ID mapping by table_number to avoid repeated database roundtrips.
 * Uses a memory Map which bypasses Next.js 2MB cache serialization limits.
 */
export async function getCachedTable(table_number: string) {
  const normalizedKey = table_number.toUpperCase();
  if (tableCache.has(normalizedKey)) {
    return tableCache.get(normalizedKey)!;
  }

  const { data, error } = await supabaseAdmin
    .from('tables')
    .select('id')
    .ilike('table_number', table_number)
    .maybeSingle();

  if (error || !data) {
    console.error(`Error fetching table mapping for ${table_number}:`, error);
    return null;
  }

  tableCache.set(normalizedKey, data);
  return data;
}

/**
 * Cache Menu Items list in memory to prevent querying database on every navigation.
 * Bypasses Next.js filesystem unstable_cache 2MB serialization limits.
 * Revalidates in the background after 5 minutes (300 seconds).
 */
export async function getCachedMenuItems() {
  const now = Date.now();
  const ttl = process.env.NODE_ENV === 'development' ? 5000 : 300000;
  
  if (menuItemsCache && (now - menuItemsLastFetched < ttl)) {
    return menuItemsCache;
  }

  const { data, error } = await supabaseAdmin
    .from('menu_items')
    .select('*');

  if (error || !data) {
    console.error('Error fetching cached menu items:', error);
    // If query fails, fallback to stale cache if available, otherwise return empty
    return menuItemsCache || [];
  }

  menuItemsCache = data;
  menuItemsLastFetched = now;
  return data;
}
