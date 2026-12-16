import { dateLocale, tr } from '@/i18n';
/** 842 → "842", 12500 → "12.5K", 3400000 → "3.4M" */
export function formatCount(n: number): string {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${trim(n / 1000)}K`;
  return `${trim(n / 1_000_000)}M`;
}

function trim(value: number): string {
  const fixed = value >= 100 ? Math.floor(value).toString() : (Math.floor(value * 10) / 10).toFixed(1);
  return fixed.replace(/\.0$/, '');
}

/** Fecha → "Hace 2 h", "Hace 3 d", o fecha corta si es antigua. */
export function timeAgo(date: Date | string, now: Date = new Date()): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const s = Math.max(0, Math.floor((now.getTime() - d.getTime()) / 1000));
  if (s < 60) return tr('Ahora');
  if (s < 3600) return tr('Hace {n} min', { n: Math.floor(s / 60) });
  if (s < 86400) return tr('Hace {n} h', { n: Math.floor(s / 3600) });
  if (s < 604800) return tr('Hace {n} d', { n: Math.floor(s / 86400) });
  return d.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
}

/** Hora para mensajes: "9:32 PM" (hoy), "Ayer", "lun", o "12 nov". */
export function formatMessageTime(date: Date | string, now: Date = new Date()): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const diffDays = Math.floor((startOfToday - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()) / 86400000);
  if (diffDays <= 0) return formatClock(d);
  if (diffDays === 1) return tr('Ayer');
  if (diffDays < 7) return d.toLocaleDateString(dateLocale(), { weekday: 'short' });
  return d.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' });
}

/** "9:32 PM" */
export function formatClock(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  let h = d.getHours();
  const m = d.getMinutes().toString().padStart(2, '0');
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${suffix}`;
}

/** Separador de fecha en el chat: "Hoy", "Ayer" o "12 de noviembre". */
export function formatDayLabel(date: Date | string, now: Date = new Date()): string {
  const label = formatMessageTime(date, now);
  if (label.includes(':')) return tr('Hoy');
  if (label === tr('Ayer')) return label;
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString(dateLocale(), { day: 'numeric', month: 'long' });
}

/** Una persona cuenta como "en línea" solo si su último aviso es de hace menos de 3 minutos
 *  (si cerró la app de golpe, el servidor no se entera de que se fue). */
export function liveOnline(isOnline: boolean, lastSeen: string | null | undefined): boolean {
  return isOnline && !!lastSeen && Date.now() - new Date(lastSeen).getTime() < 3 * 60 * 1000;
}

/** Estado de conexión: "En línea" o "Activo hace 5 min". */
export function formatPresence(isOnline: boolean, lastSeen: string | null): string {
  if (liveOnline(isOnline, lastSeen)) return tr('En línea');
  if (!lastSeen) return '';
  return tr('Activo {when}', { when: timeAgo(lastSeen).toLowerCase() });
}
