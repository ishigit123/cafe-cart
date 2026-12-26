import { ArrowUp } from 'lucide-react'
import { GeneralEnquiry } from '../../../features/whatsapp/GeneralEnquiry'
import { useBakery } from '../../../hooks/useBakery'
import type { OpeningHours } from '../../../types/bakery'
import { BrandMark, HandHeart } from '../../decorations/Ornaments/Ornaments'
import s from './Footer.module.css'

function Sprig() {
  return (
    <svg className={s.sprig} viewBox="0 0 108 52" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M103 38Q60 49 17 22M78 41Q61 36 54 17M54 37Q39 39 26 34"/>
        <path fill="currentColor" d="M88 40Q88 28 100 24Q97 35 88 40ZM79 41Q70 49 60 46Q68 40 79 41ZM63 32Q62 21 70 16Q70 26 63 32ZM45 34Q36 29 36 18Q44 22 45 34ZM39 37Q30 47 18 42Q28 36 39 37ZM24 26Q10 29 4 20Q17 19 24 26Z"/>
        <path d="M16 21L10 11M29 29L21 11M32 37L13 34"/>
        <g fill="var(--color-terracotta)" stroke="none">
          <circle cx="10" cy="10" r="3"/><circle cx="21" cy="10" r="2.5"/><circle cx="12" cy="34" r="2.7"/>
        </g>
        <g transform="translate(53 13)" fill="var(--color-paper)">
          {[0,60,120,180,240,300].map(angle =>
            <ellipse key={angle} transform={`rotate(${angle})`} cy="-6" rx="3.4" ry="6"/>
          )}
          <circle r="3.5" fill="var(--color-butter)"/>
        </g>
      </g>
    </svg>
  )
}

function groupHours(hours: OpeningHours[], locale: string) {
  const day = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
  const label = (n: number) => day.format(Date.UTC(2023, 0, 1 + n)) // Jan 1 was Sunday
  const groups: { start: number; end: number; time: string }[] = []
  for (const { weekday, opens, closes } of [...hours].sort((a,b) => a.weekday - b.weekday)) {
    const time = opens && closes ? `${opens} – ${closes}` : 'Closed'
    const previous = groups.at(-1)
    if (previous && previous.end + 1 === weekday && previous.time === time) {
      previous.end = weekday
    } else {
      groups.push({ start: weekday, end: weekday, time })
    }
  }
  return groups.map(({ start, end, time }) => ({
    days: start === end ? label(start) : `${label(start)}–${label(end)}`,
    time,
  }))
}

export function Footer() {
  const { bakery, features } = useBakery()
  const { copy, location } = bakery
  const hours = features.hours ? groupHours(bakery.hours, bakery.locale) : []
  return (
    <footer className={s.footer}>
      <div className={s.inner}>
        <div className={s.main}>
          <div className={s.brand}>
            <div className={s.flourish}>
              <Sprig/>
              <BrandMark kind={bakery.theme.mark} className={s.mark}/>
              <Sprig/>
            </div>
            <p className={s.name}>{bakery.name}</p>
            <p className={s.location}>{[location.locality, location.city].filter(Boolean).join(', ')}</p>
            {bakery.demo && <p className={s.demo}>{copy.demoLabel}</p>}
            <GeneralEnquiry/>
          </div>
          {(features.menu || features.customCakes || features.story) && (
            <nav className={s.links} aria-label="Footer">
              <h2>Explore</h2>
              {features.menu && <a href="#menu">{copy.nav.menu}</a>}
              {features.customCakes && <a href="#custom-cakes">{copy.hero.secondaryCta || copy.nav.customCakes}</a>}
              {features.story && <a href="#story">{copy.nav.story}</a>}
            </nav>
          )}
          {hours.length > 0 && (
            <section className={s.hours} aria-label="Bakery hours">
              <h2>Bakery hours</h2>
              <dl>
                {hours.map(({ days, time }) => (
                  <div key={days}><dt>{days}</dt><dd>{time}</dd></div>
                ))}
              </dl>
            </section>
          )}
        </div>
        <div className={s.bottom}>
          <small>© {new Date().getFullYear()} {bakery.name}</small>
          <HandHeart className={s.heart}/>
          <a href="#top">{copy.sections.backToTop}<ArrowUp aria-hidden size={15}/></a>
        </div>
      </div>
    </footer>
  )
}
