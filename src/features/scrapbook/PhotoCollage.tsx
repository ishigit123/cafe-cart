import { useState } from 'react'
import type { Product } from '../../types/index'
import { Polaroid } from '../../components/ui/Polaroid/Polaroid'
import tape from '../../../assets/shared/textures/tape.svg'
import arrow from '../../../assets/shared/textures/arrow.svg'
import s from './Scrapbook.module.css'
import { PhotoGallery } from './PhotoGallery'

export function PhotoCollage({product}: {product: Product}) {
  const [zoom, setZoom] = useState<number | null>(null)
  const { primary, details, cutout } = product.images
  const images = primary ? [primary, ...details] : details.length ? details : [cutout!]
  const count = images.length
  const move = (step: number) => setZoom(i => ((i ?? 0) + count + step) % count)
  const note = product.annotations.find(a => a.photo === 1 && a.text.length <= 26)
  return <div className={s.gallery}>
    <div className={s.collage} data-count={Math.min(4,count)}>
      {images.slice(0,4).map((image,i) =>
        <Polaroid data-print={i} key={i} onClick={() => setZoom(i)}
          aria-label={'Zoom '+image.alt+(i === 3 && count > 4 ? ', '+(count-4)+' more photos' : '')}
          photo={{ image, priority: !i, sizes: i ? '220px' : '(min-width: 760px) 460px, 70vw' }}>
          <img className={s.tape} src={tape} alt=""/>
          {i === 3 && count > 4 && <strong>+{count-4}</strong>}
        </Polaroid>)}
      {note && count >= 3 && <span className={s.note}><img src={arrow} alt=""/>{note.text}</span>}
    </div>
    {zoom !== null && <PhotoGallery images={images} zoom={zoom} close={() => setZoom(null)} move={move}/>}
  </div>
}
