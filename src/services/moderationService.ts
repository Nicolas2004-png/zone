// Panel de moderación (solo administradores). El servidor comprueba el permiso en cada función (migración 017).
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { tr } from '@/i18n';

export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

export type AdminReport = {
  id: string;
  target_type: 'user' | 'post' | 'comment' | 'message' | 'conversation';
  target_id: string;
  reason: string;
  details: string | null;
  snapshot: string | null;
  created_at: string;
  report_count: number;
  reported_user_id: string | null;
  reported_username: string | null;
  reported_name: string | null;
  media_type: 'text' | 'image' | 'video' | null;
  media_url: string | null;
  still_exists: boolean;
};

export type AdminUsage = {
  db_bytes: number;
  storage_bytes: number;
  storage_files: number;
  users_count: number;
  posts_count: number;
  messages_count: number;
};

export type AdminFeedback = {
  id: string;
  user_id: string;
  username: string;
  display_name: string;
  category: string;
  message: string;
  app_version: string | null;
  created_at: string;
};

export type AdminVerification = {
  id: string;
  user_id: string;
  username: string;
  display_name: string;
  photo_url: string | null;
  category: string;
  links: string[];
  reason: string;
  created_at: string;
};

const fail = (error: { message?: string } | null): { ok: false; error: string } => {
  const raw = error?.message ?? '';
  if (/zone_forbidden/.test(raw)) return { ok: false, error: tr('No tienes permiso para hacer esto.') };
  if (/zone_cannot_remove/.test(raw)) return { ok: false, error: tr('Este tipo de reporte no se puede eliminar desde aquí.') };
  if (/zone_request_not_found_or_resolved/.test(raw)) return { ok: false, error: tr('Esta solicitud ya fue resuelta.') };
  if (/fetch|network/i.test(raw)) return { ok: false, error: tr('Sin conexión. Revisa tu internet e inténtalo de nuevo.') };
  return { ok: false, error: tr('Ocurrió un error inesperado. Inténtalo de nuevo.') };
};

export const moderationService = {
  async amIAdmin(): Promise<boolean> {
    if (!isSupabaseConfigured) return false;
    const { data, error } = await supabase.rpc('am_i_admin');
    return !error && data === true;
  },

  async reports(): Promise<Result<AdminReport[]>> {
    if (!isSupabaseConfigured) return fail(null);
    const { data, error } = await supabase.rpc('admin_reports', { p_status: 'pending', p_limit: 50 });
    if (error) return fail(error);
    type Row = Omit<AdminReport, 'media_url' | 'report_count'> & { media_path: string | null; report_count: number | string };
    return {
      ok: true,
      data: ((data ?? []) as Row[]).map(({ media_path, ...r }) => ({
        ...r,
        report_count: Number(r.report_count),
        media_url: media_path ? supabase.storage.from('posts').getPublicUrl(media_path).data.publicUrl : null,
      })),
    };
  },

  async resolve(id: string, action: 'dismiss' | 'remove', note?: string): Promise<Result<null>> {
    const { error } = await supabase.rpc('admin_resolve_report', { p_id: id, p_action: action, p_note: note ?? null });
    return error ? fail(error) : { ok: true, data: null };
  },

  async usage(): Promise<Result<AdminUsage>> {
    if (!isSupabaseConfigured) return fail(null);
    const { data, error } = await supabase.rpc('admin_usage');
    const r = (data as Record<keyof AdminUsage, number | string>[] | null)?.[0];
    if (error || !r) return fail(error);
    return {
      ok: true,
      data: {
        db_bytes: Number(r.db_bytes),
        storage_bytes: Number(r.storage_bytes),
        storage_files: Number(r.storage_files),
        users_count: Number(r.users_count),
        posts_count: Number(r.posts_count),
        messages_count: Number(r.messages_count),
      },
    };
  },

  async feedback(): Promise<Result<AdminFeedback[]>> {
    if (!isSupabaseConfigured) return fail(null);
    const { data, error } = await supabase.rpc('admin_feedback');
    return error ? fail(error) : { ok: true, data: (data ?? []) as AdminFeedback[] };
  },

  async resolveFeedback(id: string): Promise<Result<null>> {
    const { error } = await supabase.rpc('admin_resolve_feedback', { p_id: id });
    return error ? fail(error) : { ok: true, data: null };
  },

  async verifications(): Promise<Result<AdminVerification[]>> {
    if (!isSupabaseConfigured) return fail(null);
    const { data, error } = await supabase.rpc('admin_verifications');
    return error ? fail(error) : { ok: true, data: (data ?? []) as AdminVerification[] };
  },

  async reviewVerification(id: string, approve: boolean, note?: string): Promise<Result<null>> {
    const { error } = await supabase.rpc('admin_review_verification', { p_request: id, p_approve: approve, p_note: note ?? null });
    return error ? fail(error) : { ok: true, data: null };
  },
};
