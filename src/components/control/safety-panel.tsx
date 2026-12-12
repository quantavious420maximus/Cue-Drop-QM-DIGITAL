'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import type { ControlView } from '../../domain/control/view'
import { BOUNDS, MIN_GAP } from '../../domain/siguranta/density'
import { EVACUATION_REASONS, STEPS, type EvacuationPlan, type EvacuationReason, type Step } from '../../domain/siguranta/types'
import { useT } from '../../lib/i18n/client'
import { trSafety } from '../../lib/i18n/glossary-safety'
import type { Lang } from '../../lib/i18n/lang'
import { askEndEvacuation, askEvacuation, confirmEndEvacuation, confirmEvacuation, fetchPlan, resetDensityThresholds, saveDensityThresholds } from '../../lib/siguranta-client'
import { Badge } from '../ds/badge'
import { Button } from '../ds/button'
import { Field, Input, Select } from '../ds/field'
import { Progress } from '../ds/progress'
import { Sheet, SheetHead } from '../ds/sheet'
import { PlanSummary } from '../siguranta/plan-summary'
import '../siguranta/siguranta.css'
import './overlays.css'

type Safety = ControlView['safety']
/** A decimal the way the language writes it: `2,5` in Romanian, `2.5` in English. */
const decimal = (lang: Lang, n: number): string => (lang === 'en' ? String(n) : String(n).replace('.', ','))
const REASONS = Object.keys(EVACUATION_REASONS) as EvacuationReason[]

/** A „Confirmi?” waiting for its tap: the question in plain words, the two buttons, and a note that it lapses after two minutes. */
function Confirm({ prompt, busy, label, tone, onYes, onNo }: { prompt: string; busy: boolean; label: string; tone: 'destructive' | 'primary'; onYes(): void; onNo(): void }) {
  const { lang, t } = useT()
  return (
    <div className="safety-confirm" role="group" aria-label={t('safe.confirm.group')} data-testid="evac-confirm">
      <p className="ds-title">{trSafety(lang, prompt)}</p>
      <p className="safety-note">{t('safe.confirm.note')}</p>
      <div className="flex gap-2">
        <Button variant={tone} onClick={onYes} disabled={busy} data-testid="evac-confirm-yes">{busy ? t('safe.confirm.sending') : label}</Button>
        <Button variant="secondary" onClick={onNo} disabled={busy}>{t('safe.confirm.cancel')}</Button>
      </div>
    </div>
  )
}

function Evacuation({ safety, frozen, onChanged }: { safety: Safety; frozen: boolean; onChanged(): void }) {
  const { lang, t } = useT()
  const tr = (text: string): string => trSafety(lang, text)
  const e = safety.evacuation
  const [target, setTarget] = useState(() => safety.targets.find((t) => t.id === 'scena-1')?.id ?? safety.targets[0]?.id ?? '')
  const [reason, setReason] = useState<EvacuationReason>('exercitiu')
  const [reasonText, setReasonText] = useState('')
  const [plan, setPlan] = useState<EvacuationPlan | null>(null)
  const [ask, setAsk] = useState<{ token: string; prompt: string } | null>(null)
  const [endAsk, setEndAsk] = useState<{ token: string; prompt: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const wrap = async (job: () => Promise<string | null>) => {
    setBusy(true)
    setError(null)
    const failed = await job()
    setError(failed === null ? null : tr(failed))
    setBusy(false)
  }
  const showPlan = () => wrap(async () => {
    const r = await fetchPlan(target)
    setPlan(r.data)
    return r.ok ? null : r.error
  })
  const startAsk = () => wrap(async () => {
    const r = await askEvacuation(target, reason, reasonText)
    if (r.ok && r.data) {
      setPlan(r.data.plan)
      setAsk({ token: r.data.token, prompt: r.data.prompt })
    }
    return r.ok ? null : r.error
  })
  const startYes = () => wrap(async () => {
    const r = await confirmEvacuation(ask?.token ?? '')
    if (r.ok) {
      setAsk(null)
      setPlan(null)
      onChanged()
    }
    return r.ok ? null : r.error
  })
  const endStart = () => wrap(async () => {
    const r = await askEndEvacuation()
    if (r.ok && r.data) setEndAsk(r.data)
    return r.ok ? null : r.error
  })
  const endYes = () => wrap(async () => {
    const r = await confirmEndEvacuation(endAsk?.token ?? '')
    if (r.ok) {
      setEndAsk(null)
      onChanged()
    }
    return r.ok ? null : r.error
  })
  if (e) {
    return (
      <section className="safety-section" aria-label={t('safe.active.aria')} data-testid="evac-active">
        <h3 className="ds-title">{e.exercise ? t('safe.active.drill') : ''}{t('safe.active.title', { zone: tr(e.zone) })}</h3>
        <p className="safety-note">{t('safe.active.reason', { reason: t(`safe.reason.${e.reason}`) })}{e.reason_text ? `, ${e.reason_text}` : ''}. {t('safe.active.startedBy', { who: tr(e.started_by) })} {tr(e.note)}</p>
        <Progress label={t('safe.active.progress')} value={e.progress.gone + e.progress.moving * 0.5} />
        <p className="safety-note">{t('safe.active.model', { inZone: Math.round(e.progress.in_zone * 100), moving: Math.round(e.progress.moving * 100), gone: Math.round(e.progress.gone * 100), elapsed: decimal(lang, e.progress.elapsed_min), total: decimal(lang, e.plan.clear_minutes) })}</p>
        {safety.can_evacuate && !endAsk && <Button variant="secondary" onClick={() => void endStart()} disabled={busy || frozen} data-testid="evac-end">{t('safe.active.end')}</Button>}
        {endAsk && <Confirm prompt={endAsk.prompt} busy={busy} label={t('safe.confirm.end')} tone="primary" onYes={() => void endYes()} onNo={() => setEndAsk(null)} />}
        {frozen && <p className="safety-note">{t('safe.active.frozen')}</p>}
        {error && <p role="alert" className="text-xs text-scarlet-ink">{error}</p>}
        <PlanSummary plan={e.plan} />
      </section>
    )
  }
  if (!safety.can_evacuate) return <p className="safety-note">{t('safe.form.notAllowed')}</p>
  return (
    <section className="safety-section" aria-label={t('safe.form.aria')} data-testid="evac-form">
      <h3 className="ds-title">{t('safe.form.title')}</h3>
      <div className="ov-note">
        <strong>{t('tda.critical')}</strong>
        <p className="safety-note">{t('safe.form.note')}</p>
      </div>
      <Field label={t('safe.form.zone')}>
        <Select value={target} onChange={(ev) => { setTarget(ev.target.value); setPlan(null); setAsk(null) }} data-testid="evac-target">
          {safety.targets.map((x) => (
            <option key={x.id} value={x.id}>{tr(x.label)}</option>
          ))}
        </Select>
      </Field>
      <Field label={t('safe.form.reason')}>
        <Select value={reason} onChange={(ev) => { setReason(ev.target.value as EvacuationReason); setAsk(null) }} data-testid="evac-reason">
          {REASONS.map((r) => (
            <option key={r} value={r}>{t(`safe.reason.${r}`)}</option>
          ))}
        </Select>
      </Field>
      {reason === 'altul' && (
        <Field label={t('safe.form.reasonText')}>
          <Input value={reasonText} maxLength={160} onChange={(ev) => setReasonText(ev.target.value)} />
        </Field>
      )}
      <div className="ov-foot">
        <Button variant="secondary" onClick={() => void showPlan()} disabled={busy || !target} data-testid="evac-plan-btn">{t('safe.form.showPlan')}</Button>
        <Button variant="destructive" onClick={() => void startAsk()} disabled={busy || frozen || !target || !!ask} data-testid="evac-ask">{t('safe.form.start')}</Button>
      </div>
      {frozen && <p className="safety-note">{t('safe.form.frozen')}</p>}
      {ask && <Confirm prompt={ask.prompt} busy={busy} label={reason === 'exercitiu' ? t('safe.confirm.drill') : t('safe.confirm.evac')} tone="destructive" onYes={() => void startYes()} onNo={() => setAsk(null)} />}
      {plan && <PlanSummary plan={plan} />}
      {error && <p role="alert" className="text-xs text-scarlet-ink">{error}</p>}
    </section>
  )
}

function Density({ safety, frozen, onChanged }: { safety: Safety; frozen: boolean; onChanged(): void }) {
  const { lang, t: tx, num } = useT()
  const comma = (n: number): string => decimal(lang, n)
  const t = safety.thresholds.values
  const [vals, setVals] = useState<Record<Step, string>>({ atentie: comma(t.atentie), actiune: comma(t.actiune), oprire: comma(t.oprire) })
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const reached = useMemo(() => Math.max(0, ...safety.density.map((d) => d.step)), [safety.density])
  const parse = (s: string): number => Number(s.replace(',', '.'))
  const save = async () => {
    setBusy(true)
    const r = await saveDensityThresholds(parse(vals.atentie), parse(vals.actiune), parse(vals.oprire))
    setBusy(false)
    setMsg(r.ok ? { ok: true, text: tx('safe.density.saved') } : { ok: false, text: r.error ? trSafety(lang, r.error) : tx('safe.density.saveFailed') })
    if (r.ok) onChanged()
  }
  const reset = async () => {
    setBusy(true)
    const r = await resetDensityThresholds()
    setBusy(false)
    setMsg(r.ok ? { ok: true, text: tx('safe.density.resetDone') } : { ok: false, text: r.error ? trSafety(lang, r.error) : tx('safe.density.resetFailed') })
    if (r.ok) onChanged()
  }
  return (
    <section className="safety-section" aria-label={tx('safe.density.aria')} data-testid="density-panel">
      <h3 className="ds-title">{tx('safe.density.title')}</h3>
      <p className="safety-note">{tx('safe.density.note')}</p>
      <ul className="grid">
        {safety.density.map((d) => (
          <li key={d.id} className="safety-route" data-testid="density-row">
            <span className="min-w-0 truncate font-semibold">{d.name}</span>
            <span className="ds-num">{tx('safe.density.perM2', { n: comma(d.density) })}</span>
            <span className="safety-note">{tx('safe.density.row', { people: num(d.people), area: num(d.area_m2), usable: num(d.usable_m2) })}</span>
            <span>{d.step === 0 ? <Badge>{tx('safe.density.below')}</Badge> : <Badge tone={d.step === 3 ? 'scarlet' : d.step === 2 ? 'warn' : 'brand'}>{d.step_label ? trSafety(lang, d.step_label) : tx(`safe.step.${STEPS[d.step - 1]}`)}</Badge>}</span>
          </li>
        ))}
      </ul>
      <div className="safety-steps">
        {STEPS.map((k, i) => (
          <div key={k} className="safety-step" data-reached={reached > i} data-testid={`step-${k}`}>
            <p className="ds-title">{tx('safe.density.stepHead', { i: i + 1, label: tx(`safe.step.${k}`), from: comma(t[k]) })}</p>
            <p className="safety-note">{tx('safe.density.procedure', { text: tx(`safe.step.${k}.procedure`) })}</p>
            <p className="safety-note">{tx('safe.density.recommended', { text: tx(`safe.step.${k}.recommended`) })}</p>
          </div>
        ))}
      </div>
      {safety.can_evacuate && (
        <div className="grid gap-2">
          <p className="ds-title">{tx('safe.density.thresholds')}</p>
          {STEPS.map((k) => (
            <label key={k} className="safety-num">
              <span className="ds-body">{tx(`safe.step.${k}`)} <span className="text-ink-3">{tx('safe.density.bounds', { min: comma(BOUNDS[k].min), max: comma(BOUNDS[k].max) })}</span></span>
              <Input inputMode="decimal" value={vals[k]} onChange={(ev) => setVals((v) => ({ ...v, [k]: ev.target.value }))} aria-label={tx('safe.density.inputAria', { label: tx(`safe.step.${k}`) })} data-testid={`th-${k}`} />
            </label>
          ))}
          <p className="safety-note">{tx('safe.density.gapNote', { gap: comma(MIN_GAP) })}{safety.thresholds.edited_by ? tx('safe.density.lastEdit', { who: trSafety(lang, safety.thresholds.edited_by) }) : ''}</p>
          <div className="flex gap-2">
            <Button size="sm" onClick={() => void save()} disabled={busy || frozen} data-testid="th-save">{tx('safe.density.save')}</Button>
            <Button size="sm" variant="secondary" onClick={() => void reset()} disabled={busy || frozen}>{tx('safe.density.reset')}</Button>
          </div>
          {msg && <p role={msg.ok ? 'status' : 'alert'} className={msg.ok ? 'ds-body' : 'text-xs text-scarlet-ink'}>{msg.text}</p>}
        </div>
      )}
    </section>
  )
}

/** Safety in Event Control: the evacuation mode (plan, two-step start, end) and the density steps with their procedures. */
export function SafetyPanel({ view, frozen, onClose, onChanged }: { view: ControlView; frozen: boolean; onClose(): void; onChanged(): void }) {
  const { t } = useT()
  return (
    <Sheet from="right" className="ov-sheet fixed top-20 right-4 bottom-4 z-40 flex w-[min(28rem,calc(100vw-2rem))] flex-col overflow-hidden" aria-label={t('safe.panel.title')} data-tour="safety-panel" data-testid="safety-panel">
      <SheetHead title={t('safe.panel.title')} subtitle={t('safe.panel.subtitle')} onClose={onClose} closeLabel={t('safe.panel.close')} />
      <div className="ov-body">
        <Evacuation safety={view.safety} frozen={frozen} onChanged={onChanged} />
        <Density key={`${view.safety.thresholds.values.atentie}:${view.safety.thresholds.values.actiune}:${view.safety.thresholds.values.oprire}`} safety={view.safety} frozen={frozen} onChanged={onChanged} />
        <p className="safety-note"><Link className="ds-link" href="/consola/jurnal">{t('safe.panel.logLink')}</Link>{t('safe.panel.logTail')}</p>
      </div>
    </Sheet>
  )
}
