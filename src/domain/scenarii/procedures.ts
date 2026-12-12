import { actSlug } from '../logistica/acts'
import type { Store } from '../store'
import { CASTS } from '../structura/procedure-casts'
import { actFirst, decideByProcedure, informCoordination, noticeSituation, procedureCast, showRecord } from '../structura/procedures'
import { readProcedures } from '../structura/seed'
import type { LiveProcedure } from '../structura/types'
import { runData, setRunData } from './state'
import type { Pane, Scenario } from './types'

const lower = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1)

/** The decision a running procedure is writing, or null before the first responder proposed it. */
const decisionOf = (store: Store) => {
  const id = runData(store, 'decision')
  return id ? (store.decisions.get(id) ?? null) : null
}

/** One of the eight live procedures of the document as a director's scenario, five steps through the same functions people use. */
function scenarioOf(procedure: LiveProcedure): Scenario {
  const cast = CASTS[procedure.id]
  const point = cast.work_point_id
  const panes: Pane[] = [
    { id: 'organizator', role: 'organizator', title: 'Harta, la punctul de lucru', path: () => `/control?punct=${encodeURIComponent(point)}` },
    { id: 'decizii', role: 'organizator', title: 'Registrul deciziilor', path: () => `/consola/decizii?punct=${encodeURIComponent(point)}` },
    { id: 'semnale', role: 'organizator', title: 'Ce arde azi', path: () => '/consola/semnale' },
  ]
  const choice = cast.options[cast.choose]
  return {
    id: `procedura-${actSlug(procedure.situation)}`,
    title: `Procedura: ${procedure.situation}`,
    summary: `Procedura din organigramă pentru „${procedure.situation}”: ${lower(procedure.notices)} observă, ${lower(procedure.first_responder)} acționează primul, ${lower(procedure.coordinates_with)} sunt informați, iar decizia se scrie în registru.`,
    cast: panes,
    blocked: (store) => (procedureCast(store, procedure.id).ok ? null : 'Structura nu e încărcată. Apasă „Pornește de la zero”.'),
    steps: [
      {
        at_seconds: 0,
        label: 'Un post observă situația.',
        actor: 'organizator',
        caption: `Postul „${cast.notices.title}” observă situația: ${lower(procedure.situation)}.`,
        watch: ['organizator', 'semnale'],
        run: (s, now) => void noticeSituation(s, procedure.id, now),
      },
      {
        at_seconds: 6,
        label: 'Primul responsabil acționează și scrie propunerea.',
        actor: 'organizator',
        caption: `Postul „${cast.first_responder.title}” preia situația și scrie propunerea de decizie, cu variantele procedurii.`,
        watch: ['organizator', 'decizii'],
        run: (s, now) => {
          if (decisionOf(s)) return
          const r = actFirst(s, procedure.id, now)
          if (r.ok) setRunData(s, 'decision', r.value.id)
        },
      },
      {
        at_seconds: 12,
        label: 'Posturile de coordonare sunt informate.',
        actor: 'organizator',
        caption: `Sunt informați ${lower(procedure.coordinates_with)}, înainte să hotărască cineva.`,
        watch: ['organizator', 'decizii'],
        run: (s, now) => {
          const d = decisionOf(s)
          if (d && d.decided_at === null) informCoordination(s, procedure.id, d.id, now)
        },
      },
      {
        at_seconds: 20,
        label: 'Deciderul hotărăște.',
        actor: 'organizator',
        caption: `Postul „${cast.deciders[0].title}” hotărăște, în limitele mandatului lui, și spune de ce.`,
        decision: `Deciderul alege între: ${cast.options.map((o) => `„${o.label}”`).join(' sau ')}. Aici alege „${choice.label}”.`,
        watch: ['organizator', 'decizii', 'semnale'],
        run: (s, now) => {
          const d = decisionOf(s)
          if (d && d.decided_at === null) decideByProcedure(s, procedure.id, d.id, now)
        },
      },
      {
        at_seconds: 28,
        label: 'Decizia e scrisă în registru.',
        actor: 'organizator',
        caption: `Registrul păstrează ce cere procedura: ${lower(procedure.records)}.`,
        watch: ['organizator', 'decizii', 'semnale'],
        run: (s, now) => {
          const d = decisionOf(s)
          if (d && d.decided_at !== null) showRecord(s, procedure.id, d.id, now)
        },
      },
    ],
  }
}

/** The eight scenarios of the live procedures, in the order of the document. */
export const PROCEDURE_SCENARIOS: Scenario[] = readProcedures().map(scenarioOf)
