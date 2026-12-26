# Client onboarding: the counter and catalogue

How to set up "At the counter" (category buttons, the shelf and the floating ingredients) for a
new bakery. Every change below is a data change. No component, CSS or category-specific code is
edited. After each change, run `npm run dev`. Configuration problems show in the browser console
during development, and the unit tests check the default configuration.

The files for a bakery `<id>` are:

| File | What it holds |
|---|---|
| `src/clients/<id>/config.ts` | Name, location, demo mode, ordering, feature flags and `counter` (presentation, outline, shelf) |
| `src/clients/<id>/content.ts` and `theme.ts` | Storefront copy and visual tokens |
| `src/clients/<id>/custom-cakes.ts` and `cake-photos.json` | Form settings and gallery designs |
| `src/clients/<id>/whatsapp.ts` | Public phone number and channel switch |
| `src/clients/<id>/catalogue.ts` | `categories` and `products` |
| `src/clients/<id>/images.config.mjs` | Image pipeline jobs for this bakery only |
| `src/clients/<id>/index.ts` | Re-exports `bakery` and `catalogue` |
| `assets/clients/<id>/…` | Original images (never served) |
| `public/images/…` | Generated images (do not edit, rebuilt by `npm run images`) |

To select a bakery at build time:

```powershell
$env:VITE_BAKERY_ID='little-crumb'; npm run build
```

(`VITE_BAKERY_ID=little-crumb npm run build` in a POSIX shell. `BAKERY` also works.)
Register the folder in `src/clients/registry.ts`. Switching bakery clears and regenerates
`public/images`, so one build never contains another bakery's images.

---

## 1. Categories

```ts
{
  id: 'cakes',                 // unique, lower-case kebab-case; never shown
  label: 'Cakes',              // button text; long names wrap to two lines
  displayOrder: 1,             // ascending; ties sort by label
  enabled: true,               // optional; false hides it and its products
  description: 'Slices and whole cakes, baked to order.', // optional, under the buttons
  image: categoryArt('cakes'), // optional; without it the button shows the label only
  background: '#FFF6E5',       // optional tint behind the shelf; must keep 4.5:1 with espresso text
  decorations: [ … ],          // optional, see §4
  defaultProductId: 'cherry-kiss', // optional: centred first when the category opens
}
```

- **Add a category:** add an entry and give at least one product its `categoryId`. A category
  with no available products is hidden automatically.
- **Hide one temporarily:** set `enabled: false`. Its products disappear too.
- **Reorder:** change `displayOrder`. The array order does not matter.
- **Default category on page load:** `counter.defaultCategoryId` in `config.ts`, or the first
  category in display order if that is not set or the category is hidden.
- **Many categories:** the row scrolls sideways, with arrows on desktop when it overflows. At
  `counter.allCategoriesFrom` categories (8 in the demo), an "All categories" picker also appears.
- **One category:** the buttons are hidden and the products show directly.
- **No categories:** the whole counter, the header's Menu link and the hero's menu button are
  hidden, so no link points at a missing section.

The validator reports duplicate ids (the first one wins), products in unknown categories, a
`defaultProductId` from another category, and low-contrast backgrounds.

### Category images

These are used in the navigation only and are never shown on the shelf. Supply a transparent
illustration or cutout of one representative item. A 320 × 320 WebP with alpha, with the subject
bottom-aligned, is enough for 160 px buttons on 2× screens. List it in `images.config.mjs` (a
`copy` job for finished WebPs, or a `responsive` job for larger originals) and point `image` at
it:

```ts
image: { kind: 'url', src: asset('images/<id>/categories/pies.webp'), width: 320, height: 320, alt: '', transparent: true }
```

Keep `alt: ''`, because the button's label already names the category.

## 2. Products

```ts
{
  id: 'cherry-kiss',
  categoryId: 'cakes',
  name: 'Cherry Kiss',
  description: 'Vanilla sponge, cherry compote and piped cream.',
  images: {
    sticker: …,   // optional: transparent image with a baked outline (shelf default)
    cutout: …,    // optional: transparent image without an outline
    primary: …,   // main scrapbook photograph, optional when a cutout exists
    details: [],  // optional extra photographs
  },
  presentation: 'framed', // optional per-product override: 'sticker' | 'cutout' | 'framed'
  display: { scale: 0.92, offsetY: -2 }, // optional optical tweaks on the shelf
  variants: [
    { id: '500g', label: '500 g', price: rupees(850), unit: '500 g' },
    { id: '1kg', label: '1 kg', price: rupees(1600), unit: '1 kg' },
  ],
  …
}
```

- **Price line:** shows the cheapest variant and its label, for example "From ₹850 · 500 g".
  "From" appears only when variants have different prices.
- **Order on the shelf:** follows the `products` array. The category's `defaultProductId` is
  centred first. Each visitor's last product per category is remembered in memory only, never
  stored.
- **Any count works:** 1 product is centred with no arrows, 2 sit side by side and clamp at the
  ends, and 3 or more turn in a circle. Products are never duplicated to fill the stand.
- **Unavailable items:** `available: false` hides the product.

### Presentation modes

| Mode | Looks like | Needs |
|---|---|---|
| `sticker` (demo default) | Die-cut sticker with a warm ivory outline | `images.sticker`, or `images.cutout` (an outline is then drawn in CSS) |
| `cutout` | The subject alone on the tint, with a contact shadow | `images.cutout` |
| `framed` | A paper print of the original photo | `images.primary`, falling back to the cutout |

The bakery default is `counter.presentation`, and a product can override it with
`presentation`. If the image a mode needs is missing, the product falls back to `framed`, so a
photo-only catalogue works unchanged.

Outline: `counter.stickerOutline = { color: '#FFF6E4', widthPx: 6 }`. This is the CSS outline
for cutouts without a baked sticker. Baked outlines come from the pipeline (§5) and use the same
colour.

### Manual transparent images

If the baker or a designer supplies a clean transparent PNG or WebP, use it as `images.cutout`
(and `images.sticker` if it already has an outline) with `transparent: true`. The pipeline copies
or resizes it and never runs background removal on it.

### Standing on the shelf (grounding)

Products stand on the board by their **visible** bottom edge, on a soft contact shadow that is
strongest at the centre and lighter on the sides.

1. **Check the transparent padding first.** Run
   `node scripts/images/measure-image-padding.mjs public/images/products` (or any folder). It prints,
   for each transparent image, the empty share above, below (`baseInset`), left and right of the
   visible product. Nothing is changed.
2. **Set `baseInset` on the image** when there is empty space below the base, e.g.
   `{ kind: 'url', src: …, width: 800, height: 800, transparent: true, baseInset: 0.04 }`. The shelf
   moves the image down by that much, so it sits on the board rather than hovering above it.
   The demo's pipeline outputs leave 0.8 % (stickers) and 2.9 % (cutouts), already set in
   `src/clients/shared/assets.ts`. Images of any size or shape work; landscape images are
   handled too.
3. **Optional per-product adjustments**, only where an item still looks wrong:

```ts
display: {
  scale: 0.92,         // 0.5–1.5: optical size against the others
  offsetY: -2,         // −25–25 % of the box; negative moves it up
  shadowWidth: 0.45,   // 0.3–0.9 of the box: narrower for a tall glass, wider for a tart
  shadowStrength: 0.8, // 0–1.5: lighter for a pale product, stronger for a heavy one
}
```

Products should sit on the shelf line, and centred items should read at a similar visual size.
Avoid adding drop shadows to the images themselves: the shelf draws the contact shadow.

## 3. The shelf

```ts
counter: {
  shelf: { mode: 'shelf', image: walnutShelf.image, baseline: walnutShelf.baseline },
}
```

- **Replace the board:** supply a wide transparent image with the plank in the middle and
  transparent space above and below it. Set `baseline` to the fraction of the image height where
  products should rest. For the walnut board this is `0.49`, the plank's top surface. The image is
  absolutely positioned and keeps its aspect ratio, and its transparent padding adds no height.
- **Built-in board:** leave out `image` to use the lightweight SVG oak plank.
- **No board:** `mode: 'floating'` shows products with their contact shadows only.

How the stand behaves needs no configuration; it follows the number of products:

| Products | Behaviour |
|---|---|
| 1 | centred, no arrows, no drag, no View all |
| 2 | side by side, no wrapping; the arrows stop at the ends |
| 3 | a full turn: the product leaving one side passes behind the centre and comes out on the other |
| 4+ | the centre and two sides are shown; the others wait unseen at the back of the ring and turn in from behind |

The board never moves. A turn takes 700 ms, all products moving together; repeated clicks,
drags and key presses continue the turn smoothly from wherever it is. **View all** shows every
product of the category in a centred gallery (two columns on phones); picking one opens the same
product detail as the shelf, and returning puts that product in the centre and the page back
where it was.

### Product scrapbook

Use the active bakery's own responsive image jobs. Keep the shelf sticker separate.
Supply a descriptive alt for each photograph. The first four photos appear as prints,
and zoom includes every entry in order. With no photographs the cutout is used.
An optional short annotation for photo 1 labels the first detail on larger screens.

The first variant opens selected. Each variant is a complete purchasable option
with its own label, unit and integer price in paise. Set `variantLabel` to a group
name such as "Weight". A variant can override the product's `eggless` setting.
Use `yes` or `on-request` for a recipe choice at the same price. For different
prices, list complete combinations as variants and set each to `always` or `no`.
Configure `quantity` with positive integers for min, max and step.

Omit `leadTimeHours` when unknown. To offer a short message, set
`personalisation: { label: 'Inscription', maxLength: 40 }`.
Edit labels under `copy.counter.scrapbook` and message wording under `copy.enquiry`.
Choose `catalogue-only` to hide enquiry controls. In `whatsapp-enquiry` mode,
leave `contact.whatsappDigits` empty for a copy-only review.

## 4. Floating decorations

```ts
decorations: [
  place(ingredients.coffeeBean, -38, -30, 0.11, -28, true), // image, x, y, size, rotate, mobile
  place(ingredients.coffeeBean, 36, -34, 0.1, 38),
]
```

- `x` and `y` are percentages from the centre of the shelf area (−50 to 50). Keep them clear of
  the centre product (|x| > 28 is a safe start), the arrows and the text below.
- `size` is a share of the product box (up to 0.4, about 0.08–0.14 looks right).
- Use 2–4 per category. One image can be reused with different rotations, as the demo does
  with coffee beans.
- `mobile: true` marks the ones to keep on phones. At most the first two marked are shown there.
- Each ingredient in `src/clients/shared/decorations.ts` carries a fitting idle motion, and a
  placement can override it as the seventh argument of `place()`:

  | `motion` | Feel | Demo use |
  |---|---|---|
  | `drift` | a small wandering loop (two loops of different lengths) | coffee beans |
  | `sway` | a slow rock from the base | wheat |
  | `swing` | a small pendulum from the top | cherries |
  | `float` | a gentle bob with a slight rock (the default) | chocolate, vanilla |
  | `none` | still | |

- Every decoration moves 4–8 px (or a few degrees) over 4–6 s, with its own duration and phase,
  so nothing moves in step. They turn in after the products when a category is chosen, leave
  with a quicker stagger, pause while the shelf is offscreen, and stand still under reduced
  motion. Products themselves never move while idle.
- Decorations are `aria-hidden` and ignore pointer input. A category without decorations simply
  shows the shelf and products; nothing else depends on them.
- To add a new ingredient: put its transparent image in the pack folder, list it in the
  bakery's `images.config.mjs` (a `copy` job), and add it to `ingredients` with a motion.

## 4a. Counter wording

All counter labels live in `copy.counter` in the bakery file and can be changed per client:

| Key | Demo | Notes |
|---|---|---|
| `openScrapbook` | Open scrapbook | the main button, with a small book icon |
| `viewAll` | View all {categoryLower} | becomes "View all cakes", "View all beverages"; use `{category}` to keep the label's own capitals |
| `viewAllHeading` | All {category} | the gallery heading |
| `hideAll` | Back to the shelf | shown above the gallery, and again below it for five or more products |
| `showProduct` / `openProduct` | Show {name} / Open {name} | accessible names of the side and centre products |

## 5. Images and the pipeline

Each bakery's `images.config.mjs` exports `jobs` (and `OUTPUT_DIR`, plus `IMAGE_SET` if it
shares another bakery's images). The job types are:

| Type | Use |
|---|---|
| `responsive` | One original resized into WebP widths, plus an optional JPEG fallback |
| `crop` | Fixed crops of one original, for example quadrants of a gallery sheet |
| `sheet` | A contact sheet split into per-product crops, with optional cutouts and stickers |
| `copy` | Finished files copied unchanged, for example transparent art packs, with no background removal or outline |

```powershell
npm run images            # incremental
npm run images -- --force # rebuild everything
npm run images:qa         # cutout review sheets in review/cutouts/
```

Only files listed in jobs are copied to `public/images`, so unused art is never bundled.
Reference mockups (`reference/`) are never part of a build.

Background removal is only for simple product photos on plain light backgrounds. Never apply it
to complex photographs (busy tables, hands, packaging). Use `framed` for those instead. Review
each cutout sheet before turning stickers on: soft white shadows under plates or cups can leave
a pale fringe on bare cutouts, while the sticker outline hides it.

What to ask each baker for is listed in `ASSET_REQUIREMENTS.md` §4.

## 6. Testing a configuration

```powershell
npm run typecheck; npm run lint; npm run build; npm test
```

The browser tests also build `src/clients/test-fixtures`, which renders the same components
with alternative catalogues. Open them while `npm run dev` runs with
`$env:VITE_BAKERY_ID='test-fixtures'`:

- `?fixture=empty`: no categories
- `?fixture=one`: one category, no selector
- `?fixture=two`: two categories (1 and 2 products), custom cakes off
- `?fixture=twelve`: 12 visible categories, plus a disabled and an empty one, "Sandwiches", a long name, and categories without images or tints
- `?fixture=many`: 11 products, framed and manual-transparent items, a long name, varied units

## 7. Moving to an API later

Components read the catalogue only through `CatalogueRepository`
(`src/services/catalogue/catalogueRepository.ts`): `categories()`, `productsIn()`,
`allProducts()`, `product()` and `category()`. A REST-backed repository can return the same
`Category` and `Product` shapes (image URLs as `{ kind: 'url', … }`) without changing the UI.
Validate responses with `validateConfig` before rendering.

## 8. Before launch

Replace every invented name, price, description and photo. Confirm image rights, actual prices,
dietary information and turnaround with the owner. Keep `demo: true` (the visible "Fictional
demo" label) until then. Leave `contact.whatsappDigits` empty for demos.

## 9. Custom cake enquiries

In the active client's config.ts, enable features.customCakes and supply customCake from `custom-cakes.ts`.
Switch the flag off to hide all entry points. Set customCake.galleryEnabled to false
or designs to [] to keep the form without inspiration photos. Set customisable
to true on individual catalogue products for the scrapbook action.

- Configure occasions, flavours and sizes with unique id and label pairs.
  The form supplies Other and undecided choices. Reserve the ids other and unsure.
- Set eggPreference to true for a choice or egglessOnly to true for a fixed recipe.
- Set fulfilment.pickup and fulfilment.delivery independently. Enable at least one.
- Set leadTimeDays, orderCutoffHour, closedWeekdays, closedDates and maxAdvanceDays
  under customCake. The calendar uses bakery.timeZone.
- For live enquiries follow section 10. Leave the number empty to preview and copy only.
  No draft survives a reload. Start over clears the open draft.

### Design photos

Butter & Bloom uses six PNG originals in `assets/clients/butter-bloom/custom-cakes/`. Edit src/clients/butter-bloom/cake-photos.json. Inspect each
photo, enter its exact filename, natural width and height, stable unique id,
design name and descriptive alt, then enable its row. Run npm run images.
Remove a row or set enabled to false to retire a design. Keep existing ids stable
for enquiries. The first three enabled photos appear in the landing collage.

For a different bakery, give its image jobs a separate source and output directory
and use its own designs array. Each CakeDesign has id, name and image, with optional
enabled, startingPrice (integer paise), publicUrl (verified public HTTPS page)
and collageDetails (additional images of that same design). Never copy the demo
fallback to another bakery. The first three available images form the collage.

## 10. Enable WhatsApp Click to Chat

Edit `src/clients/<id>/whatsapp.ts` and `config.ts`. For Butter & Bloom the number lives in
`src/clients/butter-bloom/whatsapp.ts`. The config spreads these fields into `bakery.contact`.
Never reuse a previous client's number. This value is public in the static bundle.

1. In `config.ts`, set `name` to the bakery's display name. The greeting uses this name.
2. Set `whatsapp.whatsappEnabled` in `whatsapp.ts` to `true` and `ordering.mode` in `config.ts` to
   `'whatsapp-enquiry'`.
3. In `whatsapp.ts`, set `whatsapp.whatsappDigits` to a quoted string containing the verified
   WhatsApp number with country code, 8 to 15 digits in total. Omit the plus
   sign, international dial-out prefix, national trunk prefix and punctuation.
   For a ten-digit Indian mobile number, prepend 91 to those ten digits.
4. In `config.ts`, keep `demo: true` for copy-only previews, even with a valid number.
   Set `demo: false` only when the bakery is ready to accept real conversations.
5. Run `npm run dev` and check the scrapbook, cake enquiry, story and footer.
   Verify the recipient before sending anything. Run `npm run build` and
   publish the rebuilt static files for changes to reach the live site.

An empty or invalid number leaves preview and copy available. Setting
`contact.whatsappEnabled: false` or choosing `catalogue-only` hides WhatsApp
actions. Custom cake drafts can still be copied when the cake feature is on.
The general greeting uses `copy.enquiry.greeting` and `copy.enquiry.generalIntro`.
The website never sends a message automatically or confirms an order.
