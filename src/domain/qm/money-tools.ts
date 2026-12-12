import { clockText } from '../control/curves'
import { festivalMinute } from '../control/programme'
import { isAll } from '../control/scope'
import { controlClock } from '../control/state'
import { stockAt } from '../financiar/stock'
import { moneyScope } from '../bani/access'
import { revenueView } from '../bani/revenue'
import type { QmContext } from './context'
import type { ToolResult } from './types'

const NO_MONEY = 'Cifrele de încasări sunt doar pentru organizator și pentru șeful Financiar.'
const NO_MONEY_EN = 'The revenue figures are only for the organiser and the head of Finance.'
const noMoney = (ctx: QmContext): ToolResult => ({ ok: false, data: {}, error: ctx.lang === 'en' ? NO_MONEY_EN : NO_MONEY })
const leiOf = (bani: number): number => Math.round(bani / 100)
const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')

/** „Cât am încasat azi?”: what bars and stands took today, from the same view as the Venituri page. Only the organiser, the owner and a finance head. */
export function revenueToday(ctx: QmContext): ToolResult {
  if (!moneyScope(ctx.scope)) return noMoney(ctx)
  const v = revenueView(ctx.store, ctx.now)
  if (v.no_data) return { ok: true, data: { source: v.source, no_data: true, clock: v.clock } }
  const c = v.compare
  return {
    ok: true,
    data: {
      source: v.source,
      clock: v.clock,
      spend_lei: leiOf(v.totals.spend),
      bars_lei: leiOf(v.totals.bars),
      stands_lei: leiOf(v.totals.stands),
      payments: v.totals.payments,
      basket_lei: v.totals.basket === null ? null : Math.round(v.totals.basket / 100),
      delta_pct: c?.same_hour.delta_pct ?? null,
      previous_same_hour_lei: c ? leiOf(c.same_hour.previous) : null,
    },
  }
}

/** „Care e cel mai bun bar?”: the place that took most today, with its share. */
export function bestPlace(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  if (!moneyScope(ctx.scope)) return noMoney(ctx)
  const want = str(input.kind) === 'stand' ? 'stand' : 'bar'
  const v = revenueView(ctx.store, ctx.now)
  const list = v.places.filter((p) => p.kind === want)
  if (list.length === 0 || list[0].bani <= 0) return { ok: true, data: { source: v.source, kind: want, no_data: true } }
  const total = list.reduce((n, p) => n + p.bani, 0)
  const [first, second] = list
  return {
    ok: true,
    data: { source: v.source, kind: want, place: first.name, place_id: first.id, lei: leiOf(first.bani), payments: first.payments, share_pct: Math.round((first.bani / total) * 100), second: second ? { place: second.name, lei: leiOf(second.bani) } : null },
    focus: { id: first.id },
  }
}

/** „Ce produs se termină primul?”: the product that will run out soonest at the places of the session, with the hour. */
export function firstToRunOut(ctx: QmContext): ToolResult {
  const minute = festivalMinute(controlClock(ctx.store, ctx.now))
  const rows = stockAt(ctx.store, ctx.now)
    .filter((p) => isAll(ctx.scope) || ctx.scope.work_point_ids.has(p.work_point_id))
    .flatMap((p) => p.rows.filter((r) => r.minutes_left !== null && r.minutes_left > 0).map((r) => ({ p, r })))
    .sort((a, b) => (a.r.minutes_left ?? 0) - (b.r.minutes_left ?? 0) || a.p.work_point_id.localeCompare(b.p.work_point_id, 'en', { numeric: true }))
  const first = rows[0]
  const source = ctx.trace().at(-1)?.data?.source ?? 'simulator'
  if (!first) return { ok: true, data: { source, none: true } }
  return {
    ok: true,
    data: { source, product: first.r.name, place: first.p.name, place_id: first.p.work_point_id, qty: first.r.qty, unit: first.r.unit, per_hour: first.r.per_hour, minutes_left: first.r.minutes_left, at: clockText(minute + (first.r.minutes_left ?? 0)), then: rows.slice(1, 3).map((x) => ({ product: x.r.name, place: x.p.name, minutes_left: x.r.minutes_left })) },
    focus: { id: first.p.work_point_id },
  }
}
