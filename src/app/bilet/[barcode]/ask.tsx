'use client'

import { useState, useTransition } from 'react'
import { Badge } from '../../../components/ui/badge'
import { Button } from '../../../components/ui/button'
import { Card } from '../../../components/ui/card'
import { showDateIn } from '../../../domain/suport/templates'
import { useT } from '../../../lib/i18n/client'
import { askAction, type AskState } from './actions'

const QUICK = ['cf.ask.q1', 'cf.ask.q2', 'cf.ask.q3', 'cf.ask.q4', 'cf.ask.q5', 'cf.ask.q6', 'cf.ask.q7'] as const

const field = 'w-full rounded-ctl border border-edge bg-sunken px-3 py-2 text-base text-ink'

export function DownloadButton() {
  const { t } = useT()
  const [done, setDone] = useState(false)
  return (
    <div>
      <Button type="button" className="w-full" size="lg" onClick={() => setDone(true)}>
        {t('tk.download')}
      </Button>
      {done && (
        <p role="status" className="ds-subtitle mt-2 text-center">
          {t('tk.download.done')}
        </p>
      )}
    </div>
  )
}

export function Ask({ barcode }: { barcode: string }) {
  const { t } = useT()
  const [question, setQuestion] = useState('')
  const [state, setState] = useState<AskState | null>(null)
  const [pending, start] = useTransition()

  const send = (q: string) =>
    start(async () => {
      setState(await askAction(barcode, q))
    })

  return (
    <section aria-labelledby="intreaba" className="grid gap-4">
      <h2 id="intreaba" className="ds-section-title">{t('tk.ask.title')}</h2>
      <p className="ds-subtitle">{t('tk.ask.note')}</p>
      <div className="ds-card ds-asklist" role="group" aria-label={t('tk.ask.quick')}>
        {QUICK.map((key) => {
          const q = t(key)
          return (
          <button
            key={key}
            type="button"
            disabled={pending}
            onClick={() => {
              setQuestion(q)
              send(q)
            }}
            className="ds-askrow"
          >
            {q}
          </button>
          )
        })}
      </div>
      <form
        className="grid gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          send(question)
        }}
      >
        <label className="grid gap-1">
          <span className="ds-subtitle">{t('tk.ask.own')}</span>
          <textarea value={question} onChange={(e) => setQuestion(e.target.value)} rows={3} maxLength={500} className={field} placeholder={t('tk.ask.hint')} />
        </label>
        <Button type="submit" variant="ghost" disabled={pending || question.trim() === ''}>
          {pending ? t('tk.ask.busy') : t('tk.ask.send')}
        </Button>
      </form>
      {state && 'error' in state && <p role="alert" className="text-sm text-scarlet-ink">{state.error}</p>}
      {state && 'answer' in state && <AnswerCard answer={state.answer} />}
    </section>
  )
}

function AnswerCard({ answer }: { answer: Extract<AskState, { answer: unknown }>['answer'] }) {
  const { t, lang } = useT()
  return (
    <Card aria-live="polite" className={answer.reason === 'conflict' ? 'border-warn' : ''}>
      <p>{answer.text}</p>
      {answer.facts.length > 0 && (
        <ul className="mt-4 grid gap-3">
          {answer.facts.map((f, i) => (
            <li key={i} className="text-sm">
              <span className="text-ink-3">{f.label}: </span>
              <Badge tone="accent">{showDateIn(lang, f.value)}</Badge>
              <p className="mt-1 text-ink-3">
                {'ticket_field' in f.source ? t('cf.ask.fromTicket') : t('cf.ask.source', { document: f.source.document, sentence: f.source.sentence })}
              </p>
            </li>
          ))}
        </ul>
      )}
      {answer.note && (
        <p role="note" className="mt-4 text-sm text-ink-3" data-testid="ask-model-note">
          {answer.note}
        </p>
      )}
      {answer.reason === 'conflict' && (
        <p className="mt-4 text-sm text-warn-ink">{t('cf.ask.conflict')}</p>
      )}
      {answer.escalated && (
        <p role="status" className="mt-4 rounded-ctl bg-sunken p-3 text-sm font-semibold">
          {t('cf.ask.escalated')}
        </p>
      )}
    </Card>
  )
}
