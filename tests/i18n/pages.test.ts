import { createElement, type ReactElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { lei, num } from '../../src/components/bani/parts'
import { EuApp } from '../../src/components/eu/eu-app'
import { SentTile } from '../../src/components/jackpot/workbench'
import { adviceAt } from '../../src/domain/bani/advice'
import { setRevenueFeed } from '../../src/domain/bani/feed'
import { partnersView } from '../../src/domain/bani/partners'
import { lessonsOf, reportFacts, templateReport } from '../../src/domain/bani/report'
import { revenueView } from '../../src/domain/bani/revenue'
import { tablesOf } from '../../src/domain/bani/tables'
import { DAY_LABELS } from '../../src/domain/control/programme'
import { productsOf } from '../../src/domain/financiar/stock-profile'
import { writeIngest } from '../../src/domain/ingest/config'
import { sendJackpotBatch } from '../../src/domain/jackpot/clips'
import { diffNote } from '../../src/domain/jackpot/content-check'
import { generateConcepts } from '../../src/domain/jackpot/generate'
import { localVariants } from '../../src/domain/jackpot/local-generator'
import { AI_LABEL, BRAIN_LABEL, type Concept } from '../../src/domain/jackpot/types'
import { SCENARIOS } from '../../src/domain/scenarii/catalog'
import { wallState } from '../../src/domain/scenarii/wall'
import { DEMO_MARK } from '../../src/domain/studio/types'
import { clipsFor } from '../../src/domain/studio/views'
import { euView } from '../../src/domain/teren/eu'
import { DICT } from '../../src/lib/i18n'
import { LangProvider } from '../../src/lib/i18n/client'
import { lookup, tr } from '../../src/lib/i18n/glossary-pages'
import { at, controlStore } from '../control/helpers'
import { actOf, newStore, readyModel, whoCreator, whoOwner } from '../studio/helpers'

// the language switch of the phone page asks for the router; outside the app it gets a stand-in
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: () => undefined }) }))

const NOW = at(22, 14)
const RO_WORDS = /\b(și|sau|din|pentru|către|până|după|oameni|zile|nicio|niciun|încă|acum|trimite|cere|mută)\b/i
const missing = (texts: Iterable<string>): string[] => [...new Set(texts)].filter((t) => lookup(t) === null)
const en = (el: ReactElement) => renderToStaticMarkup(createElement(LangProvider, { lang: 'en' } as { lang: 'en'; children: ReactElement }, el))

describe('glosarul paginilor: tot ce dă domeniul pe ecran are o traducere', () => {
  const store = controlStore()

  it('zilele festivalului și produsele barurilor și standurilor', () => {
    expect(missing(Object.values(DAY_LABELS))).toEqual([])
    expect(tr('en', 'Joi 9 iulie')).toBe('Thursday 9 July')
    const names = [...productsOf('bar-2', 'bar', 1), ...productsOf('stand-1', 'stand', 1)].flatMap((p) => [p.name, p.unit]).filter((u) => u !== 'L' && u !== 'kg')
    expect(missing(names)).toEqual([])
  })

  it('notele, etichetele de zi și titlurile exporturilor, în simulare și în Live', () => {
    const sim = revenueView(store, NOW)
    expect(missing([sim.note, sim.compare?.previous_label ?? '', ...sim.days.map((d) => d.label), ...sim.products.map((p) => p.name)])).toEqual([])
    expect(missing([partnersView(store, NOW).note])).toEqual([])
    const p = partnersView(store, NOW).rows[0]
    const titles = [...tablesOf(store, NOW, 'venituri'), ...tablesOf(store, NOW, 'parteneri', p.id), ...tablesOf(store, NOW, 'raport')].map((t) => t.title)
    expect(missing(titles)).toEqual([])
    const live = controlStore()
    writeIngest(live, { source: 'live' })
    const lv = revenueView(live, NOW)
    expect(missing([lv.note, lv.compare?.previous_label ?? ''])).toEqual([])
    setRevenueFeed(live, { at: NOW.getTime(), today: '2026-07-09', previous: '2026-07-08', minutes: [], days: [], failed: true })
    expect(missing([revenueView(live, NOW).note, partnersView(live, NOW).note])).toEqual([])
  })

  it('titlurile panourilor din peretele regiei, pentru fiecare scenariu și dispunere', () => {
    const titles = SCENARIOS.flatMap((s) => ['scenariu', 'eveniment'].flatMap((layout) => wallState(store, NOW, { scenario: s.id, layout }).panes.map((p) => p.title)))
    expect(titles.length).toBeGreaterThan(10)
    expect(missing(titles)).toEqual([])
  })

  it('Jackpot: creierul, notele de editare, eticheta AI și anunțurile variantei locale', async () => {
    const brief = { song: 'Valul', mood: 'pop', theme: '', platform: 'tiktok' as const, lang: 'ro' as const, tones: ['pov' as const], count: 3 }
    const local = await generateConcepts(null, { model_id: 'm', ...brief }, 'Vlad Nistor')
    const [a, b] = localVariants(brief, 'Vlad Nistor') as Concept[]
    const edited: Concept = { ...a, hook: `${a.hook}!`, caption: b.caption, beats: a.beats.map((x, i) => (i === 1 ? { ...x, seconds: x.seconds + 1 } : x)) }
    const notes = [diffNote(null, a, 'Editor conținut live'), diffNote(a, a, 'Editor conținut live'), diffNote(a, edited, 'Editor conținut live')]
    expect(missing([BRAIN_LABEL.local, AI_LABEL, DEMO_MARK, local.notice ?? '', local.diag, ...notes])).toEqual([])
    expect(tr('en', notes[2])).toBe('Edited by Editor conținut live: hook, length of beat 2, caption.')
  })

  it('un text pe care nu-l știe (al unei persoane, un nume) rămâne neschimbat, iar româna nu trece prin glosar', () => {
    expect(tr('en', 'Coadă lungă la bar, vă rog')).toBe('Coadă lungă la bar, vă rog')
    expect(tr('ro', 'Joi 9 iulie')).toBe('Joi 9 iulie')
  })
})

describe('banii în engleză: aceleași cifre, alte cuvinte', () => {
  const store = controlStore()

  it('lei și numere după limbă, româna neschimbată', () => {
    expect(lei(1234500)).toBe('12.345 lei')
    expect(lei(1234500, 'en')).toBe('RON\u00a012,345')
    expect(num(12345)).toBe('12.345')
    expect(num(12345, 'en')).toBe('12,345')
    expect(lei(null, 'en')).toBe('n/a')
  })

  it('recomandările: aceleași id-uri și cifre, textele în engleză', () => {
    const ro = adviceAt(store, NOW)
    const enList = adviceAt(store, NOW, 'en')
    expect(ro.length).toBeGreaterThan(0)
    expect(enList.map((a) => a.id)).toEqual(ro.map((a) => a.id))
    enList.forEach((a, i) => {
      expect(a.figures).toHaveLength(ro[i].figures.length)
      for (const text of [a.title, a.action, a.confirm_label, a.effect, ...a.figures.map((f) => f.label)]) expect(text, text).not.toMatch(RO_WORDS)
      expect(a.figures.map((f) => f.value).join(' ')).not.toMatch(/\blei\b|simulat\b/)
    })
    expect(enList.some((a) => a.figures.some((f) => f.value.includes('(simulated)')))).toBe(true)
  })

  it('raportul: rezumatul românesc e cel de dinainte, cel englezesc spune că cifrele sunt simulate', () => {
    const f = reportFacts(store, NOW)
    expect(templateReport(f, 'ro')).toBe(templateReport(f))
    expect(lessonsOf(f, 'ro')).toEqual(f.lessons)
    const text = templateReport(f, 'en')
    expect(text).toMatch(/^After-event report, up to /)
    expect(text).toContain('The figures are simulated.')
    expect(text).toContain('from test orders')
    expect(text).not.toMatch(RO_WORDS)
    expect(text).not.toMatch(/[—–]/)
    expect(lessonsOf(f, 'en')).toHaveLength(f.lessons.length)
  })

  it('fiecare cheie a paginilor are text în ambele limbi', () => {
    const keys = Object.keys(DICT.en).filter((k) => k.startsWith('pg.'))
    expect(keys.length).toBeGreaterThan(300)
    for (const k of keys) expect(DICT.ro[k as keyof typeof DICT.ro], k).toBeTruthy()
  })
})

describe('ecranele în engleză', () => {
  it('un clip Jackpot trimis: starea, creierul, nota de editare și eticheta AI', () => {
    const s = newStore()
    const r = readyModel(s)
    const brief = { song: 'Valul', mood: 'pop', theme: '', platform: 'tiktok' as const, lang: 'ro' as const, tones: ['pov' as const], count: 3 }
    const out = sendJackpotBatch(s, whoCreator(s), { model_id: r.model_id, brief, brain: 'local', variants: localVariants(brief, actOf(s).name).slice(0, 1).map((c) => ({ concept: c, original: c, style_id: 'grid' })) }, r.ready_at)
    if (!out.ok) throw new Error(out.errors[0].message)
    const row = clipsFor(s, whoOwner(s), r.ready_at).filter((c) => c.jackpot)[0]
    const html = en(createElement(SentTile, { clip: row, exportable: false }))
    expect(html).toContain('Sent for approval')
    expect(html).toContain('local version')
    expect(html).toContain('Unchanged by')
    expect(html).toContain('AI-generated content')
    expect(html).toContain('Requested by')
    expect(html).not.toMatch(/Cerut de|Trimis la aprobare|conținut generat/)
  })

  it('pagina de telefon a unui post: secțiunile, cardul de acum, tura și butonul de pontaj', () => {
    const store = controlStore()
    const post = [...store.posts.values()].filter((p) => p.level === 'executie' && p.department_id === 'dep-47').sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))[0]
    const v = euView(store, post.id, NOW)
    if (!v) throw new Error('no view')
    const html = en(createElement(EuApp, { initial: v }))
    for (const word of ['Now', 'Tasks', 'Messages', 'Map', 'Report', 'Nothing asked right now', 'My shift', 'Your place', 'connecting']) expect(html, word).toContain(word)
    expect(html).toMatch(/I&#x27;m at my post|Checked in at/)
    expect(html).not.toMatch(/Nimic cerut|Sunt la post|Tura mea|Raportează|conectat/)
    // in Romanian the page reads as before
    const ro = renderToStaticMarkup(createElement(EuApp, { initial: v }))
    expect(ro).toContain('Nimic cerut acum')
    expect(ro).toContain('Sunt la post')
  })
})
