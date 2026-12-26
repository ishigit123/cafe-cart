# Butter & Bloom — Design System

Status: **draft for review**. Nothing here is implemented yet.
Primary source: `reference/desktop.png`. Layout and interaction source only: `reference/scrapbook.png`, `reference/custom.png` (their pink, gingham and florals are **not** carried over).

---

## 1. Character

A neighbourhood bakery on a Sunday morning, set like a well-made food magazine. Warm paper, ink-brown type, one burgundy accent, a single watercolour illustration, and real food photography treated as die-cut stickers and taped polaroids.

| Do | Don't |
|---|---|
| One illustration (the shop), lots of quiet cream space | Florals in every corner, vines, cherries as ornament |
| Hairline rules, centred section titles flanked by rules | Cards with heavy shadows and big radii |
| Italic serif for warmth, sans for function | Handwriting for anything a user must read to act |
| Tape, polaroid frames and a handwritten note **only** in the scrapbook and cake ticket | Tape and handwriting sprinkled across the whole site |
| Burgundy as the single action colour | Gradients, glass, neon focus glows, emoji |

Rule of thumb: **every screen has at most one decorative gesture** (a rule, a tape strip, a note), and it never sits on top of text or controls.

---

## 2. Colour

All colours are CSS custom properties on `:root`, generated from the bakery config (`theme.colors`), so a second bakery changes them without touching components.

### 2.1 Core palette

| Token | Hex | Role |
|---|---|---|
| `--color-cream` | `#FFF8E9` | Page background (vanilla cream) |
| `--color-espresso` | `#482414` | Body text, headings, icons |
| `--color-burgundy` | `#84241C` | Primary action, active states, links, wordmark |
| `--color-terracotta` | `#BD6947` | Decorative accent: awning echo, rules, tape tint, illustration-adjacent marks |
| `--color-sage` | `#CDD3B5` | Quiet surface: selected chip fill, FAQ hover, "eggless" tag |
| `--color-butter` | `#FAE6BF` | Warm surface: custom-cake band, order ticket, highlight |

### 2.2 Derived tokens (proposed)

| Token | Value | Role |
|---|---|---|
| `--color-paper` | `#FFFDF6` | Raised paper: inputs, polaroid frame, dialog sheet |
| `--color-ink-soft` | `#6E4A3A` | Secondary text, captions, meta |
| `--color-line` | `#BC9576` | Hairline rules and input borders (decorative only) |
| `--color-terracotta-ink` | `#9E4F31` | Terracotta when it must carry text (≥ 4.5:1) |
| `--color-burgundy-hover` | `#64160E` | Pressed / hover on primary |
| `--color-backdrop` | `rgb(50 23 1 / 0.56)` | Dialog backdrop |
| `--color-focus` | `var(--color-burgundy)` | Focus ring |

### 2.3 Measured contrast (WCAG 2.x)

| Pair | Ratio | Use allowed |
|---|---|---|
| Espresso on cream | 12.91 | Any text |
| Espresso on butter | 11.14 | Any text |
| Burgundy on cream | 8.82 | Any text, buttons |
| Cream on burgundy | 8.82 | Primary button label |
| Espresso on sage | 8.83 | Any text |
| Burgundy on butter | 7.62 | Any text |
| Ink-soft on cream | 7.34 | Secondary text |
| Burgundy on sage | 6.04 | Any text |
| Terracotta-ink on cream | 5.49 | Small text |
| **Terracotta on cream** | **3.76** | **Large text (≥ 24px / 19px bold) and non-text marks only** |
| Line on cream | 2.58 | Decorative rules only — **never** the only boundary of an input (inputs also get the paper fill) |

Category theme colours (optional per category) must pass the same checks; the config validator will warn on any accent under 3:1 against cream.

### 2.4 Usage proportions

Roughly 80% cream/paper, 12% espresso type, 5% burgundy, 3% everything else. Butter is used for exactly one full-width band (custom cake) plus the order ticket. Sage never appears as a large field.

---

## 3. Typography

### 3.1 Families

| Token | Stack | Use |
|---|---|---|
| `--font-display` | `"Fraunces", Georgia, "Times New Roman", serif` | Wordmark, headings, product names, prices in display contexts |
| `--font-body` | `"DM Sans Variable", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` | Body, labels, buttons, forms, meta |
| `--font-hand` | `"Caveat", "Segoe Print", "Bradley Hand", cursive` | Scrapbook annotations only |

- All fonts are **self-hosted** (via `@fontsource-variable/fraunces` and `@fontsource/caveat`, both SIL OFL) — no Google Fonts CDN, so the site works offline and in strict in-app browsers.
- Fraunces is loaded as a Latin subset, variable `wght` + `opsz`, `font-display: swap`. Georgia is the metric-close fallback, so the swap shift is small.
- **Decided (Phase 0):** self-hosted **DM Sans** (`@fontsource-variable/dm-sans`, OFL) for body, labels, buttons and forms; **Fraunces** for headings and product names; **Fraunces Italic** for the wordmark; **Caveat** only for scrapbook annotations. Header nav links stay in Fraunces italic, as in desktop.png. Buttons (including the hero CTA) use DM Sans per this decision, a deliberate departure from the italic-serif CTA in desktop.png.
- Rupee sign: the Fraunces latin-ext subset declares U+20A0–20C4, which includes ₹ (U+20B9); visual check due in Phase 3 when prices render. If missing, the browser falls back per-glyph to Georgia/system, which can look mismatched — prices will be set in `--font-body` tabular figures if so.

### 3.2 Scale (fluid, 360 → 1440px)

| Token | Size | Line height | Family / style | Example |
|---|---|---|---|---|
| `--text-hero` | `clamp(2.75rem, 1.6rem + 5.2vw, 5.5rem)` | 1.0 | Display 500, `letter-spacing: -0.035em`; second line italic | From my kitchen / *to yours.* |
| `--text-h2` | `clamp(2rem, 1.4rem + 2.6vw, 3.4rem)` | 1.05 | Display italic 450 | *At the counter* |
| `--text-h3` | `clamp(1.5rem, 1.25rem + 1vw, 2rem)` | 1.15 | Display 500 | Cherry Kiss |
| `--text-wordmark` | `clamp(1.45rem, 1.1rem + 1.4vw, 2.35rem)` | 1 | Display italic 600 | Butter & Bloom |
| `--text-body` | `1.0625rem` (17px) | 1.6 | Body 400 | Descriptions |
| `--text-small` | `0.9375rem` | 1.5 | Body 400 | Meta, help text |
| `--text-eyebrow` | `0.75rem` | 1.2 | Body 500, uppercase, `letter-spacing: 0.28em` | HOME BAKERY · NOIDA |
| `--text-hand` | `clamp(1.25rem, 1.1rem + 0.6vw, 1.6rem)` | 1.1 | Caveat 500 | *piped buttercream swirls* |
| `--text-nav` | `1.0625rem` | 1 | Display italic 400 | Menu · Our story |

Rules
- Max line length 62ch for body copy.
- Handwriting is always decorative: it is `aria-hidden` when it repeats information, or it carries content that also exists in plain text elsewhere.
- Numerals in prices and quantities use `font-variant-numeric: tabular-nums lining-nums`.

---

## 4. Space, layout, shape

### 4.1 Spacing scale (4px base)
`--space-1: 4px · -2: 8px · -3: 12px · -4: 16px · -5: 24px · -6: 32px · -7: 48px · -8: 64px · -9: 96px · -10: 128px`
Section rhythm: `--section-gap: clamp(64px, 10vw, 128px)`.

### 4.2 Grid
- Container: `min(100% - 2 * var(--gutter), 1360px)`, `--gutter: clamp(20px, 5vw, 64px)`.
- Header: wordmark left, nav centre-left, "Custom cakes" outlined pill right; hairline bottom rule in `--color-line` (as desktop.png).
- Hero: desktop 40 / 60 split (text / illustration); illustration bleeds past the right gutter. Below 768px it stacks **heading → CTA → illustration**, so headline and CTA are in the first viewport at 390 × 844.
- Section titles: centred italic H2 flanked by hairlines that fill the remaining width (desktop.png "At the counter").

### 4.3 Breakpoints
`360` (min supported) · `390` (primary mobile) · `768` (tablet / stack ↔ split) · `1024` (small laptop) · `1440` (design width). Container queries are used inside the shelf and scrapbook so they adapt to their own width, not the viewport.

### 4.4 Shape
| Token | Value | Use |
|---|---|---|
| `--radius-none` | 0 | Polaroids, ticket, images |
| `--radius-sm` | 4px | Inputs, option chips |
| `--radius-md` | 10px | Dialog sheet (desktop) |
| `--radius-pill` | 999px | **Only** the primary CTA and the header's Custom cakes button |

No other rounded containers.

### 4.5 Elevation
| Token | Value | Use |
|---|---|---|
| `--shadow-sticker` | `0 10px 18px -10px rgb(72 36 20 / .35)` | Product cutouts on the shelf (ground contact) |
| `--shadow-polaroid` | `0 1px 2px rgb(72 36 20 / .18), 0 8px 18px -8px rgb(72 36 20 / .28)` | Taped photos |
| `--shadow-dialog` | `0 30px 60px -30px rgb(50 23 1 / .45)` | Scrapbook / wizard sheet |

---

## 5. Texture and ornament

All ornament is CSS or inline SVG — no extra image downloads.

- **Paper grain:** a single inline SVG `feTurbulence` noise at 3–4% opacity on `body::before`, `pointer-events: none`, static (never animated).
- **Hairline rule:** 1px `--color-line`. Double rule (`border-bottom: 6px double`) for the shelf ledge, echoing the prototype.
- **Masking tape:** a 72 × 22px element, `--color-butter` at 85% with terracotta-tinted torn ends (CSS `mask` with a zig-zag SVG), rotated −6° to 8°. Max two strips per photo.
- **Polaroid:** `--color-paper` frame, 8px sides, 28px bottom (caption space), no radius, `--shadow-polaroid`, rotation from a stable per-image seed (−3° to 3°) so it doesn't jump between renders.
- **Sticker cutout:** product PNG/WebP with transparency and a 6–8px **baked-in** white outline (generated at build time, see ASSET_REQUIREMENTS.md). Fallback for client photos with no transparency: polaroid frame.
- **Order ticket (cake summary):** butter fill, dashed 1px terracotta inner border inset 6px, deckled bottom edge via CSS mask, small string-and-tag in SVG optional.
- **Annotations:** Caveat in `--color-ink-soft` with a hand-drawn SVG arrow (one of three stored paths), placed in the scrapbook gutter, never over the photo's subject.

---

## 6. Components (visual spec)

| Component | Spec |
|---|---|
| **Primary button** | Burgundy fill, cream label, display italic 1.125rem, pill, 52px min height, 28px horizontal padding, trailing Lucide icon 18px. Hover: `--color-burgundy-hover`, icon nudges 3px. Pressed: scale 0.98. |
| **Outline button** | 1px burgundy border, burgundy label, pill (header only) or `--radius-sm` (in-dialog secondary). |
| **Text button** | Burgundy, underline offset 4px on hover; used for "View all", "Back". |
| **Icon button** | 44 × 44 hit area, 1px espresso border at 40%, cream fill, circular (shelf prev/next are the one exception to the no-round rule — they are controls, not containers). |
| **Category button** | Representative image 96–132px, italic display label, 3px burgundy underline when selected (desktop.png). `aria-pressed` / tab semantics. Unselected images at 100% — no greying out. |
| **Product caption** | Name in `--text-h3`, then `From ₹850 · 500 g` in body small ink-soft. Cross-fades on change. |
| **Inputs** | Paper fill, 1px line border, `--radius-sm`, 48px min height, label above in body 500. Error text below in burgundy with a Lucide `AlertCircle`, linked via `aria-describedby`. |
| **Radio cards / chips** | Paper fill; selected = sage fill + 1.5px burgundy border + check icon. Never colour alone. |
| **Toggle** (eggless) | Native checkbox styled as a switch; burgundy track when on; text label "Eggless" always visible. |
| **Quantity stepper** | − value +, 44px buttons, tabular numerals, min/max from product config. |
| **Dialog / scrapbook sheet** | Full-height sheet under 768px (slides up), centred 960px notebook spread above. Paper fill, `--shadow-dialog`. Close button top-right, 44px. |
| **Demo label** | Small fixed-position-free badge in the header and footer: "Fictional demo · sample prices", eyebrow style, ink-soft on butter. |
| **FAQ** | Native `<details>`; hairline separators; chevron rotates 180° (Lucide `ChevronDown`). |

### Icons
Lucide React, 1.5px stroke, 18–22px, `currentColor`. Brand marks: Lucide no longer ships maintained brand icons, so WhatsApp and Instagram use a small local SVG (or a generic `MessageCircle` + the word "WhatsApp"); this must respect the brands' usage guidelines.

---

## 7. Motion tokens

| Token | Value | Use |
|---|---|---|
| `--dur-instant` | 120ms | Hover colour, press |
| `--dur-quick` | 220ms | Caption cross-fade, chip select |
| `--dur-shelf` | 480ms | Shelf step along the arc (CLAUDE.md; within the brief's 450–650ms) |
| `--dur-sheet` | 520ms | Scrapbook / wizard enter |
| `--dur-steam` | 3000ms | Steam loop |
| `--ease-out-soft` | `cubic-bezier(.22,.7,.15,1)` | Shelf, sheet |
| `--ease-in-out` | `cubic-bezier(.65,0,.35,1)` | Step transitions |

Reduced motion (`prefers-reduced-motion: reduce`): ambient loops stop (steam hidden, glow static), shelf and dialogs change instantly or with a ≤ 120ms opacity fade, parallax off. Full approach: IMPLEMENTATION_PLAN.md §8.

---

## 8. Accessibility baseline

- WCAG 2.2 AA. Focus ring: 2px burgundy outline + 2px cream offset on every interactive element, never removed.
- Touch targets ≥ 44 × 44.
- All meaningful text is live HTML text (no text baked into images).
- Every image has an `alt` from the catalogue; decorative images use `alt=""`.
- The site is fully usable with keyboard alone and at 200% zoom with no horizontal page scroll.

---

## 9. Theming for other bakeries

`theme` in the bakery config:

```ts
theme: {
  colors: { background, text, primary, accent, surfaceQuiet, surfaceWarm },
  fonts: { display: 'fraunces' | 'georgia', body: 'system' | 'dm-sans', hand: 'caveat' | 'none' },
  ornament: { tape: boolean, annotations: boolean }
}
```

Components only ever read `var(--color-*)` / `var(--font-*)`; the provider writes those variables once at start-up.
