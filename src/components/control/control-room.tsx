'use client'

import './control.css'
import './map-screen.css'
import './overlays.css'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import type { Action } from '../../domain/control/types'
import type { IssueCard, ControlView } from '../../domain/control/view'
import type { ZoneView } from '../../domain/control/zone'
import type { MapData } from '../../domain/structura/map-data'
import { placeIdsIn, zoneOfParam, zoneOfPlace, zoneParamOf } from '../../domain/structura/zone-geometry'
import { acceptForecastAlert, actOnIssue, anchorClockAt, fetchZone } from '../../lib/control-client'
import type { PredictiveAlert } from '../../domain/control/predictive'
import type { DispatchRow } from '../../domain/teren/dispatch'
import { stampLabel } from '../../lib/live-client'
import type { ZoneFocus } from '../harta3d/context'
import { Button, IconButton } from '../ds/button'
import { KpiTile } from '../ds/kpi-tile'
import { Popover } from '../ds/popover'
import { Tabs } from '../ds/segmented'
import { Sheet } from '../ds/sheet'
import { TimelineDrill } from './timeline-drill'
import { AnimatedNumber } from './animated-number'
import { ControlMap } from './control-map'
import { DataChip, DataNotice, Freshness, SourcePicker } from './data-source'
import { OpsChip } from './ops-chip'
import { FinancePanel } from './finance-panel'
import { HandoffList } from '../mesaje/handoff-list'
import { MessageButton, MessageDrawer } from '../mesaje/message-drawer'
import { IssueList } from './issue-list'
import { shortIssue } from './issue-short'
import { OrgExplorer, type NodeRef } from './org-explorer'
import { ClockPicker, StageProgramme } from './programme-panel'
import { useControl } from './use-control'
import { useLocationOverview } from './use-location'
import type { CameraMark } from '../harta/ground-map'
import { QmBubble } from './qm-bubble'
import { EveningLabel, IncidentDetail } from './evening'
import { INCIDENT_OPEN, INCIDENT_PARAM } from '../../domain/prezentare/steps'
import { STAGE_VIEW_EVENT } from '../prezentare/stage-store'
import { AnnouncePanel } from './announce-panel'
import { SafetyPanel } from './safety-panel'
import { EvacuationBanner } from '../siguranta/evacuation-banner'
import { DispatchChip, DispatchList } from './dispatch-chips'
import { DayIssuesBoard, ForecastBoard, UpcomingBlock } from './forecast-panel'
import { CanAnchorContext, Frozen } from './frozen'
import { ANCHOR_HINT, PAST_REFUSAL } from '../../domain/control/cursor-shared'
import { TimeCursorBar } from './time-cursor'
import { useTimeCursor } from './use-cursor'
import { clockText as hhmmText } from '../../domain/control/curves'
import { rightCover, setOpen, toggled, type RightPanel } from './right-panel'
import { escapeAction, foldsOnFull, readScreen, withScreen } from './map-screen'
import { useOverlayInsets } from './use-overlay-insets'
import { LangSwitch } from '../lang-switch'
import { ControlGuide } from './control-guide'
import { TourStartButton } from '../tour/tour'
import { useTourStep } from '../tour/tour-store'
import { useT } from '../../lib/i18n/client'
import type { TFn } from '../../lib/i18n'
import { tr } from '../../lib/i18n/glossary-control'
import { ControlToolbar } from '../shell/control-toolbar'
import { ShowPreview, FestivalNumbers, FirstVisit, LayerPicker, layerLabel, type Layer } from './festival-overview'
import { mapNotes } from './map-layers'
import { useLocationSales } from './use-location-sales'
import { isFinanceKind } from '../../domain/control/issue-groups'
import './event-control.css'

export interface RoomSession {
  /** The post the session is bound to; null for the owner and the organiser. */
  post_id: string | null
  /** May move the demo clock (the owner and the organiser). */
  demo?: boolean
  can_clock: boolean
  /** The pages of posts and decisions are open to this session. */
  links: boolean
  /** Where the explorer starts: the root of what the session may open. */
  start: NodeRef
  /** The owner's own session (the password): the small status indicator is drawn in the header. Nobody else gets it, and the route behind it refuses anybody else. */
  ops?: boolean
}

export interface ControlRoomProps {
  initial: ControlView
  map: MapData
  session: RoomSession
  /** What the address asked for: a zone open (its address name), and a place inside it. Already cut to what the session may see. */
  level: { zone: string | null; loc: string | null; /** The address asked for the map on the whole screen (`?ecran=complet`). */ full?: boolean; /** The address asked for the report from the ground to be open (`?raport=incident`). */ report?: boolean }
  layout: { label: string; subtitle: string }
}

const pct = (n: number): string => `${Math.round(n * 100)}%`
const trendOf = (t: TFn, trend: ControlView['sectors'][number]['trend']): string => t(`ctl.trend.${trend}`)

/** The simulated numbers of a place, in words, for its panel. Only what the telemetry has for that kind of place. */
function numbersOf(id: string, view: ControlView, t: TFn, num: (n: number) => string): string[] {
  const sector = view.sectors.find((s) => s.id === id)
  if (sector) return [t('ctl.place.sector', { people: num(sector.people), capacity: num(sector.capacity), fill: pct(sector.fill), trend: trendOf(t, sector.trend) })]
  const gate = view.gates.find((g) => g.id === id)
  if (gate) return [t('ctl.place.gate', { n: gate.entered_total, rate: gate.per_minute }), t('ctl.place.queue', { n: gate.queue })]
  const stock = view.stock.find((s) => s.id === id)
  if (stock) return [stock.minutes_left !== null && stock.minutes_left < 999 ? t('ctl.place.stockLeft', { p: pct(stock.stock), m: stock.minutes_left }) : t('ctl.place.stock', { p: pct(stock.stock) }), t('ctl.place.queue', { n: stock.queue })]
  const block = view.sanitary.find((b) => b.id === id)
  if (block) return [block.status === 'ok' ? t('ctl.place.ok') : block.status === 'aglomerat' ? t('ctl.place.crowded') : t('ctl.place.out')]
  const stage = view.stages.find((s) => s.id === id)
  if (stage) return [t('ctl.place.stage', { n: num(stage.audience), inside: num(view.totals.inside) })]
  return []
}

type Tone = 'ok' | 'warn' | 'bad'
const fillTone = (fill: number, warn: number, bad: number): Tone => (fill >= bad ? 'bad' : fill >= warn ? 'warn' : 'ok')

/** Where the notices of the live bar start (`components/live/live-bar.tsx` reads it). */
const TOAST_TOP_VAR = '--live-toast-top'
const subscribeFullShort = (notify: () => void) => {
  window.addEventListener('resize', notify)
  return () => window.removeEventListener('resize', notify)
}

const SHORT_SCREEN = '(max-height: 780px)'
const subscribeShort = (notify: () => void) => {
  const query = window.matchMedia(SHORT_SCREEN)
  query.addEventListener('change', notify)
  return () => query.removeEventListener('change', notify)
}

/**
 * A titled list of the right column: a header with a note, then rows. A `collapsible` board folds under its header; on a short
 * screen (under 780 px of height, a 1280 x 720 laptop) it starts folded, so the issues keep the room.
 */
/** A small line icon in front of the label of a header action. */
const HeadIcon = ({ d }: { d: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
)

function Board({ title, note, index = 0, collapsible, bare, children }: { title: string; note: string; index?: number; collapsible?: boolean; /** Inside a tab: no card and no heading of its own (the tab names it), the note as one quiet line. */ bare?: boolean; children: ReactNode }) {
  const short = useSyncExternalStore(subscribeShort, () => window.matchMedia(SHORT_SCREEN).matches, () => false)
  const [chosen, setChosen] = useState<boolean | null>(null)
  const open = chosen ?? !(collapsible && short)
  const setOpen = (next: (o: boolean) => boolean) => setChosen(next(open))
  if (bare) {
    return (
      <section className="board-bare" aria-label={title}>
        <p className="ds-body px-3 pb-1">{note}</p>
        <ul className="grid gap-0.5 px-1.5 pb-1">{children}</ul>
      </section>
    )
  }
  return (
    <section className="board ds-card ds-rise" aria-label={title} style={{ ['--i' as string]: index }}>
      <h3 className="board-head">
        {collapsible ? (
          <button type="button" className="board-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <span className="board-caret" aria-hidden="true" data-open={open}>›</span>
            <span className="ds-title">{title}</span>
            <span className="ds-body ml-auto">{note}</span>
          </button>
        ) : (
          <>
            <span className="ds-title">{title}</span>
            <span className="ds-body">{note}</span>
          </>
        )}
      </h3>
      {open && <ul className="grid gap-0.5 px-1.5 pb-1">{children}</ul>}
    </section>
  )
}

/** One row of a board: a name, an animated bar, a value and a small line under it. A click selects the place on the map. */
function MeterRow({ name, fill, tone, value, sub, trend, active, onClick }: { name: string; fill: number; tone: Tone; value: string; sub: string; trend?: string; active: boolean; onClick(): void }) {
  const { t } = useT()
  return (
    <li>
      <button type="button" className="meter-row" data-active={active} data-tone={tone} onClick={onClick} aria-label={t('ctl.meter.aria', { name, value, sub })} aria-pressed={active}>
        <span className="flex items-baseline justify-between gap-2">
          <span className="meter-dot" aria-hidden="true" />
          <span className="ds-title min-w-0 flex-1 truncate">{name}</span>
          <span className="meter-value ds-title ds-num">{value}</span>
        </span>
        <span className="meter-foot">
          <span className="ds-body ds-num truncate">{sub}{trend ? ` · ${trend}` : ''}</span>
          <span className="meter-track" aria-hidden="true">
            <span className="meter-fill" style={{ transform: `scaleX(${Math.max(0, Math.min(1, fill))})` }} />
          </span>
        </span>
      </button>
    </li>
  )
}

function ZonePanel({ id, links, sourceNote, part }: { id: string; links: boolean; sourceNote: string; /** `brief`: the figures, facts and issues; `people`: who is on shift there. */ part: 'brief' | 'people' }) {
  const { t, lang, num } = useT()
  const [zone, setZone] = useState<ZoneView | null | undefined>(undefined)
  const [asked, setAsked] = useState(id)
  if (asked !== id) {
    setAsked(id)
    setZone(undefined)
  }
  useEffect(() => {
    let alive = true
    void fetchZone(id).then((z) => alive && setZone(z))
    return () => {
      alive = false
    }
  }, [id])
  if (zone === undefined) return <div className="org-skeleton" aria-busy="true" />
  if (zone === null) return <p className="text-sm text-ink-3">{t('ctl.zone.none')}</p>
  if (part === 'people') {
    return (
      <div className="grid gap-1 text-sm">
        <p className="ds-title mb-1">{t('ctl.zone.people', { n: zone.people.length })}</p>
        {zone.people.length === 0 ? (
          <p className="text-xs text-ink-3">{zone.no_posts ? t('ctl.zone.noPosts') : t('ctl.zone.nobody')}</p>
        ) : (
          <ul className="grid gap-1 text-xs">
            {zone.people.map((p) => (
              <li key={p.post_id}>
                <span className="live-dot on" aria-hidden="true" style={{ marginRight: 4 }} />
                {links ? <Link className="org-link" href={`/consola/post/${encodeURIComponent(p.post_id)}`}>{p.title}</Link> : p.title}, {p.holder} <span className="text-ink-3">({p.department})</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    )
  }
  return (
    <div className="grid gap-3 text-sm">
      {zone.live && <p>{t('ctl.zone.live', { people: num(zone.live.people), capacity: num(zone.live.capacity), fill: pct(zone.live.fill) })} <span className="text-ink-3">({sourceNote})</span></p>}
      {zone.public_facts.length > 0 && (
        <dl className="grid gap-1.5" aria-label={t('ctl.zone.facts')}>
          {zone.public_facts.map((f) => (
            <div key={f.label}>
              <dt className="text-xs text-ink-3">{tr(lang, f.label)}</dt>
              <dd>{tr(lang, f.value)}</dd>
              <dd className="text-[11px] text-ink-3">{t('ctl.zone.source', { source: tr(lang, f.source) })}</dd>
            </div>
          ))}
        </dl>
      )}
      {zone.issues.map((i) => (
        <p key={i.key} className="rounded-ctl border border-edge bg-canvas px-3 py-2 text-footnote">{tr(lang, i.headline.replace(', ajunge cam 999 de minute', ''))}</p>
      ))}
      {zone.muted.map((m) => (
        <p key={m} className="text-xs text-ink-3">{tr(lang, m)}</p>
      ))}
    </div>
  )
}

/** The tabs of the inspector on the left of the map. */
type InspTab = 'brief' | 'people' | 'resources' | 'activity'

/** The inspector's tabs and the panel of the chosen one; with fewer than two tabs the content stands alone. Keyed by what is open, so a new place starts on „Pe scurt”. */
function InspectorTabs({ tabs, initial, children }: { initial?: InspTab; tabs: { id: InspTab; label: string }[]; children(tab: InspTab): ReactNode }) {
  const { t } = useT()
  const [chosen, setChosen] = useState<InspTab>(initial ?? tabs[0]?.id ?? 'brief')
  const tab = tabs.some((x) => x.id === chosen) ? chosen : (tabs[0]?.id ?? 'brief')
  if (tabs.length < 2) return <div className="ov-body">{children(tab)}</div>
  return (
    <>
      <div className="insp-tabs-row">
        <Tabs<InspTab> label={t('ctl.insp.aria')} className="insp-tabs" value={tab} onChange={setChosen} options={tabs.map((x) => ({ id: x.id, label: x.label, props: { 'data-testid': `insp-tab-${x.id}` } }))} idOf={(id) => ({ tab: `insp-tab-${id}`, panel: `insp-panel-${id}` })} />
      </div>
      <div role="tabpanel" id={`insp-panel-${tab}`} aria-labelledby={`insp-tab-${tab}`} className="ov-body" data-testid="inspector-panel">{children(tab)}</div>
    </>
  )
}

type Selection = { kind: 'place' | 'person'; id: string }

/** The boards of the right column, behind one row of tabs. */
type BoardId = 'sectors' | 'gates' | 'stock' | 'day'

/** The address of a level: `/control?zona=<zone>&loc=<place>`, keeping whatever else the address already carries (`ca`). */
function addressOf(zone: string | null, place: string | null): string {
  const q = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search)
  for (const k of ['zona', 'loc', 'punct']) q.delete(k)
  if (zone) q.set('zona', zone)
  if (place) q.set('loc', place)
  const text = q.toString()
  return `/control${text ? `?${text}` : ''}`
}

/** A small chevron that folds a panel into its title and opens it again; `name` is what the screen reader hears it fold. */
function FoldButton({ name, folded, onToggle, className = '' }: { name: string; folded: boolean; onToggle(): void; className?: string }) {
  const { t } = useT()
  return (
    <button type="button" className={`fold-toggle ${className}`} aria-expanded={!folded} aria-label={t(folded ? 'ctl.full.unfold' : 'ctl.full.fold', { name })} title={t(folded ? 'ctl.full.unfold' : 'ctl.full.fold', { name })} onClick={onToggle}>
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.500 6 7.500 9 4.500" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </button>
  )
}

/** The three levels of the map as a breadcrumb: Festival, the zone, the place. Every crumb is a button that goes there. */
function Breadcrumb({ zone, place, full, onFestival, onZone }: { zone: string | null; place: string | null; full: boolean; onFestival(): void; onZone(): void }) {
  const { t } = useT()
  return (
    <nav aria-label={t('ctl.crumb.aria')} className="map-chip pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-ctl px-3 py-1.5 text-body" data-testid="map-breadcrumb">
      <button type="button" className="org-link" aria-current={!zone && !place ? 'page' : undefined} onClick={onFestival}>{t('ctl.crumb.festival')}</button>
      {zone && (
        <>
          <span aria-hidden="true">›</span>
          <button type="button" className="org-link" aria-current={!place ? 'page' : undefined} onClick={onZone}>{zone}</button>
        </>
      )}
      {place && (
        <>
          <span aria-hidden="true">›</span>
          <span aria-current="page" className="font-semibold">{place}</span>
        </>
      )}
      {(zone || place || full) && <span className="crumb-hint ml-2 hidden text-caption2 text-ink-3 md:inline">{t(full ? 'ctl.crumb.escFull' : 'ctl.crumb.esc')}</span>}
    </nav>
  )
}

/** „Departamente în zonă”: who works in the zone, who heads it and how many are on shift now. A click lights only its people on the map. */
function ZoneDepartments({ block, picked, onPick }: { block: NonNullable<ControlView['zone']>; picked: string | null; onPick(id: string): void }) {
  const { t } = useT()
  if (block.departments.length === 0) return <p className="text-xs text-ink-3">{block.no_posts ? t('ctl.deps.noneHere') : t('ctl.deps.noneMine')}</p>
  return (
    <section aria-label={t('ctl.deps.title')} data-testid="zone-departments">
      <h3 className="ds-title mb-1">{t('ctl.deps.title')}</h3>
      <ul className="grid gap-0.5">
        {block.departments.map((d) => (
          <li key={d.id}>
            <button type="button" className="meter-row" data-active={picked === d.id} aria-pressed={picked === d.id} onClick={() => onPick(d.id)} aria-label={t('ctl.deps.aria', { name: d.name, n: d.on_shift })}>
              <span className="flex items-baseline justify-between gap-2">
                <span className="ds-title min-w-0 flex-1 truncate">{d.name}</span>
                <span className="ds-title ds-num">{d.on_shift}</span>
              </span>
              <span className="ds-body flex justify-between gap-2">
                <span className="truncate">{d.head ? t('ctl.deps.head', { name: d.head.holder }) : t('ctl.deps.headHidden')}</span>
                <span>{t('ctl.onShiftNow')}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * Event Control: the 3D map as the hero, a strip of live numbers on top, „Ce cere atenție” on the right, the last events at the bottom.
 * The map has three levels on the same scene: the whole festival, one zone opened (the camera frames it, the rest dims, the numbers and the
 * lists switch to it) and one place of that zone. The address carries the level (`?zona=…&loc=…`) and Escape goes one level up.
 * It polls one small read; everything that moves (tints, rings, people walking) is drawn from that answer by the map. All numbers are simulated and the screen says so.
 */
export function ControlRoom({ initial, map, session, level, layout }: ControlRoomProps) {
  const { t, lang, num } = useT()
  const [zoneParam, setZoneParam] = useState<string | null>(level.zone)
  const [selected, setSelected] = useState<Selection | null>(level.loc ? { kind: 'place', id: level.loc } : null)
  const [picked, setPicked] = useState<string | null>(null)
  // the report from the ground of the prepared evening, open or not: the address carries it (`?raport=incident`), a click on its exclamation mark opens it too
  const [reportOpen, setReportOpen] = useState(level.report ?? false)
  // the map on the whole screen: the address carries it (`?ecran=complet`), the browser's Fullscreen API is asked for on top of it where it is allowed
  const [full, setFull] = useState(level.full ?? false)
  const room = useRef<HTMLDivElement>(null)
  const fullRef = useRef(full)
  // what is folded: the header and commands, the numbers, the panel on the right (view state, kept while the room is open)
  const [deskFolded, setDeskFolded] = useState(false)
  const [fold, setFoldState] = useState<{ head: boolean; kpi: boolean | null; right: boolean | null }>({ head: false, kpi: null, right: null })
  // the numbers and the right panel start folded in full screen on a short window, until the person chooses: the same whether the full screen came from the button or opened with the address
  const shortFull = useSyncExternalStore(subscribeFullShort, () => foldsOnFull(window.innerHeight), () => false)
  const kpiFolded = fold.kpi ?? (full && shortFull)
  const rightFolded = full ? (fold.right ?? shortFull) : deskFolded
  const toggleFold = useCallback((part: 'head' | 'kpi' | 'right') => {
    if (!fullRef.current && part === 'right') return setDeskFolded(value => !value)
    setFoldState(f => ({ ...f, [part]: !(f[part] ?? foldsOnFull(window.innerHeight)) }))
  }, [])
  const live = useControl(initial, zoneParam)
  // the time cursor: the room draws one view, the live poll at „acum” and the view of the instant otherwise; it never writes anything
  const selectRef = useRef<(id: string) => void>(() => undefined)
  const names = useMemo(() => new Map(map.work_points.map((w) => [w.id, w.display_name])), [map.work_points])
  const nameOf = useCallback((id: string): string => names.get(id) ?? map.zones.find((z) => z.id === id)?.name ?? id, [names, map.zones])
  const focusPlace = useCallback((id: string) => selectRef.current(id), [])
  const tc = useTimeCursor(live, zoneParam, nameOf, focusPlace, session.demo)
  const [guideLight, setGuideLight] = useState<number | null>(null)
  const { view } = tc
  const off = tc.cursor !== null
  const { seek, cursorNow } = tc
  // „Lucrează de aici”: in the simulation, a session that may move the clock makes the moment it looks at the present (the server decides and checks)
  const canAnchor = off && session.can_clock && view.data.source === 'simulator'
  const [anchoring, setAnchoring] = useState(false)
  const [anchorError, setAnchorError] = useState<string | null>(null)
  const anchorHere = async (): Promise<void> => {
    const at = cursorNow() ?? tc.cursor
    if (at === null || anchoring) return
    setAnchoring(true)
    setAnchorError(null)
    tc.pause()
    const r = await anchorClockAt(new Date(at).toISOString())
    setAnchoring(false)
    if (!r.ok) return setAnchorError(r.errors[0] ?? 'Nu s-a putut trimite. Încearcă din nou.')
    // the moment is now the present: the cursor leaves the address, the view and the day are read again
    tc.backToNow()
    live.refresh()
    tc.refreshDay()
  }
  const skewRef = useRef(live.skewMs)
  useEffect(() => {
    skewRef.current = live.skewMs
  })
  const qmTime = useMemo(() => ({ viewAt: tc.cursor === null ? null : new Date(tc.cursor).toISOString(), viewAtNow: () => { const at = cursorNow(); return at === null ? null : new Date(at).toISOString() }, onCursor: (at: string | null) => seek(at === null ? null : Date.parse(at)), serverNow: () => Date.now() + skewRef.current }), [tc.cursor, seek, cursorNow])
  const clockAt = useCallback((iso: string): string => { const d = new Date(Date.parse(iso) + view.offset_min * 60_000); return hhmmText(d.getUTCHours() * 60 + d.getUTCMinutes()) }, [view.offset_min])
  // the state line of an order given through QM: it reads the present (never the moment the cursor looks at), and an order carried out reads the view again
  const refreshLive = live.refresh
  const refreshDay = tc.refreshDay
  const refreshAll = useCallback(() => {
    refreshLive()
    refreshDay()
  }, [refreshLive, refreshDay])
  const liveIssues = live.view.issues
  const closedEvening = live.view.evening?.closed ?? null
  const dispatchResolved = useCallback(
    (row: DispatchRow): boolean =>
      (row.issue_key !== null && liveIssues.some((i) => i.key === row.issue_key && i.progress?.stage === 'rezolvat')) ||
      // the report from the ground of the prepared evening: closed after the team sent to its place got there
      (closedEvening !== null && nameOf(row.to_work_point_id) === closedEvening.place && Date.parse(closedEvening.at) >= Date.parse(row.created_at)),
    [liveIssues, closedEvening, nameOf],
  )
  const acceptAlert = useCallback(async (a: PredictiveAlert): Promise<string | null> => {
    const r = await acceptForecastAlert(a.key, session.post_id)
    live.refresh()
    tc.refreshDay()
    return r.ok ? null : (r.errors[0] ?? t('ctl.failed'))
  }, [session.post_id, live, tc, t])
  // location: the indicator is always on for the organiser and the owner; the heatmap layer is a switch (off at first)
  const [heatOn, setHeatOn] = useState(false)
  // messages: the drawer and the thread open in it; the count and the lists come from the same poll as everything else
  const [openThread, setOpenThread] = useState<string | null>(null)
  // the right of the map holds one surface at a time, Messages or QM; the camera frames the map in what the open one leaves free
  const [rightOpen, setRightOpen] = useState<RightPanel | null>(null)
  const messagesOpen = rightOpen === 'messages'
  const [covers, setCovers] = useState<Record<RightPanel, number>>({ messages: 0, qm: 0 })
  const setMessagesCover = useCallback((px: number) => setCovers((c) => (c.messages === px ? c : { ...c, messages: px })), [])
  // the simulated cameras: the markers (off until asked) and the cone of the one QM is talking about
  const [activeCamera, setActiveCamera] = useState<CameraMark | null>(null)
  const [cameraMarks, setCameraMarks] = useState(false)
  const [cameraList, setCameraList] = useState<CameraMark[] | null>(null)
  useEffect(() => {
    if (!cameraMarks || cameraList) return
    void fetch('/api/qm/cameras', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((d: { cameras?: CameraMark[] } | null) => setCameraList(d?.cameras ?? [])).catch(() => setCameraList([]))
  }, [cameraMarks, cameraList])
  const setQmCover = useCallback((px: number) => setCovers((c) => (c.qm === px ? c : { ...c, qm: px })), [])
  const closeMessages = useCallback(() => setRightOpen((o) => setOpen(o, 'messages', false)), [])
  const onQmOpen = useCallback((open: boolean) => setRightOpen((o) => setOpen(o, 'qm', open)), [])
  useEffect(() => {
    const open = () => onQmOpen(true)
    if (window.location.hash === '#qm') {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
      open()
    }
    window.addEventListener('orbit:open-qm', open)
    return () => window.removeEventListener('orbit:open-qm', open)
  }, [onQmOpen])
  const [announceOpen, setAnnounceOpen] = useState(false)
  const [safetyOpen, setSafetyOpen] = useState(false)
  // while an evacuation runs the map gets the room: the figures, the ticker and the secondary boards fold away until asked for (view state, per evacuation)
  const [showAllFor, setShowAllFor] = useState<string | null>(null)
  // the guided tour shows the evacuation plan by opening this panel (view state only: the panel starts nothing by itself)
  const tourStep = useTourStep()
  const evacStart = view.safety.evacuation?.started_at ?? null
  const evacFocus = evacStart !== null && showAllFor !== evacStart
  const safetyShown = safetyOpen || tourStep?.step.panel === 'safety'
  // a step that is not about QM leaves QM's panel closed, so the next thing shown is not half covered
  const tourVisit = tourStep && !tourStep.step.prefill ? tourStep.visit : null
  const [seenVisit, setSeenVisit] = useState<number | null>(null)
  if (tourVisit !== null && tourVisit !== seenVisit) {
    setSeenVisit(tourVisit)
    setRightOpen((o) => setOpen(o, 'qm', false))
  }
  const location = useLocationOverview(session.can_clock, heatOn)
  const [chosenBoard, setBoardTab] = useState<BoardId>('sectors')
  const [boardOpen, setBoardOpen] = useState(false)
  const [layer, setLayer] = useState<Layer>('overview')
  const [details, setDetails] = useState(false)
  const en = lang === 'en'
  const activeLayer = evacFocus ? 'overview' : layer
  const allowSales = !!session.can_clock && !!session.demo
  const sales = useLocationSales(activeLayer === 'sales' && allowSales, off ? view.at : null, view.data.source, tc.playing)
  const notes = useMemo(() => mapNotes(activeLayer, view, sales, lang, num), [activeLayer, view, sales, lang, num])
  const chooseLayer = (next: Layer) => {
    setLayer(next)
    if (next === 'sectors' || next === 'stock' || next === 'gates') setBoardTab(next)
    setBoardOpen(false)
    room.current?.querySelector('.ec-scroll')?.scrollTo({ top: 0 })
    if (next !== 'overview' && rightFolded) toggleFold('right')
  }
  const toggleHeat = useCallback(() => setHeatOn((v) => !v), [])
  // the legend opens over the left of the map: the list of people on the way steps aside while it is read
  const [legendOpen, setLegendOpen] = useState(false)
  // what the location layer covers, said wherever the layer is (its switch, the legend, the label on the map)
  const overview = location.overview
  const coverage = useMemo(() => (overview ? { pct: overview.active_pct, active: overview.active_inside, simulated: overview.simulated } : null), [overview])
  const heatShown = heatOn && session.can_clock && coverage !== null
  const heatSource = coverage?.simulated ? t('ctl.simulated') : t('ctl.live')
  const heatText = !heatShown ? null : coverage.pct === null ? t('mapset.heat.chipNone') : t('mapset.heat.chip', { pct: coverage.pct, source: heatSource })
  const heatTitle = !heatShown ? undefined : coverage.pct === null ? t('mapset.heat.none') : t('mapset.heat.cover', { pct: coverage.pct, n: num(coverage.active), source: heatSource })
  const heatLayer = useMemo(() => (heatOn && location.overview ? { cells: location.overview.cells, cell: location.overview.cell } : null), [heatOn, location.overview])

  // the zone as the map draws it: its outline and the places inside it, worked out here from the map's own data so the camera does not wait for the poll
  const zoneObj = useMemo(() => zoneOfParam(map.zones, zoneParam), [map.zones, zoneParam])
  const places = useMemo(() => (zoneObj ? placeIdsIn(zoneObj, map.work_points) : []), [zoneObj, map.work_points])
  const placeSet = useMemo(() => new Set(places), [places])
  const zoneFocus = useMemo<ZoneFocus | null>(() => (zoneObj ? { id: zoneObj.id, polygon: zoneObj.polygon, places } : null), [zoneObj, places])
  const block = zoneObj && view.zone?.param === zoneParamOf(zoneObj) ? view.zone : null

  // cards that left the list stay a moment, moving out, instead of popping away
  const [prevIssues, setPrevIssues] = useState<IssueCard[]>(view.issues)
  const [leaving, setLeaving] = useState<IssueCard[]>([])
  if (view.issues !== prevIssues) {
    const now = new Set(view.issues.map((i) => i.key))
    const gone = prevIssues.filter((i) => !now.has(i.key))
    setPrevIssues(view.issues)
    if (gone.length > 0) setLeaving((l) => [...l.filter((x) => !now.has(x.key)), ...gone])
  }
  useEffect(() => {
    if (leaving.length === 0) return
    const t = setTimeout(() => setLeaving([]), 520)
    return () => clearTimeout(t)
  }, [leaving])

  // the three levels: every move writes the address, so a view can be linked and survives a reload
  const go = useCallback((zone: string | null, selection: Selection | null, how: 'push' | 'none' = 'push') => {
    setZoneParam(zone)
    setSelected(selection)
    setPicked(null)
    if (how === 'push' && typeof window !== 'undefined') {
      const next = addressOf(zone, selection?.kind === 'place' ? selection.id : null)
      if (next !== window.location.pathname + window.location.search) window.history.pushState(null, '', next)
    }
  }, [])
  const enterZone = useCallback((id: string) => {
    const z = zoneOfParam(map.zones, id)
    if (z) go(zoneParamOf(z), null)
  }, [map.zones, go])
  // a place opened from the whole festival opens inside the zone it stands in, so the breadcrumb always reads Festival, zone, place
  const openPlace = useCallback((id: string) => {
    const home = placeSet.has(id) ? zoneParam : (() => {
      const z = zoneOfPlace(map.zones, map.work_points, id)
      return z ? zoneParamOf(z) : null
    })()
    go(home, { kind: 'place', id })
  }, [go, placeSet, zoneParam, map.zones, map.work_points])
  /** From the map: a zone (or a sector, which is one) opens that zone, a place opens its panel. */
  const incidentPlace = view.evening?.incident?.work_point_id ?? null
  const onSelect = useCallback((id: string) => {
    // the place the report from the ground is about: its exclamation mark opens the report
    if (id === incidentPlace) setReportOpen(true)
    if (zoneOfParam(map.zones, id)) enterZone(id)
    else openPlace(id)
  }, [map.zones, enterZone, openPlace, incidentPlace])
  const closeReport = useCallback(() => {
    setReportOpen(false)
    const q = new URLSearchParams(window.location.search)
    if (!q.has(INCIDENT_PARAM)) return
    q.delete(INCIDENT_PARAM)
    const rest = q.toString()
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${rest ? `?${rest}` : ''}`)
  }, [])
  const up = useCallback(() => {
    if (selected) go(zoneParam, null)
    else if (zoneParam) go(null, null)
  }, [selected, zoneParam, go])
  const festival = useCallback(() => go(null, null), [go])
  /** Full screen on or off: the address first (replaceState, like the time cursor), then the browser's own full screen, which only a click or a key may start. */
  const screen = useCallback((next: boolean) => {
    fullRef.current = next
    setFull(next)
    if (typeof window === 'undefined') return
    const q = withScreen(window.location.search, next)
    const url = `${window.location.pathname}${q ? `?${q}` : ''}`
    if (url !== window.location.pathname + window.location.search) window.history.replaceState(window.history.state, '', url)
    if (next) {
      if (document.fullscreenEnabled && !document.fullscreenElement) void room.current?.requestFullscreen().catch(() => undefined)
    } else if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
  }, [])
  const toggleScreen = useCallback(() => screen(!fullRef.current), [screen])
  useEffect(() => {
    fullRef.current = full
  })
  // the browser's own Escape leaves its full screen without telling the page a key: the page follows
  useEffect(() => {
    const onChange = () => {
      if (!document.fullscreenElement && fullRef.current && document.fullscreenEnabled) screen(false)
    }
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [screen])
  useOverlayInsets(room, full)
  useEffect(() => {
    selectRef.current = openPlace
  })
  const onPerson = useCallback((id: string) => setSelected({ kind: 'person', id }), [])

  // Escape (not while a form field has it): in full screen it leaves the full screen and nothing else; otherwise it goes one level up
  const hasLevel = selected !== null || zoneParam !== null
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const t = e.target as HTMLElement | null
      if (t && ['INPUT', 'SELECT', 'TEXTAREA'].includes(t.tagName)) return
      const action = escapeAction({ full: fullRef.current, level: hasLevel })
      if (action === 'exit-full') screen(false)
      else if (action === 'up') up()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [up, screen, hasLevel])
  // back and forward move between levels
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const q = new URLSearchParams(window.location.search)
      const z = zoneOfParam(map.zones, q.get('zona'))
      const loc = q.get('loc') ?? q.get('punct')
      go(z ? zoneParamOf(z) : null, loc && names.has(loc) ? { kind: 'place', id: loc } : null, 'none')
      // back and forward carry the full screen with the address; the guided tour moves between levels with a made-up event, and must not leave it
      const wantFull = e.isTrusted ? readScreen(window.location.search) : fullRef.current
      if (wantFull !== fullRef.current) {
        fullRef.current = wantFull
        setFull(wantFull)
        if (!wantFull && document.fullscreenElement) void document.exitFullscreen().catch(() => undefined)
      }
    }
    // the pitch remote moved the address of this room (the stage follower did, without loading the page again): the room reads the view from it, the full screen and the report included
    const onStage = () => {
      const q = new URLSearchParams(window.location.search)
      const z = zoneOfParam(map.zones, q.get('zona'))
      const loc = q.get('loc') ?? q.get('punct')
      go(z ? zoneParamOf(z) : null, loc && names.has(loc) ? { kind: 'place', id: loc } : null, 'none')
      const wantFull = readScreen(window.location.search)
      if (wantFull !== fullRef.current) {
        fullRef.current = wantFull
        setFull(wantFull)
      }
      setReportOpen(q.get(INCIDENT_PARAM) === INCIDENT_OPEN)
    }
    window.addEventListener('popstate', onPop)
    window.addEventListener(STAGE_VIEW_EVENT, onStage)
    // an address moved before this room was drawn (the remote pressed while the map was still loading) is read once it is
    queueMicrotask(() => {
      if (new URLSearchParams(window.location.search).get(INCIDENT_PARAM) === INCIDENT_OPEN) setReportOpen(true)
    })
    return () => {
      window.removeEventListener('popstate', onPop)
      window.removeEventListener(STAGE_VIEW_EVENT, onStage)
    }
  }, [map.zones, names, go])

  const act = useCallback(
    async (card: IssueCard, action: Action): Promise<string | null> => {
      const r = await actOnIssue(card.key, action.kind, card.act_as)
      live.refresh()
      tc.refreshDay()
      return r.ok ? null : (r.errors[0] ?? t('ctl.failed'))
    },
    [live, tc, t],
  )

  // a department picked in the zone lights only its people there; the rest of the map dims as with any picked department
  const shown = useMemo<MapData>(() => {
    if (!picked) return map
    return { ...map, department_id: picked, department_name: block?.departments.find((d) => d.id === picked)?.name ?? null, people: map.people.map((p) => ({ ...p, lit: p.lit && p.department_id === picked })) }
  }, [map, picked, block])

  const inZone = (id: string): boolean => !zoneObj || placeSet.has(id)
  const sectorRows = [...view.sectors].filter((s) => inZone(s.id)).sort((a, b) => b.fill - a.fill)
  const sectorsPeople = sectorRows.reduce((n, x) => n + x.people, 0)
  const gateRows = [...view.gates].filter((g) => inZone(g.id)).sort((a, b) => b.queue - a.queue || b.per_minute - a.per_minute)
  const gateMax = Math.max(1, ...view.gates.map((g) => g.per_minute))
  const stockRows = [...view.stock].filter((s) => inZone(s.id)).sort((a, b) => a.stock - b.stock).slice(0, 5)
  const issueCards = view.issues.filter((i) => inZone(i.work_point_id))
  const leavingCards = leaving.filter((i) => inZone(i.work_point_id))
  const mutedLines = view.muted.filter((m) => inZone(m.work_point_id))

  const shortOf = (card: IssueCard) => shortIssue(card, view, t, num)
  const c = view.counters
  const waiting = zoneObj !== null && block === null
  const loadingCounter = (label: string) => ({ label: tr(lang, label), value: '…', detail: t('ctl.loadingShort') })
  // the domain writes the counters in Romanian; the glossary gives their English, and AnimatedNumber writes the numbers the language's way
  const shownCounter = (x: { label: string; value: string; detail: string }) => ({ label: tr(lang, x.label), value: /^\d+%?$/.test(x.value) ? x.value : tr(lang, x.value), detail: tr(lang, x.detail) })
  const counters = block ? [{ label: t('ctl.zone'), value: block.name, detail: tr(lang, block.type) }, ...[block.counters.people, block.counters.issues, block.counters.on_shift].map(shownCounter)] : waiting ? [{ label: t('ctl.zone'), value: zoneObj.name, detail: tr(lang, zoneObj.type) }, loadingCounter('Oameni în zonă'), loadingCounter('Probleme în zonă'), loadingCounter('De tură în zonă')] : [c.entered, c.inside, c.third, c.issues, c.on_duty].map(shownCounter)
  const selectedPlace = selected?.kind === 'place' ? selected.id : null
  const place = selectedPlace ? map.work_points.find((w) => w.id === selectedPlace) : undefined
  const placeSector = place ? view.sectors.find((x) => x.id === place.id) : undefined
  const focusStart: NodeRef | null = selected?.kind === 'person' ? { kind: 'post', id: selected.id } : place ? { kind: 'workpoint', id: place.id } : picked ? { kind: 'department', id: picked } : null
  const drawer = focusStart !== null || zoneObj !== null
  const placeIssues = place ? view.issues.filter((i) => i.work_point_id === place.id) : []
  const placeDispatches = place ? view.dispatches.filter((d) => d.to_work_point_id === place.id) : []
  const inspTabs: { id: InspTab; label: string }[] = selected?.kind === 'person' ? [] : place
    ? [{ id: 'brief', label: t('ctl.insp.brief') }, { id: 'people', label: t('ctl.insp.people') }, { id: 'resources', label: t('ctl.insp.resources') }, ...(place.kind === 'scena' || placeDispatches.length > 0 ? [{ id: 'activity' as const, label: place.kind === 'scena' ? (en ? 'Schedule' : 'Program') : t('ctl.insp.activity') }] : [])]
    : zoneObj ? [{ id: 'brief', label: t('ctl.insp.brief') }, { id: 'people', label: t('ctl.insp.people') }, { id: 'resources', label: t('ctl.insp.resources') }] : []
  // the camera fits the zone into what the drawer leaves free: it needs the drawer's real width, which follows the width of the map
  const drawerEl = useRef<HTMLElement>(null)
  const [cover, setCover] = useState(0)
  useEffect(() => {
    const el = drawerEl.current
    if (!drawer || !el) {
      setCover(0)
      return
    }
    const measure = () => setCover(Math.round(el.getBoundingClientRect().width) + 28)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [drawer])
  // the notices of the live bar start under the header of the room, so they never cover its title and buttons; the place is taken back when the room closes
  useEffect(() => {
    const head = room.current?.querySelector<HTMLElement>('[data-testid="room-head"]')
    if (!head) return
    const root = document.documentElement
    const place = () => root.style.setProperty(TOAST_TOP_VAR, `${Math.max(12, Math.round(head.getBoundingClientRect().bottom) + 8)}px`)
    place()
    const ro = new ResizeObserver(place)
    ro.observe(head)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, { passive: true })
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place)
      root.style.removeProperty(TOAST_TOP_VAR)
    }
  }, [full, fold.head])
  const crumbZone = zoneObj?.name ?? null
  // the crumb and its labels may wrap to a second row (a long path, a window open on the right): the panel on the left starts under them, whatever their height
  const crumbEl = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = crumbEl.current
    const host = room.current
    if (!el || !host) return
    const measure = () => host.style.setProperty('--crumb-h', `${Math.round(el.getBoundingClientRect().height)}px`)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => {
      ro.disconnect()
      host.style.removeProperty('--crumb-h')
    }
  }, [])
  /** A place or a zone of this map: an event about it can show it. */
  const onMap = (id: string): boolean => names.has(id) || zoneOfParam(map.zones, id) !== null
  // the header of the map card has a place where the map puts its own switch (3D or flat): the state stays with the map
  const [mapHead, setMapHead] = useState<HTMLDivElement | null>(null)
  const openIssues = issueCards.filter((i) => !i.progress && (!isFinanceKind(i.kind) || i.severity === 3)).length
  const gates = view.programme.gates
  // the boards of the right column, one at a time: only the ones that have something for the level on screen
  const dayParts = { forecast: !zoneObj && view.forecast.sectors.length > 0, issues: !zoneObj && !!tc.day && tc.day.issues.some((i) => i.acted || i.end !== null), staff: !block && !waiting && !!view.staff }
  const boardTabs: { id: BoardId; label: string }[] = [
    ...(!zoneObj || sectorRows.length > 0 ? [{ id: 'sectors' as const, label: t('ctl.sectors') }] : []),
    ...(!zoneObj || gateRows.length > 0 ? [{ id: 'gates' as const, label: t('ctl.gatesBoard') }] : []),
    ...(stockRows.length > 0 ? [{ id: 'stock' as const, label: t('ctl.stock') }] : []),
    // „Ziua”: what the rest of the day looks like (the forecast), the issues it already had, the accredited staff: one tab, so the row stays at four
    ...(dayParts.forecast || dayParts.issues || dayParts.staff ? [{ id: 'day' as const, label: t('ctl.tab.day') }] : []),
  ]
  const boardTab: BoardId = boardTabs.some((b) => b.id === chosenBoard) ? chosenBoard : (boardTabs[0]?.id ?? 'sectors')

  // The page-level layout of Event Control (the body locked to the screen, the map at full height) is switched on by this mark on <html>
  // and not by `body:has(.control-room)`: Next keeps a page you left mounted but hidden, and the :has rule then locked the scrolling of
  // every page opened after Event Control. Effects are cleaned up while a page is hidden, so the mark is there only while this one shows.
  useEffect(() => {
    const html = document.documentElement
    html.setAttribute('data-control-room', '')
    return () => html.removeAttribute('data-control-room')
  }, [])

  const numbers = !evacFocus && <div className="room-kpi" data-folded={kpiFolded}>
      <FoldButton name={t('ctl.full.kpi')} folded={kpiFolded} onToggle={() => toggleFold('kpi')} className="full-only" />
      <section aria-label={t('ctl.numbers')} data-tour="kpi" className={`kpi-grid grid grid-cols-2 gap-3 px-3 pt-4 pb-1 ${block || waiting ? 'md:grid-cols-4' : 'md:grid-cols-5'}`} data-testid="kpi-row">
        {!block && !waiting && view.scope.kind === 'all' ? (
          <FestivalNumbers view={view} choose={chooseLayer} open={openPlace} />
        ) : counters.map((x, n) => (
          <KpiTile key={x.label} index={n} label={x.label} detail={x.detail} hint text={!/^\d+%?$/.test(x.value)} value={x.value.includes(' · ') ? x.value.split(' · ').map((part) => <span key={part} className="block">{part}</span>) : <AnimatedNumber value={x.value} />} />
        ))}
      </section>
      </div>
  const startGuide = () => room.current?.querySelector<HTMLButtonElement>('.ec-help')?.click()
  const linkedRows = [...notes].filter(([id]) => inZone(id))
  return (
    <CanAnchorContext.Provider value={canAnchor}>
    <div ref={room} className="ec-console control-room flex min-h-[calc(100dvh-6rem)] flex-col" data-testid="control-room" data-off={off} data-full={full} data-level={selectedPlace ? 'loc' : zoneObj ? 'zona' : 'festival'}>
      <div className="room-top">
      <header className="ds-topbar room-head" aria-label={t('ctl.title')} data-folded={full && fold.head} data-testid="room-head">
        <FoldButton name={t('ctl.full.head')} folded={fold.head} onToggle={() => toggleFold('head')} className="full-only" />
        <div className="room-id min-w-0">
          <h1 className="room-title">{t('ctl.title')}</h1>
          {view.scope.kind !== 'all' && <p className="room-scope ds-body truncate" title={tr(lang, layout.subtitle)}>{view.scope.label}</p>}
        </div>
        <div className="room-mid">
          <div className="room-time" role="group" aria-label={t('ctl.time.aria')} data-tour="source" data-testid="time-control" data-off={off}>
            <Popover align="left" triggerClass="ec-mode" triggerTestId="clock-menu" panelClass="ec-clock-menu"
              triggerTitle={tr(lang, view.programme.day_label) + ' · ' + (off ? (en ? 'Read only' : 'Doar consultare') : t('ctl.source.label'))}
              label={<>
                <span>{tc.replay || (off && view.data.source !== 'simulator') ? (en ? 'Replay' : 'Reluare') : view.data.source === 'simulator' ? t('ctl.source.sim') : t('ctl.source.live')}</span>
                <strong data-testid="sim-clock">{tc.clock}</strong>
                {tc.playing && <span>{tc.replay?.speed ?? tc.speed}×</span>}
                {off && !tc.playing && <span>{en ? 'Read only' : 'Consultare'}</span>}
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="m2 4 4 4 4-4" stroke="currentColor" fill="none" strokeWidth="1.5"/></svg>
              </>}>
              <p className="ds-title">{tr(lang, view.programme.day_label)} · {tc.clock}</p>
              {view.programme.replay && <p className="ds-body" data-testid="replay-label">{t('ctl.clock.replay')}</p>}
              {session.can_clock && <Frozen on={off}><SourcePicker source={view.data.source} onChanged={live.refresh} /></Frozen>}
              {!off && <Freshness receivedAt={live.receivedAt} online={live.online} />}
              {off && <div className="ec-review" data-testid="cursor-banner">
                <p className="ds-body">{en ? 'Viewing a snapshot. Actions are only available in the present.' : 'Consulți un alt moment. Acțiunile sunt disponibile doar în prezent.'}</p>
                {canAnchor && <Button size="sm" variant="primary" onClick={() => void anchorHere()} disabled={anchoring} data-testid="banner-anchor">{en ? 'Run simulation from ' : 'Continuă simularea de la '}{tc.clock}</Button>}
                <Button size="sm" variant="secondary" onClick={tc.backToNow} data-testid="banner-back">{t('ctl.backToNow')}</Button>
              </div>}
              {session.can_clock && !off && <ClockPicker inline programme={view.programme} onChanged={live.refresh} />}
            </Popover>
            {view.data.source !== 'simulator' && !off && <DataChip data={view.data} receivedAt={live.receivedAt} />}
            {!live.online && <Freshness receivedAt={live.receivedAt} online={false} />}
          </div>
        </div>
        <ControlToolbar />
        <span className="room-actions">
          <MessageButton unread={view.messaging.unread} open={messagesOpen} onToggle={() => setRightOpen((o) => toggled(o, 'messages'))} />
          <Button size="sm" variant={view.safety.evacuation ? 'destructive' : 'secondary'} data-active={view.safety.evacuation ? 'true' : undefined} onClick={() => setSafetyOpen((o) => !o)} aria-expanded={safetyOpen} data-tour="safety" data-testid="safety-open"><HeadIcon d="M12 4.500 3.500 19h17L12 4.500Zm0 5.500v4.500m0 2.500h.01" />{view.safety.can_evacuate ? t('ctl.evacuate') : t('ctl.safety')}</Button>
          {session.can_clock && <Button size="sm" variant="secondary" aria-label={t('ctl.announce')} onClick={() => setAnnounceOpen((o) => !o)} aria-expanded={announceOpen} data-testid="announce-open"><HeadIcon d="M4 10.500v3a1 1 0 0 0 1 1h2l6 4V5.500l-6 4H5a1 1 0 0 0-1 1Zm12.500-1.500a4 4 0 0 1 0 6M8 14.500l1 4.500" />{en ? 'Announce' : 'Anunț'}</Button>}
        </span>
        {!evacFocus && <ControlGuide onLight={session.demo && view.data.source === 'simulator' ? setGuideLight : undefined} />}
        <span className="room-more">
          <Popover label={<span aria-hidden="true" className="text-body leading-none">{'…'}</span>} triggerLabel={t('ctl.more')} triggerTestId="room-more" panelClass="room-menu">
            {(close) => (
              <div className="grid gap-1" data-testid="room-menu">
                <span className="room-status" data-testid="room-status" aria-label={t('ctl.status.aria')}>{session.ops && <OpsChip />}</span>
                <button type="button" className="ds-nav-item" onClick={() => { setDetails(!details); close() }}>{details ? (en ? 'Simple timeline' : 'Cronologie simplă') : (en ? 'Detailed timeline' : 'Cronologie detaliată')}</button>
                <Link className="ds-nav-item" href="/control/brief" title={t('ctl.brief.title')} data-testid="brief-link">{t('ctl.brief')}</Link>
                {session.can_clock && <Link className="ds-nav-item" href="/consola/surse" title={t('ctl.sources.title')} data-testid="sources-link">{t('ctl.sources')}</Link>}
                {session.can_clock && <span className="grid" onClick={close}><TourStartButton className="room-menu-btn" /></span>}
                {/* what used to crowd the header: the hours of the gates, the share of location, the replayed line-up */}
                <div className="room-menu-block" data-testid="room-menu-context">
                  <span className="ds-subtitle">{t('ctl.menu.context')}</span>
                  <p className="ds-body" title={t('ctl.gates.title')} data-testid="gate-hours">
                    {t('ctl.gates.text', { open: gates.open, close: gates.close, label: tr(lang, gates.label), state: gates.open_now ? t('ctl.gates.open') : t('ctl.gates.closed') })}
                  </p>
                  {session.can_clock && location.overview && (
                    <p className="ds-body" title={location.overview.simulated ? t('ctl.loc.titleSim') : t('ctl.loc.titleLive')} data-testid="location-indicator">
                      {location.overview.active_pct === null ? (
                        <>{t('ctl.loc.none')}</>
                      ) : (
                        <>
                          {t('ctl.loc.active')} <strong className="font-semibold text-ink">{location.overview.active_pct}%</strong> {t('ctl.loc.ofInside', { n: num(location.overview.active_inside), source: location.overview.simulated ? t('ctl.simulated') : t('ctl.live') })}
                        </>
                      )}
                    </p>
                  )}
                </div>
                {session.can_clock && (
                  <div className="room-menu-block">
                    {off && <p className="ds-body" data-testid="room-menu-frozen">{tr(lang, canAnchor ? ANCHOR_HINT : PAST_REFUSAL)}</p>}
                    <Frozen on={off}><ClockPicker inline programme={view.programme} onChanged={live.refresh} /></Frozen>
                  </div>
                )}
                <div className="room-menu-block room-menu-lang">
                  <span className="ds-subtitle">{t('lang.label')}</span>
                  <LangSwitch />
                </div>
              </div>
            )}
          </Popover>
        </span>
      </header>

      {view.safety.evacuation && (
        <EvacuationBanner zone={view.safety.evacuation.zone} exercise={view.safety.evacuation.exercise} minutes={view.safety.evacuation.progress.elapsed_min} reason={view.safety.evacuation.reason_label} action={<><Button size="sm" variant="secondary" onClick={() => setSafetyOpen(true)} data-testid="banner-plan">{t('ctl.plan')}</Button><Button size="sm" variant="quiet" onClick={() => setShowAllFor(evacFocus ? evacStart : null)} aria-pressed={!evacFocus} data-testid="evac-focus">{evacFocus ? t('ctl.evac.showAll') : t('ctl.evac.focus')}</Button></>} />
      )}
      {safetyShown && <SafetyPanel view={view} frozen={off} onClose={() => setSafetyOpen(false)} onChanged={() => { live.refresh(); tc.refreshDay() }} />}
      {announceOpen && session.can_clock && <AnnouncePanel onClose={() => setAnnounceOpen(false)} frozen={off} onSent={tc.refreshDay} />}

      {anchorError && <p className="text-scarlet-ink" role="alert" data-testid="anchor-error">{tr(lang, anchorError)}</p>}
      {!off && <DataNotice data={view.data} receivedAt={live.receivedAt} />}

      {full && numbers}


      </div>

      <div className="room-grid grid min-h-0 flex-1 lg:grid-rows-[minmax(0,1fr)]" data-folded-right={rightFolded}>
        <div className="room-main flex min-h-0 min-w-0 flex-col gap-2 p-3">
          {!full && numbers}
          <section className="map-card" aria-label={t('ctl.map.title')}>
          <div className="map-frame h-[60dvh] min-h-[26rem] flex-1 lg:h-auto lg:min-h-0" data-tour="map">
            <ControlMap notes={notes} filtered={activeLayer !== 'overview'} guideLight={guideLight} headSlot={mapHead} cameras={cameraMarks ? cameraList : null} activeCamera={activeCamera} data={shown} view={view} skewMs={tc.skewMs} selected={selectedPlace} zone={zoneFocus} onSelect={onSelect} onUp={up} onOverview={festival} onPerson={onPerson} coverPx={drawer ? cover || 396 : 0} coverRightPx={rightCover(rightOpen, covers)} locationHeat={heatLayer} heatOn={heatOn} onToggleHeat={session.can_clock ? toggleHeat : undefined} coverage={coverage} onLegend={setLegendOpen} full={full} onToggleFull={toggleScreen} />
            <div ref={crumbEl} className="map-crumb pointer-events-none absolute top-3 left-3 z-20 flex max-w-[calc(100%-1.5rem)] flex-wrap items-start gap-2" data-tight={rightOpen !== null} style={rightOpen !== null ? { maxWidth: `max(12rem, calc(100% - ${rightCover(rightOpen, covers)}px - 1.5rem))` } : undefined} data-tour-avoid="children">
              <div className="map-card-head ec-map-tools" data-testid="map-card-head">
                <div ref={setMapHead} className="map-card-tools" />
                {!evacFocus && <LayerPicker layer={activeLayer} sales={allowSales} onChange={chooseLayer}/>}
              </div>
              {(place || zoneObj) && <Breadcrumb zone={crumbZone} place={place?.display_name ?? null} full={full} onFestival={festival} onZone={() => go(zoneParam, null)} />}
              {view.evening && <EveningLabel />}
              {heatText && <span className="map-chip pointer-events-auto rounded-ctl px-3 py-1.5 text-caption" title={heatTitle} data-testid="heat-label">{heatText}</span>}
            </div>
            {view.evening && reportOpen && <IncidentDetail evening={view.evening} at={view.at} onClose={closeReport} />}
            {view.dispatches.some((d) => d.state !== 'incheiat') && (
              // between the panel on the left and what stands on the right (QM's window, or its orb): the list never runs under either
              <div className="map-dispatch-wrap pointer-events-none absolute z-20" data-aside={legendOpen} style={{ left: drawer ? cover || 408 : 12, right: `calc(var(--ov-right, 0px) + ${Math.max(136, rightCover(rightOpen, covers))}px)` }}>
                <ul className="map-dispatch map-chip pointer-events-auto grid max-h-40 gap-1 overflow-y-auto rounded-ctl px-3 py-2" aria-label={t('ctl.requested')} data-testid="map-dispatches">
                  {view.dispatches.filter((d) => d.state !== 'incheiat').slice(0, view.safety.evacuation ? 2 : 6).map((d) => (
                    <li key={d.id} className="flex items-center justify-between gap-2 text-caption">
                      <span className="min-w-0 truncate">{d.holder} {'→'} {nameOf(d.to_work_point_id)}</span>
                      <DispatchChip row={d} />
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {messagesOpen && <MessageDrawer messaging={view.messaging} openId={openThread} onOpen={setOpenThread} onClose={closeMessages} onChanged={live.refresh} onCover={setMessagesCover} leftCoverPx={drawer ? cover || 396 : 0} />}
            {drawer && (
              <Sheet ref={drawerEl} from="left" className="room-left-sheet ov-sheet absolute top-14 left-3 bottom-3 z-10 flex w-[min(24rem,46%)] min-w-[17rem] max-w-[92%] flex-col overflow-hidden" aria-label={t('ctl.details')} data-tour="sheet">
                <div className="flex items-start justify-between gap-2 border-b border-line px-4 py-3">
                  <div className="min-w-0">
                    <h2 className="ds-title text-headline">{place?.display_name ?? zoneObj?.name ?? t('ctl.post')}</h2>
                    {place && <p className="ds-subtitle">{place.kind === 'central' ? t('ctl.central') : t('ctl.nOnShiftNow', { n: view.dutyByPlace?.[place.id] ?? (view.dutyByPlace ? 0 : place.on_duty) })}</p>}
                    {!place && zoneObj && <p className="ds-subtitle">{tr(lang, zoneObj.type)}</p>}
                  </div>
                  <IconButton label={t('ctl.closeUp')} onClick={up}>
                    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
                  </IconButton>
                </div>
                {/* one inspector: the tabs that apply to what is open (a place, a zone), each one idea; a person has the explorer alone */}
                <InspectorTabs key={`${zoneParam ?? ''}:${selected?.kind ?? ''}:${selected?.id ?? ''}`} initial={place?.kind === 'scena' ? 'activity' : activeLayer === 'team' || place?.kind === 'poarta' && placeIssues.length > 0 ? 'people' : 'brief'} tabs={inspTabs}>
                  {(tab) => (
                    <>
                      {tab === 'brief' && place && (
                        <>
                          {numbersOf(place.id, view, t, num).length > 0 && (
                            <div className="ov-card" data-tone={placeSector ? fillTone(placeSector.fill, 0.85, 0.95) : undefined} data-testid="place-figures">
                              <p className="ov-card-title">{place.display_name}</p>
                              {numbersOf(place.id, view, t, num).map((line) => (
                                <p key={line} className={placeSector ? 'ov-card-figure' : 'text-body'}>{line} <span className="text-ink-3">({view.data.source === 'simulator' ? t('ctl.simulated') : view.data.source === 'live' ? t('ctl.live') : t('ctl.livePartly')})</span></p>
                              ))}
                              {placeSector && <span className="ov-card-track" aria-hidden="true"><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, placeSector.fill))})` }} /></span>}
                            </div>
                          )}
                          {placeIssues.map((i) => (
                            <p key={i.key} className="rounded-ctl border border-edge bg-canvas px-3 py-2 text-footnote">{tr(lang, i.headline.replace(', ajunge cam 999 de minute', ''))}</p>
                          ))}
                          {placeIssues.length === 0 && <p className="ds-body">{t('ctl.insp.quiet')}</p>}
                        </>
                      )}
                      {tab === 'resources' && place && <FinancePanel id={place.id} level="place" />}
                      {tab === 'activity' && place && (
                        <>
                          {place.kind === 'scena' && <StageProgramme stageId={place.id} programme={view.programme} answeredAt={view.at} skewMs={off ? null : live.skewMs} />}
                          <DispatchList rows={placeDispatches} frozen={off} onChanged={live.refresh} />
                        </>
                      )}
                      {zoneObj && !place && selected?.kind !== 'person' && (
                        <>
                          {tab === 'brief' && <ZonePanel id={zoneObj.id} part="brief" links={session.links} sourceNote={view.data.source === 'simulator' ? t('ctl.data.sim') : view.data.source === 'live' ? t('ctl.data.live') : t('ctl.data.mixed')} />}
                          {tab === 'people' && (
                            <>
                              {block ? <ZoneDepartments block={block} picked={picked} onPick={(id) => setPicked((p) => (p === id ? null : id))} /> : <div className="org-skeleton" aria-busy="true" />}
                              {picked === null && <ZonePanel id={zoneObj.id} part="people" links={session.links} sourceNote="" />}
                            </>
                          )}
                          {tab === 'resources' && <FinancePanel id={zoneObj.id} level="zone" />}
                        </>
                      )}
                      {(tab === 'people' || inspTabs.length === 0) && focusStart && <OrgExplorer key={`${focusStart.kind}:${focusStart.id}:${zoneParam ?? ''}`} start={focusStart} linkPosts={session.links} zone={focusStart.kind === 'department' ? zoneParam : null} />}
                    </>
                  )}
                </InspectorTabs>
              </Sheet>
            )}
          </div>
          </section>
          <div className="room-bottom" data-folded="false" data-detail={details}>
          <TimeCursorBar detailed={details} onDetails={() => setDetails(!details)} tc={tc} present={live.view} onSelectPlace={openPlace} />
          {details && !evacFocus && <section aria-label={t('ctl.ticker.aria')} className="ticker px-1">
            {session.demo && session.can_clock && !off && view.data.source === 'simulator' && !view.safety.evacuation && <TimelineDrill nameOf={nameOf} onAdded={refreshAll} />}
            {view.timeline.length === 0 ? (
              <p className="ds-body truncate">{t('ctl.ticker.empty')}</p>
            ) : (
              <ol className="ticker-track" aria-label={t('ctl.ticker.list')}>
                {view.timeline.map((e) => (
                  <li key={e.seq} className="timeline-item ticker-item" title={`${tr(lang, e.title)}: ${tr(lang, e.detail)}`} data-kind={e.seq < 0 ? 'set' : undefined}>
                    {e.seq >= 0 && <span className="tabular-nums text-ink-3">{stampLabel(e.at, view.at)}</span>}
                    <span className="font-semibold">{tr(lang, e.title)}{e.count && e.count > 1 ? <span className="tabular-nums text-ink-3" data-testid="ticker-count"> {'×'}{e.count}</span> : null}</span>
                    <span className="truncate text-ink-2">{tr(lang, e.detail)}</span>
                    {e.work_point_ids[0] && onMap(e.work_point_ids[0]) && (
                      <button type="button" className="ticker-place" title={t('lnk.place', { place: nameOf(e.work_point_ids[0]) })} aria-label={t('lnk.place', { place: nameOf(e.work_point_ids[0]) })} onClick={() => onSelect(e.work_point_ids[0])} data-testid="ticker-place">
                        <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s7-6.200 7-11.500a7 7 0 1 0-14 0C5 14.800 12 21 12 21Zm0-9a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
                      </button>
                    )}
                    {/* the decision itself, not the list it is in: the register opens it at its own anchor */}
                    {e.decision_id && session.links && <Link className="org-link" title={t('life.decision.title', { id: e.decision_id })} href={`/consola/decizii${e.work_point_ids[0] ? `?punct=${encodeURIComponent(e.work_point_ids[0])}` : ''}#${encodeURIComponent(e.decision_id)}`}>{e.decision_id}</Link>}
                  </li>
                ))}
              </ol>
            )}
          </section>}
          </div>
        </div>

        <aside className="attention min-h-0" aria-label={t('ctl.attention')} data-tour="issues" data-folded={rightFolded} data-testid="attention">
          {rightFolded ? (
            <button type="button" className="attention-rail" aria-expanded={false} aria-label={t('ctl.view.unfold')} title={t('ctl.view.unfold')} onClick={() => toggleFold('right')} data-testid="attention-open">
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M7.500 3 4.500 6 7.500 9" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <span className="attention-rail-label">{en ? 'Priorities' : 'Priorități'}{openIssues ? ' · ' + openIssues : ''}</span>
            </button>
          ) : (
          <>
          <div className="ec-scroll">
          <h2 className="attention-head text-headline font-semibold tracking-[-0.014em]">
            <span className="mr-auto">{zoneObj ? t('ctl.attentionZone') : en ? 'Priorities' : 'Priorități'}</span>
            <button type="button" className="attention-fold max-lg:hidden" aria-expanded aria-label={t('ctl.view.fold')} title={t('ctl.view.fold')} onClick={() => toggleFold('right')} data-testid="attention-fold">
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 4 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </h2>
          {activeLayer !== 'overview' && <div className="ec-layer-data">
            <div className="ec-section-name"><strong>{layerLabel(activeLayer, en)}</strong><button type="button" onClick={() => chooseLayer('overview')} aria-label={en ? 'Close layer' : 'Închide stratul'}>×</button></div>
            {activeLayer === 'sales' && <p className="ds-body">{sales === undefined ? t('ctl.loadingShort') : sales === null ? (en ? 'Unavailable at this time' : 'Date indisponibile la această oră') : view.data.source === 'simulator' ? t('ctl.data.sim') : t('ctl.data.live')}</p>}
            {activeLayer !== 'issues' && <div className="ec-layer-list">
              {linkedRows.length === 0 && (activeLayer !== 'sales' || sales) && <p className="ds-body">{en ? 'No data for this area' : 'Fără date pentru această zonă'}</p>}
              {linkedRows.sort((a,b) => (b[1].rank ?? 0) - (a[1].rank ?? 0)).map(([id, note]) => (
                <button key={id} type="button" aria-pressed={selectedPlace === id} onClick={() => onSelect(id)}><span>{nameOf(id)}</span><strong>{note.label}</strong></button>
              ))}
            </div>}
          </div>}
          <IssueList
            ready={!zoneObj && !evacFocus && activeLayer === 'overview' && view.scope.kind === 'all'
              ? <ShowPreview view={view} open={openPlace} choose={chooseLayer} /> : null}
            resume={canAnchor ? (
              <Button variant="primary" size="sm" disabled={anchoring} onClick={() => void anchorHere()}>
                {en ? 'Run simulation from ' : 'Continuă simularea de la '}{tc.clock}
              </Button>
            ) : null}
            cards={issueCards} leaving={leavingCards} muted={mutedLines} at={view.at} selectedPlace={selectedPlace} inZone={zoneObj !== null} writer={view.messaging.act_as?.post_id ?? null} frozen={off} dispatches={view.dispatches} shortOf={shortOf} links={session.links} onReplay={(key) => void tc.startReplay(key)} onSelect={openPlace} onAct={act} onSent={live.refresh} />
          <HandoffList frozen={off} rows={view.messaging.handoffs} onOpenThread={(id) => { setRightOpen((o) => setOpen(o, 'messages', true)); setOpenThread(id) }} onDone={live.refresh} />
          {view.predictive.some((a) => inZone(a.work_point_id)) && <UpcomingBlock alerts={view.predictive.filter((a) => inZone(a.work_point_id))} frozen={off} onAccept={acceptAlert} onSelect={openPlace} defaultOpen={false} />}
          {/* the figures of the places, one board at a time behind a tab: the screen stays calm, nothing is lost */}
          {!evacFocus && boardTabs.length > 0 && (
            <section className="room-boards" aria-label={t('ctl.boards.aria')} data-testid="room-boards">
              <button type="button" aria-expanded={boardOpen} className="ec-row ec-boards-toggle" onClick={() => setBoardOpen(!boardOpen)}>{en ? 'Festival data' : 'Date despre festival'}<span aria-hidden="true">›</span></button>
              <div hidden={!boardOpen}>
              <Tabs<BoardId> label={t('ctl.boards.aria')} className="room-boards-tabs" value={boardTab} onChange={setBoardTab} options={boardTabs.map((b) => ({ id: b.id, label: b.label, props: { 'data-testid': `board-tab-${b.id}` } }))} idOf={(id) => ({ tab: `board-tab-${id}`, panel: `board-panel-${id}` })} />
              <div role="tabpanel" id={`board-panel-${boardTab}`} aria-labelledby={`board-tab-${boardTab}`} className="room-boards-panel">
                {boardTab === 'sectors' && (
                  <Board bare title={t('ctl.sectors')} note={t('ctl.sectors.note', { n: num(sectorsPeople), inside: num(view.totals.inside) })}>
                    {sectorRows.map((s) => (
                      <MeterRow key={s.id} name={nameOf(s.id)} fill={s.fill} tone={fillTone(s.fill, 0.85, 0.95)} value={pct(s.fill)} sub={`${num(s.people)} / ${num(s.capacity)}`} trend={trendOf(t, s.trend)} active={selectedPlace === s.id} onClick={() => (zoneObj ? openPlace(s.id) : enterZone(s.id))} />
                    ))}
                  </Board>
                )}
                {boardTab === 'gates' && (
                  <Board bare title={t('ctl.gatesBoard')} note={t('ctl.gatesBoard.note')}>
                    {gateRows.map((g) => (
                      <MeterRow key={g.id} name={nameOf(g.id)} fill={g.per_minute / gateMax} tone={g.queue >= 900 ? 'bad' : g.queue >= 400 ? 'warn' : 'ok'} value={t('ctl.perMin', { n: num(g.per_minute) })} sub={g.queue > 0 ? t('ctl.queueN', { n: num(g.queue) }) : t('ctl.noQueue')} active={selectedPlace === g.id} onClick={() => openPlace(g.id)} />
                    ))}
                  </Board>
                )}
                {boardTab === 'stock' && (
                  <Board bare title={t('ctl.stock')} note={t('ctl.stock.note')}>
                    {stockRows.map((b) => (
                      <MeterRow key={b.id} name={nameOf(b.id)} fill={b.stock} tone={b.stock < 0.1 ? 'bad' : b.stock < 0.2 ? 'warn' : 'ok'} value={pct(b.stock)} sub={b.minutes_left === 999 ? (en ? 'Over 16 hours' : 'Peste 16 ore') : b.minutes_left !== null ? t('ctl.stock.left', { m: b.minutes_left }) : t('ctl.stock.slow')} active={selectedPlace === b.id} onClick={() => openPlace(b.id)} />
                    ))}
                  </Board>
                )}
                {boardTab === 'day' && (
                  <div className="room-day grid gap-3">
                    {dayParts.forecast && (
                      <div>
                        <h3 className="room-day-title ds-title px-3 pb-0.5">{t('ctl.forecast')}</h3>
                        <ForecastBoard bare view={view} nameOf={nameOf} accuracy={view.accuracy} />
                      </div>
                    )}
                    {dayParts.issues && tc.day && (
                      <div>
                        <h3 className="room-day-title ds-title px-3 pb-0.5">{t('ctl.day')}</h3>
                        <DayIssuesBoard bare issues={tc.day.issues} clockOf={clockAt} replaying={tc.replay !== null} onReplay={(key) => void tc.startReplay(key)} />
                      </div>
                    )}
                    {dayParts.staff && view.staff && (
                      <div className="room-staff grid gap-1 px-3" data-testid="staff-strip">
                        <h3 className="room-day-title ds-title pb-0.5">{t('acr.ctl.title')}</h3>
                        <span className="ds-body">{t('acr.ctl.entered')}: <strong className="counter-value" data-testid="staff-entered">{view.staff.entered}</strong></span>
                        <span className="ds-body">{t('acr.ctl.inside')}: <strong className="counter-value" data-testid="staff-inside">{view.staff.inside}</strong></span>
                        <span className="ds-body">{t('acr.ctl.active')}: <strong className="counter-value">{view.staff.active}</strong></span>
                        <span className="ds-subtitle">{t('acr.ctl.note')}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
              </div>
            </section>
          )}
          {zoneObj && sectorRows.length === 0 && gateRows.length === 0 && stockRows.length === 0 && (
            <p className="ds-body px-4 py-3">{t('ctl.zoneEmpty')}</p>
          )}
          </div>
          {!full && !evacFocus && session.can_clock && activeLayer === 'overview' && !zoneObj && !issueCards.some(i => !i.progress && !isFinanceKind(i.kind)) && <FirstVisit onStart={startGuide} />}
          </>
          )}
        </aside>
        <QmBubble onCamera={setActiveCamera} onCameraMarks={setCameraMarks} onFocus={onSelect} onCover={setQmCover} docked={!full && !rightFolded} open={rightOpen === 'qm'} onOpenChange={onQmOpen} time={qmTime} dispatches={live.view.dispatches} resolved={dispatchResolved} links={session.links} onActed={refreshAll} />
      </div>
    </div>
    </CanAnchorContext.Provider>
  )
}

/** The page's loading line, in the language of the request. */
export function ControlLoading() {
  const { t } = useT()
  return <p className="px-5 py-8 text-sm text-ink-3">{t('ctl.loading')}</p>
}
