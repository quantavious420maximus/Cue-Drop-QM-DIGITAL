/**
 * Where the pitch is, as the phone left it: one small record the stage screen reads once a second. Pure functions: each takes the state and gives the next one,
 * with `rev` one higher, so the stage knows there is something new. Nothing here reads a clock (the door passes `now`) and nothing touches a store.
 */
import { cleanText, firstNameOf } from '../mesaj-artist/template'
import { ALLOWED_HREFS, CONTROL_FULL, CONTROL_PATH, isPitchLength, isPitchStepId, isTicketHref, neighbour, stepOf, ticketHref, type PitchLength, type PitchStepId } from './steps'

/** What the phone may ask the stage's 3D map to do: the overview, zoom, the cinematic tour, or flying to one of the places of the evening. */
export const MAP_COMMANDS = ['overview', 'zoom-in', 'zoom-out', 'tour', 'tour-stop', 'follow', 'fly:poarta-1', 'fly:bar-6', 'fly:scena-1'] as const
export type MapCommand = (typeof MAP_COMMANDS)[number]
export const isMapCommand = (v: unknown): v is MapCommand => (MAP_COMMANDS as readonly unknown[]).includes(v)

/** One map command, with the `rev` it was sent at: the stage applies each one once. */
export interface PitchMap {
  rev: number
  cmd: MapCommand
}

export interface PitchSay {
  /** The `rev` the sentence was relayed at: the stage submits each one once. */
  rev: number
  text: string
}

export interface PitchState {
  /** Counts every change the phone makes. The stage applies a state whose `rev` it has not applied yet. */
  rev: number
  length: PitchLength
  /** The step on show, or null while the pitch has not started (or was stopped). */
  stepId: PitchStepId | null
  /** What the stage screen should be showing; empty while not started. */
  href: string
  /** The latest sentence relayed to QM, or null. */
  say: PitchSay | null
  /** The newest `rev` a stage screen said it applied. */
  ackRev: number
  updatedAt: string
  /** When this run of the state began (the first change after a start or a reset). `rev` starts again from 1 after a reset, so the stage tells two states apart by both. */
  epoch: string
  /**
   * The first name of the demo client, set on the remote before the presentation: the name the clip made ahead greets and the name the shop fills in
   * when the owner buys during the pitch. Not a change of the stage: setting it leaves `rev` as it is.
   */
  demoName: string
  /** The latest command for the stage's 3D map, or null. */
  map: PitchMap | null
}

/** The demo client's first name until the presenter sets another: a common Romanian first name. */
export const DEFAULT_DEMO_NAME = 'Ioana'

export const NOT_STARTED: PitchState = Object.freeze({ rev: 0, length: 'full', stepId: null, href: '', say: null, ackRev: 0, updatedAt: '', epoch: '', demoName: DEFAULT_DEMO_NAME, map: null })

/** The longest sentence QM's own field takes. */
export const MAX_SAY = 400

export type PitchError = 'UNKNOWN_STEP' | 'AT_END' | 'AT_START' | 'HREF_NOT_ALLOWED' | 'BAD_LENGTH' | 'EMPTY_SAY' | 'SAY_TOO_LONG' | 'NOT_STARTED' | 'NO_TICKET' | 'BAD_NAME' | 'BAD_MAP'
export type PitchResult = { ok: true; state: PitchState } | { ok: false; code: PitchError }

const bump = (s: PitchState, now: Date, change: Partial<PitchState>): PitchState => ({ ...s, ...change, rev: s.rev + 1, updatedAt: now.toISOString(), epoch: s.epoch === '' ? now.toISOString() : s.epoch })
const ok = (state: PitchState): PitchResult => ({ ok: true, state })
const no = (code: PitchError): PitchResult => ({ ok: false, code })

/** Jumps to any step: the stage opens that step's page. */
export function goStep(s: PitchState, stepId: unknown, now: Date): PitchResult {
  if (!isPitchStepId(stepId)) return no('UNKNOWN_STEP')
  return ok(bump(s, now, { stepId, href: stepOf(stepId).href }))
}

/** „Înainte”: the next step of the chosen length; from „not started”, the first one. */
export function next(s: PitchState, now: Date): PitchResult {
  const to = neighbour(s.stepId, s.length, 1)
  return to ? goStep(s, to, now) : no('AT_END')
}

/** „Înapoi”: the step before, in the chosen length. */
export function back(s: PitchState, now: Date): PitchResult {
  const to = neighbour(s.stepId, s.length, -1)
  return to ? goStep(s, to, now) : no('AT_START')
}

/** The stage opens another address without leaving the step. Only an address the steps themselves name: the remote is not a way to send the stage anywhere. */
export function openHref(s: PitchState, href: unknown, now: Date): PitchResult {
  if (typeof href !== 'string' || !ALLOWED_HREFS.has(href)) return no('HREF_NOT_ALLOWED')
  return ok(bump(s, now, { href }))
}

/** The stage opens the page of one ticket (the newest one bought during the pitch; the door finds which). Only a well-formed barcode becomes an address. */
export function openTicket(s: PitchState, barcode: unknown, now: Date): PitchResult {
  const href = typeof barcode === 'string' ? ticketHref(barcode) : null
  return href ? ok(bump(s, now, { href })) : no('NO_TICKET')
}

export function setLength(s: PitchState, length: unknown, now: Date): PitchResult {
  if (!isPitchLength(length)) return no('BAD_LENGTH')
  return ok(length === s.length ? s : bump(s, now, { length }))
}

/** A first name as the remote keeps it: its first word, letters, apostrophes and hyphens, at most 40 characters. Empty when nothing is left. */
export const cleanDemoName = (raw: unknown): string => firstNameOf(cleanText(raw))

/** The demo client's first name. The stage does not move, so `rev` stays; the same name again changes nothing. */
export function setDemoName(s: PitchState, name: unknown, now: Date): PitchResult {
  const clean = cleanDemoName(name)
  if (clean === '') return no('BAD_NAME')
  return ok(clean === s.demoName ? s : { ...s, demoName: clean, updatedAt: now.toISOString() })
}

const pathOf = (href: string): string => href.split('?')[0]

/**
 * A sentence for QM. QM lives on Event Control, so a stage that is somewhere else is sent there first; a stage already there stays as it is.
 */
export function relaySay(s: PitchState, text: unknown, now: Date): PitchResult {
  const said = typeof text === 'string' ? text.trim().replace(/\s+/g, ' ') : ''
  if (said === '') return no('EMPTY_SAY')
  if (said.length > MAX_SAY) return no('SAY_TOO_LONG')
  const moved = bump(s, now, { href: pathOf(s.href) === CONTROL_PATH ? s.href : CONTROL_FULL })
  return ok({ ...moved, say: { rev: moved.rev, text: said } })
}

/** A command for the 3D map. The map lives on Event Control, so a stage that is somewhere else is sent there first, as for a sentence to QM. */
export function relayMap(s: PitchState, cmd: unknown, now: Date): PitchResult {
  if (!isMapCommand(cmd)) return no('BAD_MAP')
  const moved = bump(s, now, { href: pathOf(s.href) === CONTROL_PATH ? s.href : CONTROL_FULL })
  return ok({ ...moved, map: { rev: moved.rev, cmd } })
}

/**
 * A stage screen says which state it applied. It is not a change of the pitch: `rev` stays, so an acknowledgement never causes another one. An answer about
 * another run (before a reset) or about a state that does not exist is ignored.
 */
export function ack(s: PitchState, rev: unknown, epoch: unknown): PitchState {
  if (typeof rev !== 'number' || !Number.isInteger(rev) || rev <= s.ackRev || rev > s.rev || epoch !== s.epoch) return s
  return { ...s, ackRev: rev }
}

/** Back to „not started”: the stage stays on the page it is on, the length is kept. */
export function stop(s: PitchState, now: Date): PitchResult {
  if (s.stepId === null && s.href === '') return no('NOT_STARTED')
  return ok(bump(s, now, { stepId: null, href: '', say: null, map: null }))
}

/** What the stage compares to know whether it has applied a state: the run and the revision. */
export const tokenOf = (s: Pick<PitchState, 'rev' | 'epoch'>): string => `${s.epoch}|${s.rev}`

/** A state read from somewhere it could have been damaged (a saved row from an older version): anything that does not look right is „not started”. */
export function parseState(raw: unknown): PitchState {
  const r = raw as Partial<PitchState> | null | undefined
  if (!r || typeof r !== 'object' || typeof r.rev !== 'number' || !isPitchLength(r.length)) return NOT_STARTED
  const say = r.say && typeof r.say === 'object' && typeof r.say.rev === 'number' && typeof r.say.text === 'string' ? { rev: r.say.rev, text: r.say.text } : null
  return {
    rev: r.rev,
    length: r.length,
    stepId: isPitchStepId(r.stepId) ? r.stepId : null,
    href: typeof r.href === 'string' && (ALLOWED_HREFS.has(r.href) || isTicketHref(r.href)) ? r.href : '',
    say,
    ackRev: typeof r.ackRev === 'number' ? r.ackRev : 0,
    updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : '',
    epoch: typeof r.epoch === 'string' ? r.epoch : '',
    demoName: cleanDemoName(r.demoName) || DEFAULT_DEMO_NAME,
    map: r.map && typeof r.map === 'object' && typeof r.map.rev === 'number' && isMapCommand(r.map.cmd) ? { rev: r.map.rev, cmd: r.map.cmd } : null,
  }
}
