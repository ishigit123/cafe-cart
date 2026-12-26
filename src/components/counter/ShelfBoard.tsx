import type { CSSProperties } from 'react'
import type { CounterConfig } from '../../domain/types'
import s from './ProductShelf.module.css'

/**
 * The display board. A bakery can supply its own image (counter.shelf.image),
 * use this built-in board, or choose 'floating' for products with contact
 * shadows only. The built-in board is a lightweight SVG: a slim oak plank seen
 * slightly from above, with a curved front edge, fine grain and a soft shadow.
 */
export function ShelfBoard({ config }: { config: CounterConfig['shelf'] }) {
  if (config.mode === 'floating') return null
  if (config.image) {
    const { width, height } = config.image
    // Absolutely positioned: the image's transparent padding never adds layout
    // height. Its baseline line is pinned to the products' baseline.
    const style = {
      '--shelf-ratio': height / width,
      '--shelf-baseline': config.baseline ?? 0.5,
    } as CSSProperties
    return (
      <img
        className={s.boardImage}
        style={style}
        src={config.image.src}
        width={width}
        height={height}
        alt=""
        aria-hidden
        decoding="async"
        draggable={false}
      />
    )
  }
  return (
    <svg className={s.board} viewBox="0 0 1000 96" preserveAspectRatio="none" aria-hidden focusable="false">
      <defs>
        <linearGradient id="bb-board-top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c48a55" />
          <stop offset="0.55" stopColor="#a96b3a" />
          <stop offset="1" stopColor="#8c5229" />
        </linearGradient>
        <linearGradient id="bb-board-ends" x1="0" x2="1">
          <stop offset="0" stopColor="#5a2f14" stopOpacity="0.45" />
          <stop offset="0.12" stopColor="#5a2f14" stopOpacity="0" />
          <stop offset="0.88" stopColor="#5a2f14" stopOpacity="0" />
          <stop offset="1" stopColor="#5a2f14" stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id="bb-board-edge" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7c4421" />
          <stop offset="1" stopColor="#4f2610" />
        </linearGradient>
        <filter id="bb-board-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.0035 0.42" numOctaves="3" seed="7" result="n" />
          <feColorMatrix in="n" values="0 0 0 0 0.24  0 0 0 0 0.12  0 0 0 0 0.04  0 0 0 0.9 -0.32" />
          <feComposite in2="SourceGraphic" operator="in" />
        </filter>
        <filter id="bb-board-shadow" x="-5%" y="-100%" width="110%" height="300%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      <ellipse cx="500" cy="80" rx="470" ry="9" fill="#3b1d0c" opacity="0.28" filter="url(#bb-board-shadow)" />
      {/* top surface: the back edge is straight, the front edge bows towards the viewer */}
      <path d="M34 26C30 26 22 30 18 38c-3 6 4 12 12 13 150 14 320 20 470 20s320-6 470-20c8-1 15-7 12-13-4-8-12-12-16-12C800 18 650 15 500 15S200 18 34 26Z" fill="url(#bb-board-top)" />
      <path d="M34 26C30 26 22 30 18 38c-3 6 4 12 12 13 150 14 320 20 470 20s320-6 470-20c8-1 15-7 12-13-4-8-12-12-16-12C800 18 650 15 500 15S200 18 34 26Z" fill="#000" filter="url(#bb-board-grain)" opacity="0.55" />
      {/* thin front edge */}
      <path d="M30 51c150 14 320 20 470 20s320-6 470-20c6-.6 11-4 12-8 1 6 0 12-4 15-3 3-6 4-9 4.5C820 76 660 82 500 82S180 76 29 62.5c-3-.5-6-1.5-9-4.5-4-3-5-9-4-15 1 4 6 7.4 14 8Z" fill="url(#bb-board-edge)" />
      {/* catch-light along the front lip */}
      <path d="M40 52.5c150 13.6 310 19.4 460 19.4s310-5.8 460-19.4" fill="none" stroke="#e2b07c" strokeOpacity="0.55" strokeWidth="1.4" />
      <path d="M34 26C30 26 22 30 18 38c-3 6 4 12 12 13 150 14 320 20 470 20s320-6 470-20c8-1 15-7 12-13-4-8-12-12-16-12C800 18 650 15 500 15S200 18 34 26Z" fill="url(#bb-board-ends)" />
    </svg>
  )
}
