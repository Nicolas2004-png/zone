// Función del servidor del asistente de ZONE (Supabase Edge Function).
// La app NUNCA habla con la IA directamente: llama aquí, y aquí se usa la clave secreta AI_API_KEY.
// Pasos: 1) comprueba quién es la persona, 2) descuenta su cupo diario, 3) consulta a la IA, 4) devuelve el texto.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const DAILY_LIMIT = 15;
// Funciona con cualquier proveedor "compatible con OpenAI" (Cerebras, Groq, OpenRouter...). Se elige con secretos:
//   AI_API_KEY  (obligatorio; también vale el antiguo GROQ_API_KEY)
//   AI_BASE_URL (por ejemplo https://api.cerebras.ai/v1)
//   AI_MODEL    (por ejemplo gpt-oss-120b)
const BASE_URL = (Deno.env.get('AI_BASE_URL') ?? 'https://api.groq.com/openai/v1').replace(/\/+$/, '');
const MODEL = Deno.env.get('AI_MODEL') ?? Deno.env.get('GROQ_MODEL') ?? 'llama-3.3-70b-versatile';
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const BASE =
  'Eres el asistente de ZONE, una red social minimalista. Responde en el idioma de la persona (por defecto español), ' +
  'con respuestas cortas, claras y amables. Eres una inteligencia artificial y puedes equivocarte: no inventes datos ni enlaces. ' +
  'No des diagnósticos médicos ni asesoría legal o financiera definitiva. Si piden algo dañino, peligroso, sexual con menores, ' +
  'acoso o violencia, rechaza con amabilidad. Si alguien parece estar en crisis o en riesgo, responde con calidez y sugiere buscar ayuda de una persona de confianza o de un servicio de emergencia.';

const SYSTEMS: Record<string, string> = {
  chat: BASE + ' Puedes ayudar con ideas para publicar, escribir textos, dudas generales y cómo usar redes sociales de forma sana.',
  improve:
    BASE +
    ' Tarea: mejora la redacción del texto que te dé la persona para una publicación de red social. Conserva su idea, su idioma y su tono; ' +
    'corrige ortografía y hazlo más claro. Máximo 2000 caracteres. Responde SOLO con el texto mejorado, sin comillas ni explicaciones.',
  hashtags:
    BASE +
    ' Tarea: sugiere de 3 a 5 hashtags relevantes para el texto de la publicación, en minúsculas, sin tildes ni espacios, cada uno con #. ' +
    'Responde SOLO con los hashtags separados por espacios.',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);

  const key = Deno.env.get('AI_API_KEY') ?? Deno.env.get('GROQ_API_KEY');
  if (!key) return json({ error: 'not_configured' }, 503);

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: who } = await supabase.auth.getUser();
  if (!who.user) return json({ error: 'auth' }, 401);

  let body: { mode?: string; messages?: { role?: string; content?: string }[] };
  try {
    body = await req.json();
  } catch {
    return json({ error: 'bad_request' }, 400);
  }
  const mode = body.mode && body.mode in SYSTEMS ? body.mode : 'chat';
  const history = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
    .slice(-10)
    .map((m) => ({ role: m.role as string, content: (m.content as string).slice(0, 2000) }));
  if (history.length === 0 || history[history.length - 1].role !== 'user') return json({ error: 'bad_request' }, 400);

  const { data: left, error: qErr } = await supabase.rpc('ai_take_quota', { p_limit: DAILY_LIMIT });
  if (qErr) return json({ error: /zone_ai_limit/.test(qErr.message) ? 'limit' : 'quota' }, /zone_ai_limit/.test(qErr.message) ? 429 : 500);

  const refund = () => supabase.rpc('ai_refund_quota');
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 25000);
    const res = await fetch(`${BASE_URL}/chat/completions`, {
      method: 'POST',
      signal: ctl.signal,
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.6,
        max_tokens: 1500, // margen para modelos que "piensan" antes de responder
        messages: [{ role: 'system', content: SYSTEMS[mode] }, ...history],
      }),
    });
    clearTimeout(timer);
    if (!res.ok) {
      await refund();
      const detail = (await res.text().catch(() => '')).slice(0, 300);
      console.error('proveedor de IA respondió', res.status, detail);
      return json({ error: res.status === 429 ? 'busy' : 'provider', status: res.status, detail }, 502);
    }
    const data = await res.json();
    const text = String(data?.choices?.[0]?.message?.content ?? '').trim();
    if (!text) {
      await refund();
      return json({ error: 'empty' }, 502);
    }
    return json({ text, remaining: left });
  } catch (e) {
    await refund();
    console.error('fallo al llamar al proveedor de IA', e);
    return json({ error: 'provider', status: 0, detail: String(e).slice(0, 200) }, 502);
  }
});
