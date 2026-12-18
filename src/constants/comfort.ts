// Zona de confort: categorías de obras. Los valores deben coincidir con la migración 012 (comfort_category).
import type { Ionicons } from '@expo/vector-icons';
import type { ComfortCategory } from '@/types';

export type ComfortInfo = {
  value: ComfortCategory;
  label: string; // en español; se traduce con t()/tr()
  icon: keyof typeof Ionicons.glyphMap;
  needsMedia: boolean; // dibujo, fotografía y manualidades exigen foto o video
  color: string; // color propio de la categoría (la Zona es la parte con más color de ZONE)
};

export const COMFORT_CATEGORIES: ComfortInfo[] = [
  { value: 'drawing', label: 'Dibujo y pintura', icon: 'brush-outline', needsMedia: true, color: '#FF6B9D' },
  { value: 'photography', label: 'Fotografía', icon: 'camera-outline', needsMedia: true, color: '#5BB8FF' },
  { value: 'writing', label: 'Escritura', icon: 'create-outline', needsMedia: false, color: '#FFC857' },
  { value: 'crafts', label: 'Manualidades', icon: 'color-palette-outline', needsMedia: true, color: '#B78CFF' },
  { value: 'ideas', label: 'Ideas', icon: 'bulb-outline', needsMedia: false, color: '#4DE8C2' },
  { value: 'other', label: 'Otro', icon: 'sparkles-outline', needsMedia: false, color: '#39FF88' },
];

export function comfortInfo(value?: ComfortCategory | null): ComfortInfo | undefined {
  return COMFORT_CATEGORIES.find((c) => c.value === value);
}

/** ¿Puede publicarse con estos datos? (la base de datos lo vuelve a comprobar) */
export function canShareInZone(category: ComfortCategory | undefined, original: boolean, hasMedia: boolean): boolean {
  const info = comfortInfo(category);
  if (!info || !original) return false;
  return !info.needsMedia || hasMedia;
}

/** Color con transparencia: tint('#FF6B9D', 0.12) → 'rgba(255,107,157,0.12)'. */
export function tint(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
