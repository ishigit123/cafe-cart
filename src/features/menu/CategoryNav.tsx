import { ChevronLeft, ChevronRight, LayoutGrid } from 'lucide-react'
import { m, useReducedMotion } from 'motion/react'
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import type { Category } from '../../types/index'
import { useBakery } from '../../hooks/useBakery'
import { ResponsiveImage } from '../../components/ui/ResponsiveImage/ResponsiveImage'
import s from './CategoryNav.module.css'

interface Props {
  categories: Category[]
  selectedId: string
  onSelect: (id: string) => void
}

/**
 * Illustrated category buttons in an open, card-free row. Centred when they
 * fit; otherwise the row scrolls natively (touch, trackpad, wheel) and shows
 * arrow buttons on pointer devices. Overflow is measured, never inferred from
 * the number of categories.
 */
export function CategoryNav({ categories, selectedId, onSelect }: Props) {
  const { bakery } = useBakery()
  const copy = bakery.copy.counter
  const reduceMotion = useReducedMotion()
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ overflow: false, back: false, forward: false })
  const [pickerOpen, setPickerOpen] = useState(false)
  const pickerId = useId()
  const showPicker = bakery.counter.allCategoriesFrom > 0 && categories.length >= bakery.counter.allCategoriesFrom

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    const measure = () => {
      const overflow = el.scrollWidth > el.clientWidth + 1
      const next = {
        overflow,
        back: overflow && el.scrollLeft > 2,
        forward: overflow && el.scrollLeft + el.clientWidth < el.scrollWidth - 2,
      }
      setEdges((e) => (e.overflow === next.overflow && e.back === next.back && e.forward === next.forward ? e : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    el.addEventListener('scroll', measure, { passive: true })
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', measure)
    }
  }, [])

  // Bring the selected category into view inside the row only (never scrolls the page).
  useLayoutEffect(() => {
    const el = scrollerRef.current
    const btn = el?.querySelector<HTMLElement>(`[data-category-id="${CSS.escape(selectedId)}"]`)
    if (!el || !btn || el.scrollWidth <= el.clientWidth) return
    // measured from rects: offsetLeft depends on which ancestor is positioned
    const b = btn.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    const left = el.scrollLeft + (b.left - r.left) - (el.clientWidth - b.width) / 2
    el.scrollTo({ left, behavior: reduceMotion ? 'auto' : 'smooth' })
  }, [selectedId, reduceMotion])

  const scrollBy = (dir: number) => {
    const el = scrollerRef.current
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.75, behavior: reduceMotion ? 'auto' : 'smooth' })
  }

  return (
    <div className={s.nav} data-overflow={edges.overflow || undefined}>
      <div className={s.row}>
        {edges.overflow && (
          <button
            type="button"
            className={`${s.scrollButton} ${s.back}`}
            onClick={() => scrollBy(-1)}
            disabled={!edges.back}
            aria-label={copy.scrollCategoriesBack}
          >
            <ChevronLeft aria-hidden size={20} strokeWidth={1.7} />
          </button>
        )}
        <div
          ref={scrollerRef}
          className={s.scroller}
          data-fade-back={edges.back || undefined}
          data-fade-forward={edges.forward || undefined}
        >
          <ul className={s.list} aria-label={bakery.copy.sections.categoriesLabel}>
            {categories.map((c, i) => {
              const selected = c.id === selectedId
              return (
                <m.li
                  key={c.id}
                  className={s.cell}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '0px 0px -10% 0px' }}
                  transition={{ duration: 0.5, delay: Math.min(i, 8) * 0.065, ease: [0.22, 0.75, 0.25, 1] }}
                >
                  <m.button
                    type="button"
                    className={`${s.category} ${c.image ? '' : s.textOnly}`}
                    data-category-id={c.id}
                    aria-pressed={selected}
                    onClick={() => onSelect(c.id)}
                    whileTap={{ scale: 0.95 }}
                    style={c.accent ? ({ '--category-accent': c.accent } as CSSProperties) : undefined}
                  >
                    {c.image && (
                      <span className={s.art}>
                        <ResponsiveImage image={c.image} decorative className={s.image} sizes="160px" />
                      </span>
                    )}
                    <span className={s.label}>
                      {c.label}
                      {selected && (
                        <m.span
                          className={s.underline}
                          layoutId="counter-category-underline"
                          transition={{ type: 'tween', duration: 0.38, ease: [0.22, 0.75, 0.25, 1] }}
                          aria-hidden
                        />
                      )}
                    </span>
                  </m.button>
                </m.li>
              )
            })}
          </ul>
        </div>
        {edges.overflow && (
          <button
            type="button"
            className={`${s.scrollButton} ${s.forward}`}
            onClick={() => scrollBy(1)}
            disabled={!edges.forward}
            aria-label={copy.scrollCategoriesForward}
          >
            <ChevronRight aria-hidden size={20} strokeWidth={1.7} />
          </button>
        )}
      </div>

      {showPicker && (
        <div className={s.picker}>
          <button
            type="button"
            className={s.pickerToggle}
            aria-expanded={pickerOpen}
            aria-controls={pickerId}
            onClick={() => setPickerOpen((o) => !o)}
          >
            <LayoutGrid aria-hidden size={16} strokeWidth={1.7} />
            {copy.allCategories}
          </button>
          <ul id={pickerId} className={s.pickerList} hidden={!pickerOpen}>
            {categories.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  className={s.pickerItem}
                  aria-pressed={c.id === selectedId}
                  onClick={() => {
                    onSelect(c.id)
                    setPickerOpen(false)
                  }}
                >
                  {c.label}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
