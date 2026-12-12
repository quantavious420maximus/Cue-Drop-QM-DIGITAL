import { append } from '../journal'
import { sectorOf } from '../control/ground'
import { clockText } from '../control/curves'
import { festivalMinute } from '../control/programme'
import { isAll, type Scope } from '../control/scope'
import { controlClock } from '../control/state'
import { telemetryAt } from '../control/telemetry'
import { restockPosts, requestRestock, stockAt } from '../financiar/stock'
import { aggregate } from '../locatie/cells'
import { populationAt } from '../locatie/population'
import { actAs } from '../mesaje/views'
import type { Store } from '../store'
import { recordDecision } from '../structura/decisions'
import type { Result } from '../structura/types'
import { sendAnnouncementOnce } from '../teren/announcements'
import { moneyScope } from './access'
import { nearbyPeople } from './partners'
import { revenueView } from './revenue'
import { translate } from '../../lib/i18n'
import { tr } from '../../lib/i18n/glossary-pages'
import { DEFAULT_LANG, formatMoney, formatNumber, type Lang } from '../../lib/i18n/lang'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

export type AdviceKind = 'muta_bar' | 'stoc' | 'oferta'

export interface Figure {
  label: string
  value: string
}

/** One recommendation, with the figures it comes from. Nothing here is applied: the organiser confirms it. */
export interface Advice {
  id: string
  kind: AdviceKind
  title: string
  /** One sentence: what to do. */
  action: string
  /** The numbers behind it, as label and value. */
  figures: Figure[]
  /** The label of the button that confirms. */
  confirm_label: string
  /** What confirming writes, in words. */
  effect: string
  confirmed: boolean
  /** The figures are simulated (or live): the page prints it next to them. */
  source: 'simulator' | 'live'
}

const numIn = (lang: Lang, n: number): string => formatNumber(lang, Math.round(n))
/** Whole lei: „12.345 lei” in Romanian, „RON 12,345” in English. */
const leiIn = (lang: Lang, bani: number): string => (lang === 'ro' ? `${new Intl.NumberFormat('ro-RO', { maximumFractionDigits: 0 }).format(Math.round(bani / 100))} lei` : formatMoney(lang, Math.round(bani / 100) * 100))
const MOBILE_EXCEPT = 'bar-1'
/** What a bar or stand keeps but does not sell as an offer. */
const NOT_AN_OFFER = new Set(['sosuri', 'gheata'])
const lc = (s: string): string => s.charAt(0).toLowerCase() + s.slice(1)

const confirmedIds = (store: Store): Map<string, string | null> => {
  const out = new Map<string, string | null>()
  for (const e of store.journal.all()) if (e.type === 'bani.advice_confirmed' && typeof e.data.advice_id === 'string') out.set(e.data.advice_id, typeof e.data.decision_id === 'string' ? e.data.decision_id : null)
  return out
}

/**
 * The recommendations of the moment: where a mobile bar would serve more people (demo: every bar but the VIP one is mobile), which products run
 * out and when, and which offer is worth sending to which zone. Each one carries the figures it was worked out from. Reads only.
 */
export function adviceAt(store: Store, now: Date, lang: Lang = DEFAULT_LANG): Advice[] {
  const rev = revenueView(store, now)
  const done = confirmedIds(store)
  const out: Advice[] = []
  const source = rev.source
  const t = (key: Parameters<typeof translate>[1], params?: Parameters<typeof translate>[2]): string => translate(lang, key, params)
  const num = (n: number): string => numIn(lang, n)
  const lei = (bani: number): string => leiIn(lang, bani)
  /** Product names and units come from the stock profile in Romanian. */
  const word = (s: string): string => tr(lang, s)
  const tag = t(source === 'simulator' ? 'pg.money.tag.sim' : 'pg.money.tag.live')
  const tel = telemetryAt(store, now)
  const pop = populationAt(store, now, tel)
  const cells = aggregate(pop).cells
  const minute = festivalMinute(controlClock(store, now))

  // 1. a bar that stands where few people are, and a crowd that has no bar near it
  const bars = [...store.workPoints.values()].filter((w) => w.kind === 'bar' && w.id !== MOBILE_EXCEPT)
  const servers = [...store.workPoints.values()].filter((w) => w.kind === 'bar' || w.kind === 'stand')
  const demand = [...cells].sort((a, b) => b.n - a.n).find((c) => servers.every((s) => Math.hypot(s.x - c.x, s.z - c.z) > 12))
  if (demand) {
    const quiet = bars.map((b) => ({ b, near: nearbyPeople(cells, b) ?? 0, sales: rev.places.find((p) => p.id === b.id) })).sort((a, b) => a.near - b.near || (a.sales?.bani ?? 0) - (b.sales?.bani ?? 0))[0]
    const here = nearbyPeople(cells, { x: demand.x, z: demand.z }) ?? demand.n
    if (quiet && here >= 2 * Math.max(1, quiet.near)) {
      const anchor = sectorOf(store, quiet.b.id)
      const nearName = [...store.workPoints.values()].filter((w) => w.kind === 'scena' || w.kind === 'sector').sort((a, b) => Math.hypot(a.x - demand.x, a.z - demand.z) - Math.hypot(b.x - demand.x, b.z - demand.z))[0]
      const id = `muta_bar:${quiet.b.id}`
      const nearest = Math.round(Math.min(...servers.map((s) => Math.hypot(s.x - demand.x, s.z - demand.z))))
      out.push({
        id,
        kind: 'muta_bar',
        title: t('pg.adv.move.title', { name: quiet.b.display_name }),
        action: t('pg.adv.move.action', { name: quiet.b.display_name, near: nearName?.display_name ?? t('pg.adv.move.crowd') }),
        figures: [
          { label: t('pg.adv.move.peopleNow', { name: quiet.b.display_name }), value: num(quiet.near) },
          { label: t('pg.adv.move.peopleThere'), value: num(here) },
          { label: t('pg.adv.move.nearest'), value: t('pg.adv.units', { n: nearest }) },
          { label: t('pg.adv.move.taken', { name: quiet.b.display_name }), value: quiet.sales ? t('pg.adv.tagged', { v: lei(quiet.sales.bani), tag }) : t('pg.adv.noPayments', { tag }) },
          { label: t('pg.adv.move.sector'), value: anchor?.display_name ?? t('pg.adv.unknown') },
        ],
        confirm_label: t('pg.adv.move.confirm'),
        effect: t('pg.adv.move.effect'),
        confirmed: done.has(id),
        source,
      })
    }
  }

  // 2. the products that run out first, and when
  const rows = stockAt(store, now).flatMap((p) => p.rows.filter((r) => r.minutes_left !== null && r.minutes_left > 0 && r.minutes_left <= 240).map((r) => ({ place: p, row: r })))
  rows.sort((a, b) => (a.row.minutes_left ?? 0) - (b.row.minutes_left ?? 0) || a.place.work_point_id.localeCompare(b.place.work_point_id, 'en', { numeric: true }))
  for (const { place, row } of rows.slice(0, 5)) {
    const id = `stoc:${place.work_point_id}:${row.sku}`
    const at = clockText(minute + (row.minutes_left ?? 0))
    const qty = Math.max(1, row.capacity - row.qty)
    out.push({
      id,
      kind: 'stoc',
      title: t('pg.adv.stock.title', { product: word(row.name), place: place.name }),
      action: t('pg.adv.stock.action', { n: num(qty), unit: word(row.unit), product: lc(word(row.name)), place: place.name, at }),
      figures: [
        { label: t('pg.adv.stock.left'), value: t('pg.adv.stock.leftValue', { q: num(row.qty), c: num(row.capacity), unit: word(row.unit) }) },
        { label: t('pg.adv.stock.perHour'), value: t('pg.adv.amount', { n: num(row.per_hour), unit: word(row.unit) }) },
        { label: t('pg.adv.stock.runsOut'), value: t('pg.adv.minutes', { n: num(row.minutes_left ?? 0) }) },
        { label: t('pg.adv.stock.eta'), value: t('pg.adv.tagged', { v: at, tag }) },
      ],
      confirm_label: t('pg.adv.stock.confirm'),
      effect: t('pg.adv.stock.effect'),
      confirmed: done.has(id),
      source,
    })
  }

  // 3. an offer for a zone: the fullest zone, and a product with plenty left at a place in it
  const sectors = [...tel.sectors].sort((a, b) => b.people - a.people)
  const stock = stockAt(store, now)
  for (const s of sectors) {
    const inside = stock.filter((p) => sectorOf(store, p.work_point_id)?.id === s.id)
    const pick = inside.flatMap((p) => p.rows.filter((r) => !NOT_AN_OFFER.has(r.sku) && r.per_hour > 0 && r.level >= 0.6 && (r.minutes_left === null || r.minutes_left >= 360)).map((r) => ({ p, r }))).sort((a, b) => b.r.level - a.r.level || a.p.work_point_id.localeCompare(b.p.work_point_id, 'en', { numeric: true }))[0]
    if (!pick || s.people < 500) continue
    const zone = store.workPoints.get(s.id)?.display_name ?? s.id
    const id = `oferta:${s.id}:${pick.r.sku}`
    out.push({
      id,
      kind: 'oferta',
      title: t('pg.adv.offer.title', { zone }),
      action: t('pg.adv.offer.action', { zone, product: lc(word(pick.r.name)), place: pick.p.name }),
      figures: [
        { label: t('pg.adv.offer.people', { zone }), value: num(s.people) },
        { label: t('pg.adv.offer.left', { product: word(pick.r.name), place: pick.p.name }), value: t('pg.adv.offer.leftValue', { pct: Math.round(pick.r.level * 100) }) },
        { label: t('pg.adv.offer.pace'), value: t('pg.adv.offer.paceValue', { n: num(pick.r.per_hour), unit: word(pick.r.unit) }) },
        { label: t('pg.adv.offer.time'), value: t('pg.adv.tagged', { v: clockText(minute), tag }) },
      ],
      confirm_label: t('pg.adv.offer.confirm'),
      effect: t('pg.adv.offer.effect'),
      confirmed: done.has(id),
      source,
    })
    break
  }
  return out
}

export interface Confirmed {
  advice_id: string
  decision_id: string | null
  summary: string
}

/**
 * The organiser confirms one recommendation: only then is anything written. The recommendation is worked out again at this moment, so a
 * figure that changed or a place that was fixed in the meantime is refused, not applied from memory. One confirmation per recommendation.
 *
 * `announcer` is `mayAnnounce` of the session (owner or organiser). An offer is an announcement to participants, so it takes the same
 * permission as the „Anunță” panel of Event Control: a finance head sees the offer but cannot send it.
 */
export function confirmAdvice(store: Store, scope: Scope | null, adviceId: string, now: Date, announcer: boolean): Result<Confirmed> {
  if (!moneyScope(scope)) return fail('NEAUTORIZAT', 'Recomandările de venit sunt pentru organizator și pentru șeful Financiar.')
  if (adviceId.startsWith('oferta:') && !announcer) return fail('NEAUTORIZAT_ANUNT', 'Anunțul către participanți îl trimite organizatorul. Spune-i oferta sau cere-i să o confirme.')
  const advice = adviceAt(store, now).find((a) => a.id === adviceId)
  if (!advice) return fail('NOT_CURRENT', 'Recomandarea nu mai e valabilă: cifrele s-au schimbat. Reîncarcă pagina.')
  if (advice.confirmed) return fail('ALREADY', 'Recomandarea a fost deja confirmată.')
  const post = actAs(store, scope)
  if (!post) return fail('NO_POST', 'Nu există un post în numele căruia să se scrie decizia.')
  const by = isAll(scope as Scope) ? 'Organizator' : `${store.posts.get(post)?.title ?? post}`
  const [kind, a, b] = adviceId.split(':')
  let decision: string | null = null
  let summary = advice.action
  if (kind === 'oferta') {
    const sent = sendAnnouncementOnce(store, { title: `Ofertă în ${store.workPoints.get(a)?.display_name ?? a}`.slice(0, 60), text: advice.action.slice(0, 240), target: a, severity: 'info', minutes: 30 }, { label: by, post_id: isAll(scope as Scope) ? null : post, via: 'ecran' }, now)
    if (!sent.ok) return sent
    decision = sent.value.decision_id
    summary = 'Anunțul a plecat către participanții din zonă.'
  } else if (kind === 'stoc') {
    const posts = restockPosts(store, a)
    const requester = posts.requester?.id ?? post
    const place = stockAt(store, now).find((p) => p.work_point_id === a)
    const row = place?.rows.find((r) => r.sku === b)
    if (!place || !row) return fail('NOT_CURRENT', 'Produsul nu mai e în lista celor care se termină.')
    const r = requestRestock(store, { work_point_id: a, lines: [{ sku: b, qty: Math.max(1, row.capacity - row.qty) }], requested_by_post_id: requester }, now)
    if (!r.ok) return r
    decision = r.value.decision_id
    summary = 'Cererea de marfă așteaptă aprobarea postului de deasupra.'
  } else if (kind === 'muta_bar') {
    const where = store.workPoints.get(a)
    if (!where) return fail('NOT_FOUND', 'Barul nu mai există.')
    decision = recordDecision(store, {
      what: advice.title,
      where_work_point_id: where.id,
      proposed_by_post_id: post,
      based_on: `Recomandare de venit, cifre ${advice.source === 'simulator' ? 'simulate' : 'live'}: ${advice.figures.map((f) => `${f.label} ${f.value}`).join('; ')}.`,
      options: [{ label: 'Aprob mutarea', consequence: 'Barul se mută lângă zona fără servire; mutarea se face din pagina locului.' }, { label: 'Nu mut nimic', consequence: 'Barul rămâne unde e.' }],
      decided_by_post_id: post,
      chosen: 'Aprob mutarea',
      why: `Confirmat de ${by} din pagina Venituri.`,
      informed_post_ids: [],
      tasks: [],
      changed: 'mutare aprobată, încă neexecutată',
      source: 'venituri',
      by,
    }, now).id
    summary = 'Decizia e în registru. Mută barul din pagina locului.'
  } else return fail('UNKNOWN', 'Recomandare necunoscută.')
  append(store, { type: 'bani.advice_confirmed', actor: post, subject: `recomandare:${adviceId}`, data: { advice_id: adviceId, decision_id: decision, kind, by }, synthetic: true }, now)
  return { ok: true, value: { advice_id: adviceId, decision_id: decision, summary } }
}
