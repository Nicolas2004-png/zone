// Lógica pura del aviso de versión nueva (sin dependencias de React Native, para poder probarla).
export type UpdateInfo = {
  latest: string; // versión más nueva publicada, p. ej. "1.2.0"
  minimum: string; // versión mínima que aún funciona; por debajo, la actualización es obligatoria
  apkUrl: string;
  notes: string[]; // novedades en el idioma pedido
};

/** Compara "1.10.0" con "1.9.2": negativo si a<b, 0 si iguales, positivo si a>b. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

const isVersion = (v: unknown): v is string => typeof v === 'string' && /^\d+(\.\d+){0,3}$/.test(v);

/** Valida el JSON de la web. Devuelve null si algo no cuadra (así un archivo dañado nunca molesta al usuario). */
export function parseUpdateInfo(raw: unknown, lang: string, allowedPrefixes: string[]): UpdateInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!isVersion(r.latest)) return null;
  const minimum = isVersion(r.minimum) ? r.minimum : '0';
  const apkUrl = typeof r.apkUrl === 'string' ? r.apkUrl : '';
  if (!allowedPrefixes.some((p) => apkUrl.startsWith(p))) return null;
  let notes: string[] = [];
  const n = r.notes;
  if (n && typeof n === 'object' && !Array.isArray(n)) {
    const byLang = n as Record<string, unknown>;
    const pick = byLang[lang] ?? byLang.es;
    if (Array.isArray(pick)) notes = pick.filter((x): x is string => typeof x === 'string').slice(0, 6);
  }
  return { latest: r.latest, minimum, apkUrl, notes };
}

/** ¿Hay una versión más nueva? ¿Es obligatoria? */
export function evaluateUpdate(current: string, info: UpdateInfo): { available: boolean; mandatory: boolean } {
  const available = compareVersions(info.latest, current) > 0;
  const mandatory = available && compareVersions(current, info.minimum) < 0;
  return { available, mandatory };
}
