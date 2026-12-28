// Detecta #hashtags en un texto (igual que la base de datos: 2 a 30 letras, números o _).
const LETTERS = 'A-Za-zÀ-ÖØ-öø-ÿ0-9_';
const TAG_RE = new RegExp(`(^|[^${LETTERS}&])#([${LETTERS}]{2,30})`, 'g');

export type TextPart = { text: string; tag?: string };

/** Parte un texto en trozos normales y etiquetas (`tag` va en minúscula y sin #). */
export function splitHashtags(input: string): TextPart[] {
  const parts: TextPart[] = [];
  let last = 0;
  for (const m of input.matchAll(TAG_RE)) {
    const start = (m.index ?? 0) + m[1].length; // posición del #
    if (start > last) parts.push({ text: input.slice(last, start) });
    parts.push({ text: `#${m[2]}`, tag: m[2].toLowerCase() });
    last = start + 1 + m[2].length;
  }
  if (last < input.length) parts.push({ text: input.slice(last) });
  return parts;
}

/** Limpia lo que se escribe al buscar un tema: sin #, sin espacios ni símbolos. */
export function cleanTag(raw: string): string {
  return raw.replace(new RegExp(`[^${LETTERS}]`, 'g'), '').toLowerCase().slice(0, 30);
}
