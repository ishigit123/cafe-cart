import { useId, type CSSProperties } from 'react'
import s from './Steam.module.css'

interface Props {
  /** Anchor (bottom centre of the wisp) as % of the illustration box. */
  x: number
  y: number
  scale: number
  /** Seconds before the first rise, so wisps never move in step. */
  delay: number
  /** Seconds per rise. Each wisp has its own, so the pattern never repeats exactly. */
  duration: number
}

// Two irregular, curling strands per wisp. A short soft dash travels up each
// strand while the whole wisp drifts upward, widens and fades, which reads as a
// thread of steam lifting off warm pastry rather than a straight streak.
const STRAND_A = 'M30 118C24 107 37 99 32 87 27 75 17 71 21 58 25 46 40 45 38 32 36 21 25 19 29 6'
const STRAND_B = 'M31 117C37 107 27 100 31 90 35 80 46 75 42 62 38 50 26 47 29 35 31 26 39 22 36 10'

export function Steam({ x, y, scale, delay, duration }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const style = {
    left: `${x}%`,
    top: `${y}%`,
    '--steam-scale': scale,
    '--steam-delay': `${delay}s`,
    '--steam-dur': `${duration}s`,
  } as CSSProperties
  return (
    <span className={s.steam} style={style} aria-hidden data-steam>
      <svg viewBox="0 0 60 120" preserveAspectRatio="none" focusable="false">
        <defs>
          <filter id={`blur-${id}`} x="-60%" y="-10%" width="220%" height="120%">
            <feGaussianBlur stdDeviation="1.3" />
          </filter>
        </defs>
        <g className={s.drift} filter={`url(#blur-${id})`}>
          <path className={`${s.strand} ${s.strandA}`} d={STRAND_A} pathLength={1} />
          <path className={`${s.strand} ${s.strandB}`} d={STRAND_B} pathLength={1} />
        </g>
      </svg>
    </span>
  )
}
