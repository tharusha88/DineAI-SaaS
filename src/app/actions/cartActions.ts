'use server';

import { createClient } from '@supabase/supabase-js';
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

export async function placeOrder(session_id: string, guest_token: string) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      throw new Error('Supabase URL or Service Role Key is missing.');
    }

    // Initialize the Supabase admin client
    const supabaseAdminClient = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // Verify the guest_token exists in the guests table for this session_id
    const { data: guest, error: guestError } = await supabaseAdminClient
      .from('guests')
      .select('id')
      .eq('session_id', session_id)
      .eq('guest_token', guest_token)
      .maybeSingle();

    if (guestError) {
      console.error('Error verifying guest:', guestError);
      return { success: false, error: 'Verification failed.' };
    }

    if (!guest) {
      return { success: false, error: 'Guest session not found.' };
    }

    // Execute an UPDATE query on cart_items: set status = 'ordered' where session_id = session_id and status = 'added'
    const { error: updateError } = await supabaseAdminClient
      .from('cart_items')
      .update({ status: 'ordered' })
      .eq('session_id', session_id)
      .eq('status', 'added');

    if (updateError) {
      console.error('Error updating cart items status:', updateError);
      return { success: false, error: 'Failed to place order.' };
    }

    return { success: true };
  } catch (err) {
    console.error('Unhandled error in placeOrder action:', err);
    return { success: false, error: 'An unexpected server error occurred.' };
  }
}

export async function updateCartItemQuantity(cartItemId: string, newQuantity: number) {
  try {
    if (newQuantity <= 0) {
      const { error } = await supabaseAdmin
        .from('cart_items')
        .delete()
        .eq('id', cartItemId);

      if (error) {
        console.error('Error deleting cart item:', error);
        return { success: false, error: 'Failed to remove item.' };
      }
    } else {
      const { error } = await supabaseAdmin
        .from('cart_items')
        .update({ quantity: newQuantity })
        .eq('id', cartItemId);

      if (error) {
        console.error('Error updating cart item quantity:', error);
        return { success: false, error: 'Failed to update quantity.' };
      }
    }

    return { success: true };
  } catch (err) {
    console.error('Unhandled error in updateCartItemQuantity:', err);
    return { success: false, error: 'An unexpected server error occurred.' };
  }
}

