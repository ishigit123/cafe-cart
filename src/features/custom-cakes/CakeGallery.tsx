import { ZoomIn } from 'lucide-react'
import type { CakeDesign } from '../../types/index'
import { formatMoney } from '../../utils/money'
import { useBakery } from '../../hooks/useBakery'
import { Polaroid } from '../../components/ui/Polaroid/Polaroid'
import { useCake } from './context'
import s from './Cakes.module.css'

export function CakeGallery({ designs, preview, hide }: {
  designs: CakeDesign[]; preview: (d: CakeDesign) => void; hide: (id: string) => void
}) {
  const { bakery } = useBakery()
  const open = useCake()
  return (
    <div className={s.grid}>
      {designs.map(d => <article key={d.id}>
        <Polaroid className={s.print} onClick={() => preview(d)} aria-label={'Preview '+d.name}
          photo={{ image: d.image, onError: () => hide(d.id), sizes: "(max-width: 760px) 44vw, 340px" }}>
          <ZoomIn size={24}/>
        </Polaroid>
        <h3>{d.name}</h3>
        {d.startingPrice != null && <p>From {formatMoney(d.startingPrice,bakery.locale,bakery.currency)}</p>}
        <button className={s.link} onClick={() => open(d)}>Request this design</button>
      </article>)}
    </div>
  )
}
