// Insignias por participar en los retos de la Zona. La base de datos solo da las cifras; aquí se decide qué se gana.
export type BadgeStats = { joined: number; bestLikes: number };
export type BadgeIcon = 'flag' | 'ribbon' | 'medal' | 'trophy' | 'heart' | 'star';
export type BadgeDef = {
  key: string;
  icon: BadgeIcon;
  title: string; // en español: es la clave de traducción
  hint: string;
  goal: number;
  value: (s: BadgeStats) => number;
};

export const BADGES: BadgeDef[] = [
  { key: 'first', icon: 'flag', title: 'Primer paso', hint: 'Participa en tu primer reto.', goal: 1, value: (s) => s.joined },
  { key: 'steady', icon: 'ribbon', title: 'Constante', hint: 'Participa en 3 retos distintos.', goal: 3, value: (s) => s.joined },
  { key: 'heart', icon: 'medal', title: 'Corazón de la Zona', hint: 'Participa en 5 retos distintos.', goal: 5, value: (s) => s.joined },
  { key: 'legend', icon: 'trophy', title: 'Leyenda de los retos', hint: 'Participa en 10 retos distintos.', goal: 10, value: (s) => s.joined },
  { key: 'loved', icon: 'heart', title: 'Obra querida', hint: 'Que una obra tuya de un reto llegue a 10 me gusta.', goal: 10, value: (s) => s.bestLikes },
  { key: 'featured', icon: 'star', title: 'Obra destacada', hint: 'Que una obra tuya de un reto llegue a 50 me gusta.', goal: 50, value: (s) => s.bestLikes },
];

export const earned = (s: BadgeStats) => BADGES.filter((b) => b.value(s) >= b.goal);
