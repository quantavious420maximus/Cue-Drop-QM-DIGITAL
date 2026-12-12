'use client'

import { useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Button, type ButtonSize, type ButtonVariant } from './button'
import { Scrim, Sheet, SheetHead } from './sheet'
import { useModalFocus } from './use-modal-focus'

/**
 * A button that opens a form in a sheet: for a form that is not what the page is for (adding one more to a list). The sheet takes the focus,
 * keeps Tab inside, closes on Escape, on its close button and on a click beside it, and gives the focus back to the button. On a phone it
 * rises from the bottom, above the demo banner; on a wide screen it stands in the middle. What is typed is dropped when it closes.
 */
export function SheetButton({
  label,
  title,
  subtitle,
  closeLabel,
  variant = 'primary',
  size = 'md',
  children,
  ...rest
}: {
  /** The text of the button. */
  label: ReactNode
  /** The title of the sheet (and its accessible name). */
  title: string
  subtitle?: ReactNode
  closeLabel: string
  variant?: ButtonVariant
  size?: ButtonSize
  children: ReactNode
  'data-testid'?: string
}) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant={variant} size={size} aria-haspopup="dialog" onClick={() => setOpen(true)} {...rest}>{label}</Button>
      {open && <Panel title={title} subtitle={subtitle} closeLabel={closeLabel} onClose={() => setOpen(false)}>{children}</Panel>}
    </>
  )
}

function Panel({ title, subtitle, closeLabel, onClose, children }: { title: string; subtitle?: ReactNode; closeLabel: string; onClose(): void; children: ReactNode }) {
  const sheet = useRef<HTMLElement>(null)
  useModalFocus(sheet, true, onClose)
  return createPortal(
    <div className="ds-dialog-wrap ds-formsheet-wrap" data-ui="apple">
      <Scrim onClick={onClose} aria-hidden="true" />
      <Sheet ref={sheet} from="bottom" role="dialog" aria-modal="true" aria-label={title} className="ds-formsheet" data-testid="form-sheet">
        <SheetHead title={title} subtitle={subtitle} onClose={onClose} closeLabel={closeLabel} />
        <div className="ds-formsheet-body">{children}</div>
      </Sheet>
    </div>,
    document.body,
  )
}
