// Servicio de Momentos Únicos (historias de 24 horas). Todo pasa por funciones del servidor (migración 015).
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { uploadFile } from '@/lib/uploadFile';
import { base64ToBytes } from '@/utils/base64';
import { tr } from '@/i18n';
import type { MomentBg, MomentReaction } from '@/constants/moments';

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export type MomentAuthor = {
  author_id: string;
  username: string;
  display_name: string;
  photo_url: string | null;
  is_verified: boolean;
  moment_count: number;
  unseen_count: number;
  latest_at: string;
  discover: boolean; // viene de "Descubrir" (no lo sigues)
};

export type Moment = {
  id: string;
  author_id: string;
  kind: 'image' | 'video' | 'text';
  media_url: string | null;
  media_path: string | null;
  content: string | null;
  bg: MomentBg | null;
  created_at: string;
  expires_at: string;
  viewed: boolean;
  my_reaction: MomentReaction | null;
  view_count: number;
};

export type MomentViewer = {
  user_id: string;
  username: string;
  display_name: string;
  photo_url: string | null;
  is_verified: boolean;
  viewed_at: string;
  emoji: MomentReaction | null;
};

const BUCKET = 'moments';
const NOT_CONFIGURED = { ok: false, error: tr('ZONE no está conectada a Supabase.') } as const;

function message(error: { message?: string } | null): string {
  const raw = error?.message ?? '';
  if (/zone_moment_limit/.test(raw)) return tr('Ya tienes 20 Momentos activos. Espera a que venza alguno o elimina uno.');
  if (/zone_invalid_media|zone_invalid_moment/.test(raw)) return tr('No se pudo publicar este Momento. Inténtalo con otro.');
  if (/fetch|network/i.test(raw)) return tr('Sin conexión. Revisa tu internet e inténtalo de nuevo.');
  return tr('Ocurrió un error inesperado. Inténtalo de nuevo.');
}

const publicUrl = (path: string | null) => (path ? supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl : null);
const newPath = (uid: string, ext: string) => `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`;

export const momentService = {
  /** Fila de Inicio: tú, las personas que sigues y, al final, cuentas públicas para descubrir. */
  async row(): Promise<Result<MomentAuthor[]>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const [feed, disc] = await Promise.all([supabase.rpc('moments_feed'), supabase.rpc('moments_discover')]);
    if (feed.error) return { ok: false, error: message(feed.error) };
    const mine = ((feed.data ?? []) as Omit<MomentAuthor, 'discover'>[]).map((a) => ({
      ...a,
      moment_count: Number(a.moment_count),
      unseen_count: Number(a.unseen_count),
      discover: false,
    }));
    const found = disc.error
      ? []
      : ((disc.data ?? []) as Omit<MomentAuthor, 'discover' | 'unseen_count'>[]).map((a) => ({
          ...a,
          moment_count: Number(a.moment_count),
          unseen_count: Number(a.moment_count),
          discover: true,
        }));
    return { ok: true, data: [...mine, ...found] };
  },

  async ofAuthor(authorId: string): Promise<Result<Moment[]>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const { data, error } = await supabase.rpc('author_moments', { p_author: authorId });
    if (error) return { ok: false, error: message(error) };
    type Row = Omit<Moment, 'media_url' | 'view_count'> & { view_count: number | string };
    return {
      ok: true,
      data: ((data ?? []) as Row[]).map((m) => ({ ...m, view_count: Number(m.view_count), media_url: publicUrl(m.media_path) })),
    };
  },

  async markViewed(id: string): Promise<void> {
    if (isSupabaseConfigured) await supabase.rpc('view_moment', { p_id: id });
  },

  async react(id: string, emoji: MomentReaction | null): Promise<Result<null>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const { error } = await supabase.rpc('react_moment', { p_id: id, p_emoji: emoji });
    return error ? { ok: false, error: message(error) } : { ok: true, data: null };
  },

  async viewers(id: string): Promise<Result<MomentViewer[]>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const { data, error } = await supabase.rpc('moment_viewers', { p_id: id });
    return error ? { ok: false, error: message(error) } : { ok: true, data: (data ?? []) as MomentViewer[] };
  },

  /** Borra un Momento propio y su archivo. */
  async remove(id: string): Promise<Result<null>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const { data, error } = await supabase.rpc('delete_moment', { p_id: id });
    if (error) return { ok: false, error: message(error) };
    if (typeof data === 'string' && data) await supabase.storage.from(BUCKET).remove([data]);
    return { ok: true, data: null };
  },

  async createText(text: string, bg: MomentBg): Promise<Result<null>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const { error } = await supabase.rpc('create_moment', { p_kind: 'text', p_media_path: null, p_content: text, p_bg: bg });
    return error ? { ok: false, error: message(error) } : { ok: true, data: null };
  },

  async createImage(userId: string, imageUri: string, caption: string): Promise<Result<null>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const path = newPath(userId, 'jpg');
    try {
      const small = await manipulateAsync(imageUri, [{ resize: { width: 1080 } }], {
        compress: 0.8,
        format: SaveFormat.JPEG,
        base64: true,
      });
      const body = small.base64 ? base64ToBytes(small.base64) : new Uint8Array(0);
      if (body.length === 0) return { ok: false, error: tr('No se pudo leer la foto. Elige otra imagen.') };
      const up = await supabase.storage.from(BUCKET).upload(path, body, { contentType: 'image/jpeg', upsert: false });
      if (up.error) return { ok: false, error: message(up.error) };
      const { error } = await supabase.rpc('create_moment', { p_kind: 'image', p_media_path: path, p_content: caption, p_bg: null });
      if (error) {
        await supabase.storage.from(BUCKET).remove([path]);
        return { ok: false, error: message(error) };
      }
      return { ok: true, data: null };
    } catch (e) {
      return { ok: false, error: message(e as Error) };
    }
  },

  async createVideo(userId: string, video: { uri: string; mimeType?: string }, caption: string): Promise<Result<null>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const type = video.mimeType === 'video/quicktime' ? 'video/quicktime' : 'video/mp4';
    const path = newPath(userId, type === 'video/quicktime' ? 'mov' : 'mp4');
    try {
      const problem = await uploadFile(BUCKET, path, video.uri, type);
      if (problem) return { ok: false, error: tr('No se pudo subir el video ({problem}).', { problem }) };
      const { error } = await supabase.rpc('create_moment', { p_kind: 'video', p_media_path: path, p_content: caption, p_bg: null });
      if (error) {
        await supabase.storage.from(BUCKET).remove([path]);
        return { ok: false, error: message(error) };
      }
      return { ok: true, data: null };
    } catch (e) {
      return { ok: false, error: message(e as Error) };
    }
  },

  /** Responder a un Momento: llega como mensaje al chat con su autor. */
  async reply(authorId: string, text: string, send: (conversationId: string, content: string) => Promise<Result<unknown>>): Promise<Result<null>> {
    if (!isSupabaseConfigured) return NOT_CONFIGURED;
    const conv = await supabase.rpc('start_direct_conversation', { p_other: authorId });
    if (conv.error || !conv.data) return { ok: false, error: message(conv.error) };
    const sent = await send(conv.data as string, `↩️ Respondió a tu Momento: ${text.trim()}`);
    return sent.ok ? { ok: true, data: null } : { ok: false, error: sent.error };
  },

  /**
   * Borra los archivos propios que ya no sirven (Momentos vencidos o subidas que no llegaron a publicarse).
   * Supabase no deja borrar archivos desde SQL, así que cada persona limpia su carpeta al abrir ZONE.
   */
  async cleanupOwnFiles(userId: string): Promise<void> {
    if (!isSupabaseConfigured) return;
    try {
      const active = await this.ofAuthor(userId);
      if (!active.ok) return; // sin saber qué está activo no se borra nada
      const keep = new Set(active.data.map((m) => m.media_path).filter(Boolean) as string[]);
      const { data } = await supabase.storage.from(BUCKET).list(userId, { limit: 100 });
      const cutoff = Date.now() - 60 * 60 * 1000; // no tocar lo subido hace menos de 1 hora
      const old = (data ?? [])
        .filter((f) => f.name && !keep.has(`${userId}/${f.name}`) && f.created_at && new Date(f.created_at).getTime() < cutoff)
        .map((f) => `${userId}/${f.name}`);
      if (old.length) await supabase.storage.from(BUCKET).remove(old);
    } catch {
      // la limpieza es opcional: si falla, se intenta la próxima vez
    }
  },
};
