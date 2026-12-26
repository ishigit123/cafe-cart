import { useRef, useState } from 'react'
import { useBakery } from '../../state/bakeryContext'
import { composeGeneralEnquiry, openWhatsapp } from '../../services/whatsapp/whatsapp'
import { CakeDialog } from '../cakes/CakeDialog'
import { WhatsappIcon } from './WhatsappIcon'
import s from './GeneralEnquiry.module.css'

export function GeneralEnquiry() {
  const { bakery, features } = useBakery()
  const [preview, show] = useState(false)
  const [status, report] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)
  if (!features.enquiries) return null
  const message = composeGeneralEnquiry(bakery)
  function enquire() {
    if (features.whatsappConnected) return openWhatsapp(bakery, message)
    report('')
    show(true)
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(message)
      report('Copied')
    } catch {
      field.current?.select()
      report('Copy the selected message manually.')
    }
  }
  return <div className={s.entry}>
    <button className={s.action} onClick={enquire}><WhatsappIcon/>Chat on WhatsApp</button>
    {preview && <CakeDialog title="General enquiry" preview close={() => show(false)}>
      <div className={s.review}>
        <p>Preview only. Nothing will be sent.</p>
        <textarea ref={field} aria-label="Message preview" readOnly rows={5} value={message}/>
        <button className={s.action} onClick={copy}>{bakery.copy.counter.scrapbook.copy}</button>
        <span role="status">{status}</span>
      </div>
    </CakeDialog>}
  </div>
}
