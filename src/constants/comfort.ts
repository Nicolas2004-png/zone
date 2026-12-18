// Zona de confort: categorías de obras. Los valores deben coincidir con la migración 012 (comfort_category).
import type { Ionicons } from '@expo/vector-icons';
import type { ComfortCategory } from '@/types';

export type ComfortInfo = {
  value: ComfortCategory;
  label: string; // en español; se traduce con t()/tr()
  icon: keyof typeof Ionicons.glyphMap;
  needsMedia: boolean; // dibujo, fotografía y manualidades exigen foto o video
};

export const COMFORT_CATEGORIES: ComfortInfo[] = [
  { value: 'drawing', label: 'Dibujo y pintura', icon: 'brush-outline', needsMedia: true },
  { value: 'photography', label: 'Fotografía', icon: 'camera-outline', needsMedia: true },
  { value: 'writing', label: 'Escritura', icon: 'create-outline', needsMedia: false },
  { value: 'crafts', label: 'Manualidades', icon: 'color-palette-outline', needsMedia: true },
  { value: 'ideas', label: 'Ideas', icon: 'bulb-outline', needsMedia: false },
  { value: 'other', label: 'Otro', icon: 'sparkles-outline', needsMedia: false },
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
