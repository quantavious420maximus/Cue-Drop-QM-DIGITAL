'use client'

import { useState, useTransition } from 'react'
import { chooseFanAction, type ChooseState } from '../../app/bilet/[barcode]/choose'
import type { FanChoiceKind } from '../../domain/incident/types'
import { useT } from '../../lib/i18n/client'
import { Button } from '../ui/button'
import { Card } from '../ui/card'
import { field } from '../ui/field'

export interface IncidentCardProps {
  barcode: string
  text: string
  choices: FanChoiceKind[]
  /** What the ticket says after the choice was made, or null while it was not. */
  confirmed: string | null
  days: { value: string; label: string }[]
  benefits: { id: string; name: string }[]
}

/** A schedule change that asks the owner of the ticket something. After the choice it only says what was chosen. */
export function IncidentCard({ barcode, text, choices, confirmed, days, benefits }: IncidentCardProps) {
  const { t } = useT()
  const [open, setOpen] = useState<FanChoiceKind | null>(null)
  const [value, setValue] = useState('')
  const [state, setState] = useState<ChooseState | null>(null)
  const [pending, start] = useTransition()
  const done = confirmed ?? (state && 'done' in state ? state.done : null)

  const send = (choice: FanChoiceKind, detail: string) =>
    start(async () => {
      setState(await chooseFanAction(barcode, choice, detail))
    })

  return (
    <Card role="status" className="border-warn">
      <p className="text-xs font-semibold uppercase tracking-wide text-warn-ink">{t('tk.notice.label')}</p>
      <p className="mt-2 text-sm">{text}</p>
      {done ? (
        <p className="mt-3 text-sm font-semibold" data-testid="alegere-confirmata">{done}</p>
      ) : (
        <div className="mt-3 grid gap-2">
          <div className="flex flex-wrap gap-2">
            {choices.map((c) => (
              <Button key={c} type="button" variant={open === c ? 'primary' : 'ghost'} onClick={() => { setOpen(c); setValue(c === 'alta_zi' ? (days[0]?.value ?? '') : c === 'beneficiu' ? (benefits[0]?.id ?? '') : ''); setState(null) }}>
                {t(`tk.ic.${c}` as const)}
              </Button>
            ))}
          </div>
          {open === 'alta_zi' && (
            <label className="grid gap-1 text-sm">
              <span>{t('tk.ic.day')}</span>
              <select className={field} value={value} onChange={(e) => setValue(e.target.value)}>
                {days.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </label>
          )}
          {open === 'beneficiu' && (
            <label className="grid gap-1 text-sm">
              <span>{t('tk.ic.benefit')}</span>
              <select className={field} value={value} onChange={(e) => setValue(e.target.value)}>
                {benefits.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </label>
          )}
          {open === 'rambursare' && (
            <label className="grid gap-1 text-sm">
              <span>{t('tk.ic.note')}</span>
              <textarea className={field} rows={2} maxLength={300} value={value} onChange={(e) => setValue(e.target.value)} />
              <span className="text-xs text-ink-3">{t('tk.ic.noteHint')}</span>
            </label>
          )}
          {open && <div><Button type="button" disabled={pending} onClick={() => send(open, value)}>{open === 'rambursare' ? t('tk.ic.send') : t('tk.ic.confirm')}</Button></div>}
          {state && 'error' in state && <p role="alert" className="text-sm text-scarlet-ink">{state.error}</p>}
        </div>
      )}
    </Card>
  )
}
