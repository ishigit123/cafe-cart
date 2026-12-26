import { m } from 'motion/react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import type { Decoration } from '../../domain/types'
import s from './Decorations.module.css'

const mobileRank = (all: Decoration[], i: number) => all.slice(0, i).filter((d) => d.mobile).length
const EASE_OUT = [0.22, 0.75, 0.25, 1] as const

/**
 * Floating ingredients around the shelf, placed from data. Each has its own
 * idle motion (drift, sway, swing or float, from the decoration's config) on
 * its own slow loop: duration and phase vary with its position in the list,
 * never with the category, so no two move in step. They turn in with a small
 * stagger after the products, leave with a quicker stagger, and stop moving
 * while the shelf is offscreen. Decorative only: hidden from assistive
 * technology and never clickable.
 */
export function Decorations({ decorations }: { decorations: Decoration[] }) {
  const layerRef = useRef<HTMLDivElement>(null)
  const [onscreen, setOnscreen] = useState(true)

  useEffect(() => {
    const el = layerRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(([entry]) => setOnscreen(entry?.isIntersecting ?? true), { rootMargin: '80px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  if (decorations.length === 0) return null
  return (
    <div ref={layerRef} className={s.layer} data-paused={!onscreen || undefined} aria-hidden>
      {decorations.map((d, i) => (
        <m.span
          key={`${d.image.src}-${i}`}
          // phones show at most two accents: the first two marked `mobile`
          className={`${s.item} ${d.mobile && mobileRank(decorations, i) < 2 ? '' : s.wideOnly}`}
          data-motion={d.motion ?? 'float'}
          style={
            {
              left: `${50 + d.x}%`,
              top: `${50 + d.y}%`,
              '--size': d.size,
              '--rot': `${d.rotate ?? 0}deg`,
              // independent timing: 4–6 s loops, 4–8 px of travel, varied phase
              '--float-dur': `${4 + ((i * 0.77) % 2)}s`,
              '--float-px': `${4 + ((i * 1.6) % 4)}px`,
              '--float-delay': `${-i * 1.3}s`,
            } as CSSProperties
          }
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1, transition: { delay: 0.24 + i * 0.08, duration: 0.5, ease: EASE_OUT } }}
          exit={{ opacity: 0, scale: 0.7, transition: { delay: i * 0.04, duration: 0.2, ease: 'easeIn' } }}
        >
          <span className={s.motion}>
            <img className={s.img} src={d.image.src} width={d.image.width} height={d.image.height} alt="" draggable={false} />
          </span>
        </m.span>
      ))}
    </div>
  )
}
