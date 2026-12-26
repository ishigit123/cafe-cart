import { useRef, useState } from 'react'
import type { CakeDesign, CustomCakeRequest } from '../../types/index'
import { useBakery } from '../../hooks/useBakery'
import { earliestOrderDate, latestOrderDate, formatIsoDate, validateOrderDate } from '../../services/calendar/bakeryCalendar'
import { openWhatsapp, composeCustomCakeEnquiry, MAX_MESSAGE_LENGTH } from '../../services/whatsapp/whatsapp'

export function useCakeEnquiry() {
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
  if (!features.customCakes || !config) return null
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

  return {
    draft, change, step, go, visible, show, error, status, body, cc, earliest, latest, message,
    connected, design, deliveryChosen, dateLabel, pickup, delivery, features, open, copy, advance,
    reset: () => { setDraft(initial); go(1) },
  }
}

export type Enquiry = NonNullable<ReturnType<typeof useCakeEnquiry>>
