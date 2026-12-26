import { animate, m, useMotionValue, useTransform, type MotionValue } from 'motion/react'
import { useEffect, useState, type CSSProperties } from 'react'
import type { Product } from '../../domain/types'
import { placement, ringDelta } from '../../services/catalogue/counterModel'
import { ProductImage } from './ProductImage'
import s from './ProductShelf.module.css'

/** Seconds for one turn of the stand. */
export const TURN = 0.7
/** Seconds for a drag to settle back. */
export const SETTLE = 0.42
/** A turn from rest: a gentle start and a long, natural deceleration. */
const EASE_TURN = [0.45, 0.05, 0.2, 1] as const
/** A turn that interrupts another: it is already moving, so no slow start. */
const EASE_CONTINUE = [0.25, 0.6, 0.25, 1] as const
const EASE_OUT = [0.22, 0.75, 0.25, 1] as const

interface Props {
  product: Product
  /** Target position on the ring: 0 centre, ±1 sides, further is round the back. */
  offset: number
  /** Products on the ring, for wrapping. */
  count: number
  /** Direction of the latest step (+1 forwards), used when both ways round are equal. */
  dir: number
  /** Live drag, in offsets, shared by every product of the layer. */
  drag: MotionValue<number>
  spread: number
  /** True when this layer's category has just been chosen: the products turn in. */
  entering: boolean
  reduceMotion: boolean
  labels: { open: string; show: string }
  onActivate: (offset: number, el: HTMLElement) => void
}

/**
 * One product on the stand. Its position is a single number (`t`, its offset
 * on the ring) animated over time; x, y, scale, tilt, opacity, stacking and the
 * contact shadow are all functions of it (see placement()). Every product of a
 * layer animates its own `t` with the same timing and the same delta, so the
 * group turns as one, and an interrupted turn simply continues from wherever
 * the products are.
 */
export function ShelfItem({
  product,
  offset,
  count,
  dir,
  drag,
  spread,
  entering,
  reduceMotion,
  labels,
  onActivate,
}: Props) {
  const t = useMotionValue(offset)
  // 0 → 1 as a newly chosen category's products turn in
  const intro = useMotionValue(entering && !reduceMotion ? 0 : 1)
  const p = useTransform(() => placement(t.get() + drag.get(), spread, count))
  const x = useTransform(() => `${(p.get().x + (1 - intro.get()) * 0.22) * 100}%`)
  const y = useTransform(() => `${p.get().y * 100}%`)
  const scale = useTransform(() => p.get().scale * (0.94 + 0.06 * intro.get()))
  const rotate = useTransform(() => p.get().rotate)
  const opacity = useTransform(() => p.get().opacity * intro.get())
  const zIndex = useTransform(() => p.get().z)
  const visibility = useTransform(() => (p.get().opacity * intro.get() < 0.01 ? 'hidden' : 'visible'))
  const strength = product.display?.shadowStrength ?? 1
  const shadowOpacity = useTransform(() => Math.min(1, p.get().shadow * intro.get() * strength))
  // the shadow flattens and narrows a little more than the product as it recedes
  const shadowScale = useTransform(() => p.get().scale ** 1.25)

  // Mount the image once the product is near the front; keep it afterwards so
  // returning never flickers. Products waiting at the back stay unloaded.
  const [near, setNear] = useState(Math.abs(offset) <= 2)
  if (!near && Math.abs(offset) <= 2) setNear(true)

  useEffect(() => {
    if (!entering || reduceMotion) return
    const c = animate(intro, 1, { duration: 0.55, delay: 0.12 + Math.min(Math.abs(offset), 2) * 0.06, ease: EASE_OUT })
    return () => c.stop()
    // the entrance plays once, when the layer mounts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (reduceMotion) {
      t.jump(offset)
      return
    }
    const from = t.get()
    const delta = ringDelta(from, offset, count, dir)
    if (Math.abs(delta) < 1e-4) return
    // a long jump re-places products instead of spinning the whole stand
    if (Math.abs(delta) > 2.5) {
      t.jump(offset)
      return
    }
    // the previous turn was stopped by the cleanup, but its speed is still known
    const moving = Math.abs(t.getVelocity()) > 0.05
    const c = animate(t, from + delta, { duration: TURN, ease: moving ? EASE_CONTINUE : EASE_TURN })
    return () => c.stop()
  }, [offset, count, dir, reduceMotion, t])

  const centre = offset === 0
  const reachable = Math.abs(offset) === 1
  const hidden = !centre && !reachable

  return (
    <>
      <m.span
        className={s.shadow}
        data-shadow
        aria-hidden
        style={
          {
            x,
            y,
            scaleX: shadowScale,
            scaleY: shadowScale,
            opacity: shadowOpacity,
            '--shadow-w': product.display?.shadowWidth ?? 0.62,
          } as unknown as CSSProperties
        }
      />
      <m.div
        className={s.slot}
        data-slot
        style={{ x, y, scale, rotate, opacity, zIndex, visibility, pointerEvents: hidden ? 'none' : 'auto' }}
      >
        <button
          type="button"
          className={s.product}
          data-centre={centre}
          data-offset={offset}
          tabIndex={centre ? 0 : -1}
          aria-hidden={hidden || undefined}
          aria-label={centre ? labels.open : labels.show}
          onClick={(e) => onActivate(offset, e.currentTarget)}
        >
          <span
            className={s.adjust}
            style={
              {
                '--product-scale': product.display?.scale ?? 1,
                '--product-offset': `${product.display?.offsetY ?? 0}%`,
              } as CSSProperties
            }
          >
            {near && (
              <ProductImage
                product={product}
                decorative
                priority={Math.abs(offset) <= 1}
                sizes="(min-width: 900px) 360px, 62vw"
              />
            )}
          </span>
        </button>
      </m.div>
    </>
  )
}
