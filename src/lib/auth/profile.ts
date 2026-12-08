import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { Profile } from '@/types';

/**
 * In-memory profile built from a *verified* auth user, used only when the
 * profiles row is not readable yet (it is created by the handle_new_user
 * trigger). It never decides whether someone is signed in.
 */
export function profileFromUser(user: User): Profile {
  const meta = (user.user_metadata || {}) as Record<string, any>;
  const phone = meta.phone_number || meta.phone || null;
  return {
    id: user.id,
    full_name: meta.full_name || user.email?.split('@')[0] || 'User',
    email: user.email || '',
    phone_number: phone,
    whatsapp_number: meta.whatsapp_number || phone,
    allow_whatsapp: true,
    allow_phone_calls: true,
    is_suspended: false,
    is_admin: false,
    created_at: user.created_at,
    updated_at: user.updated_at || user.created_at,
  };
}

export async function fetchProfile(supabase: SupabaseClient, user: User): Promise<Profile> {
  try {
    const { data } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
    if (data) return data as Profile;
  } catch (err) {
    console.error('Error loading profile:', err);
  }
  return profileFromUser(user);
}
