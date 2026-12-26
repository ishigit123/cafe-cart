import { useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Copy, X } from 'lucide-react'
import type { CakeDesign, CustomCakeRequest, Option } from '../../domain/types'
import { useBakery } from '../../state/bakeryContext'
import { earliestOrderDate, latestOrderDate, formatIsoDate, validateOrderDate } from '../../services/dates/bakeryCalendar'
import { openWhatsapp, composeCustomCakeEnquiry, MAX_MESSAGE_LENGTH } from '../../services/whatsapp/whatsapp'
import { WhatsappIcon } from '../ui/WhatsappIcon'
import { ResponsiveImage } from '../ui/ResponsiveImage'
import { CakeContext } from './context'
import { CakeDialog } from './CakeDialog'
import s from './Cakes.module.css'

function Choices({label, options, value, select, other, update}: {
  label: string; options: Option[]; value?: string; select: (id:string) => void
  other?: string; update?: (value:string) => void
}) {
  const choices = update && !options.some(o => o.id === 'other') ? [...options,{id:'other',label:'Other'}] : options
  return <fieldset>
    <legend>{label}</legend>
    <div className={s.chips}>
      {choices.map(o => <button type="button" key={o.id} aria-pressed={value === o.id}
        onClick={() => { if (value !== o.id) select(o.id) }}>{o.label}</button>)}
    </div>
    {update && value === 'other' && <label>Other {label.toLowerCase()}
      <input maxLength={60} value={other ?? ''} onChange={e => update(e.target.value)}/>
    </label>}
  </fieldset>
}

export function CakeProvider({children}: {children: ReactNode}) {
  const {bakery,features} = useBakery()
  const config = bakery.customCake
  const {pickup,delivery} = bakery.fulfilment
  const initial: CustomCakeRequest = {fulfilment:pickup ? 'pickup' : 'delivery',noPreference:true,eggless:false}
  const [draft,setDraft] = useState(initial)
  const [step,setStep] = useState(1)
  const [visible,show] = useState(false)
  const [error,report] = useState('')
  const [status,setStatus] = useState('')
  const body = useRef<HTMLDivElement>(null)
  if (!features.customCakes || !config) return children
  const cc = config
  const earliest = earliestOrderDate(cc,bakery.timeZone)
  const latest = latestOrderDate(cc,bakery.timeZone)
  const message = composeCustomCakeEnquiry(bakery,cc,draft)
  const connected = features.whatsappConnected && features.enquiries
  const {design} = draft
  const deliveryChosen = draft.fulfilment === 'delivery'
  const dateLabel = (date:string) => formatIsoDate(date,bakery.locale)
  function change(patch:Partial<CustomCakeRequest>) {
    setDraft(d => ({...d,...patch}))
    report('')
    setStatus('')
  }
  function go(n:number) {
    report('')
    setStatus('')
    setStep(n)
    requestAnimationFrame(() => {
      body.current?.scrollTo({top:0})
      body.current?.querySelector('h3')?.focus({preventScroll:true})
    })
  }
  function open(selected?:CakeDesign) {
    if (selected) change({design:selected})
    show(true)
    go(step)
  }
  function valid() {
    const date = validateOrderDate(draft.date,cc,bakery.timeZone)
    if (!date.ok) {
      if (step !== 1) go(1)
      report(date.reason === 'closed' ? 'The bakery is closed that day. Choose another date.'
        : 'Choose a date between '+dateLabel(date.earliest)+' and '+dateLabel(date.latest)+'.')
      return false
    }
    if (!draft.occasionId || (draft.occasionId === 'other' && !draft.otherOccasion?.trim())) {
      report('Please tell us the occasion.')
      return false
    }
    if (deliveryChosen && !draft.locality?.trim()) {
      report('Enter your delivery locality.')
      return false
    }
    if (step > 1 && ((draft.flavourId === 'other' && !draft.otherFlavour?.trim()) ||
      (draft.sizeId === 'other' && !draft.otherSize?.trim()))) {
      report('Fill in your custom choice or select an undecided option.')
      return false
    }
    return true
  }
  async function copy() {
    if (!valid()) return
    try {
      await navigator.clipboard.writeText(message)
      setStatus('Enquiry copied')
    } catch {
      body.current?.querySelector<HTMLTextAreaElement>('textarea[readonly]')?.select()
      setStatus('Copy the selected message manually.')
    }
  }
  function advance() {
    if (!valid()) return
    if (step < 3) return go(step+1)
    if (!connected) return
    if (message.length > MAX_MESSAGE_LENGTH) return report('Shorten the message or use Copy message.')
    openWhatsapp(bakery,message)
  }

  return <CakeContext.Provider value={open}>
    {children}
    {visible && <CakeDialog title="Let’s plan your cake" close={() => show(false)}>
      <div className={s.progress}>
        <span>Step {step} of 3</span><i><b style={{width:step*100/3+'%'}}/></i>
        <button type="button" onClick={() => { setDraft(initial); go(1) }}>Start over</button>
      </div>
      {design && <div className={s.selected}>
        <ResponsiveImage image={design.image} sizes="60px" priority/>
        <strong>{design.name}</strong>
        <button aria-label="Remove design" onClick={() => change({design:undefined})}><X size={17}/></button>
      </div>}
      <form noValidate onSubmit={e => { e.preventDefault(); if (step < 3) advance() }}>
        <div ref={body} className={s.body}>
          <div key={step} className={s.page}>
            {step === 1 && <>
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
            </>}
            {step === 2 && <>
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
            </>}
            {step === 3 && <>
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
              <label>{connected || !features.enquiries ? 'Enquiry summary' : 'Demo message preview'}
                <textarea readOnly rows={Math.min(20,message.split('\n').length+3)} value={message}/>
              </label>
              <small>Final pricing and availability will be confirmed by the baker{features.enquiries ? ' on WhatsApp' : ''}.</small>
            </>}
          </div>
        </div>
        {error && <p className={s.error} role="alert">{error}</p>}
        {status && <p role="status">{status}</p>}
        <div className={s.bottom}>
          {step > 1 && <button type="button" className={s.link} onClick={() => go(step-1)}><ArrowLeft size={16}/>Back</button>}
          {step === 3 && <button type="button" className={connected ? s.link:s.primary} onClick={copy}><Copy size={16}/>Copy message</button>}
          {step < 3 && <button type="submit" className={s.primary}>Continue <ArrowRight size={18}/></button>}
          {step === 3 && connected && <button type="button" className={s.primary} onClick={advance}><WhatsappIcon/>Send enquiry on WhatsApp</button>}
        </div>
      </form>
    </CakeDialog>}
  </CakeContext.Provider>
}
