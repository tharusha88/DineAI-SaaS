'use server';

import { supabaseAdmin } from '@/utils/supabase/admin';

interface JoinTableParams {
  tableId: string;
  nickname: string;
  guestToken: string;
}

export async function joinTable({
  tableId,
  nickname,
  guestToken,
}: JoinTableParams) {
  try {
    // 1. Check if there is an active session for this table_id
    const { data: initialSession, error: sessionError } = await supabaseAdmin
      .from('sessions')
      .select('*')
      .eq('table_id', tableId)
      .eq('is_active', true)
      .maybeSingle();

    if (sessionError) {
      console.error('Error fetching session:', sessionError);
      return { success: false, error: 'Failed to retrieve active session.' };
    }

    let session = initialSession;

    // 2. If no active session exists, insert a new active session
    if (!session) {
      const { data: newSession, error: createSessionError } = await supabaseAdmin
        .from('sessions')
        .insert({
          table_id: tableId,
          is_active: true,
          status: 'active',
        })
        .select()
        .single();

      if (createSessionError) {
        console.error('Error creating session:', createSessionError);
        return { success: false, error: 'Failed to start a new session.' };
      }
      session = newSession;
    }

    const sessionId = session.id;

    // 3. Check if guest already exists in this session with this token
    const { data: existingGuest, error: findGuestError } = await supabaseAdmin
      .from('guests')
      .select('*')
      .eq('session_id', sessionId)
      .eq('guest_token', guestToken)
      .maybeSingle();

    if (findGuestError) {
      console.error('Error checking existing guest:', findGuestError);
      return { success: false, error: 'Failed to verify session membership.' };
    }

    // 4. Insert or update the guest record
    if (!existingGuest) {
      const { error: insertGuestError } = await supabaseAdmin
        .from('guests')
        .insert({
          session_id: sessionId,
          guest_token: guestToken,
          nickname,
        });

      if (insertGuestError) {
        console.error('Error inserting guest:', insertGuestError);
        return { success: false, error: 'Failed to register guest in session.' };
      }
    } else if (existingGuest.nickname !== nickname) {
      // Update nickname if it has changed
      const { error: updateGuestError } = await supabaseAdmin
        .from('guests')
        .update({ nickname })
        .eq('id', existingGuest.id);

      if (updateGuestError) {
        console.error('Error updating guest nickname:', updateGuestError);
        return { success: false, error: 'Failed to update guest profile.' };
      }
    }

    return { success: true, sessionId };
  } catch (err) {
    console.error('Unhandled error in joinTable Server Action:', err);
    return { success: false, error: 'An unexpected server error occurred.' };
  }
}
