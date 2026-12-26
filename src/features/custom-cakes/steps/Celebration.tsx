import type { Enquiry } from '../useCakeEnquiry'
import { Choices } from '../Choices'

export function Celebration({ enquiry }: { enquiry: Enquiry }) {
  const { cc, draft, change, earliest, latest, dateLabel, pickup, delivery, deliveryChosen } = enquiry
  return <>
    <h3 tabIndex={-1}>What’s the celebration?</h3>
    <p>Tell us a little about your special day.</p>
    <Choices label="Occasion" options={cc.occasions} value={draft.occasionId}
      select={occasionId => change({occasionId,otherOccasion:''})}
      other={draft.otherOccasion} update={otherOccasion => change({otherOccasion})}/>
    <label>Required date
      <input type="date" required min={earliest} max={latest} value={draft.date ?? ''}
        onChange={e => change({date:e.target.value})}/>
    </label>
    <small>Earliest date · {dateLabel(earliest)}</small>
    {pickup && delivery ? <Choices label="Fulfilment" options={[{id:'pickup',label:'Pickup'},{id:'delivery',label:'Delivery'}]}
      value={draft.fulfilment} select={id => change({fulfilment:id === 'delivery' ? 'delivery':'pickup',locality:''})}/>
      : <p>{pickup ? 'Pickup only' : 'Delivery only'}</p>}
    {deliveryChosen && <label>Delivery locality<input required maxLength={100} value={draft.locality ?? ''}
      onChange={e => change({locality:e.target.value})}/></label>}
  </>
}
