// Paleta de ZONE: negro profundo, blanco luminoso y un único acento verde eléctrico.
// El verde se usa con intención: botón principal, selección, me gusta y estado en línea.
// El rojo queda solo para acciones destructivas.
export const colors = {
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

export type ColorName = keyof typeof colors;
