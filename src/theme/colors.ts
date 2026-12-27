// Paleta de ZONE: negro profundo, blanco luminoso y un único acento verde eléctrico.
// El verde se usa con intención: botón principal, selección, me gusta y estado en línea.
// El rojo queda solo para acciones destructivas.
import { loadPaletteKey, paletteColors } from './palettes';
import { loadThemeMode, resolveScheme } from './themeMode';

const base = {
  background: '#000000',
  surface: '#0E1410', // tarjetas, campos, burbujas recibidas (negro con un toque verde)
  surfaceElevated: '#17211B',
  text: '#FFFFFF',
  textSecondary: '#A9B2AC',
  textMuted: '#707A74',
  border: 'rgba(255,255,255,0.22)', // bordes finos
  borderStrong: 'rgba(255,255,255,0.7)',
  divider: 'rgba(255,255,255,0.14)', // separadores finos
  accent: '#39FF88', // verde eléctrico de ZONE
  accentSoft: 'rgba(57,255,136,0.14)', // fondos suaves del acento
  onAccent: '#02150A', // texto/icono sobre el verde
  buttonPrimary: '#39FF88',
  buttonPrimaryText: '#02150A',
  online: '#39FF88',
  verified: '#3D9BFF', // Z azul de las cuentas verificadas
  danger: '#FF453A', // solo para acciones destructivas (eliminar cuenta)
} as const;

// La paleta elegida se lee una sola vez, al abrir la app, antes de que se creen los estilos.
const lightBase = {
  background: '#F5F7F5',
  surface: '#FFFFFF',
  surfaceElevated: '#ECEFED',
  text: '#0A0F0C',
  textSecondary: '#4F5A53',
  textMuted: '#7C867F',
  border: 'rgba(0,0,0,0.20)',
  borderStrong: 'rgba(0,0,0,0.65)',
  divider: 'rgba(0,0,0,0.12)',
  accent: '#1FA855',
  accentSoft: 'rgba(31,168,85,0.14)',
  onAccent: '#02150A',
  buttonPrimary: '#1FA855',
  buttonPrimaryText: '#02150A',
  online: '#1FA855',
  verified: '#3D9BFF',
  danger: '#E0352B',
} as const;

// El modo (oscuro, claro o automático) y la paleta se leen una sola vez, al abrir la app.
export const colorScheme = resolveScheme(loadThemeMode());
export const isLight = colorScheme === 'light';

export const colors: { [K in keyof typeof base]: string } = {
  ...(isLight ? lightBase : base),
  ...paletteColors(loadPaletteKey(), colorScheme),
};

export type ColorName = keyof typeof colors;

// Blanco fijo para iconos y textos que van encima de fotos, videos o fondos oscuros (no cambia con el modo).
export const onMedia = '#FFFFFF';
