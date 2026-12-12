import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ALL_SCOPE, scopeOf } from '../../src/domain/control/scope'
import { controlView } from '../../src/domain/control/view'
import { departmentCsv, DEPARTMENT_TABLES, isDepartmentTable } from '../../src/domain/departament/export'
import { departmentHome } from '../../src/domain/departament/home'
import { writeIngest } from '../../src/domain/ingest/config'
import { loadLiveFeed } from '../../src/domain/ingest/feed'
import { MemorySink } from '../../src/domain/ingest/sink'
import { createHandoff } from '../../src/domain/mesaje/handoffs'
import { scanAtGate } from '../../src/domain/porti/scan'
import { at } from '../control/helpers'
import { gateOf } from '../acreditari/helpers'
import { withEvent } from '../evenimente/helpers'
import { postOf } from '../mesaje/helpers'
import { world } from '../oameni/helpers'

const T = at(21, 0)
const home = (store: Parameters<typeof departmentHome>[0], dep: string, scope = ALL_SCOPE) => {
  const r = departmentHome(store, scope, dep, T)
  if (!r.ok) throw new Error(r.errors[0].code)
  return r.value
}
/** The rows of a file without the BOM and the header. */
const rowsOf = (body: string): string[][] => body.replace(/^﻿/, '').split('\r\n').filter(Boolean).slice(1).map((l) => l.split(';'))
const headerOf = (body: string): string[] => body.replace(/^﻿/, '').split('\r\n')[0].split(';')

describe('tabelele casei departamentului, ca fișiere CSV', () => {
  it('șase tabele, fiecare cu antet; un nume necunoscut nu e tabel', () => {
    expect(DEPARTMENT_TABLES).toEqual(['oameni', 'cereri', 'probleme', 'sarcini', 'stoc', 'buget'])
    expect(isDepartmentTable('oameni')).toBe(true)
    expect(isDepartmentTable('altceva')).toBe(false)
    const { store } = world()
    // a department that has bars or stands and an account, so that every table exists
    const v = [...store.departments.values()].filter((d) => d.enabled).map((d) => home(store, d.id)).find((x) => x.stock && x.budget)!
    expect(v).toBeDefined()
    for (const t of DEPARTMENT_TABLES) {
      const f = departmentCsv(v, t)
      expect(f, t).not.toBeNull()
      expect(f!.body.startsWith('﻿')).toBe(true)
      expect(f!.filename).toMatch(/^scena-departament-.*\.csv$/)
    }
  })

  it('oamenii: un rând pe post, cu starea așa cum o arată pagina', () => {
    const { store } = world()
    const v = home(store, 'dep-47')
    const f = departmentCsv(v, 'oameni')!
    expect(rowsOf(f.body)).toHaveLength(v.people.posts)
    expect(headerOf(f.body)).toContain('Stare')
    expect(f.body).toContain(v.people.lines[0].post_id)
  })

  it('cererile: primite și trimise, cu starea, termenul și motivul refuzului', () => {
    const { store } = world()
    const crowd = postOf(store, '47')
    const r = createHandoff(store, scopeOf(store, crowd.id), { from_post_id: crowd.id, to_department_id: 'dep-46', subject: 'Zece oameni; la poarta 2', due: '2026-11-27T18:00:00.000Z' }, T)
    if (!r.ok) throw new Error('cerere')
    const out = departmentCsv(home(store, 'dep-47'), 'cereri')!
    const inn = departmentCsv(home(store, 'dep-46'), 'cereri')!
    expect(out.body).toContain('"Zece oameni; la poarta 2"')
    expect(rowsOf(out.body).some((c) => c[0] === 'trimisă')).toBe(true)
    expect(rowsOf(inn.body).some((c) => c[0] === 'primită')).toBe(true)
  })

  it('problemele, stocul și sarcinile poartă sursa cifrelor pe fiecare rând: simulare în simulare', () => {
    const { store } = world()
    const some = [...store.departments.values()].filter((d) => d.enabled).map((d) => home(store, d.id)).filter((v) => v.problems && v.problems.length > 0)[0]
    const f = departmentCsv(some, 'probleme')!
    expect(headerOf(f.body)).toContain('Sursa cifrelor')
    expect(rowsOf(f.body).length).toBe(some.problems!.length)
    for (const row of rowsOf(f.body)) expect(row.at(-1)).toBe('simulare (date de test)')
  })

  it('un eveniment pregătit are doar tabelul oamenilor: restul nu există acolo, nu se inventează', () => {
    const { view } = withEvent('conferinta')
    const dep = [...view.departments.values()][0].id
    const v = home(view, dep)
    expect(v.mode).toBe('event')
    expect(departmentCsv(v, 'oameni')).not.toBeNull()
    for (const t of ['cereri', 'probleme', 'sarcini', 'stoc', 'buget'] as const) expect(departmentCsv(v, t), t).toBeNull()
  })
})

describe('casa în Live ca și în Simulare: fiecare cifră trece prin vederea unică, cu sursa pe ea', () => {
  async function inSource(source: 'simulator' | 'live', withEvents: boolean) {
    const w = world()
    writeIngest(w.store, { source })
    const sink = new MemorySink()
    if (withEvents) {
      const tickets = [...w.store.tickets.values()].map((t) => t.barcode)
      for (let i = 0; i < 4; i++) await scanAtGate(w.store, sink, { code: tickets[i], gate: gateOf(w), zone: 'perimetru', dir: 'in' }, new Date(T.getTime() - (i + 1) * 20_000))
    }
    await loadLiveFeed(w.store, sink, T)
    return w.store
  }

  for (const [source, withEvents] of [['simulator', false], ['live', true], ['live', false]] as const) {
    it(`${source}${withEvents ? ' cu evenimente' : ' fără evenimente'}: stocul și problemele sunt cele din Event Control, sursa e a vederii`, async () => {
      const store = await inSource(source, withEvents)
      const ctl = controlView(store, T, ALL_SCOPE, null)
      const issueKeys = new Set(ctl.issues.map((i) => i.key))
      let withStock = 0
      for (const d of [...store.departments.values()].filter((x) => x.enabled)) {
        const v = home(store, d.id)
        expect(v.data?.source ?? null, d.id).toBe(ctl.data?.source ?? 'simulator')
        expect(v.data?.no_data ?? false, d.id).toBe(ctl.data?.no_data ?? false)
        for (const p of v.problems ?? []) expect(issueKeys.has(p.key), `${d.id} ${p.key}`).toBe(true)
        for (const place of v.stock?.places ?? []) {
          withStock++
          const shown = ctl.stock.find((s) => s.id === place.id)
          expect(shown, place.id).toBeDefined()
          expect(place.level, place.id).toBeCloseTo(shown!.stock, 5)
        }
        // the file says where the figures come from, row by row
        const word = source === 'simulator' ? 'simulare (date de test)' : 'live'
        const f = departmentCsv(v, 'probleme')
        for (const row of rowsOf(f!.body)) expect(row.at(-1)!.startsWith(word), `${d.id}: ${row.at(-1)}`).toBe(true)
      }
      expect(withStock).toBeGreaterThan(0)
      // a live source that sent nothing has no problem to list as a fact, here as in the file
      if (source === 'live' && !withEvents) for (const d of [...store.departments.values()].filter((x) => x.enabled)) expect(home(store, d.id).problems, d.id).toEqual([])
    })
  }
})

describe('ruta de export a casei departamentului', () => {
  const src = readFileSync('src/app/consola/export/[pagina]/[tabel]/route.ts', 'utf8')
  it('deschide aceeași ușă ca pagina: canView pe „departament”, 403 înaintea oricăror date', () => {
    const at = src.indexOf("pagina === 'departament'")
    expect(at).toBeGreaterThan(-1)
    const block = src.slice(at, src.indexOf("pagina === 'oameni'"))
    expect(block).toContain("page: 'departament'")
    expect(block.indexOf('403')).toBeGreaterThan(-1)
    expect(block.indexOf("page: 'departament'")).toBeLessThan(block.indexOf('departmentCsv('))
  })
  it('evenimentul vine din linkul invitatului sau din cererea organizatorului, nu din cookie', () => {
    expect(src).toContain('inviteeView(')
    expect(src).not.toContain('cookies(')
  })
})
