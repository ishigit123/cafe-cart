import { createContext, useContext } from 'react'
import type { Bakery } from '../domain/types'
import type { CatalogueRepository } from '../services/catalogue/catalogueRepository'
import type { ResolvedFeatures } from '../services/config/features'

export interface BakeryContextValue {
  bakery: Bakery
  catalogue: CatalogueRepository
  features: ResolvedFeatures
}

export const BakeryContext = createContext<BakeryContextValue | null>(null)

export function useBakery(): BakeryContextValue {
  const value = useContext(BakeryContext)
  if (!value) throw new Error('useBakery must be used inside <BakeryProvider>')
  return value
}
