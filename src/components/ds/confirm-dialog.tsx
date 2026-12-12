'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useT } from '../../lib/i18n/client'
import { Button, IconButton } from './button'

/**
 * A modal task: a destructive confirmation. It dims and blocks what is behind it (the scrim), takes focus on the safe button,
 * closes on Escape and on a click on the scrim, and gives focus back to what opened it. Only for what cannot be undone easily;
 * everything else is a sheet or a popover without a scrim.
 */
export function ConfirmDialog({
  title,
  subtitle,
  children,
  confirmLabel,
  cancelLabel = 'Renunț',
  onConfirm,
  onCancel,
  busy,
  confirmDisabled,
  tone = 'destructive',
}: {
  title: string
  /** One quiet line under the title: what the confirmation is about (the event, the thing). */
  subtitle?: ReactNode
  children?: ReactNode
  confirmLabel: string
  cancelLabel?: string
  onConfirm(): void
  onCancel(): void
  busy?: boolean
  confirmDisabled?: boolean
  tone?: 'destructive' | 'primary'
}) {
  const box = useRef<HTMLDivElement>(null)
  const { t } = useT()
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    box.current?.querySelector<HTMLElement>('[data-cancel]')?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
      if (e.key === 'Tab' && box.current) {
        const items = Array.from(box.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, select, textarea'))
        if (items.length === 0) return
        const first = items[0]
        const last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', key)
    return () => {
      document.removeEventListener('keydown', key)
      before?.focus?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return createPortal(
    <div className="ds-dialog-wrap" data-ui="apple">
      <div className="ds-scrim" onClick={onCancel} aria-hidden="true" data-testid="scrim" />
      <div ref={box} role="alertdialog" aria-modal="true" aria-label={title} className="ds-sheet ds-dialog" data-from="bottom">
        <div className="ds-dialog-head">
          <div>
            <h2>{title}</h2>
            {subtitle && <p className="ds-dialog-sub">{subtitle}</p>}
          </div>
          {/* the same way out as „Renunț”, where the eye looks for it; the safe button below keeps the focus */}
          <IconButton label={t('sheet.close')} onClick={onCancel} data-testid="dialog-close">
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </IconButton>
        </div>
        <div className="ds-dialog-body">{children}</div>
        <div className="ds-dialog-actions">
          {/* no autoFocus here: the effect above moves the focus, after it has noted what had it, so closing gives it back to the opener */}
          <Button variant="secondary" onClick={onCancel} data-cancel="">{cancelLabel}</Button>
          <Button variant={tone} disabled={busy || confirmDisabled} onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
