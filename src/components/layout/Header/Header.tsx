import { Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useBakery } from '../../../hooks/useBakery'
import { BrandMark } from '../../decorations/Ornaments/Ornaments'
import s from './Header.module.css'

interface NavLink {
  href: string
  label: string
}

export function Header() {
  const { bakery, features } = useBakery()
  const { nav } = bakery.copy
  const [open, setOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const links: NavLink[] = features.menu ? [{ href: '#menu', label: nav.menu }] : []
  if (features.story) links.push({ href: '#story', label: nav.story })

  // Close the mobile panel on Escape (returning focus) or on an outside click.
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        toggleRef.current?.focus()
      }
    }
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node
      if (!panelRef.current?.contains(t) && !toggleRef.current?.contains(t)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  // Collapse the panel if the viewport grows into the desktop layout.
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)')
    const onChange = () => mq.matches && setOpen(false)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return (
    <header className={s.header}>
      <div className={`container ${s.bar}`}>
        <a className={s.brand} href="#top">
          <BrandMark kind={bakery.theme.mark} className={s.mark} />
          <span className={s.wordmark}>{bakery.name}</span>
        </a>

        <nav className={s.nav} aria-label="Main">
          <ul className={s.links}>
            {links.map((l) => (
              <li key={l.href}>
                <a className={s.link} href={l.href}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className={s.actions}>
          {features.customCakes && (
            <a className={s.pill} href="#custom-cakes">
              {nav.customCakes}
            </a>
          )}
          <button
            ref={toggleRef}
            type="button"
            className={s.toggle}
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X aria-hidden size={22} strokeWidth={1.6} /> : <Menu aria-hidden size={22} strokeWidth={1.6} />}
            <span className="visually-hidden">{open ? nav.closeMenu : nav.openMenu}</span>
          </button>
        </div>
      </div>

      <div ref={panelRef} id="mobile-nav" className={s.panel} hidden={!open}>
        <nav aria-label="Main (mobile)">
          <ul className={`container ${s.panelLinks}`}>
            {links.map((l) => (
              <li key={l.href}>
                <a className={s.panelLink} href={l.href} onClick={() => setOpen(false)}>
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}
