import photos from './cake-photos.json' with { type: 'json' }
// Image jobs for the Butter & Bloom demo (run by scripts/images/build-images.mjs when
// VITE_BAKERY_ID / BAKERY is "butter-bloom"). Paths are relative to the project root.
// Originals live in assets/ (committed);
// derivatives are written to public/images/ (git-ignored, regenerated on dev/build).
//
// Rules: never upscale, keep aspect ratio, favour quality over arbitrary size targets.

export const OUTPUT_DIR = 'public/images'
/** Name of this image set; another bakery re-exporting these jobs shares it. */
export const IMAGE_SET = 'butter-bloom'

/** Responsive widths are capped at the source width automatically. */
export const jobs = [
  ...photos.filter(p => p.enabled).map(p => ({
    id: 'custom-' + p.id,
    type: 'responsive',
    source: 'assets/clients/butter-bloom/custom-cakes/' + p.file,
    outDir: 'butter-bloom/custom-cakes',
    baseName: p.id,
    widths: [320, 640, 960, 1440],
    webp: { quality: 88 },
  })),
  {
    id: 'hero-shop',
    type: 'responsive',
    source: 'assets/clients/butter-bloom/hero/shop.png',
    outDir: 'hero',
    baseName: 'shop',
    widths: [480, 768, 1024, 1280, 1536],
    // The illustration's paper is (253,245,229); remap it to the page cream
    // so the image sits seamlessly on the background without blend modes.
    matchBackgroundTo: '#FFF8E9',
    webp: { quality: 84 },
    jpegFallbackWidth: 1280,
  },
  {
    id: 'og-shop',
    type: 'crop',
    source: 'assets/clients/butter-bloom/hero/shop.png',
    outDir: 'og',
    baseName: 'butter-bloom',
    // 1200x630 crop centred on baker and counter (source is 1536x1024, no upscale).
    width: 1200,
    height: 630,
    left: 168,
    top: 210,
    matchBackgroundTo: '#FFF8E9',
  },
  {
    id: 'menu-sheet',
    type: 'sheet',
    source: 'assets/clients/butter-bloom/products/menu.png',
    outDir: 'products',
    cols: 5,
    rows: 3,
    // [col][row] -> product id (columns are categories, rows are items; zero based, as menu.js)
    cells: [
      ['cherry-kiss', 'midnight-fudge', 'lemon-cloud'],
      ['cappuccino', 'iced-latte', 'hot-cocoa'],
      ['classic-butter-croissant', 'almond-croissant', 'chocolate-croissant'],
      ['chocolate-chip-cookie', 'double-cocoa-cookie', 'oat-cookie'],
      ['fudge-square', 'walnut-brownie', 'blondie'],
    ],
    cutout: true,
    // Outline weights as a share of the cell width, in a warm ivory rather than
    // pure white. Each product gets {id}-cutout.webp (no outline) plus one file
    // per entry. Keep src/clients/<id>/config.ts counter.stickerOutline in the
    // same colour: it is used for client images supplied without a sticker.
    stickers: [
      { name: 'sticker', widthRatio: 0.026, color: '#FFF6E4' }, // shelf
      // Add { name: 'sticker-thin', widthRatio: 0.015, color: '#FFF6E4' } for a bakery
      // whose category buttons reuse product cutouts (categorySticker()).
    ],
    // canvas padding: 380 px squares (356 px cell + 2 × 12 px), same for every product
    canvasPad: 12,
    webp: { quality: 88 },
  },
  ...['cherry-kiss', 'iced-latte'].flatMap((id) =>
    [0, 1, 2, 3].map((index) => ({
      id: 'gallery-' + id + '-' + index,
      type: 'responsive',
      source: 'assets/clients/butter-bloom/products/' + id + '/' + index + '.webp',
      outDir: 'gallery',
      baseName: id + '-' + index,
      widths: [240, 480, 627],
      webp: { quality: 90 },
    })),
  ),
  {
    // Shared artwork from assets/shared:
    // category illustrations, floating ingredients and the walnut shelf.
    // Already web-ready transparent WebPs: copied unchanged.
    id: 'shared-art',
    type: 'copy',
    sourceDir: 'assets/shared',
    outDir: 'shared',
    files: [
      'categories/cakes.webp',
      'categories/beverages.webp',
      'categories/croissants.webp',
      'categories/cookies.webp',
      'categories/brownies.webp',
      'decorations/cherries.webp',
      'decorations/vanilla.webp',
      'decorations/coffee-bean.webp',
      'decorations/wheat.webp',
      'decorations/chocolate.webp',
      'shelf/walnut.webp',
    ],
  },
]
