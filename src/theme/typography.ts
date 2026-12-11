// Títulos en Syne (negrita, con carácter) + texto en Inter con más peso.
// Los nombres deben coincidir con los cargados en app/_layout.tsx.
export const fonts = {
  serif: 'Syne_700Bold', // (nombre histórico) títulos
  serifBold: 'Syne_800ExtraBold', // logo y títulos grandes
  regular: 'Inter_500Medium', // texto normal (un peso más que antes, más legible sobre negro)
  medium: 'Inter_600SemiBold',
  semibold: 'Inter_700Bold',
} as const;

export const typography = {
  display: { fontFamily: fonts.serifBold, fontSize: 36, lineHeight: 42 },
  title: { fontFamily: fonts.serif, fontSize: 26, lineHeight: 32 },
  heading: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 26 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  small: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 14 },
} as const;

export type TypographyVariant = keyof typeof typography;
