import { BookOpen } from 'lucide-react'
import { AnimatePresence, m } from 'motion/react'
import type { RefObject } from 'react'
import type { Category, Product } from '../../domain/types'
import { fill, priceSummary } from '../../services/catalogue/counterModel'
import { useBakery } from '../../state/bakeryContext'
import s from './ProductInfo.module.css'

interface Props {
  product: Product
  category: Category
  /** Receives the button so focus can return to it. */
  onOpen: (from: HTMLElement) => void
  onViewAll: () => void
  viewAllRef: RefObject<HTMLButtonElement | null>
  showViewAll: boolean
}

const LONG_NAME = 20

/** Name, price and actions under the shelf. Old and new text share one grid cell, so nothing below jumps. */
export function ProductInfo({ product, category, onOpen, onViewAll, viewAllRef, showViewAll }: Props) {
  const { bakery } = useBakery()
  const copy = bakery.copy.counter
  const price = priceSummary(product, bakery.locale, bakery.currency, copy.from)

  return (
    <div className={s.info}>
      <div className={s.stack}>
        <AnimatePresence initial={false}>
          <m.div
            key={product.id}
            className={s.text}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.32, delay: 0.08, ease: [0.22, 0.75, 0.25, 1] } }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.18 } }}
          >
            <h3 className={s.name} data-long={product.name.length > LONG_NAME || undefined}>
              {product.name}
            </h3>
            <p className={s.price}>
              {price.prefix && <span className={s.from}>{price.prefix} </span>}
              <span className={s.amount}>{price.amount}</span>
              {price.unit && (
                <>
                  <span aria-hidden> · </span>
                  <span className="visually-hidden">, </span>
                  {price.unit}
                </>
              )}
            </p>
          </m.div>
        </AnimatePresence>
      </div>
      <div className={s.actions}>
        <button type="button" className={s.cta} onClick={(e) => onOpen(e.currentTarget)}>
          <BookOpen aria-hidden size={18} strokeWidth={1.6} className={s.ctaIcon} />
          <span>{copy.openScrapbook}</span>
        </button>
        {showViewAll && (
          <button type="button" ref={viewAllRef} className={s.viewAll} onClick={onViewAll}>
            {fill(copy.viewAll, {
              category: category.label,
              categoryLower: category.label.toLocaleLowerCase(bakery.locale),
            })}
          </button>
        )}
      </div>
    </div>
  )
}
