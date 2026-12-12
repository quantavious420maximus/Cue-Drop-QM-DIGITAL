'use client'

import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { applyDraftAction, previewApplyAction, revertApplyAction, revertPreviewAction } from '../../app/consola/structura/constructor/actions'
import type { ApplyPreview } from '../../domain/structura/builder/apply'
import { Button } from '../ds/button'
import { ConfirmDialog } from '../ds/confirm-dialog'
import { Notice } from '../ds/page'
import { useT } from '../../lib/i18n/client'
import { formatMoney } from '../../lib/i18n/lang'
import { trBuilder } from '../../lib/i18n/glossary-builder'

/**
 * „Aplică pe evenimentul activ”, in two steps. The first press only reads: it shows exactly what changes, who is affected, and the list of what
 * would be left dangling (then it cannot go on). The second step is a confirmation that carries the fingerprint of what was shown; the server
 * refuses it if the draft or the structure moved in between. Only the owner and the organiser see this (the page does not draw it for others).
 */
export function ApplyDraft({ draftId }: { draftId: string }) {
  const router = useRouter()
  const box = useRef<HTMLDivElement>(null)
  const [preview, setPreview] = useState<ApplyPreview | null>(null)
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string; list?: string[] } | null>(null)

  const look = async () => {
    setBusy(true)
    setMessage(null)
    const r = await previewApplyAction(draftId)
    setBusy(false)
    if (r.ok) setPreview(r.preview)
    else setMessage({ ok: false, text: r.error })
    requestAnimationFrame(() => {
      if (window.matchMedia('(max-width: 767.98px)').matches) box.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    })
  }
  const apply = async () => {
    if (!preview) return
    setBusy(true)
    const r = await applyDraftAction(draftId, preview.fingerprint)
    setBusy(false)
    setAsking(false)
    if (r.ok) {
      setPreview(null)
      setMessage({ ok: true, text: r.message })
      router.refresh()
    } else {
      setMessage({ ok: false, text: r.error, list: r.list })
      setPreview(null)
    }
  }

  const { lang, t, num: fmt } = useT()
  const num = { format: fmt }
  const lei = (bani: number): string => (lang === 'en' ? formatMoney('en', Math.round(bani / 100) * 100) : `${fmt(Math.round(bani / 100))} lei`)
  const list = (xs: string[], n = 6): string => (xs.length <= n ? xs.join(', ') : t('org.a.andMore', { list: xs.slice(0, n).join(', '), n: xs.length - n }))
  const delta = (g: { added: string[]; removed: string[]; renamed: { from: string; to: string }[] }): string =>
    [g.added.length > 0 ? t('org.a.added', { list: list(g.added) }) : '', g.removed.length > 0 ? t('org.a.removed', { list: list(g.removed) }) : '', g.renamed.length > 0 ? t('org.a.renamed', { list: list(g.renamed.map((r) => `${r.from} → ${r.to}`)) }) : ''].filter(Boolean).join(' ')
  const p = preview
  const blocked = !!p && (p.blockers.length > 0 || p.too_big || p.empty || p.skipped.length > 0)
  return (
    <div ref={box} className="grid scroll-mt-4 gap-3" data-testid="apply-draft">
      {/* the one filled button of the page: on a phone it stays at the bottom of the screen, above the tab bar, and what it shows is brought into view */}
      <div className="ds-paybar" data-plain="">
        <Button className="ds-paybar-go" onClick={() => void look()} disabled={busy} data-testid="apply-look">{p ? t('org.a.again') : t('org.apply')}</Button>
      </div>
      <p className="text-xs text-ink-3">{t('org.a.first')}</p>

      {message && (
        <Notice tone={message.ok ? 'ok' : 'scarlet'} role={message.ok ? 'status' : 'alert'} data-testid="apply-message">
          {trBuilder(lang, message.text)}
          {message.list && <ul className="mt-1 list-disc pl-5">{message.list.map((m) => <li key={m}>{trBuilder(lang, m)}</li>)}</ul>}
        </Notice>
      )}

      {p && (
        <section className="grid gap-3 rounded-card border border-edge p-3 text-sm" aria-label={t('org.a.what')} data-testid="apply-preview">
          <h3 className="font-semibold">{t('org.a.what.title')}</h3>
          {p.empty ? (
            <p className="text-ink-3">{t('org.a.same')}</p>
          ) : (
            <>
              <ul className="grid gap-1">
                {(p.directions.added.length > 0 || p.directions.removed.length > 0 || p.directions.renamed.length > 0) && <li>{t('org.a.directions', { before: p.sizes.before.directions, after: p.sizes.after.directions })} {delta(p.directions)}</li>}
                <li>{t('org.a.departments', { before: p.sizes.before.departments, after: p.sizes.after.departments })} {delta(p.departments)}</li>
                <li>{t('org.a.teams', { before: p.sizes.before.subdepartments, after: p.sizes.after.subdepartments, added: p.subdepartments.added, removed: p.subdepartments.removed, renamed: p.subdepartments.renamed })}</li>
                <li>{t('org.a.posts', { before: num.format(p.sizes.before.posts), after: num.format(p.sizes.after.posts), added: num.format(p.posts.added), removed: num.format(p.posts.removed), renamed: p.posts.renamed, moved: p.posts.moved })}</li>
                <li>{t('org.a.places', { before: p.sizes.before.workPoints, after: p.sizes.after.workPoints })} {delta(p.places)}</li>
              </ul>
              <p data-testid="apply-people">
                <strong>{num.format(p.people.affected)}</strong> {p.people.affected === 1 ? t('org.a.person') : t('org.a.people')} {t('org.a.people.why')}{p.people.names.length > 0 ? `: ${p.people.names.map((n) => trBuilder(lang, n)).join('; ')}` : ''}.
              </p>
              {p.payroll.rows_removed > 0 && <p className="text-xs text-ink-3">{t('org.a.payroll', { n: p.payroll.rows_removed, sum: lei(p.payroll.total_removed) })}</p>}
            </>
          )}
          {p.skipped.length > 0 && <Notice tone="scarlet" role="alert">{t('org.d.skipped', { n: p.skipped.length, example: p.skipped[0] })}</Notice>}
          {p.too_big && <Notice tone="scarlet" role="alert">{t('org.a.tooBig')}</Notice>}
          {p.blockers.length > 0 && (
            <Notice tone="scarlet" role="alert" data-testid="apply-blockers">
              <p className="font-semibold">{t('org.a.blocked')}</p>
              <ul className="mt-1 list-disc pl-5">{p.blockers.map((b) => <li key={b.code}>{trBuilder(lang, b.message)}</li>)}</ul>
            </Notice>
          )}
          {!blocked && (
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="destructive" onClick={() => setAsking(true)} disabled={busy} data-testid="apply-continue">{t('org.a.continue')}</Button>
              <span className="text-xs text-ink-3">{t('org.a.kept')}</span>
            </div>
          )}
        </section>
      )}

      {asking && p && (
        <ConfirmDialog title={t('org.a.confirm')} confirmLabel={t('org.a.confirm.yes')} tone="destructive" busy={busy} onConfirm={() => void apply()} onCancel={() => setAsking(false)}>
          <p>{t('org.a.confirm.text', { name: p.draft_name, added: num.format(p.posts.added), removed: num.format(p.posts.removed), renamed: p.posts.renamed, people: num.format(p.people.affected) })}</p>
          <p className="text-xs text-ink-3">{t('org.a.confirm.note')}</p>
        </ConfirmDialog>
      )}
    </div>
  )
}

/** „Revino la structura anterioară”: shown while the stored previous structure exists. Also two steps: what going back does, then the confirmation. */
export function RevertApply({ draftName, appliedAt, byLabel }: { draftName: string; appliedAt: string; byLabel: string }) {
  const router = useRouter()
  const [state, setState] = useState<{ blockers: string[]; later: number } | null>(null)
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string; list?: string[] } | null>(null)
  const look = async () => {
    setBusy(true)
    setMessage(null)
    const r = await revertPreviewAction()
    setBusy(false)
    if (r.ok) setState({ blockers: r.blockers, later: r.later_edits })
    else setMessage({ ok: false, text: r.error })
  }
  const go = async () => {
    setBusy(true)
    const r = await revertApplyAction()
    setBusy(false)
    setAsking(false)
    setState(null)
    setMessage(r.ok ? { ok: true, text: r.message } : { ok: false, text: r.error, list: r.list })
    if (r.ok) router.refresh()
  }
  const blocked = !!state && (state.blockers.length > 0 || state.later > 0)
  const { t, lang } = useT()
  return (
    <div className="grid gap-2" data-testid="revert-apply">
      <p className="text-sm">{t('org.r.applied', { name: draftName, time: appliedAt.slice(11, 16), by: trBuilder(lang, byLabel) })}</p>
      <div>
        <Button variant="secondary" onClick={() => void look()} disabled={busy} data-testid="revert-look">{t('org.r.back')}</Button>
      </div>
      {message && (
        <Notice tone={message.ok ? 'ok' : 'scarlet'} role={message.ok ? 'status' : 'alert'}>
          {trBuilder(lang, message.text)}
          {message.list && <ul className="mt-1 list-disc pl-5">{message.list.map((m) => <li key={m}>{trBuilder(lang, m)}</li>)}</ul>}
        </Notice>
      )}
      {state && (
        <div className="grid gap-2 text-sm">
          {state.later > 0 && <Notice tone="scarlet" role="alert">{t('org.r.later')}</Notice>}
          {state.blockers.length > 0 && (
            <Notice tone="scarlet" role="alert">
              <p className="font-semibold">{t('org.r.blocked')}</p>
              <ul className="mt-1 list-disc pl-5">{state.blockers.map((b) => <li key={b}>{trBuilder(lang, b)}</li>)}</ul>
            </Notice>
          )}
          {!blocked && <div><Button variant="destructive" onClick={() => setAsking(true)} disabled={busy} data-testid="revert-continue">{t('org.a.continue')}</Button></div>}
        </div>
      )}
      {asking && (
        <ConfirmDialog title={t('org.r.confirm')} confirmLabel={t('org.r.confirm.yes')} tone="destructive" busy={busy} onConfirm={() => void go()} onCancel={() => setAsking(false)}>
          <p>{t('org.r.confirm.text', { name: draftName })}</p>
        </ConfirmDialog>
      )}
    </div>
  )
}
