#!/usr/bin/env node
// Generates optimised image derivatives from the committed originals in assets/.
//
//   node scripts/images/build-images.mjs          incremental (skips unchanged jobs)
//   node scripts/images/build-images.mjs --force  regenerate everything
//   node scripts/images/build-images.mjs --qa     also write cutout QA contact sheets
//                                          (default review/cutouts, override with --qa-dir=<dir>)
//
// The active bakery comes from VITE_BAKERY_ID (or BAKERY), default butter-bloom.
// Its jobs live in src/clients/<id>/images.config.mjs. Switching bakery clears
// public/images first, so a build only ever contains that bakery's images.
//
// Never upscales, keeps aspect ratios, and records cutout review status in
// scripts/images/cutout-review.json so rejected cutouts fall back to framed photos.

import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { cutoutCell, cropSubject, locateSubjects } from './cutout.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const argv = process.argv.slice(2)
const args = new Set(argv)
const force = args.has('--force')
const qa = args.has('--qa')
const qaDirArg = argv.find((a) => a.startsWith('--qa-dir='))?.slice('--qa-dir='.length)

const bakeryId = process.env.VITE_BAKERY_ID ?? process.env.BAKERY ?? 'butter-bloom'
if (!/^[a-z0-9-]+$/.test(bakeryId)) throw new Error(`Invalid bakery id "${bakeryId}"`)
const jobsFile = path.join(root, 'src', 'clients', bakeryId, 'images.config.mjs')
const { jobs, OUTPUT_DIR, IMAGE_SET } = await import(pathToFileURL(jobsFile).href)
// Bakeries may share one image set (e.g. test fixtures reuse the demo's images).
const imageSet = IMAGE_SET ?? bakeryId

const outRoot = path.join(root, OUTPUT_DIR)
// Build metadata lives outside public/ so it is never deployed.
const metaDir = path.join(root, '.image-cache')
const cachePath = path.join(metaDir, 'cache.json')
const reviewPath = path.join(root, 'scripts', 'images', 'cutout-review.json')
const manifestPath = path.join(metaDir, 'manifest.json')

const hexToRgb = (hex) => {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch {
    return fallback
  }
}

async function jobKey(job) {
  if (job.type === 'copy') {
    const h = createHash('sha1').update(JSON.stringify(job))
    for (const f of job.files) h.update(await readFile(path.join(root, job.sourceDir, f)))
    return h.digest('hex')
  }
  const src = await readFile(path.join(root, job.source))
  // job.source is relative to the project root
  const script = await readFile(fileURLToPath(import.meta.url))
  const lib = await readFile(path.join(root, 'scripts', 'images', 'cutout.mjs'))
  return createHash('sha1').update(src).update(JSON.stringify(job)).update(script).update(lib).digest('hex')
}

/** Median colour of the outer 3px frame — used as the paper/background colour. */
async function borderMedian(input) {
  const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = info
  const ch = [[], [], []]
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x > 2 && y > 2 && x < w - 3 && y < h - 3) continue
      const i = (y * w + x) * 3
      ch[0].push(data[i]); ch[1].push(data[i + 1]); ch[2].push(data[i + 2])
    }
  }
  return ch.map((c) => c.sort((a, b) => a - b)[c.length >> 1])
}

/** Scale channels so the measured paper colour maps exactly to the page colour. */
async function colourMatched(job) {
  const input = path.join(root, job.source)
  if (!job.matchBackgroundTo) return sharp(input)
  const from = await borderMedian(input)
  const to = hexToRgb(job.matchBackgroundTo)
  const gains = from.map((f, i) => to[i] / Math.max(1, f))
  const buf = await sharp(input).removeAlpha().linear(gains, [0, 0, 0]).toBuffer()
  return sharp(buf)
}

const sizesFor = (widths, sourceWidth) => {
  const capped = widths.filter((w) => w <= sourceWidth)
  if (!capped.includes(Math.min(sourceWidth, Math.max(...widths)))) capped.push(Math.min(sourceWidth, Math.max(...widths)))
  return [...new Set(capped)].sort((a, b) => a - b)
}

async function runResponsive(job, manifest) {
  const meta = await sharp(path.join(root, job.source)).metadata()
  const dir = path.join(outRoot, job.outDir)
  await mkdir(dir, { recursive: true })
  const base = await (await colourMatched(job)).toBuffer()
  const widths = sizesFor(job.widths, meta.width)
  const files = []
  for (const w of widths) {
    const h = Math.round((meta.height * w) / meta.width)
    const file = `${job.baseName}-${w}.webp`
    await sharp(base)
      .resize({ width: w, withoutEnlargement: true, kernel: 'lanczos3' })
      .webp({ quality: job.webp?.quality ?? 82, effort: 6, smartSubsample: true })
      .toFile(path.join(dir, file))
    files.push({ src: `/images/${job.outDir}/${file}`, width: w, height: h })
  }
  let fallback
  if (job.jpegFallbackWidth) {
    const w = Math.min(job.jpegFallbackWidth, meta.width)
    const file = `${job.baseName}-${w}.jpg`
    await sharp(base)
      .resize({ width: w, withoutEnlargement: true })
      .jpeg({ quality: 86, mozjpeg: true })
      .toFile(path.join(dir, file))
    fallback = { src: `/images/${job.outDir}/${file}`, width: w, height: Math.round((meta.height * w) / meta.width) }
  }
  manifest[job.id] = { width: meta.width, height: meta.height, webp: files, fallback }
  console.log(`  ${job.id}: ${widths.join(', ')}w`)
}

/**
 * Ready-made web assets (e.g. an approved art pack): copied as they are, with
 * no resizing, background removal or sticker processing. Only the files a
 * bakery lists are copied, so nothing unused reaches its build.
 */
async function runCopy(job, manifest) {
  const entries = {}
  for (const f of job.files) {
    const to = path.join(outRoot, job.outDir, f)
    await mkdir(path.dirname(to), { recursive: true })
    await copyFile(path.join(root, job.sourceDir, f), to)
    const meta = await sharp(to).metadata()
    entries[f] = { src: `/images/${job.outDir}/${f}`, width: meta.width, height: meta.height }
  }
  manifest[job.id] = entries
  console.log(`  ${job.id}: ${job.files.length} files copied`)
}

async function runCrop(job, manifest) {
  const dir = path.join(outRoot, job.outDir)
  await mkdir(dir, { recursive: true })
  const file = `${job.baseName}.jpg`
  await (await colourMatched(job))
    .extract({ left: job.left, top: job.top, width: job.width, height: job.height })
    .jpeg({ quality: 86, mozjpeg: true })
    .toFile(path.join(dir, file))
  manifest[job.id] = { src: `/images/${job.outDir}/${file}`, width: job.width, height: job.height }
  console.log(`  ${job.id}: ${job.width}x${job.height}`)
}

async function runSheet(job, manifest, review, qaTiles) {
  const input = path.join(root, job.source)
  const meta = await sharp(input).metadata()
  const dir = path.join(outRoot, job.outDir)
  await mkdir(dir, { recursive: true })
  const cw = meta.width / job.cols
  const chh = meta.height / job.rows
  const entries = {}

  // Product sheets: locate each subject so items that cross grid lines are cropped whole.
  let located, side, sheetRaw
  if (job.cutout) {
    sheetRaw = await sharp(input).removeAlpha().raw().toBuffer()
    located = locateSubjects(sheetRaw, meta.width, meta.height, job.cols, job.rows)
    const margin = Math.round(cw * 0.05)
    side = Math.max(
      ...located.boxes.filter(Boolean).map((b) => Math.max(b.x1 - b.x0, b.y1 - b.y0) + 1 + 2 * margin),
    )
  }

  for (let c = 0; c < job.cols; c++) {
    for (let r = 0; r < job.rows; r++) {
      const id = job.cells[c]?.[r]
      if (!id) continue
      let cell, width, height
      if (job.cutout) {
        if (!located.boxes[c * job.rows + r]) throw new Error(`No subject found for ${id}`)
        width = height = side
        const raw = cropSubject(sheetRaw, meta.width, meta.height, located, c * job.rows + r, side)
        cell = await sharp(raw, { raw: { width, height, channels: 3 } }).png().toBuffer()
        cell.raw = raw
      } else {
        const left = Math.round(c * cw)
        const top = Math.round(r * chh)
        width = Math.round((c + 1) * cw) - left
        height = Math.round((r + 1) * chh) - top
        cell = await sharp(input).extract({ left, top, width, height }).removeAlpha().png().toBuffer()
      }
      const entry = { sheet: job.source, col: c, row: r, width, height, framed: [] }

      const widths = job.widths ? sizesFor(job.widths, width) : [width]
      for (const w of widths) {
        // single native-size outputs get a stable name; responsive sets carry the width
        const file = widths.length === 1 ? `${id}.webp` : `${id}-${w}.webp`
        await sharp(cell)
          .resize({ width: w, withoutEnlargement: true, kernel: 'lanczos3' })
          .webp({ quality: job.webp?.quality ?? 84, effort: 6, smartSubsample: true })
          .toFile(path.join(dir, file))
        entry.framed.push({ src: `/images/${job.outDir}/${file}`, width: w, height: Math.round((height * w) / width) })
      }

      if (job.cutout) {
        const outlines = (job.stickers ?? []).map((s) => ({
          name: s.name,
          radius: Math.max(1, Math.round(width * s.widthRatio)),
          color: hexToRgb(s.color),
        }))
        const result = await cutoutCell(cell.raw, width, height, {
          ...job.cutoutOverrides?.[id],
          outlines,
          pad: job.canvasPad,
        })
        const files = {}
        for (const [layer, rgba] of Object.entries(result.layers)) {
          const file = `${id}-${layer}.webp`
          await sharp(rgba, { raw: { width: result.width, height: result.height, channels: 4 } })
            .webp({ quality: job.webp?.quality ?? 88, alphaQuality: 100, effort: 6, smartSubsample: true })
            .toFile(path.join(dir, file))
          files[layer] = `/images/${job.outDir}/${file}`
        }
        const status = review[id]?.status ?? 'pending'
        entry.cutout = { files, width: result.width, height: result.height, status, stats: result.stats }
        if (!review[id]) review[id] = { status: 'pending', note: '' }
        qaTiles.push({ id, cell, cutout: result, status })
      }
      entries[id] = entry
    }
  }
  manifest[job.id] = entries
  console.log(`  ${job.id}: ${Object.keys(entries).length} cells${job.cutout ? ' (+ cutouts)' : ''}`)
}

/** Contact sheet: original | shelf sticker on cream | bare cutout on espresso (reveals halos and white fringes). */
async function writeQaSheet(tiles) {
  if (!tiles.length) return
  const qaDir = path.resolve(root, qaDirArg ?? path.join('review', 'cutouts'))
  await mkdir(qaDir, { recursive: true })
  const tileSize = 340
  const pad = 10
  const label = 26
  const W = pad + 3 * (tileSize + pad)
  const rowH = tileSize + label + pad
  const composites = []
  for (const [i, t] of tiles.entries()) {
    const y = pad + i * rowH
    const fit = (buf, opts) =>
      sharp(buf, opts).resize(tileSize, tileSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer()
    const raw = { raw: { width: t.cutout.width, height: t.cutout.height, channels: 4 } }
    const sticker = await fit(t.cutout.rgba, raw)
    const bare = await fit(t.cutout.layers.cutout, raw)
    const bg = (hex, img) =>
      sharp({ create: { width: tileSize, height: tileSize, channels: 4, background: hex } }).composite([{ input: img }]).png().toBuffer()
    composites.push({ input: await fit(t.cell), left: pad, top: y })
    composites.push({ input: await bg('#FFF8E9', sticker), left: pad * 2 + tileSize, top: y })
    composites.push({ input: await bg('#482414', bare), left: pad * 3 + tileSize * 2, top: y })
    const text = `${t.id}  ·  review: ${t.status}  ·  bg removed ${t.cutout.stats.backgroundPct}%  holes ${t.cutout.stats.holePx}px`
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${label}"><text x="${pad}" y="18" font-family="Segoe UI, sans-serif" font-size="15" fill="#482414">${text}</text></svg>`
    composites.push({ input: Buffer.from(svg), left: 0, top: y + tileSize + 2 })
  }
  const H = pad + tiles.length * rowH
  // split into pages of 5 rows so each is easy to inspect
  const perPage = 5
  for (let p = 0; p * perPage < tiles.length; p++) {
    const top = pad + p * perPage * rowH
    const height = Math.min(perPage * rowH, H - top)
    const full = await sharp({ create: { width: W, height: H, channels: 3, background: '#e8e2d6' } })
      .composite(composites)
      .png()
      .toBuffer()
    await sharp(full).extract({ left: 0, top: Math.max(0, top - pad), width: W, height: height + pad }).png()
      .toFile(path.join(qaDir, `cutouts-${p + 1}.png`))
  }
  console.log(`  QA contact sheets written to ${path.relative(process.cwd(), qaDir)}`)
}

// Only manage image files previously recorded by the generator. A retired job
// can share filenames with its replacement, so compare the complete sets.
function generatedFiles(entry, files = new Set()) {
  if (typeof entry === 'string' && entry.startsWith('/images/')) {
    const file = path.resolve(outRoot, entry.slice('/images/'.length))
    if (!file.startsWith(outRoot + path.sep) || !/\.(webp|png|jpe?g|svg|avif)$/i.test(file)) {
      throw new Error('Invalid image output in manifest: ' + entry)
    }
    files.add(file)
  } else if (entry && typeof entry === 'object') {
    for (const value of Object.values(entry)) generatedFiles(value, files)
  }
  return files
}

async function main() {
  await mkdir(metaDir, { recursive: true })
  const activePath = path.join(metaDir, 'active-bakery.txt')
  const previous = await readFile(activePath, 'utf8').catch(() => '')
  const switched = previous.trim() !== imageSet
  if (switched) {
    await rm(outRoot, { recursive: true, force: true })
    console.log(`Images: switched to image set "${imageSet}", regenerating`)
  }
  await mkdir(outRoot, { recursive: true })
  const cache = force || switched ? {} : await readJson(cachePath, {})
  const manifest = switched ? {} : await readJson(manifestPath, {})
  const previousFiles = generatedFiles(manifest)
  const activeIds = new Set(jobs.map(job => job.id))
  for (const record of [manifest, cache]) {
    for (const id of Object.keys(record)) if (!activeIds.has(id)) delete record[id]
  }
  const review = await readJson(reviewPath, {})
  const qaTiles = []
  console.log('Building images…')
  for (const job of jobs) {
    const key = await jobKey(job)
    const upToDate = cache[job.id] === key && manifest[job.id] && !(qa && job.cutout)
      && [...generatedFiles(manifest[job.id])].every(file => existsSync(file))
    if (upToDate) {
      // keep manifest cutout statuses in sync with the review file
      if (job.cutout) for (const [id, e] of Object.entries(manifest[job.id])) if (e.cutout) e.cutout.status = review[id]?.status ?? 'pending'
      console.log(`  ${job.id}: up to date`)
      continue
    }
    if (job.type === 'responsive') await runResponsive(job, manifest)
    else if (job.type === 'crop') await runCrop(job, manifest)
    else if (job.type === 'sheet') await runSheet(job, manifest, review, qaTiles)
    else if (job.type === 'copy') await runCopy(job, manifest)
    cache[job.id] = key
  }
  const currentFiles = generatedFiles(manifest)
  for (const file of previousFiles) {
    if (!currentFiles.has(file)) await rm(file, { force: true })
  }
  if (qa) await writeQaSheet(qaTiles)
  await writeFile(manifestPath, JSON.stringify(manifest, null, 2))
  await writeFile(cachePath, JSON.stringify(cache, null, 2))
  await writeFile(reviewPath, JSON.stringify(review, null, 2) + '\n')
  await writeFile(activePath, imageSet)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
