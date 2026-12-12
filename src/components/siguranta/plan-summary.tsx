'use client'

import type { EvacuationPlan } from '../../domain/siguranta/types'
import { useT } from '../../lib/i18n/client'
import { trSafety } from '../../lib/i18n/glossary-safety'

/** What a plan says: how many people, how long, which gates open, the route of each, the teams that move, and every assumption behind the figures. */
export function PlanSummary({ plan, showTeams = true }: { plan: EvacuationPlan; showTeams?: boolean }) {
  const { lang, t, num } = useT()
  const tr = (text: string): string => trSafety(lang, text)
  const comma = (n: number): string => (lang === 'en' ? String(n) : String(n).replace('.', ','))
  return (
    <div className="grid gap-2" data-testid="evac-plan">
      <p className="ds-title">{t('safe.plan.head', { zone: tr(plan.zone), people: num(plan.people), minutes: comma(plan.clear_minutes) })}</p>
      <p className="safety-note">{t('safe.plan.basis', { source: t(plan.people_basis === 'live' ? 'safe.plan.fromLive' : 'safe.plan.fromSim'), capacity: num(plan.total_capacity_per_min), reaction: comma(plan.reaction_minutes) })}</p>
      <ul aria-label={t('safe.plan.routes')} className="grid">
        {plan.routes.map((r) => (
          <li key={`${r.exit_id}:${r.path.length}:${r.people}`} className="safety-route">
            <span className="min-w-0 truncate font-semibold">{r.exit}</span>
            <span className="ds-num">{t('safe.plan.routePeople', { n: num(r.people) })}</span>
            <span className="safety-note">{t('safe.plan.routeLine', { length: num(r.length_m), walk: comma(r.walk_minutes), width: comma(r.width_m), capacity: num(r.capacity_per_min) })}</span>
            <span className="safety-note ds-num">{t('safe.plan.routeClear', { minutes: comma(r.clear_minutes) })}</span>
          </li>
        ))}
      </ul>
      <p className="safety-note">{t('safe.plan.gates', { list: plan.gates_open.map((g) => `${g.name} (${t(g.opens ? 'safe.plan.gateOpens' : 'safe.plan.gateReady')})`).join(', ') })}</p>
      {showTeams && plan.moves.length > 0 && (
        <details>
          <summary className="ds-title cursor-pointer">{t('safe.plan.teams', { n: plan.moves.length })}</summary>
          <ul className="mt-1 grid gap-1">
            {plan.moves.map((m) => (
              <li key={m.post_id} className="safety-note">{t('safe.plan.move', { holder: m.holder, title: m.title, from: m.from, to: m.to, task: tr(m.task) })}</li>
            ))}
          </ul>
        </details>
      )}
      <details>
        <summary className="ds-title cursor-pointer">{t('safe.plan.assumptions')}</summary>
        <ul className="mt-1 grid gap-1">
          {plan.assumptions.map((a) => (
            <li key={a} className="safety-note">{tr(a)}</li>
          ))}
        </ul>
      </details>
    </div>
  )
}
