'use client'

import { useEffect, useRef } from 'react'

/**
 * Opens the record the address points at. A link that ends in `#<id>` goes to one record of a list (a decision in the register): this opens
 * its `<details>` and brings it into view, so the link lands on the record and not just on the page. It renders nothing visible.
 */
export function HashOpen({ id }: { id: string }) {
  const mark = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const look = () => {
      let wanted = ''
      try {
        wanted = decodeURIComponent(window.location.hash.slice(1))
      } catch {
        wanted = window.location.hash.slice(1)
      }
      if (wanted !== id) return
      const details = mark.current?.closest('details')
      if (!details) return
      details.open = true
      details.setAttribute('data-target', 'true')
      details.scrollIntoView({ block: 'start' })
    }
    look()
    window.addEventListener('hashchange', look)
    return () => window.removeEventListener('hashchange', look)
  }, [id])
  return <span ref={mark} hidden />
}
