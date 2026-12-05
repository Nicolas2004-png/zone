// Paleta oficial de ZONE: negro, blanco y grises.
// El único color adicional permitido es el verde discreto de "en línea".
export const colors = {
  background: '#000000',
  surface: '#141414', // tarjetas, campos, burbujas recibidas
  surfaceElevated: '#1C1C1E',
  text: '#FFFFFF',
  textSecondary: '#8E8E93',
  textMuted: '#5C5C60',
  border: 'rgba(255,255,255,0.25)', // bordes finos
  borderStrong: 'rgba(255,255,255,0.6)',
  divider: 'rgba(255,255,255,0.12)', // separadores finos
  buttonPrimary: '#F2F2F2', // botón blanco (Iniciar sesión)
  buttonPrimaryText: '#000000',
  online: '#34C759',
  danger: '#FF453A', // solo para acciones destructivas (eliminar cuenta)
} as const;

export type ColorName = keyof typeof colors;
