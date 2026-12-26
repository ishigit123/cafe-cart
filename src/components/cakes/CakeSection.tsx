import { useRef, useState } from 'react'
import { ArrowRight, ChevronUp, ZoomIn } from 'lucide-react'
import type { CakeDesign } from '../../domain/types'
import { formatMoney } from '../../domain/money'
import { useBakery } from '../../state/bakeryContext'
import { ResponsiveImage } from '../ui/ResponsiveImage'
import { HandUnderline } from '../ornaments/Ornaments'
import { useCake } from './context'
import { CakeDialog } from './CakeDialog'
import s from './Cakes.module.css'

export function CakeSection() {
  const { bakery } = useBakery()
  const c = bakery.copy.sections
  const config = bakery.customCake!
  const [expanded, expand] = useState(false)
  const [count, show] = useState(6)
  const [failed, hide] = useState<string[]>([])
  const [zoom, preview] = useState<CakeDesign>()
  const gallery = useRef<HTMLHeadingElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const open = useCake()
  const designs = config.galleryEnabled === false ? [] : config.designs?.filter(d => d.enabled !== false && !failed.includes(d.id)) ?? []

  const prints = [...designs.map(d => d.image), ...(designs[0]?.collageDetails ?? [])].slice(0,3)

  function reveal(next: boolean) {
    expand(next)
    show(6)
    requestAnimationFrame(() => {
      const target = next ? gallery.current : toggle.current
      target?.focus({preventScroll:true})
      target?.scrollIntoView({block:next ? 'start' : 'center'})
    })
  }

  return <section id="custom-cakes" className={'container '+s.section} aria-labelledby="cake-title">
    <div className={s.band}>
      <div>
        <p className={s.eyebrow}>{c.cakeBandEyebrow}</p>
        <h2 id="cake-title">{c.cakeBandTitle}<HandUnderline className={s.underline}/></h2>
        <p className={s.intro}>{c.cakeBandText}</p>
        <div className={s.actions}>
          {!!designs.length && <button className={s.primary} aria-expanded={expanded} ref={toggle}
            onClick={() => reveal(!expanded)}>{expanded ? 'Hide designs' : 'Explore designs'}<ArrowRight size={18}/></button>}
          <button className={designs.length ? s.link : s.primary} onClick={() => open()}>Start an enquiry</button>
        </div>
      </div>
      {!!designs.length && <div className={s.collage} aria-hidden>
        {prints.map((image,index) => <div key={index} className={s.print}>
          <ResponsiveImage image={image} onError={() => { const d = designs[index]; if (d) hide(ids => [...ids,d.id]) }} decorative sizes="(max-width: 760px) 45vw, 310px"/>
        </div>)}
        <span>made with love</span>
      </div>}
    </div>
    {expanded && !!designs.length && <div className={s.gallery}>
      <h2 tabIndex={-1} ref={gallery}>A little inspiration</h2>
      <p>A few favourites from our kitchen.</p>
      <div className={s.grid}>
        {designs.slice(0,count).map(d => <article key={d.id}>
          <button className={s.print} onClick={() => preview(d)} aria-label={'Preview '+d.name}>
            <ResponsiveImage image={d.image} onError={() => hide(ids => [...ids,d.id])} sizes="(max-width: 760px) 44vw, 340px"/>
            <ZoomIn size={24}/>
          </button>
          <h3>{d.name}</h3>
          {d.startingPrice != null && <p>From {formatMoney(d.startingPrice,bakery.locale,bakery.currency)}</p>}
          <button className={s.link} onClick={() => open(d)}>Request this design</button>
        </article>)}
      </div>
      <div className={s.actions}>
        {count < designs.length && <button className={s.primary} onClick={() => show(count+6)}>Show more designs</button>}
        <button className={s.link} onClick={() => reveal(false)}>Collapse gallery <ChevronUp size={16}/></button>
      </div>
    </div>}
    {zoom && <CakeDialog title={zoom.name} close={() => preview(undefined)} preview>
      <ResponsiveImage image={zoom.image} priority sizes="90vw" className={s.zoom}/>
    </CakeDialog>}
  </section>
}
