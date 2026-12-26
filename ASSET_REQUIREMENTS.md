# Butter & Bloom — Asset Requirements

Status: **draft for review**. All current PNGs are generated demo images; every one must be replaced or rights-confirmed before a real client launch.

---

## 1. Audit of supplied files

| File | Size | Contents | Verdict |
|---|---|---|---|
| `assets/shop.png` | 1536 × 1024, RGB, 2.4 MB | Watercolour shop: striped terracotta awning, baker piping a cake, shelves, glass cloche cake, coffee cup, split croissant on a plate, oven with glowing window, olive sprig top-left. Off-white background close to cream. | **Hero.** Use as one flat image. No alpha, so it sits on cream with `mix-blend-mode: multiply` to lose its slightly different white. Must be converted to WebP (≈ 150–250 KB at 1536w). |
| `assets/menu.png` | 1619 × 971, RGB, 2.5 MB | 5 columns × 3 rows of product photos on white. Columns = categories, rows = items, zero-based, as in `menu.js`. Cell ≈ 323.8 × 323.7 px (not an integer grid). | **Product images.** No transparency, so the white must be removed to make sticker cutouts (see §3). Resolution per item (~320 px) is enough for the shelf on mobile and borderline at 1440 desktop centre (~420 px CSS × 2 DPR = 840 px needed). |
| `assets/cherry.png` | 1254 × 1254, RGB, 2.5 MB | 2 × 2 quadrants (627 px each): 0 whole cake on stand, 1 piping close-up, 2 slice with fork, 3 overhead. Cream buttercream with cherries. | **Cherry Kiss gallery.** Quadrant 0 primary, 1–3 details. Note: the shelf cutout for Cherry Kiss (menu.png 0,0) is a *slice* of a layered cherry cake, while the gallery is a *whole* cake. Acceptable for demo; flagged for the client brief. |
| `reference/desktop.png` | 1536 × 1024 | Approved desktop composition and palette. | Reference only. **Never** copied into the app's source or the build. |
| `reference/scrapbook.png` | 1536 × 1024 | Three mobile screens: hero, cake shelf, scrapbook detail. Pink/gingham/florals. | Layout reference only. Pink is replaced by the approved palette. |
| `reference/custom.png` | 1536 × 1024 | Three mobile wizard steps: occasion cards, cake options, order ticket. | Layout reference only. |

### Coordinates measured on `shop.png` (as % of image width / height)

| Feature | x | y | Overlay |
|---|---|---|---|
| Split croissant (pull-apart point) | ≈ 42% | ≈ 74% (steam origin ≈ 68%) | Two SVG steam wisps |
| Coffee cup surface | ≈ 22.5% | ≈ 72% | One smaller wisp |
| Oven window | ≈ 82% | ≈ 53% | Optional warm glow |
| Awning | top 5–25% | — | Stays still (single flat image) |

Overlays are positioned in a box that has the image's exact aspect ratio (3:2), so they stay aligned at every width.

### Assets in `desktop.png` that do **not** exist as files
- The five **watercolour category illustrations** (cake on stand, latte cup, croissant, two cookies, stacked brownies).
- The illustrated cake in `custom.png` step 2 and the four **occasion illustrations** in step 1.

They are listed as missing assets below. Until supplied, the build uses the photographic cutouts from `menu.png` and lightweight SVG line drawings.

---

## 2. What the build pipeline will generate from the supplied files

Script: `scripts/build-images.mjs` (Node + `sharp`). Originals are copied (not moved) to `assets-src/`; outputs go to `public/images/`. Reference images are never read by the script.

| Output | From | Method | Expected path |
|---|---|---|---|
| Hero WebP at 640, 960, 1280, 1536 w | `shop.png` | Resize, WebP q≈80 | `public/images/hero/shop-{w}.webp` |
| Hero fallback | `shop.png` | 1280w JPEG q≈82 (for very old WebViews) | `public/images/hero/shop-1280.jpg` |
| OG / share image 1200 × 630 | `shop.png` | Centre-crop | `public/images/og/butter-bloom.jpg` |
| 15 product cutouts, 320 & 640 w | `menu.png` | Slice by float grid with 2% inset; flood-fill near-white from the borders to alpha; 1 px feather; bake a 7 px white outline by dilating alpha; trim; pad to square | `public/images/products/{productId}-{w}.webp` |
| 15 framed fallbacks | `menu.png` | Slice, no cutout (white kept) | `public/images/products/{productId}-framed-{w}.webp` |
| 4 Cherry Kiss gallery images, 480 & 960 w | `cherry.png` | Quadrant slice | `public/images/gallery/cherry-kiss-{0..3}-{w}.webp` |
| Baker portrait (interim) | `shop.png` | Crop of the illustrated baker (≈ x 52–80%, y 15–70%) | `public/images/story/baker-illustration-{w}.webp` |
| Image manifest | all | `width`, `height`, `srcset`, dominant colour (for placeholder background) | `src/bakeries/butter-bloom/images.generated.json` |

Sprite mode is still supported: the catalogue can point at `menu.png` with `{ sheet, col, row, cols: 5, rows: 3 }` and render via CSS `background-position` (`col × 25%`, `row × 50%`, `background-size: 500% 300%`), matching `menu.js`. The demo will use the sliced files by default and keep one sprite-mode product in tests.

**Quality risk:** automatic cutouts from white backgrounds can eat into white cups, whipped cream and the cappuccino saucer. Every generated cutout gets a visual check; any that fail use the framed fallback. Proper transparent cutouts (§3, asset P-01) are the real fix.

---

### 2.1 Pipeline status (implemented in Phase 0, 20 Dec 2026)

| Output | Result |
|---|---|
| Hero | `shop-{480,768,1024,1280,1536}.webp` (31–216 KB) + `shop-1280.jpg`. Paper colour (253,245,229) remapped to cream #FFF8E9 by a per-channel gain of ≤ 1.7%, so no blend mode is needed. |
| OG image | `og/butter-bloom.jpg`, 1200 × 630 crop, no upscaling |
| Product sheet | Subjects are **located** on the sheet, not cut on the nominal 5 × 3 grid: several items cross the grid lines (e.g. Cherry Kiss reaches into the Midnight Fudge cell). Each product is cropped to a uniform 356 px square (`{id}.webp`, framed) so relative scale is consistent, and a 378 px transparent die-cut (`{id}-cutout.webp`, 8 px white outline baked in). |
| Cutout review | All 15 cutouts inspected on cream and espresso (`review/cutouts/`) and **accepted** (`scripts/cutout-review.json`). White frosting, whipped cream, marshmallows, cream saucers and cup handles are preserved; enclosed cup-handle holes are cleared. Croissants and cookies keep a faint cast shadow at the base, which reads as part of the sticker. |
| Gallery | `gallery/cherry-kiss-{1..4}-{480,627}.webp` (quadrant 627 px is the ceiling — not upscaled) |

**Resolution limit — better originals needed (P-01, P-02):** the product sheet gives only ~320 px per item. The cutouts are sharp on phones at shelf size, but a desktop shelf centre item (~380 CSS px at 2× DPR ≈ 760 px) will look soft. Request ≥ 1600 px originals per product before client launch. The Cherry Kiss gallery tops out at 627 px, which limits gallery zoom.

## 3. Missing assets

Priority: **P1** = needed for a convincing demo · **P2** = upgrade · **P3** = per client.

### C-01 — Category illustrations (×5) · ✅ supplied (Phase 3 pack)

> **Status (Phase 3):** delivered in `assets-src/shared/phase-3/categories/`
> as 320 × 320 WebP with alpha (cup and saucer, stacked brownies, cherry cake on a stand,
> two cookies, croissant). They are copied unchanged by the `phase-3-pack` job and used in
> the category buttons only. 320 px covers the 124–164 px buttons at 2×. Supply 640 px
> masters if the buttons ever grow. The original brief is kept below for future clients.

| Field | Value |
|---|---|
| Names | `category-cakes`, `category-beverages`, `category-croissants`, `category-cookies`, `category-brownies` |
| Location | Category buttons under "At the counter" |
| Dimensions | 800 × 800 px artboard, subject ≈ 80% width, centred, bottom-aligned on a shared baseline |
| Transparency | **Required** |
| Format | Master: PNG-24 with alpha. Delivered: WebP with alpha at 192 and 384 px |
| Expected path | `assets-src/categories/{categoryId}.png` |
| Interim | Photographic cutout of row 0 of `menu.png` for each column |

Prompt (one per item, swap the subject):
> Single hand-painted watercolour illustration of **[a round vanilla layer cake on a cream pedestal cake stand, piped cream swags and three glossy cherries on top]**, vintage European bakery storybook style matching a soft gouache-and-watercolour shop illustration, warm palette of cream #FFF8E9, espresso brown #482414, burgundy #84241C and terracotta #BD6947 with muted sage #CDD3B5 accents, gentle pencil outline, soft paper texture inside the subject only, three-quarter front view at slight high angle, soft contact shadow directly beneath, isolated on a fully transparent background, no text, no border, no extra props, no flowers, no pink, centred with generous empty margin.

Subjects: cake as above · *a cream ceramic cappuccino cup and saucer with a leaf latte-art and a small sage leaf motif on the cup* · *a single golden laminated butter croissant* · *two overlapping chocolate-chip cookies* · *two stacked fudge brownies with walnut pieces*.

### P-01 — Transparent product cutouts (×15, and per client product) · P1

| Field | Value |
|---|---|
| Location | Product shelf, View all grid, scrapbook thumbnail |
| Dimensions | 1600 × 1600 px, subject fills ≈ 78% of the shorter side, 10% clear margin all round |
| Transparency | **Required**, clean anti-aliased edge, no white halo |
| Format | Master PNG-24; delivered WebP with alpha 320 / 640 / 960 w |
| Expected path | `assets-src/products/{productId}.png` |
| Interim | Auto-cutout from `menu.png` (see §2) |

Prompt:
> Professional studio food photograph of **[a slice of vanilla sponge layer cake with cherry compote between the layers, piped whipped cream and two fresh cherries with stems on top]**, three-quarter view at 30° elevation, soft diffused window light from the upper left, natural true-to-life colour and texture, crisp focus across the whole item, isolated on a fully transparent background with no shadow, no props, no plate, no text, subject centred with clear space around every edge.

Real-client equivalent: one well-lit full product photo on a plain light background with space round the edges (CLAUDE.md). The pipeline cuts it out.

### P-02 — Product detail photographs (up to 3 per product) · P1 for featured items, P3 otherwise

| Field | Value |
|---|---|
| Location | Scrapbook polaroids |
| Dimensions | 1600 × 1600 (1:1) or 1600 × 2000 (4:5); originals of any phone aspect accepted |
| Transparency | No |
| Format | Master JPEG/PNG; delivered WebP 480 / 960 w, lazy-loaded |
| Expected path | `assets-src/gallery/{productId}-{1..3}.jpg` |
| Interim | Only Cherry Kiss has a gallery (`cherry.png`). Other products show one framed photo and the gallery collapses gracefully. |

Prompt (detail / slice / overhead):
> Natural-light lifestyle food photograph of **[product]** on a warm wooden table with a lace doily and a vintage cream porcelain plate, late-morning window light, shallow depth of field, warm but true colours, **[close-up of the piping texture | a cut slice showing the inside layers with a fork | straight overhead view of the whole item]**, no people, no text, no logos, no pink props.

### H-01 — Hero layers (optional) · P3

Only needed if the awning or baker should move. CLAUDE.md says keep the awning still while the shop is one image, so this is **not** required for the MVP.

| Layer | Size | Alpha | Path |
|---|---|---|---|
| Background interior | 1536 × 1024 | No | `assets-src/hero/layers/interior.png` |
| Awning | 1536 × 340 | Yes | `assets-src/hero/layers/awning.png` |
| Counter + foreground food | 1536 × 420 | Yes | `assets-src/hero/layers/counter.png` |
| Oven window glow mask | 220 × 180 | Yes (soft white) | `assets-src/hero/layers/oven-glow.png` |

Prompt: *"Same watercolour bakery shop illustration, separated into layers: [awning only] on a transparent background, identical framing and pixel registration to the 1536 × 1024 original."* (Best done by the original illustrator; generated layers rarely register exactly.)

### H-02 — Mobile hero crop (optional) · P2

The wide 3:2 shop is small at 360px. A tighter portrait-ish crop (4:3, centred on baker + croissant) may read better. Can be derived from `shop.png` by the script; only needs new art if the crop loses the awning. Path: `public/images/hero/shop-mobile-{w}.webp`.

### W-01 — Occasion illustrations (×4, configurable) · P2

| Field | Value |
|---|---|
| Names | `occasion-birthday`, `occasion-anniversary`, `occasion-wedding`, `occasion-just-because` |
| Location | Cake wizard step 1 radio cards |
| Dimensions | 480 × 480 artboard |
| Transparency | Required |
| Format | PNG master → WebP 160 / 320 |
| Path | `assets-src/occasions/{occasionId}.png` |
| Interim | Lucide icon (`Cake`, `Heart`, `Gem`, `Gift`) in a sage circle — text label always present |

Prompt:
> Small watercolour vignette of **[a cupcake with one lit candle | two interlocked gold rings with a ribbon | a three-tier white wedding cake on a stand | a small hand-tied bouquet with a paper tag]**, same vintage bakery watercolour style and restrained palette (cream, espresso, burgundy, terracotta, muted sage), no pink, minimal leaves, transparent background, no text.

### W-02 — Custom cake preview · P2

| Field | Value |
|---|---|
| Location | Wizard step 2, beside options |
| Interim (planned for MVP) | Inline SVG line drawing that changes with shape (round / heart / square) and tier count, filled with a flavour-tinted wash. Lightweight and genuinely interactive. |
| Optional art | Watercolour cake per shape, 900 × 900, transparent, `assets-src/cake-preview/{shape}.png` |

### S-01 — Baker portrait · P3 (per client)

| Field | Value |
|---|---|
| Location | Meet your baker |
| Dimensions | 1200 × 1500 (4:5) |
| Transparency | No |
| Format | JPEG → WebP 480 / 960 |
| Path | `assets-src/story/baker.jpg` |
| Interim | Crop of the illustrated baker from `shop.png` (clearly an illustration, not a fake person) |

Client brief: a natural photo of the baker at work, consent recorded.

### G-01 — Previous orders gallery · P3

6–12 real photos, any aspect, ≥ 1200 px long edge. Path `assets-src/orders/{n}.jpg`. **Section is hidden until real photos exist** — no generated "past orders".

### T-01 — Testimonials · P3

Text only, genuine and attributable with permission. **Section hidden in the demo** — no invented reviews.

### B-01 — Logo / favicon · P2

| Asset | Size | Alpha | Format | Path |
|---|---|---|---|---|
| Wordmark (optional; text wordmark is the default) | vector | Yes | SVG | `public/brand/wordmark.svg` |
| Favicon monogram "B&B" in burgundy on cream | vector + 180/192/512 | Yes | SVG + PNG | `public/favicon.svg`, `public/icons/icon-{n}.png` |

I can draw the monogram favicon as SVG during build; a professional wordmark is a client item.

### O-01 — Hand-drawn ornaments (Phase 2.5 status) · P2

The homepage now uses a small set of inline SVG line-art ornaments drawn in code
(`src/components/ornaments/Ornaments.tsx`), all `currentColor` and decorative:
croissant and wheat brand marks, the hand-drawn headline underline, the signature heart, the
marquee blossom, and the "Baked with love" circular seal. They are deliberately simple. For a
client launch, an illustrator's versions would lift the craft noticeably:

| Asset | Size | Alpha | Format | Path | Notes |
|---|---|---|---|---|---|
| Brand mark (croissant or wheat, client choice) | vector, legible at 24 px | Yes | SVG, single colour | `public/brand/mark.svg` | Ink-pen line weight matching the shop illustration; must read as a croissant at 24 px (the coded version is near that limit) |
| Bakery seal / stamp | vector, 120 × 120 viewBox | Yes | SVG, single colour | `public/brand/seal.svg` | Ring text set by the illustrator, slight ink-press irregularity, centre motif |
| Vanilla flower sprig | vector or 800 px PNG | Yes | SVG preferred | `public/ornaments/vanilla.svg` | Botanical line art for a future section divider; not used yet |
| Marquee separators (×3) | vector, 20 × 20 | Yes | SVG | `public/ornaments/sep-{n}.svg` | Blossom, croissant, wheat in one hand |
| Paper texture tile | 512 × 512, seamless | No | WebP, < 40 KB | `public/textures/paper.webp` | Optional replacement for the SVG noise grain (now 3.2 % opacity) |

### C-01a — Category preview (superseded in Phase 3)

The Phase 2.5 rail used row-0 sticker cutouts from `menu.png`. Phase 3 replaces them with
the C-01 illustrations. The thin-sticker output that served the rail is no longer generated.

### B-02 — WhatsApp and Instagram marks · P1

Small monochrome SVGs following each brand's published usage guidelines, `currentColor`, 24 × 24. Path `src/components/ui/icons/`. Fallback: Lucide `MessageCircle` / `AtSign` with the service name in text.

---

## 3a. Phase 3 status: counter, shelf and decorations

| Item | Status | File(s) | Notes |
|---|---|---|---|
| Category illustrations | ✅ Supplied | `assets-src/shared/phase-3/categories/*.webp` | Navigation only |
| Floating ingredients | ✅ Supplied | `…/decorations/{cherries,vanilla,coffee-bean,wheat,chocolate}.webp` (180 × 180, alpha) | 2–4 per category, at most 2 on phones |
| Walnut shelf | ✅ Supplied | `…/shelf/walnut.webp` (1800 × 600, alpha, plank rows ≈ 215–382) | Product baseline at 49 % of height |
| Shelf product stickers | ⚠ Interim | `public/images/products/*-sticker.webp` (380 px, generated from `menu.png`) | Sharp enough at the 250–340 px shelf box on 1× screens, soft at 2×. Needs P-01 originals |
| Bare cutouts (`cutout` mode) | ⚠ Interim | `*-cutout.webp` | A faint light fringe remains where the source photos had soft white shadows (Midnight Fudge base, Cappuccino saucer, Iced Latte foot). Sticker mode hides it, so it stays the default |

### Phase 3.5: grounding and motion (no new assets needed)

- **Base padding measured.** Every interim sticker leaves 0.8 % of its height empty below the visible base, and every cutout 2.9 % (the outline's room), so they already share one baseline. These values are recorded as `baseInset` on the images, and the shelf compensates for them. For new or client images, run `node scripts/measure-image-padding.mjs <folder>` and set `baseInset` per image. No re-export is needed.
- **No baked shadows.** The shelf now draws its own contact shadows under each product. New originals (P-01a) and client cutouts should therefore have **no cast shadow** in the image itself; a baked shadow would double up and make the product look as if it floats.
- **Narrow items** (tall glasses, bottles) look best with `display.shadowWidth` around 0.45. This is a configuration value, not an asset.
- **Decoration motion** is set per ingredient in configuration (`drift`, `sway`, `swing`, `float`). New D-02 decorations need only the image.

### Remaining Phase 3 assets

#### P-01a — High-resolution product originals (×15) · P1

| Field | Value |
|---|---|
| Purpose | Shelf (centre item up to 340 CSS px, so 680 px at 2×), View all, preview |
| Dimensions | ≥ 1600 × 1600 px, subject ≈ 78 % of the short side, 10 % clear margin, bottom of item fully visible |
| Transparency | Preferred (then pipeline `copy`/`responsive` with no background removal); otherwise plain light background for auto-cutout |
| Format | PNG-24 with alpha, or high-quality JPEG on plain background |
| Destination | `assets-src/butter-bloom/products/{productId}.png` |
| Prompt | Use P-01. Add: *"no cast shadow on the background, no white plate rim touching the edge"* to avoid the fringe above |

#### D-02 — Extra decorations (optional) · P3

| Field | Value |
|---|---|
| Purpose | More variety: a flake of croissant pastry, a lemon slice for citrus items, a sugar crystal cluster |
| Dimensions | 180 × 180 px artboard, subject ≈ 70 %, centred |
| Transparency | Required |
| Format | WebP with alpha, matching the painterly style of the Phase 3 pack |
| Destination | `assets-src/shared/phase-3/decorations/{name}.webp`, added to the `phase-3-pack` job |
| Prompt | *"Single hand-painted gouache illustration of [a curled golden croissant pastry flake], warm vintage bakery storybook style matching the existing ingredient set, soft contact shading, isolated on a fully transparent background, no text, no border, centred."* |

## 4. Client photo requirements (send to each baker)

Per product:
1. **One hero shot** — whole item, well lit (daylight near a window, no flash), plain light background, item fully in frame with space round all edges, phone held level at about 30°.
2. **Up to two details** — texture close-up, decoration.
3. **One slice or overhead** view.

Plus: confirmation they own the photos, actual prices, sizes, eggless availability, dietary/allergen notes, and turnaround (lead time). Phone photos are fine — the pipeline will cut out the hero shot for the shelf and frame the rest as polaroids without filters that change how the food looks.

---

## 5. Placeholder policy

- No stock photos, no random internet images, no emoji as imagery.
- Missing product image → a paper-coloured square with the product name in display italic and a Lucide `CookingPot` line icon at 30% opacity. Layout and aspect ratio are unchanged, so swapping in the real image causes no shift.
- Missing optional section assets → section hidden.

## Phase 5 custom cakes

Butter & Bloom has six 895 × 1120 originals in assets-src/custome-cakes/ including cherry-bow.png and floral-dream.png.
Prefer upright 4:5 portraits at 1600 ? 2000 pixels or larger, with the entire cake
and original setting visible. Keep source files intact. File names can be changed
in cake-photos.json. The responsive jobs write WebP widths up to 320, 640, 960
and 1440 pixels under public/images/butter-bloom/custom-cakes/ without upscaling.
Do not bake in tape, shadows, rotations or borders. The CSS supplies these.
The current originals produce widths of 320, 640 and 895 pixels.
