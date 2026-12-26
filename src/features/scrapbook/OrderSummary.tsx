import { formatMoney, multiplyPaise, type Paise } from '../../utils/money'
import { useBakery } from '../../hooks/useBakery'
import s from './Scrapbook.module.css'
import type { ProductVariant } from '../../types/product'

export function OrderSummary({variant, quantity, canOrder}: {
  variant: ProductVariant; quantity: number; canOrder: boolean
}) {
  const { bakery } = useBakery()
  const copy = bakery.copy.counter.scrapbook
  const money = (price: Paise) => formatMoney(price, bakery.locale, bakery.currency)
  return (
    <div className={s.total} aria-live="polite">
      {canOrder && <em>{copy.total}</em>}
      <strong>{money(multiplyPaise(variant.price, canOrder ? quantity : 1))}</strong>
      <small>{canOrder && quantity > 1 && money(variant.price)+' × '+quantity+' · '}{variant.label}</small>
    </div>
  )
}
