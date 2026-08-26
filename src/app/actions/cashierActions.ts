'use server';

import { supabaseAdmin } from '@/utils/supabase/admin';
import { placeOrder } from './cartActions';

export async function requestManualPayment(session_id: string, guest_token: string) {
  try {
    // 1. First ensure all added items are sent to kitchen
    await placeOrder(session_id, guest_token);

    // 2. Calculate unpaid amount for ordered/served items
    const { data: unpaidItems, error: itemsError } = await supabaseAdmin
      .from('cart_items')
      .select('id, quantity, item_id')
      .eq('session_id', session_id)
      .in('status', ['ordered', 'served'])
      .eq('is_paid', false);

    if (itemsError) {
      console.error('Error fetching unpaid items:', itemsError);
      return { success: false, error: 'Failed to retrieve unpaid items.' };
    }

    if (!unpaidItems || unpaidItems.length === 0) {
      return { success: false, error: 'No unpaid items found.' };
    }

    // Fetch prices and session details in parallel (independent queries)
    const itemIds = unpaidItems.map(item => item.item_id);
    const [{ data: menuItems, error: menuError }, { data: session, error: sessionError }] = await Promise.all([
      supabaseAdmin
        .from('menu_items')
        .select('id, price')
        .in('id', itemIds),
      supabaseAdmin
        .from('sessions')
        .select('table_id')
        .eq('id', session_id)
        .single(),
    ]);

    if (menuError || !menuItems) {
      console.error('Error fetching menu items:', menuError);
      return { success: false, error: 'Failed to calculate total.' };
    }

    if (sessionError || !session) {
      return { success: false, error: 'Session not found.' };
    }

    let totalAmount = 0;
    unpaidItems.forEach(cartItem => {
      const menuItem = menuItems.find(m => m.id === cartItem.item_id);
      if (menuItem) {
        totalAmount += menuItem.price * cartItem.quantity;
      }
    });

    // Add standard delivery fee
    totalAmount += 100.00;

    // Check if there's already a pending request for this session to avoid duplicates
    const { data: existingRequest } = await supabaseAdmin
      .from('cashier_requests')
      .select('id')
      .eq('session_id', session_id)
      .eq('status', 'pending')
      .maybeSingle();

    if (existingRequest) {
      // Just update the amount if it already exists
      await supabaseAdmin
        .from('cashier_requests')
        .update({ amount: totalAmount })
        .eq('id', existingRequest.id);
    } else {
      // Insert new request
      const { error: insertError } = await supabaseAdmin
        .from('cashier_requests')
        .insert({
          session_id,
          table_id: session.table_id,
          amount: totalAmount,
          status: 'pending'
        });

      if (insertError) {
        console.error('Error inserting cashier request:', insertError);
        return { success: false, error: 'Failed to notify cashier.' };
      }
    }

    return { success: true };
  } catch (err) {
    console.error('Error requesting manual payment:', err);
    return { success: false, error: 'An unexpected error occurred.' };
  }
}

export async function markCashierRequestPaid(request_id: string) {
  try {
    // 1. Get request details
    const { data: request, error: fetchError } = await supabaseAdmin
      .from('cashier_requests')
      .select('session_id, amount')
      .eq('id', request_id)
      .single();

    if (fetchError || !request) {
      return { success: false, error: 'Request not found.' };
    }

    // 2. Mark cart_items as paid
    const { error: updateItemsError } = await supabaseAdmin
      .from('cart_items')
      .update({ is_paid: true })
      .eq('session_id', request.session_id)
      .eq('is_paid', false);

    if (updateItemsError) {
      console.error('Error marking items paid:', updateItemsError);
      return { success: false, error: 'Failed to mark items as paid.' };
    }

    // 3. Insert payment record
    const { error: paymentError } = await supabaseAdmin
      .from('payments')
      .insert({
        session_id: request.session_id,
        amount: request.amount,
        payment_method: 'manual'
      });

    if (paymentError) {
      console.error('Error recording payment:', paymentError);
    }

    // 4. Mark request completed
    const { error: completeError } = await supabaseAdmin
      .from('cashier_requests')
      .update({ status: 'completed' })
      .eq('id', request_id);

    if (completeError) {
      console.error('Error completing request:', completeError);
      return { success: false, error: 'Failed to complete request.' };
    }

    return { success: true };
  } catch (err) {
    console.error('Error marking as paid:', err);
    return { success: false, error: 'An unexpected error occurred.' };
  }
}
