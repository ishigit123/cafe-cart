import { useLayoutEffect, useRef, useState } from 'react'
import type { Props } from './Scrapbook'

function lift(source: HTMLElement, target: HTMLElement, dialog: HTMLDialogElement) {
  const a = source.getBoundingClientRect()
  const b = target.getBoundingClientRect()
  const ghost = source.cloneNode(true) as HTMLElement
  ghost.setAttribute('aria-hidden', 'true')
  Object.assign(ghost.style, { position: 'fixed', left: a.x+'px', top: a.y+'px', width: a.width+'px',
    height: a.height+'px', pointerEvents: 'none', zIndex: 10 })
  dialog.append(ghost)
  const x = b.x - a.x + (b.width - a.width)/2
  const y = b.y - a.y + (b.height - a.height)/2
  const timing = { duration: 350, easing: 'cubic-bezier(.25,.65,.32,1)' }
  ghost.animate([
    { transform: 'none', opacity: 1 },
    { transform: 'translateY(-24px) scale(1.09)', opacity: 1, offset: .32 },
    { transform: 'translate('+x+'px,'+y+'px) scale('+b.width/a.width+') rotate(-3deg)', opacity: 0 },
  ], timing).onfinish = () => ghost.remove()
  target.animate([{opacity: 0}, {opacity: 0, offset: .35}, {opacity: 1}], timing)
  return () => ghost.remove()
}

export function useScrapbook({ product, products, origin }: Pick<Props, 'product' | 'products' | 'origin'>) {
  const ref = useRef<HTMLDialogElement>(null)
  const [page, setPage] = useState({ index: products.indexOf(product), direction: 0 })
  const current = products[page.index]!

  useLayoutEffect(() => {
    const dialog = ref.current!
    const top = window.scrollY
    const source = document.querySelector<HTMLElement>('[data-product-image="'+CSS.escape(product.id)+'"]')
    document.documentElement.classList.add('dialog-open')
    dialog.showModal()
    const target = dialog.querySelector<HTMLElement>('[data-print]')!
    const cleanup = source && !matchMedia('(prefers-reduced-motion: reduce)').matches
      ? lift(source, target, dialog) : undefined
    return () => {
      cleanup?.()
      dialog.close()
      document.documentElement.classList.remove('dialog-open')
      origin?.focus({ preventScroll: true })
      if (origin?.matches('[data-centre]')) {
        // The shelf updates its active button in the same commit that unmounts this dialog.
        queueMicrotask(() => document.querySelector<HTMLElement>('[data-centre="true"]')?.focus({ preventScroll: true }))
      }
      window.scrollTo({ top, behavior: 'instant' })
    }
  }, [origin, product])

  function turn(direction: number) {
    setPage(p => ({ index: (p.index + direction + products.length) % products.length, direction }))
    ref.current!.scrollTop = 0
  }
  return { ref, page, current, turn }
}
