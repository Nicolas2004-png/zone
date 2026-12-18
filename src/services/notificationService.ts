// Servicio de notificaciones. Las crea el servidor con triggers (migración 005);
// la app solo puede leerlas, marcarlas como leídas y borrarlas.
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { AppNotification, Profile } from '@/types';
import { tr } from '@/i18n';

export type NotificationSender = Pick<Profile, 'id' | 'username' | 'display_name' | 'photo_url' | 'is_verified'>;
export type NotificationItem = AppNotification & { sender: NotificationSender | null };
export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const PAGE_SIZE = 30;
const FIELDS = 'id, recipient_id, sender_id, type, reference_id, is_read, created_at';
const notConfigured = () => ({ ok: false, error: tr('ZONE no está conectada a Supabase.') }) as const;
const GENERIC = 'No se pudieron cargar las notificaciones. Inténtalo de nuevo.';

export const notificationService = {
  /** Más recientes primero; pasa `before` (created_at de la última cargada) para paginar. */
  async list(before?: string): Promise<Result<NotificationItem[]>> {
    if (!isSupabaseConfigured) return notConfigured();
    let q = supabase.from('notifications').select(FIELDS).order('created_at', { ascending: false }).limit(PAGE_SIZE);
    if (before) q = q.lt('created_at', before);
    const { data, error } = await q;
    if (error) return { ok: false, error: tr(GENERIC) };
    const rows = (data ?? []) as AppNotification[];

    const ids = [...new Set(rows.flatMap((r) => (r.sender_id ? [r.sender_id] : [])))];
    const senders = new Map<string, NotificationSender>();
    if (ids.length) {
      const { data: people } = await supabase
        .from('profiles').select('id, username, display_name, photo_url, is_verified').in('id', ids);
      (people ?? []).forEach((p) => senders.set(p.id, p as NotificationSender));
    }
    return { ok: true, data: rows.map((r) => ({ ...r, sender: (r.sender_id && senders.get(r.sender_id)) || null })) };
  },

  async unreadCount(): Promise<number> {
    if (!isSupabaseConfigured) return 0;
    const { count } = await supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('is_read', false);
    return count ?? 0;
  },

  async markRead(id: string): Promise<void> {
    if (isSupabaseConfigured) await supabase.from('notifications').update({ is_read: true }).eq('id', id);
  },

  async markAllRead(): Promise<void> {
    if (isSupabaseConfigured) await supabase.from('notifications').update({ is_read: true }).eq('is_read', false);
  },

  async remove(id: string): Promise<void> {
    if (isSupabaseConfigured) await supabase.from('notifications').delete().eq('id', id);
  },

  /** Avisos nuevos en tiempo real (solo los del usuario, por RLS). Devuelve la función para cancelar. */
  subscribe(userId: string, onInsert: () => void): () => void {
    if (!isSupabaseConfigured) return () => {};
    const channel = supabase
      .channel(`notifications:${userId}:${Math.random().toString(36).slice(2, 8)}`) // nombre único: varias pantallas pueden escuchar a la vez
      .on('postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `recipient_id=eq.${userId}` },
        () => onInsert())
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  },
};
