import { useDialog } from '../../../hooks/useDialog'
import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import s from './Dialog.module.css'

export function Dialog({ title, children, close, preview = false, className = '' }: {
  title: string; children: ReactNode; close: () => void; preview?: boolean; className?: string
}) {
  const ref = useDialog()
  function dismiss() {
    const node = ref.current!
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return close()
    node.animate([{opacity:1},{opacity:0,transform:'translateY(10px)'}],{duration:180,fill:'forwards'}).onfinish = close
  }
  return <dialog className={[s.dialog, className].join(' ')} data-preview={preview} aria-label={title} ref={ref}
    onCancel={e => {e.preventDefault(); dismiss()}}>
    <div className={s.top}>
      <h2>{title}</h2>
      <button aria-label="Close" onClick={dismiss}><X size={22}/></button>
    </div>
    {children}
  </dialog>
}
