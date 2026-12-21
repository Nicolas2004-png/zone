/** Días que faltan para cerrar un reto (mínimo 0; "hoy" cuenta como último día = 1). */
export function daysLeft(endsAt: string, now: Date = new Date()): number {
  const ms = new Date(endsAt).getTime() - now.getTime();
  return ms <= 0 ? 0 : Math.ceil(ms / 86_400_000);
}

export function isActive(startsAt: string, endsAt: string, now: Date = new Date()): boolean {
  return now >= new Date(startsAt) && now < new Date(endsAt);
}
