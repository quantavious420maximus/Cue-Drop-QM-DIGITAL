import { describe, expect, it } from 'vitest'
import { DICT, type Key } from '../../src/lib/i18n'
import { roleAllowsPath } from '../../src/domain/acces/paths'
import { canView } from '../../src/domain/acces/access'
import type { Role } from '../../src/domain/acces/roles'
import { showEvent } from '../../src/domain/live/format'
import { liveSince } from '../../src/domain/live/since'
import { ack, back, goStep, next, NOT_STARTED, openHref, parseState, relaySay, setLength, stop, tokenOf, type PitchState } from '../../src/domain/prezentare/state'
import { ALLOWED_HREFS, CONTROL_FULL, CONTROL_INCIDENT, isSlideId, MOVEMENTS, nearbyHrefs, neighbour, numberOf, PITCH_STEPS, SLIDE_IDS, slideHref, stepOf, stepsOf } from '../../src/domain/prezentare/steps'
import { ackPitch, pitchState, runPitch } from '../../src/domain/prezentare/store'
import { freshStore, GROUPS, previewReset, resetDemoData } from '../../src/domain/reset'
import { getScenario } from '../../src/domain/scenarii/engine'
import { changesOf, createMemoryStore } from '../../src/domain/store'
import { STEPS as TOUR_STEPS } from '../../src/domain/tour/steps'

const NOW = new Date('2026-12-03T18:00:00Z')
const LATER = new Date('2026-12-03T18:00:05Z')
const must = (r: ReturnType<typeof next>): PitchState => {
  if (!r.ok) throw new Error(r.code)
  return r.state
}

describe('scenariul: 20 de pași în 7 mișcări', () => {
  it('are 20 de pași, în ordinea scenariului, cu iduri unice care nu sunt ale turului', () => {
    expect(PITCH_STEPS.map((s) => s.id)).toEqual(['seara', 'fraza', 'cinci', 'intrarea', 'poarta', 'barul', 'scandalul', 'tranzitia', 'stratul', 'legatura', 'artistul', 'pagina', 'aprobarea', 'roata', 'clipul', 'cumparare', 'arata-bilet', 'codurile', 'biletul', 'cererea'])
    expect(new Set(PITCH_STEPS.map((s) => s.id)).size).toBe(20)
    const tour = new Set<string>(TOUR_STEPS.map((s) => s.id))
    expect(PITCH_STEPS.filter((s) => tour.has(s.id))).toEqual([])
  })

  it('mișcările sunt cele șapte, în ordine, fiecare cu cel puțin un pas', () => {
    expect(PITCH_STEPS.map((s) => s.movement)).toEqual([1, 2, 2, 3, 3, 3, 3, 3, 4, 4, 5, 5, 5, 5, 5, 5, 5, 6, 6, 7])
    for (const m of MOVEMENTS) expect(PITCH_STEPS.some((s) => s.movement === m), `movement ${m}`).toBe(true)
  })

  it('versiunea scurtă e formată din pașii 1, 2, 4, 5, 12, 13, 16, 17, 19, 20', () => {
    expect(stepsOf('short').map((s) => numberOf(s.id))).toEqual([1, 2, 4, 5, 12, 13, 16, 17, 19, 20])
    expect(stepsOf('full')).toHaveLength(20)
  })

  it('fiecare pas duce la ce există azi; slide-urile sunt pașii 1, 2, 3, 9, 14, 20', () => {
    const href = (n: number): string => PITCH_STEPS[n - 1].href
    expect([1, 2, 3, 9, 14, 20].map(href)).toEqual(SLIDE_IDS.map(slideHref))
    for (const n of [4, 5, 6, 7, 8]) expect(href(n)).toBe('/control?ecran=complet')
    expect(href(10)).toBe('/consola/integrare')
    expect(href(11)).toBe('/demo/client')
    expect(href(12)).toBe('/artist/andru')
    expect(href(13)).toBe('/consola/mesaj-artist')
    expect(href(15)).toBe('/campanii/campaign%3Abeach-please-2027-clipuri')
    expect(href(16)).toBe('/magazin')
    expect(href(17)).toBe('/consola/mesaj-artist')
    expect(PITCH_STEPS[16].opensTicket).toBe(true)
    expect(href(18)).toBe('/qr')
    expect(isSlideId('seara')).toBe(true)
    expect(isSlideId('altceva')).toBe(false)
  })

  it('acțiunile: iduri unice în pas, scenariul există, propozițiile pentru QM sunt cele din scenariu, ce nu e construit e „pending”', () => {
    for (const s of PITCH_STEPS) expect(new Set(s.actions.map((a) => a.id)).size, s.id).toBe(s.actions.length)
    const all = PITCH_STEPS.flatMap((s) => s.actions.map((a) => ({ step: s.id, ...a })))
    for (const a of all) if (a.kind === 'scenario') expect(getScenario(a.scenario), a.scenario).not.toBeNull()
    expect(all.filter((a) => a.kind === 'scenario').map((a) => `${a.step}:${a.kind === 'scenario' ? a.scenario : ''}`)).toEqual(['intrarea:seara-grea', 'clipul:un-clip-explodeaza'])
    expect(all.flatMap((a) => (a.kind === 'say' ? [a.text] : []))).toEqual(['QM, send three more people from the gates to help at the northwest gate.', 'QM, I see an issue at bar six. What is it?', 'Send the restock order.', 'QM, send security.'])
    // what the later wave still has to build, shown as coming and never faked (wave 2 built the hard evening of steps 4 to 7)
    expect(all.filter((a) => a.kind === 'pending').map((a) => `${numberOf(a.step)}:${a.id}`)).toEqual([])
    // the hard evening is started and stopped from step 4, and the report from the ground is opened from step 7, before security is asked for
    expect(all.filter((a) => a.kind === 'scenario-stop').map((a) => `${numberOf(a.step)}:${a.id}`)).toEqual(['4:opreste-seara'])
    expect(stepOf('scandalul').actions.map((a) => a.kind)).toEqual(['open', 'say', 'open'])
    expect(ALLOWED_HREFS.has(CONTROL_INCIDENT)).toBe(true)
    expect(nearbyHrefs({ stepId: 'scandalul', length: 'full' })).toEqual([CONTROL_FULL, CONTROL_INCIDENT])
    expect(nearbyHrefs({ stepId: 'fraza', length: 'full' })).toEqual(['/prezentare/s/cinci', '/prezentare/s/seara'])
  })

  it('fiecare text al unui pas și al unei acțiuni există în dicționar, în ambele limbi, fără linie lungă de pauză', () => {
    const keys: Key[] = PITCH_STEPS.flatMap((s) => [s.title, ...s.say, ...(s.note ? [s.note] : []), ...s.actions.map((a) => a.label)])
    for (const m of MOVEMENTS) keys.push(`pz.mv.${m}` as Key)
    for (const k of keys) {
      expect(DICT.ro[k], `ro ${k}`).toBeTruthy()
      expect(DICT.en[k], `en ${k}`).toBeTruthy()
    }
    const pz = (Object.keys(DICT.ro) as Key[]).filter((k) => k.startsWith('pz.'))
    expect(pz.length).toBeGreaterThan(150)
    expect(Object.keys(DICT.en).filter((k) => k.startsWith('pz.')).sort()).toEqual([...pz].sort())
    for (const lang of ['ro', 'en'] as const) expect(pz.filter((k) => /[—–]/.test(DICT[lang][k]))).toEqual([])
    // every key of the module is used by a step or is a fixed text of the three screens: none belongs to a step that does not exist
    const ids = new Set<string>(PITCH_STEPS.map((s) => s.id))
    expect(pz.filter((k) => k.startsWith('pz.st.') && !ids.has(k.split('.')[2]))).toEqual([])
    expect(pz.filter((k) => k.startsWith('pz.st.') && !keys.includes(k))).toEqual([])
    expect(pz.filter((k) => k.startsWith('pz.act.') && !keys.includes(k))).toEqual([])
  })

  it('numele produsului de pe slide-uri vine dintr-o singură cheie', () => {
    expect(DICT.ro['pz.product']).toBe('Orbit Nibiru')
    expect(DICT.en['pz.product']).toBe('Orbit Nibiru')
    // no other text of the pitch spells the name out: renaming it is that one key
    expect((Object.keys(DICT.ro) as Key[]).filter((k) => k.startsWith('pz.') && k !== 'pz.product' && /Scena\b/.test(`${DICT.ro[k]} ${DICT.en[k]}`))).toEqual([])
  })
})

describe('starea: pași, lungime, rev', () => {
  it('pornește de la „neîncepută”; „Înainte” deschide primul pas, „Înapoi” de acolo nu are unde', () => {
    expect(NOT_STARTED).toMatchObject({ rev: 0, length: 'full', stepId: null, href: '', say: null, ackRev: 0 })
    expect(back(NOT_STARTED, NOW)).toEqual({ ok: false, code: 'AT_START' })
    const s = must(next(NOT_STARTED, NOW))
    expect(s).toMatchObject({ rev: 1, stepId: 'seara', href: '/prezentare/s/seara', updatedAt: NOW.toISOString(), epoch: NOW.toISOString() })
    expect(back(s, NOW)).toEqual({ ok: false, code: 'AT_START' })
  })

  it('„Înainte” parcurge toți cei 20 de pași în ordine și se oprește la ultimul; fiecare schimbare urcă rev cu unu', () => {
    let s = NOT_STARTED
    const seen: string[] = []
    for (let i = 0; i < 20; i++) {
      s = must(next(s, NOW))
      seen.push(s.stepId as string)
      expect(s.rev).toBe(i + 1)
      expect(s.href).toBe(PITCH_STEPS[i].href)
    }
    expect(seen).toEqual(PITCH_STEPS.map((x) => x.id))
    expect(next(s, NOW)).toEqual({ ok: false, code: 'AT_END' })
    expect(must(back(s, NOW)).stepId).toBe('biletul')
  })

  it('versiunea scurtă sare peste pasul 3 și peste tot ce nu e în ea, în ambele sensuri', () => {
    let s = must(setLength(NOT_STARTED, 'short', NOW))
    const seen: number[] = []
    for (;;) {
      const r = next(s, NOW)
      if (!r.ok) break
      s = r.state
      seen.push(numberOf(s.stepId as never))
    }
    expect(seen).toEqual([1, 2, 4, 5, 12, 13, 16, 17, 19, 20])
    expect(must(back(s, NOW)).stepId).toBe('biletul')
    // standing on a step that is not in the short version (the length was switched there): the neighbours are the nearest ones that are
    expect(neighbour('legatura', 'short', 1)).toBe('pagina')
    expect(neighbour('legatura', 'short', -1)).toBe('poarta')
    expect(neighbour('cinci', 'short', 1)).toBe('intrarea')
    expect(neighbour('cinci', 'full', 1)).toBe('intrarea')
    expect(neighbour('fraza', 'full', 1)).toBe('cinci')
    expect(neighbour('fraza', 'short', 1)).toBe('intrarea')
  })

  it('sare la orice pas; un pas necunoscut e refuzat și nu schimbă nimic', () => {
    expect(must(goStep(NOT_STARTED, 'intrarea', NOW))).toMatchObject({ rev: 1, stepId: 'intrarea', href: CONTROL_FULL })
    for (const bad of ['shop', '', null, 4, { id: 'seara' }]) expect(goStep(NOT_STARTED, bad, NOW)).toEqual({ ok: false, code: 'UNKNOWN_STEP' })
  })

  it('lungimea: aceeași din nou nu e o schimbare, alta urcă rev și păstrează pasul', () => {
    const s = must(goStep(NOT_STARTED, 'cinci', NOW))
    expect(must(setLength(s, 'full', NOW))).toBe(s)
    expect(must(setLength(s, 'short', LATER))).toMatchObject({ rev: 2, length: 'short', stepId: 'cinci', updatedAt: LATER.toISOString(), epoch: NOW.toISOString() })
    expect(setLength(s, 'medie', NOW)).toEqual({ ok: false, code: 'BAD_LENGTH' })
  })

  it('lista de adrese permise e făcută din pași și din acțiunile lor; o adresă străină e refuzată', () => {
    const s = must(goStep(NOT_STARTED, 'clipul', NOW))
    expect(must(openHref(s, '/consola/clipuri', NOW))).toMatchObject({ rev: 2, stepId: 'clipul', href: '/consola/clipuri' })
    for (const foreign of ['https://example.test/', '//example.test', '/consola/oameni', '/control', '/parola', '/prezentare/s/altceva', '/qr?act=x', 'javascript:alert(1)', '', null, 7]) {
      expect(ALLOWED_HREFS.has(foreign as string), String(foreign)).toBe(false)
      expect(openHref(s, foreign, NOW), String(foreign)).toEqual({ ok: false, code: 'HREF_NOT_ALLOWED' })
    }
    for (const step of PITCH_STEPS) {
      expect(ALLOWED_HREFS.has(step.href), step.id).toBe(true)
      for (const a of step.actions) if (a.kind === 'open') expect(ALLOWED_HREFS.has(a.href), a.id).toBe(true)
    }
    // every allowed address is a path on this site
    for (const h of ALLOWED_HREFS) expect(h).toMatch(/^\/[a-z]/)
  })

  it('propoziția pentru QM: curățată, purtând rev-ul ei, cu scena dusă la Event Control doar dacă nu e deja acolo', () => {
    const slide = must(goStep(NOT_STARTED, 'fraza', NOW))
    const said = must(relaySay(slide, '  QM,   send security.  ', NOW))
    expect(said).toMatchObject({ rev: 2, stepId: 'fraza', href: CONTROL_FULL, say: { rev: 2, text: 'QM, send security.' } })
    const again = must(relaySay(said, 'Yes', NOW))
    expect(again).toMatchObject({ rev: 3, href: CONTROL_FULL, say: { rev: 3, text: 'Yes' } })
    expect(relaySay(slide, '   ', NOW)).toEqual({ ok: false, code: 'EMPTY_SAY' })
    expect(relaySay(slide, 42, NOW)).toEqual({ ok: false, code: 'EMPTY_SAY' })
    expect(relaySay(slide, 'a'.repeat(401), NOW)).toEqual({ ok: false, code: 'SAY_TOO_LONG' })
    expect(must(relaySay(slide, 'a'.repeat(400), NOW)).say?.text).toHaveLength(400)
  })

  it('confirmarea ecranului: nu urcă rev, nu trece de rev, nu dă înapoi și nu ține de altă rulare', () => {
    const s = must(next(must(next(NOT_STARTED, NOW)), NOW))
    expect(s.rev).toBe(2)
    const a1 = ack(s, 1, s.epoch)
    expect(a1).toMatchObject({ rev: 2, ackRev: 1 })
    const a2 = ack(a1, 2, s.epoch)
    expect(a2).toMatchObject({ rev: 2, ackRev: 2 })
    expect(ack(a2, 1, s.epoch)).toBe(a2)
    expect(ack(a2, 2, s.epoch)).toBe(a2)
    expect(ack(s, 3, s.epoch)).toBe(s)
    expect(ack(s, 2, 'alta-rulare')).toBe(s)
    expect(ack(s, '2', s.epoch)).toBe(s)
    expect(ack(s, 1.5, s.epoch)).toBe(s)
    expect(ack(NOT_STARTED, 0, '')).toBe(NOT_STARTED)
    expect(tokenOf(s)).toBe(`${NOW.toISOString()}|2`)
  })

  it('oprirea duce înapoi la „neîncepută”, păstrează lungimea și nu trimite ecranul nicăieri', () => {
    const s = must(relaySay(must(setLength(must(goStep(NOT_STARTED, 'poarta', NOW)), 'short', NOW)), 'Yes', NOW))
    expect(must(stop(s, LATER))).toMatchObject({ rev: 4, stepId: null, href: '', say: null, length: 'short' })
    expect(stop(NOT_STARTED, NOW)).toEqual({ ok: false, code: 'NOT_STARTED' })
  })

  it('o stare stricată citită din stoc e „neîncepută”, iar una bună trece neschimbată', () => {
    for (const bad of [null, undefined, 'x', 3, {}, { rev: 'unu', length: 'full' }, { rev: 1, length: 'lunga' }]) expect(parseState(bad)).toBe(NOT_STARTED)
    const good = must(relaySay(must(goStep(NOT_STARTED, 'poarta', NOW)), 'Yes', NOW))
    expect(parseState(JSON.parse(JSON.stringify(good)))).toEqual(good)
    expect(parseState({ ...good, stepId: 'shop', href: 'https://example.test/' })).toMatchObject({ stepId: null, href: '' })
  })
})

describe('starea în stoc: jurnal, citire fără scriere, reset', () => {
  it('un stoc fără nimic salvat spune „neîncepută”, iar citirea nu scrie nimic', () => {
    const store = createMemoryStore()
    const before = changesOf(store)
    expect(pitchState(store)).toBe(NOT_STARTED)
    expect(pitchState(store)).toBe(NOT_STARTED)
    expect(changesOf(store)).toBe(before)
    expect(store.journal.all()).toEqual([])
  })

  it('fiecare apăsare scrie starea și o linie de jurnal „prezentare.*” cu etichetă în cuvinte', () => {
    const store = createMemoryStore()
    expect(runPitch(store, { type: 'next' }, NOW).ok).toBe(true)
    expect(runPitch(store, { type: 'go', stepId: 'poarta' }, NOW).ok).toBe(true)
    expect(runPitch(store, { type: 'say', text: 'QM, send security.' }, NOW).ok).toBe(true)
    expect(runPitch(store, { type: 'length', length: 'short' }, NOW).ok).toBe(true)
    expect(runPitch(store, { type: 'back' }, NOW).ok).toBe(true)
    expect(runPitch(store, { type: 'go', stepId: 'clipul' }, NOW).ok).toBe(true)
    expect(runPitch(store, { type: 'open', href: '/consola/clipuri' }, NOW).ok).toBe(true)
    expect(runPitch(store, { type: 'stop' }, NOW).ok).toBe(true)
    const events = store.journal.all()
    expect(events.map((e) => e.type)).toEqual(['prezentare.step', 'prezentare.step', 'prezentare.said', 'prezentare.length', 'prezentare.step', 'prezentare.step', 'prezentare.opened', 'prezentare.stopped'])
    expect(events.map((e) => e.data.rev)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    for (const e of events) {
      expect(e.type.startsWith('prezentare.')).toBe(true)
      expect(e.actor).toBe('owner')
      expect(e.synthetic).toBe(false)
      expect(String(e.data.label), e.type).toMatch(/^Telecomanda: .+\.$/)
      expect(String(e.data.label)).not.toMatch(/[—–]|prezentare\.|undefined/)
    }
    expect(events[0].data.label).toBe('Telecomanda: pasul 1 din 20.')
    expect(events[4].data.label).toBe('Telecomanda: pasul 4 din 20.')
    expect(pitchState(store)).toMatchObject({ rev: 8, stepId: null, length: 'short' })
  })

  it('o apăsare refuzată sau fără efect nu scrie nimic: nici stare, nici jurnal', () => {
    const store = createMemoryStore()
    const before = changesOf(store)
    expect(runPitch(store, { type: 'back' }, NOW)).toEqual({ ok: false, code: 'AT_START' })
    expect(runPitch(store, { type: 'open', href: 'https://example.test/' }, NOW)).toEqual({ ok: false, code: 'HREF_NOT_ALLOWED' })
    expect(runPitch(store, { type: 'go', stepId: 'nu-exista' }, NOW)).toEqual({ ok: false, code: 'UNKNOWN_STEP' })
    expect(runPitch(store, { type: 'length', length: 'full' }, NOW).ok).toBe(true)
    expect(runPitch(store, { type: 'say', text: '' }, NOW)).toEqual({ ok: false, code: 'EMPTY_SAY' })
    expect(runPitch(store, { type: 'stop' }, NOW)).toEqual({ ok: false, code: 'NOT_STARTED' })
    expect(changesOf(store)).toBe(before)
  })

  it('confirmarea ecranului se scrie o dată, fără linie de jurnal, și nu se mai scrie când nu e o noutate', () => {
    const store = createMemoryStore()
    runPitch(store, { type: 'next' }, NOW)
    const s = pitchState(store)
    const lines = store.journal.all().length
    expect(ackPitch(store, 1, s.epoch)).toMatchObject({ rev: 1, ackRev: 1 })
    const after = changesOf(store)
    expect(ackPitch(store, 1, s.epoch)).toMatchObject({ rev: 1, ackRev: 1 })
    expect(ackPitch(store, 9, s.epoch).ackRev).toBe(1)
    expect(ackPitch(store, 1, 'alta').ackRev).toBe(1)
    expect(changesOf(store)).toBe(after)
    expect(store.journal.all()).toHaveLength(lines)
  })

  it('apăsările telecomenzii nu apar ca notificări și nu cer nimănui să recitească pagina', () => {
    const store = freshStore(NOW)
    const head = liveSince(store, -1, 'organizator').seq
    runPitch(store, { type: 'next' }, NOW)
    runPitch(store, { type: 'say', text: 'Yes' }, NOW)
    const fresh = store.journal.all().filter((e) => e.type.startsWith('prezentare.'))
    expect(fresh).toHaveLength(2)
    for (const role of ['organizator', 'client', 'artist', 'echipa', 'post'] as Role[]) {
      for (const e of fresh) expect(showEvent(store, e, role, undefined)).toBeNull()
      expect(liveSince(store, head, role)).toMatchObject({ events: [], changed: false })
    }
  })

  it('resetul duce prezentarea înapoi la „neîncepută”; colecția ține de o grupă a listei de reset', () => {
    expect((Object.values(GROUPS).flat() as string[]).filter((n) => n === 'prezentare')).toEqual(['prezentare'])
    const store = freshStore(NOW)
    expect(previewReset(store, NOW).clean).toBe(true)
    runPitch(store, { type: 'go', stepId: 'aprobarea' }, NOW)
    ackPitch(store, 1, pitchState(store).epoch)
    const preview = previewReset(store, NOW)
    expect(preview.clean).toBe(false)
    expect(preview.rows).toEqual([{ group: 'scenarios', erased: 1, restored: 0 }])
    resetDemoData(store, LATER)
    expect(pitchState(store)).toBe(NOT_STARTED)
    expect(store.journal.all().filter((e) => e.type.startsWith('prezentare.'))).toEqual([])
    // a new run after the reset starts again from rev 1, and the stage tells it from the old one by its epoch
    runPitch(store, { type: 'next' }, LATER)
    expect(pitchState(store)).toMatchObject({ rev: 1, epoch: LATER.toISOString(), ackRev: 0 })
    expect(tokenOf(pitchState(store))).not.toBe(`${NOW.toISOString()}|1`)
  })
})

describe('acces: doar proprietarul', () => {
  it('niciun rol nu trece de poartă spre telecomandă, ecranul de scenă, slide-uri sau ruta lor', () => {
    const claims: { role: Role; sub: string }[] = [{ role: 'organizator', sub: '-' }, { role: 'client', sub: 'x' }, { role: 'artist', sub: 'andru' }, { role: 'echipa', sub: '-' }, { role: 'post', sub: 'DG' }]
    for (const claim of claims) for (const path of ['/telecomanda', '/prezentare/ecran', '/prezentare/s/seara', '/api/prezentare']) expect(roleAllowsPath(claim, path), `${claim.role} ${path}`).toBe(false)
  })

  it('pagina însăși refuză orice rol, organizatorul inclus', () => {
    const store = freshStore(NOW)
    expect(canView(store, { kind: 'owner' }, { page: 'prezentare' }, NOW)).toBe(true)
    expect(canView(store, { kind: 'role', claim: { role: 'organizator', sub: '-' } }, { page: 'prezentare' }, NOW)).toBe(false)
    expect(canView(store, null, { page: 'prezentare' }, NOW)).toBe(false)
  })
})
