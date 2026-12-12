import { describe, expect, it } from 'vitest'
import { buyDemoTicket } from '../../src/domain/acces/demo-client'
import { showEvent } from '../../src/domain/live/format'
import { CONSENT_VERSION } from '../../src/domain/mesaj-artist/consent'
import { beginBuyerClip, beginPremade, beginSample, decide, giveConsent, isPremade, jobProgress, jobStarted, nameKey, premadeFor, premadeOf, recordPick, saveCartPick, saveTexts, setDestinations, setPortrait, withdrawConsent } from '../../src/domain/mesaj-artist/rules'
import { cartPickOf, clipOfTicket, dayOf, jobOf, usedOn } from '../../src/domain/mesaj-artist/state'
import { DEFAULT_TEXTS } from '../../src/domain/mesaj-artist/template'
import type { ClipJob, MesajLang } from '../../src/domain/mesaj-artist/types'
import { pitchMessageFacts, ticketMessage } from '../../src/domain/mesaj-artist/views'
import { cleanDemoName, DEFAULT_DEMO_NAME, NOT_STARTED, parseState, setDemoName } from '../../src/domain/prezentare/state'
import { pitchState, runPitch } from '../../src/domain/prezentare/store'
import type { Store } from '../../src/domain/store'
import { buyerClipOp, premadeOp, statusOp } from '../../src/lib/mesaj-artist-server'
import { fullStore } from '../integration/helpers'
import { ANDRU, artist, client, CTX, depsFor, fakeHeygen, later, NOW, organiser, OWNER, ready, team } from './helpers'

const must = <T>(r: { ok: true; value: T } | { ok: false; errors: { code: string }[] }): T => {
  if (!r.ok) throw new Error(r.errors[0].code)
  return r.value
}
const code = (r: { ok: boolean; errors?: { code: string }[] }): string | null => (r.ok ? null : (r.errors?.[0].code ?? '?'))
const BY = 'owner'
const NAME = 'Ștefania'

/** The artist consented and sent a selfie: a portrait, no sample, no approval. */
function selfie(): Store {
  const s = fullStore()
  must(giveConsent(s, ANDRU, { version: CONSENT_VERSION, lang: 'ro' }, BY, NOW))
  must(setPortrait(s, ANDRU, 'asset-selfie', BY, NOW))
  return s
}
/** The sample is ready and the organiser approved it (for the thank-you messages, as „Aprobă” alone means). */
function approve(s: Store, at = later(60_000)): void {
  const sample = must(beginSample(s, ANDRU, 'ro', CTX, BY, at))
  jobStarted(s, sample.id, 'video-sample', at)
  jobProgress(s, sample.id, { status: 'ready' }, at)
  must(decide(s, ANDRU, { approve: true }, 'organizator', at))
}
/** The clip made ahead for `name`, and HeyGen said it is done. */
function premadeReady(s: Store, name = NAME, lang: MesajLang = 'ro', at = later(1000)): ClipJob {
  const begun = must(beginPremade(s, ANDRU, { name, lang }, CTX, BY, at))
  jobStarted(s, begun.job.id, 'video-premade', at)
  return jobProgress(s, begun.job.id, { status: 'ready' }, later(30_000)) as ClipJob
}
/** A purchase whose buyer typed `first` as the first name and chose `who`. */
function buy(s: Store, first: string, at = later(120_000), who = ANDRU, lang: MesajLang = 'ro'): string {
  const p = must(buyDemoTicket(s, at))
  must(recordPick(s, { barcode: p.barcode, artist: who, lang, first_name: first }, at))
  return p.barcode
}

describe('numele clientului demo și regula de potrivire', () => {
  it('un prenume se potrivește fără diacritice și fără majuscule, după primul cuvânt', () => {
    for (const v of ['Ștefania', 'stefania', 'ȘTEFANIA ', '  Ştefania Popescu', 'Stefania']) expect(nameKey(v), v).toBe('stefania')
    expect(nameKey('Ioana')).not.toBe(nameKey('Oana'))
    for (const v of ['', '   ', '123', null, 42]) expect(nameKey(v), String(v)).toBe('')
  })

  it('clipul făcut dinainte merge la cumpărătorul cu același prenume și același artist, doar cu aprobarea organizatorului', () => {
    const s = selfie()
    const clip = premadeReady(s)
    expect(isPremade(clip)).toBe(true)
    // made before the approval, like the sample: but not handed out while the organiser has not approved
    expect(premadeFor(s, { artist: ANDRU, first_name: 'stefania', lang: 'ro' })).toBeNull()
    approve(s)
    // made from the portrait that is there now: a new sample does not change the portrait
    expect(premadeFor(s, { artist: ANDRU, first_name: 'STEFANIA', lang: 'ro' })?.id).toBe(clip.id)
    expect(premadeFor(s, { artist: ANDRU, first_name: 'Ştefania', lang: 'ro' })?.id).toBe(clip.id)
    // another name, another artist, another language: not this clip
    expect(premadeFor(s, { artist: ANDRU, first_name: 'Radu', lang: 'ro' })).toBeNull()
    expect(premadeFor(s, { artist: 'playboi-carti', first_name: NAME, lang: 'ro' })).toBeNull()
    expect(premadeFor(s, { artist: ANDRU, first_name: NAME, lang: 'en' })).toBeNull()
    expect(premadeFor(s, { artist: ANDRU, first_name: '', lang: 'ro' })).toBeNull()
    // without the thank-you messages as a destination nobody gets a clip
    must(setDestinations(s, ANDRU, ['content'], 'organizator', later(70_000)))
    expect(premadeFor(s, { artist: ANDRU, first_name: NAME, lang: 'ro' })).toBeNull()
  })

  it('o poză nouă, un text schimbat, un clip eșuat sau acordul retras îl scot din joc', () => {
    const fresh = (): Store => {
      const s = selfie()
      premadeReady(s)
      approve(s)
      return s
    }
    const pick = { artist: ANDRU, first_name: NAME, lang: 'ro' as const }
    const photo = fresh()
    must(setPortrait(photo, ANDRU, 'asset-another', BY, later(80_000)))
    approve(photo, later(90_000))
    expect(premadeFor(photo, pick)).toBeNull()
    const text = fresh()
    must(saveTexts(text, ANDRU, { ro: 'Bună, {nume}! Ne vedem pe {data} la festival, cu drag.', en: DEFAULT_TEXTS.en }, BY, later(80_000)))
    approve(text, later(90_000))
    expect(premadeFor(text, pick)).toBeNull()
    const failed = selfie()
    const begun = must(beginPremade(failed, ANDRU, { name: NAME, lang: 'ro' }, CTX, BY, later(1000)))
    jobStarted(failed, begun.job.id, 'v', later(1000))
    jobProgress(failed, begun.job.id, { status: 'failed', failure: { code: 'face_not_found', message: 'No face detected.' } }, later(2000))
    approve(failed)
    expect(premadeFor(failed, pick)).toBeNull()
    const withdrawn = fresh()
    must(withdrawConsent(withdrawn, ANDRU, BY, later(80_000)))
    expect(premadeFor(withdrawn, pick)).toBeNull()
  })

  it('un clip încă în lucru e dat și el (o generare nouă ar veni mai târziu), dar cel gata are întâietate', () => {
    const s = selfie()
    approve(s)
    const working = must(beginPremade(s, ANDRU, { name: NAME, lang: 'ro' }, CTX, BY, later(61_000))).job
    jobStarted(s, working.id, 'video-premade', later(61_000))
    expect(premadeFor(s, { artist: ANDRU, first_name: NAME, lang: 'ro' })).toMatchObject({ id: working.id, status: 'processing' })
  })
})

describe('viața clipului făcut dinainte: în lucru, gata, dat o singură dată', () => {
  it('se face doar cu acordul și cu portretul; cerut din nou, e același clip; fiecare generare numără o dată', () => {
    const none = fullStore()
    expect(code(beginPremade(none, ANDRU, { name: NAME, lang: 'ro' }, CTX, BY, NOW))).toBe('NO_CONSENT')
    must(giveConsent(none, ANDRU, { version: CONSENT_VERSION, lang: 'ro' }, BY, NOW))
    expect(code(beginPremade(none, ANDRU, { name: NAME, lang: 'ro' }, CTX, BY, NOW))).toBe('NO_PORTRAIT')
    const s = selfie()
    expect(code(beginPremade(s, ANDRU, { name: '1234', lang: 'ro' }, CTX, BY, NOW))).toBe('NO_NAME')
    expect(code(beginPremade(s, ANDRU, { name: NAME, lang: 'de' }, CTX, BY, NOW))).toBe('BAD_LANG')
    expect(code(beginPremade(s, 'playboi-carti', { name: NAME, lang: 'ro' }, CTX, BY, NOW))).toBe('ARTIST_NOT_AVAILABLE')
    expect(code(beginPremade(s, ANDRU, { name: NAME, lang: 'ro' }, { ...CTX, service: { connected: false, missing: ['HEYGEN_API_KEY'] } }, BY, NOW))).toBe('NOT_CONNECTED')
    expect(usedOn(s, dayOf(NOW))).toBe(0)
    const first = must(beginPremade(s, ANDRU, { name: NAME, lang: 'ro' }, CTX, BY, NOW))
    expect(first.fresh).toBe(true)
    expect(first.job).toMatchObject({ purpose: 'buyer', prepared: true, barcode: null, buyer_email: null, first_name: NAME, premade_name: 'stefania', status: 'queued' })
    expect(first.job.script).toContain(`Salut, ${NAME}!`)
    expect(usedOn(s, dayOf(NOW))).toBe(1)
    const again = must(beginPremade(s, ANDRU, { name: 'stefania', lang: 'ro' }, CTX, BY, later(5000)))
    expect([again.fresh, again.job.id]).toEqual([false, first.job.id])
    expect(usedOn(s, dayOf(NOW))).toBe(1)
    expect(code(beginPremade(selfie(), ANDRU, { name: NAME, lang: 'ro' }, { ...CTX, cap: 0 }, BY, NOW))).toBe('CAP_REACHED')
  })

  it('cumpărarea cu prenumele clientului demo primește clipul gata, fără apel nou și fără să consume din limită; a doua cumpărare cu același nume primește un clip nou', async () => {
    const s = selfie()
    const h = fakeHeygen()
    const deps = depsFor(s, h)
    const clip = premadeReady(s)
    approve(s)
    const used = usedOn(s, dayOf(NOW))
    const calls = h.calls.create.length
    const barcode = buy(s, 'stefania')
    const r = await buyerClipOp(OWNER, deps, barcode)
    expect(r).toMatchObject({ ok: true, job: { id: clip.id, status: 'ready', barcode, premade: true } })
    expect(h.calls.create).toHaveLength(calls)
    expect(usedOn(s, dayOf(NOW))).toBe(used)
    expect(clipOfTicket(s, barcode)?.id).toBe(clip.id)
    expect(ticketMessage(s, barcode)).toMatchObject({ kind: 'clip', job: { id: clip.id, status: 'ready', prepared: true, premade: true } })
    const attached = s.journal.all().filter((e) => e.type === 'mesaj.premade_attached')
    expect(attached.map((e) => e.data)).toEqual([{ job: clip.id, barcode, status: 'ready' }])
    expect(showEvent(s, attached[0], 'organizator', undefined)).toBe('quiet')
    // the buyer may play it: approved, consent standing
    h.remote = ready()
    expect(await statusOp(client(jobOf(s, clip.id)?.buyer_email ?? ''), deps, clip.id)).toMatchObject({ ok: true, clip: { status: 'ready', prepared: true } })
    // handed out once: the same name again gets a clip of its own, generated, counted
    const second = buy(s, NAME, later(200_000))
    const r2 = await buyerClipOp(OWNER, deps, second)
    expect(r2.ok && r2.job.id).not.toBe(clip.id)
    expect(r2).toMatchObject({ ok: true, job: { premade: false, prepared: false, first_name: NAME } })
    expect(h.calls.create).toHaveLength(calls + 1)
    expect(usedOn(s, dayOf(NOW))).toBe(used + 1)
    expect(clipOfTicket(s, barcode)?.id).toBe(clip.id)
  })

  it('alt prenume: drumul de azi, un clip nou pentru numele lui; clipul făcut dinainte rămâne pentru clientul demo', async () => {
    const s = selfie()
    const h = fakeHeygen()
    const clip = premadeReady(s)
    approve(s)
    const barcode = buy(s, 'Radu')
    const r = await buyerClipOp(OWNER, depsFor(s, h), barcode)
    expect(r).toMatchObject({ ok: true, job: { premade: false, first_name: 'Radu', barcode } })
    expect(h.calls.create.at(-1)?.script).toContain('Salut, Radu!')
    expect(jobOf(s, clip.id)?.barcode).toBeNull()
    expect(premadeFor(s, { artist: ANDRU, first_name: NAME, lang: 'ro' })?.id).toBe(clip.id)
  })

  it('neaprobat la cumpărare: nu se arată nimic, biletul așteaptă; după aprobare biletul primește clipul făcut dinainte', async () => {
    const s = selfie()
    const h = fakeHeygen()
    const deps = depsFor(s, h)
    const clip = premadeReady(s)
    const barcode = buy(s, NAME)
    expect(code(beginBuyerClip(s, barcode, CTX, 'client', later(121_000)))).toBe('NOT_APPROVED')
    expect(ticketMessage(s, barcode)).toEqual({ kind: 'awaiting', artist_name: 'Andru', can_start: false })
    approve(s, later(130_000))
    expect(ticketMessage(s, barcode)).toEqual({ kind: 'awaiting', artist_name: 'Andru', can_start: true })
    const calls = h.calls.create.length
    expect(await buyerClipOp(OWNER, deps, barcode)).toMatchObject({ ok: true, job: { id: clip.id } })
    expect(h.calls.create).toHaveLength(calls)
  })

  it('cine poate cere clipul făcut dinainte: artistul paginii sau proprietarul (prezentatorul e artistul); nimeni altcineva', async () => {
    for (const who of [organiser, client(), team, artist('alta-trupa'), null]) {
      const s = selfie()
      const h = fakeHeygen()
      expect(await premadeOp(who, depsFor(s, h), ANDRU, { name: NAME, lang: 'ro' })).toEqual({ ok: false, code: 'NEAUTORIZAT', detail: '' })
      expect(h.calls.create).toEqual([])
    }
    const s = selfie()
    const h = fakeHeygen()
    const r = await premadeOp(OWNER, depsFor(s, h), ANDRU, { name: NAME, lang: 'ro' })
    expect(r).toMatchObject({ ok: true, job: { status: 'processing', premade: true, first_name: NAME } })
    expect(h.calls.create).toHaveLength(1)
    // without the consent, nothing is asked of the service
    const n = fullStore()
    const h2 = fakeHeygen()
    expect(await premadeOp(OWNER, depsFor(n, h2), ANDRU, { name: NAME, lang: 'ro' })).toMatchObject({ ok: false, code: 'NO_CONSENT' })
    expect(h2.calls.create).toEqual([])
  })

  it('telefonul vede starea reală a clipului pentru numele clientului demo, și dacă a ajuns pe un bilet', () => {
    const s = selfie()
    expect(pitchMessageFacts(s, ANDRU, '', NAME)?.demo).toEqual({ name: NAME, clip: null })
    const begun = must(beginPremade(s, ANDRU, { name: NAME, lang: 'ro' }, CTX, BY, later(1000)))
    expect(pitchMessageFacts(s, ANDRU, '', 'stefania')?.demo.clip).toMatchObject({ id: begun.job.id, status: 'queued', attached: false })
    jobStarted(s, begun.job.id, 'v', later(1000))
    expect(pitchMessageFacts(s, ANDRU, '', NAME)?.demo.clip?.status).toBe('processing')
    jobProgress(s, begun.job.id, { status: 'ready' }, later(9000))
    approve(s)
    const barcode = buy(s, NAME)
    must(beginBuyerClip(s, barcode, CTX, 'owner', later(121_000)))
    const facts = pitchMessageFacts(s, ANDRU, '', NAME)
    expect(facts?.demo.clip).toMatchObject({ status: 'ready', attached: true })
    expect(facts?.purchase).toMatchObject({ barcode, first_name: NAME, clip: 'ready', premade: true })
    expect(premadeOf(s, ANDRU, 'Oana')).toBeNull()
  })
})

describe('numele clientului demo pe telecomandă și răspunsurile din coș', () => {
  it('implicit „Ioana”; se schimbă fără să miște scena (rev rămâne) și se scrie în jurnal', () => {
    expect(DEFAULT_DEMO_NAME).toBe('Ioana')
    expect(NOT_STARTED.demoName).toBe('Ioana')
    expect(cleanDemoName('  ștefania popescu ')).toBe('ștefania')
    const r = setDemoName(NOT_STARTED, 'Ștefania', NOW)
    expect(r.ok && [r.state.demoName, r.state.rev, r.state.href]).toEqual(['Ștefania', 0, ''])
    expect(setDemoName(NOT_STARTED, '  ', NOW)).toEqual({ ok: false, code: 'BAD_NAME' })
    expect(setDemoName(NOT_STARTED, '42', NOW)).toEqual({ ok: false, code: 'BAD_NAME' })
    const same = setDemoName(NOT_STARTED, 'Ioana', NOW)
    expect(same.ok && same.state).toBe(NOT_STARTED)
    expect(parseState({ ...NOT_STARTED, demoName: '<b>' }).demoName).toBe('b')
    expect(parseState({ ...NOT_STARTED, demoName: 7 }).demoName).toBe('Ioana')
    const s = fullStore()
    expect(pitchState(s).demoName).toBe('Ioana')
    const saved = runPitch(s, { type: 'demo-name', name: 'Ștefania' }, NOW)
    expect(saved.ok && saved.state.rev).toBe(0)
    expect(pitchState(s).demoName).toBe('Ștefania')
    const line = s.journal.all().filter((e) => e.type === 'prezentare.demo_name')
    expect(line.map((e) => e.data.label)).toEqual(['Telecomanda: clientul demo se numește Ștefania.'])
    expect(showEvent(s, line[0], 'organizator', undefined)).toBeNull()
  })

  it('„Arată biletul” deschide singur cel mai nou bilet cumpărat în prezentare; fără cumpărare rămâne pagina organizatorului', () => {
    const s = selfie()
    const empty = runPitch(s, { type: 'go', stepId: 'arata-bilet' }, NOW)
    expect(empty.ok && empty.state.href).toBe('/consola/mesaj-artist')
    approve(s)
    const barcode = buy(s, NAME, later(120_000))
    const opened = runPitch(s, { type: 'go', stepId: 'arata-bilet' }, later(130_000))
    expect(opened.ok && opened.state.href).toBe(`/bilet/${barcode}`)
    // the other steps keep their own page
    const other = runPitch(s, { type: 'go', stepId: 'cumparare' }, later(131_000))
    expect(other.ok && other.state.href).toBe('/magazin')
  })

  it('coșul cere prenumele și artistul preferat, ca la cumpărarea demo: obligatoriu, doar artistul demo poate fi ales', () => {
    const s = fullStore()
    expect(code(saveCartPick(s, 'cart-1', { artist: ANDRU, first_name: '  ' }, NOW))).toBe('NAME_REQUIRED')
    expect(code(saveCartPick(s, 'cart-1', { artist: '', first_name: 'Ioana' }, NOW))).toBe('ARTIST_REQUIRED')
    expect(code(saveCartPick(s, 'cart-1', { artist: 'playboi-carti', first_name: 'Ioana' }, NOW))).toBe('ARTIST_NOT_AVAILABLE')
    expect(cartPickOf(s, 'cart-1')).toBeNull()
    expect(must(saveCartPick(s, 'cart-1', { artist: ANDRU, first_name: ' Ioana Pop ' }, NOW))).toMatchObject({ kind: 'cart_pick', cart_id: 'cart-1', artist: ANDRU, first_name: 'Ioana' })
    expect(cartPickOf(s, 'cart-1')?.first_name).toBe('Ioana')
    // the pick of the ticket keeps the typed first name, not the name in the store
    const p = must(buyDemoTicket(s, NOW))
    expect(must(recordPick(s, { barcode: p.barcode, artist: ANDRU, lang: 'ro', first_name: 'Ioana' }, NOW)).first_name).toBe('Ioana')
  })
})
