// Data access boundary. Components ask a repository for data; they never import
// catalogue files directly. The MVP reads local configuration. A future
// HttpCatalogueRepository (Spring Boot API) can implement the same interface,
// e.g. by fetching once and passing the JSON to createLocalCatalogue().

import type { Catalogue, Category, Product } from '../../domain/types'

export interface CatalogueRepository {
  /** Enabled categories that have at least one available product, in display order. */
  categories(): Category[]
  /** Available products of a category, in catalogue order. */
  productsIn(categoryId: string): Product[]
  allProducts(): Product[]
  product(id: string): Product | undefined
  category(id: string): Category | undefined
}

export function byDisplayOrder(a: Category, b: Category): number {
  return a.displayOrder - b.displayOrder || a.label.localeCompare(b.label) || a.id.localeCompare(b.id)
}

export function createLocalCatalogue(data: Catalogue): CatalogueRepository {
  // Duplicate ids are reported by the validator; here the first one wins so the UI stays stable.
  const seen = new Set<string>()
  const categories = data.categories
    .filter((c) => c.enabled !== false && !seen.has(c.id) && seen.add(c.id))
    .sort(byDisplayOrder)
  const known = new Set(categories.map((c) => c.id))
  const seenProducts = new Set<string>()
  // Products of disabled or unknown categories are hidden with them.
  const products = data.products.filter(
    (p) => p.available && known.has(p.categoryId) && !seenProducts.has(p.id) && seenProducts.add(p.id),
  )
  const byId = new Map(products.map((p) => [p.id, p]))
  const catById = new Map(categories.map((c) => [c.id, c]))
  const byCategory = new Map<string, Product[]>()
  for (const c of categories) byCategory.set(c.id, [])
  for (const p of products) byCategory.get(p.categoryId)?.push(p)
  const visible = categories.filter((c) => (byCategory.get(c.id)?.length ?? 0) > 0)

  return {
    categories: () => visible,
    productsIn: (id) => byCategory.get(id) ?? [],
    allProducts: () => products,
    product: (id) => byId.get(id),
    category: (id) => catById.get(id),
  }
}
