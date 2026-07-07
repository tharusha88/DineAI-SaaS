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

      // Check if payment already exists
      const { data: existingPayment } = await supabaseAdmin
        .from('payments')
        .select('id')
        .eq('transaction_id', payment_id)
        .maybeSingle();

      if (existingPayment) {
        return NextResponse.json({ success: true, message: 'Already processed' }, { status: 200 });
      }

      // Insert payment record
      const { error: insertError } = await supabaseAdmin
        .from('payments')
        .insert({
          session_id: sessionId,
          amount: parseFloat(payhere_amount),
          payment_method: 'payhere',
          transaction_id: payment_id,
          status: 'completed',
        });

      if (insertError) {
        console.error('Error inserting payment:', insertError);
        return NextResponse.json({ error: 'Failed to record payment' }, { status: 500 });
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
      }
      
      // Update session total_paid_amount (trigger will handle this, or we can just let SuccessClient calculate it)
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    console.error('Error processing PayHere webhook:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
