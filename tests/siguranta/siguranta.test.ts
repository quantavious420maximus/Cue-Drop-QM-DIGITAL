import { describe, expect, it } from 'vitest'
import { OWNER, type Access } from '../../src/domain/acces/access'
import { postSub } from '../../src/domain/acces/token'
import { deployedPosts } from '../../src/domain/control/deployments'
import { issuesAt } from '../../src/domain/control/issues'
import { controlView } from '../../src/domain/control/view'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { telemetryAt } from '../../src/domain/control/telemetry'
import { FLOW_PER_M_PER_MIN, REACTION_SECONDS } from '../../src/domain/siguranta/constants'
import { BOUNDS, checkThresholds, DEFAULT_THRESHOLDS, densityRow, effectiveThresholds, resetThresholds, sectorArea, setThresholds, stepOf } from '../../src/domain/siguranta/density'
import { askEnd, askStart, confirmEnd, confirmStart, instructionFor, type Actor } from '../../src/domain/siguranta/evacuation'
import { mayEvacuate } from '../../src/domain/siguranta/access'
import { computePlan } from '../../src/domain/siguranta/plan'
import { evacuationProgress } from '../../src/domain/siguranta/progress'
import { activeEvacuation, evacuationAt, sigurantaState } from '../../src/domain/siguranta/state'
import { terenState } from '../../src/domain/teren/state'
import { at, controlStore, countedStore, setControl } from '../control/helpers'

const NOW = at(22, 14)
const SECRET = 'test-secret-siguranta'
const org: Access = { kind: 'role', claim: { role: 'organizator', sub: '-' } }
const asPost = (id: string): Access => ({ kind: 'role', claim: { role: 'post', sub: postSub(id) } })
const actor = (access: Access, label = 'Organizator', post_id: string | null = null): Actor => ({ access, label, post_id })
const min = (n: number) => new Date(NOW.getTime() + n * 60_000)

describe('planul de evacuare', () => {
  it('capacitatea unei ieșiri e lățimea ei înmulțită cu fluxul numit, iar timpul nu e mai mic decât oamenii pe capacitate', () => {
    const store = controlStore()
    const r = computePlan(store, 'sector-1', NOW)
    expect(r.ok).toBe(true)
    if (!r.ok) return
    const p = r.value
    expect(p.people).toBe(Math.round(telemetryAt(store, NOW).sectors.find((s) => s.id === 'sector-1')!.people))
    expect(p.routes.length).toBeGreaterThan(0)
    for (const route of p.routes) {
      expect(route.capacity_per_min).toBe(Math.round(route.width_m * FLOW_PER_M_PER_MIN))
      expect(route.path.length).toBeGreaterThanOrEqual(2)
    }
    const used = p.gates_open.filter((g) => g.opens)
    expect(p.total_capacity_per_min).toBe(used.reduce((n, g) => n + g.capacity_per_min, 0))
    expect(p.clear_minutes).toBeGreaterThanOrEqual(Math.round((REACTION_SECONDS / 60 + p.people / p.total_capacity_per_min) * 10) / 10 - 0.1)
    // everybody is placed on a route (the routes shown may leave out the smallest shares)
    const routed = p.routes.reduce((n, x) => n + x.people, 0)
    expect(routed).toBeGreaterThan(p.people * 0.9)
    expect(p.assumptions.join(' ')).toMatch(/ipoteze de demo/)
  })

  it('o ieșire mai lată duce mai mulți oameni; toată incinta cere mai mult timp decât un sector', () => {
    const store = controlStore()
    const one = computePlan(store, 'sector-1', NOW)
    const all = computePlan(store, 'toata-incinta', NOW)
    expect(one.ok && all.ok).toBe(true)
    if (!one.ok || !all.ok) return
    expect(all.value.whole_site).toBe(true)
    expect(all.value.people).toBeGreaterThan(one.value.people)
    expect(all.value.clear_minutes).toBeGreaterThan(one.value.clear_minutes)
    const wide = one.value.routes.find((r) => r.width_m > 6)
    const narrow = one.value.routes.find((r) => r.width_m < 6)
    if (wide && narrow) expect(wide.people).toBeGreaterThan(narrow.people)
  })

  it('o scenă stă pentru sectorul ei, o zonă necunoscută e refuzată, iar calculul nu scrie nimic', () => {
    const c = countedStore()
    const byStage = computePlan(c.store, 'scena-1', NOW)
    expect(byStage.ok && byStage.value.sector_ids).toEqual(['sector-1'])
    const bad = computePlan(c.store, 'nu-exista', NOW)
    expect(bad.ok).toBe(false)
    c.reset()
    computePlan(c.store, 'toata-incinta', NOW)
    expect(c.changes()).toBe(0)
  })

  it('oamenii mutați sunt oameni liberi, fiecare o singură dată, din departamentele siguranței', () => {
    const store = controlStore()
    const r = computePlan(store, 'sector-1', NOW)
    if (!r.ok) throw new Error('plan')
    const ids = r.value.moves.map((m) => m.post_id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.length).toBeGreaterThan(0)
    for (const m of r.value.moves) expect(['dep-46', 'dep-47']).toContain(store.posts.get(m.post_id)?.department_id)
  })

  it('progresul: nimeni nu pleacă în timpul reacției, apoi zona se golește monoton și până la timpul planului e goală', () => {
    const plan = { clear_minutes: 15, reaction_minutes: 1.5 }
    expect(evacuationProgress(plan, 1).in_zone).toBe(1)
    let last = 1
    for (let t = 0; t <= 16; t += 1) {
      const p = evacuationProgress(plan, t)
      expect(p.in_zone).toBeLessThanOrEqual(last + 1e-9)
      expect(Math.abs(p.in_zone + p.moving + p.gone - 1)).toBeLessThan(0.01)
      last = p.in_zone
    }
    expect(evacuationProgress(plan, 15).done).toBe(true)
    expect(evacuationProgress(plan, 15).in_zone).toBe(0)
  })
})

describe('cine poate porni sau opri o evacuare', () => {
  const store = controlStore()
  const now = NOW
  it('proprietarul, organizatorul, șeful crowd management, șeful securității și directorul siguranței da', () => {
    expect(mayEvacuate(store, OWNER, now)).toBe(true)
    expect(mayEvacuate(store, org, now)).toBe(true)
    expect(mayEvacuate(store, asPost('F47'), now)).toBe(true)
    expect(mayEvacuate(store, asPost('F46'), now)).toBe(true)
  })
  it('un post de teren, un șef de alt departament, un client, un artist, echipa și fără sesiune nu', () => {
    expect(mayEvacuate(store, asPost('47a.1.1.1'), now)).toBe(false)
    expect(mayEvacuate(store, asPost('F49'), now)).toBe(false)
    expect(mayEvacuate(store, asPost('F14'), now)).toBe(false)
    expect(mayEvacuate(store, asPost('nu-exista'), now)).toBe(false)
    for (const role of ['client', 'artist', 'echipa'] as const) expect(mayEvacuate(store, { kind: 'role', claim: { role, sub: '-' } }, now)).toBe(false)
    expect(mayEvacuate(store, null, now)).toBe(false)
  })
  it('un post de teren nu poate nici cere planul cu token', async () => {
    const r = await askStart(store, { target: 'sector-1', reason: 'incendiu' }, actor(asPost('47a.1.1.1')), SECRET, now)
    expect(r.ok).toBe(false)
    expect(r.ok === false && r.errors[0].code).toBe('NEAUTORIZAT')
  })
})

describe('pornire și oprire în doi pași', () => {
  it('cererea nu pornește nimic; confirmarea pornește; jurnalul are fiecare pas; anunțul și oamenii pleacă', async () => {
    const store = controlStore()
    const ask = await askStart(store, { target: 'sector-1', reason: 'aglomeratie' }, actor(org), SECRET, NOW)
    if (!ask.ok) throw new Error(ask.errors[0].message)
    expect(activeEvacuation(store)).toBeNull()
    expect(ask.value.prompt).toMatch(/Confirmi/)
    const started = await confirmStart(store, ask.value.token, actor(org), SECRET, NOW)
    if (!started.ok) throw new Error(started.errors[0].message)
    const e = activeEvacuation(store)!
    expect(e.id).toBe(started.value.id)
    expect(e.exercise).toBe(false)
    expect(e.decision_id).not.toBeNull()
    expect(store.decisions.get(e.decision_id!)?.what).toMatch(/Evacuare/)
    const types = store.journal.all().map((x) => x.type)
    expect(types).toContain('siguranta.evacuation_asked')
    expect(types).toContain('siguranta.evacuation_started')
    expect(terenState(store).announcements.some((a) => a.id === e.announcement_id && a.severity === 'urgent')).toBe(true)
    expect(terenState(store).requests.filter((r) => r.issue_key === `evacuare:${e.id}`).length).toBe(e.plan.moves.length)
    // la fel nu poate porni a doua oară, nici cu același token
    const again = await confirmStart(store, ask.value.token, actor(org), SECRET, NOW)
    expect(again.ok).toBe(false)
    const second = await askStart(store, { target: 'sector-2', reason: 'incendiu' }, actor(org), SECRET, NOW)
    expect(second.ok === false && second.errors[0].code).toBe('ALREADY_ACTIVE')
  })

  it('un token al altei sesiuni, expirat sau stricat nu pornește nimic', async () => {
    const store = controlStore()
    const ask = await askStart(store, { target: 'sector-1', reason: 'incendiu' }, actor(org), SECRET, NOW)
    if (!ask.ok) throw new Error('ask')
    expect((await confirmStart(store, ask.value.token, actor(OWNER, 'Proprietar'), SECRET, NOW)).ok).toBe(false)
    expect((await confirmStart(store, ask.value.token, actor(org), SECRET, min(3))).ok).toBe(false)
    expect((await confirmStart(store, `${ask.value.token}x`, actor(org), SECRET, NOW)).ok).toBe(false)
    expect((await confirmStart(store, ask.value.token, actor(org), 'alta-cheie', NOW)).ok).toBe(false)
    expect((await confirmStart(store, 'gunoi', actor(org), SECRET, NOW)).ok).toBe(false)
    expect(activeEvacuation(store)).toBeNull()
  })

  it('motivul „altul” cere text, un motiv necunoscut e refuzat', async () => {
    const store = controlStore()
    expect((await askStart(store, { target: 'sector-1', reason: 'altul' }, actor(org), SECRET, NOW)).ok).toBe(false)
    expect((await askStart(store, { target: 'sector-1', reason: 'inventat' }, actor(org), SECRET, NOW)).ok).toBe(false)
    expect((await askStart(store, { target: 'sector-1', reason: 'altul', reason_text: 'Scurgere de gaz' }, actor(org), SECRET, NOW)).ok).toBe(true)
  })

  it('oprirea cere și ea confirmare; după oprire nu rămâne nimic activ iar un exercițiu nu lasă niciun anunț nou', async () => {
    const store = controlStore()
    const ask = await askStart(store, { target: 'sector-1', reason: 'exercitiu' }, actor(org), SECRET, NOW)
    if (!ask.ok) throw new Error('ask')
    expect(ask.value.exercise).toBe(true)
    expect(ask.value.prompt).toMatch(/^EXERCIȚIU/)
    const started = await confirmStart(store, ask.value.token, actor(org), SECRET, NOW)
    if (!started.ok) throw new Error('start')
    expect(deployedPosts(store, min(1)).size).toBeGreaterThan(0)
    const end = await askEnd(store, actor(org), SECRET, min(10))
    if (!end.ok) throw new Error('end')
    expect(activeEvacuation(store)).not.toBeNull()
    const ended = await confirmEnd(store, end.value.token, actor(org), SECRET, min(10))
    expect(ended.ok).toBe(true)
    expect(activeEvacuation(store)).toBeNull()
    const later = min(11)
    expect(terenState(store).announcements.filter((a) => Date.parse(a.valid_until) > later.getTime())).toEqual([])
    expect(deployedPosts(store, min(40)).size).toBe(0)
    expect(store.journal.all().map((x) => x.type)).toContain('siguranta.evacuation_ended')
    expect((await confirmEnd(store, end.value.token, actor(org), SECRET, min(10))).ok).toBe(false)
    // nu mai e nimic de oprit
    expect((await askEnd(store, actor(org), SECRET, later)).ok).toBe(false)
  })

  it('urmează cursorul de timp: înainte de pornire nu e nicio evacuare, în timpul ei da, după oprire nu', async () => {
    const store = controlStore()
    const ask = await askStart(store, { target: 'sector-1', reason: 'furtuna' }, actor(org), SECRET, NOW)
    if (!ask.ok) throw new Error('ask')
    await confirmStart(store, ask.value.token, actor(org), SECRET, NOW)
    const end = await askEnd(store, actor(org), SECRET, min(10))
    if (!end.ok) throw new Error('end')
    await confirmEnd(store, end.value.token, actor(org), SECRET, min(10))
    expect(evacuationAt(store, min(-5))).toBeNull()
    expect(evacuationAt(store, min(5))?.zone).toBeTruthy()
    expect(evacuationAt(store, min(12))).toBeNull()
  })

  it('șeful securității poate porni; fiecare post își primește instrucțiunea', async () => {
    const store = controlStore()
    const head = actor(asPost('F46'), 'Manager securitate', 'F46')
    const ask = await askStart(store, { target: 'sector-1', reason: 'securitate' }, head, SECRET, NOW)
    if (!ask.ok) throw new Error('ask')
    const started = await confirmStart(store, ask.value.token, head, SECRET, NOW)
    if (!started.ok) throw new Error('start')
    const e = started.value
    expect(store.decisions.get(e.decision_id!)?.decided_by_post_id).toBe('F46')
    const moved = e.plan.moves[0]
    expect(instructionFor(store, e, moved.post_id).to_work_point_id).toBe(moved.to_id)
    const gatePost = [...store.posts.values()].find((p) => p.work_point_id === 'poarta-1' && !e.plan.moves.some((m) => m.post_id === p.id))
    if (gatePost) expect(instructionFor(store, e, gatePost.id).headline).toMatch(/Deschide/)
    const far = [...store.posts.values()].find((p) => !e.plan.moves.some((m) => m.post_id === p.id) && p.work_point_id !== 'poarta-1' && !e.plan.sector_ids.includes(p.work_point_id) && store.workPoints.get(p.work_point_id)?.kind === 'bar' && (store.workPoints.get(p.work_point_id)?.x ?? 0) > 90)
    if (far) expect(instructionFor(store, e, far.id).headline).toMatch(/Rămâi/)
  })
})

describe('praguri de densitate', () => {
  it('densitatea e oameni pe suprafața estimată; pragurile au limite și ordine; schimbarea e în jurnal', () => {
    const store = controlStore()
    const s = telemetryAt(store, NOW).sectors[0]
    const row = densityRow(store, s)!
    expect(row.area_estimated).toBe(true)
    expect(row.density).toBeCloseTo(s.people / sectorArea(store, s.id)!.usable_m2, 1)
    expect(checkThresholds({ atentie: 1.8, actiune: 1.9, oprire: 2.05 }).ok).toBe(true)
    expect(checkThresholds({ atentie: BOUNDS.atentie.min - 0.1, actiune: 1.9, oprire: 2.05 }).ok).toBe(false)
    expect(checkThresholds({ atentie: 2, actiune: 1.9, oprire: 2.05 }).ok).toBe(false)
    expect(checkThresholds({ atentie: 1.8, actiune: 1.85, oprire: 5 }).ok).toBe(false)
    expect(checkThresholds({ atentie: Number.NaN, actiune: 1.9, oprire: 2.05 }).ok).toBe(false)
    expect(setThresholds(store, { atentie: 1, actiune: 1.5, oprire: 2 }, 'Organizator', NOW).ok).toBe(true)
    expect(effectiveThresholds(store).atentie).toBe(1)
    expect(store.journal.all().some((e) => e.type === 'siguranta.thresholds')).toBe(true)
    expect(setThresholds(store, { atentie: 9, actiune: 9.5, oprire: 10 }, 'x', NOW).ok).toBe(false)
    expect(effectiveThresholds(store).atentie).toBe(1)
    resetThresholds(store, 'Organizator', NOW)
    expect(effectiveThresholds(store)).toEqual(DEFAULT_THRESHOLDS)
    expect(sigurantaState(store).thresholds).toBeNull()
  })

  it('treapta ridică o problemă de nivelul ei, cu pragul lăsat jos apare mai devreme și are procedura', () => {
    const store = controlStore()
    expect(stepOf(1.95, DEFAULT_THRESHOLDS)).toBe(2)
    expect(stepOf(2.1, DEFAULT_THRESHOLDS)).toBe(3)
    expect(stepOf(1.2, DEFAULT_THRESHOLDS)).toBe(0)
    const calm = issuesAt(store, at(22, 0)).filter((i) => i.kind === 'sector_aglomerat')
    // low thresholds: a quiet evening already crosses „atenție” in the most crowded sector
    setThresholds(store, { atentie: 0.9, actiune: 2.5, oprire: 3 }, 'Organizator', at(22, 0))
    const after = issuesAt(store, at(22, 0)).filter((i) => i.kind === 'sector_aglomerat')
    expect(after.length).toBeGreaterThan(calm.length)
    const raised = after.find((i) => !calm.some((c) => c.key === i.key))!
    expect(raised.severity).toBe(1)
    expect(raised.headline).toMatch(/treapta „Atenție”/)
    expect(raised.headline).toMatch(/estimat/)
  })

  it('prognoza anunță treapta următoare, ca „urmează”, înainte să fie atinsă și fără să fie o problemă reală', () => {
    const store = controlStore()
    setThresholds(store, { atentie: 1.3, actiune: 1.5, oprire: 1.7 }, 'Organizator', NOW)
    const seen: { headline: string; key: string; at: number }[] = []
    for (let m = 17 * 60; m < 23 * 60; m += 15) {
      const t = at(Math.floor(m / 60), m % 60)
      for (const a of controlView(store, t, ALL_SCOPE, null).predictive.filter((x) => x.kind === 'sector')) seen.push({ headline: a.headline, key: a.key, at: m })
    }
    const stepped = seen.find((a) => /treapta „(Atenție|Acțiune|Oprire intrări)”/.test(a.headline))
    expect(stepped).toBeTruthy()
    expect(stepped!.key.startsWith('urmeaza:')).toBe(true)
    expect(stepped!.headline).toMatch(/persoane pe m², estimat/)
  })
})

describe('jurnalul de incident', () => {
  it('o problemă cu decizie are cine a văzut, cine a decis, cine a fost trimis și răspunsul; CSV cu ; virgulă zecimală și BOM', async () => {
    const { incidentLog, incidentCsv } = await import('../../src/domain/siguranta/incident-log')
    const { takeAction } = await import('../../src/domain/control/take')
    const { ALL_SCOPE } = await import('../../src/domain/control/scope')
    const store = controlStore()
    setControl(store, { surges: [{ id: 's', sector_id: 'sector-1', started_at: at(22, 0).toISOString(), strength: 0.2 }] })
    const key = 'sector_aglomerat:sector-1'
    const issue = issuesAt(store, NOW).find((i) => i.key === key)!
    const r = takeAction(store, key, 'trimite_echipa', issue.chain.decides!.id, NOW)
    expect(r.ok).toBe(true)
    const log = incidentLog(store, at(22, 20), ALL_SCOPE, key)
    if (!log.ok) throw new Error(log.errors[0].message)
    const kinds = log.value.entries.map((e) => e.kind)
    expect(kinds[0]).toBe('vazut')
    expect(kinds).toContain('decis')
    expect(kinds).toContain('trimis')
    expect(kinds).toContain('confirmat')
    const sorted = [...log.value.entries].sort((a, b) => a.at.localeCompare(b.at))
    expect(log.value.entries).toEqual(sorted)
    expect(log.value.entries.filter((e) => e.kind === 'confirmat').every((e) => e.mode === 'simulat')).toBe(true)
    const csv = incidentCsv(log.value)
    expect(csv.body.startsWith('﻿')).toBe(true)
    expect(csv.body.split('\r\n')[0]).toContain(';')
    expect(csv.filename).toMatch(/\.csv$/)
    expect(incidentLog(store, NOW, ALL_SCOPE, 'sector_aglomerat:nu-exista').ok).toBe(false)
  })
})

describe('planul fără oameni în zonă', () => {
  it('înainte de deschiderea porților planul are tot trasee și porți, cu zero oameni', () => {
    const store = controlStore()
    const r = computePlan(store, 'toata-incinta', at(9, 0))
    if (!r.ok) throw new Error('plan')
    expect(r.value.people).toBe(0)
    expect(r.value.routes.length).toBeGreaterThan(0)
    expect(r.value.gates_open.some((g) => g.opens)).toBe(true)
  })
})

describe('jurnalul unei evacuări repornite pe aceeași zonă', () => {
  it('nu amestecă cererile și încheierea celei dinainte', async () => {
    const { incidentLog } = await import('../../src/domain/siguranta/incident-log')
    const { ALL_SCOPE } = await import('../../src/domain/control/scope')
    const store = controlStore()
    for (const m of [0, 20]) {
      const ask = await askStart(store, { target: 'sector-1', reason: 'furtuna' }, actor(org), SECRET, min(m))
      if (!ask.ok) throw new Error('ask')
      await confirmStart(store, ask.value.token, actor(org), SECRET, min(m))
      const end = await askEnd(store, actor(org), SECRET, min(m + 8))
      if (!end.ok) throw new Error('end')
      await confirmEnd(store, end.value.token, actor(org), SECRET, min(m + 8))
    }
    const [a, b] = sigurantaState(store).evacuations
    for (const e of [a, b]) {
      const log = incidentLog(store, min(40), ALL_SCOPE, `evacuare:${e.id}`)
      if (!log.ok) throw new Error('log')
      const asked = log.value.entries.filter((x) => /a fost cerută/.test(x.text))
      expect(asked).toHaveLength(2) // the question that started it and the one that ended it
      expect(log.value.entries.filter((x) => x.kind === 'inchis')).toHaveLength(1)
      expect(log.value.entries.every((x) => Date.parse(x.at) >= Date.parse(e.started_at) - 5 * 60_000 && Date.parse(x.at) <= Date.parse(e.ended_at as string) + 60_000)).toBe(true)
    }
  })
})
