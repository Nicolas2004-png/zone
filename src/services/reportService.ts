// Servicio de reportes. Se crean solo con la función del servidor create_report (migración 006).
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { ReportTarget } from '@/types';
import { tr } from '@/i18n';

export type ReportReason =
  | 'spam' | 'harassment' | 'hate' | 'violence' | 'nudity' | 'self_harm' | 'scam' | 'impersonation' | 'copyright' | 'other';
export type ReportResult = { ok: true } | { ok: false; error: string };

export const REPORT_REASONS: { value: ReportReason; label: string }[] = [
  { value: 'spam', label: 'Spam' },
  { value: 'harassment', label: 'Acoso o bullying' },
  { value: 'hate', label: 'Discurso de odio' },
  { value: 'violence', label: 'Violencia' },
  { value: 'nudity', label: 'Desnudos o contenido sexual' },
  { value: 'self_harm', label: 'Autolesiones' },
  { value: 'scam', label: 'Estafa o fraude' },
  { value: 'impersonation', label: 'Suplantación de identidad' },
  { value: 'copyright', label: 'Contenido robado o sin permiso' },
  { value: 'other', label: 'Otro motivo' },
];

const ERRORS: Record<string, string> = {
  zone_not_authenticated: 'Inicia sesión para continuar.',
  zone_self: 'No puedes reportarte a ti mismo.',
  zone_not_found: 'Este contenido ya no está disponible.',
  zone_rate_limited: 'Has enviado muchos reportes hoy. Inténtalo mañana.',
  zone_invalid_reason: 'Elige un motivo válido.',
};

export const reportService = {
  async report(type: ReportTarget, targetId: string, reason: ReportReason, details?: string): Promise<ReportResult> {
    if (!isSupabaseConfigured) return { ok: false, error: tr('ZONE no está conectada a Supabase.') };
    const { error } = await supabase.rpc('create_report', {
      p_type: type, p_target: targetId, p_reason: reason, p_details: details?.trim() || null,
    });
    if (!error) return { ok: true };
    if (ERRORS[error.message]) return { ok: false, error: tr(ERRORS[error.message]) };
    if (/fetch|network/i.test(error.message)) return { ok: false, error: tr('Sin conexión. Revisa tu internet.') };
    return { ok: false, error: tr('No se pudo enviar el reporte. Inténtalo de nuevo.') };
  },
};

/** Envía un comentario o problema de la app al equipo de ZONE (máximo 5 al día). */
export async function sendFeedback(category: string, message: string, version: string): Promise<ReportResult> {
  if (!isSupabaseConfigured) return { ok: false, error: tr('ZONE no está conectada a Supabase.') };
  const { error } = await supabase.rpc('send_feedback', { p_category: category, p_message: message, p_version: version });
  if (!error) return { ok: true };
  if (/zone_feedback_limit/.test(error.message)) return { ok: false, error: tr('Ya enviaste 5 mensajes hoy. Inténtalo mañana.') };
  if (/zone_feedback_short/.test(error.message)) return { ok: false, error: tr('Describe el problema (mínimo 10 caracteres)') };
  return { ok: false, error: tr('No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.') };
}

