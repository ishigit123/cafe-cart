#!/usr/bin/env node
// Measures the transparent margin around each transparent product image, so a
// bakery's catalogue can set `baseInset` (the empty share below the visible
// base) and every product stands on the shelf by its real bottom edge.
//   node scripts/images/measure-image-padding.mjs public/images/products
// Prints one line per PNG/WebP: size, then top, bottom, left and right margins
// as shares of the image (0.029 = 2.9 %). Read-only: nothing is written.
import { readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const dir = process.argv[2]
if (!dir || !statSync(dir, { throwIfNoEntry: false })?.isDirectory()) {
  console.error('usage: node scripts/images/measure-image-padding.mjs <folder of transparent images>')
  process.exit(1)
}
const ALPHA = 40 // pixels fainter than this count as empty (soft shadow fringes)

for (const file of readdirSync(dir).filter((f) => /\.(png|webp)$/i.test(f)).sort()) {
  const { data, info } = await sharp(path.join(dir, file)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width: w, height: h, channels: c } = info
  let top = h
  let bottom = -1
  let left = w
  let right = -1
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * c + 3] > ALPHA) {
        if (y < top) top = y
        if (y > bottom) bottom = y
        if (x < left) left = x
        if (x > right) right = x
      }
    }
  }
  if (bottom < 0) {
    console.log(`${file.padEnd(40)} ${w}x${h}  fully transparent`)
    continue
  }
  const f = (v) => v.toFixed(3)
  console.log(
    `${file.padEnd(40)} ${w}x${h}  top ${f(top / h)}  baseInset ${f((h - 1 - bottom) / h)}  left ${f(left / w)}  right ${f((w - 1 - right) / w)}`,
  )
}
