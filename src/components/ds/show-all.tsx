'use client'

import { useId, useRef, useState, type ReactNode } from 'react'

/**
 * A long list on a phone: its first rows, and one button that shows the rest. The rows past the first few carry `data-extra` (the caller marks
 * them); ds.css hides them on a phone until the button is pressed. On a wide screen the whole list is there and the button is not.
 */
export function ShowAll({ children, more, less, always }: { children: ReactNode; /** The list is short at every width, not only on a phone: for a long list that is not the first thing the page is for. */ always?: boolean; /** The button while the list is short, e.g. „Arată toate cele 19 scenarii”. */ more: string; less: string }) {
  const id = useId()
  const box = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const toggle = () => {
    const next = !open
    setOpen(next)
    // the first row that has just appeared takes the focus, so a keyboard or a screen reader goes on from there
    if (next) requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('[data-extra]')?.focus({ preventScroll: true }))
  }
  return (
    <div className="ds-more" data-open={open ? '' : undefined} data-always={always ? '' : undefined}>
      <div id={id} ref={box}>{children}</div>
      <button type="button" className="ds-btn ds-more-btn" data-variant="quiet" data-size="md" aria-expanded={open} aria-controls={id} onClick={toggle}>
        {open ? less : more}
      </button>
    </div>
  )
}
