import type { ComponentProps } from 'react'
import { WhatsAppIcon } from './WhatsAppIcon'

export function WhatsAppButton({ children, ...props }: ComponentProps<'button'>) {
  return <button type="button" {...props}><WhatsAppIcon/>{children}</button>
}
