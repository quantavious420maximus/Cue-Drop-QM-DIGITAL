import { describe, expect, it } from 'vitest'
import { buyDemoTicket, peekDemoBuyer } from '../../src/domain/acces/demo-client'
import { isSelectableArtist, MESSAGE_ARTISTS } from '../../src/domain/mesaj-artist/artists'
import { CONSENT_TEXT, CONSENT_VERSION } from '../../src/domain/mesaj-artist/consent'
import { eventOfDemoTicket, eventOfTicket } from '../../src/domain/mesaj-artist/event'
import { beginBuyerClip, beginPrepared, beginSample, decide, expireLostStart, gateOf, giveConsent, jobProgress, jobRefused, jobStarted, mayPlay, recordPick, sampleScript, saveTexts, setPortrait, START_LOST_MS, validatePick, withdrawConsent } from '../../src/domain/mesaj-artist/rules'
import { dayOf, isApproved, jobOf, profileOf, stateOf, usedOn } from '../../src/domain/mesaj-artist/state'
import { DEFAULT_TEXTS, fillText, firstNameOf, SAMPLE_NAME, TEXT_MAX, validateText } from '../../src/domain/mesaj-artist/template'
import type { ClipJob } from '../../src/domain/mesaj-artist/types'
import { organiserView, ticketMessage } from '../../src/domain/mesaj-artist/views'
import { previewReset, resetDemoData } from '../../src/domain/reset'
import type { Store } from '../../src/domain/store'
import { fullStore } from '../integration/helpers'
import { ANDRU, CTX, later, NOW } from './helpers'

const must = <T>(r: { ok: true; value: T } | { ok: false; errors: { code: string }[] }): T => {
  if (!r.ok) throw new Error(r.errors[0].code)
  return r.value
}
const code = (r: { ok: boolean; errors?: { code: string }[] }): string | null => (r.ok ? null : (r.errors?.[0].code ?? '?'))

/** Andru with a consent and a portrait: ready for a sample. */
function consented(): Store {
  const s = fullStore()
  must(giveConsent(s, ANDRU, { version: CONSENT_VERSION, lang: 'ro' }, 'artist:andru', NOW))
  must(setPortrait(s, ANDRU, 'asset-1', 'artist:andru', NOW))
  return s
}

/** A sample asked for, taken by the service and finished. */
function sampled(s: Store = consented()): { s: Store; sample: ClipJob } {
  const sample = must(beginSample(s, ANDRU, 'ro', CTX, 'artist:andru', NOW))
  jobStarted(s, sample.id, 'video-sample', NOW)
  jobProgress(s, sample.id, { status: 'ready' }, NOW)
  return { s, sample: jobOf(s, sample.id) as ClipJob }
}

function approved(): Store {
  const { s } = sampled()
  must(decide(s, ANDRU, { approve: true }, 'organizator', NOW))
  return s
}

/** A demo buyer with a ticket and Andru chosen. */
function bought(s: Store, lang: 'ro' | 'en' = 'ro'): { barcode: string; email: string; name: string } {
  const p = must(buyDemoTicket(s, NOW))
  must(recordPick(s, { barcode: p.barcode, artist: ANDRU, lang }, NOW))
  return { barcode: p.barcode, email: p.buyer.email, name: p.buyer.name }
}

describe('the list of artists', () => {
  it('has one artist who can be chosen, the demo one; the other name is listed closed', () => {
    expect(MESSAGE_ARTISTS.filter((a) => a.status === 'demo').map((a) => a.name)).toEqual(['Andru'])
    expect(MESSAGE_ARTISTS.find((a) => a.slug === 'playboi-carti')?.status).toBe('awaiting_consent')
    expect(isSelectableArtist('andru')).toBe(true)
    expect(isSelectableArtist('playboi-carti')).toBe(false)
    expect(isSelectableArtist('altcineva')).toBe(false)
  })
  it('refuses a missing choice and a choice of an artist who cannot be chosen', () => {
    expect(code(validatePick(null))).toBe('ARTIST_REQUIRED')
    expect(code(validatePick(''))).toBe('ARTIST_REQUIRED')
    expect(code(validatePick('playboi-carti'))).toBe('ARTIST_NOT_AVAILABLE')
    expect(validatePick('andru')).toEqual({ ok: true, value: 'andru' })
  })
  it('gives no profile, consent or generation to an artist who waits for consent', () => {
    const s = fullStore()
    expect(code(giveConsent(s, 'playboi-carti', { version: CONSENT_VERSION, lang: 'ro' }, 'owner', NOW))).toBe('ARTIST_NOT_AVAILABLE')
    expect(code(setPortrait(s, 'playboi-carti', 'x', 'owner', NOW))).toBe('ARTIST_NOT_AVAILABLE')
    expect(code(beginSample(s, 'playboi-carti', 'ro', CTX, 'owner', NOW))).toBe('ARTIST_NOT_AVAILABLE')
    expect(s.mesajArtist.size).toBe(0)
  })
})

describe('the text and its placeholders', () => {
  it('the default texts are valid in both languages, say the name and the date, and leave the event label out (the demo programme is called „Program de test”)', () => {
    for (const lang of ['ro', 'en'] as const) {
      expect(validateText(DEFAULT_TEXTS[lang]).ok).toBe(true)
      for (const p of ['{nume}', '{data}']) expect(DEFAULT_TEXTS[lang]).toContain(p)
      expect(DEFAULT_TEXTS[lang]).not.toContain('{eveniment}')
      expect(DEFAULT_TEXTS[lang]).not.toMatch(/[—–]/)
    }
  })
  it('refuses a text that is too short, too long, without the name, or with an unknown placeholder', () => {
    expect(code(validateText('Salut {nume}'))).toBe('TEXT_TOO_SHORT')
    expect(code(validateText(`Salut {nume} ${'a'.repeat(TEXT_MAX)}`))).toBe('TEXT_TOO_LONG')
    expect(code(validateText('Salut! Te aștept la {eveniment} pe {data}.'))).toBe('TEXT_NO_NAME')
    expect(code(validateText('Salut {name}! Te aștept la eveniment.'))).toBe('TEXT_BAD_PLACEHOLDER')
    expect(code(validateText('Salut {nume}! Te aștept la {eveniment.'))).toBe('TEXT_BAD_PLACEHOLDER')
    expect(code(validateText(42))).toBe('TEXT_TOO_SHORT')
  })
  it('fills the three places and nothing else: the rest of the text stays word for word', () => {
    const out = fillText('Salut, {nume}! Vino la {eveniment} pe {data}. Salut, {nume}!', { nume: 'Ana', eveniment: 'Festival', data: '8 iulie 2027' })
    expect(out).toBe('Salut, Ana! Vino la Festival pe 8 iulie 2027. Salut, Ana!')
  })
  it('a value cannot bring a placeholder of its own', () => {
    expect(fillText('Salut, {nume}! Ne vedem pe {data}.', { nume: '{data}', eveniment: 'x', data: 'ZIUA' })).toBe('Salut, data! Ne vedem pe ZIUA.')
  })
  it('takes the first name out of a display name and drops what is not a letter', () => {
    expect(firstNameOf('Andrei Popa')).toBe('Andrei')
    expect(firstNameOf('  Ana-Maria   Ionescu')).toBe('Ana-Maria')
    expect(firstNameOf('Ștefan <b>')).toBe('Ștefan')
    expect(firstNameOf('123 456')).toBe('')
  })
})

describe('the consent', () => {
  it('records who agreed, when, and the exact text of the version on the screen', () => {
    const s = fullStore()
    const p = must(giveConsent(s, ANDRU, { version: CONSENT_VERSION, lang: 'en' }, 'artist:andru', NOW))
    expect(p.consent).toEqual({ by: 'artist:andru', at: NOW.toISOString(), version: CONSENT_VERSION, text: CONSENT_TEXT.en })
    expect(CONSENT_TEXT.ro).toContain('portretul și vocea mea')
    expect(CONSENT_TEXT.ro).toContain('Mesaj generat cu AI, cu acordul artistului')
  })
  it('refuses a consent to another version of the text', () => {
    const s = fullStore()
    expect(code(giveConsent(s, ANDRU, { version: 'veche', lang: 'ro' }, 'artist:andru', NOW))).toBe('CONSENT_STALE')
    expect(profileOf(s, ANDRU)?.consent).toBeNull()
  })
  it('without a recorded consent no portrait is kept and no sample is started', () => {
    const s = fullStore()
    expect(code(setPortrait(s, ANDRU, 'asset-1', 'artist:andru', NOW))).toBe('NO_CONSENT')
    expect(code(beginSample(s, ANDRU, 'ro', CTX, 'artist:andru', NOW))).toBe('NO_CONSENT')
    expect(usedOn(s, dayOf(NOW))).toBe(0)
  })
  it('withdrawing drops the portrait, the sample and the decision, and stops every clip from being played', () => {
    const s = approved()
    const { barcode } = bought(s)
    const clip = must(beginBuyerClip(s, barcode, CTX, 'client', NOW)).job
    jobStarted(s, clip.id, 'video-b', NOW)
    jobProgress(s, clip.id, { status: 'ready' }, NOW)
    expect(mayPlay(s, jobOf(s, clip.id) as ClipJob)).toBe(true)
    must(withdrawConsent(s, ANDRU, 'artist:andru', later(1000)))
    const p = profileOf(s, ANDRU)
    expect([p?.consent, p?.portrait, p?.sample_id, p?.decision]).toEqual([null, null, null, null])
    expect(mayPlay(s, jobOf(s, clip.id) as ClipJob)).toBe(false)
    expect(ticketMessage(s, barcode).kind).toBe('withdrawn')
    const { barcode: second } = bought(s)
    expect(code(beginBuyerClip(s, second, CTX, 'client', later(2000)))).toBe('NO_CONSENT')
  })
})

describe('the sample and the states of a profile', () => {
  it('walks no_consent, no_portrait, no_sample, sample_running, awaiting_approval, approved', () => {
    const s = fullStore()
    const state = () => stateOf(s, profileOf(s, ANDRU)!)
    expect(state()).toBe('no_consent')
    must(giveConsent(s, ANDRU, { version: CONSENT_VERSION, lang: 'ro' }, 'artist:andru', NOW))
    expect(state()).toBe('no_portrait')
    must(setPortrait(s, ANDRU, 'asset-1', 'artist:andru', NOW))
    expect(state()).toBe('no_sample')
    const sample = must(beginSample(s, ANDRU, 'ro', CTX, 'artist:andru', NOW))
    expect(sample).toMatchObject({ status: 'queued', video_id: null, purpose: 'sample', voice_id: 'voice-test', asset_id: 'asset-1' })
    expect(state()).toBe('sample_running')
    expect(jobStarted(s, sample.id, 'video-1', NOW)).toMatchObject({ status: 'processing', video_id: 'video-1' })
    expect(state()).toBe('sample_running')
    jobProgress(s, sample.id, { status: 'processing' }, NOW)
    expect(jobOf(s, sample.id)?.status).toBe('processing')
    jobProgress(s, sample.id, { status: 'ready' }, later(73_000))
    expect(jobOf(s, sample.id)).toMatchObject({ status: 'ready', ready_at: later(73_000).toISOString() })
    expect(state()).toBe('awaiting_approval')
    must(decide(s, ANDRU, { approve: true }, 'organizator', NOW))
    expect(state()).toBe('approved')
  })
  it('the sample speaks the saved text with the sample name and the event and date of the store', () => {
    const s = consented()
    const event = eventOfDemoTicket(s)!
    expect(event.day).toBe('2027-07-08')
    const sample = must(beginSample(s, ANDRU, 'ro', CTX, 'artist:andru', NOW))
    expect(sample.script).toBe(fillText(DEFAULT_TEXTS.ro, { nume: SAMPLE_NAME, eveniment: event.name, data: '8 iulie 2027' }))
    expect(sample.script).toBe(sampleScript(s, DEFAULT_TEXTS.ro, 'ro'))
    expect(sample.script).not.toMatch(/[{}]/)
  })
  it('a job that is ready or failed never moves again', () => {
    const { s, sample } = sampled()
    jobProgress(s, sample.id, { status: 'failed', failure: { code: 'x', message: 'y' } }, NOW)
    jobStarted(s, sample.id, 'other', NOW)
    expect(jobOf(s, sample.id)).toMatchObject({ status: 'ready', video_id: 'video-sample', failure: null })
  })
  it('a failed sample shows as failed and a new one can be asked for; a running one cannot be doubled', () => {
    const s = consented()
    const first = must(beginSample(s, ANDRU, 'ro', CTX, 'artist:andru', NOW))
    expect(code(beginSample(s, ANDRU, 'ro', CTX, 'artist:andru', NOW))).toBe('SAMPLE_RUNNING')
    jobStarted(s, first.id, 'video-1', NOW)
    jobProgress(s, first.id, { status: 'failed', failure: { code: 'face_not_found', message: 'No face.' } }, NOW)
    expect(stateOf(s, profileOf(s, ANDRU)!)).toBe('sample_failed')
    expect(jobOf(s, first.id)?.failure).toEqual({ code: 'face_not_found', message: 'No face.' })
    expect(beginSample(s, ANDRU, 'ro', CTX, 'artist:andru', NOW).ok).toBe(true)
  })
  it('a queued job whose start was lost is given up after two minutes, not before', () => {
    const s = consented()
    const job = must(beginSample(s, ANDRU, 'ro', CTX, 'artist:andru', NOW))
    expect(expireLostStart(s, job.id, later(START_LOST_MS - 1))?.status).toBe('queued')
    expect(expireLostStart(s, job.id, later(START_LOST_MS))).toMatchObject({ status: 'failed', failure: { code: 'START_LOST' } })
  })
  it('a changed text or a new portrait drops the sample and the approval; the same text changes nothing', () => {
    const s = approved()
    must(saveTexts(s, ANDRU, { ...DEFAULT_TEXTS }, 'artist:andru', NOW))
    expect(isApproved(s, ANDRU)).toBe(true)
    must(saveTexts(s, ANDRU, { ro: 'Bună, {nume}! Abia aștept să te văd la {eveniment}.', en: DEFAULT_TEXTS.en }, 'artist:andru', NOW))
    expect(profileOf(s, ANDRU)).toMatchObject({ sample_id: null, decision: null })
    expect(isApproved(s, ANDRU)).toBe(false)
    const again = approved()
    must(setPortrait(again, ANDRU, 'asset-2', 'artist:andru', NOW))
    expect(profileOf(again, ANDRU)).toMatchObject({ sample_id: null, decision: null })
  })
  it('an invalid text is refused and the stored one stays', () => {
    const s = consented()
    expect(code(saveTexts(s, ANDRU, { ro: 'Salut {name}, ne vedem la eveniment!', en: DEFAULT_TEXTS.en }, 'artist:andru', NOW))).toBe('TEXT_BAD_PLACEHOLDER')
    expect(profileOf(s, ANDRU)?.texts).toEqual(DEFAULT_TEXTS)
  })
})

describe("the organiser's decision", () => {
  it('cannot be taken without a consent or without a ready sample', () => {
    const s = fullStore()
    expect(code(decide(s, ANDRU, { approve: true }, 'organizator', NOW))).toBe('NO_CONSENT')
    const c = consented()
    expect(code(decide(c, ANDRU, { approve: true }, 'organizator', NOW))).toBe('NO_SAMPLE')
    const running = must(beginSample(c, ANDRU, 'ro', CTX, 'artist:andru', NOW))
    jobStarted(c, running.id, 'v', NOW)
    expect(code(decide(c, ANDRU, { approve: true }, 'organizator', NOW))).toBe('NO_SAMPLE')
  })
  it('a rejection needs its reason and keeps it with who and when', () => {
    const { s } = sampled()
    expect(code(decide(s, ANDRU, { approve: false }, 'organizator', NOW))).toBe('REASON_REQUIRED')
    expect(code(decide(s, ANDRU, { approve: false, reason: '   ' }, 'organizator', NOW))).toBe('REASON_REQUIRED')
    const p = must(decide(s, ANDRU, { approve: false, reason: ' Textul e prea lung. ' }, 'organizator', NOW))
    expect(p.decision).toEqual({ status: 'rejected', by: 'organizator', at: NOW.toISOString(), reason: 'Textul e prea lung.' })
    expect(stateOf(s, p)).toBe('rejected')
    expect(isApproved(s, ANDRU)).toBe(false)
  })
  it('approving records who and when and never touches the text', () => {
    const { s } = sampled()
    const before = profileOf(s, ANDRU)!.texts
    const p = must(decide(s, ANDRU, { approve: true, reason: 'ignored' }, 'owner', NOW))
    expect(p.decision).toEqual({ status: 'approved', by: 'owner', at: NOW.toISOString(), reason: null })
    expect(p.texts).toEqual(before)
  })
})

describe("a buyer's clip", () => {
  it('is not made before the approval: the choice is kept and the ticket says the message comes later', () => {
    const { s } = sampled()
    const { barcode } = bought(s)
    expect(code(beginBuyerClip(s, barcode, CTX, 'client', NOW))).toBe('NOT_APPROVED')
    expect(ticketMessage(s, barcode)).toEqual({ kind: 'awaiting', artist_name: 'Andru', can_start: false })
    expect(usedOn(s, dayOf(NOW))).toBe(1) // the sample only
    must(decide(s, ANDRU, { approve: true }, 'organizator', NOW))
    expect(ticketMessage(s, barcode)).toMatchObject({ kind: 'awaiting', can_start: true })
  })
  it('speaks the approved text with the first name of the buyer and the event and date of the ticket', () => {
    const s = approved()
    const { barcode, name } = bought(s, 'en')
    const event = eventOfTicket(s, barcode)!
    const { job, fresh } = must(beginBuyerClip(s, barcode, CTX, 'client', NOW))
    expect(fresh).toBe(true)
    expect(job.script).toBe(fillText(DEFAULT_TEXTS.en, { nume: name.split(' ')[0], eveniment: event.name, data: '8 July 2027' }))
    expect(job).toMatchObject({ purpose: 'buyer', barcode, lang: 'en', prepared: false, status: 'queued', first_name: name.split(' ')[0] })
    expect(ticketMessage(s, barcode)).toMatchObject({ kind: 'clip', job: { status: 'queued', prepared: false } })
  })
  it('one clip for one ticket: asking again gives the same job and uses nothing', () => {
    const s = approved()
    const { barcode } = bought(s)
    const first = must(beginBuyerClip(s, barcode, CTX, 'client', NOW))
    const used = usedOn(s, dayOf(NOW))
    const second = must(beginBuyerClip(s, barcode, CTX, 'client', NOW))
    expect(second).toMatchObject({ fresh: false, job: { id: first.job.id } })
    expect(usedOn(s, dayOf(NOW))).toBe(used)
  })
  it('a ticket with no artist chosen gets nothing', () => {
    const s = approved()
    const p = must(buyDemoTicket(s, NOW))
    expect(code(beginBuyerClip(s, p.barcode, CTX, 'client', NOW))).toBe('NO_PICK')
    expect(ticketMessage(s, p.barcode)).toEqual({ kind: 'none' })
  })
  it('a clip that failed is not asked for a second time by itself', () => {
    const s = approved()
    const { barcode } = bought(s)
    const { job } = must(beginBuyerClip(s, barcode, CTX, 'client', NOW))
    jobRefused(s, job.id, { code: 'invalid_parameter', message: 'no face' }, NOW)
    expect(code(beginBuyerClip(s, barcode, CTX, 'client', NOW))).toBe('ALREADY_FAILED')
    expect(ticketMessage(s, barcode)).toMatchObject({ kind: 'clip', job: { status: 'failed' } })
  })
  it('plays only while the approval stands', () => {
    const s = approved()
    const { barcode } = bought(s)
    const { job } = must(beginBuyerClip(s, barcode, CTX, 'client', NOW))
    expect(mayPlay(s, job)).toBe(false) // queued
    jobStarted(s, job.id, 'v', NOW)
    jobProgress(s, job.id, { status: 'ready' }, NOW)
    expect(mayPlay(s, jobOf(s, job.id)!)).toBe(true)
    must(decide(s, ANDRU, { approve: false, reason: 'Nu acum.' }, 'organizator', NOW))
    expect(mayPlay(s, jobOf(s, job.id)!)).toBe(false)
  })
})

describe('the clip prepared ahead for the demo buyer', () => {
  it('the name of the next demo buyer is known before the purchase and is the one the purchase gives', () => {
    const s = fullStore()
    const peeked = peekDemoBuyer(s)
    expect(peekDemoBuyer(s)).toEqual(peeked) // reading does not move the counter
    expect(must(buyDemoTicket(s, NOW)).buyer).toEqual(peeked)
    expect(peekDemoBuyer(s)).not.toEqual(peeked)
  })
  it('needs the approval, is made for that name, and is the clip that buyer finds on the ticket, marked as prepared', () => {
    const { s } = sampled()
    expect(code(beginPrepared(s, ANDRU, 'ro', CTX, 'organizator', NOW))).toBe('NOT_APPROVED')
    must(decide(s, ANDRU, { approve: true }, 'organizator', NOW))
    const next = peekDemoBuyer(s)
    const { job, fresh } = must(beginPrepared(s, ANDRU, 'ro', CTX, 'organizator', NOW))
    expect(fresh).toBe(true)
    expect(job).toMatchObject({ prepared: true, barcode: null, buyer_email: next.email, first_name: next.name.split(' ')[0] })
    expect(job.script).toContain(next.name.split(' ')[0])
    expect(must(beginPrepared(s, ANDRU, 'ro', CTX, 'organizator', NOW))).toMatchObject({ fresh: false, job: { id: job.id } })
    expect(organiserView(s, 30, NOW).next_buyer).toMatchObject({ first_name: next.name.split(' ')[0], prepared: { id: job.id } })
    const used = usedOn(s, dayOf(NOW))
    const { barcode, email } = bought(s)
    expect(email).toBe(next.email)
    const got = must(beginBuyerClip(s, barcode, CTX, 'client', NOW))
    expect(got).toMatchObject({ fresh: false, job: { id: job.id, barcode, prepared: true } })
    expect(usedOn(s, dayOf(NOW))).toBe(used)
    expect(ticketMessage(s, barcode)).toMatchObject({ kind: 'clip', job: { prepared: true } })
  })
  it('is never given to a buyer with another name', () => {
    const s = approved()
    const { job } = must(beginPrepared(s, ANDRU, 'ro', CTX, 'organizator', NOW))
    must(buyDemoTicket(s, NOW)) // somebody else buys in between, without choosing through this path
    const { barcode } = bought(s)
    const got = must(beginBuyerClip(s, barcode, CTX, 'client', NOW))
    expect(got.fresh).toBe(true)
    expect(got.job.id).not.toBe(job.id)
    expect(jobOf(s, job.id)?.barcode).toBeNull()
  })
})

describe('the money guard', () => {
  it('counts every generation of the day and refuses the one past the cap', () => {
    const s = approved() // one sample used
    const ctx = { ...CTX, cap: 3 }
    expect(usedOn(s, dayOf(NOW))).toBe(1)
    for (let i = 0; i < 2; i++) expect(beginBuyerClip(s, bought(s).barcode, ctx, 'client', NOW).ok).toBe(true)
    expect(usedOn(s, dayOf(NOW))).toBe(3)
    const r = beginBuyerClip(s, bought(s).barcode, ctx, 'client', NOW)
    expect(code(r)).toBe('CAP_REACHED')
    expect(usedOn(s, dayOf(NOW))).toBe(3)
    expect(code(beginPrepared(s, ANDRU, 'ro', ctx, 'organizator', NOW))).toBe('CAP_REACHED')
  })
  it('the cap is per day: the next day starts from zero', () => {
    const s = approved()
    const ctx = { ...CTX, cap: 1 }
    expect(code(beginBuyerClip(s, bought(s).barcode, ctx, 'client', NOW))).toBe('CAP_REACHED')
    const tomorrow = later(24 * 60 * 60 * 1000)
    expect(usedOn(s, dayOf(tomorrow))).toBe(0)
    expect(beginBuyerClip(s, bought(s).barcode, ctx, 'client', tomorrow).ok).toBe(true)
  })
  it('a job the service refused before it started gives its place back', () => {
    const s = consented()
    const job = must(beginSample(s, ANDRU, 'ro', CTX, 'artist:andru', NOW))
    expect(usedOn(s, dayOf(NOW))).toBe(1)
    expect(jobRefused(s, job.id, { code: 'unauthorized', message: 'bad key' }, NOW)).toMatchObject({ status: 'failed', failure: { code: 'unauthorized' } })
    expect(usedOn(s, dayOf(NOW))).toBe(0)
  })
  it('respects the switches and the connection, in that order, and spends nothing when refused', () => {
    const s = consented()
    expect(code(gateOf(s, { ...CTX, ai_off: true, read_only: true, service: { connected: false, missing: ['HEYGEN_API_KEY'] } }, NOW))).toBe('AI_OFF')
    expect(code(gateOf(s, { ...CTX, read_only: true }, NOW))).toBe('READ_ONLY')
    expect(code(gateOf(s, { ...CTX, service: { connected: false, missing: ['HEYGEN_API_KEY', 'HEYGEN_VOICE_ID'] } }, NOW))).toBe('NOT_CONNECTED')
    expect(code(gateOf(s, { ...CTX, cap: 0 }, NOW))).toBe('CAP_REACHED')
    for (const ctx of [{ ...CTX, ai_off: true }, { ...CTX, read_only: true }, { ...CTX, service: { connected: false as const, missing: ['HEYGEN_API_KEY'] } }]) expect(beginSample(s, ANDRU, 'ro', ctx, 'artist:andru', NOW).ok).toBe(false)
    expect(usedOn(s, dayOf(NOW))).toBe(0)
    expect(profileOf(s, ANDRU)?.sample_id).toBeNull()
  })
})

describe('what is kept in the store', () => {
  it('holds ids only: no image bytes and no playback address anywhere', () => {
    const s = approved()
    const { barcode } = bought(s)
    const { job } = must(beginBuyerClip(s, barcode, CTX, 'client', NOW))
    jobStarted(s, job.id, 'video-b', NOW)
    jobProgress(s, job.id, { status: 'ready' }, NOW)
    const all = JSON.stringify([...s.mesajArtist.entries()])
    expect(all).not.toMatch(/https?:\/\//)
    expect(all).not.toMatch(/video_url|thumbnail|base64|data:image/)
    expect(all).toContain('asset-1')
    expect(all).toContain('video-b')
  })
  it('a fresh start has nothing of it and a reset takes all of it away', () => {
    const s = approved()
    bought(s)
    expect(s.mesajArtist.size).toBeGreaterThan(0)
    expect(previewReset(s, NOW).rows.some((r) => r.group === 'studio')).toBe(true)
    resetDemoData(s, NOW)
    expect(s.mesajArtist.size).toBe(0)
    expect(stateOf(s, profileOf(s, ANDRU)!)).toBe('no_consent')
    expect(previewReset(fullStore(), NOW).rows.some((r) => r.group === 'other')).toBe(false)
  })
})
