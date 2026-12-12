'use client'

import { useActionState } from 'react'
import { Button } from '../../../components/ui/button'
import { MoreOptions } from '../../../components/ds/calm'
import { field } from '../../../components/ui/field'
import { useT } from '../../../lib/i18n/client'
import { decideAction, proposeDecisionAction, supersedeAction, type DecisionResult } from './actions'

type Action = (prev: DecisionResult | null, data: FormData) => Promise<DecisionResult>

function Result({ state, ok }: { state: DecisionResult | null; ok: string }) {
  if (!state) return null
  return (
    <p role="status" className={`text-sm ${'error' in state ? 'text-scarlet-ink' : 'text-ok-ink'}`}>
      {'error' in state ? state.error : `${ok} ${state.id}.`}
    </p>
  )
}

const Label = ({ text, children }: { text: string; children: React.ReactNode }) => (
  <label className="grid gap-1 text-sm">
    <span className="text-ink-3">{text}</span>
    {children}
  </label>
)

function useForm(action: Action) {
  return useActionState<DecisionResult | null, FormData>(action, null)
}

/** A new proposal. The options go one to a line, „varianta | ce urmează din ea”. */
export function ProposeForm({ workPoints, post }: { workPoints: { id: string; name: string }[]; post: string }) {
  const [state, run, pending] = useForm(proposeDecisionAction)
  const { t } = useT()
  return (
    <form action={run} className="grid gap-3">
      <Label text={t('dec.f.what')}>
        <input name="what" required className={field} />
      </Label>
      <Label text={t('dec.f.proposedBy')}>
        <input name="proposed_by" required defaultValue={post} className={field} placeholder={t('dec.f.ph.post')} />
      </Label>
      <Label text={t('dec.f.options')}>
        <textarea name="options" required rows={3} className={field} placeholder={t('dec.f.options.ph')} aria-describedby="dec-options-hint" />
        <span id="dec-options-hint" className="ds-subtitle">{t('dec.f.options.hint')}</span>
      </Label>
      <MoreOptions label={t('calm.more')}>
        <Label text={t('dec.f.where')}>
          <select name="where" className={field} defaultValue="central">
            {workPoints.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
          </select>
        </Label>
        <Label text={t('dec.based')}>
          <input name="based_on" className={field} />
        </Label>
        <Label text={t('dec.f.tasks')}>
          <textarea name="tasks" rows={2} className={field} />
        </Label>
      </MoreOptions>
      <div><Button type="submit" disabled={pending}>{t('dec.f.write')}</Button></div>
      <Result state={state} ok={t('dec.f.written')} />
    </form>
  )
}

/** The decider: a post, one of the options, and why. */
export function DecideForm({ id, options }: { id: string; options: string[] }) {
  const [state, run, pending] = useForm(decideAction)
  const { t } = useT()
  return (
    <form action={run} className="grid gap-3">
      <input type="hidden" name="id" value={id} />
      <div className="grid gap-3 md:grid-cols-2">
        <Label text={t('dec.f.decidedBy')}>
          <input name="decided_by" required className={field} placeholder={t('dec.f.ph.decider')} />
        </Label>
        <Label text={t('dec.f.chosen')}>
          <select name="chosen" className={field}>
            {options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Label>
      </div>
      <Label text={t('dec.why')}>
        <input name="why" required className={field} />
      </Label>
      <MoreOptions label={t('calm.more')}>
        <Label text={t('dec.f.changed')}>
          <input name="changed" className={field} />
        </Label>
      </MoreOptions>
      <div><Button type="submit" disabled={pending}>{t('dec.decide')}</Button></div>
      <Result state={state} ok={t('dec.f.decided')} />
    </form>
  )
}

/** A new decision in the place of one already taken. */
export function SupersedeForm({ id, options }: { id: string; options: string[] }) {
  const [state, run, pending] = useForm(supersedeAction)
  const { t } = useT()
  return (
    <form action={run} className="grid gap-3">
      <input type="hidden" name="id" value={id} />
      <div className="grid gap-3 md:grid-cols-3">
        <Label text={t('dec.f.proposes')}>
          <input name="proposed_by" required className={field} />
        </Label>
        <Label text={t('dec.f.decidedBy')}>
          <input name="decided_by" required className={field} />
        </Label>
        <Label text={t('dec.f.chosen')}>
          <select name="chosen" className={field}>
            {options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Label>
      </div>
      <Label text={t('dec.f.whyReplace')}>
        <input name="why" required className={field} />
      </Label>
      <MoreOptions label={t('calm.more')}>
        <Label text={t('dec.f.changed')}>
          <input name="changed" className={field} />
        </Label>
      </MoreOptions>
      <div><Button type="submit" variant="ghost" disabled={pending}>{t('dec.f.replace')}</Button></div>
      <Result state={state} ok={t('dec.f.replaced')} />
    </form>
  )
}
