import { createContext, useContext } from 'react'
import type { CakeDesign } from '../../domain/types'

export const CakeContext = createContext<(design?: CakeDesign) => void>(() => {})
export const useCake = () => useContext(CakeContext)
