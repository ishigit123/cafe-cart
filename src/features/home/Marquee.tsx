import { Pause, Play } from 'lucide-react'
import { Fragment, useState, type CSSProperties } from 'react'
import { useBakery } from '../../hooks/useBakery'
import { Blossom, CroissantMark, WheatMark } from '../../components/decorations/Ornaments/Ornaments'
import s from './Marquee.module.css'

// Two identical halves scroll by exactly -50%, so the loop has no visible jump.
// Each half repeats the items enough times to be wider than any viewport.
const REPEATS_PER_HALF = 3
const separators = [Blossom, CroissantMark, WheatMark]

function Row({ items, hidden }: { items: string[]; hidden?: boolean }) {
  const seq = Array.from({ length: REPEATS_PER_HALF }, () => items).flat()
  return (
    <ul className={s.row} aria-hidden={hidden || undefined}>
      {seq.map((item, i) => {
        const Sep = separators[i % separators.length]!
        return (
          <Fragment key={i}>
            <li className={s.item}>{item}</li>
            <li className={s.sep} aria-hidden>
              <Sep className={s.sepIcon} />
            </li>
          </Fragment>
        )
      })}
    </ul>
  )
}

export function Marquee() {
  const { bakery, features } = useBakery()
  const [paused, setPaused] = useState(false)
  const m = bakery.marquee
  if (!features.marquee || !m) return null
  const items = m.items.map((i) => i.trim()).filter(Boolean)

  const style = {
    '--marquee-bg': m.background ?? 'var(--color-burgundy)',
    '--marquee-fg': m.foreground ?? 'var(--color-cream)',
    '--marquee-duration': `${m.durationSeconds ?? 46}s`,
  } as CSSProperties

  return (
    <section className={s.strip} style={style} aria-label={m.ariaLabel} data-paused={paused || undefined}>
      {/* Screen readers get the list once; the moving copies are hidden. */}
      <ul className="visually-hidden">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <div className={s.viewport} aria-hidden>
        <div className={s.track}>
          <Row items={items} hidden />
          <Row items={items} hidden />
        </div>
      </div>
      <button
        type="button"
        className={s.toggle}
        aria-pressed={paused}
        onClick={() => setPaused((p) => !p)}
      >
        {paused ? <Play aria-hidden size={14} strokeWidth={1.8} /> : <Pause aria-hidden size={14} strokeWidth={1.8} />}
        <span className="visually-hidden">{paused ? m.playLabel : m.pauseLabel}</span>
      </button>
    </section>
  )
}
