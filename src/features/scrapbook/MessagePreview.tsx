import { WhatsAppIcon } from '../whatsapp/WhatsAppIcon'
import { useState } from 'react'
import { openWhatsapp, MAX_MESSAGE_LENGTH } from '../../services/whatsapp/whatsapp'
import { useBakery } from '../../hooks/useBakery'
import s from './Scrapbook.module.css'
import { Overlay } from './Overlay'

export function MessagePreview({ draft, setDraft }: {draft: string; setDraft: (value: string | null) => void}) {
  const { bakery, features } = useBakery()
  const copy = bakery.copy.counter.scrapbook
  const connected = features.whatsappConnected
  const [status, setStatus] = useState('')
  async function handoff(message: string) {
    if (connected) return openWhatsapp(bakery, message)
    try {
      await navigator.clipboard.writeText(message)
      setStatus('Copied')
    } catch {
      setStatus('Select the message above to copy it manually.')
    }
  }
  return <Overlay title={copy.review} close={() => setDraft(null)}>
      <textarea aria-label="Enquiry message" rows={9} value={draft} maxLength={MAX_MESSAGE_LENGTH}
        onChange={e => { setDraft(e.target.value); setStatus('') }}/>
      <small role="status">{status || (connected ? 'Review and send in WhatsApp. Availability and price are subject to confirmation.' : 'Demo · Copy only. Nothing will be sent.')}</small>
      <button disabled={!draft.trim() || draft.length > MAX_MESSAGE_LENGTH} className={s.cta} onClick={() => handoff(draft)}>
        {connected && <WhatsAppIcon/>}{connected ? copy.open : copy.copy}
      </button>
    </Overlay>
}
