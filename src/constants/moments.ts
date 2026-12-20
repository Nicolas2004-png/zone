// Momentos Únicos: fondos para los de texto y reacciones rápidas.
// Las claves de fondo y los emojis deben coincidir con la migración 015.
export const MOMENT_BACKGROUNDS = [
  { key: 'zone', color: '#39FF88' },
  { key: 'rose', color: '#FF6B9D' },
  { key: 'sky', color: '#5BB8FF' },
  { key: 'sun', color: '#FFC857' },
  { key: 'violet', color: '#B78CFF' },
  { key: 'mint', color: '#4DE8C2' },
] as const;
export type MomentBg = (typeof MOMENT_BACKGROUNDS)[number]['key'];

export const MOMENT_REACTIONS = ['💚', '🔥', '😮', '😂'] as const;
export type MomentReaction = (typeof MOMENT_REACTIONS)[number];

export const MOMENT_TEXT_COLOR = '#02150A'; // texto oscuro sobre los fondos claros
export const MOMENT_PHOTO_SECONDS = 5; // lo que dura en pantalla una foto o un texto
export const MOMENT_MAX_VIDEO_SECONDS = 15;
export const MOMENT_MAX_VIDEO_BYTES = 20 * 1024 * 1024; // lo fija también el bucket
export const MOMENT_MAX_TEXT = 200;
export const MOMENT_MAX_CAPTION = 150;

export function momentBgColor(key?: string | null): string {
  return MOMENT_BACKGROUNDS.find((b) => b.key === key)?.color ?? MOMENT_BACKGROUNDS[0].color;
}
