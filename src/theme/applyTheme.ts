// Writes the bakery's theme into CSS custom properties. Components only read
// var(--color-*) and var(--font-*), so a second bakery restyles without UI changes.

import type { BodyFont, DisplayFont, HandFont, Theme } from '../domain/types'

const DISPLAY: Record<DisplayFont, string> = {
  fraunces: "'Fraunces Variable', Georgia, 'Times New Roman', serif",
  georgia: "Georgia, 'Times New Roman', serif",
}

const BODY: Record<BodyFont, string> = {
  'dm-sans': "'DM Sans Variable', system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', sans-serif",
  system: "system-ui, -apple-system, 'Segoe UI', Roboto, 'Noto Sans', sans-serif",
}

const HAND: Record<HandFont, string> = {
  caveat: "'Caveat', 'Segoe Print', 'Bradley Hand', cursive",
  none: 'var(--font-display)',
}

export function themeVariables(theme: Theme): Record<string, string> {
  const c = theme.colors
  return {
    '--color-cream': c.cream,
    '--color-espresso': c.espresso,
    '--color-burgundy': c.burgundy,
    '--color-terracotta': c.terracotta,
    '--color-sage': c.sage,
    '--color-butter': c.butter,
    '--font-display': DISPLAY[theme.fonts.display],
    '--font-body': BODY[theme.fonts.body],
    '--font-hand': HAND[theme.fonts.hand],
  }
}

export function applyTheme(theme: Theme, root: HTMLElement = document.documentElement): void {
  for (const [k, v] of Object.entries(themeVariables(theme))) root.style.setProperty(k, v)
  const meta = document.querySelector('meta[name="theme-color"]')
  meta?.setAttribute('content', theme.colors.cream)
}
