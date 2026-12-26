import { GeneralEnquiry } from '../ui/GeneralEnquiry'
import { ArrowUp } from 'lucide-react'
import { useBakery } from '../../state/bakeryContext'
import s from './Footer.module.css'

export function Footer() {
  const { bakery } = useBakery()
  return (
    <footer className={`container ${s.footer}`}>
      <p className={s.name}>{bakery.name}</p>
      {bakery.demo && <p className={s.demo}>{bakery.copy.demoLabel}</p>}
      <GeneralEnquiry/>
      <a className={s.top} href="#top">
        {bakery.copy.sections.backToTop}
        <ArrowUp aria-hidden size={16} strokeWidth={1.8} />
      </a>
    </footer>
  )
}
