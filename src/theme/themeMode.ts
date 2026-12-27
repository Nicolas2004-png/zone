import 'expo-sqlite/localStorage/install'; // asegura que localStorage exista antes de leer el tema
// Modo de la app: oscuro, claro o el del sistema. Se guarda en el celular y se aplica al abrir la app.
import { Appearance } from 'react-native';

export type ThemeMode = 'system' | 'dark' | 'light';
export type Scheme = 'dark' | 'light';

const STORAGE_KEY = 'zone_theme_mode';

export const THEME_MODES: { key: ThemeMode; label: string; hint: string }[] = [
  { key: 'system', label: 'Automático', hint: 'Sigue el modo claro u oscuro de tu teléfono.' },
  { key: 'dark', label: 'Oscuro', hint: 'Fondo negro, la identidad de ZONE.' },
  { key: 'light', label: 'Claro', hint: 'Fondo blanco, más cómodo de día.' },
];

export function isThemeMode(v: unknown): v is ThemeMode {
  return v === 'system' || v === 'dark' || v === 'light';
}

export function loadThemeMode(): ThemeMode {
  try {
    const v = globalThis.localStorage?.getItem(STORAGE_KEY);
    return isThemeMode(v) ? v : 'system';
  } catch {
    return 'system';
  }
}

export function saveThemeMode(mode: ThemeMode): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, mode);
  } catch {
    // sin almacenamiento: se mantiene el modo actual
  }
}

/** Convierte el modo elegido en claro u oscuro (si es automático, mira el teléfono; si no puede, oscuro). */
export function resolveScheme(mode: ThemeMode, system?: string | null): Scheme {
  if (mode === 'light' || mode === 'dark') return mode;
  const s = system === undefined ? safeSystemScheme() : system;
  return s === 'light' ? 'light' : 'dark';
}

function safeSystemScheme(): string | null | undefined {
  try {
    return Appearance.getColorScheme();
  } catch {
    return 'dark';
  }
}
