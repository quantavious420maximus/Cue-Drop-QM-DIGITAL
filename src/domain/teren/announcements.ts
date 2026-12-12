import type { Access } from '../acces/access'
import { append } from '../journal'
import { sectorOf } from '../control/ground'
import { ALL_SCOPE } from '../control/scope'
import { telemetryAt } from '../control/telemetry'
import { recordOf } from '../locatie/consent'
import { populationAt, positionAt } from '../locatie/population'
import { actAs } from '../mesaje/views'
import type { Store } from '../store'
import { recordDecision } from '../structura/decisions'
import type { Result } from '../structura/types'
import { inPolygon, zonesOf } from '../structura/zones'
import { MIN, nextTerenId, patchTeren, plain, terenState } from './state'
import { SEVERITIES, TEXT_MAX, TITLE_MAX, VALIDITIES, type Announcement, type AnnouncementSeverity } from './types'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

export interface AnnouncementInput {
  title: string
  text: string
  /** `all`, a zone id (`zona:...` or a sector's id), or a stage id (its sector is the target). */
  target: string
  severity: string
  minutes: number
}

export interface Sender {
  label: string
  post_id: string | null
  via: 'ecran' | 'qm'
}

/** The zone a target names: a zone or a sector as the map has it; a stage stands for the sector it is in. Null when it names nothing. */
export function resolveTarget(store: Store, target: string): { zone_id: string; label: string } | null {
  const zones = zonesOf(store)
  const zone = zones.find((z) => z.id === target)
  if (zone) return { zone_id: zone.id, label: zone.name }
  const point = store.workPoints.get(target)
  if (!point) return null
  const sector = point.kind === 'sector' ? point : sectorOf(store, point.id)
  const z = sector ? zones.find((x) => x.id === sector.id) : undefined
  return z ? { zone_id: z.id, label: point.kind === 'scena' ? `${z.name} (sectorul de la ${point.display_name})` : z.name } : null
}

/** The zones a target may name, for the composer: the zones of the map and the stages. */
export function targetChoices(store: Store): { id: string; label: string; group: 'zona' | 'scena' }[] {
  return [
    ...zonesOf(store).filter((z) => z.inside && z.id !== 'zona:perimetru').map((z) => ({ id: z.id, label: z.name, group: 'zona' as const })),
    ...[...store.workPoints.values()].filter((w) => w.kind === 'scena').map((w) => ({ id: w.id, label: `Sectorul de la ${w.display_name}`, group: 'scena' as const })),
  ]
}

const isSeverity = (v: string): v is AnnouncementSeverity => (SEVERITIES as readonly string[]).includes(v)

/** Checks an announcement and says what it is, before anything is sent. */
export function checkAnnouncement(store: Store, input: AnnouncementInput): Result<{ title: string; text: string; target: Announcement['target']; severity: AnnouncementSeverity; minutes: number }> {
  const title = plain(input.title)
  const text = plain(input.text)
  if (title === '' || title.length > TITLE_MAX) return fail('BAD_TITLE', `Titlul are între 1 și ${TITLE_MAX} de caractere.`)
  if (text === '' || text.length > TEXT_MAX) return fail('BAD_TEXT', `Textul are între 1 și ${TEXT_MAX} de caractere.`)
  if (!isSeverity(input.severity)) return fail('BAD_SEVERITY', 'Gravitatea poate fi informare, atenție sau urgent.')
  if (!(VALIDITIES as readonly number[]).includes(input.minutes)) return fail('BAD_VALIDITY', 'Valabilitatea poate fi de 15, 30 sau 60 de minute.')
  let target: Announcement['target'] = { kind: 'all' }
  if (input.target !== 'all' && input.target !== '') {
    const t = resolveTarget(store, input.target)
    if (!t) return fail('BAD_TARGET', 'Zona aleasă nu există.')
    target = { kind: 'zone', zone_id: t.zone_id, label: t.label }
  }
  return { ok: true, value: { title, text, target, severity: input.severity, minutes: input.minutes } }
}

/**
 * The organiser, the owner, or QM on the organiser's spoken request sends an announcement to participants. It is a decision, recorded with
 * who sent it and how; it lives for 15, 30 or 60 minutes. A second person is not required (the demo), but the sender is on the record.
 */
export function sendAnnouncement(store: Store, input: AnnouncementInput, by: Sender, now: Date): Result<Announcement> {
  const checked = checkAnnouncement(store, input)
  if (!checked.ok) return checked
  const v = checked.value
  const desk = by.post_id ?? actAs(store, ALL_SCOPE)
  let decision_id: string | null = null
  if (desk) {
    const where = store.workPoints.get(v.target.kind === 'zone' ? v.target.zone_id : '')?.id ?? 'central'
    const label = `Anunț către participanți: ${v.title}`
    decision_id = recordDecision(store, { what: label, where_work_point_id: store.workPoints.has(where) ? where : [...store.workPoints.values()][0].id, proposed_by_post_id: desk, based_on: `Cerut de ${by.label}${by.via === 'qm' ? ', dat vocal, prin QM' : ''}.`, options: [{ label, consequence: `Participanții văd anunțul ${v.minutes} de minute, ${v.target.kind === 'all' ? 'toți' : `la ${v.target.label}`}.` }, { label: 'Nu trimite nimic', consequence: 'Participanții nu află nimic nou.' }], decided_by_post_id: desk, chosen: label, why: `Trimis de ${by.label}.`, informed_post_ids: [], tasks: [], changed: 'anunț către participanți', source: 'anunt', by: by.label }, now).id
  }
  const a: Announcement = { id: nextTerenId(store, 'anunt'), title: v.title, text: v.text, target: v.target, severity: v.severity, created_at: now.toISOString(), valid_until: new Date(now.getTime() + v.minutes * MIN).toISOString(), by_label: by.label, by_post_id: by.post_id, via: by.via, decision_id, shown: 0 }
  const state = terenState(store)
  patchTeren(store, { announcements: [...state.announcements.filter((x) => now.getTime() - Date.parse(x.valid_until) < 2 * 60 * MIN), a].slice(-40) })
  append(store, { type: 'teren.announced', actor: by.post_id, subject: `anunt:${a.id}`, data: { announcement_id: a.id, title: a.title, severity: a.severity, target: v.target.kind === 'zone' ? v.target.label : 'toți', by: by.label, via: by.via, decision_id }, synthetic: true }, now)
  return { ok: true, value: a }
}

/**
 * Who may write to participants: the owner and the organiser, the same check for the „Anunță” panel of Event Control and for the revenue
 * advice that sends an offer. QM's tool and the evacuation have their own gates (the organiser's scope with a signed „Confirmi?”, `mayEvacuate`).
 */
export const mayAnnounce = (access: Access | null | undefined): boolean => access?.kind === 'owner' || (access?.kind === 'role' && access.claim.role === 'organizator')

/**
 * How long the same announcement is refused after it went out: 60 seconds. It covers what makes a duplicate by mistake (a double tap, a
 * retry after a slow answer, two people at two screens reacting to the same thing within a few polls) and holds back nothing a participant
 * would miss, because the first one is still on their page for 15 to 60 minutes. A changed word, another zone or another severity (an
 * escalation from information to urgent) is a new announcement and goes out at once.
 */
export const DUPLICATE_WINDOW_MS = 60_000

const sameTarget = (a: Announcement['target'], b: Announcement['target']): boolean => a.kind === b.kind && (a.kind === 'all' || (b.kind === 'zone' && a.zone_id === b.zone_id))
const fold = (s: string): string => s.replace(/\s+/g, ' ').toLocaleLowerCase('ro')

/**
 * `sendAnnouncement` for a person at a screen: the same title, text, audience and severity sent again within `DUPLICATE_WINDOW_MS` is refused
 * (`DUPLICATE`) and only a journal line says it was tried; nothing reaches the participants twice. No confirmation step: a first send is
 * one tap, as before. The evacuation does not come through here.
 */
export function sendAnnouncementOnce(store: Store, input: AnnouncementInput, by: Sender, now: Date): Result<Announcement> {
  const checked = checkAnnouncement(store, input)
  if (!checked.ok) return checked
  const v = checked.value
  const first = terenState(store).announcements.find((x) => {
    const age = now.getTime() - Date.parse(x.created_at)
    return age >= 0 && age < DUPLICATE_WINDOW_MS && x.severity === v.severity && sameTarget(x.target, v.target) && fold(x.title) === fold(v.title) && fold(x.text) === fold(v.text)
  })
  if (first) {
    const seconds = Math.max(1, Math.round((now.getTime() - Date.parse(first.created_at)) / 1000))
    append(store, { type: 'teren.announcement_duplicate', actor: by.post_id, subject: `anunt:${first.id}`, data: { announcement_id: first.id, title: v.title, target: v.target.kind === 'zone' ? v.target.label : 'toți', severity: v.severity, by: by.label, via: by.via, seconds, label: `Anunț identic refuzat: „${v.title}” plecase acum ${seconds} s.` }, synthetic: true }, now)
    return fail('DUPLICATE', `Același anunț a plecat acum ${seconds} s către aceiași participanți și e încă pe paginile lor. Nu l-am trimis a doua oară.`)
  }
  return sendAnnouncement(store, input, by, now)
}

export const isValid = (a: Announcement, now: Date): boolean => Date.parse(a.created_at) <= now.getTime() && Date.parse(a.valid_until) > now.getTime()

/** What a participant's page shows: the announcements valid now, those aimed at them (everybody's, or their zone while the location is on) as the banner. */
export interface ParticipantAnnouncement {
  id: string
  title: string
  text: string
  severity: AnnouncementSeverity
  target_label: string
  valid_until: string
  /** Aimed at this participant: for the whole festival, or for the zone they are in now (only known with the location on). */
  targeted: boolean
}

export function announcementsFor(store: Store, email: string | null, now: Date): { banner: ParticipantAnnouncement[]; list: ParticipantAnnouncement[] } {
  const live = terenState(store).announcements.filter((a) => isValid(a, now))
  if (live.length === 0) return { banner: [], list: [] }
  let spot: { x: number; z: number } | null = null
  const record = email ? recordOf(store, email) : null
  if (record?.locatie.on && live.some((a) => a.target.kind === 'zone')) spot = positionAt(populationAt(store, now, telemetryAt(store, now)), record.code, record.demo_outside)
  const zones = zonesOf(store)
  const rows = live.map((a): ParticipantAnnouncement => {
    const inside = a.target.kind === 'zone' && spot !== null ? inPolygon(spot.x, spot.z, zones.find((z) => z.id === (a.target as { zone_id: string }).zone_id)?.polygon ?? []) : false
    return { id: a.id, title: a.title, text: a.text, severity: a.severity, target_label: a.target.kind === 'all' ? 'toți participanții' : a.target.label, valid_until: a.valid_until, targeted: a.target.kind === 'all' || inside }
  })
  const rank = (s: AnnouncementSeverity): number => SEVERITIES.indexOf(s)
  const sorted = [...rows].sort((a, b) => rank(b.severity) - rank(a.severity) || b.valid_until.localeCompare(a.valid_until))
  return { banner: sorted.filter((r) => r.targeted), list: sorted }
}

/** One more session showed the announcement. A count, capped, never who. */
export function noteShown(store: Store, id: string, now: Date): boolean {
  const state = terenState(store)
  const a = state.announcements.find((x) => x.id === id)
  if (!a || !isValid(a, now) || a.shown >= 100_000) return false
  patchTeren(store, { announcements: state.announcements.map((x) => (x.id === id ? { ...x, shown: x.shown + 1 } : x)) })
  return true
}

/** What the organiser sees of the announcements: the text, who sent it, and how many sessions showed it. */
export function announcementRows(store: Store, now: Date): (Announcement & { active: boolean; target_label: string })[] {
  return [...terenState(store).announcements].reverse().map((a) => ({ ...a, active: isValid(a, now), target_label: a.target.kind === 'all' ? 'toți participanții' : a.target.label }))
}
