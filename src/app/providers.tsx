import { useMemo, type ReactNode } from 'react'
import type { Bakery, Catalogue } from '../types/index'
import { createLocalCatalogue } from '../services/catalogue/catalogueRepository'
import { resolveFeatures } from '../services/validation/features'
import { BakeryContext } from '../hooks/useBakery'

export function BakeryProvider({
  bakery,
  catalogue,
  children,
}: {
  bakery: Bakery
  catalogue: Catalogue
  children: ReactNode
}) {
  const value = useMemo(() => {
    const repo = createLocalCatalogue(catalogue)
    return { bakery, catalogue: repo, features: resolveFeatures(bakery, repo.categories().length) }
  }, [bakery, catalogue])
  return <BakeryContext.Provider value={value}>{children}</BakeryContext.Provider>
}
