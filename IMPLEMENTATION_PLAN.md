# Butter & Bloom — Implementation Plan

Status: **for review — no application code written yet.**
Companion docs: `DESIGN_SYSTEM.md`, `ASSET_REQUIREMENTS.md`.

> **Layout change (21 Dec 2026, at the owner's request):** the React app now lives at the top level of `C:\butter-bloom`, and the original concept (`index.html`, `app.js`, `menu.js`, `smoke.cjs`, `assets/`) moved unchanged into `prototype/`. Paths below that start with `storefront/` are now relative to the top level.

Target: a new `storefront/` React app. `index.html`, `app.js`, `menu.js`, `smoke.cjs`, `assets/` and `reference/` stay untouched.

---

## 1. Audit summary

### 1.1 Prototype (`index.html` + `app.js` + `menu.js`, ≈ 12 KB total)

Works as a concept and defines the journey. Things to keep and things to fix:

| Area | Prototype does | Production will |
|---|---|---|
| Data | Positional arrays `[col, label, unit, [[name, price, desc, row]]]`, prices in rupees | Typed config + catalogue, stable string IDs, integer **paise** |
| Rendering | `innerHTML` string building, inline `onclick` | React components; all text rendered as text (no `dangerouslySetInnerHTML`) |
| Shelf | 3 slots, translate/rotate/scale, wraps, touch-only swipe, 520ms CSS transition | Continuous drag along an arc (touch + mouse), 480ms snap, keyboard, 0/1/2/many handling, per-category memory |
| Detail | One `<dialog>` reused for everything; gallery only for Cherry Kiss | Dedicated scrapbook dialog with polaroids, options, quantity, zoom, prev/next, focus + scroll restore |
| Wizard | Selects only; drafts kept in `data` object (good); date `min` uses device timezone; locality toggled on change | Radio cards / chips, validation messages, lead time in the **bakery's** timezone, preserved drafts, editable preview |
| WhatsApp | Builds link only if `phone` set; preview shown first (good) | Same principle in a separate service; link built only on click; demo shows "nothing has been sent" |
| Motion | Steam as blurred CSS borders; dialog slide-in; reduced-motion kills all | SVG wisps, oven glow, headline stagger, shared-element-style transitions, tiered reduced-motion |
| Tests | `smoke.cjs`: opens file://, clicks tabs/arrows, scrapbook, Escape, wizard, prints message | Playwright test suite against the Vite server, multiple viewports and two bakery configs |

### 1.2 Visual references
- **desktop.png** (approved): cream page, espresso serif type, italic second line "*to yours.*", tracked eyebrow "HOME BAKERY · NOIDA", burgundy pill CTA in italic, outlined "Custom cakes" pill top-right, hairline header rule, shop illustration bleeding right, "At the counter" centred between rules, five illustrated categories with a burgundy underline on the active one.
- **scrapbook.png** (layout only): mobile hero stacking; shelf with large centre item and cropped neighbours on a wooden stand; prev/next circles; name + "From ₹850 · 500 g"; "Open scrapbook ↗"; scrapbook page with "← Cake shelf", taped main photo, two smaller taped photos, handwritten arrows, description, price, WhatsApp CTA.
- **custom.png** (layout only): "Step n of 3", step 1 occasion cards (2×2) + date, step 2 cake preview + flavour/size/shape/eggless, step 3 order ticket + message + delivery area + notes + "baker will confirm price and availability".

### 1.3 Brief vs CLAUDE.md — points to confirm

| Topic | CLAUDE.md | Brief | Proposal |
|---|---|---|---|
| Body font | System sans for labels | DM Sans | System sans by default; DM Sans as a theme option (self-hosted) |
| GSAP | Not listed | "where necessary" | **Not needed** — Motion covers it (see §6). Add only if a scroll sequence demands it |
| Lenis | — | "evaluate" | **Not used** — native scroll + `scroll-behavior: smooth` |
| Shelf timing | 480ms | 450–650ms | 480ms |
| Hero steam | Two wisps above split pastry ~42% x 74% y | Croissant + coffee | Both: two pastry wisps + one coffee wisp |
| Testimonials / past orders | — | Optional | Hidden in demo (no invented reviews or "past orders") |
| Frosting preference | Not listed | Optional in step 2 | Configurable option group, off unless configured |

---

## 2. Customer journey

1. **Arrive** (often from an Instagram bio link, in Instagram's in-app browser on a phone). Sees wordmark, headline, "Explore the menu" CTA and the shop with steam — no loader, no gate.
2. **Explore** → smooth-scrolls to "At the counter". Picks a category; the shelf shows that category's products. Swipes / drags / taps a side item / uses arrows. Name and price update.
3. **Open** the centre product (tap it or "Open scrapbook") → scrapbook dialog: photos, description, price, sizes/variants, eggless, lead time, quantity.
4. **Enquire** → review screen with the prefilled, **editable** message → "Open WhatsApp" opens `wa.me` with the text. Nothing is sent by the site. (Demo: no number, explicit "nothing has been sent" note.)
5. **Or design a cake** → header shortcut or the custom-cake band → three steps → editable review → WhatsApp handoff. Inspiration photos are attached manually in WhatsApp.
6. **Reassure** → baker story, FAQ, service area, hours, Instagram.
7. **Return** → closing any dialog returns focus to what opened it and to the same scroll position and shelf item.

WhatsApp appears **only** at product detail and at review (CLAUDE.md) — never in the hero.

---

## 3. Architecture

```
            ┌──────────── bakery config (typed data) ────────────┐
            │ brand · theme · sections · contact · fulfilment    │
            │ customCake options · ordering mode                 │
            └────────────────────────┬───────────────────────────┘
catalogue (categories, products) ────┤
                                     ▼
                     services (no React, no DOM)
     CatalogueRepository · whatsapp · dates · money · validateConfig
                                     ▼
              state hooks (shelf selection, cake draft, enquiry)
                                     ▼
                      components (presentation only)
```

- **Config selection:** build-time. `vite.config.ts` aliases `@bakery` → `src/bakeries/${process.env.BAKERY ?? 'butter-bloom'}`. Each client build ships only its own data. Tests start two servers (default + alternative bakery).
- **Data access:** components never import catalogue files. They call `useCatalogue()`, backed by a `CatalogueRepository` interface; the MVP implementation is `LocalCatalogueRepository`. A future `HttpCatalogueRepository` (Spring Boot API) drops in without UI changes.
- **Ordering modes:** `ordering.mode: 'whatsapp-enquiry' | 'catalogue-only' | 'online-order' (future)`. The UI branches once, in an `OrderAction` component; `online-order` is typed but not implemented.
- **No persistence of personal data.** Cake drafts and enquiry text live in memory only; nothing in `localStorage`, nothing logged. Shelf position may be mirrored in the URL hash (`#menu/cakes/cherry-kiss`) — not personal, and it makes product links shareable.
- **Safety:** React escapes all text. Config validator checks: unique IDs, WhatsApp digits `^\d{8,15}$` or empty, `https:` only for social links, prices are non-negative integers, every product's `categoryId` exists, image dimensions present.

### 3.1 Core types (sketch)

```ts
type Paise = number & { readonly __brand: 'Paise' };   // integer, ₹1 = 100

interface Bakery {
  id: string; name: string; tagline: string;
  demo: boolean;                         // shows "Fictional demo" label
  logo?: ImageSource;
  location: { locality: string; city: string; region?: string; country: 'IN' | string };
  timeZone: string;                      // 'Asia/Kolkata'
  locale: string; currency: 'INR' | string;
  contact: { whatsappDigits: string; instagramUrl?: string; email?: string };
  theme: Theme;
  copy: SiteCopy;                        // every heading, label, CTA, FAQ
  sections: { story?: StorySection; faq?: FaqItem[]; serviceArea?: ServiceArea;
              hours?: OpeningHours[]; gallery?: ImageSource[]; testimonials?: Testimonial[] };
  fulfilment: { pickup: boolean; delivery: boolean; localities: string[];
                deliveryNote?: string };
  customCake: CustomCakeConfig | null;   // null → feature off
  ordering: { mode: OrderingMode };
}

interface Category { id: string; label: string; order: number;
  image: ImageSource; accent?: string; unitLabel?: string }

interface Product { id: string; categoryId: string; name: string; description: string;
  images: { cutout?: ImageSource; primary: ImageSource; details: ImageSource[] }; // ≤ 3
  variants: ProductVariant[];            // ≥ 1
  eggless: 'yes' | 'no' | 'on-request';
  leadTimeHours?: number; dietaryNotes?: string[]; annotations?: Annotation[];
  quantity: { min: number; max: number; step: number }; available: boolean }

interface ProductVariant { id: string; label: string; price: Paise; unit: string } // "500 g", "piece"

type ImageSource =
  | { kind: 'url'; src: string; srcset?: string; width: number; height: number; alt: string;
      placeholderColor?: string }
  | { kind: 'sprite'; sheet: string; cols: number; rows: number; col: number; row: number;
      alt: string };

interface CustomCakeConfig { leadTimeDays: number; orderCutoffHour?: number;
  maxAdvanceDays: number; closedWeekdays?: number[];
  occasions: Option[]; flavours: Option[]; sizes: Option[]; shapes: Option[];
  eggPreference: boolean; frostings?: Option[]; inscriptionMaxLength: number }

interface CustomCakeRequest { occasionId?: string; date?: string /* YYYY-MM-DD bakery tz */;
  flavourId?: string; sizeId?: string; shapeId?: string; eggless: boolean;
  frostingId?: string; inscription?: string; notes?: string;
  fulfilment: 'pickup' | 'delivery'; locality?: string }

interface OrderDraft { id: string; bakeryId: string; createdAt: string;
  lines: { productId: string; variantId: string; quantity: number; unitPrice: Paise }[];
  customCake?: CustomCakeRequest; fulfilment?: 'pickup' | 'delivery'; locality?: string;
  estimatedTotal?: Paise; status: 'draft' }   // future: 'submitted' | 'paid' | …
```

Future backend boundary (types only, not implemented): `OrderService.submit(draft)`, `PaymentIntent { provider: 'razorpay'; orderId; amount: Paise }`. Razorpay keys and webhook secrets live **only** on the Spring Boot server; the frontend would receive a short-lived order ID, never a secret.

---

## 4. Proposed folder structure

```
storefront/
├─ README.md                    startup, config guide, "add a second bakery" walkthrough
├─ package.json  package-lock.json
├─ index.html                   meta, preload hero, no external requests
├─ vite.config.ts               @bakery alias, build target es2019 (older WebViews)
├─ tsconfig.json  tsconfig.app.json  tsconfig.node.json
├─ eslint.config.js
├─ playwright.config.ts         projects: 360/390/768/1024/1440, reduced-motion, alt bakery
├─ assets-src/                  copies of original PNGs (not served)
├─ scripts/
│  └─ build-images.mjs          slice sheets, cut out, outline, WebP derivatives, manifest
├─ public/
│  ├─ images/…                  generated (git-ignored or committed — decide)
│  └─ favicon.svg
├─ src/
│  ├─ main.tsx  App.tsx
│  ├─ bakeries/
│  │  ├─ butter-bloom/   bakery.ts  catalogue.ts  images.generated.json
│  │  └─ little-crumb/   bakery.ts  catalogue.ts   ← example 2nd bakery: 2 categories, custom cakes off
│  ├─ domain/            types.ts  money.ts  ids.ts
│  ├─ services/
│  │  ├─ catalogue/      CatalogueRepository.ts  localCatalogue.ts
│  │  ├─ whatsapp/       composeMessage.ts  waLink.ts
│  │  ├─ dates/          bakeryCalendar.ts        (today / earliest / valid in bakery tz)
│  │  ├─ config/         validateConfig.ts
│  │  └─ future/         orders.ts  payments.ts   (interfaces only)
│  ├─ state/             BakeryProvider.tsx  useShelf.ts  useCakeDraft.ts  useDialogReturn.ts
│  ├─ motion/            tokens.ts  variants.ts  useMotionPreference.ts
│  ├─ components/
│  │  ├─ layout/    Header  Footer  DemoLabel  SectionTitle
│  │  ├─ hero/      Hero  Steam  OvenGlow
│  │  ├─ menu/      CategoryRail  ProductShelf  ShelfItem  ShelfCaption  ViewAllGrid  EmptyShelf
│  │  ├─ product/   ScrapbookDialog  Polaroid  Tape  Annotation  Lightbox  VariantPicker  QuantityStepper
│  │  ├─ cake/      CakeBand  CakeWizard  StepOccasion  StepCake  StepDetails  CakePreviewSvg  OrderTicket
│  │  ├─ enquiry/   EnquiryReview  OrderAction
│  │  ├─ sections/  BakerStory  PastOrders  Testimonials  Faq  ServiceArea  Hours  InstagramLink
│  │  └─ ui/        Button  Dialog  Field  RadioCards  Chips  Switch  ProductImage  icons/
│  └─ styles/       tokens.css  base.css  (+ *.module.css beside components)
└─ tests/
   ├─ unit/         money  waLink  composeMessage  bakeryCalendar  validateConfig
   └─ e2e/          smoke  hero  shelf  scrapbook  wizard  sections  alt-bakery  a11y
```

---

## 5. Libraries

| Package | Type | Purpose | Notes |
|---|---|---|---|
| `react`, `react-dom` | dep | UI | From the Vite `react-ts` template |
| `motion` | dep | Shelf springs/tweens, `AnimatePresence`, shared layout, `useScroll` | Use `LazyMotion` + `m` components to keep the bundle small |
| `lucide-react` | dep | Icons | Tree-shaken per icon |
| `@fontsource-variable/fraunces` | dep | Self-hosted display font | OFL; Latin subset only |
| `@fontsource/caveat` | dep | Self-hosted handwriting | OFL; one weight |
| `vite`, `@vitejs/plugin-react`, `typescript` | dev | Build, dev server, types | Template |
| `eslint` + `typescript-eslint` + `eslint-plugin-react-hooks` + `eslint-plugin-react-refresh` | dev | Lint | Template defaults; add `jsx-a11y` if you agree (one more dev dep) |
| `@playwright/test` | dev | E2E **and** pure-function unit tests (one runner, no Vitest) | Needs `npx playwright install chromium` (~150 MB browser download) |
| `sharp` | dev | Image slicing, cutouts, WebP | Native binary via npm; build-time only |

Deliberately **not** added: GSAP/ScrollTrigger, Lenis, a router (single page + hash), a state library, a form library, zod, Tailwind, any UI kit, any analytics.

---

## 6. Section-by-section build notes

### 6.1 Header
Wordmark (text from config, or SVG logo) · Menu · Our story · **Custom cakes** pill (hidden if `customCake` is null). Under 768px: nav links collapse into a disclosure button; "Custom cakes" stays visible. Not sticky (keeps the hero clean and avoids covering content in the in-app browser); a minimal sticky bar can come later if wanted.

### 6.2 Hero
- Eyebrow `HOME BAKERY · NOIDA`, H1 in two lines, "Explore the menu ↓" → `#menu`.
- `<picture>` with WebP srcset, explicit `width/height`, `fetchpriority="high"`, preloaded — it is the LCP element.
- Overlay box with `aspect-ratio: 3 / 2` and the image filling it, so steam/glow percentages stay pinned.
- 390px: text first, image after; heading + CTA fit above the fold.

### 6.3 Categories ("At the counter")
- Rendered from `categories` sorted by `order`. Horizontal row; if it overflows, it scrolls natively (`overflow-x: auto`, `scroll-snap-type: x proximity`) with the next item visibly peeking and a fade mask on the overflow edge. Vertical page scroll is never blocked.
- Tabs pattern: `role="tablist"`, arrow keys move between categories, the shelf is the `tabpanel`.
- Each category remembers its selected product (`Map<categoryId, productId>`, in memory).
- **View all** link opens a grid of every product in the category (and an "All" filter for every item).

### 6.4 Product shelf
- Window of up to 5 visible items (k = −2…2). n = 0 → empty-state message; n = 1 → single centred item, no arrows; n = 2 → non-looping, two positions; n ≥ 3 → looping.
- Centre item click / Enter → scrapbook. Side item click → moves it to centre. Arrows ← → when the shelf has focus. Prev/next buttons always present when n ≥ 2.
- Caption region (`aria-live="polite"`): name, "From ₹850 · 500 g", eggless tag.
- Stable `key={product.id}`; items outside the window are `inert` and `aria-hidden`.

### 6.5 Scrapbook dialog
- Native `<dialog>` + `showModal()` (built-in focus containment, Escape, top layer). Labelled by the product name.
- Content: "← Back to {category}" · name · primary polaroid (taped) · up to 3 detail polaroids (lazy) · handwritten annotations (optional per product) · description · variant picker · eggless · lead time ("Order 2 days ahead") if known · quantity · **Enquire on WhatsApp** · Prev / Next product.
- Click a photo → lightbox with prev/next and its own Escape.
- On close: focus returns to the opener; `scrollY` restored; shelf shows the product last viewed (so prev/next inside the scrapbook updates the shelf).
- No body scroll lock; the dialog uses `overscroll-behavior: contain`. Mobile: full-height sheet.

### 6.6 Enquiry review (shared by product and cake)
`composeMessage()` builds plain text; shown in an editable `<textarea>`. "Open WhatsApp" is an `<a>` whose `href` is computed **at click time** from the edited text via `waLink(digits, text)` → `https://wa.me/<digits>?text=<encodeURIComponent(text)>`. If `whatsappDigits` is empty: button replaced by "Demo — no WhatsApp number connected. Nothing has been sent." + Copy message. Copy never says the order is confirmed; it says the baker confirms price and availability.

### 6.7 Custom cake wizard
- Opens as a dialog (sheet on mobile) from the header or the butter band. "Step n of 3" + Back/Next.
- Step 1: occasion radio cards + date. Step 2: flavour, size, shape, egg preference, optional frosting; live SVG preview. Step 3: summary ticket (each row has an "Edit" link to its step), optional inscription (max length), notes, pickup/delivery; locality required **only** for delivery (select from configured localities or free text if none configured).
- Draft kept in one reducer; going back never clears anything. Closing and reopening in the same visit keeps the draft; a "Start over" control clears it.
- Dates: `bakeryCalendar` computes "today" in `Asia/Kolkata` via `Intl.DateTimeFormat`, adds `leadTimeDays` (plus one if past `orderCutoffHour`), and validates against `maxAdvanceDays` and `closedWeekdays`. Error messages are specific ("Please choose 23 December or later — cakes need 3 days").
- Review → same enquiry screen as products.

### 6.8 Remaining sections
Meet your baker · Past orders gallery · Testimonials · FAQ (`<details>`) · Service area & delivery info · Hours (with "today" highlighted in bakery tz) · Instagram link · footer with demo label and "Back to top". Each renders only if its data exists; nav links to hidden sections disappear too.

---

## 7. Phases (each ends with build + typecheck + lint + tests green)

| Phase | Scope | Exit check |
|---|---|---|
| 0 | Scaffold (`npm create vite@latest storefront -- --template react-ts`), deps, lint, Playwright config, tokens.css, fonts, copy originals, image script | Blank themed page builds; images generated |
| 1 | Domain types, config + catalogue for Butter & Bloom, validator, services (money, dates, WhatsApp) + unit tests | Unit tests pass, invalid configs rejected |
| 2 | Layout, header, hero with steam/glow, headline stagger, scroll depth | 360/390/768/1024/1440 screenshots; heading + CTA above fold at 390 |
| 3 | Category rail + shelf (gesture, keyboard, arc), View all | Swipe, drag, keys, 0/1/2/many, per-category memory |
| 4 | Scrapbook dialog, lightbox, variants, quantity, enquiry review | Focus/scroll restore, Escape, prev/next, encoded message |
| 5 | Custom cake wizard | Draft preserved, date rules, delivery validation |
| 6 | Remaining sections, second bakery (`little-crumb`: 2 categories, custom cakes off, no story) | Alt build passes its own test project |
| 7 | Hardening: reduced motion, keyboard-only pass, a11y checks, performance budget, README | Full suite; Lighthouse mobile ≥ 90 perf / 100 a11y locally |

---

## 8. Animation approach

Three layers, each using the cheapest tool that does the job. Everything animates **only `transform` and `opacity`** (plus SVG stroke offset for steam), so there is no layout shift.

### 8.1 Ambient — CSS only (runs without JS, never blocks content)
- **Steam:** three inline SVG paths (soft S-curves), white at 60% with a *static* SVG blur. Each loops over 3s: rises ~18% of its height, sways ±6px, opacity 0 → 0.7 → 0, staggered by 1.1s. Paused off-screen via an `IntersectionObserver` class toggle; hidden under reduced motion.
- **Oven glow:** an absolutely positioned radial-gradient ellipse over the oven window, `mix-blend-mode: screen`, opacity breathing 0.25 ↔ 0.45 over 4.5s.
- **Headline entrance:** H1 lines and CTA rise 14px and fade in, staggered 90ms, total ≤ 700ms, CSS `@keyframes` with `animation-fill-mode: both`. Text is in the DOM from the first paint; no "hidden until JS" state, so no loading gate.
- **Buttons:** 120ms colour, icon nudge, press scale 0.98.

### 8.2 Interactive — Motion for React
- **Shelf arc:** one continuous motion value `position` (float index). Each item derives its transform from its offset `k = i − position`:
  `x = k · spacing`, `y = arcDepth · k²` (shallow parabola), `rotate = k · 9°`, `scale = 1 − 0.3 · min(|k|, 1.4)`, `opacity = |k| > 2.4 ? 0 : 1`, `zIndex` by `−|k|`.
  Dragging maps pointer dx to `position` live (items glide along the arc under the finger); release snaps to the nearest index with a 480ms `ease-out-soft` tween (velocity-aware: a flick advances one). Buttons/keys tween the same value, so all inputs share one path. `touch-action: pan-y` on the shelf keeps vertical page scroll native; horizontal intent is detected after 8px.
- **Caption:** `AnimatePresence mode="popLayout"` — old name slides up/fades, new one rises in (220ms).
- **Scrapbook entry:** the shelf's centre sticker and the scrapbook's primary polaroid share a `layoutId`, so the product appears to lift off the shelf into the page; the polaroid frame, tape and text then fade in staggered (60ms). Because the two images differ (cutout vs photo), the shared element is the *frame*, and the images cross-fade inside it. Fallback (and reduced motion): 200ms fade + 12px rise. If the top-layer `<dialog>` breaks shared layout measurement in any engine, this falls back automatically — see §9.
- **Wizard steps:** horizontal slide 24px + fade (direction-aware for back/next), 320ms. Height animates via `layout` on the card only.
- **Category switch:** the outgoing shelf items drop 10px and fade (160ms), the incoming set rises in with a 40ms stagger from the centre outwards.

### 8.3 Scroll — Motion `useScroll` (subtle)
- Hero illustration translates 0 → −24px and text 0 → −40px across the hero's scroll range; category images get a 4px float as they enter. No scroll-jacking, no pinning, no smooth-scroll library.

### 8.4 Reduced motion
`<MotionConfig reducedMotion="user">` plus a CSS media query. Loops off, parallax off, shelf jumps instantly, dialogs fade ≤ 120ms, shared layout disabled. Tested as its own Playwright project.

### 8.5 Performance rules
`will-change` only on the 3 nearest shelf items while dragging; no animated `filter`/`box-shadow` (sticker outline is baked into the image); ambient loops paused when off-screen or tab hidden; target 60fps on a mid-range Android (tested with 4× CPU throttle).

---

## 9. Potential challenges

1. **Cutouts from white-background photos.** Flood-fill alpha will struggle with white cups, cream and the saucer. Mitigation: per-image tolerance overrides, visual QA, framed fallback; ask for real transparent cutouts (ASSET_REQUIREMENTS P-01).
2. **Sticker outline cost.** CSS `drop-shadow` stacks are expensive when animating. Mitigation: bake the outline at build time.
3. **Shared-element transition into a top-layer `<dialog>`.** Measurement and stacking across the top layer is the least-proven part; the images also differ. Mitigation: frame-level shared layout with cross-fade, automatic fallback, and View Transitions API as an optional enhancement only where supported.
4. **Gesture conflicts in Instagram/WhatsApp in-app browsers.** Horizontal shelf drag vs vertical scroll vs the iOS edge-back swipe vs the horizontally scrolling category row. Mitigation: `touch-action: pan-y`, intent threshold, keep the shelf away from screen edges, test on real iOS and Android in-app browsers (I can only emulate).
5. **Hero legibility at 360px.** A 3:2 illustration gets small. Mitigation: art-directed tighter crop for narrow screens (generated from `shop.png`), overlay coordinates recomputed for that crop.
6. **Timezone correctness.** Device timezone ≠ bakery timezone for travellers or misconfigured phones; native date inputs return local strings. Mitigation: all date maths on `YYYY-MM-DD` strings in the bakery timezone via `Intl`; tested with a mocked clock and a non-IST browser timezone.
7. **₹ glyph in Fraunces.** May be missing; fallback glyph mismatch. Mitigation: verify; set prices in body font if needed.
8. **Image weight.** Originals are 2.3–2.5 MB each. Mitigation: WebP derivatives, srcset, lazy galleries; budget ≤ 350 KB for first view on mobile.
9. **`wa.me` behaviour inside in-app browsers.** Some open WhatsApp directly, some open an interstitial web page. Not controllable; message must be complete and readable either way. Tests verify the URL only — **no test ever opens it or sends anything**.
10. **Invented content.** Prices, names, Noida location, baker story and FAQ are fictional. Mitigation: `demo: true` keeps a visible "Fictional demo · sample prices" label until a client config sets it false.
11. **Brand icons.** WhatsApp/Instagram marks have usage rules and are not in Lucide's maintained set. Mitigation: small compliant SVGs or generic icons + text.
12. **Playwright browser download** (~150 MB) and the `sharp` native binary are needed during setup; both come from npm/Playwright's standard sources.

---

## 10. Testing plan (summary)

- `npm run build`, `npm run typecheck` (`tsc -b`), `npm run lint`, `npm test` (Playwright).
- Viewports 360, 390, 768, 1024, 1440: no horizontal page overflow; hero heading + CTA in first viewport at 390.
- Shelf: swipe (touch emulation), mouse drag, buttons, arrow keys, side-tap, 0/1/2/many items, per-category memory.
- Scrapbook: open/close, Escape, focus returns to opener, scroll position restored, prev/next, gallery zoom.
- Wizard: drafts survive Back; past date, too-soon date, closed day and too-far date rejected; delivery without locality blocked; pickup without locality allowed.
- Message: decoded `text` param equals the reviewed text; digits only; link absent when phone empty.
- Reduced motion project; keyboard-only run; empty catalogue config; `little-crumb` alt bakery with two categories and custom cakes off.
- `smoke.cjs` behaviour ported to `tests/e2e/smoke.spec.ts` against the Vite server.

---

## 11. Decisions (resolved 20 Dec 2026)

1. Body font: **DM Sans**, self-hosted. Fraunces display, Fraunces Italic wordmark, Caveat for annotations only.
2. GSAP and Lenis: **skipped**; Motion, CSS, SVG and native smooth scrolling.
3. `sharp` and `eslint-plugin-jsx-a11y`: **approved**. Note: the current Vite template ships oxlint + TypeScript 7; typescript-eslint supports TypeScript < 6.1, so the project pins **TypeScript 6.0** and **ESLint 9** to honour this decision.
4. Originals and scripts are committed; derivatives regenerate on `dev` and `build` (`public/images/` is git-ignored).
5. Second bakery: **Little Crumb**, two categories, custom cakes off — Phase 6.
6. Tests run against the production build (`vite preview`); Vite 8 also refuses a second dev server for the same project.

### Original questions

1. Body font: system sans (proposed) or DM Sans?
2. OK to skip GSAP and Lenis?
3. OK to add `sharp` (image pipeline) and, optionally, `eslint-plugin-jsx-a11y`?
4. Commit generated images, or regenerate on every build?
5. Name and shape of the example second bakery (proposed: "Little Crumb", 2 categories, custom cakes off).
