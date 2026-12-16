/** Design tokens — mirrors the Figma variables "Color/…" in "0 · Design system & brand". */
export const colors = {
  primary: '#381240',
  primary2: '#5b3468',
  lilac: '#a8a2bb',
  brand: '#dad2dc',
  bg: '#f5f2f6',
  surface: '#ffffff',
  text: '#1c1220',
  muted: '#7a7282',
  line: '#e6e0e8',
  success: '#2ba66a',
  warning: '#e39a2d',
  danger: '#d24b63',
  hallBY: '#e07acf', // Bat Yam
  hallPT: '#8e9bea', // Petah Tikva
  rental: '#c9c3d3',
} as const;

export const fonts = {
  regular: 'Rubik_400Regular',
  medium: 'Rubik_500Medium',
  semibold: 'Rubik_600SemiBold',
  bold: 'Rubik_700Bold',
} as const;

/** Type scale from Figma: Display 28 Bold … Overline 11 SemiBold. */
export const type = {
  display: { fontFamily: fonts.bold, fontSize: 28, lineHeight: 34 },
  title: { fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28 },
  headline: { fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 20 },
  caption: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 18 },
  overline: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 0.6 },
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 } as const;
export const radius = { sm: 10, md: 16, lg: 24, pill: 999 } as const;

export const hallColor = (hallId: string) => (hallId === 'petah-tikva' ? colors.hallPT : colors.hallBY);
