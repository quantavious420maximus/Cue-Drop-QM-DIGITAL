import { deployedPosts } from '../control/deployments'
import { controlClock } from '../control/state'
import { telemetryAt } from '../control/telemetry'
import { alleyDistance, alleyRoutePoints } from '../qm/alleys'
import { pickNearestFree, type Sendable } from '../qm/dispatch'
import type { Store } from '../store'
import { peopleOnGround } from '../structura/duty'
import type { Result, WorkPoint } from '../structura/types'
import { DEMO_NOTE, FLOW_PER_M_PER_MIN, GATE_WIDTH_M, M_PER_UNIT, MAX_ROUTES, REACTION_SECONDS, WALK_SPEED_MS } from './constants'
import { sectorsOfTarget } from './targets'
import type { EvacuationPlan, ExitRoute, TeamMove } from './types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

/** The departments whose people move: crowd management guides the flow, security and guard opens and holds the exits. */
export const CROWD_DEPARTMENT = 'dep-47'
export const SECURITY_DEPARTMENT = 'dep-46'

export const gateWidth = (g: WorkPoint): number => (/fast/i.test(g.display_name) ? GATE_WIDTH_M.fast : /intrarea/i.test(g.display_name) ? GATE_WIDTH_M.intrare : GATE_WIDTH_M.other)

const centre = (s: WorkPoint): { x: number; z: number } => (s.rect ? { x: (s.rect.x0 + s.rect.x1) / 2, z: (s.rect.z0 + s.rect.z1) / 2 } : { x: s.x, z: s.z })

const lengthUnits = (path: readonly [number, number][]): number => path.reduce((n, p, i) => (i === 0 ? 0 : n + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1])), 0)

/** The least T (minutes after people start walking) for which the exits can pass `people`, each exit starting to pass people once the first of them has walked to it. Bisection. */
function clearTime(exits: { cap: number; walk: number }[], people: number): number {
  if (people <= 0 || exits.length === 0) return 0
  const passed = (T: number): number => exits.reduce((n, e) => n + e.cap * Math.max(0, T - e.walk), 0)
  let lo = 0
  let hi = Math.max(...exits.map((e) => e.walk)) + people / Math.max(1, Math.min(...exits.map((e) => e.cap))) + 1
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2
    if (passed(mid) >= people) hi = mid
    else lo = mid
  }
  return hi
}

/**
 * The plan of an evacuation of a zone, worked out on the graph of the alleys and the gates of the ground. A pure read: nothing is changed.
 * People are the simulation's (or Live's) count for the sectors; every route goes from the middle of a sector to a gate along the alleys;
 * each gate passes people at the Green Guide flow for its width; the people are shared between the gates so that the last one is out as
 * early as the gates allow. The figures are a plan and rest on named assumptions (`constants.ts`), never a measurement.
 */
export function computePlan(store: Store, target: string, now: Date): Result<EvacuationPlan> {
  const picked = sectorsOfTarget(store, target)
  if (!picked || picked.sector_ids.length === 0) return fail('ZONE_NOT_FOUND', 'Zona aleasă nu există sau nu are un sector pe hartă.')
  const gates = [...store.workPoints.values()].filter((w) => w.kind === 'poarta').sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  if (gates.length === 0) return fail('NO_EXITS', 'Terenul nu are nicio poartă, deci nu există ieșiri pe care să se calculeze un plan.')
  const t = telemetryAt(store, now)
  const sources = picked.sector_ids.map((id) => ({ s: store.workPoints.get(id) as WorkPoint, people: Math.max(0, Math.round(t.sectors.find((x) => x.id === id)?.people ?? 0)) }))
  const people = sources.reduce((n, x) => n + x.people, 0)

  // the way from the middle of each sector to each gate
  const ways = sources.map(({ s }) => gates.map((g) => {
    const path = alleyRoutePoints(store, centre(s), { x: g.x, z: g.z })
    const m = lengthUnits(path) * M_PER_UNIT
    return { path, length_m: m, walk: m / WALK_SPEED_MS / 60 }
  }))
  const cap = gates.map((g) => gateWidth(g) * FLOW_PER_M_PER_MIN)
  const avgWalk = gates.map((_, j) => (people > 0 ? sources.reduce((n, x, i) => n + x.people * ways[i][j].walk, 0) / people : ways[0]?.[j]?.walk ?? 0))
  const T = clearTime(gates.map((_, j) => ({ cap: cap[j], walk: avgWalk[j] })), people)

  // each sector's people are shared between the gates by what each gate can pass in the time T
  const load = gates.map(() => 0)
  const raw: { i: number; j: number; people: number; fraction: number }[] = []
  sources.forEach((x, i) => {
    const weights = gates.map((_, j) => (T > 0 ? cap[j] * Math.max(0, T - ways[i][j].walk) : cap[j]))
    const sum = weights.reduce((a, b) => a + b, 0)
    const shares = sum > 0 ? weights.map((w) => (w / sum) * x.people) : gates.map((_, j) => (j === 0 ? x.people : 0))
    const total = shares.reduce((a, b) => a + b, 0)
    // with nobody in the sector (the gates are closed) the routes are still drawn, by what each gate could pass
    const fractions = total > 0 ? shares.map((n) => n / total) : weights.map((w) => (sum > 0 ? w / sum : 0))
    shares.forEach((n, j) => {
      load[j] += n
      raw.push({ i, j, people: n, fraction: fractions[j] })
    })
  })

  const routes: ExitRoute[] = raw
    .filter((r) => r.fraction >= 0.03 && (people === 0 || r.people >= people * 0.03))
    .sort((a, b) => b.people - a.people || b.fraction - a.fraction || a.i - b.i || a.j - b.j)
    .slice(0, MAX_ROUTES)
    .map((r) => {
      const g = gates[r.j]
      const way = ways[r.i][r.j]
      return { exit_id: g.id, exit: g.display_name, path: way.path, length_m: Math.round(way.length_m), walk_minutes: round1(way.walk), people: Math.round(r.people), capacity_per_min: Math.round(cap[r.j]), width_m: gateWidth(g), clear_minutes: round1(way.walk + load[r.j] / cap[r.j]) }
    })
  const used = new Set(routes.map((r) => r.exit_id))
  const reaction = REACTION_SECONDS / 60
  const plan: EvacuationPlan = {
    zone_id: target,
    zone: picked.zone,
    sector_ids: picked.sector_ids,
    whole_site: picked.whole_site,
    people,
    people_basis: t.data?.source === 'live' ? 'live' : 'simulat',
    routes,
    gates_open: gates.map((g, j) => ({ id: g.id, name: g.display_name, width_m: gateWidth(g), capacity_per_min: Math.round(cap[j]), opens: used.has(g.id) })),
    total_capacity_per_min: Math.round(gates.filter((g) => used.has(g.id)).reduce((n, g) => n + gateWidth(g) * FLOW_PER_M_PER_MIN, 0)),
    clear_minutes: round1(reaction + T),
    reaction_minutes: round1(reaction),
    moves: [],
    assumptions: [
      `Fluxul printr-o ieșire: ${FLOW_PER_M_PER_MIN} persoane pe metru de lățime pe minut pe teren plat (Green Guide, citat de sgsa.org.uk; ediția de verificat).`,
      `Lățimile porților (${GATE_WIDTH_M.intrare} m intrările, ${GATE_WIDTH_M.fast} m culoarele Fast Lane) sunt ipoteze de demo: harta oficială nu le dă.`,
      `Viteza de mers ${String(WALK_SPEED_MS).replace('.', ',')} m/s și o reacție de ${REACTION_SECONDS} de secunde sunt ipoteze de demo.`,
      'Lungimile vin de pe harta ilustrată, care nu e la scară: sunt estimări din suprafața anunțată de 21 ha.',
      picked.whole_site ? 'La o evacuare a întregii incinte nu se contează oamenii din camping și parcări.' : 'Nu se contează oamenii din afara sectoarelor evacuate.',
    ],
    note: DEMO_NOTE,
  }
  plan.moves = teamMoves(store, plan, now)
  return { ok: true, value: plan }
}

const round1 = (n: number): number => Math.round(n * 10) / 10

/** Which teams go where: crowd management to guide the flow at the exits in use and to close the area to newcomers, security to open and hold each exit. The nearest free people along the alleys, never twice the same one. */
export function teamMoves(store: Store, plan: EvacuationPlan, now: Date): TeamMove[] {
  const ctl = controlClock(store, now)
  const free: Sendable[] = peopleOnGround(store, ctl, { real_now: now }).map((p) => ({ post_id: p.post.id, department_id: p.post.department_id, title: p.post.title, level: p.post.level, at_work_point_id: p.work_point_id }))
  const busy = new Set<string>(deployedPosts(store, now).keys())
  const distance = alleyDistance(store)
  const name = (id: string): string => store.workPoints.get(id)?.display_name ?? id
  const out: TeamMove[] = []
  const take = (department: string, targetId: string, count: number, task: string): void => {
    const r = pickNearestFree({ people: free, busy, target_id: targetId, count, department_id: department, distance })
    for (const p of r.chosen) {
      busy.add(p.post_id)
      const post = store.posts.get(p.post_id)
      out.push({ post_id: p.post_id, title: p.title, holder: post?.holder ?? '', from_id: p.at_work_point_id, from: name(p.at_work_point_id), to_id: targetId, to: name(targetId), task })
    }
  }
  const usedRoutes = [...new Map(plan.routes.map((r) => [r.exit_id, r])).values()]
  for (const r of usedRoutes) take(SECURITY_DEPARTMENT, r.exit_id, 2, `Deschide ${r.exit} ca ieșire și ține culoarul liber`)
  for (const r of usedRoutes) take(CROWD_DEPARTMENT, r.exit_id, 2, `Ghidează publicul spre ${r.exit}, fără să oprești fluxul`)
  if (!plan.whole_site) for (const id of plan.sector_ids) take(CROWD_DEPARTMENT, id, 2, 'Oprește accesul în zonă: nimeni nu mai intră')
  return out
}
