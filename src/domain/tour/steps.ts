/**
 * The guided demo „Prezentare în 5 minute": a fixed list of steps, the order the presenter walks the jury through. Pure data and pure
 * functions: no clock, no store, nothing written. A step only says where to go, what to point at and which texts to show; the card that
 * shows it is a client component that never changes anything on the screen it points at.
 */
import type { Key } from '../../lib/i18n'
import { SCREEN_FULL, SCREEN_PARAM } from '../../components/control/map-screen'

/**
 * The walk follows the product's three parts, in this order: tickets (the demo shop, a ticket, how Scena connects to the platform that sells them), organisation
 * (a new event in five steps, People, the gate reader, Event Control on the whole screen, QM's question there, a department home) and engagement (the Jackpot montage, the approval, the tracked link, the Bucla
 * dashboard) and, last, Frontrow (missions for fans, with points; the organiser's approval queue).
 */
export type StepId = 'shop' | 'ticket' | 'integrare' | 'newevent' | 'people' | 'gate' | 'control' | 'qm' | 'department' | 'montage' | 'approval' | 'tracked' | 'bucla' | 'frontrow'

/** The part of the product a step belongs to. */
export type Part = 'tickets' | 'organisation' | 'engagement'

/** The place of a step: a page and, on Event Control, the level of the map (a zone, and a place inside it) and whether the map takes the whole screen. */
export interface Where {
  path: '/magazin' | '/demo/bilet' | '/consola/integrare' | '/consola/evenimente/nou' | '/consola/oameni' | '/consola/poarta' | '/control' | '/consola/departament/dep-74' | '/consola/studio/jackpot/montaj' | '/consola/studio' | '/consola/bucla' | '/consola/frontrow'
  zona?: string
  loc?: string
  /** Event Control with the map on the whole screen (`?ecran=complet`): a view state in the address, nothing is written. */
  full?: boolean
}

export interface TourStep {
  id: StepId
  part: Part
  where: Where
  /** `data-tour` names in order of preference: the first one found on the page is pointed at. */
  targets: readonly string[]
  title: Key
  body: Key
  /** Said when none of the targets is on the screen. */
  missing: Key
  /** Event Control opens QM and writes this question in its field. The presenter presses Enter; nothing is sent from here. */
  prefill?: Key
  /** Event Control opens its safety panel (view state only; the plan is shown, nothing is started). */
  panel?: 'safety'
  /** Needs the demo emitter to be running; without it the step says so and does nothing. */
  needs?: 'live-feed'
  /** What the card says instead of the body when `needs` is not met. */
  unavailable?: Key
  /** What the card says instead of the body when the element it points at says it has nothing to show yet (`data-tour-empty="true"`): no demo data is made up to fill it. */
  empty?: Key
  /** What the card says when the element it points at says that the work of the step is already done (`data-tour-done="true"`): it wins over `empty`, so a queue that is empty because its clip was approved does not read as „nothing happened”. */
  done?: Key
}

/** The zone and the place of the walk on Event Control: the stage sector of the Beach, Please! 2026 layout and its main stage. */
export const TOUR_ZONE = 'sector-1'
export const TOUR_PLACE = 'scena-1'

const step = (id: StepId, part: Part, where: Where, targets: readonly string[], empty?: Key, done?: Key): TourStep => ({ id, part, where, targets, title: `tour.${id}.title`, body: `tour.${id}.body`, missing: 'tour.missing', ...(empty ? { empty } : {}), ...(done ? { done } : {}) })

export const STEPS: readonly TourStep[] = [
  step('shop', 'tickets', { path: '/magazin' }, ['shop']),
  step('ticket', 'tickets', { path: '/demo/bilet' }, ['ticket']),
  step('integrare', 'tickets', { path: '/consola/integrare' }, ['integrare']),
  step('newevent', 'organisation', { path: '/consola/evenimente/nou' }, ['newevent']),
  step('people', 'organisation', { path: '/consola/oameni' }, ['people']),
  step('gate', 'organisation', { path: '/consola/poarta' }, ['gate']),
  step('control', 'organisation', { path: '/control', full: true }, ['map', 'kpi']),
  // QM opens on Event Control with a prepared question already in its field; the presenter sends it with Enter (it is answered without a model key too)
  { ...step('qm', 'organisation', { path: '/control' }, ['qm-panel', 'qm']), prefill: 'qm.quick.1' },
  step('department', 'organisation', { path: '/consola/departament/dep-74' }, ['department']),
  step('montage', 'engagement', { path: '/consola/studio/jackpot/montaj' }, ['montaj'], 'tour.montage.empty'),
  step('approval', 'engagement', { path: '/consola/studio' }, ['approval', 'clips'], 'tour.approval.empty', 'tour.approval.done'),
  step('tracked', 'engagement', { path: '/consola/studio' }, ['clips', 'approval'], 'tour.tracked.empty'),
  step('bucla', 'engagement', { path: '/consola/bucla' }, ['bucla']),
  step('frontrow', 'engagement', { path: '/consola/frontrow' }, ['frontrow'], 'tour.frontrow.empty'),
]

/** What the walk depends on, found out once when it starts. */
export interface TourContext {
  /** The demo emitter is running, so switching to Live shows numbers. */
  liveFeed: boolean
}

/** A step the walk cannot do now: the card says why and Next moves on. */
export const isSkipped = (step: TourStep, ctx: TourContext): boolean => step.needs === 'live-feed' && !ctx.liveFeed

/** The text a step shows: the unavailable one when the step cannot be done, the done one when its work was already done, the empty one when what it points at has nothing to show yet, else its body. */
export const bodyKeyOf = (step: TourStep, ctx: { skipped: boolean; empty: boolean; done?: boolean }): Key =>
  ctx.skipped && step.unavailable ? step.unavailable : ctx.done && step.done ? step.done : ctx.empty && step.empty ? step.empty : step.body

export const clampStep = (i: number): number => (Number.isFinite(i) ? Math.min(STEPS.length - 1, Math.max(0, Math.trunc(i))) : 0)

/** The address of a step, as a path with its query. The page reads `zona` and `loc` and opens that level. */
export function hrefOf(where: Where): string {
  const q = new URLSearchParams()
  if (where.zona) q.set('zona', where.zona)
  if (where.loc) q.set('loc', where.loc)
  if (where.full) q.set(SCREEN_PARAM, SCREEN_FULL)
  const text = q.toString()
  return `${where.path}${text ? `?${text}` : ''}`
}

/** The next index, or null after the last one. */
export const nextIndex = (i: number): number | null => (i + 1 < STEPS.length ? i + 1 : null)
/** The previous index, or null before the first one. */
export const prevIndex = (i: number): number | null => (i > 0 ? i - 1 : null)

/** „3 din 10": the place of a step in the walk. */
export const progressOf = (i: number): { at: number; of: number } => ({ at: clampStep(i) + 1, of: STEPS.length })

/** What survives a page change: where the walk is and whether it moves by itself. Kept in the tab's session storage, never in the store. */
export interface TourState {
  step: number
  auto: boolean
}

export const TOUR_KEY = 'scena.tour.v1'
/** How long a step stays when the walk moves by itself: the time to read one sentence and look at the screen. The whole walk is `STEPS.length * AUTO_SECONDS` seconds. */
export const AUTO_SECONDS = 21

export const serializeTour = (s: TourState | null): string | null => (s ? JSON.stringify({ step: clampStep(s.step), auto: s.auto }) : null)

export function parseTour(raw: string | null | undefined): TourState | null {
  if (!raw) return null
  try {
    const v = JSON.parse(raw) as { step?: unknown; auto?: unknown }
    if (typeof v.step !== 'number') return null
    return { step: clampStep(v.step), auto: v.auto === true }
  } catch {
    return null
  }
}

/** Where the walk sits now, for a `data-tour-level` check: `/control?zona=…` is on Event Control. */
export const sameScreen = (a: Where, pathname: string): boolean => a.path === pathname

export interface Rect {
  left: number
  top: number
  width: number
  height: number
}
export type Dock = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'

const overlap = (a: Rect, b: Rect): number => {
  const w = Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left)
  const h = Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top)
  return w > 0 && h > 0 ? w * h : 0
}

/**
 * Where the card of a step sits on a screen so it does not cover what it points at: the corner whose rectangle overlaps the target least,
 * bottom corners first. `avoid` are the rectangles of things that must stay reachable (the map's own controls, its breadcrumb): the card
 * keeps off them too, and when no corner is free it takes the one that covers the least, the target counting double.
 */
export function pickDock(target: Rect | null, screen: { width: number; height: number }, card: { width: number; height: number }, margin = 16, bottomInset = 40, leftInset = 0, avoid: readonly Rect[] = []): Dock {
  const order: Dock[] = ['bottom-left', 'bottom-right', 'top-right', 'top-left']
  if (!target && avoid.length === 0) return 'bottom-left'
  const place = (d: Dock): Rect => ({
    left: d.endsWith('left') ? margin + leftInset : screen.width - margin - card.width,
    top: d.startsWith('top') ? margin + 56 : screen.height - bottomInset - margin - card.height,
    width: card.width,
    height: card.height,
  })
  let best = order[0]
  let bestArea = Infinity
  for (const d of order) {
    const spot = place(d)
    const area = (target ? 2 * overlap(spot, target) : 0) + avoid.reduce((n, r) => n + overlap(spot, r), 0)
    if (area < bestArea) {
      best = d
      bestArea = area
    }
    if (area === 0) return d
  }
  return best
}
