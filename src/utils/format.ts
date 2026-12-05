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
  if (s < 60) return 'Ahora';
  if (s < 3600) return `Hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `Hace ${Math.floor(s / 3600)} h`;
  if (s < 604800) return `Hace ${Math.floor(s / 86400)} d`;
  return d.toLocaleDateString('es', { day: 'numeric', month: 'short' });
}
