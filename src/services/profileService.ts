// Servicio de perfiles: único lugar que lee/escribe la tabla "profiles".
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Profile } from '@/types';

export const profileService = {
  /** Perfil del usuario con sesión. null si todavía no existe o hubo un error. */
  async getById(id: string): Promise<Profile | null> {
    if (!isSupabaseConfigured) return null;
    const { data, error } = await supabase.from('profiles').select('*').eq('id', id).maybeSingle();
    if (error) return null;
    return data as Profile | null;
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
