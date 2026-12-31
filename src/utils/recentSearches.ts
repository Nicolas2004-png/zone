// Búsquedas recientes (se guardan solo en este celular).
const KEY = 'zone_recent_searches';
const MAX = 8;

export function parseRecent(raw: string | null | undefined): string[] {
  try {
    const v = JSON.parse(raw ?? '[]') as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, MAX) : [];
  } catch {
    return [];
  }
}

/** Añade una búsqueda al principio, sin repetir (da igual mayúsculas) y con un máximo de 8. */
export function pushRecent(list: string[], term: string): string[] {
  const t = term.trim();
  if (t.length < 2) return list;
  return [t, ...list.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, MAX);
}

export const recentSearches = {
  get(): string[] {
    try {
      return parseRecent(globalThis.localStorage?.getItem(KEY));
    } catch {
      return [];
    }
  },
  save(list: string[]): void {
    try {
      globalThis.localStorage?.setItem(KEY, JSON.stringify(list.slice(0, MAX)));
    } catch {
      // sin almacenamiento: simplemente no se recuerdan
    }
  },
};
