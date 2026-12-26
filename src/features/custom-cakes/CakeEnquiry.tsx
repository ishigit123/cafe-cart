import { type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Copy, X } from 'lucide-react'
import { WhatsAppButton } from '../whatsapp/WhatsAppButton'
import { ResponsiveImage } from '../../components/ui/ResponsiveImage/ResponsiveImage'
import { CakeContext } from './context'
import { Dialog } from '../../components/ui/Dialog/Dialog'
import s from './Cakes.module.css'
import { useCakeEnquiry } from './useCakeEnquiry'
import { Celebration } from './steps/Celebration'
import { Preferences } from './steps/Preferences'
import { Personalisation } from './steps/Personalisation'

export function CakeEnquiry({children}: {children: ReactNode}) {
  const enquiry = useCakeEnquiry()
  if (!enquiry) return children
  const { open, visible, show, step, reset, design, change, advance, body, error, status, go, connected, copy } = enquiry

  return <CakeContext.Provider value={open}>
    {children}
    {visible && <Dialog className={s.dialog} title="Let’s plan your cake" close={() => show(false)}>
      <div className={s.progress}>
        <span>Step {step} of 3</span><i><b style={{width:step*100/3+'%'}}/></i>
        <button type="button" onClick={reset}>Start over</button>
      </div>
      {design && <div className={s.selected}>
        <ResponsiveImage image={design.image} sizes="60px" priority/>
        <strong>{design.name}</strong>
        <button aria-label="Remove design" onClick={() => change({design:undefined})}><X size={17}/></button>
      </div>}
      <form noValidate onSubmit={e => { e.preventDefault(); if (step < 3) advance() }}>
        <div ref={body} className={s.body}>
          <div key={step} className={s.page}>
            {step === 1 && <Celebration enquiry={enquiry}/>}
            {step === 2 && <Preferences enquiry={enquiry}/>}
            {step === 3 && <Personalisation enquiry={enquiry}/>}
          </div>
        </div>
        {error && <p className={s.error} role="alert">{error}</p>}
        {status && <p role="status">{status}</p>}
        <div className={s.bottom}>
          {step > 1 && <button type="button" className={s.link} onClick={() => go(step-1)}><ArrowLeft size={16}/>Back</button>}
          {step === 3 && <button type="button" className={connected ? s.link:s.primary} onClick={copy}><Copy size={16}/>Copy message</button>}
          {step < 3 && <button type="submit" className={s.primary}>Continue <ArrowRight size={18}/></button>}
          {step === 3 && connected && <WhatsAppButton className={s.primary} onClick={advance}>Send enquiry on WhatsApp</WhatsAppButton>}
        </div>
      </form>
    </Dialog>}
  </CakeContext.Provider>
}
