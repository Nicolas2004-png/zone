// Poppins (Google Fonts) en peso grueso: títulos en ExtraBold/Bold y texto en Medium/SemiBold/Bold.
// Los nombres deben coincidir con los cargados en app/_layout.tsx.
export const fonts = {
  serif: 'Poppins_700Bold', // (nombre histórico) títulos
  serifBold: 'Poppins_800ExtraBold', // logo y títulos grandes
  regular: 'Poppins_500Medium', // texto normal
  medium: 'Poppins_600SemiBold',
  semibold: 'Poppins_700Bold',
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
