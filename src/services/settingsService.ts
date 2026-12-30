// Servicio de preferencias. Lee y guarda en Supabase:
//  - user_settings  → casi todos los ajustes
//  - profiles       → is_private (la privacidad de la cuenta vive en el perfil)
// La seguridad (RLS) garantiza que cada persona solo toca los suyos.
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { UserSettings } from '@/types';
import { tr } from '@/i18n';

export type SettingsResult = { ok: true } | { ok: false; error: string };

const SETTINGS_FIELDS =
  'show_online_status, read_receipts, allow_messages_from, allow_mentions_from, notify_paused, notify_likes, ' +
  'notify_comments, notify_follows, notify_follow_requests, notify_messages, notify_message_preview, notify_mentions, ' +
  'quiet_hours_enabled, quiet_start, quiet_end, quiet_utc_offset, ' +
  'sensitive_content_filter, autoplay_videos, interests, language, text_size, reduce_motion';

export const settingsService = {
  async load(userId: string): Promise<UserSettings | null> {
    if (!isSupabaseConfigured) return null;
    const [s, p] = await Promise.all([
      supabase.from('user_settings').select(SETTINGS_FIELDS).eq('user_id', userId).maybeSingle(),
      supabase.from('profiles').select('is_private').eq('id', userId).maybeSingle(),
    ]);
    if (s.error || !s.data) return null;
    return { ...(s.data as unknown as Omit<UserSettings, 'is_private'>), is_private: p.data?.is_private ?? false };
  },

  async save(userId: string, changes: Partial<UserSettings>): Promise<SettingsResult> {
    if (!isSupabaseConfigured) return { ok: false, error: tr('ZONE no está conectada a Supabase.') };
    const { is_private, ...rest } = changes;
    try {
      if (Object.keys(rest).length) {
        const { error } = await supabase.from('user_settings').update(rest).eq('user_id', userId);
        if (error) throw error;
      }
      if (is_private !== undefined) {
        const { error } = await supabase.from('profiles').update({ is_private }).eq('id', userId);
        if (error) throw error;
      }
      return { ok: true };
    } catch {
      return { ok: false, error: tr('No se pudo guardar el cambio. Revisa tu conexión.') };
    }
  },
};
