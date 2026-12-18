// Verificación de cuentas. Las solicitudes se crean solo con la función del servidor request_verification (migración 013);
// aprobar o rechazar lo hace únicamente la persona administradora desde Supabase.
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type { VerificationCategory, VerificationRequest } from '@/types';
import { tr } from '@/i18n';

export type VerificationResult = { ok: true } | { ok: false; error: string };

const ERRORS: Record<string, string> = {
  zone_not_authenticated: 'Inicia sesión para continuar.',
  zone_invalid_category: 'Elige una categoría.',
  zone_already_verified: 'Tu cuenta ya está verificada.',
  zone_verification_pending: 'Ya tienes una solicitud en revisión.',
  zone_verification_cooldown: 'Tu última solicitud fue rechazada. Podrás volver a pedirla pasados 30 días.',
  zone_invalid_link: 'Revisa los enlaces: deben empezar con https:// y ser válidos.',
  zone_invalid_reason_text: 'Cuéntanos tu motivo con al menos 10 caracteres.',
};

export const verificationService = {
  /** Mi solicitud más reciente (o null si nunca pedí la verificación). */
  async getMine(): Promise<VerificationRequest | null> {
    if (!isSupabaseConfigured) return null;
    const { data } = await supabase
      .from('verification_requests')
      .select('id, category, links, reason, status, review_note, created_at, reviewed_at')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    return (data as VerificationRequest | null) ?? null;
  },

  async request(category: VerificationCategory, links: string[], reason: string): Promise<VerificationResult> {
    if (!isSupabaseConfigured) return { ok: false, error: tr('ZONE no está conectada a Supabase.') };
    const { error } = await supabase.rpc('request_verification', { p_category: category, p_links: links, p_reason: reason.trim() });
    if (!error) return { ok: true };
    const code = Object.keys(ERRORS).find((k) => error.message?.includes(k));
    if (code) return { ok: false, error: tr(ERRORS[code]) };
    if (/fetch|network/i.test(error.message ?? '')) return { ok: false, error: tr('Sin conexión. Revisa tu internet e inténtalo de nuevo.') };
    return { ok: false, error: tr('Ocurrió un error inesperado. Inténtalo de nuevo.') };
  },
};
