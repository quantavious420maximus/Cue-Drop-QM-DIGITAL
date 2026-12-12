'use client'

import { useEffect, useRef, type SelectHTMLAttributes } from 'react'

/** A select that sends its form the moment a choice is made: a filter with no second button. Without scripts the form keeps its own submit button. */
export function AutoSubmitSelect({ className = '', ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...rest} className={`ds-field ${className}`} onChange={(e) => e.currentTarget.form?.requestSubmit()} />
}

/** Brings the current tab of a row that scrolls sideways into view, without moving the page. Renders nothing. */
export function ScrollToCurrent() {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const row = ref.current?.parentElement
    const cur = row?.querySelector<HTMLElement>('[aria-current]')
    if (row && cur && row.scrollWidth > row.clientWidth) row.scrollLeft = Math.max(0, cur.offsetLeft - (row.clientWidth - cur.offsetWidth) / 2)
  }, [])
  return <span ref={ref} hidden />
}
