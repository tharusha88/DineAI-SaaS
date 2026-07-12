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

    // Fetch items that are currently in 'added' status before updating
    const { data: addedItems, error: selectError } = await supabaseAdminClient
      .from('cart_items')
      .select('id, item_id, quantity')
      .eq('session_id', session_id)
      .eq('status', 'added');

    if (selectError) {
      console.error('Error fetching added items:', selectError);
      return { success: false, error: 'Failed to retrieve cart items.' };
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

    let orderedItems: any[] = [];
    if (addedItems && addedItems.length > 0) {
      const itemIds = addedItems.map(item => item.item_id);
      const { data: menuItems, error: menuError } = await supabaseAdminClient
        .from('menu_items')
        .select('id, category')
        .in('id', itemIds);

      if (menuError) {
        console.error('Error fetching menu items for categories:', menuError);
      }

      orderedItems = addedItems.map(item => {
        const matchedMenu = menuItems?.find(menu => menu.id === item.item_id);
        return {
          id: item.id,
          item_id: item.item_id,
          quantity: item.quantity,
          category: matchedMenu?.category || 'Mains'
        };
      });
    }

    return { success: true, orderedItems };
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

export async function finalizePaymentAndOrder(session_id: string, guest_token: string) {
  try {
    // Verify the guest exists in the guests table
    const { data: guest, error: guestError } = await supabaseAdmin
      .from('guests')
      .select('id')
      .eq('session_id', session_id)
      .eq('guest_token', guest_token)
      .maybeSingle();

    if (guestError || !guest) {
      console.error('Error verifying guest for payment finalization:', guestError);
      return { success: false, error: 'Guest session not verified.' };
    }

    // Fetch items that are currently in 'added' status before updating
    const { data: addedItems, error: selectError } = await supabaseAdmin
      .from('cart_items')
      .select('id, item_id, quantity')
      .eq('session_id', session_id)
      .eq('status', 'added');

    if (selectError) {
      console.error('Error fetching added items for payment finalization:', selectError);
      return { success: false, error: 'Failed to retrieve cart items.' };
    }

    // 1. Update 'added' items to status='ordered' and is_paid=true
    const { error: updateAddedError } = await supabaseAdmin
      .from('cart_items')
      .update({ status: 'ordered', is_paid: true })
      .eq('session_id', session_id)
      .eq('status', 'added');

    if (updateAddedError) {
      console.error('Error updating added cart items to paid:', updateAddedError);
      return { success: false, error: 'Failed to update added order status.' };
    }

    // 2. Update 'ordered' and 'served' items to is_paid=true (retaining status)
    const { error: updateOrderedServedError } = await supabaseAdmin
      .from('cart_items')
      .update({ is_paid: true })
      .eq('session_id', session_id)
      .in('status', ['ordered', 'served']);

    if (updateOrderedServedError) {
      console.error('Error updating ordered/served cart items to paid:', updateOrderedServedError);
      return { success: false, error: 'Failed to update ordered/served status.' };
    }

    // Also record a payment row for the full amount
    const { data: cartItems } = await supabaseAdmin
      .from('cart_items')
      .select('item_id, quantity')
      .eq('session_id', session_id);

    const { data: menuItems } = await supabaseAdmin
      .from('menu_items')
      .select('id, price');

    let totalBill = 100.00;
    if (cartItems && menuItems) {
      for (const item of cartItems) {
        const matchedMenu = menuItems.find((menu) => menu.id === item.item_id);
        if (matchedMenu) {
          totalBill += Number(matchedMenu.price) * item.quantity;
        }
      }
    }

    await supabaseAdmin
      .from('payments')
      .insert({
        session_id,
        guest_id: guest.id,
        amount: totalBill,
        payment_method: 'payhere'
      });

    // Close the session only if all items are fully served and paid
    const { data: cartItemsForSession } = await supabaseAdmin
      .from('cart_items')
      .select('status')
      .eq('session_id', session_id)
      .in('status', ['ordered', 'served']);

    const allServed = cartItemsForSession && cartItemsForSession.length > 0 && cartItemsForSession.every(item => item.status === 'served');

    if (allServed) {
      const { error: sessionUpdateError } = await supabaseAdmin
        .from('sessions')
        .update({ is_active: false, status: 'completed' })
        .eq('id', session_id);

      if (sessionUpdateError) {
        console.error('Error closing session:', sessionUpdateError);
      }
    }

    let orderedItems: any[] = [];
    if (addedItems && addedItems.length > 0) {
      const itemIds = addedItems.map(item => item.item_id);
      const { data: menuItemsData } = await supabaseAdmin
        .from('menu_items')
        .select('id, category')
        .in('id', itemIds);

      orderedItems = addedItems.map(item => {
        const matchedMenu = menuItemsData?.find(menu => menu.id === item.item_id);
        return {
          id: item.id,
          item_id: item.item_id,
          quantity: item.quantity,
          category: matchedMenu?.category || 'Mains'
        };
      });
    }

    return { success: true, orderedItems };
  } catch (err) {
    console.error('Unhandled error in finalizePaymentAndOrder:', err);
    return { success: false, error: 'An unexpected server error occurred.' };
  }
}

export async function recordPayment(session_id: string, guest_token: string, amount: number) {
  try {
    // 1. Verify guest
    const { data: guest, error: guestError } = await supabaseAdmin
      .from('guests')
      .select('id')
      .eq('session_id', session_id)
      .eq('guest_token', guest_token)
      .maybeSingle();

    if (guestError || !guest) {
      console.error('Error verifying guest for payment:', guestError);
      return { success: false, error: 'Guest session not verified.' };
    }

    // 2. Insert payment record
    const { error: insertError } = await supabaseAdmin
      .from('payments')
      .insert({
        session_id,
        guest_id: guest.id,
        amount,
        payment_method: 'payhere'
      });

    if (insertError) {
      console.error('Error inserting payment record:', insertError);
      return { success: false, error: 'Failed to record payment.' };
    }

    // Fetch items that are currently in 'added' status before updating
    const { data: addedItems, error: selectError } = await supabaseAdmin
      .from('cart_items')
      .select('id, item_id, quantity')
      .eq('session_id', session_id)
      .eq('status', 'added');

    if (selectError) {
      console.error('Error fetching added items for recordPayment:', selectError);
      return { success: false, error: 'Failed to retrieve cart items.' };
    }

    // 3. Move any 'added' items to 'ordered' (since they have now paid/ordered)
    const { error: updateOrderError } = await supabaseAdmin
      .from('cart_items')
      .update({ status: 'ordered' })
      .eq('session_id', session_id)
      .eq('status', 'added');

    if (updateOrderError) {
      console.error('Error updating status to ordered:', updateOrderError);
    }

    // 4. Calculate total bill of all items in ['ordered', 'served']
    const { data: cartItems } = await supabaseAdmin
      .from('cart_items')
      .select('item_id, quantity')
      .eq('session_id', session_id)
      .in('status', ['ordered', 'served']);

    const { data: menuItems } = await supabaseAdmin
      .from('menu_items')
      .select('id, price');

    let totalBill = 100.00; // start with delivery fee
    if (cartItems && menuItems) {
      for (const item of cartItems) {
        const matchedMenu = menuItems.find((menu) => menu.id === item.item_id);
        if (matchedMenu) {
          totalBill += Number(matchedMenu.price) * item.quantity;
        }
      }
    }

    // 5. Get sum of all payments for the session
    const { data: payments } = await supabaseAdmin
      .from('payments')
      .select('amount')
      .eq('session_id', session_id);

    const totalPaid = (payments || []).reduce((sum, p) => sum + Number(p.amount), 0);

    // 6. If totalPaid >= totalBill, update all items to is_paid = true
    // 6. If totalPaid >= totalBill, update all items to is_paid = true
    if (totalPaid >= totalBill - 0.05) { // allow small float buffer
      await supabaseAdmin
        .from('cart_items')
        .update({ is_paid: true })
        .eq('session_id', session_id)
        .in('status', ['ordered', 'served']);

      // Close the session only if all items are fully served
      const { data: cartItemsForSession } = await supabaseAdmin
        .from('cart_items')
        .select('status')
        .eq('session_id', session_id)
        .in('status', ['ordered', 'served']);

      const allServed = cartItemsForSession && cartItemsForSession.length > 0 && cartItemsForSession.every(item => item.status === 'served');

      if (allServed) {
        await supabaseAdmin
          .from('sessions')
          .update({ is_active: false, status: 'completed' })
          .eq('id', session_id);
      }
    }

    let orderedItems: any[] = [];
    if (addedItems && addedItems.length > 0) {
      const itemIds = addedItems.map(item => item.item_id);
      const { data: menuItemsData } = await supabaseAdmin
        .from('menu_items')
        .select('id, category')
        .in('id', itemIds);

      orderedItems = addedItems.map(item => {
        const matchedMenu = menuItemsData?.find(menu => menu.id === item.item_id);
        return {
          id: item.id,
          item_id: item.item_id,
          quantity: item.quantity,
          category: matchedMenu?.category || 'Mains'
        };
      });
    }

    return { success: true, totalPaid, totalBill, isFullyPaid: totalPaid >= totalBill - 0.05, orderedItems };
  } catch (err) {
    console.error('Unhandled error in recordPayment:', err);
    return { success: false, error: 'An unexpected server error occurred.' };
  }
}

export async function finalizeMyItemsPayment(
  session_id: string,
  guest_token: string,
  amount: number
) {
  try {
    // 1. Verify guest
    const { data: guest, error: guestError } = await supabaseAdmin
      .from('guests')
      .select('id')
      .eq('session_id', session_id)
      .eq('guest_token', guest_token)
      .maybeSingle();

    if (guestError || !guest) {
      console.error('Error verifying guest for my items payment:', guestError);
      return { success: false, error: 'Guest session not verified.' };
    }

    // 2. Insert payment record
    const { error: insertError } = await supabaseAdmin
      .from('payments')
      .insert({
        session_id,
        guest_id: guest.id,
        amount,
        payment_method: 'payhere'
      });

    if (insertError) {
      console.error('Error inserting payment record:', insertError);
      return { success: false, error: 'Failed to record payment.' };
    }

    // Fetch items that are currently in 'added' status for this specific guest before updating
    const { data: addedItems, error: selectError } = await supabaseAdmin
      .from('cart_items')
      .select('id, item_id, quantity')
      .eq('session_id', session_id)
      .eq('guest_id', guest.id)
      .eq('status', 'added');

    if (selectError) {
      console.error('Error fetching guest added items for finalization:', selectError);
      return { success: false, error: 'Failed to retrieve cart items.' };
    }

    // 3. Move 'added' items for this specific guest to 'ordered' and set is_paid = true
    const { error: updateAddedError } = await supabaseAdmin
      .from('cart_items')
      .update({ status: 'ordered', is_paid: true })
      .eq('session_id', session_id)
      .eq('guest_id', guest.id)
      .eq('status', 'added');

    if (updateAddedError) {
      console.error('Error updating guest added items to ordered and paid:', updateAddedError);
    }

    // 4. Mark existing 'ordered' and 'served' items as is_paid = true for this guest
    const { error: updateOrderedServedError } = await supabaseAdmin
      .from('cart_items')
      .update({ is_paid: true })
      .eq('session_id', session_id)
      .eq('guest_id', guest.id)
      .in('status', ['ordered', 'served']);

    if (updateOrderedServedError) {
      console.error('Error updating guest ordered/served items to paid:', updateOrderedServedError);
    }

    // 5. Calculate total bill of all items in ['ordered', 'served']
    const { data: cartItems } = await supabaseAdmin
      .from('cart_items')
      .select('item_id, quantity')
      .eq('session_id', session_id)
      .in('status', ['ordered', 'served']);

    const { data: menuItems } = await supabaseAdmin
      .from('menu_items')
      .select('id, price');

    let totalBill = 100.00;
    if (cartItems && menuItems) {
      for (const item of cartItems) {
        const matchedMenu = menuItems.find((menu) => menu.id === item.item_id);
        if (matchedMenu) {
          totalBill += Number(matchedMenu.price) * item.quantity;
        }
      }
    }

    // 6. Get sum of all payments for the session
    const { data: payments } = await supabaseAdmin
      .from('payments')
      .select('amount')
      .eq('session_id', session_id);

    const totalPaid = (payments || []).reduce((sum, p) => sum + Number(p.amount), 0);

    // 7. If totalPaid >= totalBill, close the session and ensure all items are paid
    if (totalPaid >= totalBill - 0.05) {
      await supabaseAdmin
        .from('cart_items')
        .update({ is_paid: true })
        .eq('session_id', session_id)
        .in('status', ['ordered', 'served']);

      // Close the session only if all items are fully served
      const { data: cartItemsForSession } = await supabaseAdmin
        .from('cart_items')
        .select('status')
        .eq('session_id', session_id)
        .in('status', ['ordered', 'served']);

      const allServed = cartItemsForSession && cartItemsForSession.length > 0 && cartItemsForSession.every(item => item.status === 'served');

      if (allServed) {
        await supabaseAdmin
          .from('sessions')
          .update({ is_active: false, status: 'completed' })
          .eq('id', session_id);
      }
    }

    let orderedItems: any[] = [];
    if (addedItems && addedItems.length > 0) {
      const itemIds = addedItems.map(item => item.item_id);
      const { data: menuItemsData } = await supabaseAdmin
        .from('menu_items')
        .select('id, category')
        .in('id', itemIds);

      orderedItems = addedItems.map(item => {
        const matchedMenu = menuItemsData?.find(menu => menu.id === item.item_id);
        return {
          id: item.id,
          item_id: item.item_id,
          quantity: item.quantity,
          category: matchedMenu?.category || 'Mains'
        };
      });
    }

    return { success: true, orderedItems };
  } catch (err) {
    console.error('Unhandled error in finalizeMyItemsPayment:', err);
    return { success: false, error: 'An unexpected server error occurred.' };
  }
}

