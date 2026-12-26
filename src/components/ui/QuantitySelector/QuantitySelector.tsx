import { Minus, Plus } from 'lucide-react'
import type { Product } from '../../../types/product'

export function QuantitySelector({ quantity, setQuantity, limits, className }: {
  quantity: number
  setQuantity: (value: number) => void
  limits: Product['quantity']
  className?: string
}) {
  const { min, max, step } = limits
  return (
    <div className={className}>
      <button aria-label="Decrease quantity" disabled={quantity-step < min} onClick={() => setQuantity(quantity-step)}><Minus size={16}/></button>
      <span>{quantity}</span>
      <button aria-label="Increase quantity" disabled={quantity+step > max} onClick={() => setQuantity(quantity+step)}><Plus size={16}/></button>
    </div>
  )
}
