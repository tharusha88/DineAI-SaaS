'use server';

import { supabaseAdmin } from '@/utils/supabase/admin';

export async function clearTableSession(tableId: string, sessionId: string) {
  try {
    // 1. Deactivate the active session
    const { error: sessionError } = await supabaseAdmin
      .from('sessions')
      .update({ is_active: false, status: 'completed' })
      .eq('id', sessionId);

    if (sessionError) {
      console.error('Error closing session:', sessionError);
      return { success: false, error: 'Failed to close active session.' };
    }

    // 2. Set the table status back to available
    const { error: tableError } = await supabaseAdmin
      .from('tables')
      .update({ status: 'available' })
      .eq('id', tableId);

    if (tableError) {
      console.error('Error updating table status:', tableError);
      return { success: false, error: 'Failed to clear table status.' };
    }

    // 3. Mark any unresolved waiter calls for this session as resolved
    const { error: waiterError } = await supabaseAdmin
      .from('waiter_calls')
      .update({ status: 'resolved' })
      .eq('session_id', sessionId)
      .eq('status', 'pending');

    if (waiterError) {
      console.warn('Error closing waiter calls for session:', waiterError);
    }

    // 4. Clean up any active kitchen cooking batches associated with this session's cart items
    try {
      const { data: sessionCartItems } = await supabaseAdmin
        .from('cart_items')
        .select('id, quantity, batch_id')
        .eq('session_id', sessionId)
        .not('batch_id', 'is', null);

      if (sessionCartItems && sessionCartItems.length > 0) {
        const batchIds = sessionCartItems.map(item => item.batch_id).filter(Boolean) as string[];
        const uniqueBatchIds = Array.from(new Set(batchIds));

        for (const batchId of uniqueBatchIds) {
          const { data: linkedItems } = await supabaseAdmin
            .from('cart_items')
            .select('id, session_id, quantity')
            .eq('batch_id', batchId);

          if (linkedItems) {
            const allBelongToSession = linkedItems.every(item => item.session_id === sessionId);
            if (allBelongToSession) {
              await supabaseAdmin
                .from('cooking_batches')
                .delete()
                .eq('id', batchId);
            } else {
              const remainingQty = linkedItems
                .filter(item => item.session_id !== sessionId)
                .reduce((sum, item) => sum + item.quantity, 0);

              if (remainingQty > 0) {
                await supabaseAdmin
                  .from('cooking_batches')
                  .update({ total_quantity: remainingQty })
                  .eq('id', batchId);
              } else {
                await supabaseAdmin
                  .from('cooking_batches')
                  .delete()
                  .eq('id', batchId);
              }
            }
          }
        }
      }
    } catch (kdsCleanError) {
      console.error('Error cleaning up cooking batches for cleared session:', kdsCleanError);
    }

    return { success: true };
  } catch (err) {
    console.error('Unhandled error in clearTableSession action:', err);
    return { success: false, error: 'An unexpected server error occurred.' };
  }
}

export async function createNewTable(tableNumber: string) {
  try {
    const cleanNum = tableNumber.trim();
    if (!cleanNum) {
      return { success: false, error: 'Table number cannot be empty.' };
    }

    // Check if table number already exists
    const { data: existingTable } = await supabaseAdmin
      .from('tables')
      .select('id')
      .eq('table_number', cleanNum)
      .maybeSingle();

    if (existingTable) {
      return { success: false, error: `Table '${cleanNum}' already exists.` };
    }

    // Insert new table
    const { error } = await supabaseAdmin
      .from('tables')
      .insert({
        table_number: cleanNum,
        status: 'available',
      });

    if (error) {
      console.error('Error inserting table:', error);
      return { success: false, error: 'Failed to save the new table.' };
    }

    return { success: true };
  } catch (err) {
    console.error('Unhandled error in createNewTable action:', err);
    return { success: false, error: 'An unexpected server error occurred.' };
  }
}

export async function deleteTable(tableId: string) {
  try {
    const { error } = await supabaseAdmin
      .from('tables')
      .delete()
      .eq('id', tableId);

    if (error) {
      console.error('Error deleting table:', error);
      return { success: false, error: 'Failed to delete table. Check if active sessions exist.' };
    }

    return { success: true };
  } catch (err) {
    console.error('Unhandled error in deleteTable action:', err);
    return { success: false, error: 'An unexpected server error occurred.' };
  }
}
