import { WhatsappIcon } from '../ui/WhatsappIcon'
import { useCake } from '../cakes/context'
import { ArrowLeft, ArrowRight, Minus, Plus, X } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { Category, Product } from '../../domain/types'
import { formatMoney, multiplyPaise, type Paise } from '../../domain/money'
import { openWhatsapp, composeProductEnquiry, MAX_MESSAGE_LENGTH } from '../../services/whatsapp/whatsapp'
import { useBakery } from '../../state/bakeryContext'
import { ResponsiveImage } from '../ui/ResponsiveImage'
import ring from '../../../assets-src/shared/phase-4/shared/ring.svg'
import tape from '../../../assets-src/shared/phase-4/shared/tape.svg'
import arrow from '../../../assets-src/shared/phase-4/shared/arrow.svg'
import s from './ProductPreview.module.css'

interface Props {
  product: Product
  products: Product[]
  category: Category
  origin: HTMLElement | null
  onClose: (id: string) => void
}

function lift(source: HTMLElement, target: HTMLElement, dialog: HTMLDialogElement) {
  const a = source.getBoundingClientRect()
  const b = target.getBoundingClientRect()
  const ghost = source.cloneNode(true) as HTMLElement
  ghost.setAttribute('aria-hidden', 'true')
  Object.assign(ghost.style, { position: 'fixed', left: a.x+'px', top: a.y+'px', width: a.width+'px',
    height: a.height+'px', pointerEvents: 'none', zIndex: 10 })
  dialog.append(ghost)
  const x = b.x - a.x + (b.width - a.width)/2
  const y = b.y - a.y + (b.height - a.height)/2
  const timing = { duration: 350, easing: 'cubic-bezier(.25,.65,.32,1)' }
  ghost.animate([
    { transform: 'none', opacity: 1 },
    { transform: 'translateY(-24px) scale(1.09)', opacity: 1, offset: .32 },
    { transform: 'translate('+x+'px,'+y+'px) scale('+b.width/a.width+') rotate(-3deg)', opacity: 0 },
  ], timing).onfinish = () => ghost.remove()
  target.animate([{opacity: 0}, {opacity: 0, offset: .35}, {opacity: 1}], timing)
  return () => ghost.remove()
}

export function ProductPreview({ product, products, category, origin, onClose }: Props) {
  const { bakery } = useBakery()
  const copy = bakery.copy.counter
  const ref = useRef<HTMLDialogElement>(null)
  const [page, setPage] = useState({ index: products.indexOf(product), direction: 0 })
  const current = products[page.index]!

  useLayoutEffect(() => {
    const dialog = ref.current!
    const top = window.scrollY
    const source = document.querySelector<HTMLElement>('[data-product-image="'+CSS.escape(product.id)+'"]')
    document.documentElement.classList.add('dialog-open')
    dialog.showModal()
    const target = dialog.querySelector<HTMLElement>('[data-print]')!
    const cleanup = source && !matchMedia('(prefers-reduced-motion: reduce)').matches
      ? lift(source, target, dialog) : undefined
    return () => {
      cleanup?.()
      dialog.close()
      document.documentElement.classList.remove('dialog-open')
      origin?.focus({ preventScroll: true })
      if (origin?.matches('[data-centre]')) {
        // The shelf updates its active button in the same commit that unmounts this dialog.
        queueMicrotask(() => document.querySelector<HTMLElement>('[data-centre="true"]')?.focus({ preventScroll: true }))
      }
      window.scrollTo({ top, behavior: 'instant' })
    }
  }, [origin, product])

  function turn(direction: number) {
    setPage(p => ({ index: (p.index + direction + products.length) % products.length, direction }))
    ref.current!.scrollTop = 0
  }
  const close = () => onClose(current.id)
  return (
    <dialog ref={ref} className={s.book} aria-labelledby="product-preview-title"
      onCancel={e => { e.preventDefault(); close() }}>
      <div className={s.spread}>
        <div className={s.rings} aria-hidden>
          {Array.from({length: 8}, (_, i) => <img key={i} src={ring} alt="" />)}
        </div>
        <header className={s.header}>
          <div className={s.brand}>{bakery.name}</div>
          <div className={s.bar}>
            <button onClick={close}><ArrowLeft size={18}/>{copy.scrapbook.back.replace('{category}', category.label.toLocaleLowerCase(bakery.locale))}</button>
            <button aria-label={copy.close} onClick={close}><X/></button>
          </div>
        </header>
        <div className={s.leaf} key={current.id} data-turn={page.direction}>
          <h2 aria-live="polite" id="product-preview-title" data-long={current.name.length > 19}>{current.name}</h2>
          <Gallery product={current}/>
          <Order product={current}/>
        </div>
        {products.length > 1 && <div className={s.nav}>
          <button onClick={() => turn(-1)} aria-label={copy.previous}><ArrowLeft/></button>
          <span aria-live="polite">
            {products.length <= 7 ? products.map((p,i) => <i key={p.id} data-active={page.index === i}/>)
              : (page.index+1)+' / '+products.length}
          </span>
          <button onClick={() => turn(1)} aria-label={copy.next}><ArrowRight/></button>
        </div>}
      </div>
    </dialog>
  )
}

function Overlay({ title, close, children, move }: {
  title: string; close: () => void; children: ReactNode; move?: (step: number) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = ref.current!
    node.showModal()
    return () => node.close()
  }, [])
  // Gallery arrow keys work from every control inside the native modal.
  // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
  return <dialog ref={ref} aria-label={title} className={s.overlay}
    onCancel={e => { e.preventDefault(); e.stopPropagation(); close() }}
    onKeyDown={e => {
      if (e.key === 'ArrowLeft') move?.(-1)
      if (e.key === 'ArrowRight') move?.(1)
    }}>
    <div className={s.bar}><h3>{title}</h3><button aria-label={'Close '+title} onClick={close}><X/></button></div>
    {children}
  </dialog>
}

function Gallery({product}: {product: Product}) {
  const [zoom, setZoom] = useState<number | null>(null)
  const { primary, details, cutout } = product.images
  const images = primary ? [primary, ...details] : details.length ? details : [cutout!]
  const count = images.length
  const move = (step: number) => setZoom(i => ((i ?? 0) + count + step) % count)
  const note = product.annotations.find(a => a.photo === 1 && a.text.length <= 26)
  return <div className={s.gallery}>
    <div className={s.collage} data-count={Math.min(4,count)}>
      {images.slice(0,4).map((image,i) =>
        <button data-print={i} key={i} onClick={() => setZoom(i)}
          aria-label={'Zoom '+image.alt+(i === 3 && count > 4 ? ', '+(count-4)+' more photos' : '')}>
          <ResponsiveImage image={image} priority={!i} sizes={i ? '220px' : '(min-width: 760px) 460px, 70vw'} />
          <img className={s.tape} src={tape} alt=""/>
          {i === 3 && count > 4 && <strong>+{count-4}</strong>}
        </button>)}
      {note && count >= 3 && <span className={s.note}><img src={arrow} alt=""/>{note.text}</span>}
    </div>
    {zoom !== null && <Overlay title="Photo gallery" close={() => setZoom(null)} move={move}>
      <div className={s.zoom}><ResponsiveImage image={images[zoom]!} priority sizes="90vw"/></div>
      {count > 1 && <div className={s.nav}>
        <button aria-label="Previous photo" onClick={() => move(-1)}><ArrowLeft/></button>
        <span aria-live="polite">{zoom+1} / {count}</span>
        <button aria-label="Next photo" onClick={() => move(1)}><ArrowRight/></button>
      </div>}
    </Overlay>}
  </div>
}

function Order({product}: {product: Product}) {
  const { bakery, features } = useBakery()
  const openCake = useCake()
  const copy = bakery.copy.counter.scrapbook
  const { variants, quantity: {min,max,step}, personalisation, leadTimeHours } = product
  const [variant, select] = useState(variants[0]!)
  const [quantity, setQuantity] = useState(min)
  const [eggless, setEggless] = useState(false)
  const [text, setText] = useState('')
  const [draft, setDraft] = useState<string | null>(null)
  const [status, setStatus] = useState('')
  const canOrder = features.enquiries
  const connected = features.whatsappConnected
  const labels = bakery.copy.enquiry.labels
  const availability = variant.eggless ?? product.eggless
  const recipe = availability === 'yes' || availability === 'on-request'
  const money = (price: Paise) => formatMoney(price, bakery.locale, bakery.currency)
  function review() {
    setStatus('')
    setDraft(composeProductEnquiry(bakery, [{product, variant, quantity,
      eggless: recipe ? eggless : undefined, personalisation: text}]))
  }
  async function handoff(message: string) {
    if (connected) return openWhatsapp(bakery, message)
    try {
      await navigator.clipboard.writeText(message)
      setStatus('Copied')
    } catch {
      setStatus('Select the message above to copy it manually.')
    }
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
      <div className={s.stepper}>
        <button aria-label="Decrease quantity" disabled={quantity-step < min} onClick={() => setQuantity(quantity-step)}><Minus size={16}/></button>
        <span>{quantity}</span>
        <button aria-label="Increase quantity" disabled={quantity+step > max} onClick={() => setQuantity(quantity+step)}><Plus size={16}/></button>
      </div>
    </div>}
    <div className={s.total} aria-live="polite">
      {canOrder && <em>{copy.total}</em>}
      <strong>{money(multiplyPaise(variant.price, canOrder ? quantity : 1))}</strong>
      <small>{canOrder && quantity > 1 && money(variant.price)+' × '+quantity+' · '}{variant.label}</small>
    </div>
    {canOrder && <>
      <button className={s.cta} onClick={review}><WhatsappIcon/>{connected ? copy.enquire : copy.review}</button>
      <small>{connected ? copy.confirm : copy.demo}</small>
    </>}
    {features.customCakes && product.customisable && <button className={s.customise}
      onClick={() => openCake({ id: product.id, name: product.name, image: product.images.primary ?? product.images.cutout! })}>
      Customise this cake
    </button>}
    {draft !== null && <Overlay title={copy.review} close={() => setDraft(null)}>
      <textarea aria-label="Enquiry message" rows={9} value={draft} maxLength={MAX_MESSAGE_LENGTH}
        onChange={e => { setDraft(e.target.value); setStatus('') }}/>
      <small role="status">{status || (connected ? 'Review and send in WhatsApp. Availability and price are subject to confirmation.' : 'Demo · Copy only. Nothing will be sent.')}</small>
      <button disabled={!draft.trim() || draft.length > MAX_MESSAGE_LENGTH} className={s.cta} onClick={() => handoff(draft)}>
        {connected && <WhatsappIcon/>}{connected ? copy.open : copy.copy}
      </button>
    </Overlay>}
  </div>
}
