'use server';

import crypto from 'crypto';
import { supabaseAdmin } from '@/utils/supabase/admin';
import { headers } from 'next/headers';

interface InitiateFullPaymentResponse {
  success: boolean;
  error?: string;
  paymentData?: {
    merchant_id: string;
    return_url: string;
    cancel_url: string;
    notify_url: string;
    order_id: string;
    items: string;
    currency: string;
    amount: string;
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    country: string;
    hash: string;
  };
}

export async function initiateFullPayment(
  session_id: string,
  table_number: string,
  tipAmount = 0
): Promise<InitiateFullPaymentResponse> {
  try {
    // 1. Fetch ordered/added/served cart items
    const { data: cartItems, error: cartError } = await supabaseAdmin
      .from('cart_items')
      .select('item_id, quantity')
      .eq('session_id', session_id)
      .in('status', ['added', 'ordered', 'served']);

    if (cartError) {
      console.error('Error fetching cart items for payment:', cartError);
      return { success: false, error: 'Failed to retrieve session items.' };
    }

    if (!cartItems || cartItems.length === 0) {
      return { success: false, error: 'No items found in this session.' };
    }

    // 2. Fetch menu items strictly from database to calculate total amount
    const { data: menuItems, error: menuError } = await supabaseAdmin
      .from('menu_items')
      .select('id, price');

    if (menuError || !menuItems) {
      console.error('Error fetching menu items for pricing:', menuError);
      return { success: false, error: 'Failed to retrieve menu pricing.' };
    }

    // 3. Compute totalAmount
    let totalAmount = 0;
    for (const item of cartItems) {
      const matchedMenu = menuItems.find((menu) => menu.id === item.item_id);
      if (matchedMenu) {
        totalAmount += Number(matchedMenu.price) * item.quantity;
      }
    }

    if (totalAmount <= 0) {
      return { success: false, error: 'Total order amount must be greater than zero.' };
    }

    // Add service/delivery fee (matching layout calculations)
    const deliveryFee = 100.00;
    const finalAmount = totalAmount + deliveryFee + tipAmount;

    // 4. Retrieve PayHere environment credentials
    const merchantId = process.env.NEXT_PUBLIC_PAYHERE_MERCHANT_ID || '1235647';
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET || '';
    const currency = 'LKR';

    // 5. Generate unique order ID and PayHere MD5 signature hash
    const order_id = `Order-Full-${session_id.slice(0, 8)}-${Date.now()}-Tip-${tipAmount}`;
    const formattedAmount = parseFloat(finalAmount.toString()).toFixed(2);

    // Step 1: Hash the secret and make it uppercase
    const hashedSecret = crypto.createHash('md5').update(merchantSecret).digest('hex').toUpperCase();

    // Step 2: Concatenate exactly in this order
    const hashString = merchantId + order_id + formattedAmount + currency + hashedSecret;

    // Step 3: Hash the final string and make it uppercase
    const finalHash = crypto.createHash('md5').update(hashString).digest('hex').toUpperCase();

    // 6. Fetch guest name details for payment metadata
    const { data: guests } = await supabaseAdmin
      .from('guests')
      .select('nickname')
      .eq('session_id', session_id);

    const guestNickname = guests && guests.length > 0 ? guests[0].nickname : 'Guest';

    const headersList = await headers();
    const host = headersList.get('x-forwarded-host') || headersList.get('host') || 'localhost:3000';
    const protocol = headersList.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
    const baseUrl = `${protocol}://${host}`;
    const notifyBase = process.env.NGROK_URL || baseUrl;

    // 7. Construct and return payment object
    const paymentData = {
      merchant_id: merchantId,
      return_url: `${baseUrl}/t/${table_number}/success`,
      cancel_url: `${baseUrl}/t/${table_number}/cart`,
      notify_url: `${notifyBase}/api/payhere/notify`,
      order_id,
      items: 'DineAI Full Bill Payment',
      currency,
      amount: formattedAmount,
      first_name: guestNickname,
      last_name: 'DineAI User',
      email: 'guest@dineai.com',
      phone: '0771234567',
      address: `Restaurant Dining Table ${table_number}`,
      city: 'Colombo',
      country: 'Sri Lanka',
      hash: finalHash,
      custom_1: session_id,
      custom_2: 'FULL',
    };

    return {
      success: true,
      paymentData,
    };
  } catch (err) {
    console.error('Unhandled error in initiateFullPayment Server Action:', err);
    return { success: false, error: 'An unexpected payment server error occurred.' };
  }
}

export async function initiateSplitPayment(
  session_id: string,
  table_number: string,
  guestToken: string,
  splitCount: number,
  tipAmount = 0
): Promise<InitiateFullPaymentResponse> {
  try {
    if (splitCount <= 0) {
      return { success: false, error: 'Split count must be greater than zero.' };
    }

    // 1. Fetch ordered/added/served cart items
    const { data: cartItems, error: cartError } = await supabaseAdmin
      .from('cart_items')
      .select('item_id, quantity')
      .eq('session_id', session_id)
      .in('status', ['added', 'ordered', 'served']);

    if (cartError) {
      console.error('Error fetching cart items for split payment:', cartError);
      return { success: false, error: 'Failed to retrieve session items.' };
    }

    if (!cartItems || cartItems.length === 0) {
      return { success: false, error: 'No items found in this session.' };
    }

    // 2. Fetch menu items strictly from database to calculate total amount
    const { data: menuItems, error: menuError } = await supabaseAdmin
      .from('menu_items')
      .select('id, price');

    if (menuError || !menuItems) {
      console.error('Error fetching menu items for pricing:', menuError);
      return { success: false, error: 'Failed to retrieve menu pricing.' };
    }

    // 3. Compute totalAmount
    let totalAmount = 0;
    for (const item of cartItems) {
      const matchedMenu = menuItems.find((menu) => menu.id === item.item_id);
      if (matchedMenu) {
        totalAmount += Number(matchedMenu.price) * item.quantity;
      }
    }

    if (totalAmount <= 0) {
      return { success: false, error: 'Total order amount must be greater than zero.' };
    }

    // Add service/delivery fee and divide by split count
    const deliveryFee = 100.00;
    const finalAmount = ((totalAmount + deliveryFee) / splitCount) + tipAmount;

    // 4. Retrieve PayHere environment credentials
    const merchantId = process.env.NEXT_PUBLIC_PAYHERE_MERCHANT_ID || '1235647';
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET || '';
    const currency = 'LKR';

    // 5. Generate unique order ID and PayHere MD5 signature hash
    const order_id = `Order-Split-Count-${splitCount}-Guest-${guestToken.slice(0, 8)}-${session_id.slice(0, 8)}-${Date.now()}-Tip-${tipAmount}`;
    const formattedAmount = parseFloat(finalAmount.toString()).toFixed(2);

    // Step 1: Hash the secret and make it uppercase
    const hashedSecret = crypto.createHash('md5').update(merchantSecret).digest('hex').toUpperCase();

    // Step 2: Concatenate exactly in this order
    const hashString = merchantId + order_id + formattedAmount + currency + hashedSecret;

    // Step 3: Hash the final string and make it uppercase
    const finalHash = crypto.createHash('md5').update(hashString).digest('hex').toUpperCase();

    // 6. Fetch guest name details for payment metadata
    const { data: guests } = await supabaseAdmin
      .from('guests')
      .select('nickname')
      .eq('session_id', session_id);

    const guestNickname = guests && guests.length > 0 ? guests[0].nickname : 'Guest';

    const headersList = await headers();
    const host = headersList.get('x-forwarded-host') || headersList.get('host') || 'localhost:3000';
    const protocol = headersList.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
    const baseUrl = `${protocol}://${host}`;
    const notifyBase = process.env.NGROK_URL || baseUrl;

    // 7. Construct and return payment object
    const paymentData = {
      merchant_id: merchantId,
      return_url: `${baseUrl}/t/${table_number}/success`,
      cancel_url: `${baseUrl}/t/${table_number}/cart`,
      notify_url: `${notifyBase}/api/payhere/notify`,
      order_id,
      items: `DineAI Split Bill Payment (Rs. {splitCount}-way split)`,
      currency,
      amount: formattedAmount,
      first_name: guestNickname,
      last_name: 'DineAI User',
      email: 'guest@dineai.com',
      phone: '0771234567',
      address: `Restaurant Dining Table ${table_number}`,
      city: 'Colombo',
      country: 'Sri Lanka',
      hash: finalHash,
      custom_1: session_id,
      custom_2: 'SPLIT',
    };

    return {
      success: true,
      paymentData,
    };
  } catch (err) {
    console.error('Unhandled error in initiateSplitPayment Server Action:', err);
    return { success: false, error: 'An unexpected payment server error occurred.' };
  }
}

export async function initiateRemainingPayment(
  session_id: string,
  table_number: string,
  tipAmount = 0
): Promise<InitiateFullPaymentResponse> {
  try {
    // 1. Fetch ordered/added/served cart items
    const { data: cartItems, error: cartError } = await supabaseAdmin
      .from('cart_items')
      .select('item_id, quantity')
      .eq('session_id', session_id)
      .in('status', ['added', 'ordered', 'served']);

    if (cartError) {
      console.error('Error fetching cart items for remaining payment:', cartError);
      return { success: false, error: 'Failed to retrieve session items.' };
    }

    if (!cartItems || cartItems.length === 0) {
      return { success: false, error: 'No items found in this session.' };
    }

    // 2. Fetch menu items to calculate total amount
    const { data: menuItems } = await supabaseAdmin
      .from('menu_items')
      .select('id, price');

    let totalAmount = 0;
    if (cartItems && menuItems) {
      for (const item of cartItems) {
        const matchedMenu = menuItems.find((menu) => menu.id === item.item_id);
        if (matchedMenu) {
          totalAmount += Number(matchedMenu.price) * item.quantity;
        }
      }
    }

    const deliveryFee = 100.00;
    const totalBill = totalAmount + deliveryFee;

    // 3. Get sum of all payments for the session
    const { data: payments } = await supabaseAdmin
      .from('payments')
      .select('amount')
      .eq('session_id', session_id);

    const totalPaid = (payments || []).reduce((sum, p) => sum + Number(p.amount), 0);
    const remainingAmountUSD = totalBill - totalPaid;

    if (remainingAmountUSD <= 0.05) {
      return { success: false, error: 'The bill has already been fully paid.' };
    }

    // Check remaining balance for PayHere sandbox limit check
    const finalAmountLKR = remainingAmountUSD + tipAmount;

    if (finalAmountLKR < 30.00) {
      return { success: false, error: 'Remaining balance is too small for online payment (minimum LKR 30.00).' };
    }

    // 4. Retrieve PayHere environment credentials
    const merchantId = process.env.NEXT_PUBLIC_PAYHERE_MERCHANT_ID || '1235647';
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET || '';
    const currency = 'LKR';

    // 5. Generate unique order ID and PayHere MD5 signature hash
    const order_id = `Order-Remaining-${session_id.slice(0, 8)}-${Date.now()}-Tip-${tipAmount}`;
    const formattedAmount = parseFloat(finalAmountLKR.toString()).toFixed(2);

    // Step 1: Hash the secret and make it uppercase
    const hashedSecret = crypto.createHash('md5').update(merchantSecret).digest('hex').toUpperCase();

    // Step 2: Concatenate exactly in this order
    const hashString = merchantId + order_id + formattedAmount + currency + hashedSecret;

    // Step 3: Hash the final string and make it uppercase
    const finalHash = crypto.createHash('md5').update(hashString).digest('hex').toUpperCase();

    // 6. Fetch guest name details for payment metadata
    const { data: guests } = await supabaseAdmin
      .from('guests')
      .select('nickname')
      .eq('session_id', session_id);

    const guestNickname = guests && guests.length > 0 ? guests[0].nickname : 'Guest';

    const headersList = await headers();
    const host = headersList.get('x-forwarded-host') || headersList.get('host') || 'localhost:3000';
    const protocol = headersList.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
    const baseUrl = `${protocol}://${host}`;
    const notifyBase = process.env.NGROK_URL || baseUrl;

    // 7. Construct and return payment object
    const paymentData = {
      merchant_id: merchantId,
      return_url: `${baseUrl}/t/${table_number}/success`,
      cancel_url: `${baseUrl}/t/${table_number}/cart`,
      notify_url: `${notifyBase}/api/payhere/notify`,
      order_id,
      items: 'DineAI Remaining Bill Payment',
      currency,
      amount: formattedAmount,
      first_name: guestNickname,
      last_name: 'DineAI User',
      email: 'guest@dineai.com',
      phone: '0771234567',
      address: `Restaurant Dining Table ${table_number}`,
      city: 'Colombo',
      country: 'Sri Lanka',
      hash: finalHash,
      custom_1: session_id,
      custom_2: 'REMAINING',
    };

    return {
      success: true,
      paymentData,
    };
  } catch (err) {
    console.error('Unhandled error in initiateRemainingPayment Server Action:', err);
    return { success: false, error: 'An unexpected server error occurred.' };
  }
}

export async function initiateMyItemsPayment(
  session_id: string,
  guest_token: string,
  table_number: string,
  tipAmount = 0
): Promise<InitiateFullPaymentResponse & { amountUSD?: number }> {
  try {
    // 1. Verify guest token
    const { data: guest, error: guestError } = await supabaseAdmin
      .from('guests')
      .select('id, nickname')
      .eq('session_id', session_id)
      .eq('guest_token', guest_token)
      .maybeSingle();

    if (guestError || !guest) {
      return { success: false, error: 'Guest session not verified.' };
    }

    // 2. Fetch unpaid cart items belonging to this specific guest
    const { data: cartItems, error: cartError } = await supabaseAdmin
      .from('cart_items')
      .select('item_id, quantity')
      .eq('session_id', session_id)
      .eq('guest_id', guest.id)
      .eq('is_paid', false)
      .in('status', ['added', 'ordered', 'served']);

    if (cartError) {
      console.error('Error fetching guest cart items:', cartError);
      return { success: false, error: 'Failed to retrieve your items.' };
    }

    if (!cartItems || cartItems.length === 0) {
      return { success: false, error: 'You have no unpaid items in this session.' };
    }

    // 3. Fetch menu items to calculate subtotal
    const { data: menuItems } = await supabaseAdmin
      .from('menu_items')
      .select('id, price');

    let subtotal = 0;
    if (menuItems) {
      for (const item of cartItems) {
        const matchedMenu = menuItems.find((menu) => menu.id === item.item_id);
        if (matchedMenu) {
          subtotal += Number(matchedMenu.price) * item.quantity;
        }
      }
    }

    if (subtotal <= 0) {
      return { success: false, error: 'Your items total must be greater than zero.' };
    }

    // Add split delivery fee (split equally by total guest count in session)
    const { count: guestCount } = await supabaseAdmin
      .from('guests')
      .select('id', { count: 'exact', head: true })
      .eq('session_id', session_id);

    const splitGuestCount = guestCount && guestCount > 0 ? guestCount : 1;
    const myDeliveryFeeShare = 100.00 / splitGuestCount;
    const finalAmountUSD = subtotal + myDeliveryFeeShare + tipAmount;

    // Check payment amount for PayHere limit check
    const finalAmountLKR = finalAmountUSD;

    if (finalAmountLKR < 30.00) {
      return { success: false, error: 'Payment amount is too small (minimum LKR 30.00).' };
    }

    // 4. Retrieve PayHere environment credentials
    const merchantId = process.env.NEXT_PUBLIC_PAYHERE_MERCHANT_ID || '1235647';
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET || '';
    const currency = 'LKR';

    // 5. Generate signature
    const order_id = `Order-Mine-${session_id.slice(0, 8)}-${Date.now()}-Tip-${tipAmount}`;
    const formattedAmount = parseFloat(finalAmountLKR.toString()).toFixed(2);

    const hashedSecret = crypto.createHash('md5').update(merchantSecret).digest('hex').toUpperCase();
    const hashString = merchantId + order_id + formattedAmount + currency + hashedSecret;
    const finalHash = crypto.createHash('md5').update(hashString).digest('hex').toUpperCase();

    const headersList = await headers();
    const host = headersList.get('x-forwarded-host') || headersList.get('host') || 'localhost:3000';
    const protocol = headersList.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
    const baseUrl = `${protocol}://${host}`;
    const notifyBase = process.env.NGROK_URL || baseUrl;

    const paymentData = {
      merchant_id: merchantId,
      return_url: `${baseUrl}/t/${table_number}/success`,
      cancel_url: `${baseUrl}/t/${table_number}/cart`,
      notify_url: `${notifyBase}/api/payhere/notify`,
      order_id,
      items: `DineAI Guest Items Payment (Rs. {guest.nickname})`,
      currency,
      amount: formattedAmount,
      first_name: guest.nickname,
      last_name: 'DineAI User',
      email: 'guest@dineai.com',
      phone: '0771234567',
      address: `Restaurant Dining Table ${table_number}`,
      city: 'Colombo',
      country: 'Sri Lanka',
      hash: finalHash,
      custom_1: session_id,
      custom_2: `MY_ITEMS_${guest.id}`,
    };

    return {
      success: true,
      amountUSD: finalAmountUSD,
      paymentData,
    };
  } catch (err) {
    console.error('Unhandled error in initiateMyItemsPayment:', err);
    return { success: false, error: 'An unexpected payment server error occurred.' };
  }
}

/**
 * Called from the success page when PayHere redirects back with an order_id.
 * This records the payment and marks the relevant cart items as paid.
 * The order_id format tells us the payment type:
 *   Order-Full-* | Order-Split-* | Order-Remaining-* | Order-Mine-*
 */
export async function recordPayHereReturn(
  order_id: string,
  session_id: string,
  guest_token: string
): Promise<{ success: boolean; error?: string; alreadyRecorded?: boolean }> {
  try {
    // 1. Check if this order_id was already recorded (idempotency)
    const { data: existing } = await supabaseAdmin
      .from('payments')
      .select('id')
      .eq('session_id', session_id)
      .like('payment_method', `payhere%`)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    // If a payment already exists from this session that was made very recently (within 5 mins), skip
    // We use order_id stored or just check for existing same amount payment
    // Better: check by checking a unique column. For now we use a 5-minute dedup window.
    // Actually: PayHere return_url is hit every time user visits /success?order_id=..
    // We store order_id in payment_method to make it unique
    const { data: exactExisting } = await supabaseAdmin
      .from('payments')
      .select('id')
      .eq('session_id', session_id)
      .eq('payment_method', `payhere:${order_id}`)
      .maybeSingle();

    if (exactExisting) {
      return { success: true, alreadyRecorded: true };
    }

    // 2. Verify guest token
    const { data: guest, error: guestError } = await supabaseAdmin
      .from('guests')
      .select('id')
      .eq('session_id', session_id)
      .eq('guest_token', guest_token)
      .maybeSingle();

    if (guestError || !guest) {
      return { success: false, error: 'Guest session not verified.' };
    }

    // 3. Determine payment type and amount from order_id
    const isMyItems = order_id.includes('Order-Mine-');
    const isSplit = order_id.includes('Order-Split-');
    const isRemaining = order_id.includes('Order-Remaining-') || order_id.includes('Order-Rem-');
    const isFull = order_id.includes('Order-Full-') || (!isMyItems && !isSplit && !isRemaining);

    // 4. Calculate the amount that was paid
    let amountPaid = 0;

    if (isMyItems) {
      // Fetch unpaid cart items for this guest
      const { data: cartItems } = await supabaseAdmin
        .from('cart_items')
        .select('item_id, quantity')
        .eq('session_id', session_id)
        .eq('guest_id', guest.id)
        .eq('is_paid', false)
        .in('status', ['added', 'ordered', 'served']);

      const { data: menuItems } = await supabaseAdmin
        .from('menu_items')
        .select('id, price');

      if (cartItems && menuItems) {
        for (const item of cartItems) {
          const menu = menuItems.find((m) => m.id === item.item_id);
          if (menu) amountPaid += Number(menu.price) * item.quantity;
        }
      }

      // Add proportional delivery fee
      const { count: guestCount } = await supabaseAdmin
        .from('guests')
        .select('id', { count: 'exact', head: true })
        .eq('session_id', session_id);
      const splitGuestCount = guestCount && guestCount > 0 ? guestCount : 1;
      amountPaid += 100.00 / splitGuestCount;
    } else {
      // Full / Split / Remaining - calculate total session bill
      const { data: cartItems } = await supabaseAdmin
        .from('cart_items')
        .select('item_id, quantity')
        .eq('session_id', session_id)
        .in('status', ['added', 'ordered', 'served']);

      const { data: menuItems } = await supabaseAdmin
        .from('menu_items')
        .select('id, price');

      let subtotal = 0;
      if (cartItems && menuItems) {
        for (const item of cartItems) {
          const menu = menuItems.find((m) => m.id === item.item_id);
          if (menu) subtotal += Number(menu.price) * item.quantity;
        }
      }
      subtotal += 100.00; // delivery fee

      if (isSplit) {
        // Parse split count from order_id if possible, default to 2
        const countMatch = order_id.match(/Order-Split-Count-(\d+)/);
        const parsedSplitCount = countMatch ? parseInt(countMatch[1], 10) : 2;
        amountPaid = subtotal / parsedSplitCount;
      } else {
        // Full or remaining - fetch existing payments to deduct
        const { data: existingPayments } = await supabaseAdmin
          .from('payments')
          .select('amount')
          .eq('session_id', session_id);
        const totalPaid = (existingPayments || []).reduce((s, p) => s + Number(p.amount), 0);
        amountPaid = Math.max(0, subtotal - totalPaid);
      }
    }

    if (amountPaid <= 0) amountPaid = 1; // Minimum safeguard

    // Fetch assigned_waiter_id and table_number for this session
    const { data: sessionInfo } = await supabaseAdmin
      .from('sessions')
      .select('table_id')
      .eq('id', session_id)
      .maybeSingle();

    let waiterId = null;
    let tableNumber = '';
    if (sessionInfo?.table_id) {
      const { data: tableInfo } = await supabaseAdmin
        .from('tables')
        .select('assigned_waiter_id, table_number')
        .eq('id', sessionInfo.table_id)
        .maybeSingle();
      if (tableInfo) {
        waiterId = tableInfo.assigned_waiter_id;
        tableNumber = tableInfo.table_number;
      }
    }

    const tipMatch = order_id.match(/-Tip-([\d.]+)/);
    const tipAmount = tipMatch ? parseFloat(tipMatch[1]) : 0;

    // 5. Insert payment record with order_id as unique key in payment_method
     const { error: insertError } = await supabaseAdmin
       .from('payments')
       .insert({
         session_id,
         amount: parseFloat(amountPaid.toFixed(2)),
         payment_method: `payhere:${order_id}`
       });

    if (insertError) {
      if (insertError.code === '23505') {
        return { success: true, alreadyRecorded: true };
      }
      console.error('Error inserting payment from return URL:', insertError);
      return { success: false, error: 'Failed to record payment.' };
    }

    // Insert into waiter_earnings if waiter assigned and tip > 0
    if (waiterId && tipAmount > 0) {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();
       const { data: existingEarning } = await supabaseAdmin
         .from('waiter_earnings')
         .select('id')
         .eq('waiter_id', waiterId)
         .eq('table_number', tableNumber)
         .eq('tipped_amount', tipAmount)
         .gte('created_at', fiveMinutesAgo)
         .limit(1);
 
       if (!existingEarning || existingEarning.length === 0) {
         await supabaseAdmin
           .from('waiter_earnings')
           .insert({
             waiter_id: waiterId,
             table_number: tableNumber || 'Unknown',
             bill_total: parseFloat(amountPaid.toFixed(2)),
             tipped_amount: tipAmount
           });
       }
    }

    // 6. Mark cart items as paid based on payment type
    if (isMyItems) {
      await supabaseAdmin
        .from('cart_items')
        .update({ is_paid: true })
        .eq('session_id', session_id)
        .eq('guest_id', guest.id)
        .eq('is_paid', false);
    } else if (isFull || isRemaining) {
      await supabaseAdmin
        .from('cart_items')
        .update({ is_paid: true })
        .eq('session_id', session_id)
        .eq('is_paid', false);
    }

    // 7. Check if the entire session is now fully paid
    const { data: finalCartItems } = await supabaseAdmin
      .from('cart_items')
      .select('item_id, quantity, status')
      .eq('session_id', session_id)
      .in('status', ['added', 'ordered', 'served']);

    const { data: finalMenuItems } = await supabaseAdmin
      .from('menu_items')
      .select('id, price');

    let totalBillAmount = 0;
    if (finalCartItems && finalMenuItems) {
      for (const item of finalCartItems) {
        const menu = finalMenuItems.find((m) => m.id === item.item_id);
        if (menu) totalBillAmount += Number(menu.price) * item.quantity;
      }
    }
    totalBillAmount += 100.00; // delivery/service fee

    const { data: totalPayments } = await supabaseAdmin
      .from('payments')
      .select('amount')
      .eq('session_id', session_id);

    const accumulatedPaid = (totalPayments || []).reduce((s, p) => s + Number(p.amount), 0);

    if (accumulatedPaid >= (totalBillAmount - 0.05)) {
      // Mark all cart items as paid
      await supabaseAdmin
        .from('cart_items')
        .update({ is_paid: true })
        .eq('session_id', session_id)
        .eq('is_paid', false);

      // Check if all items are served. If so, deactivate session.
      const allServed = finalCartItems && finalCartItems.length > 0 && finalCartItems.every(item => item.status === 'served');
      if (allServed) {
        await supabaseAdmin
          .from('sessions')
          .update({ is_active: false, status: 'completed' })
          .eq('id', session_id);
      }
    }

    return { success: true };
  } catch (err) {
    console.error('Unhandled error in recordPayHereReturn:', err);
    return { success: false, error: 'An unexpected error occurred.' };
  }
}
