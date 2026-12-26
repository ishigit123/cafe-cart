# Project structure

```text
assets/
  clients/<id>/     Original hero, product and custom cake photos
  shared/           Shelf, category art, decorations and SVG textures
scripts/
  images/           Sharp pipeline, cutout processing and padding checks
  testing/          Production preview servers and screenshot capture
src/
  app/              React entry, providers, page composition and motion loading
  clients/
    butter-bloom/   Active storefront settings, catalogue and image jobs
    shared/         Image descriptors and decoration presets
    test-fixtures/  Alternative catalogues and feature combinations for tests
    registry.ts     Client list used by Vite
  components/
    layout/         Header, footer and section titles
    decorations/    Ornaments and steam
    ui/             Dialog, responsive image, Polaroid and quantity controls
  features/
    home/           Hero, marquee and story
    menu/           Category selection and shelf carousel
    scrapbook/      Product photos, page turns, variants and ordering
    custom-cakes/   Inspiration gallery, enquiry state, steps and summary
    whatsapp/       Shared enquiry action, icon and general message preview
  hooks/            Bakery context and native dialog lifecycle
  services/         Catalogue, calendar, configuration checks and WhatsApp logic
  styles/           Global rules, typography, animation, tokens and theme application
  types/            Client, product, image, order and cake data contracts
  utils/            Currency formatting
tests/
  unit/             Data and business rules
  e2e/              Browser workflows for the default bakery
  fixtures/         Browser workflows for alternate configurations
docs/               Setup, design, asset and release guides
```

## How a build works

1. The shell variable `VITE_BAKERY_ID` selects a client. The fallback is `BAKERY`, then
   `butter-bloom`. The image script reads that client's `images.config.mjs` and
   generates `public/images/`. Keep originals under `assets/`.
2. Vite uses the registry to fill in the HTML metadata and resolves `@bakery` to
   the selected client's `index.ts`. The app applies the theme and exposes the
   client and catalogue through the bakery provider.
3. The menu opens the scrapbook for the selected product. The scrapbook can
   pass a design to the custom cake form. Both flows use the shared WhatsApp
   service for message formatting and navigation.
4. Vite copies public files into `dist/`. Keep private material, original photos,
   fixtures and review screenshots outside `public/`.

## Where to edit

Within `src/clients/<id>/`, edit `config.ts` for identity, location, ordering,
demo mode and features. Use `content.ts` for copy and `theme.ts` for brand styling.
Use `catalogue.ts` for products, pricing and variants. Use `custom-cakes.ts` for
enquiry choices and the calendar, and `cake-photos.json` for inspiration photos.
The public contact number lives in `whatsapp.ts`.

Generated folders include `.image-cache/`, `public/images/`, `dist/`,
`dist-fixtures/`, `test-results/` and `review/`. Do not hand-edit these outputs.
