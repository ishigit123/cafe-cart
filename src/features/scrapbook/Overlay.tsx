import { X } from 'lucide-react'
import { useDialog } from '../../hooks/useDialog'
import type { ReactNode } from 'react'
import s from './Scrapbook.module.css'

export function Overlay({ title, close, children, move }: {
  title: string; close: () => void; children: ReactNode; move?: (step: number) => void
}) {
  const ref = useDialog(false)
  // Gallery arrow keys work from every control inside the native modal.
  // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
  return <dialog ref={ref} aria-label={title} className={s.overlay}
    onCancel={e => { e.preventDefault(); e.stopPropagation(); close() }}
    onKeyDown={e => {
      if (e.key === 'ArrowLeft') move?.(-1)
      if (e.key === 'ArrowRight') move?.(1)
    }}>
    <div className={s.bar}><h3>{title}</h3><button aria-label={'Close '+title} onClick={close}><X/></button></div>
    {children}
  </dialog>
}
