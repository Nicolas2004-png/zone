import 'expo-sqlite/localStorage/install'; // asegura que localStorage exista antes de leer la paleta
// Paletas de acento de ZONE. El fondo sigue siendo negro; solo cambia el color de acento
// (botones, selección, me gusta, aros…) y un leve tinte en las tarjetas.
// La elección se guarda en el celular y se aplica al abrir la app (por eso al cambiarla se reinicia).
export type PaletteKey = 'zone' | 'cyan' | 'violet' | 'rose' | 'amber' | 'mint' | 'coral' | 'white';

export const PALETTES: { key: PaletteKey; label: string; accent: string }[] = [
  { key: 'zone', label: 'Verde ZONE', accent: '#39FF88' },
  { key: 'cyan', label: 'Cian', accent: '#4FD8FF' },
  { key: 'violet', label: 'Violeta', accent: '#B78CFF' },
  { key: 'rose', label: 'Rosa', accent: '#FF6B9D' },
  { key: 'amber', label: 'Ámbar', accent: '#FFC857' },
  { key: 'mint', label: 'Menta', accent: '#4DE8C2' },
  { key: 'coral', label: 'Coral', accent: '#FF8A65' },
  { key: 'white', label: 'Blanco', accent: '#F2F2F2' },
];

const STORAGE_KEY = 'zone_palette';

export function isPaletteKey(v: unknown): v is PaletteKey {
  return typeof v === 'string' && PALETTES.some((p) => p.key === v);
}

export function loadPaletteKey(): PaletteKey {
  try {
    const v = globalThis.localStorage?.getItem(STORAGE_KEY);
    return isPaletteKey(v) ? v : 'zone';
  } catch {
    return 'zone';
  }
}

export function savePaletteKey(key: PaletteKey): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, key);
  } catch {
    // sin almacenamiento: se mantiene la paleta actual
  }
}

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Mezcla negro con el acento: mix('#39FF88', 0.05) → un negro con apenas un toque del color. */
export function mixWithBlack(hex: string, amount: number): string {
  const [r, g, b] = rgb(hex).map((c) => Math.round(c * amount));
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = rgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Mezcla un gris claro con el acento: una superficie suave con apenas un toque del color (modo claro). */
export function mixWithLight(base: string, hex: string, amount: number): string {
  const b0 = rgb(base);
  const [r, g, b] = rgb(hex).map((c, i) => Math.round(b0[i] + (c - b0[i]) * amount));
  return `#${[r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}

/** Acento que se lee bien sobre fondo blanco (el verde neón se oscurece; el blanco pasa a negro). */
export function lightAccent(key: PaletteKey): string {
  if (key === 'white') return '#111111';
  const base = PALETTES.find((p) => p.key === key)?.accent ?? PALETTES[0].accent;
  return mixWithBlack(base, 0.74);
}

/** Colores que dependen de la paleta elegida. */
export function paletteColors(key: PaletteKey, scheme: 'dark' | 'light' = 'dark') {
  if (scheme === 'light') {
    const accent = lightAccent(key);
    return {
      surface: mixWithLight('#F2F4F3', accent, 0.03),
      surfaceElevated: mixWithLight('#E2E6E4', accent, 0.06),
      accent,
      accentSoft: withAlpha(accent, 0.14),
      buttonPrimary: accent,
      buttonPrimaryText: key === 'white' ? '#FFFFFF' : '#02150A',
      onAccent: key === 'white' ? '#FFFFFF' : '#02150A',
      online: accent,
    };
  }
  const accent = PALETTES.find((p) => p.key === key)?.accent ?? PALETTES[0].accent;
  return {
    surface: mixWithBlack(accent, 0.055),
    surfaceElevated: mixWithBlack(accent, 0.11),
    accent,
    accentSoft: withAlpha(accent, 0.14),
    buttonPrimary: accent,
    online: accent,
  };
}
