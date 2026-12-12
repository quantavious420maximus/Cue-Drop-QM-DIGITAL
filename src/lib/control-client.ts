import type { DayView, Replay } from '../domain/control/day'
import type { OrgNode } from '../domain/control/explorer'
import type { ControlView } from '../domain/control/view'
import type { ZoneView } from '../domain/control/zone'
import type { FinPanel } from '../domain/financiar/panel'

/** How often the control room asks for its numbers (one small read; nothing is written by it). */
export const CONTROL_POLL_MS = 3000

export const CONTROL_QUERY = 'query ScenaControl($focus: String, $zone: String, $at: String) { scena_control(focus: $focus, zone: $zone, at: $at) }'
export const DAY_QUERY = 'query ScenaDay { scena_controlDay }'
export const REPLAY_QUERY = 'query ScenaReplay($key: String!) { scena_issueReplay(key: $key) }'
export const FORECAST_MUTATION = 'mutation ScenaForecast($alertKey: String!, $byPostId: String) { scena_acceptForecast(alertKey: $alertKey, byPostId: $byPostId) { ok decision_id task_ids user_errors { code message } } }'
export const NODE_QUERY = 'query ScenaNode($kind: String!, $id: String, $zone: String) { scena_orgNode(kind: $kind, id: $id, zone: $zone) }'
export const ZONE_QUERY = 'query ScenaZone($id: String!) { scena_zone(id: $id) }'
export const FIN_QUERY = 'query ScenaFin($id: String!, $level: String) { scena_finPanel(id: $id, level: $level) }'
export const ACT_MUTATION = 'mutation ScenaAct($issueKey: String!, $action: String!, $byPostId: String) { scena_takeControlAction(issueKey: $issueKey, action: $action, byPostId: $byPostId) { ok decision_id task_ids user_errors { code message } } }'
export const SETTLE_MUTATION = 'mutation ScenaSettle($issueKey: String) { scena_settleControl(issueKey: $issueKey) { settled user_errors { code message } } }'
export const CLOCK_MUTATION = 'mutation ScenaClock($minutes: Int!) { scena_setControlClock(minutes: $minutes) { ok offset_minutes user_errors { code message } } }'

export const ANCHOR_MUTATION = 'mutation ScenaAnchor($at: String!) { scena_anchorControlClock(at: $at) { ok offset_minutes user_errors { code message } } }'

export const SOURCE_MUTATION = 'mutation ScenaSource($source: String!) { scena_setDataSource(source: $source) { ok source user_errors { code message } } }'

export const DEMO_CLOCK_MUTATION = 'mutation ScenaDemoClock($day: String, $minute: Int) { scena_setDemoClock(day: $day, minute: $minute) { ok offset_minutes user_errors { code message } } }'

export interface ActResult {
  ok: boolean
  decision_id: string | null
  errors: string[]
}

export async function gql<T>(query: string, variables: Record<string, unknown>): Promise<T | null> {
  try {
    const res = await fetch('/api/graphql', { signal: AbortSignal.timeout(10000), method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }), cache: 'no-store' })
    if (!res.ok) return null
    const body = (await res.json()) as { data?: T; errors?: unknown[] }
    return body.errors && body.errors.length > 0 ? null : (body.data ?? null)
  } catch {
    return null
  }
}

/** A control answer is trusted only when it has the shape the screen draws. */
export function parseControl(value: unknown): ControlView | null {
  const v = value as Partial<ControlView> | null
  return v && typeof v.at === 'string' && Array.isArray(v.issues) && Array.isArray(v.sectors) && typeof v.counters === 'object' && v.counters !== null ? (v as ControlView) : null
}

/** The control view; with `at` (an ISO instant) the view of that moment, a pure read like the poll. */
export const fetchControl = async (focus?: string | null, zone?: string | null, at?: string | null): Promise<ControlView | null> => parseControl((await gql<{ scena_control: unknown }>(CONTROL_QUERY, { focus: focus ?? null, zone: zone ?? null, at: at ?? null }))?.scena_control)

/** The festival day for the timeline: frames of the numbers (simulation), the sets and the issues. */
export const fetchDay = async (): Promise<DayView | null> => {
  const v = (await gql<{ scena_controlDay: DayView | null }>(DAY_QUERY, {}))?.scena_controlDay
  return v && typeof v.start === 'string' && Array.isArray(v.sets) ? v : null
}
export const fetchReplay = async (key: string): Promise<Replay | null> => ((await gql<{ scena_issueReplay: Replay | null }>(REPLAY_QUERY, { key }))?.scena_issueReplay ?? null)

/** Takes the recommendation of a forecast alert: the normal action, with the decision noted as made on the forecast's recommendation. */
export async function acceptForecastAlert(alertKey: string, byPostId: string | null): Promise<ActResult> {
  const data = await gql<{ scena_acceptForecast: { ok: boolean; decision_id: string | null; user_errors: { message: string }[] } }>(FORECAST_MUTATION, { alertKey, byPostId })
  const r = data?.scena_acceptForecast
  if (!r) return { ok: false, decision_id: null, errors: ['Nu s-a putut trimite. Încearcă din nou.'] }
  return { ok: r.ok, decision_id: r.decision_id, errors: r.user_errors.map((e) => e.message) }
}
export const fetchNode = async (kind: string, id: string | null, zone?: string | null): Promise<OrgNode | null> => ((await gql<{ scena_orgNode: OrgNode | null }>(NODE_QUERY, { kind, id, zone: zone ?? null }))?.scena_orgNode ?? null)
export const fetchZone = async (id: string): Promise<ZoneView | null> => ((await gql<{ scena_zone: ZoneView | null }>(ZONE_QUERY, { id }))?.scena_zone ?? null)

/** The accounts and the stock of a place or a zone, cut to the session by the server. Null when there is nothing the session may see. */
export const fetchFinPanel = async (id: string, level: 'place' | 'zone'): Promise<FinPanel | null> => ((await gql<{ scena_finPanel: FinPanel | null }>(FIN_QUERY, { id, level }))?.scena_finPanel ?? null)

export async function actOnIssue(issueKey: string, action: string, byPostId: string | null): Promise<ActResult> {
  const data = await gql<{ scena_takeControlAction: { ok: boolean; decision_id: string | null; user_errors: { message: string }[] } }>(ACT_MUTATION, { issueKey, action, byPostId })
  const r = data?.scena_takeControlAction
  if (!r) return { ok: false, decision_id: null, errors: ['Nu s-a putut trimite. Încearcă din nou.'] }
  return { ok: r.ok, decision_id: r.decision_id, errors: r.user_errors.map((e) => e.message) }
}

/** Tells the server that issues acted on have gone: written once by the screen when it sees it, never by the poll. */
export async function settleIssue(issueKey: string | null): Promise<number> {
  return (await gql<{ scena_settleControl: { settled: number } }>(SETTLE_MUTATION, { issueKey }))?.scena_settleControl.settled ?? 0
}

export const setClock = async (minutes: number): Promise<boolean> => (await gql<{ scena_setControlClock: { ok: boolean } }>(CLOCK_MUTATION, { minutes }))?.scena_setControlClock.ok === true

/** „Lucrează de aici”: the instant the screen looks at (an ISO instant) becomes the present. The reasons of a refusal come back in `errors`. */
export async function anchorClockAt(at: string): Promise<{ ok: boolean; errors: string[] }> {
  const r = (await gql<{ scena_anchorControlClock: { ok: boolean; user_errors: { message: string }[] } }>(ANCHOR_MUTATION, { at }))?.scena_anchorControlClock
  return r ? { ok: r.ok, errors: r.user_errors.map((e) => e.message) } : { ok: false, errors: ['Nu s-a putut trimite. Încearcă din nou.'] }
}

/** The demo clock as a festival day and a minute of it; `null` puts it back on the real hour. */
export const setDemoClockTo = async (choice: { day: string; minute: number } | null): Promise<boolean> => (await gql<{ scena_setDemoClock: { ok: boolean } }>(DEMO_CLOCK_MUTATION, { day: choice?.day ?? null, minute: choice?.minute ?? null }))?.scena_setDemoClock.ok === true

/** „Sursă date”: the simulation or the events that arrived. The organiser and the owner only; the server checks. */
export const setDataSource = async (source: 'simulator' | 'live'): Promise<boolean> => (await gql<{ scena_setDataSource: { ok: boolean } }>(SOURCE_MUTATION, { source }))?.scena_setDataSource.ok === true
