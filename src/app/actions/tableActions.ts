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
