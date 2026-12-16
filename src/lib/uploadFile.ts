// Sube un archivo del teléfono a Supabase Storage leyéndolo directamente desde su ruta (sin cargarlo en memoria).
// Se usa para videos, que pueden pesar decenas de MB. Devuelve null si salió bien o un texto con el motivo del fallo.
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from '@/config/supabase';
import { supabase } from '@/lib/supabase';
import { tr } from '@/i18n';

export async function uploadFile(bucket: string, path: string, uri: string, contentType: string): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return tr('Tu sesión expiró. Vuelve a iniciar sesión.');

  const url = `${SUPABASE_URL.replace(/\/$/, '')}/storage/v1/object/${bucket}/${path.split('/').map(encodeURIComponent).join('/')}`;

  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    xhr.setRequestHeader('apikey', SUPABASE_PUBLISHABLE_KEY);
    xhr.setRequestHeader('Content-Type', contentType);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.setRequestHeader('cache-control', 'max-age=3600');
    xhr.timeout = 5 * 60 * 1000;
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve(null);
      let detail = '';
      try {
        const body = JSON.parse(xhr.responseText);
        detail = body.message || body.error || '';
      } catch {
        detail = xhr.responseText?.slice(0, 120) ?? '';
      }
      resolve(`${xhr.status}${detail ? ` · ${detail}` : ''}`);
    };
    xhr.onerror = () => resolve(tr('sin conexión con el servidor'));
    xhr.ontimeout = () => resolve(tr('tardó demasiado (revisa tu internet)'));
    // React Native permite enviar un archivo indicando su ruta: { uri }
    xhr.send({ uri } as unknown as XMLHttpRequestBodyInit);
  });
}
