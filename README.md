# Butter & Bloom storefront

A configurable, static storefront for home bakeries that take orders on Instagram
and WhatsApp. React + TypeScript + Vite, Motion for interaction, Lucide icons,
self-hosted fonts. No backend, accounts, cart or payments; enquiries are
prefilled WhatsApp messages the visitor reviews and sends themselves.

> The storefront supports product orders, custom cakes and general WhatsApp
> enquiries. Live mode opens a prefilled chat on request. Demo mode offers
> preview and copy. See [client settings](CLIENT_ONBOARDING.md#10-enable-whatsapp-click-to-chat).

## Local startup

Requires Node 20.19+ (tested on Node 22).

```bash
cd C:\butter-bloom          # the React app is at the top level
npm install
npx playwright install chromium   # once, for tests and screenshots
npm run dev                       # http://localhost:5173
```

`npm run dev` and `npm run build` first run `npm run images`, which generates
optimised derivatives from the committed originals in `assets-src/` into
`public/images/` (git-ignored). It is incremental: unchanged jobs are skipped.

| Script | What it does |
|---|---|
| `npm run dev` | Generate images, start the dev server |
| `npm run build` | Generate images, typecheck, build to `dist/` |
| `npm run preview` | Serve the built `dist/` |
| `npm run typecheck` | `tsc -b` for app, config and tests |
| `npm run lint` | ESLint with typescript-eslint, react-hooks and jsx-a11y |
| `npm test` | Playwright: unit tests + browser tests at 360/390/768/1024/1440 + reduced motion (runs against a production build on port 5190) |
| `npm run images:qa` | Regenerate all images and write cutout contact sheets to `review/cutouts/` |
| `node scripts/capture-review.mjs [url] [dir]` | Screenshot a running server at the review viewports |

The build output is fully static and uses relative URLs (`base: './'`), so
`dist/` can be hosted from any folder or sub-path. Nothing is fetched from
external services at runtime.

## Project layout

The build selects one bakery. vite.config.ts maps @bakery to its entry module
and fills in the page metadata. index.html loads src/main.tsx, which applies
the theme and provides the catalogue to React. src/App.tsx arranges the header,
hero, marquee, counter, cake section, story and footer.

### Where to make changes

| Folder | Role |
|---|---|
| src/bakeries/butter-bloom/ | Active client. Edit bakery.ts for identity, WhatsApp, theme and features, catalogue.ts for products and prices, cake-photos.json for designs and images.config.mjs for image jobs. |
| src/bakeries/shared/ | Helpers for image paths and decoration placement. |
| src/bakeries/test-fixtures/ | Alternate catalogues for browser tests. registry.ts registers the available builds. |
| src/components/ | layout holds navigation, story and footer. hero and marquee handle the landing area. counter contains the shelf, grid and scrapbook. cakes contains the gallery and enquiry form. ui and ornaments hold reusable controls and decorative elements. |
| src/domain/ | Shared TypeScript types and integer-paise money arithmetic. |
| src/services/ | Catalogue selection, config validation, date rules and WhatsApp messages. future contains type definitions only. |
| src/state/ | Shares the current client, feature flags and catalogue with components. |
| src/styles/ and src/theme/ | Base CSS, design tokens and client theme overrides. Motion features load from src/motionFeatures.ts. |
| assets-src/ | Original images, custom cake photos in custome-cakes/ and shared art packs. Preserve these for builds. |
| public/ | Static files copied into the build. Keep only public assets here. public/images/ is managed by the image pipeline. |
| scripts/ | Image processing, QA, screenshots, recordings and local test servers. scripts/lib contains cutout processing. |
| tests/ | unit checks logic, e2e checks the storefront and fixtures checks alternative client configurations. |

### Local material and generated folders

| Folder | Role |
|---|---|
| prototype/ | Original offline concept. |
| reference/ | Design mockups. |
| review/ | Screenshots, videos and visual reviews. |
| .claude/ | Local tooling settings. |
| node_modules/ | Installed dependencies, recreated by npm ci. |
| .image-cache/ | Image job fingerprints and manifest. Keep this with public/images/ to track retired outputs. |
| test-results/ and logs/ | Local test output and archived diagnostics. |
| dist-fixtures/ | Test-only build. Never publish this directory. |
| dist/ | Production static site. Publish this directory alone. |

## Deployment

Use Node 22 with npm ci and npm run build. For a build on a hosting service,
set the project root to the directory containing package.json, the build command
to npm run build and the publish directory to dist. Keep the source images and
development dependencies available to the build. The default client is
butter-bloom. Leave VITE_BAKERY_ID and BAKERY unset unless selecting another client.

For a manual upload, run npm run preview to check the production build locally.
Upload the contents of dist so that index.html is at the site root. Replace old
release files when publishing. Never upload the whole workspace. The WhatsApp
number and all other client-side configuration are public. Verify prices, photos,
the bakery story, service area, contact details and pickup rules before launch.

## Configuring a bakery

Everything a client changes lives in `src/bakeries/<id>/`:

- **`bakery.ts`**: name, demo flag, location, time zone, locale, WhatsApp digits,
  Instagram, theme colours and fonts, all copy, feature flags, ordering mode, hero
  art and steam anchors, fulfilment, custom-cake options and lead time, story, FAQ,
  hours, service area, testimonials and past orders.
  - `copy.hero`: eyebrow, headline lines (the last is italic with a hand-drawn
    underline), optional `description`, `cta`, optional `secondaryCta` (shown only
    when custom cakes are enabled), optional `signature` (Caveat) and optional
    `seal.ring` (text on the circular stamp; position in `hero.sealAt`).
  - `theme.mark`: `'croissant' | 'wheat' | 'none'`, the line art beside the wordmark.
  - `marquee`: `items`, optional `background`/`foreground` (validated for 4.5:1),
    `durationSeconds` and the pause/play labels. Turn it off with
    `features.marquee: false`; it also hides itself when it has no items.
  - `hero.steam[]`: anchor `x`/`y` (% of the artwork), `scale`, `delay` and
    `duration` for each wisp.
- **`catalogue.ts`**: categories (order, image, optional accent) and products
  (variants with prices in **paise**, images, eggless availability, lead time,
  quantity limits).

Rules that the validator (`src/services/config/validateConfig.ts`) enforces in
development and in tests:

- Ids are lower-case kebab-case and unique.
- `contact.whatsappDigits` is international digits only (e.g. `919876543210`) or
  empty. While empty, no WhatsApp link is ever created and the site says so.
- Social links are `https:`.
- Prices are non-negative integer paise; use `rupees(850)` for readability.
- Text and primary colours keep 4.5:1 contrast on the background.
- Sections are shown only when their flag is on **and** their data exists.
- Keep `demo: true` (visible "Fictional demo" label) until real content,
  prices and photo rights are confirmed with the owner.

### Building a different bakery

```bash
VITE_BAKERY_ID=little-crumb npm run build      # PowerShell: $env:VITE_BAKERY_ID='little-crumb'; npm run build
# BAKERY=<id> is accepted too
```

1. Copy `src/bakeries/butter-bloom/` to `src/bakeries/<new-id>/` and edit the data.
2. Register it in `src/bakeries/registry.ts`.
3. Add its images to `assets-src/` and jobs to `src/bakeries/<new-id>/images.config.mjs`
   (`responsive`, `crop`, `sheet` or `copy`), or point product images at ordinary URLs
   (`{ kind: 'url', src, width, height, alt }`).

Step-by-step guides (categories, products, cutouts, the shelf, decorations):
[CLIENT_ONBOARDING.md](CLIENT_ONBOARDING.md).

A complete second example ("Little Crumb": two categories, custom cakes off)
arrives in Phase 6. Until then `src/bakeries/test-fixtures/` (browser tests only)
shows 0, 1, 2 and 12 categories and an 11-product shelf: `?fixture=empty|one|two|twelve|many`.

## Images

- Never upscaled; aspect ratios preserved; quality favoured over size targets.
- Hero: WebP at 480–1536 w plus a JPEG fallback, colour-matched to the page cream.
- Products from `menu.png`: each subject is located on the sheet (not by fixed grid
  cells, since items cross the grid lines), then cropped to a uniform square, plus a
  transparent die-cut cutout with a baked white outline.
- Cutouts must be reviewed: run `npm run images:qa`, inspect
  `review/cutouts/*.png`, and record `accepted` or `rejected` in
  `scripts/cutout-review.json`. Rejected cutouts fall back to the framed photo.
- Individually supplied transparent images are supported directly via
  `{ kind: 'url', transparent: true }`. Measure their empty margin below the base with
  `node scripts/measure-image-padding.mjs <folder>` and set `baseInset`, so they stand on
  the shelf by their visible edge (see CLIENT_ONBOARDING.md).

Visual review: serve both builds with `node scripts/test-servers.mjs` (5190 demo, 5191
fixtures), then `node scripts/capture-phase35.mjs` (screenshots, frame-by-frame turns) and
`node scripts/record-phase3.mjs http://localhost:5190 review/phase-3.5/video http://localhost:5191`
(walkthrough videos).

See `ASSET_REQUIREMENTS.md` for missing assets and client photo guidance.

## Privacy and safety

- No analytics, no cookies, no storage of personal data, no logging of enquiries.
- All text is rendered as text (`dangerouslySetInnerHTML` is banned by lint).
- A wa.me link is built only when the visitor explicitly asks; tests never open it.
- Future Spring Boot / Razorpay boundaries are typed in
  `src/services/future/integration.ts` but not implemented. Payment secrets must
  only ever live on a server.
