import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import s from './Cakes.module.css'

export function CakeDialog({ title, children, close, preview = false }: {
  title: string; children: ReactNode; close: () => void; preview?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    const root = document.documentElement
    const locked = root.classList.contains('dialog-open')
    const trigger = document.activeElement
    root.classList.add('dialog-open')
    dialog.showModal()
    return () => {
      dialog.close()
      if (!locked) root.classList.remove('dialog-open')
      if (trigger instanceof HTMLElement) trigger.focus({preventScroll:true})
    }
  }, [])
  function dismiss() {
    const node = ref.current!
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return close()
    node.animate([{opacity:1},{opacity:0,transform:'translateY(10px)'}],{duration:180,fill:'forwards'}).onfinish = close
  }
  return <dialog className={s.dialog} data-preview={preview} aria-label={title} ref={ref}
    onCancel={e => {e.preventDefault(); dismiss()}}>
    <div className={s.top}>
      <h2>{title}</h2>
      <button aria-label="Close" onClick={dismiss}><X size={22}/></button>
    </div>
    {children}
  </dialog>
}
