import { describe, expect, it } from 'vitest'
import { buyDemoTicket } from '../../src/domain/acces/demo-client'
import { showEvent } from '../../src/domain/live/format'
import { CONSENT_VERSION } from '../../src/domain/mesaj-artist/consent'
import { beginBuyerClip, beginPrepared, beginSample, decide, giveConsent, jobProgress, jobStarted, recordPick, saveVoiceSample, setDestinations, setPortrait, toggleDestination, withdrawConsent } from '../../src/domain/mesaj-artist/rules'
import { destinationsOf, isApproved, isForBuyers, jobOf, profileOf, voiceOf } from '../../src/domain/mesaj-artist/state'
import { DEFAULT_DESTINATIONS, DESTINATIONS, VOICE_MAX_BYTES, VOICE_MAX_SECONDS, type ClipJob } from '../../src/domain/mesaj-artist/types'
import { artistCardView, organiserView, pitchMessageFacts, ticketMessage } from '../../src/domain/mesaj-artist/views'
import { NOT_STARTED, openTicket, parseState } from '../../src/domain/prezentare/state'
import { ARTIST_PAGE, isTicketHref, MESSAGE_STEPS, ORGANISER_PAGE, PITCH_STEPS, stepOf, ticketHref } from '../../src/domain/prezentare/steps'
import { pitchState, runPitch } from '../../src/domain/prezentare/store'
import type { Store } from '../../src/domain/store'
import type { JournalEvent } from '../../src/domain/types'
import { levelOf, pickVoiceMime, voiceApi } from '../../src/components/mesaj-artist/voice'
import { DICT } from '../../src/lib/i18n'
import { known, tr } from '../../src/lib/i18n/glossary-control'
import { GATE_COOKIE, signSession, type GateEnv } from '../../src/lib/gate'
import { handleVoiceRead, handleVoiceUpload } from '../../src/lib/mesaj-artist-http'
import { destinationsOp, readVoiceOp, toggleDestinationOp, uploadVoiceOp } from '../../src/lib/mesaj-artist-server'
import { handlePitchFacts } from '../../src/lib/prezentare-http'
import { ROLE_COOKIE, signRoleSession } from '../../src/domain/acces/token'
import { fullStore } from '../integration/helpers'
import { ANDRU, artist, client, CTX, depsFor, fakeHeygen, later, NOW, organiser, OWNER, team } from './helpers'

const must = <T>(r: { ok: true; value: T } | { ok: false; errors: { code: string }[] }): T => {
  if (!r.ok) throw new Error(r.errors[0].code)
  return r.value
}
const code = (r: { ok: boolean; errors?: { code: string }[] }): string | null => (r.ok ? null : (r.errors?.[0].code ?? '?'))
const BY = 'artist:andru'
/** A few bytes that stand for a recording: the rules never look inside. */
const AUDIO = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 9, 8, 7, 6, 5, 4])
const B64 = Buffer.from(AUDIO).toString('base64')
const sample = { mime: 'audio/webm;codecs=opus', data: B64, bytes: AUDIO.length, seconds: 4 }

function consented(): Store {
  const s = fullStore()
  must(giveConsent(s, ANDRU, { version: CONSENT_VERSION, lang: 'ro' }, BY, NOW))
  return s
}
function sampled(s: Store = consented()): { s: Store; job: ClipJob } {
  must(setPortrait(s, ANDRU, 'asset-1', BY, NOW))
  const job = must(beginSample(s, ANDRU, 'ro', CTX, BY, NOW))
  jobStarted(s, job.id, 'video-sample', NOW)
  jobProgress(s, job.id, { status: 'ready' }, later(50_000))
  return { s, job: jobOf(s, job.id) as ClipJob }
}
function approved(): Store {
  const { s } = sampled()
  must(decide(s, ANDRU, { approve: true }, 'organizator', later(60_000)))
  return s
}
function bought(s: Store, at: Date = NOW): { barcode: string; email: string; name: string } {
  const p = must(buyDemoTicket(s, at))
  must(recordPick(s, { barcode: p.barcode, artist: ANDRU, lang: 'ro' }, at))
  return { barcode: p.barcode, email: p.buyer.email, name: p.buyer.name }
}
const events = (s: Store, type: string): JournalEvent[] => s.journal.all().filter((e) => e.type === type)
const lastOf = (s: Store, type: string): JournalEvent => events(s, type).at(-1) as JournalEvent
const said = (s: Store, e: JournalEvent, role: Parameters<typeof showEvent>[2], subject?: string) => showEvent(s, e, role, subject)

describe('B1 · mostra de voce a artistului', () => {
  it('se păstrează doar cu acordul bifat, doar scurtă și doar într-un format audio; o nouă înregistrare o înlocuiește pe cea veche', () => {
    const none = fullStore()
    expect(code(saveVoiceSample(none, ANDRU, sample, BY, NOW))).toBe('NO_CONSENT')
    expect(voiceOf(none, ANDRU)).toBeNull()
    const s = consented()
    expect(code(saveVoiceSample(s, 'playboi-carti', sample, BY, NOW))).toBe('ARTIST_NOT_AVAILABLE')
    expect(code(saveVoiceSample(s, ANDRU, { ...sample, mime: 'video/mp4' }, BY, NOW))).toBe('VOICE_BAD_TYPE')
    expect(code(saveVoiceSample(s, ANDRU, { ...sample, data: '' }, BY, NOW))).toBe('VOICE_EMPTY')
    expect(code(saveVoiceSample(s, ANDRU, { ...sample, bytes: VOICE_MAX_BYTES + 1 }, BY, NOW))).toBe('VOICE_TOO_BIG')
    expect(events(s, 'mesaj.material_sent')).toEqual([])
    const kept = must(saveVoiceSample(s, ANDRU, sample, BY, NOW))
    expect(kept).toMatchObject({ kind: 'voice', slug: ANDRU, mime: 'audio/webm', seconds: 4, bytes: AUDIO.length, by: BY })
    // the length is the page's word: it is cut to what the page itself allows
    expect(must(saveVoiceSample(s, ANDRU, { ...sample, seconds: 900 }, BY, later(1000))).seconds).toBe(VOICE_MAX_SECONDS)
    expect([...s.mesajArtist.values()].filter((r) => r.kind === 'voice')).toHaveLength(1)
    expect(voiceOf(s, ANDRU)?.recorded_at).toBe(later(1000).toISOString())
  })

  it('nu schimbă nimic din ce se generează: proba, vocea pregătită și decizia rămân; retragerea acordului o șterge', () => {
    const s = approved()
    const before = JSON.stringify(profileOf(s, ANDRU))
    must(saveVoiceSample(s, ANDRU, sample, BY, later(70_000)))
    expect(JSON.stringify(profileOf(s, ANDRU))).toBe(before)
    expect(isApproved(s, ANDRU)).toBe(true)
    expect(artistCardView(s, ANDRU, 30, NOW)?.voice).toEqual({ recorded_at: later(70_000).toISOString(), seconds: 4 })
    expect(JSON.stringify(artistCardView(s, ANDRU, 30, NOW))).not.toContain(B64)
    expect(organiserView(s, 30, NOW).artists[0]).toMatchObject({ voice: { seconds: 4 }, portrait_at: NOW.toISOString() })
    expect(JSON.stringify(organiserView(s, 30, NOW))).not.toContain(B64)
    must(withdrawConsent(s, ANDRU, BY, later(80_000)))
    expect(voiceOf(s, ANDRU)).toBeNull()
    expect(artistCardView(s, ANDRU, 30, NOW)?.voice).toBeNull()
  })

  it('ușile: artistul paginii (sau proprietarul) trimite; artistul, organizatorul și proprietarul ascultă; nimeni altcineva', async () => {
    const s = consented()
    const deps = depsFor(s, fakeHeygen())
    const up = { bytes: AUDIO, mime: 'audio/webm', seconds: 3 }
    for (const who of [organiser, client(), team, artist('alta-trupa'), null]) expect(await uploadVoiceOp(who, deps, ANDRU, up), 'upload').toEqual({ ok: false, code: 'NEAUTORIZAT', detail: '' })
    expect(await uploadVoiceOp(artist(), deps, ANDRU, { ...up, bytes: new Uint8Array() })).toMatchObject({ ok: false, code: 'VOICE_EMPTY' })
    expect(await uploadVoiceOp(artist(), deps, ANDRU, { ...up, mime: 'text/plain' })).toMatchObject({ ok: false, code: 'VOICE_BAD_TYPE' })
    expect(await uploadVoiceOp(artist(), deps, ANDRU, { ...up, bytes: new Uint8Array(VOICE_MAX_BYTES + 1) })).toMatchObject({ ok: false, code: 'VOICE_TOO_BIG' })
    expect(await readVoiceOp(organiser, deps, ANDRU)).toMatchObject({ ok: false, code: 'NO_VOICE' })
    expect(await uploadVoiceOp(artist(), deps, ANDRU, up)).toEqual({ ok: true })
    // nothing was asked of the video service: the recording is not what the clips are spoken with
    expect((deps.heygen as ReturnType<typeof fakeHeygen>).calls).toEqual({ upload: 0, create: [], get: [] })
    for (const who of [artist(), organiser, OWNER]) {
      const r = await readVoiceOp(who, deps, ANDRU)
      expect(r.ok && [r.mime, [...r.bytes]]).toEqual(['audio/webm', [...AUDIO]])
    }
    for (const who of [client(), team, artist('alta-trupa'), null]) expect(await readVoiceOp(who, deps, ANDRU)).toMatchObject({ ok: false, code: 'NEAUTORIZAT' })
  })

  it('rutele: fără sesiune 401, alt tip 415, prea mare 413; înregistrarea se întoarce exact, necache-uită', async () => {
    const s = consented()
    const deps = depsFor(s, fakeHeygen())
    const SECRET = 'un-secret-lung-de-cel-putin-16'
    const ENV: GateEnv = { NODE_ENV: 'production', SCENA_PASSWORD: 'parola-de-proba', SCENA_SESSION_SECRET: SECRET }
    const exp = Math.floor(NOW.getTime() / 1000) + 3600
    const owner = `${GATE_COOKIE}=${await signSession(SECRET, exp)}`
    const buyer = `${ROLE_COOKIE}=${await signRoleSession(SECRET, { role: 'client', sub: '-' }, exp)}`
    const URL_ = 'http://scena.test/api/mesaj-artist/voce?act=andru&secunde=5'
    const post = (headers: Record<string, string>, body: Uint8Array = AUDIO) => handleVoiceUpload(new Request(URL_, { method: 'POST', headers, body: body as BodyInit }), deps, ENV)
    expect((await post({ 'Content-Type': 'audio/webm' })).status).toBe(401)
    expect((await post({ 'Content-Type': 'audio/webm', cookie: buyer })).status).toBe(403)
    expect((await post({ 'Content-Type': 'image/jpeg', cookie: owner })).status).toBe(415)
    expect((await post({ 'Content-Type': 'audio/webm', 'Content-Length': '99999999', cookie: owner })).status).toBe(413)
    expect((await handleVoiceRead(new Request(URL_, { headers: { cookie: owner } }), deps, ENV)).status).toBe(404)
    const ok = await post({ 'Content-Type': 'audio/webm;codecs=opus', cookie: owner })
    expect([ok.status, await ok.json()]).toEqual([200, { ok: true }])
    expect(voiceOf(s, ANDRU)).toMatchObject({ seconds: 5, mime: 'audio/webm', by: 'owner' })
    const got = await handleVoiceRead(new Request(URL_, { headers: { cookie: owner } }), deps, ENV)
    expect([got.status, got.headers.get('Content-Type'), got.headers.get('Cache-Control')]).toEqual([200, 'audio/webm', 'no-store'])
    expect([...new Uint8Array(await got.arrayBuffer())]).toEqual([...AUDIO])
    expect((await handleVoiceRead(new Request(URL_), deps, ENV)).status).toBe(401)
    expect((await handleVoiceRead(new Request(URL_, { headers: { cookie: buyer } }), deps, ENV)).status).toBe(403)
  })

  it('părțile mici ale înregistratorului: formatul ales, nivelul și adresa', () => {
    expect(pickVoiceMime(null)).toBeNull()
    expect(pickVoiceMime((m) => m === 'audio/mp4')).toBe('audio/mp4')
    expect(pickVoiceMime(() => true)).toBe('audio/webm;codecs=opus')
    expect(pickVoiceMime(() => false)).toBe('')
    expect(levelOf(new Uint8Array([128, 128, 128]))).toBe(0)
    expect(levelOf(new Uint8Array([128, 255, 0]))).toBe(1)
    expect(levelOf(new Uint8Array([128, 160]))).toBeCloseTo(0.4, 5)
    expect(voiceApi('andru')).toBe('/api/mesaj-artist/voce?act=andru')
    expect(voiceApi('un nume', 4.4)).toBe('/api/mesaj-artist/voce?act=un%20nume&secunde=4')
    // the sentence that says what happens to the recording, exactly as the owner asked for it
    expect(DICT.ro['ma.voice.demoNote']).toBe('Pentru demo folosim vocea pregătită dinainte, cu acordul artistului. Înregistrarea de acum rămâne ca mostră.')
    expect(DICT.en['ma.voice.demoNote']).toMatch(/voice prepared beforehand, with the artist's consent/)
  })
})

describe('B2 · ce află singure ecranele organizatorului', () => {
  it('materialele trimise de artist: portretul și mostra de voce, fiecare cu notificarea ei, cu numele din listă', () => {
    const s = consented()
    must(setPortrait(s, ANDRU, 'asset-1', BY, NOW))
    must(saveVoiceSample(s, ANDRU, sample, BY, NOW))
    const [portrait, voice] = events(s, 'mesaj.material_sent')
    expect(said(s, portrait, 'organizator')).toEqual({ title: 'Artistul Andru a trimis materialele', detail: 'A sosit portretul.', href: '/consola/mesaj-artist' })
    expect(said(s, voice, 'organizator')).toEqual({ title: 'Artistul Andru a trimis materialele', detail: 'A sosit mostra de voce, 4 secunde.', href: '/consola/mesaj-artist' })
    // the artist's own page reads its data again (the phone recorded, the stage shows); nobody else hears of it
    expect(said(s, voice, 'artist', ANDRU)).toBe('quiet')
    expect(said(s, voice, 'artist', 'alta-trupa')).toBeNull()
    for (const role of ['client', 'echipa', 'post'] as const) expect(said(s, voice, role, 'x')).toBeNull()
    expect(JSON.stringify(voice.data)).not.toContain(B64)
    expect(tr('en', 'Artistul Andru a trimis materialele')).toBe('Artist Andru sent the material')
    expect(tr('en', 'A sosit mostra de voce, 4 secunde.')).toBe('The voice sample has arrived, 4 seconds.')
    expect(tr('en', 'A sosit mostra de voce, 1 secundă.')).toBe('The voice sample has arrived, 1 second.')
    expect(known('A sosit portretul.')).toBe(true)
  })

  it('proba gata, aprobarea și clipul unui cumpărător: spuse o dată, când serviciul video chiar a terminat; cumpărătorul nu e numit', () => {
    const { s, job } = sampled()
    expect(events(s, 'mesaj.sample_ready')).toHaveLength(1)
    const readyEvent = lastOf(s, 'mesaj.sample_ready')
    expect(readyEvent.data).toEqual({ job: job.id })
    expect(said(s, readyEvent, 'organizator')).toMatchObject({ title: 'Proba artistului Andru e gata', href: '/consola/mesaj-artist' })
    expect(said(s, readyEvent, 'artist', ANDRU)).toMatchObject({ title: 'Proba ta e gata', href: '/artist/andru' })
    // a job that is ready never moves again, so it is never said twice
    jobProgress(s, job.id, { status: 'ready' }, later(90_000))
    expect(events(s, 'mesaj.sample_ready')).toHaveLength(1)

    must(decide(s, ANDRU, { approve: true }, 'organizator', later(60_000)))
    expect(said(s, lastOf(s, 'mesaj.approved'), 'organizator')).toMatchObject({ title: 'Mesajul artistului Andru a fost aprobat' })
    expect(said(s, lastOf(s, 'mesaj.approved'), 'artist', ANDRU)).toMatchObject({ title: 'Organizatorul a aprobat mesajul tău' })

    const b = bought(s, later(70_000))
    expect(said(s, lastOf(s, 'mesaj.picked'), 'organizator')).toBe('quiet')
    expect(JSON.stringify(lastOf(s, 'mesaj.picked').data)).not.toContain(b.email)
    // the purchase itself is the notice the organiser already had
    expect(said(s, lastOf(s, 'ticket.issued'), 'organizator')).toMatchObject({ title: 'Bilet nou vândut' })
    const clip = must(beginBuyerClip(s, b.barcode, CTX, 'client', later(71_000))).job
    jobStarted(s, clip.id, 'video-buyer', later(72_000))
    expect(events(s, 'mesaj.clip_ready')).toEqual([])
    jobProgress(s, clip.id, { status: 'processing' }, later(80_000))
    expect(events(s, 'mesaj.clip_ready')).toEqual([])
    jobProgress(s, clip.id, { status: 'ready' }, later(120_000))
    const done = lastOf(s, 'mesaj.clip_ready')
    expect(done.data).toEqual({ job: clip.id, barcode: b.barcode })
    const toOrganiser = said(s, done, 'organizator')
    expect(toOrganiser).toMatchObject({ title: 'Clipul unui cumpărător e gata', detail: 'Mesajul de la Andru a ajuns pe biletul lui.' })
    expect(JSON.stringify(toOrganiser)).not.toContain(b.name.split(' ')[0])
    expect(said(s, done, 'client', b.barcode)).toMatchObject({ title: 'Ai un mesaj de la Andru', href: `/bilet/${b.barcode}` })
    expect(said(s, done, 'client', 'ALT-BILET')).toBeNull()
    expect(said(s, done, 'client', undefined)).toBeNull()
    for (const title of ['Proba artistului Andru e gata', 'Mesajul artistului Andru a fost aprobat', 'Mesajul artistului Andru a fost respins', 'Clipul unui cumpărător e gata', 'Ai un mesaj de la Andru', 'Mesajul de la Andru a ajuns pe biletul lui.', 'Mesajul de la Andru, pregătit dinainte.']) expect(known(title), title).toBe(true)
  })

  it('un clip care nu a reușit nu e anunțat ca gata', () => {
    const s = approved()
    const b = bought(s, later(70_000))
    const clip = must(beginBuyerClip(s, b.barcode, CTX, 'client', later(71_000))).job
    jobStarted(s, clip.id, 'video-buyer', later(72_000))
    jobProgress(s, clip.id, { status: 'failed', failure: { code: 'x', message: 'y' } }, later(90_000))
    expect(events(s, 'mesaj.clip_ready')).toEqual([])
  })
})

describe('B3 · unde merge proba aprobată', () => {
  it('„Aprobă” singur înseamnă ce însemna: mesajele de mulțumire; decizia rămâne cum era', () => {
    const s = approved()
    const profile = profileOf(s, ANDRU)!
    expect(profile.decision).toEqual({ status: 'approved', by: 'organizator', at: later(60_000).toISOString(), reason: null })
    expect(destinationsOf(s, profile)).toEqual([...DEFAULT_DESTINATIONS])
    expect(isForBuyers(s, ANDRU)).toBe(true)
    expect(organiserView(s, 30, NOW).artists[0].destinations).toEqual(['thanks'])
    expect(events(s, 'mesaj.destinations')).toEqual([])
  })

  it('se aleg doar după aprobare, oricare din cele trei, în ordinea listei; alegerea e în jurnal, cu eticheta că nu se publică nimic', () => {
    const { s } = sampled()
    expect(destinationsOf(s, profileOf(s, ANDRU)!)).toEqual([])
    expect(code(setDestinations(s, ANDRU, ['content'], 'organizator', NOW))).toBe('NOT_APPROVED')
    must(decide(s, ANDRU, { approve: true }, 'organizator', later(60_000)))
    expect(code(setDestinations(s, ANDRU, ['altceva'], 'organizator', NOW))).toBe('BAD_DESTINATION')
    expect(code(setDestinations(s, ANDRU, 'content', 'organizator', NOW))).toBe('BAD_DESTINATION')
    // the same choice again writes nothing
    must(setDestinations(s, ANDRU, ['thanks'], 'organizator', later(61_000)))
    expect(events(s, 'mesaj.destinations')).toEqual([])
    must(setDestinations(s, ANDRU, ['promo', 'thanks', 'content'], 'organizator', later(62_000)))
    expect(destinationsOf(s, profileOf(s, ANDRU)!)).toEqual([...DESTINATIONS])
    const e = lastOf(s, 'mesaj.destinations')
    expect(e.data).toEqual({ to: ['thanks', 'content', 'promo'], label: 'Proba aprobată merge la: mesajele de mulțumire pentru cumpărători, echipa de conținut, promovare. Nu se publică nicăieri.' })
    expect(said(s, e, 'organizator')).toMatchObject({ title: 'Destinațiile probei aprobate', href: '/consola/mesaj-artist' })
    expect(tr('en', String(e.data.label))).toBe('The approved sample goes to: the thank-you messages for buyers, the content team, promotion. Nothing is published anywhere.')
    expect(said(s, e, 'client', 'x')).toBeNull()
  })

  it('fără „mesajele de mulțumire” nu se mai generează clipuri pentru cumpărători; bifat la loc, se generează din nou', () => {
    const s = approved()
    must(toggleDestination(s, ANDRU, 'content', 'owner', later(61_000)))
    must(toggleDestination(s, ANDRU, 'thanks', 'owner', later(62_000)))
    expect(destinationsOf(s, profileOf(s, ANDRU)!)).toEqual(['content'])
    expect(isApproved(s, ANDRU)).toBe(true)
    expect(isForBuyers(s, ANDRU)).toBe(false)
    const b = bought(s, later(70_000))
    expect(code(beginBuyerClip(s, b.barcode, CTX, 'client', later(71_000)))).toBe('NOT_FOR_BUYERS')
    expect(code(beginPrepared(s, ANDRU, 'ro', CTX, 'organizator', later(71_000)))).toBe('NOT_FOR_BUYERS')
    expect(ticketMessage(s, b.barcode)).toMatchObject({ kind: 'awaiting', can_start: false })
    expect(events(s, 'mesaj.generation_asked').filter((e) => e.data.purpose === 'buyer')).toEqual([])
    must(toggleDestination(s, ANDRU, 'thanks', 'owner', later(72_000)))
    expect(ticketMessage(s, b.barcode)).toMatchObject({ kind: 'awaiting', can_start: true })
    expect(must(beginBuyerClip(s, b.barcode, CTX, 'client', later(73_000))).fresh).toBe(true)
    expect(code(toggleDestination(s, ANDRU, 'altundeva', 'owner', NOW))).toBe('BAD_DESTINATION')
    // nimic debifat de tot: proba nu merge nicăieri, iar jurnalul o spune
    must(setDestinations(s, ANDRU, [], 'owner', later(74_000)))
    expect(lastOf(s, 'mesaj.destinations').data.label).toBe('Proba aprobată nu merge nicăieri.')
  })

  it('o decizie nouă o ia de la capăt; doar organizatorul și proprietarul aleg', async () => {
    const s = approved()
    const deps = depsFor(s, fakeHeygen())
    for (const who of [artist(), client(), team, null]) {
      expect(await destinationsOp(who, deps, ANDRU, ['content'])).toEqual({ ok: false, code: 'NEAUTORIZAT', detail: '' })
      expect(await toggleDestinationOp(who, deps, ANDRU, 'content')).toEqual({ ok: false, code: 'NEAUTORIZAT', detail: '' })
    }
    expect(await destinationsOp(organiser, deps, ANDRU, ['content', 'promo'])).toEqual({ ok: true, destinations: ['content', 'promo'] })
    expect(await toggleDestinationOp(OWNER, deps, ANDRU, 'thanks')).toEqual({ ok: true, destinations: ['thanks', 'content', 'promo'] })
    expect(await toggleDestinationOp(OWNER, deps, ANDRU, 'nu')).toMatchObject({ ok: false, code: 'BAD_DESTINATION' })
    must(decide(s, ANDRU, { approve: false, reason: 'altă lumină' }, 'organizator', later(90_000)))
    expect(destinationsOf(s, profileOf(s, ANDRU)!)).toEqual([])
    must(decide(s, ANDRU, { approve: true }, 'organizator', later(95_000)))
    expect(destinationsOf(s, profileOf(s, ANDRU)!)).toEqual(['thanks'])
  })
})

describe('B4 și C1 · telecomanda: pașii 12, 13 și 17', () => {
  it('nu mai e nimic „pending”; pasul 13 aprobă și bifează destinațiile, pasul 17 pune biletul cumpărat pe ecran', () => {
    expect(PITCH_STEPS.flatMap((s) => s.actions).filter((a) => a.kind === 'pending')).toEqual([])
    expect(stepOf('pagina').actions.map((a) => [a.id, a.kind])).toEqual([['selfie', 'selfie'], ['voce', 'phone'], ['organizator', 'open'], ['artist', 'open']])
    expect(stepOf('aprobarea').actions.map((a) => [a.id, a.kind, a.kind === 'destination' ? a.to : null])).toEqual([['aproba', 'approve', null], ['dest-multumire', 'destination', 'thanks'], ['dest-continut', 'destination', 'content'], ['dest-promovare', 'destination', 'promo']])
    expect(stepOf('biletul').actions.map((a) => [a.id, a.kind])).toEqual([['coduri', 'open'], ['bilet', 'ticket'], ['organizator', 'open']])
    expect([stepOf('pagina').href, stepOf('aprobarea').href, stepOf('biletul').href]).toEqual([ARTIST_PAGE, ORGANISER_PAGE, ORGANISER_PAGE])
    expect([...MESSAGE_STEPS]).toEqual(['pagina', 'aprobarea', 'cumparare', 'arata-bilet', 'biletul'])
    expect(stepOf('cumparare').href).toBe('/magazin')
    expect(stepOf('arata-bilet').actions.map((a) => [a.id, a.kind])).toEqual([['bilet', 'ticket'], ['organizator', 'open']])
  })

  it('scena poate fi trimisă la pagina unui bilet, și la nimic altceva din afara listei', () => {
    expect(ticketHref('SC-000123')).toBe('/bilet/SC-000123')
    for (const bad of ['', 'a', '../consola', 'x/y', 'a b c', 'ș-bilet', '%2e%2e', 'x'.repeat(80)]) expect(ticketHref(bad), bad).toBeNull()
    expect(isTicketHref('/bilet/SC-000123')).toBe(true)
    expect(isTicketHref('/bilet/SC-000123/locatie')).toBe(false)
    expect(isTicketHref('/consola')).toBe(false)
    const s = fullStore()
    runPitch(s, { type: 'go', stepId: 'biletul' }, NOW)
    expect(runPitch(s, { type: 'ticket', barcode: '../regie' }, NOW)).toEqual({ ok: false, code: 'NO_TICKET' })
    const opened = runPitch(s, { type: 'ticket', barcode: 'SC-000123' }, later(1000))
    expect(opened.ok && [opened.state.href, opened.state.stepId, opened.state.rev]).toEqual(['/bilet/SC-000123', 'biletul', 2])
    expect(pitchState(s).href).toBe('/bilet/SC-000123')
    expect(lastOf(s, 'prezentare.opened').data.label).toBe('Telecomanda: ecranul de scenă a deschis biletul cumpărat.')
    expect(showEvent(s, lastOf(s, 'prezentare.opened'), 'organizator', undefined)).toBeNull()
    // a saved state with a ticket page is kept; one with any other address outside the list is not
    expect(parseState({ ...opened.ok && opened.state }).href).toBe('/bilet/SC-000123')
    expect(parseState({ ...NOT_STARTED, rev: 3, href: '/regie' }).href).toBe('')
    expect(openTicket(NOT_STARTED, 42, NOW)).toEqual({ ok: false, code: 'NO_TICKET' })
  })

  it('ce arată telefonul: unde e artistul, ce a sosit, destinațiile și cel mai nou bilet al prezentării, doar cu prenumele', () => {
    const s = fullStore()
    expect(pitchMessageFacts(s, 'playboi-carti', '')).toBeNull()
    expect(pitchMessageFacts(s, ANDRU, '')).toEqual({ artist: { slug: ANDRU, name: 'Andru', state: 'no_consent', portrait: false, voice: false, sample_ready: false, destinations: [], sample: null }, purchase: null, demo: { name: '', clip: null } })
    must(giveConsent(s, ANDRU, { version: CONSENT_VERSION, lang: 'ro' }, BY, NOW))
    must(saveVoiceSample(s, ANDRU, sample, BY, NOW))
    expect(pitchMessageFacts(s, ANDRU, '')?.artist).toMatchObject({ state: 'no_portrait', portrait: false, voice: true })
    sampled(s)
    expect(pitchMessageFacts(s, ANDRU, '')?.artist).toMatchObject({ state: 'awaiting_approval', portrait: true, voice: true, sample_ready: true, destinations: [] })
    must(decide(s, ANDRU, { approve: true }, 'organizator', later(60_000)))
    const early = bought(s, later(61_000))
    // a purchase from before this run of the pitch is not „the ticket bought during the pitch”
    const epoch = later(100_000).toISOString()
    expect(pitchMessageFacts(s, ANDRU, epoch)?.purchase).toBeNull()
    expect(pitchMessageFacts(s, ANDRU, '')?.purchase).toMatchObject({ barcode: early.barcode, clip: null })
    const b = bought(s, later(120_000))
    const facts = pitchMessageFacts(s, ANDRU, epoch)
    expect(facts?.artist).toMatchObject({ state: 'approved', destinations: ['thanks'] })
    expect(facts?.purchase).toEqual({ barcode: b.barcode, first_name: b.name.split(' ')[0], artist_name: 'Andru', at: later(120_000).toISOString(), clip: null, premade: false })
    expect(JSON.stringify(facts)).not.toContain(b.email)
    expect(JSON.stringify(facts)).not.toContain(b.name.split(' ').slice(1).join(' '))
    must(beginBuyerClip(s, b.barcode, CTX, 'client', later(121_000)))
    expect(pitchMessageFacts(s, ANDRU, epoch)?.purchase?.clip).toBe('queued')
  })

  it('ruta faptelor: doar proprietarul, necache-uită, și nu scrie nimic', async () => {
    const s = approved()
    const b = bought(s, later(70_000))
    const SECRET = 'un-secret-lung-de-cel-putin-16'
    const ENV: GateEnv = { NODE_ENV: 'production', SCENA_PASSWORD: 'parola-de-proba', SCENA_SESSION_SECRET: SECRET }
    const exp = Math.floor(NOW.getTime() / 1000) + 3600
    const URL_ = 'http://scena.test/api/prezentare/fapte'
    let read = 0
    const reader = async () => {
      read++
      return s
    }
    expect((await handlePitchFacts(new Request(URL_), reader, ENV, NOW)).status).toBe(401)
    expect((await handlePitchFacts(new Request(URL_, { headers: { cookie: `${ROLE_COOKIE}=${await signRoleSession(SECRET, { role: 'organizator', sub: '-' }, exp)}` } }), reader, ENV, NOW)).status).toBe(403)
    expect(read).toBe(0)
    const size = s.journal.all().length
    const res = await handlePitchFacts(new Request(URL_, { headers: { cookie: `${GATE_COOKIE}=${await signSession(SECRET, exp)}` } }), reader, ENV, NOW)
    expect([res.status, res.headers.get('cache-control')]).toEqual([200, 'no-store'])
    expect(await res.json()).toMatchObject({ artist: { state: 'approved', destinations: ['thanks'] }, purchase: { barcode: b.barcode, first_name: b.name.split(' ')[0] } })
    expect(s.journal.all().length).toBe(size)
  })
})
