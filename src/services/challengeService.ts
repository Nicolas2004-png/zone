// Retos de la Zona (migración 019). Todo se lee con funciones o consultas protegidas por el servidor.
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { tr } from '@/i18n';
import type { Challenge } from '@/types';
import type { BadgeStats } from '@/constants/badges';

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export type AdminChallenge = {
  id: string;
  title: string;
  category: string | null;
  starts_at: string;
  ends_at: string;
  entries: number;
};

type Row = Omit<Challenge, 'entries'> & { entries: number | string };
const norm = (r: Row): Challenge => ({ ...r, entries: Number(r.entries) });

const fail = (error: { message?: string } | null): { ok: false; error: string } => {
  const raw = error?.message ?? '';
  if (/zone_forbidden/.test(raw)) return { ok: false, error: tr('No tienes permiso para hacer esto.') };
  if (/zone_challenge_exists/.test(raw)) return { ok: false, error: tr('Ya hay un reto activo. Termínalo antes de crear otro.') };
  if (/zone_invalid_days/.test(raw)) return { ok: false, error: tr('La duración debe ser de 1 a 30 días.') };
  if (/check|violates/i.test(raw)) return { ok: false, error: tr('Revisa el título (3 a 60 caracteres) y la descripción (hasta 300).') };
  if (/fetch|network/i.test(raw)) return { ok: false, error: tr('Sin conexión. Revisa tu internet e inténtalo de nuevo.') };
  return { ok: false, error: tr('Ocurrió un error inesperado. Inténtalo de nuevo.') };
};

export const challengeService = {
  /** El reto activo ahora mismo (o null). */
  async active(): Promise<Challenge | null> {
    if (!isSupabaseConfigured) return null;
    const { data, error } = await supabase.rpc('active_challenge');
    if (error || !data || (data as Row[]).length === 0) return null;
    return norm((data as Row[])[0]);
  },

  /** Un reto por id (activo o ya terminado), con su conteo de obras. */
  async get(id: string): Promise<Challenge | null> {
    if (!isSupabaseConfigured) return null;
    const { data, error } = await supabase.from('challenges').select('*').eq('id', id).maybeSingle();
    if (error || !data) return null;
    const [{ count }, mine] = await Promise.all([
      supabase.from('posts').select('id', { count: 'exact', head: true }).eq('challenge_id', id),
      supabase.auth.getUser().then(async (u) =>
        u.data.user
          ? (await supabase.from('posts').select('id', { count: 'exact', head: true }).eq('challenge_id', id).eq('user_id', u.data.user.id)).count ?? 0
          : 0,
      ),
    ]);
    return { ...(data as Omit<Challenge, 'entries' | 'joined'>), entries: count ?? 0, joined: mine > 0 };
  },

  /** Cifras para las insignias de una persona (solo cuenta lo que tú puedes ver). */
  async stats(userId: string): Promise<BadgeStats> {
    if (!isSupabaseConfigured) return { joined: 0, bestLikes: 0 };
    const { data, error } = await supabase.rpc('challenge_stats', { p_user: userId });
    const row = (data as { joined: number | string; best_likes: number | string }[] | null)?.[0];
    return error || !row ? { joined: 0, bestLikes: 0 } : { joined: Number(row.joined), bestLikes: Number(row.best_likes) };
  },

  // ----- Administración -----
  async adminList(): Promise<Result<AdminChallenge[]>> {
    if (!isSupabaseConfigured) return fail(null);
    const { data, error } = await supabase.rpc('admin_challenges');
    if (error) return fail(error);
    return { ok: true, data: ((data ?? []) as (Omit<AdminChallenge, 'entries'> & { entries: number | string })[]).map((c) => ({ ...c, entries: Number(c.entries) })) };
  },

  async create(title: string, description: string, category: string | null, days: number, notify: boolean): Promise<Result<null>> {
    const { error } = await supabase.rpc('admin_create_challenge', {
      p_title: title, p_description: description, p_category: category, p_days: days, p_notify: notify,
    });
    return error ? fail(error) : { ok: true, data: null };
  },

  async end(id: string): Promise<Result<null>> {
    const { error } = await supabase.rpc('admin_end_challenge', { p_id: id });
    return error ? fail(error) : { ok: true, data: null };
  },
};
