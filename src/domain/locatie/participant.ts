import { clockText, minuteOfDay } from '../control/curves'
import { controlClock } from '../control/state'
import { pointsOfKind } from '../control/ground'
import { telemetryAt } from '../control/telemetry'
import type { Store } from '../store'
import { zonesOf } from '../structura/zones'
import { aggregate, type ShownCell } from './cells'
import { CONSENT_TEXT, DEMO_NOTE, mayOffer, recordOf, type Consent, type ConsentKind } from './consent'
import { friendsOf, SIM_FRIENDS, type AddedFriend, type VisibleFriend } from './friends'
import { perimeterBounds, perimeterZones } from './perimeter'
import { populationAt, positionAt } from './population'
import { queuesAt, type PlaceQueue } from './queues'
import { inPolygon } from '../structura/zone-geometry'

export interface GroundZone {
  id: string
  name: string
  type: string
  polygon: [number, number][]
}
export interface GroundPlace {
  id: string
  kind: 'scena' | 'poarta'
  name: string
  x: number
  z: number
}
/** The ground as a participant sees it: the perimeter's outlines, the sectors and the stages and gates. Nothing about staff. */
export interface ParticipantGround {
  bounds: [number, number, number, number]
  zones: GroundZone[]
  places: GroundPlace[]
}

export interface ConsentView {
  kind: ConsentKind
  state: Consent
  title: string
  body: string[]
  yes: string
  no: string
}

export type MeStatus = 'oprit' | 'in_perimetru' | 'in_afara'

export interface ParticipantView {
  at: string
  clock: string
  simulated: true
  /** The note every consent text carries. */
  note: string
  consents: ConsentView[]
  /** Whether the location is on: every other part below is empty when it is not. */
  active: boolean
  offers_on: boolean
  /** The code the participant gives to friends; null until they have one (they get one when they first choose). */
  code: string | null
  me: { status: MeStatus; x: number | null; z: number | null; zone: string | null; message: string | null }
  friends: VisibleFriend[]
  added: AddedFriend[]
  demo_friend_codes: string[]
  heat: ShownCell[]
  queues: PlaceQueue[]
  offers: string[]
  ground: ParticipantGround
  /** What a participant who has not agreed does not get, in words. */
  lost: string[]
}

const LOST = [
  'Harta mea, cu locul în care ești în festival, în camping și în parcări.',
  'Cât de plin și cât de lung e la bare, la toalete și la punctele de top-up, cu timpul de așteptare estimat.',
  'Prietenii: îi vezi pe hartă pe cei care te-au adăugat și ei și au locația pornită.',
  'Harta aglomerației, cu zonele mai pline și mai libere.',
]

/** The ground drawn for participants: the outlines of the perimeter and of the sectors, the four stages and the gates. */
export function participantGround(store: Store): ParticipantGround {
  const perimeter = perimeterZones(store)
  const sectors = zonesOf(store).filter((z) => z.type === 'Sector')
  const zones = [...perimeter, ...sectors].map((z) => ({ id: z.id, name: z.name, type: z.type, polygon: z.polygon }))
  const places: GroundPlace[] = [...pointsOfKind(store, 'scena'), ...pointsOfKind(store, 'poarta')].map((w) => ({ id: w.id, kind: w.kind === 'scena' ? 'scena' : 'poarta', name: w.display_name, x: w.x, z: w.z }))
  return { bounds: perimeterBounds(perimeter), zones, places }
}

/** The smallest named area of the perimeter that holds a point: a sector, the camping, a car park..., else the festival. */
function areaName(store: Store, x: number, z: number): string {
  const zones = [...perimeterZones(store), ...zonesOf(store).filter((zn) => zn.type === 'Sector')].filter((zn) => inPolygon(x, z, zn.polygon))
  const size = (p: [number, number][]): number => (Math.max(...p.map((q) => q[0])) - Math.min(...p.map((q) => q[0]))) * (Math.max(...p.map((q) => q[1])) - Math.min(...p.map((q) => q[1])))
  const name = zones.sort((a, b) => size(a.polygon) - size(b.polygon))[0]?.name
  return !name || name === 'Perimetrul festivalului' ? 'Festival, între sectoare' : name
}

/**
 * Everything the participant's page draws, for one buyer. A participant who has not agreed gets the consent texts and the list of what the
 * agreement would give, and no map, no queue and no friend: the numbers behind them are not even computed. Reads only: nothing is written.
 */
export function participantView(store: Store, email: string, now: Date): ParticipantView {
  const record = recordOf(store, email)
  const consents = (['locatie', 'oferte'] as const).map((kind): ConsentView => ({ kind, state: record?.[kind] ?? { on: false, given_at: null, withdrawn_at: null }, ...CONSENT_TEXT[kind] }))
  const active = !!record?.locatie.on
  const base = {
    at: now.toISOString(),
    clock: clockText(minuteOfDay(controlClock(store, now))),
    simulated: true as const,
    note: DEMO_NOTE,
    consents,
    active,
    offers_on: mayOffer(store, email),
    code: record?.code ?? null,
    demo_friend_codes: SIM_FRIENDS.map((f) => f.code),
    ground: participantGround(store),
    lost: LOST,
  }
  if (!record || !active) {
    return { ...base, me: { status: 'oprit', x: null, z: null, zone: null, message: null }, friends: [], added: [], heat: [], queues: [], offers: [] }
  }
  const telemetry = telemetryAt(store, now)
  const pop = populationAt(store, now, telemetry)
  const spot = positionAt(pop, record.code, record.demo_outside)
  const queues = queuesAt(store, telemetry)
  const { visible, added } = friendsOf(store, record, pop)
  const me: ParticipantView['me'] = spot
    ? { status: 'in_perimetru', x: spot.x, z: spot.z, zone: areaName(store, spot.x, spot.z), message: null }
    : { status: 'in_afara', x: null, z: null, zone: null, message: 'Ești în afara perimetrului festivalului. Aici nu colectăm locația ta și nu o arătăm nimănui. Când intri din nou, harta revine singură.' }
  const offers: string[] = []
  if (base.offers_on) {
    const best = (kind: PlaceQueue['kind']): PlaceQueue | undefined => queues.filter((q) => q.kind === kind && q.status !== 'indisponibil').sort((a, b) => a.wait_min - b.wait_min || a.name.localeCompare(b.name, 'ro', { numeric: true }))[0]
    const bar = best('bar')
    const top = best('topup')
    if (bar) offers.push(`${bar.name}: aproape fără așteptare, cam ${bar.wait_min} min. Merită acum.`)
    if (top) offers.push(`${top.name}: încarcă brățara acum, așteptare cam ${top.wait_min} min.`)
  }
  return { ...base, me, friends: visible, added, heat: aggregate(pop).cells, queues, offers }
}
