'use server';

import { supabaseAdmin } from '@/utils/supabase/admin';

export async function callWaiterAction(session_id: string, table_number: string) {
  try {
    // Check if there is already an active pending call for this table session
    const { data: existingCall } = await supabaseAdmin
      .from('waiter_calls')
      .select('id, created_at')
      .eq('session_id', session_id)
      .eq('status', 'pending')
      .maybeSingle();

    if (existingCall) {
      const createdAt = new Date(existingCall.created_at);
      const now = new Date();
      const diffMs = now.getTime() - createdAt.getTime();
      const diffMins = diffMs / (1000 * 60);

      if (diffMins < 5) {
        return { success: true, message: 'Waiter has already been called recently. Please wait.' };
      } else {
        // Nudge: Update the timestamp of the existing pending request to put it back at the top of the queue
        const { error: updateError } = await supabaseAdmin
          .from('waiter_calls')
          .update({ created_at: new Date().toISOString() })
          .eq('id', existingCall.id);

        if (updateError) {
          console.error('Error updating waiter call timestamp:', updateError);
          return { success: false, error: 'Failed to request assistance again.' };
        }

        return { success: true, message: 'Assistance requested again! Staff has been notified.' };
      }
    }

    // Insert new call
    const { error } = await supabaseAdmin
      .from('waiter_calls')
      .insert({
        session_id,
        table_number,
        status: 'pending'
      });

    if (error) {
      console.error('Error inserting waiter call:', error);
      return { success: false, error: 'Failed to request assistance.' };
    }

    return { success: true, message: 'Assistance requested. Staff will be there shortly!' };
  } catch (err) {
    console.error('Unhandled error in callWaiterAction:', err);
    return { success: false, error: 'An unexpected server error occurred.' };
  }
}

export async function resolveWaiterCallAction(callId: string) {
  try {
    const { error } = await supabaseAdmin
      .from('waiter_calls')
      .update({ status: 'resolved' })
      .eq('id', callId);

    if (error) {
      console.error('Error resolving waiter call:', error);
      return { success: false, error: 'Failed to resolve waiter call.' };
    }

    return { success: true };
  } catch (err) {
    console.error('Unhandled error in resolveWaiterCallAction:', err);
    return { success: false, error: 'An unexpected server error occurred.' };
  }
}
