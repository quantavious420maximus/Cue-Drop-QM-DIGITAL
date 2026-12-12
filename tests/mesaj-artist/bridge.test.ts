import { describe, expect, it } from 'vitest'
import { buyDemoTicket } from '../../src/domain/acces/demo-client'
import { validateSessionScript } from '../../src/domain/mesaj-artist/bridge'
import { CONSENT_VERSION } from '../../src/domain/mesaj-artist/consent'
import { recordPick, START_LOST_MS } from '../../src/domain/mesaj-artist/rules'
import { clipOfTicket, dayOf, jobOf, scriptSourceOf, usedOn } from '../../src/domain/mesaj-artist/state'
import { TEXT_MAX, TEXT_MIN } from '../../src/domain/mesaj-artist/template'
import { SCRIPT_WAIT_MS } from '../../src/domain/mesaj-artist/types'
import { organiserView, ticketMessage } from '../../src/domain/mesaj-artist/views'
import { setSwitch } from '../../src/domain/ops/switches'
import { resetDemoData } from '../../src/domain/reset'
import type { Store } from '../../src/domain/store'
import { decideGate, isBridgePath, isExemptPath } from '../../src/lib/gate'
import { bridgeQueueOp, bridgeSubmitOp, buyerClipOp, consentOp, decideOp, prepareOp, scriptSourceOp, settleTicketOp, startSampleOp, statusOp, uploadPortraitOp, type MesajDeps } from '../../src/lib/mesaj-artist-server'
import { bridgeAuth, bridgeConfigured, type BridgeEnv } from '../../src/lib/punte'
import { handleBridgeQueue, handleBridgeSubmit } from '../../src/lib/punte-http'
import { fullStore } from '../integration/helpers'
import { ANDRU, artist, client, depsFor, fakeHeygen, JPEG, later, NOW, organiser, OWNER, processing, ready, team, type FakeHeygen } from './helpers'

const KEY = 'cheie-de-proba-a-puntii-0001'
const HEYGEN = { HEYGEN_API_KEY: 'test-key-not-real', HEYGEN_VOICE_ID: 'voice-test' }
const WITH_KEY = { ...HEYGEN, SCENA_BRIDGE_KEY: KEY }
const DATE = '8 iulie 2027'

interface World {
  s: Store
  h: FakeHeygen
  deps: MesajDeps & { at: Date }
}
const world = (env: MesajDeps['env'] = WITH_KEY): World => {
  const s = fullStore()
  const h = fakeHeygen()
  return { s, h, deps: depsFor(s, h, env) }
}

/** The artist consented, the sample is ready and the organiser approved: a buyer's clip may be made. */
async function approved(w: World = world()): Promise<World> {
  expect((await consentOp(artist(), w.deps, ANDRU, { version: CONSENT_VERSION, lang: 'ro' })).ok).toBe(true)
  expect((await uploadPortraitOp(artist(), w.deps, ANDRU, JPEG)).ok).toBe(true)
  const started = await startSampleOp(artist(), w.deps, ANDRU, 'ro')
  if (!started.ok) throw new Error(started.code)
  w.h.remote = ready()
  expect(await statusOp(artist(), w.deps, started.job.id)).toMatchObject({ ok: true, clip: { status: 'ready' } })
  expect((await decideOp(organiser, w.deps, ANDRU, { approve: true })).ok).toBe(true)
  // from here on a video that was asked for is in work until a test says otherwise
  w.h.remote = processing()
  return w
}
/** The same, with the organiser's switch on the session. */
async function inSessionMode(w?: World): Promise<World> {
  const out = await approved(w)
  expect(await scriptSourceOp(organiser, out.deps, 'session')).toEqual({ ok: true })
  return out
}
interface Bought {
  barcode: string
  email: string
  name: string
}
function buy(s: Store): Bought {
  const p = buyDemoTicket(s, NOW)
  if (!p.ok) throw new Error('buy')
  const pick = recordPick(s, { barcode: p.value.barcode, artist: ANDRU, lang: 'ro' }, NOW)
  if (!pick.ok) throw new Error('pick')
  return { barcode: p.value.barcode, email: p.value.buyer.email, name: pick.value.first_name }
}
/** A buyer bought in session mode: the clip of the ticket waits for its words. */
async function waiting(w?: World): Promise<World & { b: Bought; id: string }> {
  const out = await inSessionMode(w)
  const b = buy(out.s)
  const r = await buyerClipOp(client(b.email), out.deps, b.barcode)
  if (!r.ok) throw new Error(r.code)
  expect(r.job.status).toBe('awaiting_script')
  return { ...out, b, id: r.job.id }
}
const scriptFor = (name: string): string => `Salut, ${name}! Sunt Andru și abia aștept să cântăm împreună pe ${DATE}. Ne vedem în față!`
const events = (s: Store, type: string) => s.journal.all().filter((e) => e.type === type)

describe('the limits of a script written by the session', () => {
  const limits = { first_name: 'Ioana', date_label: DATE }
  const good = scriptFor('Ioana')
  const code = (raw: unknown, l = limits): string => {
    const r = validateSessionScript(raw, l)
    return r.ok ? 'ok' : r.errors[0].code
  }

  it('a script with the name and the date, of a sane length, on one line, passes and comes back trimmed and otherwise untouched', () => {
    expect(validateSessionScript(`  ${good}\n`, limits)).toEqual({ ok: true, value: good })
  })

  it('only a text is a script', () => {
    for (const raw of [undefined, null, 12, { script: good }, [good]]) expect(code(raw)).toBe('SCRIPT_NOT_TEXT')
  })

  it('the length is the one an approved text may have, counted after trimming', () => {
    expect(code('Ioana, 8 iulie 2027')).toBe('SCRIPT_TOO_SHORT')
    expect(code(`${' '.repeat(40)}Ioana${' '.repeat(40)}`)).toBe('SCRIPT_TOO_SHORT')
    const base = `Ioana, ne vedem pe ${DATE}. `
    expect(code(base + 'a'.repeat(TEXT_MAX - base.length))).toBe('ok')
    expect(code(base + 'a'.repeat(TEXT_MAX - base.length + 1))).toBe('SCRIPT_TOO_LONG')
    expect(code(`Ioana ${DATE} abcde`.slice(0, TEXT_MIN))).toBe('ok')
  })

  it("it must say the buyer's first name, as a word of its own, whatever the capitals", () => {
    expect(code(good.replace('Ioana', 'draga mea'))).toBe('SCRIPT_NO_NAME')
    expect(code(good.replace('Ioana', 'Ioanamaria'))).toBe('SCRIPT_NO_NAME')
    expect(code(good.replace('Ioana', 'IOANA'))).toBe('ok')
    expect(code(scriptFor('Ana'), { first_name: 'Ana', date_label: DATE })).toBe('ok')
    expect(code('Mănânc o banană și te aștept pe 8 iulie 2027, da?', { first_name: 'Ana', date_label: DATE })).toBe('SCRIPT_NO_NAME')
    // a name with a character that means something in a pattern is still only a name
    expect(code(scriptFor("D'Angelo"), { first_name: "D'Angelo", date_label: DATE })).toBe('ok')
    expect(code(good, { first_name: '', date_label: DATE })).toBe('SCRIPT_NO_NAME')
  })

  it('it must say the date exactly as the ticket has it', () => {
    expect(code(good.replace(DATE, 'opt iulie'))).toBe('SCRIPT_NO_DATE')
    expect(code(good.replace(DATE, '8 iulie'))).toBe('SCRIPT_NO_DATE')
    expect(code(good, { first_name: 'Ioana', date_label: '' })).toBe('SCRIPT_NO_DATE')
  })

  it('no web address of any shape, and no @', () => {
    expect(code(`${good} https://exemplu.test`)).toBe('SCRIPT_URL')
    expect(code(`${good} Intră pe www`)).toBe('ok')
    expect(code(`${good} Intră pe www.exemplu`)).toBe('SCRIPT_URL')
    expect(code(`${good} Caută exemplu.ro acum`)).toBe('SCRIPT_URL')
    expect(code(`${good} Scrie-mi la andru@exemplu`)).toBe('SCRIPT_AT')
    expect(code(`${good} @andru`)).toBe('SCRIPT_AT')
  })

  it('no digit other than those of the date, even when the date is said twice', () => {
    expect(code(`${good} Sună la 0722`)).toBe('SCRIPT_DIGITS')
    expect(code(`${good} Top 3!`)).toBe('SCRIPT_DIGITS')
    expect(code(`${good} Da, pe ${DATE}!`)).toBe('ok')
    expect(code(`${good} Cod ٣`)).toBe('SCRIPT_DIGITS')
  })

  it('one line: a break or any other control character inside the text is refused', () => {
    for (const ch of ['\n', '\r\n', '\t', ' ', '\u0000']) expect(code(good.replace(' Sunt', `${ch}Sunt`)), JSON.stringify(ch)).toBe('SCRIPT_LINE_BREAK')
  })

  it('the language is not checked', () => {
    expect(code(`Hi Ioana! This is Andru, see you on ${DATE} at the front row.`)).toBe('ok')
  })
})

describe('the switch „who writes the text”', () => {
  it('reads as the approved text until somebody chooses, and reading writes nothing', () => {
    const w = world()
    expect(scriptSourceOf(w.s)).toBe('template')
    expect(organiserView(w.s, 30, NOW).script_source).toBe('template')
    expect(w.s.mesajArtist.size).toBe(0)
  })

  it('the organiser and the owner choose; the artist, the client, the team and nobody cannot; the change is on the record once', async () => {
    const w = world()
    for (const who of [artist(), client(), team, null]) expect(await scriptSourceOp(who, w.deps, 'session')).toEqual({ ok: false, code: 'NEAUTORIZAT', detail: '' })
    expect(scriptSourceOf(w.s)).toBe('template')
    expect(await scriptSourceOp(organiser, w.deps, 'session')).toEqual({ ok: true })
    expect(await scriptSourceOp(organiser, w.deps, 'session')).toEqual({ ok: true })
    expect(scriptSourceOf(w.s)).toBe('session')
    expect(events(w.s, 'mesaj.script_source_changed').map((e) => [e.actor, e.data])).toEqual([['organizator', { to: 'session' }]])
    expect(await scriptSourceOp(OWNER, w.deps, 'template')).toEqual({ ok: true })
    expect(scriptSourceOf(w.s)).toBe('template')
    expect(await scriptSourceOp(OWNER, w.deps, 'oricine')).toMatchObject({ ok: false, code: 'BAD_SCRIPT_SOURCE' })
    expect(events(w.s, 'mesaj.script_source_changed')).toHaveLength(2)
  })

  it('a role in read-only mode cannot move it', async () => {
    const w = world()
    setSwitch(w.s, 'read_only', true, 'owner', NOW)
    const deps: MesajDeps = { ...w.deps, run: async () => Promise.reject(new (await import('../../src/domain/ops/read-only')).ReadOnlyError()) }
    expect(await scriptSourceOp(organiser, deps, 'session')).toEqual({ ok: false, code: 'READ_ONLY', detail: '' })
  })

  it('a demo reset puts it back on the approved text', async () => {
    const w = world()
    await scriptSourceOp(organiser, w.deps, 'session')
    expect(scriptSourceOf(w.s)).toBe('session')
    resetDemoData(w.s, NOW)
    expect(scriptSourceOf(w.s)).toBe('template')
  })
})

describe('a purchase in session mode', () => {
  it('the clip waits for its words for 40 seconds: nothing is asked of the video service, the day is counted, the ticket says so', async () => {
    const w = await waiting()
    const job = jobOf(w.s, w.id)!
    expect(job).toMatchObject({ status: 'awaiting_script', purpose: 'buyer', barcode: w.b.barcode, script_by: null, video_id: null, script_deadline: later(SCRIPT_WAIT_MS).toISOString() })
    expect(SCRIPT_WAIT_MS).toBe(40_000)
    // the sample was the only call so far
    expect(w.h.calls.create).toHaveLength(1)
    expect(usedOn(w.s, dayOf(NOW))).toBe(2)
    expect(ticketMessage(w.s, w.b.barcode)).toMatchObject({ kind: 'clip', job: { status: 'awaiting_script', script_by: null } })
    expect(await statusOp(client(w.b.email), w.deps, w.id)).toMatchObject({ ok: true, clip: { status: 'awaiting_script', script_by: null, video_url: null } })
    expect(w.h.calls.create).toHaveLength(1)
    // asking again for the same ticket gives the same waiting job, not a second one
    expect(await buyerClipOp(client(w.b.email), w.deps, w.b.barcode)).toMatchObject({ ok: true, job: { id: w.id, status: 'awaiting_script' } })
    expect(usedOn(w.s, dayOf(NOW))).toBe(2)
  })

  it('the queue gives the session what it needs to write one sentence and nothing else about the buyer', async () => {
    const w = await waiting()
    const queue = await bridgeQueueOp(w.deps)
    expect(queue).toEqual([
      { id: w.id, artist: 'Andru', buyer_name: w.b.name, lang: 'ro', date_label: DATE, approved_text: `Salut, ${w.b.name}! Sunt Andru. Mulțumesc că ți-ai luat bilet. Te aștept pe ${DATE}. Ne vedem acolo!`, deadline: later(SCRIPT_WAIT_MS).toISOString() },
    ])
    const text = JSON.stringify(queue)
    expect(text).not.toContain(w.b.email)
    expect(text).not.toContain(w.b.barcode)
    expect(text).not.toContain('asset')
    // a deadline that passed is no longer offered
    w.deps.at = later(SCRIPT_WAIT_MS)
    expect(await bridgeQueueOp(w.deps)).toEqual([])
  })

  it('without the bridge key (missing, empty or too short to be a secret) the switch changes nothing: the approved text goes straight to the video service', async () => {
    const envs: MesajDeps['env'][] = [HEYGEN, { ...HEYGEN, SCENA_BRIDGE_KEY: '' }, { ...HEYGEN, SCENA_BRIDGE_KEY: '   ' }, { ...HEYGEN, SCENA_BRIDGE_KEY: 'scurta' }]
    for (const env of envs) {
      expect(bridgeConfigured(env)).toBe(false)
      const w = await inSessionMode(world(env))
      const b = buy(w.s)
      const r = await buyerClipOp(client(b.email), w.deps, b.barcode)
      expect(r).toMatchObject({ ok: true, job: { status: 'processing', script_by: 'template' } })
      expect(w.h.calls.create).toHaveLength(2)
      expect(await bridgeQueueOp(w.deps)).toEqual([])
    }
  })

  it('with the switch on the approved text, a key changes nothing either', async () => {
    const w = await approved()
    const b = buy(w.s)
    expect(await buyerClipOp(client(b.email), w.deps, b.barcode)).toMatchObject({ ok: true, job: { status: 'processing', script_by: 'template' } })
    expect(await bridgeQueueOp(w.deps)).toEqual([])
  })

  it('the sample and the clip prepared ahead keep the approved text and never wait', async () => {
    const w = await inSessionMode()
    const prepared = await prepareOp(organiser, w.deps, ANDRU, 'ro')
    expect(prepared).toMatchObject({ ok: true, job: { status: 'processing', prepared: true, script_by: 'template' } })
    const sample = await startSampleOp(artist(), w.deps, ANDRU, 'ro')
    expect(sample).toMatchObject({ ok: true, job: { status: 'processing', purpose: 'sample', script_by: 'template' } })
    expect(w.h.calls.create).toHaveLength(3)
    expect(await bridgeQueueOp(w.deps)).toEqual([])
  })

  it('the cap of the day and the owner’s switches hold at the purchase as on the road without the bridge', async () => {
    const capped = await inSessionMode(world({ ...WITH_KEY, HEYGEN_DAILY_CAP: '1' }))
    const b = buy(capped.s)
    expect(await buyerClipOp(client(b.email), capped.deps, b.barcode)).toEqual({ ok: false, code: 'CAP_REACHED', detail: '1' })
    expect(clipOfTicket(capped.s, b.barcode)).toBeNull()
    const off = await inSessionMode()
    setSwitch(off.s, 'ai_off', true, 'owner', NOW)
    const b2 = buy(off.s)
    expect(await buyerClipOp(client(b2.email), off.deps, b2.barcode)).toMatchObject({ ok: false, code: 'AI_OFF' })
    expect(clipOfTicket(off.s, b2.barcode)).toBeNull()
  })
})

describe('the script of the session', () => {
  it('a good script starts the video with those very words, and the job says who wrote them', async () => {
    const w = await waiting()
    const script = scriptFor(w.b.name)
    w.deps.at = later(5_000)
    expect(await bridgeSubmitOp(w.deps, w.id, `${script}\n`)).toEqual({ ok: true, id: w.id, status: 'processing' })
    expect(w.h.calls.create).toHaveLength(2)
    expect(w.h.calls.create[1]).toEqual({ asset_id: 'asset-1', script, idempotencyKey: w.id })
    expect(jobOf(w.s, w.id)).toMatchObject({ status: 'processing', script, script_by: 'session', video_id: 'video-2', queued_at: later(5_000).toISOString() })
    expect(events(w.s, 'mesaj.script_received').map((e) => [e.actor, e.data])).toEqual([['session', { job: w.id }]])
    // the record never holds the words
    expect(JSON.stringify(w.s.journal.all())).not.toContain(script)
    expect(usedOn(w.s, dayOf(NOW))).toBe(2)
    w.h.remote = ready()
    expect(await statusOp(client(w.b.email), w.deps, w.id)).toMatchObject({ ok: true, clip: { status: 'ready', script_by: 'session' } })
    expect(ticketMessage(w.s, w.b.barcode)).toMatchObject({ kind: 'clip', job: { status: 'ready', script_by: 'session', script } })
    expect(organiserView(w.s, 30, NOW).clips[0]).toMatchObject({ id: w.id, script_by: 'session', script })
  })

  it('a second script for the same clip is refused with the status the clip has now, and nothing is asked twice', async () => {
    const w = await waiting()
    expect((await bridgeSubmitOp(w.deps, w.id, scriptFor(w.b.name))).ok).toBe(true)
    expect(await bridgeSubmitOp(w.deps, w.id, scriptFor(w.b.name))).toEqual({ ok: false, kind: 'not_awaiting', status: 'processing' })
    expect(w.h.calls.create).toHaveLength(2)
    expect(events(w.s, 'mesaj.script_received')).toHaveLength(1)
  })

  it('a script that breaks a limit is refused with the reason and the clip keeps waiting, so a corrected one can follow', async () => {
    const w = await waiting()
    expect(await bridgeSubmitOp(w.deps, w.id, `Salut, ${w.b.name}! Intră pe exemplu.ro înainte de ${DATE}, te rog mult.`)).toEqual({ ok: false, kind: 'invalid', code: 'SCRIPT_URL' })
    expect(await bridgeSubmitOp(w.deps, w.id, scriptFor('Altcineva'))).toEqual({ ok: false, kind: 'invalid', code: 'SCRIPT_NO_NAME' })
    expect(jobOf(w.s, w.id)).toMatchObject({ status: 'awaiting_script', script_by: null })
    expect(w.h.calls.create).toHaveLength(1)
    expect((await bridgeSubmitOp(w.deps, w.id, scriptFor(w.b.name))).ok).toBe(true)
  })

  it('an id that is no buyer’s waiting clip is not found: an unknown one, and the sample', async () => {
    const w = await waiting()
    expect(await bridgeSubmitOp(w.deps, '00000000-0000-4000-8000-000000000000', scriptFor(w.b.name))).toEqual({ ok: false, kind: 'not_found' })
    const sample = organiserView(w.s, 30, NOW).artists[0].sample!
    expect(await bridgeSubmitOp(w.deps, sample.id, scriptFor(w.b.name))).toEqual({ ok: false, kind: 'not_found' })
  })

  it('the owner’s switches hold when the script arrives: model off and read-only refuse it and the clip keeps waiting', async () => {
    const w = await waiting()
    setSwitch(w.s, 'ai_off', true, 'owner', NOW)
    expect(await bridgeSubmitOp(w.deps, w.id, scriptFor(w.b.name))).toEqual({ ok: false, kind: 'refused', code: 'AI_OFF' })
    setSwitch(w.s, 'ai_off', false, 'owner', NOW)
    setSwitch(w.s, 'read_only', true, 'owner', NOW)
    expect(await bridgeSubmitOp(w.deps, w.id, scriptFor(w.b.name))).toEqual({ ok: false, kind: 'refused', code: 'READ_ONLY' })
    expect(jobOf(w.s, w.id)?.status).toBe('awaiting_script')
    expect(w.h.calls.create).toHaveLength(1)
    setSwitch(w.s, 'read_only', false, 'owner', NOW)
    expect((await bridgeSubmitOp(w.deps, w.id, scriptFor(w.b.name))).ok).toBe(true)
  })

  it('a consent withdrawn in between refuses the script', async () => {
    const w = await waiting()
    const { withdrawOp } = await import('../../src/lib/mesaj-artist-server')
    expect((await withdrawOp(artist(), w.deps, ANDRU)).ok).toBe(true)
    expect(await bridgeSubmitOp(w.deps, w.id, scriptFor(w.b.name))).toEqual({ ok: false, kind: 'refused', code: 'NO_CONSENT' })
    expect(w.h.calls.create).toHaveLength(1)
  })

  it('when the video service refuses, the job fails as on the road without the bridge and the day’s count goes back', async () => {
    const w = await waiting()
    w.h.created = { ok: false, kind: 'error', status: 400, code: 'invalid_parameter', message: 'no' }
    expect(await bridgeSubmitOp(w.deps, w.id, scriptFor(w.b.name))).toEqual({ ok: false, kind: 'service', code: 'HEYGEN_ERROR', detail: 'invalid_parameter: no', status: 'failed' })
    expect(jobOf(w.s, w.id)).toMatchObject({ status: 'failed', script_by: 'session' })
    expect(usedOn(w.s, dayOf(NOW))).toBe(1)
  })

  it('a script that comes after the deadline is refused; the approved text is what the buyer gets', async () => {
    const w = await waiting()
    w.deps.at = later(SCRIPT_WAIT_MS)
    expect(await bridgeSubmitOp(w.deps, w.id, scriptFor(w.b.name))).toEqual({ ok: false, kind: 'late', code: 'DEADLINE_PASSED' })
    expect(jobOf(w.s, w.id)?.status).toBe('awaiting_script')
    expect(w.h.calls.create).toHaveLength(1)
  })
})

describe('the fallback to the approved text', () => {
  it('before the deadline a poll changes nothing; after it the approved text is used once and the record says so', async () => {
    const w = await waiting()
    const approvedText = jobOf(w.s, w.id)!.script
    w.deps.at = later(SCRIPT_WAIT_MS - 1)
    expect(await statusOp(client(w.b.email), w.deps, w.id)).toMatchObject({ clip: { status: 'awaiting_script' } })
    expect(w.h.calls.create).toHaveLength(1)
    w.deps.at = later(SCRIPT_WAIT_MS)
    expect(await statusOp(client(w.b.email), w.deps, w.id)).toMatchObject({ ok: true, clip: { status: 'processing', script_by: 'template' } })
    expect(w.h.calls.create).toHaveLength(2)
    expect(w.h.calls.create[1]).toEqual({ asset_id: 'asset-1', script: approvedText, idempotencyKey: w.id })
    expect(jobOf(w.s, w.id)).toMatchObject({ status: 'processing', script: approvedText, script_by: 'template', queued_at: later(SCRIPT_WAIT_MS).toISOString() })
    expect(events(w.s, 'mesaj.script_fallback').map((e) => e.data)).toEqual([{ job: w.id }])
    expect(usedOn(w.s, dayOf(NOW))).toBe(2)
    // the session comes too late: the clip is no longer waiting
    expect(await bridgeSubmitOp(w.deps, w.id, scriptFor(w.b.name))).toEqual({ ok: false, kind: 'not_awaiting', status: 'processing' })
    await statusOp(client(w.b.email), w.deps, w.id)
    expect(w.h.calls.create).toHaveLength(2)
    expect(events(w.s, 'mesaj.script_fallback')).toHaveLength(1)
  })

  it('two polls at the same moment ask the video service once', async () => {
    const w = await waiting()
    w.deps.at = later(SCRIPT_WAIT_MS + 1_000)
    const both = await Promise.all([statusOp(client(w.b.email), w.deps, w.id), statusOp(organiser, w.deps, w.id), settleTicketOp(client(w.b.email), w.deps, w.b.barcode)])
    expect(both[0].ok && both[1].ok).toBe(true)
    expect(w.h.calls.create).toHaveLength(2)
    expect(events(w.s, 'mesaj.script_fallback')).toHaveLength(1)
    expect(jobOf(w.s, w.id)?.status).toBe('processing')
  })

  it('the page of the ticket does it too, before it is drawn; only who may see the ticket causes it', async () => {
    const w = await waiting()
    await settleTicketOp(client(w.b.email), w.deps, w.b.barcode)
    expect(jobOf(w.s, w.id)?.status).toBe('awaiting_script')
    w.deps.at = later(SCRIPT_WAIT_MS)
    await settleTicketOp(null, w.deps, w.b.barcode)
    await settleTicketOp(client('altcineva@example.test'), w.deps, w.b.barcode)
    await settleTicketOp(artist(), w.deps, w.b.barcode)
    expect(jobOf(w.s, w.id)?.status).toBe('awaiting_script')
    await settleTicketOp(client(w.b.email), w.deps, w.b.barcode)
    expect(jobOf(w.s, w.id)).toMatchObject({ status: 'processing', script_by: 'template' })
    expect(ticketMessage(w.s, w.b.barcode)).toMatchObject({ kind: 'clip', job: { status: 'processing', script_by: 'template' } })
    expect(w.h.calls.create).toHaveLength(2)
  })

  it('a start lost after the fallback is counted from the fallback, not from the purchase', async () => {
    const w = await waiting()
    // the page stayed closed for five minutes: the fallback happens now, and the job is not given up as lost on the spot
    w.deps.at = later(5 * 60_000)
    expect(await statusOp(client(w.b.email), w.deps, w.id)).toMatchObject({ clip: { status: 'processing' } })
    expect(START_LOST_MS).toBeLessThan(5 * 60_000)
  })

  it('with the model switch on at the deadline nothing is generated: the clip fails with that reason and the day’s count goes back', async () => {
    const w = await waiting()
    setSwitch(w.s, 'ai_off', true, 'owner', NOW)
    w.deps.at = later(SCRIPT_WAIT_MS)
    expect(await statusOp(client(w.b.email), w.deps, w.id)).toMatchObject({ ok: true, clip: { status: 'failed', failure: { code: 'AI_OFF' } } })
    expect(w.h.calls.create).toHaveLength(1)
    expect(usedOn(w.s, dayOf(NOW))).toBe(1)
    expect(events(w.s, 'mesaj.script_fallback').map((e) => e.data)).toEqual([{ job: w.id, refused: 'AI_OFF' }])
  })

  it('a role in read-only mode moves nothing: the clip still waits when the mode is lifted', async () => {
    const w = await waiting()
    setSwitch(w.s, 'read_only', true, 'owner', NOW)
    w.deps.at = later(SCRIPT_WAIT_MS)
    expect(await statusOp(client(w.b.email), w.deps, w.id)).toMatchObject({ ok: true, clip: { status: 'awaiting_script' } })
    expect(w.h.calls.create).toHaveLength(1)
    setSwitch(w.s, 'read_only', false, 'owner', NOW)
    expect(await statusOp(client(w.b.email), w.deps, w.id)).toMatchObject({ ok: true, clip: { status: 'processing', script_by: 'template' } })
  })
})

describe('the two bridge routes', () => {
  /** `auth` null: no Authorization header at all. */
  const get = (deps: MesajDeps, env: BridgeEnv, auth: string | null) => handleBridgeQueue(new Request('http://scena.test/api/punte/mesaj', { headers: auth === null ? {} : { Authorization: auth } }), deps, env)
  const post = (deps: MesajDeps, id: string, body: string, auth: string | null = `Bearer ${KEY}`, env: BridgeEnv = { SCENA_BRIDGE_KEY: KEY }) =>
    handleBridgeSubmit(new Request(`http://scena.test/api/punte/mesaj/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(auth === null ? {} : { Authorization: auth }) }, body }), deps, env, id)

  it('with no key configured they do not exist, whatever is sent', async () => {
    const w = await waiting()
    const envs: BridgeEnv[] = [{}, { SCENA_BRIDGE_KEY: '' }, { SCENA_BRIDGE_KEY: 'scurta' }]
    for (const env of envs) {
      expect((await get(w.deps, env, `Bearer ${KEY}`)).status).toBe(404)
      expect((await get(w.deps, env, null)).status).toBe(404)
      expect((await post(w.deps, w.id, JSON.stringify({ script: scriptFor(w.b.name) }), `Bearer ${KEY}`, env)).status).toBe(404)
      expect((await post(w.deps, w.id, JSON.stringify({ script: scriptFor(w.b.name) }), 'Bearer scurta', env)).status).toBe(404)
    }
    expect(jobOf(w.s, w.id)?.status).toBe('awaiting_script')
  })

  it('a missing header, another scheme, a wrong key, a key with something around it: 401, and nothing is read or changed', async () => {
    const w = await waiting()
    const env = { SCENA_BRIDGE_KEY: KEY }
    for (const auth of [null, '', KEY, `Basic ${KEY}`, `bearer ${KEY}`, 'Bearer ', 'Bearer alta-cheie-de-proba-0002', `Bearer ${KEY}x`, `Bearer ${KEY.slice(0, -1)}`, `Bearer  ${KEY}`]) {
      const res = await get(w.deps, env, auth)
      expect([res.status, await res.json()], String(auth)).toEqual([401, { ok: false, code: 'NEAUTORIZAT' }])
      expect((await post(w.deps, w.id, JSON.stringify({ script: scriptFor(w.b.name) }), auth)).status, String(auth)).toBe(401)
    }
    expect(jobOf(w.s, w.id)?.status).toBe('awaiting_script')
    expect(await bridgeAuth(`Bearer ${KEY}`, env)).toBe('ok')
    expect(await bridgeAuth(`Bearer ${KEY}`, {})).toBe('off')
  })

  it('the queue answers with the key alone (no cookie), is never cached, and has the documented shape', async () => {
    const w = await waiting()
    const res = await get(w.deps, { SCENA_BRIDGE_KEY: KEY }, `Bearer ${KEY}`)
    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toBe('no-store')
    const body = (await res.json()) as { jobs: Record<string, unknown>[] }
    expect(body.jobs).toHaveLength(1)
    expect(Object.keys(body.jobs[0]).sort()).toEqual(['approved_text', 'artist', 'buyer_name', 'date_label', 'deadline', 'id', 'lang'])
    expect(body.jobs[0]).toMatchObject({ id: w.id, buyer_name: w.b.name, lang: 'ro', date_label: DATE })
  })

  it('a script is taken once (200), a second is 409 with the status, a bad one is 422 with the reason, an unknown clip is 404', async () => {
    const w = await waiting()
    const bad = await post(w.deps, w.id, JSON.stringify({ script: `${scriptFor(w.b.name)} @andru` }))
    expect([bad.status, await bad.json()]).toEqual([422, { ok: false, code: 'SCRIPT_AT', status: 'awaiting_script' }])
    for (const body of ['{}', JSON.stringify({ script: 7 }), JSON.stringify([scriptFor(w.b.name)]), 'null']) expect((await post(w.deps, w.id, body)).status, body).toBe(422)
    expect((await post(w.deps, w.id, 'nu e json')).status).toBe(400)
    expect((await post(w.deps, w.id, JSON.stringify({ script: 'a'.repeat(9_000) }))).status).toBe(413)
    expect((await post(w.deps, '00000000-0000-4000-8000-000000000000', JSON.stringify({ script: scriptFor(w.b.name) }))).status).toBe(404)
    expect((await post(w.deps, '..', JSON.stringify({ script: scriptFor(w.b.name) }))).status).toBe(404)
    expect(w.h.calls.create).toHaveLength(1)
    const ok = await post(w.deps, w.id, JSON.stringify({ script: scriptFor(w.b.name) }))
    expect([ok.status, await ok.json()]).toEqual([200, { ok: true, id: w.id, status: 'processing' }])
    expect(ok.headers.get('Cache-Control')).toBe('no-store')
    const again = await post(w.deps, w.id, JSON.stringify({ script: scriptFor(w.b.name) }))
    expect([again.status, await again.json()]).toEqual([409, { ok: false, code: 'NOT_AWAITING', status: 'processing' }])
    expect(w.h.calls.create).toHaveLength(2)
  })

  it('the switches, the deadline and the video service each have their answer', async () => {
    const w = await waiting()
    const body = JSON.stringify({ script: scriptFor(w.b.name) })
    setSwitch(w.s, 'ai_off', true, 'owner', NOW)
    expect([(await post(w.deps, w.id, body)).status]).toEqual([423])
    setSwitch(w.s, 'ai_off', false, 'owner', NOW)
    w.deps.at = later(SCRIPT_WAIT_MS)
    const late = await post(w.deps, w.id, body)
    expect([late.status, await late.json()]).toEqual([409, { ok: false, code: 'DEADLINE_PASSED', status: 'awaiting_script' }])
    w.deps.at = NOW
    w.h.created = { ok: false, kind: 'error', status: 0, code: 'unreachable', message: 'HeyGen nu a putut fi contactat.' }
    const down = await post(w.deps, w.id, body)
    expect([down.status, await down.json()]).toMatchObject([502, { ok: false, code: 'HEYGEN_ERROR', status: 'failed' }])
  })
})

describe('the gate lets the two bridge routes through, and nothing around them', () => {
  const env = { NODE_ENV: 'production', SCENA_PASSWORD: 'parola-de-test', SCENA_SESSION_SECRET: 'un-secret-lung-de-proba' }
  const decide = (pathname: string, e: Record<string, string> = env) => decideGate({ pathname, cookie: undefined, env: e, now: NOW })

  it('the queue and one clip’s script are reached with no cookie at all', async () => {
    for (const p of ['/api/punte/mesaj', '/api/punte/mesaj/3f0c8a5e-0000-4000-8000-000000000000']) {
      expect(isBridgePath(p), p).toBe(true)
      expect(isExemptPath(p), p).toBe(true)
      expect(await decide(p), p).toEqual({ action: 'allow' })
    }
  })

  it('every other path stays behind the password: neighbours, deeper paths, encoded and dotted segments, the rest of /api', async () => {
    for (const p of ['/api/punte', '/api/punte/', '/api/punte/altceva', '/api/punte/mesaj/', '/api/punte/mesaj/a/b', '/api/punte/mesajx', '/api/punte/mesaj/..', '/api/punte/mesaj/..%2Fgraphql', '/api/punte/mesaj/%2e%2e', '/api/punte/mesaj/a;b', '/api/punte/mesaj/a b', '/API/punte/mesaj', '/api/mesaj-artist/status', '/api/graphql', '/punte/mesaj', '/x/api/punte/mesaj', '/consola/mesaj-artist']) {
      expect(isBridgePath(p), p).toBe(false)
      expect(isExemptPath(p), p).toBe(false)
      expect((await decide(p)).action, p).not.toBe('allow')
    }
    expect(await decide('/api/punte/altceva')).toEqual({ action: 'unauthorized' })
  })

  it('a site that is not configured serves nothing, the bridge included', async () => {
    expect(await decide('/api/punte/mesaj', { NODE_ENV: 'production' })).toEqual({ action: 'unavailable' })
  })
})
