// @menciones: se detectan igual que en la base de datos (3 a 30 letras, números, . o _).
const MENTION_RE = /(^|[^A-Za-z0-9._@])@([A-Za-z0-9._]{3,30})/g;

export type MentionPart = { text: string; mention?: string };

/** Parte un texto en trozos normales y menciones (`mention` va en minúscula y sin @ ni puntos finales). */
export function splitMentions(input: string): MentionPart[] {
  const parts: MentionPart[] = [];
  let last = 0;
  for (const m of input.matchAll(MENTION_RE)) {
    const name = m[2].replace(/\.+$/, '');
    if (name.length < 3) continue;
    const start = (m.index ?? 0) + m[1].length; // posición de la @
    if (start > last) parts.push({ text: input.slice(last, start) });
    parts.push({ text: `@${name}`, mention: name.toLowerCase() });
    last = start + 1 + name.length;
  }
  if (last < input.length) parts.push({ text: input.slice(last) });
  return parts;
}

/** Lo que se está escribiendo justo ahora después de una @ al final del texto (o null). */
export function activeMention(text: string): string | null {
  const m = /(^|[^A-Za-z0-9._@])@([A-Za-z0-9._]{0,30})$/.exec(text);
  return m ? m[2] : null;
}

/** Sustituye la @mención a medio escribir por el usuario elegido. */
export function applyMention(text: string, username: string): string {
  return text.replace(/(^|[^A-Za-z0-9._@])@[A-Za-z0-9._]{0,30}$/, `$1@${username} `);
}
