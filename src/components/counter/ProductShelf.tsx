import { ArrowLeft, ArrowRight } from 'lucide-react'
import { animate, AnimatePresence, m, useIsPresent, useMotionValue, useReducedMotion, type MotionValue } from 'motion/react'
import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type ForwardedRef } from 'react'
import type { Category, Product } from '../../domain/types'
import { fill, layoutOffsets, shortestStep, stepIndex } from '../../services/catalogue/counterModel'
import { useBakery } from '../../state/bakeryContext'
import { Decorations } from './Decorations'
import { ShelfBoard } from './ShelfBoard'
import { ShelfItem, SETTLE } from './ShelfItem'
import s from './ProductShelf.module.css'

interface Props {
  category: Category
  products: Product[]
  index: number
  onSelect: (productId: string) => void
  onOpen: (product: Product, origin: HTMLElement | null) => void
}

/** Distance from the centre to a side product, in product-box widths: a close group, as in the reference. */
const SPREAD = 0.76

/**
 * The revolving display. The board stays still; each category's products live
 * in their own layer so a category change can turn the old set away while the
 * new one turns in. Navigation: arrows, clicking a neighbour, drag/swipe and
 * the arrow keys. There is no autoplay.
 */
export const ProductShelf = forwardRef(function ProductShelf(
  { category, products, index, onSelect, onOpen }: Props,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const { bakery } = useBakery()
  const copy = bakery.copy.counter
  const n = products.length
  const [firstCategory] = useState(category.id)
  const product = products[index]

  const step = (delta: number) => {
    const next = stepIndex(n, index, delta)
    const target = products[next]
    if (target && next !== index) onSelect(target.id)
  }

  const label = fill(copy.carouselLabel, { category: category.label })

  return (
    <div ref={ref} className={s.shelf} role="region" aria-roledescription="carousel" aria-label={label}>
      <div className={s.stage}>
        <ShelfBoard config={bakery.counter.shelf} />
        <AnimatePresence initial={false}>
          <ShelfLayer
            key={category.id}
            category={category}
            products={products}
            index={index}
            entering={category.id !== firstCategory}
            step={step}
            onOpen={onOpen}
          />
        </AnimatePresence>
        {n > 1 && (
          <>
            <button
              type="button"
              className={`${s.arrow} ${s.prev}`}
              onClick={() => step(-1)}
              disabled={n < 3 && index === 0}
              aria-label={copy.previous}
            >
              <ArrowLeft aria-hidden size={20} strokeWidth={1.7} />
            </button>
            <button
              type="button"
              className={`${s.arrow} ${s.next}`}
              onClick={() => step(1)}
              disabled={n < 3 && index === n - 1}
              aria-label={copy.next}
            >
              <ArrowRight aria-hidden size={20} strokeWidth={1.7} />
            </button>
          </>
        )}
      </div>
      {product && (
        <p className="visually-hidden" aria-live="polite" aria-atomic="true">
          {fill(copy.position, { name: product.name, n: index + 1, total: n })}
        </p>
      )}
    </div>
  )
})

interface LayerProps {
  category: Category
  products: Product[]
  index: number
  entering: boolean
  step: (delta: number) => void
  onOpen: (product: Product, origin: HTMLElement | null) => void
}

interface Gesture {
  id: number
  x0: number
  y0: number
  unit: number
  mode: 'pending' | 'drag'
  lastX: number
  lastT: number
  v: number
}

function ShelfLayer({ category, products, index, entering, step, onOpen }: LayerProps) {
  const { bakery } = useBakery()
  const copy = bakery.copy.counter
  const reduceMotion = useReducedMotion() ?? false
  const n = products.length
  const offsets = layoutOffsets(n, index)
  const drag = useMotionValue(0)
  const layerRef = useRef<HTMLDivElement>(null)
  const suppressClick = useRef(false)
  // a layer turning away after a category change no longer takes input
  const present = useIsPresent()

  // Direction of the latest move (+1 forwards), derived when the index changes.
  const [track, setTrack] = useState({ index, dir: 0 })
  if (track.index !== index) setTrack({ index, dir: Math.sign(shortestStep(n, track.index, index)) })

  // Native listeners (pointer + keys) read the latest props through a ref.
  const latest = useRef({ step, n, index, present })
  useLayoutEffect(() => {
    latest.current = { step, n, index, present }
  })

  useEffect(() => {
    const el = layerRef.current
    const region = el?.closest<HTMLElement>('[aria-roledescription="carousel"]')
    if (!el || !region) return
    let g: Gesture | null = null

    const release = (commit: boolean) => {
      const { n, index, step } = latest.current
      if (!g) return
      const wasDrag = g.mode === 'drag'
      const unit = g.unit
      const v = g.v
      g = null
      if (!wasDrag) return
      suppressClick.current = true
      window.setTimeout(() => (suppressClick.current = false), 0)
      const d = drag.get()
      // project the throw a little so a quick flick counts, but never by more
      // than about half a product: a drag of one product moves one product
      const throwBy = Math.max(-0.45, Math.min(0.45, (v * 160) / unit))
      const projected = d + throwBy
      let k = commit ? -Math.round(projected) : 0
      if (commit && k === 0 && (Math.abs(d) > 0.2 || Math.abs(v) > 0.45)) k = projected < 0 ? 1 : -1
      k = Math.max(-2, Math.min(2, k))
      if (k !== 0 && stepIndex(n, index, k) !== index) step(k)
      animate(drag, 0, { duration: SETTLE, ease: [0.22, 0.75, 0.25, 1] })
    }

    const down = (e: PointerEvent) => {
      if (!latest.current.present || latest.current.n < 2 || (e.pointerType === 'mouse' && e.button !== 0)) return
      const box = el.querySelector<HTMLElement>('[data-slot]')
      const unit = (box?.offsetWidth ?? 300) * SPREAD
      g = { id: e.pointerId, x0: e.clientX, y0: e.clientY, unit, mode: 'pending', lastX: e.clientX, lastT: e.timeStamp, v: 0 }
    }
    const move = (e: PointerEvent) => {
      if (!g || g.id !== e.pointerId) return
      const dx = e.clientX - g.x0
      const dy = e.clientY - g.y0
      if (g.mode === 'pending') {
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          g.mode = 'drag'
          region.setPointerCapture?.(e.pointerId)
        } else if (Math.abs(dy) > 10) {
          g = null // vertical: leave it to native scrolling
          return
        } else return
      }
      const { n, index } = latest.current
      let d = dx / g.unit
      // two products don't wrap: resist past the ends
      if (n < 3 && ((index === 0 && d > 0) || (index === n - 1 && d < 0))) d *= 0.3
      drag.set(Math.max(-1.4, Math.min(1.4, d)))
      const dt = e.timeStamp - g.lastT
      if (dt > 0) g.v = 0.7 * ((e.clientX - g.lastX) / dt) + 0.3 * g.v
      g.lastX = e.clientX
      g.lastT = e.timeStamp
      e.preventDefault()
    }
    const up = () => release(true)
    // Touch pointers start implicitly captured by the touched button; moving the
    // capture to the region fires lostpointercapture on that button, which bubbles
    // here. Only the region losing its own capture ends the gesture.
    const lost = (e: PointerEvent) => {
      if (e.target === region) release(true)
    }
    const cancel = () => release(false)
    const click = (e: MouseEvent) => {
      if (suppressClick.current) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    const key = (e: KeyboardEvent) => {
      if (!latest.current.present || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return
      if ((e.target as HTMLElement | null)?.closest('input, textarea, select')) return
      e.preventDefault()
      latest.current.step(e.key === 'ArrowRight' ? 1 : -1)
    }

    region.addEventListener('pointerdown', down)
    region.addEventListener('pointermove', move, { passive: false })
    region.addEventListener('pointerup', up)
    region.addEventListener('pointercancel', cancel)
    region.addEventListener('lostpointercapture', lost)
    region.addEventListener('click', click, true)
    region.addEventListener('keydown', key)
    return () => {
      region.removeEventListener('pointerdown', down)
      region.removeEventListener('pointermove', move)
      region.removeEventListener('pointerup', up)
      region.removeEventListener('pointercancel', cancel)
      region.removeEventListener('lostpointercapture', lost)
      region.removeEventListener('click', click, true)
      region.removeEventListener('keydown', key)
    }
  }, [drag])

  return (
    <m.div
      ref={layerRef}
      className={s.layer}
      data-category={category.id}
      inert={!present}
      initial={false}
      // the old set turns gently away to the left while the new one turns in
      exit={
        reduceMotion
          ? { opacity: 0, transition: { duration: 0.12 } }
          : { opacity: 0, x: '-5%', scale: 0.97, transition: { duration: 0.34, ease: [0.4, 0, 0.7, 0.4] } }
      }
    >
      <Decorations key={category.id} decorations={category.decorations ?? []} />
      {products.map((p, i) => (
        <ShelfItem
          key={p.id}
          product={p}
          offset={offsets[i] ?? 0}
          count={n}
          dir={track.dir}
          drag={drag as MotionValue<number>}
          spread={SPREAD}
          entering={entering}
          reduceMotion={reduceMotion}
          labels={{
            open: fill(copy.openProduct, { name: p.name }),
            show: fill(copy.showProduct, { name: p.name }),
          }}
          onActivate={(offset, el) => {
            if (offset === 0) onOpen(p, el)
            else step(offset)
          }}
        />
      ))}
    </m.div>
  )
}
