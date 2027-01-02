// Servicio de seguidores, solicitudes y bloqueos.
// La app solo LEE las tablas; las acciones pasan por funciones del servidor (migración 002).
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { Profile } from '@/types';
import { tr } from '@/i18n';

export type FollowResult = { ok: true; state: 'following' | 'requested' } | { ok: false; error: string };
export type ActionResult = { ok: true } | { ok: false; error: string };
export type FollowStatus = 'none' | 'following' | 'requested';

export type PersonSummary = Pick<Profile, 'id' | 'username' | 'display_name' | 'photo_url' | 'is_verified'>;
export type PersonItem = PersonSummary & { followedAt: string };

const PERSON_FIELDS = 'id, username, display_name, photo_url, is_verified';
const PAGE_SIZE = 30;

const ERRORS: Record<string, string> = {
  zone_auth: 'Inicia sesión para continuar.',
  zone_self: 'No puedes hacer eso contigo mismo.',
  zone_not_found: 'Este usuario ya no está disponible.',
  zone_blocked: 'No puedes interactuar con este usuario.',
  zone_no_request: 'Esta solicitud ya no existe.',
  zone_rate_limit: 'Vas muy rápido. Espera un momento e inténtalo de nuevo.',
};

function message(error: { message?: string } | null): string {
  const raw = error?.message ?? '';
  if (ERRORS[raw]) return tr(ERRORS[raw]);
  if (/fetch|network/i.test(raw)) return tr('Sin conexión. Revisa tu internet e inténtalo de nuevo.');
  return tr('Ocurrió un error inesperado. Inténtalo de nuevo.');
}

async function rpc(name: string, args: Record<string, unknown>): Promise<ActionResult> {
  if (!isSupabaseConfigured) return { ok: false, error: tr('ZONE no está conectada a Supabase.') };
  try {
    const { error } = await supabase.rpc(name, args);
    return error ? { ok: false, error: message(error) } : { ok: true };
  } catch (e) {
    return { ok: false, error: message(e as Error) };
  }
}

export const followService = {
  /** Cuenta pública → 'following'. Cuenta privada → 'requested'. */
  async follow(targetId: string): Promise<FollowResult> {
    if (!isSupabaseConfigured) return { ok: false, error: tr('ZONE no está conectada a Supabase.') };
    try {
      const { data, error } = await supabase.rpc('follow_user', { p_target: targetId });
      if (error) return { ok: false, error: message(error) };
      return { ok: true, state: data === 'requested' ? 'requested' : 'following' };
    } catch (e) {
      return { ok: false, error: message(e as Error) };
    }
  },

  /** Dejar de seguir o cancelar una solicitud pendiente. */
  unfollow: (targetId: string) => rpc('unfollow_user', { p_target: targetId }),

  respondToRequest: (fromId: string, accept: boolean) =>
    rpc('respond_follow_request', { p_from: fromId, p_accept: accept }),

  removeFollower: (followerId: string) => rpc('remove_follower', { p_follower: followerId }),

  block: (targetId: string) => rpc('block_user', { p_target: targetId }),

  unblock: (targetId: string) => rpc('unblock_user', { p_target: targetId }),

  /** ¿Sigo a esta persona, le envié solicitud o nada? */
  async getStatus(myId: string, targetId: string): Promise<FollowStatus> {
    const [f, r] = await Promise.all([
      supabase.from('follows').select('follower_id').eq('follower_id', myId).eq('following_id', targetId).maybeSingle(),
      supabase.from('follow_requests').select('from_id').eq('from_id', myId).eq('to_id', targetId).maybeSingle(),
    ]);
    if (f.data) return 'following';
    if (r.data) return 'requested';
    return 'none';
  },

  /** De estas personas, ¿a cuáles sigo yo? (para pintar "Siguiendo" en las listas) */
  async getFollowingIds(myId: string, ids: string[]): Promise<Set<string>> {
    if (ids.length === 0) return new Set();
    const { data } = await supabase.from('follows').select('following_id').eq('follower_id', myId).in('following_id', ids);
    return new Set((data ?? []).map((r) => r.following_id as string));
  },

  /** Seguidores de un usuario, paginados (pasa `before` = followedAt del último para pedir más). */
  async listFollowers(userId: string, before?: string): Promise<PersonItem[]> {
    let q = supabase
      .from('follows')
      .select(`created_at, person:profiles!follows_follower_id_fkey(${PERSON_FIELDS})`)
      .eq('following_id', userId)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE);
    if (before) q = q.lt('created_at', before);
    const { data, error } = await q;
    if (error || !data) return [];
    return toPeople(data as unknown as RawRow[]);
  },

  /** Personas que sigue un usuario, paginadas. */
  async listFollowing(userId: string, before?: string): Promise<PersonItem[]> {
    let q = supabase
      .from('follows')
      .select(`created_at, person:profiles!follows_following_id_fkey(${PERSON_FIELDS})`)
      .eq('follower_id', userId)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE);
    if (before) q = q.lt('created_at', before);
    const { data, error } = await q;
    if (error || !data) return [];
    return toPeople(data as unknown as RawRow[]);
  },

  /** Solicitudes de seguimiento que he recibido. */
  async listIncomingRequests(): Promise<PersonItem[]> {
    const { data, error } = await supabase
      .from('follow_requests')
      .select(`created_at, person:profiles!follow_requests_from_id_fkey(${PERSON_FIELDS})`)
      .order('created_at', { ascending: false })
      .limit(PAGE_SIZE);
    if (error || !data) return [];
    return toPeople(data as unknown as RawRow[]);
  },

  /** Usuarios que he bloqueado. */
  async listBlocked(): Promise<PersonItem[]> {
    const { data, error } = await supabase
      .from('blocks')
      .select(`created_at, person:profiles!blocks_blocked_id_fkey(${PERSON_FIELDS})`)
      .order('created_at', { ascending: false });
    if (error || !data) return [];
    return toPeople(data as unknown as RawRow[]);
  },
};

type RawRow = { created_at: string; person: PersonSummary | null };

function toPeople(rows: RawRow[]): PersonItem[] {
  return rows.filter((r) => r.person).map((r) => ({ ...(r.person as PersonSummary), followedAt: r.created_at }));
}
