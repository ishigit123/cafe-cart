// All bakeries known to this build tool. The app itself imports only the active
// bakery through the `@bakery` alias; this registry is used by vite.config.ts to
// write per-bakery <head> metadata.
import * as butterBloom from './butter-bloom/index.ts'
import * as testFixtures from './test-fixtures/index.ts'

export const bakeries = {
  'butter-bloom': butterBloom,
  // browser-test scenarios only (VITE_BAKERY_ID=test-fixtures); never deployed
  'test-fixtures': testFixtures,
} as const
