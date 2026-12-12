'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Button, type ButtonVariant } from './button'

/**
 * A button that opens a popover under it. The popover grows from the trigger (its transform origin is the corner next to the button),
 * closes on Escape, on a click outside and when focus leaves it.
 */
export function Popover({ label, children, align = 'right', variant = 'secondary', triggerClass = '', triggerTitle, triggerLabel, triggerTestId, panelClass = '' }: { label: ReactNode; /** The content, or a function that gets `close` (for an item that should shut the popover when it is used). */ children: ReactNode | ((close: () => void) => ReactNode); align?: 'left' | 'right'; variant?: ButtonVariant; triggerClass?: string; triggerTitle?: string; /** The accessible name, when the label is only a glyph. */ triggerLabel?: string; triggerTestId?: string; panelClass?: string }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        // the focus was on the button or inside the popover: it goes back to the button, never to the top of the page with the popover gone
        if (root.current?.contains(document.activeElement)) root.current.querySelector<HTMLElement>('button[aria-haspopup]')?.focus()
        setOpen(false)
      }
    }
    // Tab that walks out of the popover closes it: nothing stays open behind the keyboard
    const onFocusOut = (e: FocusEvent) => {
      const next = e.relatedTarget as Node | null
      if (next && root.current && !root.current.contains(next)) setOpen(false)
    }
    const box = root.current
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey, true)
    box?.addEventListener('focusout', onFocusOut)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey, true)
      box?.removeEventListener('focusout', onFocusOut)
    }
  }, [open])
  return (
    <span ref={root} className="relative inline-block">
      <Button variant={variant} size="sm" className={triggerClass} aria-expanded={open} aria-haspopup="dialog" aria-label={triggerLabel} title={triggerTitle ?? triggerLabel} data-testid={triggerTestId} onClick={() => setOpen((o) => !o)}>{label}</Button>
      {open && (
        <div role="dialog" aria-label={triggerLabel} className={`ds-popover mt-2 ${panelClass}`} style={{ [align === 'right' ? 'right' : 'left']: 0, ['--ds-origin' as string]: `top ${align}` }}>
          {typeof children === 'function' ? children(() => setOpen(false)) : children}
        </div>
      )}
    </span>
  )
}
