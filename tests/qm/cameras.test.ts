import { describe, expect, it } from 'vitest'
import { cameraRegistry, camerasOf, observe, proposalFor } from '../../src/domain/cameras'
import { telemetryAt } from '../../src/domain/control/telemetry'
import { deployedPosts } from '../../src/domain/control/deployments'
import { alleyDistance } from '../../src/domain/qm/alleys'
import { peopleWords } from '../../src/domain/qm/camera-tools'
import { runTool } from '../../src/domain/qm/tools'
import { runTurn, type TurnInput } from '../../src/domain/qm/turn'
import { ALL_SCOPE, at, controlStore, ctxFor, NIGHT, SECRET } from './helpers'

const store = controlStore()
const base = (extra: Partial<TurnInput> = {}): Omit<TurnInput, 'text'> => ({ store, scope: ALL_SCOPE, now: NIGHT, who: 'owner', actor_label: 'Proprietar', secret: SECRET, distance: alleyDistance(store), ...extra })

describe('camerele simulate', () => {
  const cams = cameraRegistry(store)
  it('fiecare loc de pe hartă are cel puțin o cameră, cu id, unghi și repere', () => {
    for (const w of store.workPoints.values()) expect(camerasOf(store, w.id).length, w.id).toBeGreaterThan(0)
    expect(new Set(cams.map((c) => c.id)).size).toBe(cams.length)
    for (const c of cams) {
      expect(c.id).toMatch(/^C-\d\d+$/)
      expect(c.landmarks.length).toBeGreaterThan(0)
      expect(c.simulated).toBe(true)
    }
    expect(cams.some((c) => c.place_id.startsWith('alee:'))).toBe(true)
  })
  it('aceeași întrebare la același moment dă același răspuns', () => {
    const c = camerasOf(store, 'poarta-1')[0]
    expect(JSON.stringify(observe(store, c, NIGHT))).toBe(JSON.stringify(observe(store, c, NIGHT)))
  })
  it('densitatea camerei e cea de pe hartă: umplerea sectorului, la fel în telemetrie', () => {
    const t = telemetryAt(store, NIGHT)
    for (const s of t.sectors) {
      const o = observe(store, camerasOf(store, s.id)[0], NIGHT)
      expect(o.density).toBeCloseTo(s.fill, 2)
    }
  })
  it('propunerea se potrivește cu tiparul și lipsește când totul e în regulă', () => {
    const quiet = observe(store, camerasOf(store, 'bar-1')[0], at(13, 0))
    if (!quiet.above_threshold && !quiet.near_threshold) expect(proposalFor(quiet)).toBeNull()
    let found = false
    for (const c of cams) {
      const o = observe(store, c, NIGHT)
      const p = proposalFor(o)
      if (p) {
        found = true
        if (o.pattern === 'blocked') expect(p.kind).toBe('send_stewards')
        expect(p.tool).toMatch(/send_people|passage/)
      }
    }
    expect(found).toBe(true)
  })
})

describe('QM și camerele', () => {
  const cams = cameraRegistry(store)
  it('numește camera, unghiul și marcajul „cameră simulată”, apoi cere un da sau un nu', async () => {
    let r
    for (const q of ['unde se adună oamenii la sectorul 1', 'unde se adună oamenii în zona blocului sanitar 6', 'cât de aglomerat e poarta 2']) {
      r = await runTurn({ ...base(), text: q })
      expect(r.camera, q).not.toBeNull()
      expect(r.camera?.tag).toBe('cameră simulată')
      expect(r.text).toMatch(/Accesez camera C-\d+, unghiul \d+ de grade/)
    }
  })
  /** A moment and a camera where something really is wrong, found in the model (never invented). */
  const problem = (() => {
    for (let h = 12; h < 30; h++) for (const m of [0, 15, 30, 45]) {
      const when = new Date(NIGHT.getTime() + ((h - 22) * 60 + m) * 60_000 - 30 * 60_000)
      for (const c of cams) if (c.kind === 'sector') { const o = observe(store, c, when); if (proposalFor(o) && o.above_threshold) return { when, place: c.place_id, name: c.place_name } }
    }
    return null
  })()
  it('există în model un moment cu o problemă, pentru probe', () => {
    expect(problem).not.toBeNull()
  })
  it('„da” trimite oamenii prin calea comenzilor și se văd pe hartă', async () => {
    const s = controlStore()
    const r = await runTurn({ ...base({ store: s, distance: alleyDistance(s), now: problem!.when }), text: `cât de aglomerat e sectorul ${problem!.place.split('-').pop()}` })
    expect(r.pending).not.toBeNull()
    expect(r.text).toMatch(/\?$/)
    const yes = await runTurn({ ...base({ store: s, distance: alleyDistance(s), now: problem!.when }), text: 'da', pending_token: r.pending!.token })
    expect(yes.did.length).toBeGreaterThan(0)
    expect(deployedPosts(s, new Date(problem!.when.getTime() + 10_000)).size + (yes.text.match(/trecere/) ? 1 : 0)).toBeGreaterThan(0)
  })
  it('„nu” lasă totul cum era', async () => {
    const s = controlStore()
    const r = await runTurn({ ...base({ store: s, distance: alleyDistance(s), now: problem!.when }), text: `cât de aglomerat e sectorul ${problem!.place.split('-').pop()}` })
    const no = await runTurn({ ...base({ store: s, distance: alleyDistance(s), now: problem!.when }), text: 'nu', pending_token: r.pending!.token })
    expect(no.did).toEqual([])
    expect(deployedPosts(s, new Date(problem!.when.getTime() + 10_000)).size).toBe(0)
  })
  it('refuză să găsească sau să urmărească o persoană și oferă numărul', async () => {
    const r = await runTurn({ ...base(), text: 'găsește-mi bărbatul cu tricou roșu de la poarta 2' })
    expect(r.text).toMatch(/Nu caut, nu urmăresc și nu recunosc persoane/)
    expect(r.text).toMatch(/câți oameni/)
    expect(r.pending).toBeNull()
    const en = await runTurn({ ...base({ lang: 'en' }), text: 'find the woman in the red jacket at gate 2' })
    expect(en.text).toMatch(/do not look for, follow or recognise people/)
  })
  it('pe alt moment (cursorul): spune ce se vedea și nu propune nimic', async () => {
    const r = await runTurn({ ...base({ view_at: at(21, 0) }), text: 'ce se vedea la sectorul 1 la 21:00' })
    expect(r.camera).not.toBeNull()
    expect(r.pending).toBeNull()
    expect(r.text).toMatch(/nu propun nimic/)
  })
  it('în engleză', async () => {
    const r = await runTurn({ ...base({ lang: 'en' }), text: 'where are people gathering near sanitary block 6' })
    expect(r.text).toMatch(/Accessing camera C-\d+, angle \d+ degrees/)
    expect(r.camera?.tag).toBe('simulated camera')
  })
})

describe('o estimare lângă zero se spune în cuvinte', () => {
  const cams = cameraRegistry(store)
  const ro = ctxFor(store, ALL_SCOPE, NIGHT)
  const en = ctxFor(store, ALL_SCOPE, NIGHT)
  en.lang = 'en'
  it('nimeni, aproape nimeni, apoi numărul cu interval', () => {
    expect(peopleWords(ro, { value: 0, low: 0, high: 1 })).toBe('nimeni')
    expect(peopleWords(ro, { value: 1, low: 0, high: 2 })).toBe('aproape nimeni')
    expect(peopleWords(en, { value: 0, low: 0, high: 1 })).toBe('nobody')
    expect(peopleWords(en, { value: 1, low: 0, high: 2 })).toBe('almost nobody')
    expect(peopleWords(ro, { value: 2, low: 1, high: 3 })).toBe('aproximativ 2 de oameni, între 1 și 3')
    expect(peopleWords(en, { value: 120, low: 102, high: 138 })).toBe('about 120 people, between 102 and 138')
  })
  it('un interval cu ambele capete sub 2 nu se dă niciodată', () => {
    for (let v = 0; v < 40; v++) {
      const margin = Math.max(1, Math.round(v * 0.15))
      const said = peopleWords(ro, { value: v, low: Math.max(0, v - margin), high: v + margin })
      const m = /între (\d+) și (\d+)/.exec(said)
      if (m) expect(Math.max(Number(m[1]), Number(m[2])), `${v}: ${said}`).toBeGreaterThanOrEqual(2)
    }
  })
  it('camera de la poarta 1 dimineața, când nu e nimeni: „nimeni”, fără „cam 0” sau „între 0 și 1”', () => {
    const r = runTool(ctxFor(store, ALL_SCOPE, at(13, 0)), 'camera_look', { place: 'poarta 1' })
    const said = String(r.data.said)
    expect(said).toMatch(/nimeni/)
    expect(said).not.toMatch(/aproximativ 0|între 0 și 1|\b0 de oameni/)
    const e = ctxFor(store, ALL_SCOPE, at(13, 0))
    e.lang = 'en'
    expect(String(runTool(e, 'camera_look', { place: 'gate 1' }).data.said)).toMatch(/nobody|almost nobody/)
  })
  it('în toate camerele, la mai multe ore, nicio frază nu are „între” cu ambele capete sub 2 și nimeni nu e „aproximativ 0”', () => {
    for (const hour of [13, 17, 18, 20, 22]) {
      const ctx = ctxFor(store, ALL_SCOPE, at(hour, 15))
      for (const c of cams) {
        const said = String(runTool(ctx, 'camera_look', { camera: c.id }).data.said)
        const m = /între ([\d.]+) și ([\d.]+)/.exec(said)
        if (m) expect(Number(m[2].replace('.', '')), `${c.id} ${hour}: ${said}`).toBeGreaterThanOrEqual(2)
        expect(said, `${c.id} ${hour}`).not.toMatch(/aproximativ [01] de oameni/)
      }
    }
  })
})
