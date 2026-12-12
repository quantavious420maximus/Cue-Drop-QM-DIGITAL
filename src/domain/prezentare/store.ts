/**
 * The pitch state in the store: one record (`state`), read by the stage's poll and written only by what the owner presses on the phone (and by the stage's
 * acknowledgement). Every change of the pitch is one journal line `prezentare.*` with a label in words. Reading never writes.
 */
import { append } from '../journal'
import type { Store } from '../store'
import { DEMO_ARTIST_SLUG } from '../mesaj-artist/artists'
import { pitchMessageFacts } from '../mesaj-artist/views'
import { ack, back, goStep, next, NOT_STARTED, openHref, openTicket, parseState, relayMap, relaySay, setDemoName, setLength, stop, type PitchResult, type PitchState } from './state'
import { numberOf, PITCH_STEPS, stepOf, ticketHref } from './steps'

export const PITCH_KEY = 'state'

/** Where the pitch is. A store with nothing saved (a fresh start, a reset) says „not started”. */
export const pitchState = (store: Store): PitchState => {
  const saved = store.prezentare.get(PITCH_KEY)
  return saved ? parseState(saved) : NOT_STARTED
}

export type PitchCommand =
  | { type: 'go'; stepId: string }
  | { type: 'next' }
  | { type: 'back' }
  | { type: 'open'; href: string }
  | { type: 'ticket'; barcode: string }
  | { type: 'length'; length: string }
  | { type: 'say'; text: string }
  | { type: 'stop' }
  | { type: 'demo-name'; name: string }
  | { type: 'map'; cmd: string }

const clip = (text: string, max: number): string => (text.length > max ? `${text.slice(0, max - 1)}…` : text)

function journalOf(cmd: PitchCommand, s: PitchState): { type: string; label: string; data: Record<string, unknown> } {
  const at = s.stepId ? numberOf(s.stepId) : 0
  switch (cmd.type) {
    case 'go':
    case 'next':
    case 'back':
      return { type: 'prezentare.step', label: `Telecomanda: pasul ${at} din ${PITCH_STEPS.length}.`, data: { step: s.stepId, number: at } }
    case 'ticket':
      return { type: 'prezentare.opened', label: 'Telecomanda: ecranul de scenă a deschis biletul cumpărat.', data: { href: s.href } }
    case 'open':
      return { type: 'prezentare.opened', label: 'Telecomanda: ecranul de scenă a deschis altă pagină.', data: { href: s.href } }
    case 'length':
      return { type: 'prezentare.length', label: s.length === 'short' ? 'Telecomanda: versiunea scurtă.' : 'Telecomanda: versiunea întreagă.', data: { length: s.length } }
    case 'say':
      return { type: 'prezentare.said', label: `Telecomanda: către QM, „${clip(s.say?.text ?? '', 80)}”.`, data: {} }
    case 'stop':
      return { type: 'prezentare.stopped', label: 'Telecomanda: prezentarea s-a oprit.', data: {} }
    case 'map':
      return { type: 'prezentare.map', label: `Telecomanda: harta 3D, „${s.map?.cmd ?? ''}”.`, data: { cmd: s.map?.cmd ?? null } }
    case 'demo-name':
      return { type: 'prezentare.demo_name', label: `Telecomanda: clientul demo se numește ${s.demoName}.`, data: {} }
  }
}

/** One press on the phone. A press that changes nothing (the same length again) writes nothing. */
export function runPitch(store: Store, cmd: PitchCommand, now: Date): PitchResult {
  const s = pitchState(store)
  let r = cmd.type === 'go' ? goStep(s, cmd.stepId, now) : cmd.type === 'next' ? next(s, now) : cmd.type === 'back' ? back(s, now) : cmd.type === 'open' ? openHref(s, cmd.href, now) : cmd.type === 'ticket' ? openTicket(s, cmd.barcode, now) : cmd.type === 'length' ? setLength(s, cmd.length, now) : cmd.type === 'say' ? relaySay(s, cmd.text, now) : cmd.type === 'demo-name' ? setDemoName(s, cmd.name, now) : cmd.type === 'map' ? relayMap(s, cmd.cmd, now) : stop(s, now)
  // a step that shows the ticket opens the newest one bought during the pitch, when there is one
  if (r.ok && r.state !== s && r.state.stepId && stepOf(r.state.stepId).opensTicket && (cmd.type === 'go' || cmd.type === 'next' || cmd.type === 'back')) {
    const bought = pitchMessageFacts(store, DEMO_ARTIST_SLUG, r.state.epoch)?.purchase ?? null
    const href = bought ? ticketHref(bought.barcode) : null
    if (href) r = { ok: true, state: { ...r.state, href } }
  }
  if (!r.ok || r.state === s) return r
  store.prezentare.set(PITCH_KEY, r.state)
  const j = journalOf(cmd, r.state)
  append(store, { type: j.type, actor: 'owner', subject: 'prezentare', data: { ...j.data, label: j.label, rev: r.state.rev }, synthetic: false }, now)
  return r
}

/** The stage screen applied a state. Written only when it is news; never a journal line (it would double the journal for nothing). */
export function ackPitch(store: Store, rev: unknown, epoch: unknown): PitchState {
  const s = pitchState(store)
  const acked = ack(s, rev, epoch)
  if (acked !== s) store.prezentare.set(PITCH_KEY, acked)
  return acked
}
