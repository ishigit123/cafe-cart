#!/usr/bin/env node
// Serves the two production builds the browser tests use:
//   dist/           the demo bakery          → http://localhost:5190
//   dist-fixtures/  the test-fixture bakery  → http://localhost:5191
// Run after `npm run build` (which also prepares public/images). Both builds
// share the demo's image set, so nothing is regenerated here.
import { build, preview } from 'vite'

// The registry imports are extensionless on purpose (shared with the app); the hint is noise here.
process.env.VITE_CONFIG_NATIVE_IGNORE_WARNING ??= 'true'

const main = Number(process.env.E2E_PORT ?? 5190)
const fixtures = Number(process.env.E2E_FIXTURES_PORT ?? 5191)

process.env.VITE_BAKERY_ID = 'test-fixtures'
await build({ build: { outDir: 'dist-fixtures', emptyOutDir: true }, logLevel: 'warn' })
const f = await preview({ build: { outDir: 'dist-fixtures' }, preview: { port: fixtures, strictPort: true }, logLevel: 'warn' })

delete process.env.VITE_BAKERY_ID
const m = await preview({ preview: { port: main, strictPort: true }, logLevel: 'warn' })
console.log(`test servers: ${m.resolvedUrls?.local[0]} and ${f.resolvedUrls?.local[0]}`)
