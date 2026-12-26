import { ArrowLeft, ArrowRight, X } from 'lucide-react'
import type { Category, Product } from '../../types/index'
import { useBakery } from '../../hooks/useBakery'
import ring from '../../../assets/shared/textures/ring.svg'
import s from './Scrapbook.module.css'
import { useScrapbook } from './useScrapbook'
import { PhotoCollage } from './PhotoCollage'
import { ProductOptions } from './ProductOptions'

export interface Props {
  product: Product
  products: Product[]
  category: Category
  origin: HTMLElement | null
  onClose: (id: string) => void
}

export function Scrapbook({ product, products, category, origin, onClose }: Props) {
  const { bakery } = useBakery()
  const copy = bakery.copy.counter
  const { ref, page, current, turn } = useScrapbook({ product, products, origin })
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
          <PhotoCollage product={current}/>
          <ProductOptions product={current}/>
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
