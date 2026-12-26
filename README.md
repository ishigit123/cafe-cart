# Butter & Bloom

A React and TypeScript storefront built with Vite. One build serves one bakery.
The menu, product scrapbook and custom cake form share a client catalogue and
WhatsApp configuration. Customers review enquiries in WhatsApp before sending.

## Local setup

Use Node 22.12+ and npm. From the project root run `npm ci`, then `npm run dev`.
Use the URL printed by Vite. The port alone doesn't identify a build.

| Command | Purpose |
| --- | --- |
| `npm run images` | Generate and cache responsive images. Dev and build run this automatically. |
| `npm run images:qa` | Regenerate images and review sheets. |
| `npm run typecheck` and `npm run lint` | Check TypeScript and lint rules. |
| `npm run build` | Compile the selected client into `dist/`. |
| `npm run preview` | Serve the most recent build locally. Rebuild after source edits. |
| `npm test` | Run Playwright unit, storefront and alternate catalogue tests. |
| `npm run capture -- http://localhost:4173 review/current` | Capture seven mobile and desktop views from a running preview. |

For browser tests use `npx playwright install chromium` or set
`$env:PLAYWRIGHT_CHANNEL='chrome'` in PowerShell to use installed Chrome.
Playwright starts previews on 5190 and 5191 by default. Set `E2E_PORT` and
`E2E_FIXTURES_PORT` to free ports if old servers are running.

## Guides

- [Project structure](docs/ARCHITECTURE.md)
- [Client onboarding and WhatsApp setup](docs/CLIENT_ONBOARDING.md)
- [Asset requirements](docs/ASSET_REQUIREMENTS.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Deployment checklist](docs/DEPLOYMENT.md)
