'use server';

import { supabaseAdmin } from '@/utils/supabase/admin';

interface AddToCartParams {
  sessionId: string;
  guestToken: string;
  itemId: string;
  quantity?: number;
}

export async function addToCart({
  sessionId,
  guestToken,
  itemId,
  quantity = 1,
}: AddToCartParams) {
  try {
    // 1. Query the guests table to find the guest_id matching the provided session_id and guest_token
    const { data: guest, error: guestError } = await supabaseAdmin
      .from('guests')
      .select('id')
      .eq('session_id', sessionId)
      .eq('guest_token', guestToken)
      .maybeSingle();

    if (guestError) {
      console.error('Error finding guest:', guestError);
      return { success: false, error: 'Failed to verify guest membership.' };
    }

    if (!guest) {
      return { success: false, error: 'Guest record not found. Please rejoin the table portal.' };
    }

    // 2. Insert a new record into cart_items with status 'added'
    const { error: insertError } = await supabaseAdmin
      .from('cart_items')
      .insert({
        session_id: sessionId,
        guest_id: guest.id,
        item_id: itemId,
        quantity,
        status: 'added',
      });

    if (insertError) {
      console.error('Error inserting cart item:', insertError);
      return { success: false, error: 'Failed to add item to the database cart.' };
    }

    return { success: true };
  } catch (err) {
    console.error('Unhandled error in addToCart Action:', err);
    return { success: false, error: 'An unexpected server error occurred.' };
  }
}
