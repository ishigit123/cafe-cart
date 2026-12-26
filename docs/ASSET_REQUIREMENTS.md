# Storefront artwork and photography

Keep editable originals in `assets/clients/<id>/`. Obtain permission for every
image used by the bakery. The active image job definitions in
`src/clients/<id>/images.config.mjs` determine which files are processed.

## Butter & Bloom sources

| Location under `assets/clients/butter-bloom/` | Purpose | Processing |
| --- | --- | --- |
| `hero/shop.png` | Hero illustration and social preview | Responsive WebP up to original width, JPEG fallback and 1200 x 630 social crop |
| `products/menu.png` | Five category columns and three products per column | Slice the sheet, preserve frosting and handles, make transparent shelf cutouts and ivory outlines |
| `products/cherry-kiss/`, `products/iced-latte/` | Scrapbook photos numbered 0 to 3 | Responsive WebP up to 627 px, with the first photo as the primary view |
| `custom-cakes/*.png` | Six inspiration photos | Responsive WebP at 320, 640, 960 and 1440 px capped at original width |

Keep the cake photographs intact, including the backgrounds and framing.
The landing collage and gallery apply frames, tape, shadows and angles in CSS.
Never send these photographs through the menu sheet cutout job. Register each
photo in `cake-photos.json` with the original dimensions, descriptive alt text,
a stable ID and a customer-facing design name. Check the first three entries
together in the landing collage.

## New products and artwork

- Prefer individual transparent product images with the subject centred and
  a consistent ground line. Check them on light and dark backgrounds.
- For sheet art, keep equal cell dimensions and match the column and row map
  to the catalogue IDs. The sticker outline colour should match
  `counter.stickerOutline` in `config.ts`.
- Measure empty space below each shelf product with
  `node scripts/images/measure-image-padding.mjs public/images/products`.
  Set the resulting `baseInset` in the image descriptor. Current sticker and
  cutout insets are 0.8% and 2.9% respectively.
- For additional scrapbook photos, configure responsive jobs and reference
  the generated widths in the product's primary and detail images. The number
  of gallery images can differ by product.
- Shared navigation art, ingredients and shelf WebPs live under
  `assets/shared/{categories,decorations,shelf}/`. The `shared-art` job copies
  its explicit file list. Register new artwork in `src/clients/shared/decorations.ts`.
  Vite imports SVG textures from `assets/shared/textures/` separately.

## Verification

Run `npm run images` after changing artwork. Generated files go to
`public/images/` and the manifest goes to `.image-cache/manifest.json`.
Use `npm run images:qa` to regenerate review sheets and check cutout edges.
See `scripts/images/cutout-review.json` for the current review record.
Inspect the gallery, mobile collage, shelf baseline, zoomed photos and social
crop before releasing. See [client onboarding](CLIENT_ONBOARDING.md) for
catalogue and presentation options.
