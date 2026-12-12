'use client'

import { useRef, useState, useTransition, type ReactNode } from 'react'
import { ConfirmDialog } from '../ds/confirm-dialog'
import { field } from '../ui/field'
import { Button } from '../ui/button'

type State = { error: string } | { done: string }

/** A form that calls a server action and says, right under itself, what came back. */
export function ActionForm({ action, submit, variant = 'primary', children, className = 'grid gap-2', testId }: { action: (data: FormData) => Promise<State>; submit: string; variant?: 'primary' | 'ghost' | 'danger'; children?: ReactNode; className?: string; testId?: string }) {
  const [state, setState] = useState<State | null>(null)
  const [pending, start] = useTransition()
  return (
    <form
      className={className}
      data-testid={testId}
      action={(data) =>
        start(async () => {
          setState(await action(data))
        })
      }
    >
      {children}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant={variant} disabled={pending}>{submit}</Button>
        {state && 'error' in state && <span role="alert" className="text-sm text-scarlet-ink">{state.error}</span>}
        {state && 'done' in state && <span role="status" className="text-sm text-ok-ink">{state.done}</span>}
      </div>
    </form>
  )
}

/**
 * „Respinge” with a reason: the button opens a confirmation (a modal task, with the scrim) that asks for the reason; the form's own
 * hidden fields travel along and the field is still called `reason`.
 */
export function RejectForm({ action, submit, title, reasonLabel, children, className = 'grid gap-2' }: { action: (data: FormData) => Promise<State>; submit: string; title: string; reasonLabel: string; children?: ReactNode; className?: string }) {
  const form = useRef<HTMLFormElement>(null)
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [state, setState] = useState<State | null>(null)
  const [pending, start] = useTransition()
  const send = () => {
    if (!form.current || reason.trim() === '') return
    const data = new FormData(form.current)
    data.set('reason', reason)
    setOpen(false)
    start(async () => {
      setState(await action(data))
    })
  }
  return (
    <form ref={form} className={className} onSubmit={(e) => e.preventDefault()}>
      {children}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="danger" disabled={pending} onClick={() => setOpen(true)}>{submit}</Button>
        {state && 'error' in state && <span role="alert" className="text-sm text-scarlet-ink">{state.error}</span>}
        {state && 'done' in state && <span role="status" className="text-sm text-ok-ink">{state.done}</span>}
      </div>
      {open && (
        <ConfirmDialog title={title} confirmLabel={submit} onCancel={() => setOpen(false)} onConfirm={send} confirmDisabled={reason.trim() === ''}>
          <label className="grid gap-1">
            <span className="ds-subtitle">{reasonLabel}</span>
            <input name="reason" required maxLength={300} autoFocus className={field} value={reason} onChange={(e) => setReason(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); send() } }} />
          </label>
        </ConfirmDialog>
      )}
    </form>
  )
}
