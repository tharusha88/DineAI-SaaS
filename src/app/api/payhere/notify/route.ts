import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { supabaseAdmin } from '@/utils/supabase/admin';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    
    const merchant_id = formData.get('merchant_id') as string;
    const order_id = formData.get('order_id') as string;
    const payment_id = formData.get('payment_id') as string;
    const payhere_amount = formData.get('payhere_amount') as string;
    const payhere_currency = formData.get('payhere_currency') as string;
    const status_code = formData.get('status_code') as string;
    const md5sig = formData.get('md5sig') as string;
    const custom_1 = formData.get('custom_1') as string; // session_id
    const custom_2 = formData.get('custom_2') as string; // payment type / guest_id

    // Verify signature
    const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET || '';
    const hashedSecret = crypto.createHash('md5').update(merchantSecret).digest('hex').toUpperCase();
    
    // PayHere requires hashing the exact format: merchant_id + order_id + payhere_amount + payhere_currency + status_code + hashedSecret
    const hashString = merchant_id + order_id + payhere_amount + payhere_currency + status_code + hashedSecret;
    const expectedSig = crypto.createHash('md5').update(hashString).digest('hex').toUpperCase();

    // Check if the signature matches
    if (expectedSig !== md5sig) {
      console.error('PayHere Webhook Signature mismatch');
      return NextResponse.json({ error: 'Signature mismatch' }, { status: 400 });
    }

    // Process only successful payments (status_code == 2)
    if (status_code === '2') {
      const sessionId = custom_1;
      
      if (!sessionId) {
        console.error('Missing custom_1 (session_id) in PayHere webhook');
        return NextResponse.json({ error: 'Missing session_id' }, { status: 400 });
      }

      // Fetch assigned_waiter_id and table_number for this session
      const { data: sessionInfo } = await supabaseAdmin
        .from('sessions')
        .select('table_id')
        .eq('id', sessionId)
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

      // Check if payment already exists with this order_id
      const { data: existingByOrderId } = await supabaseAdmin
        .from('payments')
        .select('id, transaction_id')
        .eq('payment_method', `payhere:${order_id}`)
        .maybeSingle();

      let paymentError = null;

      if (existingByOrderId) {
        // Update transaction_id and status if not already set
        if (!existingByOrderId.transaction_id) {
          const { error: updateError } = await supabaseAdmin
            .from('payments')
            .update({
              transaction_id: payment_id,
              status: 'completed'
            })
            .eq('id', existingByOrderId.id);
          if (updateError) paymentError = updateError;
        }
      } else {
        // Check by transaction_id as well
        const { data: existingByTxId } = await supabaseAdmin
          .from('payments')
          .select('id')
          .eq('transaction_id', payment_id)
          .maybeSingle();

        if (existingByTxId) {
          return NextResponse.json({ success: true, message: 'Already processed' }, { status: 200 });
        }

        // Insert new payment record
        const { error: insertError } = await supabaseAdmin
          .from('payments')
          .insert({
            session_id: sessionId,
            amount: parseFloat(payhere_amount),
            payment_method: `payhere:${order_id}`,
            transaction_id: payment_id,
            status: 'completed'
          });
        if (insertError) paymentError = insertError;
      }

      if (paymentError) {
        if ((paymentError as any).code === '23505') {
          return NextResponse.json({ success: true, message: 'Already processed' }, { status: 200 });
        }
        console.error('Error inserting/updating payment:', paymentError);
        return NextResponse.json({ error: 'Failed to record payment' }, { status: 500 });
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
              bill_total: parseFloat(payhere_amount),
              tipped_amount: tipAmount
            });
        }
      }

      // Handle specific payment types based on custom_2
      if (custom_2?.startsWith('MY_ITEMS_')) {
        const guestId = custom_2.replace('MY_ITEMS_', '');
        // Update all unpaid cart items for this guest to paid
        await supabaseAdmin
          .from('cart_items')
          .update({ is_paid: true })
          .eq('session_id', sessionId)
          .eq('guest_id', guestId)
          .eq('is_paid', false);
      } else if (custom_2 === 'FULL' || custom_2 === 'REMAINING') {
        // Update all unpaid cart items for the session to paid
        await supabaseAdmin
          .from('cart_items')
          .update({ is_paid: true })
          .eq('session_id', sessionId)
          .eq('is_paid', false);
      } else if (custom_2 === 'SPLIT') {
        // Fetch cart items for this session
        const { data: cartItems } = await supabaseAdmin
          .from('cart_items')
          .select('item_id, quantity, status')
          .eq('session_id', sessionId)
          .in('status', ['added', 'ordered', 'served']);

        // Fetch menu items to calculate total bill
        const { data: menuItems } = await supabaseAdmin
          .from('menu_items')
          .select('id, price');

        let totalBillAmount = 0;
        if (cartItems && menuItems) {
          for (const item of cartItems) {
            const menu = menuItems.find((m) => m.id === item.item_id);
            if (menu) totalBillAmount += Number(menu.price) * item.quantity;
          }
        }
        totalBillAmount += 100.00; // delivery fee

        // Fetch all payments recorded for the session
        const { data: totalPayments } = await supabaseAdmin
          .from('payments')
          .select('amount')
          .eq('session_id', sessionId);

        const accumulatedPaid = (totalPayments || []).reduce((s, p) => s + Number(p.amount), 0);

        // If fully paid, mark all cart items as paid
        if (accumulatedPaid >= (totalBillAmount - 0.05)) {
          await supabaseAdmin
            .from('cart_items')
            .update({ is_paid: true })
            .eq('session_id', sessionId)
            .eq('is_paid', false);

          // Check if all items are served to close the session
          const allServed = cartItems && cartItems.length > 0 && cartItems.every(item => item.status === 'served');
          if (allServed) {
            await supabaseAdmin
              .from('sessions')
              .update({ is_active: false, status: 'completed' })
              .eq('id', sessionId);
          }
        }
      }
      
      // Update session total_paid_amount (trigger will handle this, or we can just let SuccessClient calculate it)
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Error processing PayHere webhook:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
