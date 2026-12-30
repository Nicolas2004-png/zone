// Servicio de perfiles: único lugar que lee/escribe la tabla "profiles".
import { liveOnline } from '@/utils/format';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import type { Profile } from '@/types';
import { base64ToBytes } from '@/utils/base64';
import { tr } from '@/i18n';

const PERSON_FIELDS = 'id, username, display_name, photo_url, is_verified, is_online, last_seen';
export type PersonResult = Pick<Profile, 'id' | 'username' | 'display_name' | 'photo_url' | 'is_verified' | 'is_online'>;

/** Quita last_seen y deja is_online solo si el aviso es reciente. */
function live(p: PersonResult & { last_seen?: string | null }): PersonResult {
  const { last_seen, ...rest } = p;
  return { ...rest, is_online: liveOnline(rest.is_online, last_seen) };
}

export type UpdateResult = { ok: true } | { ok: false; error: string };

export const profileService = {
  /** Guarda nombre, usuario y biografía. */
  async update(userId: string, patch: { display_name: string; username: string; biography: string }): Promise<UpdateResult> {
    if (!isSupabaseConfigured) return { ok: false, error: tr('ZONE no está conectada a Supabase.') };
    const { error } = await supabase
      .from('profiles')
      .update({
        display_name: patch.display_name.trim(),
        username: patch.username.trim(),
        biography: patch.biography.trim(),
      })
      .eq('id', userId);
    if (!error) return { ok: true };
    if (error.code === '23505') return { ok: false, error: tr('Ese nombre de usuario ya está en uso.') };
    if (/fetch|network/i.test(error.message)) return { ok: false, error: tr('Sin conexión. Revisa tu internet.') };
    return { ok: false, error: tr('No se pudo guardar el perfil. Inténtalo de nuevo.') };
  },

  /** Recorta a 512 px, sube la foto al bucket "avatars" (carpeta propia) y la pone como foto de perfil. */
  async changePhoto(userId: string, imageUri: string, previousUrl?: string | null): Promise<UpdateResult> {
    if (!isSupabaseConfigured) return { ok: false, error: tr('ZONE no está conectada a Supabase.') };
    try {
      const small = await manipulateAsync(imageUri, [{ resize: { width: 512 } }], {
        compress: 0.8,
        format: SaveFormat.JPEG,
        base64: true,
      });
      const body = small.base64 ? base64ToBytes(small.base64) : new Uint8Array(0);
      if (body.length === 0) return { ok: false, error: tr('No se pudo leer la foto. Elige otra imagen.') };

      const path = `${userId}/${Date.now()}.jpg`;
      const up = await supabase.storage.from('avatars').upload(path, body, { contentType: 'image/jpeg', upsert: false });
      if (up.error) return { ok: false, error: tr('No se pudo subir la foto. Inténtalo de nuevo.') };

      const url = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
      const { error } = await supabase.from('profiles').update({ photo_url: url }).eq('id', userId);
      if (error) {
        await supabase.storage.from('avatars').remove([path]);
        return { ok: false, error: tr('No se pudo guardar la foto. Inténtalo de nuevo.') };
      }
      // Borra la foto anterior para no gastar espacio (si falla, no importa)
      const old = previousUrl?.split('/avatars/')[1];
      if (old) void supabase.storage.from('avatars').remove([decodeURIComponent(old)]);
      return { ok: true };
    } catch {
      return { ok: false, error: tr('No se pudo cambiar la foto. Revisa tu conexión.') };
    }
  },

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
    return error || !data ? [] : (data as PersonResult[]).map(live);
  },

  /** A quién escribirle sin buscar: primero las personas que sigues y luego sugeridas. */
  async contacts(myId: string, limit = 30): Promise<PersonResult[]> {
    if (!isSupabaseConfigured) return [];
    const { data } = await supabase
      .from('follows')
      .select(`person:profiles!follows_following_id_fkey(${PERSON_FIELDS})`)
      .eq('follower_id', myId)
      .order('created_at', { ascending: false })
      .limit(limit);
    const followed = ((data ?? []) as unknown as { person: PersonResult | null }[]).flatMap((r) => (r.person ? [live(r.person)] : []));
    const rest = await profileService.suggested(myId, 10);
    const seen = new Set(followed.map((p) => p.id));
    return [...followed, ...rest.filter((p) => !seen.has(p.id))];
  },

  /**
   * Personas sugeridas: sin contarte a ti, a quienes ya sigues ni a quienes bloqueaste.
   * Se toma un grupo grande (más seguidas y más nuevas) y se mezcla, para que todas las cuentas tengan oportunidad de aparecer.
   */
  async suggested(myId: string, limit = 10): Promise<PersonResult[]> {
    if (!isSupabaseConfigured) return [];
    const [{ data: following }, { data: blocked }] = await Promise.all([
      supabase.from('follows').select('following_id').eq('follower_id', myId),
      supabase.from('blocks').select('blocked_id').eq('blocker_id', myId),
    ]);
    const skip = [myId, ...(following ?? []).map((f) => f.following_id as string), ...(blocked ?? []).map((b) => b.blocked_id as string)];
    const { data, error } = await supabase
      .from('profiles')
      .select(PERSON_FIELDS)
      .not('id', 'in', `(${skip.join(',')})`)
      .order('followers_count', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(Math.max(limit * 4, 40));
    if (error || !data) return [];
    const pool = (data as PersonResult[]).map(live);
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    return pool.slice(0, limit);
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
