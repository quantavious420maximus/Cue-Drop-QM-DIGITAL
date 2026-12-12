import { clockText, minuteOfDay } from '../control/curves'
import { deployedPosts, travelMs } from '../control/deployments'
import { scopeOf } from '../control/scope'
import { controlClock } from '../control/state'
import { listTasks } from '../logistica/program'
import { handoffRow, messagingView, type HandoffRow, type MessagingView } from '../mesaje/views'
import { handoffsForSession } from '../mesaje/handoffs'
import { participantGround, type ParticipantGround } from '../locatie/participant'
import { alleyRoute } from '../qm/alleys'
import type { Store } from '../store'
import { isOn } from '../structura/synthetic'
import { activeFor, requestState, waitingFor } from './dispatch'
import { workPlaceOf } from './checkin'
import { presenceLive } from './presence'
import { reportablePlaces } from './reports'
import { MIN, terenState } from './state'
import { accreditationsOf } from '../acreditari/lookup'
import { holderName } from '../oameni/holder'
import { holderOf } from '../oameni/people'
import { oameniState } from '../oameni/state'
import { instructionFor } from '../siguranta/evacuation'
import { evacuationAt } from '../siguranta/state'
import type { PostInstruction } from '../siguranta/types'
import { REFUSAL_REASONS, REPORT_KINDS, REPORT_LABEL, STATE_LABEL, type DispatchState, type ReportKind } from './types'

const SHIFT_HOURS: Record<string, string> = { A: '07:00 până la 15:00', B: '15:00 până la 23:00', C: '23:00 până la 07:00', birou: '09:00 până la 18:00' }

export interface EuAsk {
  id: string
  place_id: string
  place: string
  from: string
  by: string
  expires_at: string
  /** Seconds of walking, from the map's own rule. */
  walk_seconds: number
}

export interface EuNow {
  /** `cerere`: somebody asks me to go; `drum`: I am going; `ajuns`: I am there; `liber`: nothing is asked. */
  kind: 'cerere' | 'drum' | 'ajuns' | 'liber'
  ask: EuAsk | null
  going: { id: string; place_id: string; place: string; state: DispatchState; state_label: string; arrives_at: string | null } | null
}

export interface EuTask {
  id: string
  kind: 'sarcina' | 'predare' | 'trimitere'
  title: string
  detail: string
  when: string | null
  status: string
}

export interface EuView {
  at: string
  clock: string
  post: { id: string; title: string; holder: string; department: string }
  /** The person on this post has an accreditation that was not revoked: the page shows the link to it. */
  has_accreditation: boolean
  shift: { code: string; hours: string; on_duty: boolean }
  place: { id: string; name: string } | null
  can_checkin: boolean
  checked_in_at: string | null
  live: boolean
  now: EuNow
  tasks: EuTask[]
  handoffs: HandoffRow[]
  messaging: MessagingView
  map: { ground: ParticipantGround; me: { id: string; name: string; x: number; z: number } | null; dest: { id: string; name: string; x: number; z: number } | null; route: [number, number][] }
  report: { kinds: { id: ReportKind; label: string }[]; places: { id: string; name: string }[]; default_place: string | null }
  refusal_reasons: { id: string; label: string }[]
  /** An evacuation in force: the banner and what this post is told to do (where to stand, what to open). Null when there is none. */
  evacuation: { id: string; zone: string; exercise: boolean; reason: string; started_at: string; minutes: number; instruction: PostInstruction } | null
  /** Moves when anything the page shows has changed. */
  stamp: string
}

/** Everything the phone page of a post draws and polls. A pure read: it writes nothing, and it only ever knows the post it is given. */
export function euView(store: Store, postId: string, now: Date): EuView | null {
  const post = store.posts.get(postId)
  const scope = scopeOf(store, postId)
  if (!post || !scope) return null
  const ctl = controlClock(store, now)
  const placeId = workPlaceOf(store, postId, now)
  const place = placeId ? store.workPoints.get(placeId) ?? null : null
  const name = (id: string): string => store.workPoints.get(id)?.display_name ?? id
  const state = terenState(store)

  const waiting = waitingFor(store, postId, now)
  const active = activeFor(store, postId, now)
  const walk = (a: string, b: string): number => Math.ceil(travelMs(store, a, b) / 1000)
  const nowCard: EuNow = waiting
    ? { kind: 'cerere', ask: { id: waiting.id, place_id: waiting.to_work_point_id, place: name(waiting.to_work_point_id), from: name(waiting.from_work_point_id), by: waiting.by_label, expires_at: waiting.expires_at, walk_seconds: walk(waiting.from_work_point_id, waiting.to_work_point_id) }, going: null }
    : active
      ? (() => {
          const s = requestState(store, active, now)
          const placement = deployedPosts(store, now).get(postId)
          return { kind: s === 'ajuns' ? 'ajuns' : 'drum', ask: null, going: { id: active.id, place_id: active.to_work_point_id, place: name(active.to_work_point_id), state: s, state_label: STATE_LABEL[s], arrives_at: placement?.arrives_at ?? null } } as EuNow
        })()
      : { kind: 'liber', ask: null, going: null }

  const dest = nowCard.ask?.place_id ?? nowCard.going?.place_id ?? null
  // on the map I stand where I set off from until I am there: the route is from my own place to where I must go
  const homeId = store.workPoints.has(post.work_point_id) ? post.work_point_id : placeId
  const meId = nowCard.kind === 'cerere' || nowCard.kind === 'drum' ? homeId : placeId
  const destPoint = dest ? store.workPoints.get(dest) ?? null : null
  const myPoint = meId ? store.workPoints.get(meId) ?? null : null
  const route = meId && dest && meId !== dest ? alleyRoute(store, meId, dest) : []

  const owner = `${post.title}, ${post.holder}`
  const tasks: EuTask[] = listTasks(store)
    .filter((t) => t.owner === owner && t.status !== 'facut')
    .slice(0, 12)
    .map((t) => ({ id: t.id, kind: 'sarcina', title: t.title, detail: t.work_point_id ? name(t.work_point_id) : '', when: t.due_at, status: t.status }))
  const handoffs = handoffsForSession(store, scope).filter((o) => o.handoff.to_post_id === postId || (o.direction === 'incoming')).slice(0, 8).map((o) => handoffRow(store, scope, o))
  const places = reportablePlaces(store, postId).map((id) => ({ id, name: name(id) })).sort((a, b) => a.name.localeCompare(b.name, 'ro', { numeric: true }))

  const mine = state.requests.filter((r) => r.post_id === postId)
  const messaging = messagingView(store, scope)
  const checked = state.presence[postId]?.checkin ?? null
  const evac = evacuationAt(store, now)
  const people = oameniState(store)
  const holderPerson = holderOf(people, postId)
  const hasAccreditation = !!holderPerson && accreditationsOf(people).some((a) => a.person_id === holderPerson.id && a.post_id === postId && a.revoked_at === null)
  return {
    at: now.toISOString(),
    clock: clockText(minuteOfDay(ctl)),
    post: { id: post.id, title: post.title, holder: holderName(store, post.id).name, department: store.departments.get(post.department_id ?? '')?.name ?? store.directions.get(post.direction_id)?.name ?? '' },
    has_accreditation: hasAccreditation,
    shift: { code: post.shift, hours: SHIFT_HOURS[post.shift] ?? post.shift, on_duty: isOn(post.shift, ctl) },
    place: place ? { id: place.id, name: place.display_name } : null,
    can_checkin: place !== null,
    checked_in_at: checked && now.getTime() - Date.parse(checked) < 12 * 60 * MIN ? checked : null,
    live: presenceLive(store, postId, now),
    now: nowCard,
    tasks,
    handoffs,
    messaging,
    map: { ground: participantGround(store), me: myPoint ? { id: myPoint.id, name: myPoint.display_name, x: myPoint.x, z: myPoint.z } : null, dest: destPoint ? { id: destPoint.id, name: destPoint.display_name, x: destPoint.x, z: destPoint.z } : null, route },
    report: { kinds: REPORT_KINDS.map((id) => ({ id, label: REPORT_LABEL[id] })), places, default_place: placeId && places.some((p) => p.id === placeId) ? placeId : (places[0]?.id ?? null) },
    refusal_reasons: Object.entries(REFUSAL_REASONS).map(([id, label]) => ({ id, label })),
    evacuation: evac ? { id: evac.id, zone: evac.zone, exercise: evac.exercise, reason: evac.reason, started_at: evac.started_at, minutes: Math.max(0, Math.floor(((now.getTime() - Date.parse(evac.started_at)) / MIN) * (evac.time_scale ?? 1))), instruction: instructionFor(store, evac, postId) } : null,
    stamp: `${evac?.id ?? ''}|${messaging.stamp}|${mine.length}|${mine.map((r) => `${r.id}:${requestState(store, r, now)}`).join(',')}|${tasks.length}|${hasAccreditation ? 'a' : ''}`,
  }
}
