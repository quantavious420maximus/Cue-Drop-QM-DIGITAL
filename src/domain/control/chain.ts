import type { Store } from '../store'
import { onDuty } from '../structura/duty'
import { chainOf } from '../structura/post-view'
import { resolveCast } from '../structura/procedure-casts'
import { findPost } from '../structura/roles'
import type { Post } from '../structura/types'
import { nearestStage } from './ground'
import { controlClock } from './state'
import type { IssueChain, IssueKind } from './types'

interface Ref {
  title: string
  /** `stage`: the one at the stage nearest to the issue's sector; `here`: the one at the issue's work point. */
  at?: 'stage' | 'here'
}

interface Spec {
  /** The departments of the people who notice it first. */
  departments: string[]
  coordinates: Ref[]
  informed: Ref[]
  /** Used when nobody of the departments can be found (the post that decides, by title). */
  decider_title: string
  procedure_id: string | null
}

/** Who talks to whom for each kind of issue. The titles are those of the document. */
const SECTOR: Spec = {
  departments: ['dep-47'],
  coordinates: [{ title: 'Crowd Safety Manager' }, { title: 'Front of Stage Supervisor', at: 'stage' }, { title: 'Manager Event Control' }],
  informed: [{ title: 'Guest Services Manager' }, { title: 'Director comunicare' }],
  decider_title: 'Crowd Safety Manager',
  procedure_id: null,
}
const GATE: Spec = {
  departments: ['dep-54'],
  coordinates: [{ title: 'Crowd Safety Manager' }, { title: 'Ticketing Manager' }, { title: 'Manager Event Control' }],
  informed: [{ title: 'Guest Services Manager' }, { title: 'Director comunicare' }],
  decider_title: 'Gate Operations Manager',
  procedure_id: null,
}
/** The programme's issues are noticed and answered by the same people as the ones the numbers raise: a queue by the gates, a crowd by crowd management. */
const SPEC: Record<IssueKind, Spec> = {
  sector_aglomerat: SECTOR,
  sector_final_noapte: SECTOR,
  fluxuri_incrucisate: { ...SECTOR, coordinates: [{ title: 'Crowd Safety Manager' }, { title: 'Front of Stage Supervisor', at: 'stage' }, { title: 'Stage Manager', at: 'stage' }, { title: 'Manager Event Control' }] },
  coada_poarta: GATE,
  coada_inainte_de_scena: GATE,
  stoc_scazut: {
    departments: ['dep-60', 'dep-61'],
    coordinates: [{ title: 'Coordonator aprovizionare baruri' }, { title: 'Manager Event Control' }],
    informed: [{ title: 'Guest Services Manager' }],
    decider_title: 'Bar Operations Director',
    procedure_id: null,
  },
  bloc_sanitar: {
    departments: ['dep-64'],
    coordinates: [{ title: 'Coordonator service sanitar' }, { title: 'Guest Services Manager' }, { title: 'Director operațiuni teren' }],
    informed: [{ title: 'Manager Event Control' }],
    decider_title: 'Manager facilități sanitare',
    procedure_id: 'proc-5',
  },
  // the accounts' issues build their own chain (`financiar/issues.ts`): Financiar owns them. This entry only keeps the table whole.
  factura_restanta: { departments: ['dep-14'], coordinates: [], informed: [], decider_title: 'Trezorier-șef', procedure_id: null },
  buget_depasit: { departments: ['dep-13'], coordinates: [], informed: [], decider_title: 'Director financiar', procedure_id: null },
  raport_coada: { ...SECTOR, coordinates: [{ title: 'Crowd Safety Manager' }, { title: 'Manager Event Control' }], decider_title: 'Manager Event Control' },
  raport_stoc: { departments: ['dep-60', 'dep-61'], coordinates: [{ title: 'Coordonator aprovizionare baruri' }, { title: 'Manager Event Control' }], informed: [{ title: 'Guest Services Manager' }], decider_title: 'Bar Operations Director', procedure_id: null },
  raport_incident: { ...SECTOR, coordinates: [{ title: 'Crowd Safety Manager' }, { title: 'Manager Event Control' }], decider_title: 'Manager Event Control' },
  raport_ajutor: { departments: [], coordinates: [{ title: 'Manager Event Control' }], informed: [{ title: 'Guest Services Manager' }], decider_title: 'Manager Event Control', procedure_id: null },
  intarziere_artist: {
    departments: ['dep-23'],
    coordinates: [{ title: 'Director booking' }, { title: 'Manager Event Control' }, { title: 'Stage Manager', at: 'here' }],
    informed: [{ title: 'Director comunicare' }],
    decider_title: 'Director artistic',
    procedure_id: 'proc-1',
  },
}

export const procedureOf = (kind: IssueKind): string | null => SPEC[kind].procedure_id

const byId = (a: Post, b: Post): number => a.id.localeCompare(b.id, 'en', { numeric: true })

/**
 * The post that notices an issue at a work point: somebody of the departments concerned who is on duty there now, an execution post
 * first; else anybody on duty there; else the team lead of the departments concerned there, on duty or not.
 */
export function noticer(store: Store, workPointId: string, departments: string[], now: Date): Post | null {
  const duty = onDuty(store, controlClock(store, now)).filter((p) => p.work_point_id === workPointId)
  const own = duty.filter((p) => p.department_id !== null && departments.includes(p.department_id)).sort(byId)
  const pick = own.find((p) => p.level === 'executie') ?? own[0] ?? duty.sort(byId).find((p) => p.level === 'executie') ?? duty[0]
  if (pick) return pick
  const lead = [...store.posts.values()].filter((p) => p.work_point_id === workPointId && p.department_id !== null && departments.includes(p.department_id) && p.level === 'sef_echipa').sort(byId)
  return lead[0] ?? null
}

/** The first post above `post` (nearest first) that is a head of department, or a director of a direction when `high`. */
export function deciderAbove(store: Store, post: Post, high: boolean): Post | null {
  const chain = chainOf(store, post)
  const level = high ? 'director_directie' : 'sef_departament'
  return chain.find((p) => p.level === level) ?? chain.find((p) => p.level === 'sef_departament') ?? null
}

const unique = (posts: (Post | null)[], skip: Set<string>): Post[] => {
  const out: Post[] = []
  for (const p of posts) {
    if (p && !skip.has(p.id) && !out.some((x) => x.id === p.id)) out.push(p)
  }
  return out
}

/** The chain of one issue, built from the posts on duty at its work point, their bosses and the matching live procedure. */
export function chainFor(store: Store, kind: IssueKind, workPointId: string, severity: 1 | 2 | 3, now: Date, noticedBy: Post | null = null): IssueChain {
  const spec = SPEC[kind]
  const stage = nearestStage(store, workPointId)?.id ?? workPointId
  const find = (ref: Ref): Post | null => findPost(store, ref.title, ref.at === 'stage' ? stage : ref.at === 'here' ? workPointId : undefined)

  let noticed = noticedBy ?? noticer(store, workPointId, spec.departments, now)
  let first: Post | null = null
  let decides: Post | null = null
  let coordinates = spec.coordinates.map(find)
  const informed = spec.informed.map(find)

  const cast = spec.procedure_id ? resolveCast(store, spec.procedure_id, workPointId) : null
  if (cast) {
    noticed = noticed ?? cast.notices
    first = cast.first_responder
    decides = cast.deciders[0]
    coordinates = cast.coordinates_with
  }
  if (noticed) {
    first = first ?? (noticed.level === 'executie' ? (chainOf(store, noticed)[0] ?? null) : noticed)
    decides = decides ?? deciderAbove(store, noticed, severity === 3)
  }
  decides = decides ?? findPost(store, spec.decider_title)
  const skip = new Set([noticed?.id, first?.id, decides?.id].filter((x): x is string => !!x))
  return { noticed_by: noticed, first_responder: first, coordinates_with: unique(coordinates, skip), decides, informed: unique(informed, new Set([...skip, ...coordinates.map((p) => p?.id ?? '')])) }
}
