import { ArrowLeft, ArrowRight } from 'lucide-react'
import { ResponsiveImage } from '../../components/ui/ResponsiveImage/ResponsiveImage'
import s from './Scrapbook.module.css'
import type { ImageSource } from '../../types/index'
import { Overlay } from './Overlay'

export function PhotoGallery({images, zoom, close, move}: {
  images: ImageSource[]; zoom: number; close: () => void; move: (step: number) => void
}) {
  const count = images.length
  return <Overlay title="Photo gallery" close={close} move={move}>
      <div className={s.zoom}><ResponsiveImage image={images[zoom]!} priority sizes="90vw"/></div>
      {count > 1 && <div className={s.nav}>
        <button aria-label="Previous photo" onClick={() => move(-1)}><ArrowLeft/></button>
        <span aria-live="polite">{zoom+1} / {count}</span>
        <button aria-label="Next photo" onClick={() => move(1)}><ArrowRight/></button>
      </div>}
    </Overlay>
}
