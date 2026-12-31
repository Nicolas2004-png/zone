// Asistente de ZONE. La app llama a una función del servidor (Edge Function); la clave de la IA nunca está en la app.
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { tr } from '@/i18n';

export type AiMessage = { role: 'user' | 'assistant'; content: string };
export type AiResult = { ok: true; text: string; remaining: number } | { ok: false; error: string };
export type AiMode = 'chat' | 'improve' | 'hashtags';

export const AI_DAILY_LIMIT = 15;

export const aiService = {
  async ask(mode: AiMode, messages: AiMessage[]): Promise<AiResult> {
    if (!isSupabaseConfigured) return { ok: false, error: tr('ZONE no está conectada a Supabase.') };
    const { data, error } = await supabase.functions.invoke('ask-zone', { body: { mode, messages } });
    if (!error && data?.text) return { ok: true, text: String(data.text), remaining: Number(data.remaining ?? 0) };

    // La respuesta de error del servidor trae un código en el cuerpo.
    let code = (data as { error?: string } | null)?.error;
    let status: number | undefined;
    try {
      const ctx = (error as { context?: Response } | null)?.context;
      if (ctx) {
        const body = (await ctx.json()) as { error?: string; status?: number };
        code = code ?? body.error;
        status = body.status;
      }
    } catch {
      // sin cuerpo legible
    }
    if (code === 'limit') return { ok: false, error: tr('Llegaste al límite de consultas de hoy. Vuelve mañana.') };
    if (code === 'not_configured') return { ok: false, error: tr('El asistente todavía no está activado.') };
    if (code === 'busy') return { ok: false, error: tr('El asistente está muy ocupado. Inténtalo en un momento.') };
    const hint = status !== undefined ? ` (${tr('código')} ${status})` : '';
    return { ok: false, error: tr('El asistente no pudo responder. Inténtalo de nuevo.') + hint };
  },

  /** Consultas que te quedan hoy. */
  async remaining(): Promise<number> {
    if (!isSupabaseConfigured) return 0;
    const { data } = await supabase.rpc('ai_remaining', { p_limit: AI_DAILY_LIMIT });
    return typeof data === 'number' ? data : AI_DAILY_LIMIT;
  },
};
