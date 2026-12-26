import { useLayoutEffect, useRef } from 'react'

export function useDialog(lockPage = true) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    const root = document.documentElement
    const locked = root.classList.contains('dialog-open')
    const trigger = document.activeElement
    if (lockPage) root.classList.add('dialog-open')
    dialog.showModal()
    return () => {
      dialog.close()
      if (lockPage && !locked) root.classList.remove('dialog-open')
      if (lockPage && trigger instanceof HTMLElement) trigger.focus({preventScroll:true})
    }
  }, [lockPage])
  return ref
}
