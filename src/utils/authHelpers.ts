import { supabase } from '@/utils/supabase/client';

export type StaffRole = 'admin' | 'waiter' | 'cashier' | 'kds';

/**
 * Returns the current Supabase Auth user, or null if not logged in.
 */
export async function getCurrentUser() {
  const { data: { session } } = await supabase.auth.getSession();
  if (session?.user) {
    return session.user;
  }
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

/**
 * Returns the role stored in user_metadata, or null.
 */
export function getUserRole(user: { user_metadata?: Record<string, unknown> } | null): StaffRole | null {
  if (!user) return null;
  return (user.user_metadata?.role as StaffRole) ?? null;
}

/**
 * Signs in with email/password, then validates the role matches expectedRole.
 * Returns { user } on success, or throws an Error with a readable message.
 */
export async function signInWithRole(
  email: string,
  password: string,
  expectedRole: StaffRole
) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);

  const role = getUserRole(data.user);
  if (role !== expectedRole) {
    // Sign out immediately — wrong portal
    await supabase.auth.signOut();
    throw new Error(`Access denied. This login is for ${expectedRole}s only.`);
  }

  return data.user;
}

/**
 * Signs out the current user.
 */
export async function signOut() {
  await supabase.auth.signOut();
}
