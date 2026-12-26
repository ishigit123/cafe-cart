import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { bakeries } from './src/bakeries/registry'

// Select which bakery to build: VITE_BAKERY_ID=little-crumb npm run build (BAKERY= also works)
const bakeryId = process.env.VITE_BAKERY_ID ?? process.env.BAKERY ?? 'butter-bloom'
const bakeryEntry = fileURLToPath(new URL(`./src/bakeries/${bakeryId}/index.ts`, import.meta.url))
if (!/^[a-z0-9-]+$/.test(bakeryId) || !existsSync(bakeryEntry) || !(bakeryId in bakeries)) {
  throw new Error(`Unknown bakery "${bakeryId}". Add src/bakeries/${bakeryId}/ and register it in src/bakeries/registry.ts`)
}

const escapeHtml = (v: string) =>
  v.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Relative URL so the build works from any sub-path. */
const relative = (url: string) => `./${url.replace(/^\.?\//, '')}`

/** Writes the active bakery's title, description, theme colour and hero preload into index.html. */
function bakeryHead(): Plugin {
  const { bakery } = bakeries[bakeryId as keyof typeof bakeries]
  const hero = bakery.hero.image
  const srcset = (hero.srcset ?? []).map((c) => `${relative(c.src)} ${c.width}w`).join(', ')
  const preload = srcset
    ? `<link rel="preload" as="image" type="image/webp" imagesrcset="${srcset}" imagesizes="(min-width: 900px) 64vw, 112vw" fetchpriority="high" />`
    : `<link rel="preload" as="image" href="${relative(hero.src)}" fetchpriority="high" />`
  const values: Record<string, string> = {
    BAKERY_LANG: escapeHtml(bakery.locale.split('-')[0] ?? 'en'),
    BAKERY_TITLE: escapeHtml(bakery.copy.meta.title),
    BAKERY_DESCRIPTION: escapeHtml(bakery.copy.meta.description),
    BAKERY_THEME: escapeHtml(bakery.theme.colors.cream),
    BAKERY_OG: escapeHtml(`./images/og/${bakery.id}.jpg`),
    BAKERY_PRELOAD: preload,
  }
  return {
    name: 'bakery-head',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html.replace(/%(BAKERY_[A-Z_]+)%/g, (m, key: string) => values[key] ?? m),
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), bakeryHead()],
  resolve: {
    alias: { '@bakery': bakeryEntry },
  },
  build: {
    target: ['es2020', 'safari14', 'chrome87'],
    assetsInlineLimit: 0,
  },
  server: { port: 5173 },
  preview: { port: 4173 },
})
