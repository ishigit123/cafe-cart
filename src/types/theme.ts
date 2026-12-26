export interface ThemeColors {
  cream: string
  espresso: string
  burgundy: string
  terracotta: string
  sage: string
  butter: string
}

export type DisplayFont = 'fraunces' | 'georgia'
export type BodyFont = 'dm-sans' | 'system'
export type HandFont = 'caveat' | 'none'

/** Small line-art mark beside the wordmark. */
export type BrandMark = 'croissant' | 'wheat' | 'none'

export interface Theme {
  colors: ThemeColors
  fonts: { display: DisplayFont; body: BodyFont; hand: HandFont }
  mark: BrandMark
}
