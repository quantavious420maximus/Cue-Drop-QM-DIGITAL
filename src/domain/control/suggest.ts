import type { Store } from '../store'
import { CENTRAL_ID } from '../structura/layout'
import { onDuty } from '../structura/duty'
import { findPost } from '../structura/roles'
import type { Post } from '../structura/types'
import { distance } from './curves'
import { deployedPosts } from './deployments'
import { EFFECTS } from './effects'
import { nearestStage } from './ground'
import { controlClock } from './state'
import type { Action, Issue, Telemetry } from './types'

type IssueBase = Pick<Issue, 'key' | 'kind' | 'work_point_id' | 'severity' | 'chain'>

/** Crowd management: the department whose posts are sent to clear a sector. */
const CROWD = 'dep-47'

const nameOf = (store: Store, id: string): string => store.workPoints.get(id)?.display_name ?? id
const points = (n: number): string => String(Math.round(n * 100))
const person = (p: Post) => ({ post_id: p.id, title: p.title, holder: p.holder, from_work_point_id: p.work_point_id })

/**
 * The people who would go to a sector: crowd management posts on duty at the nearest other places, execution posts first, from the
 * places that keep somebody first, at most `max_people`. `stay_behind` counts the crowd management posts still on duty at the places they leave.
 */
export function crowdTeam(store: Store, workPointId: string, now: Date): { people: Post[]; stay_behind: number; emptied: string[] } {
  const target = store.workPoints.get(workPointId)
  if (!target) return { people: [], stay_behind: 0, emptied: [] }
  const away = deployedPosts(store, now)
  const duty = onDuty(store, controlClock(store, now)).filter((p) => p.department_id === CROWD && p.work_point_id !== CENTRAL_ID && p.work_point_id !== workPointId && !away.has(p.id))
  const byPoint = new Map<string, Post[]>()
  for (const p of duty) byPoint.set(p.work_point_id, [...(byPoint.get(p.work_point_id) ?? []), p])
  const sources = [...byPoint.entries()]
    .map(([id, posts]) => ({ id, posts, d: distance(target, store.workPoints.get(id) ?? target) }))
    .filter((s) => store.workPoints.has(s.id))
    .sort((a, b) => a.d - b.d || a.id.localeCompare(b.id))
  const sendable = (posts: Post[]): Post[] => posts.filter((p) => p.level === 'executie')
  const chosen: Post[] = []
  const take = (from: (typeof sources)[number], count: number) => {
    for (const p of sendable(from.posts).slice(0, count)) if (chosen.length < EFFECTS.deployment.max_people && !chosen.includes(p)) chosen.push(p)
  }
  // first the places that keep somebody on duty after the others leave, then the nearest ones even if they are left bare
  for (const s of sources) take(s, Math.min(sendable(s.posts).length, s.posts.length - 1))
  for (const s of sources) if (chosen.length < EFFECTS.deployment.max_people) take(s, 1)
  const from = new Set(chosen.map((p) => p.work_point_id))
  const remaining = duty.filter((p) => from.has(p.work_point_id) && !chosen.includes(p))
  const emptied = [...from].filter((id) => !remaining.some((p) => p.work_point_id === id))
  return { people: chosen, stay_behind: remaining.length, emptied }
}

/** The post that supplies a bar or a stand, by its title. */
function supplier(store: Store, workPointId: string): Post | null {
  const kind = store.workPoints.get(workPointId)?.kind
  return findPost(store, kind === 'stand' ? 'Coordonator comercianți food' : 'Coordonator aprovizionare baruri')
}

const base = (kind: Action['kind'], label: string, effect: string, target: string, minutes: number): Action => ({ kind, label, effect, people: [], stay_behind: 0, target_work_point_id: target, minutes, warning: null })

/** What a person can do about an issue, each with what it would change in plain words, from the same table the telemetry uses. */
export function suggestActions(store: Store, issue: IssueBase, _t: Telemetry, now: Date): Action[] {
  const at = issue.work_point_id
  const name = nameOf(store, at)
  switch (issue.kind) {
    case 'sector_aglomerat':
    case 'sector_final_noapte':
    case 'fluxuri_incrucisate': {
      const out: Action[] = []
      const team = crowdTeam(store, at, now)
      if (team.people.length > 0) {
        const n = Math.min(EFFECTS.deployment.max, EFFECTS.deployment.per_post * team.people.length)
        const a = base('trimite_echipa', `Trimite ${team.people.length} oameni de la crowd management`, `scade umplerea cu aproximativ ${points(n)} puncte în ${EFFECTS.deployment.ramp} minute`, at, EFFECTS.deployment.minutes)
        out.push({
          ...a,
          people: team.people.map(person),
          stay_behind: team.stay_behind,
          warning: team.emptied.length > 0 ? `La ${team.emptied.map((id) => nameOf(store, id)).join(', ')} nu mai rămâne nimeni de la crowd management.` : null,
        })
      }
      out.push(base('anunt', 'Anunț pe ecrane și de la scenă', `scade umplerea cu aproximativ ${points(EFFECTS.anunt.points)} puncte în ${EFFECTS.anunt.ramp} minute`, at, EFFECTS.anunt.minutes))
      const stage = nearestStage(store, at)
      if (stage) out.push(base('volum_redus', `Redu volumul la ${stage.display_name}`, `scade umplerea cu aproximativ ${points(EFFECTS.volum_redus.points)} puncte în ${EFFECTS.volum_redus.ramp} minute, cât ține volumul redus (${EFFECTS.volum_redus.minutes} de minute)`, stage.id, EFFECTS.volum_redus.minutes))
      out.push(base('deschide_trecere', 'Deschide o trecere spre scenă', `scade umplerea cu aproximativ ${points(EFFECTS.deschide_trecere.points)} puncte în ${EFFECTS.deschide_trecere.ramp} minute`, at, EFFECTS.deschide_trecere.minutes))
      return out
    }
    case 'coada_poarta':
    case 'coada_inainte_de_scena':
      return [base('deschide_culoar', `Deschide un culoar în plus la ${name}`, `poarta lasă să treacă cu ${Math.round(EFFECTS.deschide_culoar.capacity_bonus * 100)}% mai mulți oameni pe minut, timp de ${EFFECTS.deschide_culoar.minutes} de minute, iar coada se micșorează`, at, EFFECTS.deschide_culoar.minutes)]
    case 'stoc_scazut': {
      const post = supplier(store, at)
      const a = base('reaprovizionare', `Trimite marfă la ${name}`, `stocul urcă cu aproximativ ${points(EFFECTS.reaprovizionare.amount)} puncte, după ce ajunge livrarea, în ${EFFECTS.reaprovizionare.minutes} minute`, at, EFFECTS.reaprovizionare.minutes)
      return [{ ...a, people: post ? [person(post)] : [] }]
    }
    case 'bloc_sanitar': {
      const post = findPost(store, 'Coordonator service sanitar')
      const a = base('cheama_service', `Cheamă service-ul sanitar la ${name}`, `blocul se redeschide în aproximativ ${EFFECTS.service.fixed_minutes} minute`, at, EFFECTS.service.fixed_minutes)
      return [{ ...a, people: post ? [person(post)] : [] }]
    }
    case 'factura_restanta':
    case 'buget_depasit':
      return [] // settled in the invoices and budgets pages, not on the ground
    case 'raport_coada':
    case 'raport_incident':
    case 'raport_ajutor': {
      const out: Action[] = []
      const team = crowdTeam(store, at, now)
      if (team.people.length > 0) {
        const a = base('trimite_echipa', `Trimite ${team.people.length} oameni la ${name}`, 'oamenii ajung pe alei și preiau situația raportată', at, EFFECTS.deployment.minutes)
        out.push({ ...a, people: team.people.map(person), stay_behind: team.stay_behind, warning: team.emptied.length > 0 ? `La ${team.emptied.map((id) => nameOf(store, id)).join(', ')} nu mai rămâne nimeni de la crowd management.` : null })
      }
      if (issue.kind !== 'raport_ajutor') out.push(base('anunt', `Anunț pe ecrane și de la scenă la ${name}`, 'publicul de aproape află ce se întâmplă', at, EFFECTS.anunt.minutes))
      return out
    }
    case 'raport_stoc': {
      const post = supplier(store, at)
      const kind = store.workPoints.get(at)?.kind
      if (kind !== 'bar' && kind !== 'stand') return []
      const a = base('reaprovizionare', `Trimite marfă la ${name}`, `stocul urcă cu aproximativ ${points(EFFECTS.reaprovizionare.amount)} puncte, după ce ajunge livrarea, în ${EFFECTS.reaprovizionare.minutes} minute`, at, EFFECTS.reaprovizionare.minutes)
      return [{ ...a, people: post ? [person(post)] : [] }]
    }
    case 'intarziere_artist':
      return [base('anunt', `Anunț pe ecrane și de la scenă la ${name}`, 'publicul de la scenă află ce se întâmplă, fără să se schimbe programul', at, EFFECTS.anunt.minutes)]
  }
}
