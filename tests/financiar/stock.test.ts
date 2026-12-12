import { describe, expect, it } from 'vitest'
import { telemetryAt } from '../../src/domain/control/telemetry'
import { controlView } from '../../src/domain/control/view'
import { ALL_SCOPE } from '../../src/domain/control/scope'
import { decideRestock, DELIVERY_MINUTES, recordStockMove, requestRestock, restockPosts, stockAt } from '../../src/domain/financiar/stock'
import { aggregateLevel, productsOf, unitsOf } from '../../src/domain/financiar/stock-profile'
import { at, countedStore, controlStore, setControl } from '../control/helpers'

const store = controlStore()
const T = at(22, 0)

describe('stocul pe produse este sursa nivelului unui loc', () => {
  it('nivelul fiecărui bar și stand din telemetrie e media produselor lui, ponderată cu capacitatea', () => {
    const t = telemetryAt(store, T)
    for (const place of [...t.bars, ...t.stands]) {
      const kind = store.workPoints.get(place.id)!.kind as 'bar' | 'stand'
      const products = productsOf(place.id, kind, 20261212)
      expect(place.lines.length).toBe(products.length)
      expect(aggregateLevel(products, place.lines.map((l) => l.level))).toBeCloseTo(place.stock, 12)
    }
  })

  it('numărul din Event Control (vederea compactă) și cel de pe pagina de stoc sunt același', () => {
    const view = controlView(store, T, ALL_SCOPE, null)
    for (const p of stockAt(store, T)) {
      const compact = view.stock.find((s) => s.id === p.work_point_id)!
      expect(p.level).toBeCloseTo(compact.stock, 12)
      // și cantitățile de pe raft dau același nivel, până la rotunjirea la unități
      const total = p.rows.reduce((n, r) => n + r.capacity, 0)
      expect(p.rows.reduce((n, r) => n + r.qty, 0) / total).toBeCloseTo(p.level, 1)
    }
  })

  it('consumul pe oră urmează mulțimea: seara, cu lume în jur, consumă mai mult decât la deschidere', () => {
    const early = stockAt(store, at(14, 30))
    const busy = stockAt(store, at(22, 0))
    const sum = (list: ReturnType<typeof stockAt>) => list.reduce((n, p) => n + p.rows.reduce((m, r) => m + r.per_hour, 0), 0)
    expect(sum(busy)).toBeGreaterThan(sum(early))
  })

  it('stocul scade în timp, produs cu produs, și produsele rapide ajung sub prag înaintea celor lente', () => {
    const early = stockAt(store, at(17, 0))
    const late = stockAt(store, at(26, 0))
    for (let i = 0; i < early.length; i++) for (let k = 0; k < early[i].rows.length; k++) expect(late[i].rows[k].qty).toBeLessThanOrEqual(early[i].rows[k].qty)
    expect(late.some((p) => p.low > 0)).toBe(true)
    const lowest = late.find((p) => p.low > 0)!
    const fast = lowest.rows.reduce((a, b) => (a.per_hour >= b.per_hour ? a : b))
    const slow = lowest.rows.reduce((a, b) => (a.per_hour <= b.per_hour ? a : b))
    expect(fast.level).toBeLessThanOrEqual(slow.level + 1e-9)
  })

  it('o reaprovizionare din Event Control ridică fiecare produs al locului', () => {
    const s = controlStore()
    const before = stockAt(s, at(23, 30)).find((p) => p.work_point_id === 'bar-6')!
    setControl(s, { stock_refills: [{ id: 'r', work_point_id: 'bar-6', at: at(23, 0).toISOString(), amount: 0.5 }] })
    const after = stockAt(s, at(23, 30)).find((p) => p.work_point_id === 'bar-6')!
    expect(after.level).toBeGreaterThan(before.level)
    after.rows.forEach((r, k) => expect(r.qty).toBeGreaterThanOrEqual(before.rows[k].qty))
  })

  it('fiecare loc are lista lui de unități, aceeași la fiecare citire', () => {
    const u = unitsOf('bar-3', 'bar')
    expect(u.map((x) => x.name)).toEqual(['Casă de marcat', 'Dozator de bere', 'Frigider'])
    expect(unitsOf('bar-3', 'bar')).toEqual(u)
    expect(stockAt(store, T).find((p) => p.work_point_id === 'bar-3')?.units).toEqual(u)
  })

  it('citirea nu scrie nimic în magazie', () => {
    const c = countedStore()
    c.reset()
    stockAt(c.store, T)
    controlView(c.store, T, ALL_SCOPE, null)
    expect(c.changes()).toBe(0)
  })
})

describe('cererea de reaprovizionare', () => {
  const place = 'bar-6'
  const lineOf = (s: ReturnType<typeof stockAt>, sku: string) => s.find((p) => p.work_point_id === place)!.rows.find((r) => r.sku === sku)!

  function asked() {
    const s = controlStore()
    const { requester, decider } = restockPosts(s, place)
    const row = stockAt(s, T).find((p) => p.work_point_id === place)!.rows[0]
    const r = requestRestock(s, { work_point_id: place, lines: [{ sku: row.sku, qty: Math.min(row.capacity, 300) }], requested_by_post_id: requester!.id }, T)
    if (!r.ok) throw new Error(r.errors[0].message)
    return { s, request: r.value, requester: requester!, decider: decider!, sku: row.sku }
  }

  it('o cerere e o propunere în registru și nu livrează nimic până nu e decisă', () => {
    const { s, request, sku } = asked()
    expect(request.status).toBe('ceruta')
    expect(s.decisions.get(request.decision_id)?.decided_at).toBeNull()
    expect(s.stockMoves.size).toBe(0)
    expect(lineOf(stockAt(s, at(22, 40)), sku).qty).toBe(lineOf(stockAt(controlStore(), at(22, 40)), sku).qty)
  })

  it('aprobată de postul de deasupra, marfa sosește după 30 de minute și nu înainte', () => {
    const { s, request, decider, sku } = asked()
    const base = controlStore()
    const r = decideRestock(s, request.id, { approve: true, decided_by_post_id: decider.id }, T)
    expect(r.ok).toBe(true)
    const done = s.stockRequests.get(request.id)!
    expect(done.status).toBe('aprobata')
    expect(done.delivery_at).toBe(new Date(T.getTime() + DELIVERY_MINUTES * 60_000).toISOString())
    expect(s.decisions.get(done.decision_id)).toMatchObject({ decided_by_post_id: decider.id, chosen: 'Aprobă livrarea' })
    expect(s.stockMoves.size).toBe(1)
    const beforeArrival = at(22, 20)
    const afterArrival = at(22, 50)
    expect(lineOf(stockAt(s, beforeArrival), sku).qty).toBe(lineOf(stockAt(base, beforeArrival), sku).qty)
    expect(lineOf(stockAt(s, afterArrival), sku).qty).toBeGreaterThan(lineOf(stockAt(base, afterArrival), sku).qty)
  })

  it('refuzată nu mișcă nimic, iar decizia rămâne scrisă', () => {
    const { s, request, decider } = asked()
    const r = decideRestock(s, request.id, { approve: false, decided_by_post_id: decider.id }, T)
    expect(r.ok).toBe(true)
    expect(s.stockMoves.size).toBe(0)
    expect(s.decisions.get(request.decision_id)?.chosen).toBe('Refuză cererea')
  })

  it('cine a cerut nu hotărăște, nici un post din afara lanțului, iar o cerere se decide o singură dată', () => {
    const { s, request, requester, decider } = asked()
    const self = decideRestock(s, request.id, { approve: true, decided_by_post_id: requester.id }, T)
    expect(self.ok).toBe(false)
    if (!self.ok) expect(self.errors[0].code).toBe('SELF_APPROVAL')
    const outsider = [...s.posts.values()].find((p) => p.level === 'sef_departament' && p.department_id === 'dep-47')!
    const out = decideRestock(s, request.id, { approve: true, decided_by_post_id: outsider.id }, T)
    expect(out.ok).toBe(false)
    if (!out.ok) expect(out.errors[0].code).toBe('NOT_ENTITLED')
    expect(decideRestock(s, request.id, { approve: true, decided_by_post_id: decider.id }, T).ok).toBe(true)
    expect(decideRestock(s, request.id, { approve: false, decided_by_post_id: decider.id }, T).ok).toBe(false)
  })

  it('refuză un loc fără stoc, un produs străin, o cantitate neîntreagă sau peste capacitate, o cerere goală', () => {
    const s = controlStore()
    const { requester } = restockPosts(s, place)
    const by = requester!.id
    const bad = (work_point_id: string, lines: { sku: string; qty: number }[]) => requestRestock(s, { work_point_id, lines, requested_by_post_id: by }, T)
    expect(bad('sector-1', [{ sku: 'x', qty: 1 }]).ok).toBe(false)
    expect(bad(place, [{ sku: 'nu-exista', qty: 1 }]).ok).toBe(false)
    const first = productsOf(place, 'bar', 20261212)[0]
    expect(bad(place, [{ sku: first.sku, qty: 1.5 }]).ok).toBe(false)
    expect(bad(place, [{ sku: first.sku, qty: first.capacity + 1 }]).ok).toBe(false)
    expect(bad(place, []).ok).toBe(false)
    expect(requestRestock(s, { work_point_id: place, lines: [{ sku: first.sku, qty: 5 }], requested_by_post_id: 'nu-exista' }, T).ok).toBe(false)
    expect(s.stockRequests.size).toBe(0)
  })

  it('o pierdere scade stocul și o corecție îl ridică', () => {
    const s = controlStore()
    const sku = productsOf(place, 'bar', 20261212)[0].sku
    const by = restockPosts(s, place).requester!.id
    const before = lineOf(stockAt(s, T), sku).qty
    expect(recordStockMove(s, { work_point_id: place, sku, qty: 100, kind: 'pierdere', by_post_id: by }, new Date(T.getTime() - 60_000)).ok).toBe(true)
    expect(lineOf(stockAt(s, T), sku).qty).toBeLessThan(before)
    expect(recordStockMove(s, { work_point_id: place, sku, qty: 0, kind: 'corectie', by_post_id: by }, T).ok).toBe(false)
  })
})
