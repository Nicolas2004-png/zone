// Títulos en serif (Playfair Display) + texto moderno (Inter).
// Los nombres deben coincidir con los cargados en app/_layout.tsx.
export const fonts = {
  serif: 'PlayfairDisplay_400Regular',
  serifBold: 'PlayfairDisplay_700Bold',
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
} as const;

export const typography = {
  display: { fontFamily: fonts.serif, fontSize: 40, lineHeight: 46 },
  title: { fontFamily: fonts.serif, fontSize: 28, lineHeight: 34 },
  heading: { fontFamily: fonts.serif, fontSize: 20, lineHeight: 26 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  small: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 14 },
} as const;

export type TypographyVariant = keyof typeof typography;
