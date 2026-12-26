import { useCallback, useMemo, useState } from 'react'
import type { Category, Product } from '../../domain/types'
import { pickCategory, pickProductIndex } from '../../services/catalogue/counterModel'
import { useBakery } from '../../state/bakeryContext'

export interface CounterState {
  categories: Category[]
  category: Category | undefined
  products: Product[]
  index: number
  product: Product | undefined
  selectCategory: (id: string) => void
  selectProduct: (id: string) => void
}

/**
 * Selection for the shelf. Everything is derived from the catalogue on each
 * render, so a selection that becomes invalid (category removed, product
 * hidden) quietly falls back to the configured default or the first item.
 * The last product viewed in each category is remembered for this visit only
 * (in memory: nothing is persisted).
 */
export function useCounterState(): CounterState {
  const { bakery, catalogue } = useBakery()
  const categories = catalogue.categories()
  const [chosen, setChosen] = useState<string | undefined>(undefined)
  const [remembered, setRemembered] = useState<Readonly<Record<string, string>>>({})

  const category = pickCategory(categories, chosen ?? bakery.counter.defaultCategoryId)
  const products = useMemo(() => (category ? catalogue.productsIn(category.id) : []), [catalogue, category])
  const index = pickProductIndex(products, category ? remembered[category.id] : undefined, category?.defaultProductId)
  const categoryId = category?.id

  const selectCategory = useCallback((id: string) => setChosen(id), [setChosen])
  const selectProduct = useCallback(
    (id: string) => {
      if (!categoryId) return
      setRemembered((r) => (r[categoryId] === id ? r : { ...r, [categoryId]: id }))
    },
    [categoryId, setRemembered],
  )

  return { categories, category, products, index, product: products[index], selectCategory, selectProduct }
}
