// Servicio de perfiles: único lugar que lee/escribe la tabla "profiles".
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Profile } from '@/types';

const PERSON_FIELDS = 'id, username, display_name, photo_url, is_verified, is_online';
export type PersonResult = Pick<Profile, 'id' | 'username' | 'display_name' | 'photo_url' | 'is_verified' | 'is_online'>;

export const profileService = {
  /** Perfil del usuario con sesión. null si todavía no existe o hubo un error. */
  async getById(id: string): Promise<Profile | null> {
    if (!isSupabaseConfigured) return null;
    const { data, error } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
    if (error) return null;
    return data as Profile | null;
  },

  /** Busca personas por @usuario o nombre. Las más seguidas primero. */
  async search(query: string, myId?: string, limit = 20): Promise<PersonResult[]> {
    if (!isSupabaseConfigured) return [];
    const term = query.trim().replace(/^@/, '').replace(/[%,()*\\:"]/g, ' ').trim();
    if (!term) return [];
    let q = supabase
      .from('profiles')
      .select(PERSON_FIELDS)
      .or(`username.ilike.%${term.replace(/\s+/g, '')}%,display_name.ilike.%${term}%`)
      .order('followers_count', { ascending: false })
      .limit(limit);
    if (myId) q = q.neq('id', myId);
    const { data, error } = await q;
    return error || !data ? [] : (data as PersonResult[]);
  },

  /** Personas sugeridas: las más seguidas, sin contarte a ti ni a quienes ya sigues. */
  async suggested(myId: string, limit = 10): Promise<PersonResult[]> {
    if (!isSupabaseConfigured) return [];
    const { data: following } = await supabase.from('follows').select('following_id').eq('follower_id', myId);
    const skip = [myId, ...(following ?? []).map((f) => f.following_id as string)];
    const { data, error } = await supabase
      .from('profiles')
      .select(PERSON_FIELDS)
      .not('id', 'in', `(${skip.join(',')})`)
      .order('followers_count', { ascending: false })
      .limit(limit);
    return error || !data ? [] : (data as PersonResult[]);
  },

  /** Perfil por nombre de usuario (sin @). null si no existe o no tienes permiso para verlo. */
  async getByUsername(username: string): Promise<Profile | null> {
    if (!isSupabaseConfigured) return null;
    const clean = username.trim().replace(/^@/, '').toLowerCase();
    const { data, error } = await supabase.from('profiles').select('*').eq('username', clean).maybeSingle();
    if (error) return null;
    return data as Profile | null;
  },

  /**
   * true = libre, false = ocupado, null = no se pudo comprobar
   * (por ejemplo, sin internet o sin haber ejecutado la migración 001).
   */
  async isUsernameAvailable(username: string): Promise<boolean | null> {
    if (!isSupabaseConfigured) return null;
    const { data, error } = await supabase.rpc('is_username_available', { p_username: username });
    if (error || typeof data !== 'boolean') return null;
    return data;
  },
};
