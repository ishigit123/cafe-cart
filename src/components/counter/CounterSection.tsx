import { useCallback, useRef, useState, type CSSProperties } from 'react'
import type { Product } from '../../domain/types'
import { useBakery } from '../../state/bakeryContext'
import { SectionTitle } from '../layout/SectionTitle'
import { CategoryNav } from './CategoryNav'
import s from './CounterSection.module.css'
import { ProductGrid } from './ProductGrid'
import { StickerOutlineFilter } from './ProductImage'
import { ProductInfo } from './ProductInfo'
import { ProductPreview } from './ProductPreview'
import { ProductShelf } from './ProductShelf'
import { useCounterState } from './useCounterState'

/**
 * "At the counter": category navigation, the revolving shelf and the
 * View all grid. Everything shown comes from the catalogue; nothing here knows
 * about specific categories or products.
 *
 */
export function CounterSection() {
  const { bakery, features } = useBakery()
  const counter = useCounterState()
  const [view, setView] = useState<'shelf' | 'all'>('shelf')
  const [preview, setPreview] = useState<{ product: Product; origin: HTMLElement | null } | null>(null)
  const viewAllRef = useRef<HTMLButtonElement>(null)
  const shelfRef = useRef<HTMLDivElement>(null)

  const openProduct = useCallback((product: Product, origin: HTMLElement | null) => setPreview({ product, origin }), [])

  // where the page was when the gallery opened, so returning lands on the shelf as it was left
  const shelfScroll = useRef(0)
  const showAll = () => {
    shelfScroll.current = window.scrollY
    setView('all')
  }
  const backToShelf = () => {
    setView('shelf')
    requestAnimationFrame(() => {
      window.scrollTo({ top: shelfScroll.current, behavior: 'instant' })
      viewAllRef.current?.focus({ preventScroll: true })
    })
  }

  const { category, categories, products, index, product } = counter
  if (!features.menu || !category || !product) return null

  const tint = { '--counter-tint': category.background ?? 'var(--color-cream)' } as CSSProperties

  return (
    <section id="menu" className={s.section} aria-labelledby="menu-title" style={tint}>
      <StickerOutlineFilter />
      <div className="container">
        <SectionTitle id="menu-title">{bakery.copy.sections.menuTitle}</SectionTitle>
        {categories.length > 1 && (
          <CategoryNav categories={categories} selectedId={category.id} onSelect={counter.selectCategory} />
        )}
      </div>

      <div className={s.band}>
        {category.description && <p className={s.description}>{category.description}</p>}

        {view === 'shelf' ? (
          <>
            <ProductShelf
              ref={shelfRef}
              category={category}
              products={products}
              index={index}
              onSelect={counter.selectProduct}
              onOpen={openProduct}
            />
            <ProductInfo
              product={product}
              category={category}
              onOpen={(from) => openProduct(product, from)}
              onViewAll={showAll}
              viewAllRef={viewAllRef}
              showViewAll={products.length > 1}
            />
          </>
        ) : (
          <ProductGrid
            category={category}
            products={products}
            selectedId={product.id}
            onOpen={(p, from) => {
              // the same detail entry point as the shelf; the shelf will show it when the customer returns
              counter.selectProduct(p.id)
              openProduct(p, from)
            }}
            onBack={backToShelf}
          />
        )}
      </div>

      {preview && (
        <ProductPreview {...preview} products={products} category={category} onClose={(id) => {
          counter.selectProduct(id)
          setPreview(null)
        }} />
      )}
    </section>
  )
}
