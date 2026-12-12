import { describe, expect, it } from 'vitest'
import { recordAttempt } from '../../src/domain/antifrauda/attempts'
import { startLaunch } from '../../src/domain/antifrauda/launch'
import { signalsToday } from '../../src/domain/consola/signals'
import { SOURCE_LABEL, SOURCES } from '../../src/domain/consola/types'
import { ingestDocument } from '../../src/domain/juridic/ingest'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { applyMove } from '../../src/domain/logistica/move'
import { createMemoryStore } from '../../src/domain/store'
import { answerQuestion } from '../../src/domain/suport/answer'
import { keywordClassifier } from '../../src/domain/suport/classifier'
import { openTwinStore } from '../../src/twin/context'
import { attempt } from '../antifrauda/helpers'
import { prepare, newStore as lansareStore } from '../lansare/helpers'
import { addDayTickets, setup as logisticaSetup } from '../logistica/helpers'
import { IOANA, NOW, setup as shopSetup } from '../recomandari/helpers'

const of = (store: Parameters<typeof signalsToday>[0], source: string, now = NOW) => signalsToday(store, now).filter((s) => s.source === source)

describe('semnalele „Ce arde azi”', () => {
  it('un magazin gol nu are niciun semnal', () => {
    expect(signalsToday(createMemoryStore(), NOW)).toEqual([])
  })

  it('juridic: fiecare contradicție din documentele inventate e un semnal de gravitate 3 care duce la Juridic', () => {
    const found = of(lansareStore(), 'juridic')
    expect(found).toHaveLength(4)
    for (const s of found) expect(s).toMatchObject({ severity: 3, href: '/consola/juridic', due_at: null })
    // the key travels with the signal, so the page can name the rule the way a person reads it
    expect(found.map((s) => s.rule_key).sort()).toEqual(['age', 'checkin.fee', 'personalize.deadline', 'refund.deadline'])
    expect(found.map((s) => s.title).sort()).toEqual(['Contradicție la „age”', 'Contradicție la „checkin.fee”', 'Contradicție la „personalize.deadline”', 'Contradicție la „refund.deadline”'])
    expect(found.find((s) => s.title.includes('age'))?.detail).toBe('16 în Regulamentul Festivalului Marea Albastră 2027 și 18 în Regulamentul campaniei Valul de Vară')
  })

  it('juridic: regulile de confirmat sunt un semnal de gravitate 1 pe document', async () => {
    const store = createMemoryStore()
    const r = await ingestDocument(store, { name: 'Document nou', text: 'Taxa de check-in este de 20 RON.\nCererea de rambursare se depune în termen de 14 zile.', dataset: 'inventat' }, patternExtractor, NOW)
    if (!r.ok) throw new Error('ingest')
    const [s] = of(store, 'juridic')
    expect(s).toMatchObject({ severity: 1, title: 'Reguli de confirmat în „Document nou”', href: '/consola/juridic' })
    expect(s.detail).toContain('2 reguli')
  })

  it('suport: caz deschis 2, iar pentru conflict 3; închis dispare', async () => {
    const store = shopSetup()
    const barcode = [...store.tickets.values()].find((t) => t.customer_email === IOANA)?.barcode as string
    const deps = { classifier: keywordClassifier }
    await answerQuestion(store, { barcode, question: 'Pot transfera biletul altcuiva?' }, deps, NOW)
    await answerQuestion(store, { barcode, question: 'Ce fac dacă rambursarea durează mai mult?' }, deps, NOW)
    const cases = of(store, 'suport')
    expect(cases.map((s) => s.severity).sort()).toEqual([2, 3])
    expect(cases.every((s) => s.href === '/consola/suport')).toBe(true)
    const conflict = cases.find((s) => s.severity === 3)
    expect(conflict?.detail).toContain('se contrazic')
    for (const c of store.cases.values()) store.cases.set(c.id, { ...c, status: 'closed' })
    expect(of(store, 'suport')).toEqual([])
  })

  it('clipuri: clipurile marcate așteaptă moderarea, pe campanie', () => {
    const store = openTwinStore()
    // the seeded campaign already holds one clip with an invented jump in views
    const [seeded] = of(store, 'clipuri')
    expect(seeded).toMatchObject({ severity: 2, title: '1 clip așteaptă moderarea' })
    const clip = [...store.clips.values()].find((c) => c.moderation === 'none')
    if (!clip) throw new Error('no clip')
    store.clips.set(clip.id, { ...clip, moderation: 'flagged' })
    const [s] = of(store, 'clipuri')
    expect(s).toMatchObject({ severity: 2, title: '2 clipuri așteaptă moderarea', href: `/consola/clipuri?c=${encodeURIComponent(clip.campaign_id)}` })
    for (const c of store.clips.values()) store.clips.set(c.id, { ...c, moderation: 'cleared' })
    expect(of(store, 'clipuri')).toEqual([])
  })

  it('anti-fraudă: lansare activă cu încercări oprite, doar cât timp lansarea merge și încercarea nu e deblocată', () => {
    const store = shopSetup()
    const stopped = attempt({ email: 'oprit@example.test', device_id: 'x', card_fingerprint: 'fp-12345678', quantity: 6 })
    store.attempts.set(stopped.cart_id, { attempt: stopped, score: 55, reasons: [], decision: 'verificare', scored_at: NOW.toISOString(), verification_code: '123456', verified: false, cleared: false, synthetic: true, simulated: false })
    expect(of(store, 'antifrauda')).toEqual([])
    startLaunch(store, {}, 'test', new Date(NOW.getTime() - 60_000))
    const [s] = of(store, 'antifrauda')
    expect(s).toMatchObject({ severity: 2, title: 'Lansare în desfășurare: 1 încercare oprită', href: '/consola/anti-frauda' })
    const held = store.attempts.get(stopped.cart_id)
    if (!held) throw new Error('attempt')
    store.attempts.set(stopped.cart_id, { ...held, cleared: true })
    expect(of(store, 'antifrauda')).toEqual([])
  })

  it('anti-fraudă: o rețea de trei conturi pe același dispozitiv e un semnal de gravitate 2', () => {
    const store = shopSetup()
    for (const email of ['a@example.test', 'b@example.test', 'c@example.test']) recordAttempt(store, attempt({ email, device_id: 'dev-comun-123456' }), NOW)
    const [s] = of(store, 'antifrauda')
    expect(s).toMatchObject({ severity: 2, title: 'Rețea de 3 conturi legate între ele', href: '/consola/anti-frauda' })
  })

  it('logistica: sarcina întârziată 3, cea din următoarele 3 zile 2, cea îndepărtată sau făcută niciunul', () => {
    const store = logisticaSetup()
    const task = (id: string, due_at: string, status: 'de_facut' | 'facut' = 'de_facut') => store.tasks.set(id, { id, title: `Sarcina ${id}`, owner: 'Producție', due_at, source: {}, status })
    task('t1', '2026-11-25T10:00')
    task('t2', '2026-11-28T12:00')
    task('t3', '2026-11-29T12:00')
    task('t4', '2026-12-30T00:00')
    task('t5', '2026-11-20T00:00', 'facut')
    const found = of(store, 'logistica')
    expect(found.map((s) => [s.severity, s.due_at])).toEqual([[3, '2026-11-25T10:00'], [2, '2026-11-28T12:00'], [2, '2026-11-29T12:00']])
    expect(found[0].title).toBe('Sarcină întârziată: Sarcina t1')
    expect(found[1].title).toBe('Sarcină în următoarele 3 zile: Sarcina t2')
    expect(found[0].href).toBe('/consola/logistica')
  })

  it('logistica: un concert mutat în ultimele 24 de ore, cu numărul de fani anunțați', () => {
    const store = logisticaSetup()
    addDayTickets(store, ['unu@example.test', 'doi@example.test'])
    const moved = applyMove(store, 'slot:a2', '2027-07-08T20:30', 'test', NOW)
    expect(moved.ok).toBe(true)
    const [s] = of(store, 'logistica')
    expect(s).toMatchObject({ severity: 1, title: 'Program mutat: Trupa Nisipul Cântă', href: '/consola/suport' })
    expect(s.detail).toBe('De la 8 iulie, 20:00 la 8 iulie, 20:30. 2 fani anunțați.')
    expect(of(store, 'logistica', new Date(NOW.getTime() + 25 * 3_600_000))).toEqual([])
  })

  it('lansare: o pregătire cu ceva de rezolvat e un semnal de gravitate 1, iar regulile ei nu se numără și la Juridic', async () => {
    const store = lansareStore()
    await prepare(store)
    const [s] = of(store, 'lansare')
    // the link opens that draft, not the newest one (UX-008)
    expect(s).toMatchObject({ severity: 1, title: 'Lansarea „Festivalul de Test 2027” nu e pregătită' })
    expect(s.href).toMatch(/^\/consola\/lansare\?cod=[^&]+$/)
    expect(`launch:${decodeURIComponent(s.href.split('cod=')[1])}`).toBe(s.id.replace(/^lansare:pregatire:/, ''))
    expect(s.detail).toContain('reguli de confirmat')
    expect(of(store, 'juridic').some((x) => x.id.startsWith('juridic:pending:'))).toBe(false)
  })

  it('recomandări: stocul fără nicio ofertă acceptată e un singur semnal de gravitate 1', () => {
    const store = openTwinStore()
    const found = of(store, 'recomandari')
    expect(found).toHaveLength(1)
    expect(found[0]).toMatchObject({ severity: 1, title: '9 articole au stoc și nicio ofertă acceptată', href: '/consola/recomandari' })
    expect(createMemoryStore().products.size).toBe(0)
  })

  it('ordinea: gravitate descrescător, apoi termenul (cei fără termen la urmă), apoi titlul', () => {
    const store = logisticaSetup()
    const task = (id: string, due_at: string) => store.tasks.set(id, { id, title: `Sarcina ${id}`, owner: 'P', due_at, source: {}, status: 'de_facut' })
    task('b', '2026-11-20T00:00')
    task('a', '2026-11-24T00:00')
    const all = signalsToday(store, NOW)
    for (let i = 1; i < all.length; i++) expect(all[i - 1].severity).toBeGreaterThanOrEqual(all[i].severity)
    const sev3 = all.filter((s) => s.severity === 3)
    expect(sev3.map((s) => s.due_at)).toEqual(['2026-11-20T00:00', '2026-11-24T00:00', null, null, null, null])
    const titles = sev3.filter((s) => s.due_at === null).map((s) => s.title)
    expect(titles).toEqual([...titles].sort((x, y) => x.localeCompare(y, 'ro')))
  })

  it('nu scrie nimic în magazin și are un id unic și stabil pe semnal', () => {
    const store = openTwinStore()
    const before = store.journal.all().length
    const a = signalsToday(store, NOW)
    const b = signalsToday(store, NOW)
    expect(store.journal.all().length).toBe(before)
    expect(a.map((s) => s.id)).toEqual(b.map((s) => s.id))
    expect(new Set(a.map((s) => s.id)).size).toBe(a.length)
  })

  it('fiecare sursă are o etichetă în română', () => {
    for (const s of SOURCES) expect(SOURCE_LABEL[s]).toBeTruthy()
  })
})
