// Small hand-drawn line-art ornaments. All decorative (aria-hidden) and drawn with
// currentColor so they follow the theme.

import type { BrandMark as BrandMarkKind } from '../../../types/index'

interface SvgProps {
  className?: string
}

const CROISSANT = [
  // segmented crescent with its tips curling down
  'M4.2 18.4C2.4 14.6 5.6 10.6 10 9.6c2-4 6-5.4 10-5.4s8 1.4 10 5.4c4.4 1 7.6 5 5.8 8.8-2.6-1.8-5.4-1.9-7.6-.9-2.2 2-5 2.9-8.2 2.9s-6-.9-8.2-2.9c-2.2-1-5-.9-7.6.9Z',
  'M10 9.6c1.8 2.4 2.4 5 2.2 7.9',
  'M15.6 5.2c1 3.6 1.2 8.6.6 14.6',
  'M24.4 5.2c-1 3.6-1.2 8.6-.6 14.6',
  'M30 9.6c-1.8 2.4-2.4 5-2.2 7.9',
]

function CroissantStrokes({ width = 1.35 }: { width?: number }) {
  return (
    <g fill="none" stroke="currentColor" strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      {CROISSANT.map((d) => (
        <path key={d} d={d} />
      ))}
    </g>
  )
}

/** Croissant: segmented crescent, line-art. */
export function CroissantMark({ className }: SvgProps) {
  return (
    <svg className={className} viewBox="0 0 40 24" fill="none" aria-hidden focusable="false">
      <CroissantStrokes />
    </svg>
  )
}

/** Wheat sprig: stem with alternating grains. */
export function WheatMark({ className }: SvgProps) {
  const grains = [0, 1, 2, 3]
  return (
    <svg className={className} viewBox="0 0 26 40" fill="none" aria-hidden focusable="false">
      <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M13 38C13 26 13 16 13.4 6" />
        {grains.map((i) => {
          const y = 28 - i * 6.5
          return (
            <g key={i}>
              <path d={`M13 ${y}c-4-.6-6.4-3-6.8-6.6 3.8.3 6.3 2.6 6.8 6.6Z`} />
              <path d={`M13.2 ${y - 1}c4-.6 6.4-3 6.8-6.6-3.8.3-6.3 2.6-6.8 6.6Z`} />
            </g>
          )
        })}
        <path d="M13.4 6c-1.4-1.6-1.6-3.4-.6-5 1.3 1.4 1.5 3.2.6 5Z" />
      </g>
    </svg>
  )
}

export function BrandMark({ kind, className }: { kind: BrandMarkKind; className?: string }) {
  if (kind === 'croissant') return <CroissantMark className={className} />
  if (kind === 'wheat') return <WheatMark className={className} />
  return null
}

/** Loose hand-drawn underline; animate with stroke-dashoffset (pathLength = 1). */
export function HandUnderline({ className }: SvgProps) {
  return (
    <svg className={className} viewBox="0 0 220 16" preserveAspectRatio="none" fill="none" aria-hidden focusable="false">
      <path
        d="M3 10.5C38 5.2 86 3.6 128 4.6c30 .7 55 2.6 76 5.4 5 .7 9.6 1.4 13 2.2"
        pathLength={1}
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M24 12.8c40-4.2 92-5 146-2.4"
        pathLength={1}
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  )
}

/** Tiny hand-drawn heart with an overshooting stroke, like a pen sign-off. */
export function HandHeart({ className }: SvgProps) {
  return (
    <svg className={className} viewBox="0 0 24 22" fill="none" aria-hidden focusable="false">
      <path
        pathLength={1}
        d="M12.2 19.6C7.4 16.3 3 12.6 2.7 8.2 2.4 5 4.6 2.6 7.4 2.7c2.2.1 3.8 1.7 4.7 3.7.9-2.2 2.7-3.9 5-3.9 2.8 0 4.7 2.5 4.3 5.6-.6 4.6-5 8.2-9.4 11.3-.3.2-.8.1-1-.2"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** Small six-petal flower used between marquee items. */
export function Blossom({ className }: SvgProps) {
  return (
    <svg className={className} viewBox="0 0 20 20" fill="none" aria-hidden focusable="false">
      <g stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path key={a} d="M10 10c-1.6-2-1.6-4.6 0-6.6 1.6 2 1.6 4.6 0 6.6Z" transform={`rotate(${a} 10 10)`} />
        ))}
        <circle cx="10" cy="10" r="1.1" fill="currentColor" stroke="none" />
      </g>
    </svg>
  )
}

/** Circular bakery stamp with text set on a ring. */
export function BakerySeal({ ring, id, className }: { ring: string; id: string; className?: string }) {
  const text = ring.toUpperCase()
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden focusable="false">
      <defs>
        <path id={id} d="M60 60m-41 0a41 41 0 1 1 82 0a41 41 0 1 1-82 0" />
      </defs>
      <g fill="none" stroke="currentColor">
        <circle cx="60" cy="60" r="55" strokeWidth="1.6" />
        <circle cx="60" cy="60" r="51" strokeWidth="0.7" />
        <circle cx="60" cy="60" r="31" strokeWidth="0.9" />
      </g>
      <text
        fill="currentColor"
        fontFamily="var(--font-body)"
        fontSize="9.4"
        fontWeight="600"
        letterSpacing="2.1"
      >
        <textPath href={`#${id}`} startOffset="0" textLength="252" lengthAdjust="spacing">
          {text}
        </textPath>
      </text>
      <g transform="translate(42 49) scale(0.9)">
        <CroissantStrokes width={1.6} />
      </g>
    </svg>
  )
}

