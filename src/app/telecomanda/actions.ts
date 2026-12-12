'use server'

import { clearScenario, getScenario, startPrepared, startScenario } from '../../domain/scenarii/engine'
import { HARD_EVENING_ID, hardEvening } from '../../domain/scenarii/seara-grea'
import type { PitchError, PitchState } from '../../domain/prezentare/state'
import { pitchState, runPitch, type PitchCommand } from '../../domain/prezentare/store'
import { actionOf, isPitchStepId } from '../../domain/prezentare/steps'
import { translate, type Key } from '../../lib/i18n'
import { trScenario } from '../../lib/i18n/glossary-scenarios'
import { getLang } from '../../lib/i18n/server'
import { mesajDeps } from '../../lib/mesaj-artist-runtime'
import { decideOp, premadeOp, startSampleOp, toggleDestinationOp } from '../../lib/mesaj-artist-server'
import { profileOf, stateOf } from '../../domain/mesaj-artist/state'
import { currentAccess, refuseUnlessOwner } from '../../lib/session'
import { pitchMessageFacts } from '../../domain/mesaj-artist/views'
import { DEMO_ARTIST_SLUG } from '../../domain/mesaj-artist/artists'
import { DICT } from '../../lib/i18n'
import { revalidatePath } from 'next/cache'
import { readStore, withStore } from '../../twin/request'

/** What a press gives back: the state as it is now, and one line to show (what was done, or why it was not). */
export type RemoteResult = { ok: true; state: PitchState; done?: string } | { ok: false; error: string; state?: PitchState }

const ERROR_KEY: Record<PitchError, Key> = {
  AT_END: 'pz.err.AT_END',
  AT_START: 'pz.err.AT_START',
  EMPTY_SAY: 'pz.err.EMPTY_SAY',
  SAY_TOO_LONG: 'pz.err.SAY_TOO_LONG',
  NOT_STARTED: 'pz.err.NOT_STARTED',
  UNKNOWN_STEP: 'pz.err.generic',
  HREF_NOT_ALLOWED: 'pz.err.generic',
  BAD_LENGTH: 'pz.err.generic',
  NO_TICKET: 'pz.err.noTicket',
  BAD_NAME: 'pz.err.BAD_NAME',
  BAD_MAP: 'pz.err.generic',
}

/** A refusal of „Mesajul artistului”, in its own sentence (the same one its pages show). */
const refusal = (lang: Parameters<typeof translate>[0], code: string, detail: string): string => {
  const key = `ma.err.${code}` as Key
  return key in DICT.ro ? translate(lang, key, { detail }) : translate(lang, 'ma.err.generic', { detail: detail || code })
}

/** One press on the remote: a step, the length, a sentence for QM, stop. The owner (the password session) only; journalled by the domain. */
export async function pitchAction(cmd: PitchCommand): Promise<RemoteResult> {
  const lang = await getLang()
  if (await refuseUnlessOwner()) return { ok: false, error: translate(lang, 'pz.err.refused') }
  return withStore((store) => {
    const r = runPitch(store, cmd, new Date())
    if (!r.ok) return { ok: false, error: translate(lang, ERROR_KEY[r.code]), state: pitchState(store) }
    if (cmd.type === 'say') return { ok: true, state: r.state, done: translate(lang, 'pz.done.say') }
    if (cmd.type === 'map') return { ok: true, state: r.state, done: translate(lang, 'pz.done.map') }
    if (cmd.type === 'demo-name') return { ok: true, state: r.state, done: translate(lang, 'pz.done.demoName', { name: r.state.demoName }) }
    return { ok: true, state: r.state }
  })
}

/** A button of a step: the stage opens another page, a scenario starts (through the function Regie uses) or a prepared sentence goes to QM. A `pending` action does nothing, here too. */
export async function pitchStepAction(stepId: string, actionId: string): Promise<RemoteResult> {
  const lang = await getLang()
  if (await refuseUnlessOwner()) return { ok: false, error: translate(lang, 'pz.err.refused') }
  const action = isPitchStepId(stepId) ? actionOf(stepId, actionId) : null
  // a link the phone itself opens is not a press on the server
  if (!action || action.kind === 'pending' || action.kind === 'phone' || action.kind === 'selfie') return { ok: false, error: translate(lang, 'pz.err.generic') }
  if (action.kind === 'approve' || action.kind === 'destination') {
    // the organiser's own doors (the owner is one): the same checks as the buttons of the organiser's page, so the phone approves only a sample that is ready
    const access = await currentAccess()
    const state = (): Promise<PitchState> => withStore((store) => pitchState(store))
    const pages = (): void => ['/consola/mesaj-artist', `/artist/${action.artist}`].forEach((p) => revalidatePath(p))
    if (action.kind === 'approve') {
      const r = await decideOp(access, mesajDeps(), action.artist, { approve: true })
      if (!r.ok) return { ok: false, error: refusal(lang, r.code, r.detail), state: await state() }
      pages()
      return { ok: true, state: await state(), done: translate(lang, 'pz.done.approve') }
    }
    const r = await toggleDestinationOp(access, mesajDeps(), action.artist, action.to)
    if (!r.ok) return { ok: false, error: refusal(lang, r.code, r.detail), state: await state() }
    pages()
    return { ok: true, state: await state(), done: translate(lang, r.destinations.includes(action.to) ? 'pz.done.dest.on' : 'pz.done.dest.off', { name: translate(lang, `ma.dest.${action.to}` as Key) }) }
  }
  return withStore(async (store): Promise<RemoteResult> => {
    const now = new Date()
    if (action.kind === 'scenario-stop') {
      const cleared = clearScenario(store, action.scenario, now)
      return cleared.ok ? { ok: true, state: pitchState(store), done: translate(lang, 'pz.done.eveningStop') } : { ok: false, error: translate(lang, 'pz.err.eveningOff'), state: pitchState(store) }
    }
    if (action.kind === 'scenario') {
      // a scenario that prepares a state is ready when the press returns, and pressed again it starts over; any other one plays its steps by the clock
      const prepared = getScenario(action.scenario)?.clear !== undefined
      const started = prepared ? await startPrepared(store, action.scenario, now) : startScenario(store, action.scenario, 'automat', now)
      if (!started.ok) return { ok: false, error: trScenario(lang, started.errors[0].message), state: pitchState(store) }
      if (!prepared) return { ok: true, state: pitchState(store), done: translate(lang, 'pz.done.scenario') }
      // the evening needs the simulated source and a running clock: when it had to switch one of them, the phone says so (stopping puts them back)
      const ev = action.scenario === HARD_EVENING_ID ? hardEvening(store) : null
      const switched = ev?.prev_source && ev.prev_frozen_ms !== undefined ? 'pz.done.evening.both' : ev?.prev_source ? 'pz.done.evening.source' : ev?.prev_frozen_ms !== undefined ? 'pz.done.evening.clock' : null
      return { ok: true, state: pitchState(store), done: [translate(lang, 'pz.done.evening'), ...(switched ? [translate(lang, switched)] : [])].join(' ') }
    }
    if (action.kind === 'ticket') {
      // the newest ticket whose buyer chose an artist since the pitch began: its page goes on the stage
      const bought = pitchMessageFacts(store, DEMO_ARTIST_SLUG, pitchState(store).epoch)?.purchase ?? null
      const opened = bought ? runPitch(store, { type: 'ticket', barcode: bought.barcode }, now) : null
      if (!bought || !opened?.ok) return { ok: false, error: translate(lang, 'pz.err.noTicket'), state: pitchState(store) }
      return { ok: true, state: opened.state, done: translate(lang, 'pz.done.ticket', { name: bought.first_name }) }
    }
    const r = runPitch(store, action.kind === 'open' ? { type: 'open', href: action.href } : { type: 'say', text: action.text }, now)
    if (!r.ok) return { ok: false, error: translate(lang, ERROR_KEY[r.code]), state: pitchState(store) }
    return { ok: true, state: r.state, done: translate(lang, action.kind === 'open' ? 'pz.done.open' : 'pz.done.say') }
  })
}

/** What the selfie's generation gives back: what was started (one line to show), or why not. */
export type SelfieGenResult = { ok: true; done: string } | { ok: false; error: string }

/**
 * Right after the selfie became the portrait (or the consent was given with a portrait already there): the sample the organiser needs to approve, when
 * the portrait has none, and the clip made ahead for the demo client's first name, through the same doors as the artist's page (the consent, the
 * switches, the connection to HeyGen and the day's cap are all checked there). The owner (the presenter, who is the artist) only.
 */
export async function pitchGenerateAction(): Promise<SelfieGenResult> {
  const lang = await getLang()
  if (await refuseUnlessOwner()) return { ok: false, error: translate(lang, 'pz.err.refused') }
  const access = await currentAccess()
  const deps = mesajDeps()
  const store = await readStore()
  const profile = profileOf(store, DEMO_ARTIST_SLUG)
  const st = profile ? stateOf(store, profile) : null
  const name = pitchState(store).demoName
  const needsSample = st === 'no_sample' || st === 'sample_failed'
  const sample = needsSample ? await startSampleOp(access, deps, DEMO_ARTIST_SLUG, lang) : null
  const clip = await premadeOp(access, deps, DEMO_ARTIST_SLUG, { name, lang })
  ;['/consola/mesaj-artist', `/artist/${DEMO_ARTIST_SLUG}`].forEach((p) => revalidatePath(p))
  if (!clip.ok) return { ok: false, error: refusal(lang, clip.code, clip.detail) }
  if (sample && !sample.ok) return { ok: false, error: [translate(lang, 'pz.selfie.generated', { name }), refusal(lang, sample.code, sample.detail)].join(' ') }
  return { ok: true, done: translate(lang, sample?.ok ? 'pz.selfie.startedBoth' : 'pz.selfie.started', { name }) }
}
