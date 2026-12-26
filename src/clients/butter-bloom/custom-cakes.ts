import photos from './cake-photos.json' with { type: 'json' }
import { rupees } from '../../utils/money.ts'
import { responsiveImage } from '../shared/assets.ts'
import type { CustomCakeConfig } from '../../types/index.ts'

const designs = photos.filter(p => p.enabled).map(p => {
  const width = Math.min(p.width, 1440)
  return {
    id: p.id,
    name: p.name,
    image: responsiveImage({
      dir: 'butter-bloom/custom-cakes', name: p.id, alt: p.alt,
      widths: [...[320,640,960].filter(w => w < width), width],
      width, height: Math.round(p.height * width / p.width),
    }),
  }
})

export const customCake: CustomCakeConfig = {
  galleryEnabled: true,
  designs,
  leadTimeDays: 3,
  orderCutoffHour: 18,
  maxAdvanceDays: 90,
  closedWeekdays: [1],
  closedDates: [],
  occasions: [
    { id: 'birthday', label: 'Birthday' },
    { id: 'anniversary', label: 'Anniversary' },
    { id: 'wedding', label: 'Wedding' },
    { id: 'just-because', label: 'Just because' },
  ],
  flavours: [
    { id: 'vanilla', label: 'Vanilla' },
    { id: 'chocolate', label: 'Chocolate' },
    { id: 'lemon', label: 'Lemon' },
    { id: 'red-velvet', label: 'Red velvet' },
  ],
  sizes: [
    { id: '500g', label: '500 g', priceFrom: rupees(850) },
    { id: '1kg', label: '1 kg', priceFrom: rupees(1600) },
    { id: '1-5kg', label: '1.5 kg' },
    { id: '2kg', label: '2 kg', priceFrom: rupees(3000) },
  ],
  shapes: [
    { id: 'round', label: 'Round' },
    { id: 'heart', label: 'Heart' },
    { id: 'square', label: 'Square' },
  ],
  eggPreference: true,
  frostings: [
    { id: 'buttercream', label: 'Buttercream' },
    { id: 'whipped-cream', label: 'Whipped cream' },
    { id: 'ganache', label: 'Chocolate ganache' },
  ],
  inscriptionMaxLength: 40,
  notesMaxLength: 400,
}
