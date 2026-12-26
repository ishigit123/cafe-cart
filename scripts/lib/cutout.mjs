// Conservative white-background removal for studio product photos, plus a baked
// warm "die-cut sticker" outlines (configurable colour and weight).
//
// Strategy (designed to keep white frosting, cream and plates intact):
//  1. Estimate the backdrop colour from the cell border.
//  2. Flood-fill from the border only through pixels that are almost exactly the
//     backdrop colour. Light details inside the subject are never reached unless
//     they touch the backdrop with no visible edge — the QA sheet catches that.
//  3. Enclosed holes (e.g. a cup handle) are removed only if they are large and
//     virtually identical to the backdrop.
//  4. Tiny islands (dust, compression noise) are dropped.
//  5. A one-pixel soft edge is derived from colour distance and the backdrop is
//     un-mixed from edge pixels.
//  6. The subject is placed on a shared canvas (centred, base on a common
//     baseline) and rendered once without an outline and once per configured
//     outline, so every variant of a product lines up exactly.
//
// Output is RGBA at the original resolution plus padding for the outline: no upscaling.

const DEFAULTS = {
  floodThreshold: 9, // max per-channel distance from backdrop to be flooded
  holeThreshold: 3, // stricter threshold for enclosed holes
  minHoleAreaRatio: 0.004, // holes smaller than this share of the cell are kept
  minIslandRatio: 0.004, // islands smaller than this share of the main subject are dropped
  outlineRatio: 0.022, // outline radius as a share of cell width
}

function median(values) {
  const s = [...values].sort((a, b) => a - b)
  return s[s.length >> 1]
}

function components(mask, w, h, value) {
  // returns label array and sizes for pixels where mask[i] === value (4-connected)
  const labels = new Int32Array(w * h).fill(-1)
  const sizes = []
  const stack = new Int32Array(w * h)
  for (let i = 0; i < w * h; i++) {
    if (mask[i] !== value || labels[i] !== -1) continue
    const id = sizes.length
    let size = 0
    let sp = 0
    stack[sp++] = i
    labels[i] = id
    while (sp) {
      const p = stack[--sp]
      size++
      const x = p % w
      const y = (p / w) | 0
      const n = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]
      for (const q of n) {
        if (q >= 0 && mask[q] === value && labels[q] === -1) {
          labels[q] = id
          stack[sp++] = q
        }
      }
    }
    sizes.push(size)
  }
  return { labels, sizes }
}

/**
 * Locate separate subjects on a white contact sheet. Returns one bounding box per
 * cell (assigned by component centroid), so items that cross the nominal grid
 * lines are still cropped whole and neighbours are not included.
 */
export function locateSubjects(rgb, w, h, cols, rows, options = {}) {
  const o = { ...DEFAULTS, ...options }
  const n = w * h
  const bg = [255, 255, 255]
  {
    const s = [[], [], []]
    for (let x = 0; x < w; x++) for (const y of [0, h - 1]) { const i = (y * w + x) * 3; s[0].push(rgb[i]); s[1].push(rgb[i + 1]); s[2].push(rgb[i + 2]) }
    for (let c = 0; c < 3; c++) bg[c] = median(s[c])
  }
  const subject = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    const j = i * 3
    const d = Math.max(Math.abs(rgb[j] - bg[0]), Math.abs(rgb[j + 1] - bg[1]), Math.abs(rgb[j + 2] - bg[2]))
    subject[i] = d > o.floodThreshold ? 1 : 0
  }
  const { labels, sizes } = components(subject, w, h, 1)
  const minSize = n * 0.0008
  const boxes = Array.from({ length: cols * rows }, () => null)
  const stats = sizes.map(() => ({ sx: 0, sy: 0, x0: w, y0: h, x1: 0, y1: 0 }))
  for (let i = 0; i < n; i++) {
    const l = labels[i]
    if (l < 0 || sizes[l] < minSize) continue
    const x = i % w
    const y = (i / w) | 0
    const s = stats[l]
    s.sx += x; s.sy += y
    if (x < s.x0) s.x0 = x
    if (y < s.y0) s.y0 = y
    if (x > s.x1) s.x1 = x
    if (y > s.y1) s.y1 = y
  }
  const owner = new Int32Array(sizes.length).fill(-1)
  sizes.forEach((size, l) => {
    if (size < minSize) return
    const s = stats[l]
    const c = Math.min(cols - 1, Math.floor((s.sx / size / w) * cols))
    const r = Math.min(rows - 1, Math.floor((s.sy / size / h) * rows))
    const k = c * rows + r
    owner[l] = k
    const b = boxes[k] ?? { x0: w, y0: h, x1: 0, y1: 0 }
    boxes[k] = { x0: Math.min(b.x0, s.x0), y0: Math.min(b.y0, s.y0), x1: Math.max(b.x1, s.x1), y1: Math.max(b.y1, s.y1) }
  })
  return { bg, boxes, labels, owner }
}

/**
 * Crop a cell's subject into a square canvas of `side` px centred on its box,
 * painting pixels that belong to other cells' subjects with the backdrop colour.
 */
export function cropSubject(rgb, w, h, located, cellIndex, side) {
  const { bg, boxes, labels, owner } = located
  const b = boxes[cellIndex]
  const cx = Math.round((b.x0 + b.x1) / 2)
  const cy = Math.round((b.y0 + b.y1) / 2)
  const out = Buffer.alloc(side * side * 3)
  const x0 = cx - (side >> 1)
  const y0 = cy - (side >> 1)
  for (let y = 0; y < side; y++)
    for (let x = 0; x < side; x++) {
      const sx = x0 + x
      const sy = y0 + y
      const o = (y * side + x) * 3
      let r = bg[0], g = bg[1], bl = bg[2]
      if (sx >= 0 && sy >= 0 && sx < w && sy < h) {
        const i = sy * w + sx
        const l = labels[i]
        if (!(l >= 0 && owner[l] >= 0 && owner[l] !== cellIndex)) {
          r = rgb[i * 3]; g = rgb[i * 3 + 1]; bl = rgb[i * 3 + 2]
        }
      }
      out[o] = r; out[o + 1] = g; out[o + 2] = bl
    }
  return out
}

export async function cutoutCell(rgb, w, h, options = {}) {
  const o = { ...DEFAULTS, ...options }
  const n = w * h

  // 1. backdrop colour
  const border = [[], [], []]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (x > 1 && y > 1 && x < w - 2 && y < h - 2) continue
      const i = (y * w + x) * 3
      border[0].push(rgb[i]); border[1].push(rgb[i + 1]); border[2].push(rgb[i + 2])
    }
  const bg = border.map(median)

  const dist = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    const j = i * 3
    dist[i] = Math.max(Math.abs(rgb[j] - bg[0]), Math.abs(rgb[j + 1] - bg[1]), Math.abs(rgb[j + 2] - bg[2]))
  }

  // 2. flood from the border through near-backdrop pixels
  // mask: 1 = subject, 0 = background
  const mask = new Uint8Array(n).fill(1)
  const stack = new Int32Array(n)
  let sp = 0
  const seed = (i) => {
    if (mask[i] === 1 && dist[i] <= o.floodThreshold) {
      mask[i] = 0
      stack[sp++] = i
    }
  }
  for (let x = 0; x < w; x++) { seed(x); seed((h - 1) * w + x) }
  for (let y = 0; y < h; y++) { seed(y * w); seed(y * w + w - 1) }
  while (sp) {
    const p = stack[--sp]
    const x = p % w
    const y = (p / w) | 0
    if (x > 0) seed(p - 1)
    if (x < w - 1) seed(p + 1)
    if (y > 0) seed(p - w)
    if (y < h - 1) seed(p + w)
  }

  // 3. enclosed holes that are essentially pure backdrop
  let holePx = 0
  {
    const candidate = new Uint8Array(n)
    for (let i = 0; i < n; i++) candidate[i] = mask[i] === 1 && dist[i] <= o.holeThreshold ? 1 : 0
    const { labels, sizes } = components(candidate, w, h, 1)
    const minArea = o.minHoleAreaRatio * n
    for (let i = 0; i < n; i++) {
      const l = labels[i]
      if (l >= 0 && sizes[l] >= minArea) {
        mask[i] = 0
        holePx++
      }
    }
  }

  // 4. drop tiny islands
  let islandsRemoved = 0
  {
    const { labels, sizes } = components(mask, w, h, 1)
    const largest = Math.max(0, ...sizes)
    const keep = sizes.map((s) => s >= largest * o.minIslandRatio)
    islandsRemoved = keep.filter((k) => !k).length
    for (let i = 0; i < n; i++) if (labels[i] >= 0 && !keep[labels[i]]) mask[i] = 0
  }

  // 5. alpha with a soft one-pixel edge, colour decontaminated against the backdrop
  const alpha = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    if (!mask[i]) continue
    const x = i % w
    const y = (i / w) | 0
    const edge =
      (x > 0 && !mask[i - 1]) || (x < w - 1 && !mask[i + 1]) || (y > 0 && !mask[i - w]) || (y < h - 1 && !mask[i + w])
    alpha[i] = edge ? Math.min(1, Math.max(0.35, (dist[i] - 2) / 26)) : 1
  }

  // 6. place the subject on a shared square canvas: centred, base on a common baseline
  const outlines = o.outlines ?? [{ name: 'sticker', radius: Math.max(5, Math.round(w * o.outlineRatio)), color: [255, 255, 255] }]
  const maxR = Math.max(0, ...outlines.map((l) => l.radius))
  const P = o.pad ?? maxR + 3
  const W = w + 2 * P
  const H = h + 2 * P
  let bx0 = w, by0 = h, bx1 = -1, by1 = -1
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (alpha[y * w + x] >= 0.5) {
        if (x < bx0) bx0 = x
        if (x > bx1) bx1 = x
        if (y < by0) by0 = y
        if (y > by1) by1 = y
      }
  const ox = Math.round(W / 2 - (bx0 + bx1 + 1) / 2)
  const oy = H - P - (by1 + 1)

  // subject colour and alpha in canvas space (decontaminated against the backdrop)
  const sa = new Float32Array(W * H)
  const sc = new Uint8ClampedArray(W * H * 3)
  const solid = new Uint8Array(W * H)
  let bgPx = 0
  for (let i = 0; i < n; i++) if (!mask[i]) bgPx++
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      const a = alpha[i]
      if (a <= 0) continue
      const X = x + ox
      const Y = y + oy
      if (X < 0 || Y < 0 || X >= W || Y >= H) continue
      const k = Y * W + X
      const j = i * 3
      sa[k] = a
      sc[k * 3] = bg[0] + (rgb[j] - bg[0]) / a
      sc[k * 3 + 1] = bg[1] + (rgb[j + 1] - bg[1]) / a
      sc[k * 3 + 2] = bg[2] + (rgb[j + 2] - bg[2]) / a
      if (a >= 0.5) solid[k] = 1
    }

  // distance to the nearest solid subject pixel, up to maxR + 1
  const distTo = new Float32Array(W * H).fill(Infinity)
  if (maxR > 0) {
    const offsets = []
    for (let dy = -maxR - 1; dy <= maxR + 1; dy++)
      for (let dx = -maxR - 1; dx <= maxR + 1; dx++) {
        const d = Math.hypot(dx, dy)
        if (d <= maxR + 1) offsets.push([dx, dy, d])
      }
    offsets.sort((a, b) => a[2] - b[2])
    for (let Y = 0; Y < H; Y++)
      for (let X = 0; X < W; X++) {
        const k = Y * W + X
        if (solid[k]) { distTo[k] = 0; continue }
        for (const [dx, dy, d] of offsets) {
          const xx = X + dx
          const yy = Y + dy
          if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue
          if (solid[yy * W + xx]) { distTo[k] = d; break }
        }
      }
  }

  const render = (radius, color) => {
    const out = Buffer.alloc(W * H * 4)
    for (let k = 0; k < W * H; k++) {
      const a = sa[k]
      const outline = radius > 0 ? Math.min(1, Math.max(0, radius + 0.5 - distTo[k])) : 0
      const A = a + outline * (1 - a)
      if (A <= 0) continue
      const o4 = k * 4
      for (let c = 0; c < 3; c++) out[o4 + c] = Math.round((sc[k * 3 + c] * a + color[c] * outline * (1 - a)) / A)
      out[o4 + 3] = Math.round(A * 255)
    }
    return out
  }

  const layers = {}
  layers.cutout = render(0, [0, 0, 0])
  for (const l of outlines) layers[l.name] = render(l.radius, l.color)

  return {
    rgba: layers[outlines[0]?.name ?? 'cutout'],
    layers,
    width: W,
    height: H,
    stats: {
      backdrop: bg,
      backgroundPct: Math.round((bgPx / n) * 1000) / 10,
      holePx,
      islandsRemoved,
      outlinePx: Object.fromEntries(outlines.map((l) => [l.name, l.radius])),
      subjectBox: { x: bx0 + ox, y: by0 + oy, width: bx1 - bx0 + 1, height: by1 - by0 + 1 },
    },
  }
}
