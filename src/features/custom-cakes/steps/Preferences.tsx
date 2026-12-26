import type { Enquiry } from '../useCakeEnquiry'
import { Choices } from '../Choices'

export function Preferences({ enquiry }: { enquiry: Enquiry }) {
  const { cc, draft, change } = enquiry
  return <>
    <h3 tabIndex={-1}>Let’s talk cake</h3>
    <p>The delicious little details.</p>
    <Choices label="Flavour" options={[...cc.flavours,{id:'unsure',label:'Help me choose'}]} value={draft.flavourId ?? 'unsure'}
      select={flavourId => change({flavourId,otherFlavour:''})}
      other={draft.otherFlavour} update={otherFlavour => change({otherFlavour})}/>
    <Choices label="Size" options={[...cc.sizes,{id:'unsure',label:'Not sure yet'}]} value={draft.sizeId ?? 'unsure'}
      select={sizeId => change({sizeId,otherSize:''})}
      other={draft.otherSize} update={otherSize => change({otherSize})}/>
    {cc.egglessOnly ? <p>All our cakes are eggless.</p> : cc.eggPreference &&
      <Choices label="Egg preference" options={[{id:'eggless',label:'Eggless'},{id:'regular',label:'With egg'},{id:'any',label:'No preference'}]}
        value={draft.noPreference ? 'any' : draft.eggless ? 'eggless':'regular'}
        select={id => change({noPreference:id==='any',eggless:id==='eggless'})}/>}
  </>
}
