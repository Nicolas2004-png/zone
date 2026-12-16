// Tamaño de texto elegido en Configuración → Apariencia (Pequeño / Normal / Grande).
// El texto de toda la app se multiplica por este factor.
import { StyleSheet } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';
import type { TextSize } from '@/types';

const SCALES: Record<TextSize, number> = { small: 0.88, normal: 1, large: 1.18 };
let scale = 1;

export function setTextScale(size: TextSize) {
  scale = SCALES[size] ?? 1;
}

/** Devuelve el estilo con fontSize y lineHeight ajustados al tamaño elegido. */
export function scaleText(style: StyleProp<TextStyle>): TextStyle {
  const flat = (StyleSheet.flatten(style) || {}) as TextStyle;
  if (scale === 1) return flat;
  const out = { ...flat } as { -readonly [K in keyof TextStyle]: TextStyle[K] };
  if (typeof flat.fontSize === 'number') out.fontSize = Math.round(flat.fontSize * scale * 10) / 10;
  if (typeof flat.lineHeight === 'number') out.lineHeight = Math.round(flat.lineHeight * scale * 10) / 10;
  return out;
}
