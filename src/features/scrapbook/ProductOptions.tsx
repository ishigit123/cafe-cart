import { WhatsAppButton } from '../whatsapp/WhatsAppButton'
import { useCake } from '../custom-cakes/context'
import { useState } from 'react'
import type { Product } from '../../types/index'
import { composeProductEnquiry } from '../../services/whatsapp/whatsapp'
import { useBakery } from '../../hooks/useBakery'
import s from './Scrapbook.module.css'
import { QuantitySelector } from '../../components/ui/QuantitySelector/QuantitySelector'
import { OrderSummary } from './OrderSummary'
import { MessagePreview } from './MessagePreview'

export function ProductOptions({product}: {product: Product}) {
  const { bakery, features } = useBakery()
  const openCake = useCake()
  const copy = bakery.copy.counter.scrapbook
  const { variants, quantity: {min,max,step}, personalisation, leadTimeHours } = product
  const [variant, select] = useState(variants[0]!)
  const [quantity, setQuantity] = useState(min)
  const [eggless, setEggless] = useState(false)
  const [text, setText] = useState('')
  const [draft, setDraft] = useState<string | null>(null)
  const canOrder = features.enquiries
  const connected = features.whatsappConnected
  const labels = bakery.copy.enquiry.labels
  const availability = variant.eggless ?? product.eggless
  const recipe = availability === 'yes' || availability === 'on-request'
  function review() {
    setDraft(composeProductEnquiry(bakery, [{product, variant, quantity,
      eggless: recipe ? eggless : undefined, personalisation: text}]))
  }
  return <div className={s.order}>
    <p className={s.description}>{product.description}</p>
    {leadTimeHours != null && <small>{copy.notice.replace('{hours}', String(leadTimeHours))}</small>}
    {variants.length > 1 && <div className={s.row} role="group" aria-label={product.variantLabel ?? copy.options}>
      <em>{product.variantLabel ?? copy.options}</em>
      <div>{variants.map(v => <button key={v.id} aria-pressed={variant === v} onClick={() => {
        if (v !== variant && v.eggless !== variant.eggless) setEggless(false)
        select(v)
      }}>{v.label}</button>)}</div>
    </div>}
    {canOrder && recipe && <div className={s.row} role="group" aria-label={labels.recipe}>
      <em>{labels.recipe}</em>
      <div>
        <button aria-pressed={!eggless} onClick={() => setEggless(false)}>{copy.regular}</button>
        <button aria-pressed={eggless} onClick={() => setEggless(true)}>{labels.eggless}</button>
      </div>
    </div>}
    {canOrder && personalisation && <label>{personalisation.label}
      <input value={text} maxLength={personalisation.maxLength} onChange={e => setText(e.target.value)}/>
    </label>}
    {canOrder && min + step <= max && <div className={s.row}>
      <em>{copy.quantity}</em>
      <QuantitySelector limits={product.quantity} quantity={quantity} setQuantity={setQuantity} className={s.stepper}/>
    </div>}
    <OrderSummary variant={variant} quantity={quantity} canOrder={canOrder}/>
    {canOrder && <>
      <WhatsAppButton className={s.cta} onClick={review}>{connected ? copy.enquire : copy.review}</WhatsAppButton>
      <small>{connected ? copy.confirm : copy.demo}</small>
    </>}
    {features.customCakes && product.customisable && <button className={s.customise}
      onClick={() => openCake({ id: product.id, name: product.name, image: product.images.primary ?? product.images.cutout! })}>
      Customise this cake
    </button>}
    {draft !== null && <MessagePreview draft={draft} setDraft={setDraft}/>}
  </div>
}
