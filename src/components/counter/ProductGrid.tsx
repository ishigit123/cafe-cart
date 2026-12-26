import { ArrowLeft } from 'lucide-react'
import { m, useReducedMotion } from 'motion/react'
import { useEffect, useRef } from 'react'
import type { Category, Product } from '../../domain/types'
import { fill, priceSummary } from '../../services/catalogue/counterModel'
import { useBakery } from '../../state/bakeryContext'
import s from './ProductGrid.module.css'
import { ProductImage } from './ProductImage'

interface Props {
  category: Category
  products: Product[]
  selectedId: string
  /** Opens the product detail, the same entry point as the shelf; receives the item for focus return. */
  onOpen: (product: Product, from: HTMLElement) => void
  onBack: () => void
}

/** Lists this long get a second way back at the bottom. */
const BACK_AT_END_FROM = 5

/**
 * Every product of the category at once, for customers who prefer not to turn
 * the stand. A centred, wrapping gallery: one product sits in the middle, two
 * or three form a balanced row, more wrap with the last row centred. No cards:
 * each product stands on its own soft shadow on the category tint.
 */
export function ProductGrid({ category, products, selectedId, onOpen, onBack }: Props) {
  const { bakery } = useBakery()
  const copy = bakery.copy.counter
  const reduceMotion = useReducedMotion() ?? false
  const headingRef = useRef<HTMLHeadingElement>(null)
  const values = { category: category.label, categoryLower: category.label.toLocaleLowerCase(bakery.locale) }

  useEffect(() => {
    const h = headingRef.current
    if (!h) return
    h.focus({ preventScroll: true })
    // bring the heading into view if the gallery opened below the fold
    const top = h.getBoundingClientRect().top
    if (top < 0 || top > window.innerHeight * 0.6) h.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' })
  }, [category.id, reduceMotion])

  const back = (
    <button type="button" className={s.back} onClick={onBack}>
      <ArrowLeft aria-hidden size={18} strokeWidth={1.7} />
      {fill(copy.hideAll, values)}
    </button>
  )

  return (
    <div className={`container ${s.grid}`} data-count={Math.min(products.length, 4)}>
      <div className={s.head}>
        <h3 ref={headingRef} tabIndex={-1} className={s.heading}>
          {fill(copy.viewAllHeading, values)}
        </h3>
        {back}
      </div>
      <ul className={s.list}>
        {products.map((p, i) => {
          const price = priceSummary(p, bakery.locale, bakery.currency, copy.from)
          return (
            <m.li
              key={p.id}
              className={s.cell}
              initial={reduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 10) * 0.045, duration: 0.4, ease: [0.22, 0.75, 0.25, 1] } }}
            >
              <button
                type="button"
                className={s.item}
                aria-current={p.id === selectedId || undefined}
                onClick={(e) => onOpen(p, e.currentTarget)}
              >
                <span className={s.art}>
                  <ProductImage product={p} decorative sizes="(min-width: 900px) 240px, 44vw" />
                </span>
                <span className={s.name}>{p.name}</span>
                <span className={s.price}>
                  {price.prefix && <span className={s.from}>{price.prefix} </span>}
                  <span className={s.amount}>{price.amount}</span>
                  {price.unit && (
                    <>
                      <span aria-hidden> · </span>
                      <span className="visually-hidden">, </span>
                      <span className={s.unit}>{price.unit}</span>
                    </>
                  )}
                </span>
              </button>
            </m.li>
          )
        })}
      </ul>
      {products.length >= BACK_AT_END_FROM && <div className={s.foot}>{back}</div>}
    </div>
  )
}
