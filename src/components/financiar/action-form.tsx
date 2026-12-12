'use client'

import { useActionState } from 'react'
import { ConfirmSubmit } from '../ds/confirm-submit'
import { Button } from '../ui/button'

export type FinResult = { error: string } | { done: true; message: string }
type Action = (prev: FinResult | null, data: FormData) => Promise<FinResult>

/** What the confirmation dialog of an action that cannot be taken back says. */
export interface Ask {
  title: string
  text: string
  yes: string
  cancel: string
}

/** A small form with one button and the answer of the server beside it: what was written, or why it was refused. With `ask`, the press asks first. */
export function ActionForm({ action, fields, label, variant = 'ghost', children, ask }: { action: Action; fields: Record<string, string>; label: string; variant?: 'primary' | 'ghost' | 'danger'; children?: React.ReactNode; ask?: Ask }) {
  const [state, run, pending] = useActionState<FinResult | null, FormData>(action, null)
  return (
    <form action={run} className="inline-flex flex-wrap items-center gap-1.5">
      {Object.entries(fields).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      {children}
      {ask ? (
        <ConfirmSubmit variant="secondary" disabled={pending} className="!px-3 !py-1 text-xs" title={ask.title} text={ask.text} confirmLabel={ask.yes} cancelLabel={ask.cancel}>{label}</ConfirmSubmit>
      ) : (
        <Button type="submit" variant={variant} disabled={pending} className="!px-3 !py-1 text-xs">{label}</Button>
      )}
      {state && <span role="status" className={`text-xs ${'error' in state ? 'text-scarlet-ink' : 'text-ok-ink'}`}>{'error' in state ? state.error : state.message}</span>}
    </form>
  )
}
