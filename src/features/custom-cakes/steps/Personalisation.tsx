import s from '../Cakes.module.css'
import type { Enquiry } from '../useCakeEnquiry'
import { CakeSummary } from '../CakeSummary'

export function Personalisation({ enquiry }: { enquiry: Enquiry }) {
  const { cc, draft, change, design, features } = enquiry
  return <>
    <h3 tabIndex={-1}>Make it yours</h3>
    <p>It’s the little things that make it special. All fields are optional.</p>
    <label>Message on cake<input maxLength={cc.inscriptionMaxLength} value={draft.inscription ?? ''}
      onChange={e => change({inscription:e.target.value})}/></label>
    <label>Preferred colours<input maxLength={80} value={draft.colours ?? ''}
      onChange={e => change({colours:e.target.value})}/></label>
    <label>{design ? 'What would you like to change?' : 'Tell us about your dream cake'}
      <textarea rows={3} maxLength={cc.notesMaxLength} placeholder="I’d love lavender bows and a few edible pearls."
        value={draft.notes ?? ''} onChange={e => change({notes:e.target.value})}/>
    </label>
    {features.enquiries && <p className={s.hand}>Have an inspiration photo? Send it along with your message on WhatsApp.</p>}
    <CakeSummary enquiry={enquiry}/>
  </>
}
