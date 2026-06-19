'use server';

import { supabaseAdmin } from '@/utils/supabase/admin';
import { revalidatePath } from 'next/cache';

interface SubmitReviewParams {
  itemId: string;
  guestToken: string;
  sessionId: string;
  rating: number;
  comment: string;
  reviewerName?: string;
  tableNumber?: string;
}

/**
 * Fetches all reviews for a menu item, sorted by latest first.
 */
export async function getMenuItemReviews(itemId: string) {
  try {
    const { data, error } = await supabaseAdmin
      .from('menu_item_reviews')
      .select('*')
      .eq('item_id', itemId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching reviews:', error);
      return { success: false, error: 'Failed to retrieve reviews from database.' };
    }

    return { success: true, reviews: data || [] };
  } catch (err) {
    console.error('Unhandled error in getMenuItemReviews:', err);
    return { success: false, error: 'An unexpected server error occurred.' };
  }
}

/**
 * Validates the guest session and submits a new review.
 */
export async function submitMenuItemReview({
  itemId,
  guestToken,
  sessionId,
  rating,
  comment,
  reviewerName,
  tableNumber,
}: SubmitReviewParams) {
  try {
    // 1. Verify the guest exists in this active session
    const { data: guest, error: guestError } = await supabaseAdmin
      .from('guests')
      .select('id, nickname')
      .eq('session_id', sessionId)
      .eq('guest_token', guestToken)
      .maybeSingle();

    if (guestError) {
      console.error('Error verifying guest:', guestError);
      return { success: false, error: 'Failed to verify session membership.' };
    }

    if (!guest) {
      return { success: false, error: 'Guest session not found. Please join the table again.' };
    }

    // 2. Set reviewer name to provided name or fallback to guest nickname
    const nameToUse = (reviewerName && reviewerName.trim()) || guest.nickname || 'Anonymous Guest';

    // 3. Insert review
    const { data: newReview, error: insertError } = await supabaseAdmin
      .from('menu_item_reviews')
      .insert({
        item_id: itemId,
        guest_id: guest.id,
        reviewer_name: nameToUse,
        rating,
        comment: comment.trim(),
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error inserting review:', insertError);
      return { success: false, error: 'Failed to save your review. Please try again.' };
    }

    // 4. Revalidate paths to clear server caches
    if (tableNumber) {
      revalidatePath(`/t/${tableNumber}/menu/${itemId}`);
      revalidatePath(`/t/${tableNumber}/item/${itemId}`);
      revalidatePath(`/t/${tableNumber}/menu`);
    }

    return { success: true, review: newReview };
  } catch (err) {
    console.error('Unhandled error in submitMenuItemReview Action:', err);
    return { success: false, error: 'An unexpected server error occurred.' };
  }
}
