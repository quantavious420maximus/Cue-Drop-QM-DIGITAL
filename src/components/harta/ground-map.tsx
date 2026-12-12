import Link from 'next/link'
import { departmentHue } from '../../domain/structura/labels'
import { decorOf, type DecorItem } from '../../domain/structura/layouts'
import type { MapData, MapPerson, MapWorkPoint } from '../../domain/structura/map-data'
import type { ShownCell } from '../../domain/locatie/cells'
import { heatCss } from '../../lib/heat-color'
import { ringLayout, ringPositions } from './flat-walk'
import { useT } from '../../lib/i18n/client'

/**
 * The top view of the ground, drawn from our own layout: a square from 0 to 100, x to the right, z towards the bottom.
 * It takes `MapData` (what `scena_map` answers) and nothing else, and it knows two things about the rest of the app: where a work point
 * and a post are opened (`hrefFor`, `personHref`). A map drawn another way (3D) takes the same data and opens the same places.
 */
export interface GroundMapProps {
  data: MapData
  /** The work point whose panel is open. */
  selected: string | null
  hrefFor: (workPointId: string) => string
  personHref: (postId: string) => string
  /** Event Control: how full each sector is (0 to 1), to tint it from calm to red. */
  heat?: Record<string, number>
  /** Event Control: the gravity (1 to 3) of the open issue at a work point, drawn as a ring. */
  alerts?: Record<string, 1 | 2 | 3>
  /** Event Control: the place a person on the ground reported an incident at, drawn as an exclamation mark that opens the report. */
  incident?: { id: string; label: string } | null
  /** Event Control's drill-in: the zone that is open. Everything outside it is dimmed and greyed, and every place inside is named in full. */
  zone?: { id: string; places: ReadonlySet<string> } | null
  /** The part of the sheet that is shown, as an SVG `viewBox`: the control room eases it towards the open zone. */
  viewBox?: string
  /** The sheet fills the box it stands in (the control room's map), instead of being as tall as it is wide. */
  fill?: boolean
  /** When given, the map's own zones can be clicked (the page decides what opens, and no link is followed). */
  onOpenZone?: (zoneId: string) => void
  /** When given, a click on a place or on a person does not follow its link: the page opens the place itself. */
  onOpenPlace?: (workPointId: string) => void
  /** Event Control: the second line of a stage's label (the act on now, or when the next one starts), by work point id. */
  stageLines?: Record<string, string>
  /** Event Control: the location heatmap, cells of at least twenty people, drawn under the places. Null while it is off. */
  locationHeat?: { cells: ShownCell[]; cell: number } | null
  /** Event Control: the crowd of the 3D map as soft dots (layout units; `w` is how many figures a dot stands for), drawn under the places. */
  crowdDots?: { x: number; z: number; w: number }[] | null
  /** Event Control: the routes of an evacuation in force (layout units) and the exits that carry people, drawn over the ground in scarlet with arrowheads. */
  evacuation?: { paths: [number, number][][]; exits: { x: number; z: number }[] } | null
  /** The markers of the SIMULATED cameras (off unless asked) and the one QM is talking about, with its cone. */
  cameras?: CameraMark[] | null
  activeCamera?: CameraMark | null
  /** Event Control: the people on the way (post ids). The rings leave them out and the gap shows at their own place; `walkers` draws them over the ground. */
  walking?: ReadonlySet<string>
  walkers?: React.ReactNode
}

export { ringPositions }

/** The viewBox of the whole ground (the generic one is the plain square). */
export const wholeViewBox = (layout: string): string => (layout === 'generic' ? '0 0 100 100' : '-16 -28 136 140')

/**
 * The viewBox that frames a zone: its outline fills `fill` of the width (or of the height, whichever is the tighter) of a sheet drawn
 * like the whole one, centred on the zone. `free` is the share of the width a panel on the left leaves open (1 for none); `coverRight` is the
 * share of the width a panel on the right covers (0 for none). The zone sits in the middle of what is left between the two.
 */
export function zoneViewBox(polygon: readonly (readonly [number, number])[], layout: string, fill = 0.85, free = 1, coverRight = 0, aspect?: number): string {
  const [x0, y0, w0, h0] = wholeViewBox(layout).split(' ').map(Number)
  const xs = polygon.map((p) => p[0])
  const zs = polygon.map((p) => p[1])
  const bw = Math.max(...xs) - Math.min(...xs)
  const bh = Math.max(...zs) - Math.min(...zs)
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2
  const cz = (Math.max(...zs) + Math.min(...zs)) / 2
  const left = Math.min(0.6, Math.max(0, 1 - free))
  const right = Math.min(0.6, Math.max(0, coverRight))
  const band = Math.max(0.25, 1 - left - right)
  // the sheet is shaped like the whole one, or like the window when the page gives its shape (`aspect`)
  const shape = aspect !== undefined && Number.isFinite(aspect) && aspect > 0 ? aspect : w0 / h0
  const w = Math.max(bw / (fill * band), (bh / fill) * shape)
  const h = w / shape
  // the free part of the sheet runs from `left` to `1 - right`: the zone's middle sits in the middle of that part
  const middle = (left + 1 - right) / 2
  void x0
  void y0
  return `${(cx - w * middle).toFixed(2)} ${(cz - h / 2).toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`
}

/** The quadrants the four sectors are: each sector is the quarter of the ground around its point. */
const QUADRANT: Record<string, { x: number; y: number; hue: number }> = {
  'sector-1': { x: 0, y: 0, hue: 200 },
  'sector-2': { x: 50, y: 0, hue: 150 },
  'sector-3': { x: 0, y: 50, hue: 40 },
  'sector-4': { x: 50, y: 50, hue: 290 },
}

const SHORT: Partial<Record<MapWorkPoint['kind'], string>> = { bar: 'B', stand: 'St', bloc_sanitar: 'WC', magazin: 'M', punct_info: 'i' }

/** A short label for the small shapes (`B3`), the full name for the large ones. */
export function shortLabel(w: Pick<MapWorkPoint, 'kind' | 'display_name' | 'name'>): string {
  const prefix = SHORT[w.kind]
  const n = /(\d+)$/.exec(w.name)?.[1]
  return prefix && n ? `${prefix}${n}` : w.display_name
}

function Shape({ w }: { w: MapWorkPoint }) {
  const { x, z: y } = w
  const stroke = 'var(--ds-brand-strong)'
  switch (w.kind) {
    case 'scena': {
      const size = w.size ?? (w.id === 'scena-1' ? 'mare' : 'medie')
      const [width, height] = size === 'mare' ? [13, 6] : size === 'medie' ? [9.5, 4.6] : size === 'acoperita' ? [7, 4.4] : size === 'platforma' ? [4.4, 3] : [9, 4.4]
      return <rect x={x - width / 2} y={y - height / 2} width={width} height={height} rx={0.9} fill="var(--ds-surface)" stroke={stroke} strokeWidth={0.5} />
    }
    case 'poarta':
      return <path d={`M ${x - 3} ${y + 1.8} V ${y - 0.6} A 3 2.6 0 0 1 ${x + 3} ${y - 0.6} V ${y + 1.8} Z`} fill="var(--ds-surface)" stroke={stroke} strokeWidth={0.45} />
    case 'bar':
      return <circle cx={x} cy={y} r={1.7} fill="var(--ds-surface)" stroke={stroke} strokeWidth={0.4} />
    case 'stand':
      return <rect x={x - 1.3} y={y - 1.3} width={2.6} height={2.6} fill="var(--ds-surface)" stroke={stroke} strokeWidth={0.35} />
    case 'bloc_sanitar':
      return <rect x={x - 1.8} y={y - 1.5} width={3.6} height={3} rx={0.5} fill="var(--ds-surface)" stroke="var(--ds-ink-3)" strokeWidth={0.4} />
    case 'magazin':
      return <path d={`M ${x} ${y - 1.9} L ${x + 1.9} ${y} L ${x} ${y + 1.9} L ${x - 1.9} ${y} Z`} fill="var(--ds-surface)" stroke={stroke} strokeWidth={0.4} />
    case 'punct_info':
      return <circle cx={x} cy={y} r={1.6} fill="var(--ds-surface)" stroke="var(--ds-ok)" strokeWidth={0.45} />
    case 'central':
      return (
        <g>
          <rect x={x - 5} y={y - 2} width={10} height={6} fill="var(--ds-surface)" stroke={stroke} strokeWidth={0.5} />
          <path d={`M ${x - 5.8} ${y - 2} L ${x} ${y - 5.2} L ${x + 5.8} ${y - 2} Z`} fill="var(--ds-surface)" stroke={stroke} strokeWidth={0.5} />
        </g>
      )
    case 'sector':
      return null
  }
}

function Label({ w, full = false }: { w: MapWorkPoint; full?: boolean }) {
  const { t } = useT()
  const big = w.kind === 'scena' || w.kind === 'poarta' || w.kind === 'central' || w.kind === 'sector'
  // the same rule as the 3D map: the stages, the gates and the sectors are always named; a bar, a stand or a block is named only when its zone is open (its tooltip names it the rest of the time)
  if (!big && !full) return null
  const text = w.kind === 'central' ? t('map.command') : full ? w.display_name : shortLabel(w)
  const below = w.kind === 'scena' ? (w.size === 'mare' || w.id === 'scena-1' ? 4.6 : 3.9) : w.kind === 'central' ? 6.4 : w.kind === 'poarta' ? -3.4 : 3.6
  return (
    <text x={w.x} y={w.kind === 'sector' ? w.z : w.z + below} textAnchor="middle" dominantBaseline="middle" fontSize={w.kind === 'sector' ? 2.6 : big ? (text.length > 18 ? 1.8 : 2.1) : 1.7} fontWeight={w.kind === 'sector' ? 500 : 600} fill={w.kind === 'sector' ? 'var(--ds-ink-3)' : 'var(--ds-ink)'} stroke="var(--ds-surface)" strokeWidth={0.5} paintOrder="stroke" style={{ pointerEvents: 'none' }}>
      {text}
    </text>
  )
}

function Badge({ w }: { w: MapWorkPoint }) {
  if (w.total === 0) return null
  const dx = w.kind === 'scena' ? 5 : w.kind === 'central' ? 5.6 : 2.2
  const dy = w.kind === 'scena' ? -3 : w.kind === 'central' ? -4.6 : -2.2
  return (
    <g data-badge={w.total} aria-hidden="true">
      <circle cx={w.x + dx} cy={w.z + dy} r={1.5} fill={w.signals > 0 ? 'var(--ds-scarlet)' : 'var(--ds-warn)'} />
      <text x={w.x + dx} y={w.z + dy} textAnchor="middle" dominantBaseline="central" fontSize={1.6} fontWeight={700} fill="var(--ds-on-strong)" style={{ pointerEvents: 'none' }}>
        {w.total}
      </text>
    </g>
  )
}

/** The decor around and inside the ground, simplified: areas as outlines with a small name, lines for the railway and the streets. Not clickable. */
function Decor({ items }: { items: readonly DecorItem[] }) {
  // light palette: water is the one tint, every other area a soft grey block, lines for the railway and the streets; one label (the station), the rest unnamed: the old ones were too small to read
  const AREA: Partial<Record<DecorItem['kind'], string>> = { sea: 'var(--ds-sky-900)', beach: 'var(--ds-sunken)', camping: 'var(--ds-sunken)', amusement: 'var(--ds-sunken)', hype: 'var(--ds-sunken)', hospital: 'var(--ds-sunken)', vip: 'var(--ds-sunken)', shop: 'var(--ds-sunken)', court: 'var(--ds-sunken)' }
  return (
    <g aria-hidden="true" data-decor="1">
      {items.map((d) => {
        const color = AREA[d.kind]
        if (color && d.w && d.h) return <rect key={d.id} x={d.x - d.w / 2} y={d.z - d.h / 2} width={d.w} height={d.h} rx={1} fill={color} stroke={d.kind === 'sea' ? 'none' : 'var(--ds-line)'} strokeWidth={0.2} />
        if (d.kind === 'railway' && d.path) return <polyline key={d.id} points={d.path.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--ds-ink-3)" strokeOpacity={0.6} strokeWidth={0.5} strokeDasharray="1.2 0.8" />
        if (d.kind === 'road' && d.path && d.id !== 'dn39') return <polyline key={d.id} points={d.path.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--ds-line-strong)" strokeWidth={1.1} strokeLinecap="round" />
        if (d.kind === 'station') return <text key={d.id} x={d.x} y={d.z} textAnchor="middle" fontSize={2.1} fontWeight={500} fill="var(--ds-ink-3)" stroke="var(--ds-surface)" strokeWidth={0.5} paintOrder="stroke">{d.label}</text>
        return null
      })}
    </g>
  )
}

const DIMMED = { opacity: 0.32, filter: 'url(#zone-dim)', transition: 'opacity var(--ds-dur-move) var(--ds-ease-smooth)' } as const

/** The map. Server-rendered SVG: no image, no script; every work point and every person is a link. */
/** A simulated camera on the map: where it stands, where it looks, how wide and how far (layout units, degrees clockwise from the top). */
export interface CameraMark {
  id: string
  x: number
  z: number
  direction: number
  fov: number
  range: number
}

const coneOf = (c: CameraMark): string => {
  const a1 = ((c.direction - c.fov / 2) * Math.PI) / 180
  const a2 = ((c.direction + c.fov / 2) * Math.PI) / 180
  const p = (a: number): string => `${(c.x + c.range * Math.sin(a)).toFixed(2)} ${(c.z - c.range * Math.cos(a)).toFixed(2)}`
  return `M ${c.x} ${c.z} L ${p(a1)} A ${c.range} ${c.range} 0 0 1 ${p(a2)} Z`
}

export function GroundMap({ data, selected, hrefFor, personHref, heat, alerts, incident = null, zone = null, viewBox, fill = false, onOpenZone, onOpenPlace, stageLines, locationHeat = null, crowdDots = null, evacuation = null, cameras = null, activeCamera = null, walking, walkers }: GroundMapProps) {
  const { t } = useT()
  const people = new Map<string, MapPerson[]>()
  for (const p of data.people) people.set(p.work_point_id, [...(people.get(p.work_point_id) ?? []), p])
  // who is away from their own post, by the place the post belongs to: the gap stays there while they are away
  const slots = ringLayout(data.people, data.work_points)
  const gaps = new Map<string, MapPerson[]>()
  for (const p of data.people) if (p.home_work_point_id !== undefined || walking?.has(p.post_id)) gaps.set(p.home_work_point_id ?? p.work_point_id, [...(gaps.get(p.home_work_point_id ?? p.work_point_id) ?? []), p])
  const sectors = data.work_points.filter((w) => w.kind === 'sector')
  const inside = (id: string): boolean => zone === null || zone.places.has(id)
  const follow = (open?: () => void) => (e: React.MouseEvent) => {
    if (!open) return
    e.preventDefault()
    open()
  }
  return (
    <svg viewBox={viewBox ?? wholeViewBox(data.layout)} role="img" aria-label={t('map.aria')} className={fill ? 'h-full w-full' : 'h-auto w-full'} data-testid="ground-map" data-zone={zone?.id}>
      <defs>
        <filter id="zone-dim" colorInterpolationFilters="sRGB">
          <feColorMatrix type="saturate" values="0.15" />
        </filter>
      </defs>
      <rect x={-300} y={-200} width={700} height={500} fill="var(--ds-canvas)" />
      {data.layout !== 'generic' && <rect x={0} y={0} width={100} height={100} fill="var(--ds-surface)" stroke="var(--ds-brand)" strokeWidth={0.35} opacity={1} />}
      <g style={zone ? DIMMED : { transition: 'opacity var(--ds-dur-move) var(--ds-ease-smooth)' }}>
        <Decor items={decorOf(data.layout)} />
      </g>
      {sectors.map((w) => {
        if (w.rect) {
          const fill = heat?.[w.id]
          const k = fill === undefined ? null : Math.min(1, Math.max(0, (fill - 0.45) / 0.5))
          const tint = k === null ? 'var(--ds-brand-tint)' : `hsl(${150 - 150 * k} 85% 50% / ${0.08 + 0.3 * k})`
          return <rect key={w.id} data-quadrant={w.id} data-fill={fill === undefined ? undefined : fill.toFixed(2)} x={w.rect.x0} y={w.rect.z0} width={w.rect.x1 - w.rect.x0} height={w.rect.z1 - w.rect.z0} fill={tint} stroke="var(--ds-brand)" strokeOpacity={0.4} strokeWidth={0.2} style={{ transition: 'fill var(--ds-dur-move) var(--ds-ease-smooth)', ...(inside(w.id) ? {} : DIMMED) }} />
        }
        const q = QUADRANT[w.id]
        return q ? <rect key={w.id} data-quadrant={w.id} x={q.x} y={q.y} width={50} height={50} fill="var(--ds-brand-tint)" stroke="var(--ds-line-strong)" strokeWidth={0.2} /> : null
      })}
      {locationHeat && locationHeat.cells.length > 0 && (
        <g data-testid="location-heat" aria-hidden="true" style={{ pointerEvents: 'none' }}>
          {(() => {
            const max = Math.max(1, ...locationHeat.cells.map((c) => c.n))
            return locationHeat.cells.map((c) => (
              <rect key={`${c.x},${c.z}`} data-cell={c.n} x={c.x - locationHeat.cell / 2} y={c.z - locationHeat.cell / 2} width={locationHeat.cell} height={locationHeat.cell} fill={heatCss(c.n / max)} opacity={0.45 + 0.4 * (c.n / max)} />
            ))
          })()}
        </g>
      )}
      {crowdDots && crowdDots.length > 0 && (
        <g data-testid="crowd-dots" aria-hidden="true" style={{ pointerEvents: 'none' }}>
          <defs>
            <radialGradient id="crowd-dot">
              <stop offset="0" stopColor="var(--ds-ink-2)" stopOpacity="0.55" />
              <stop offset="1" stopColor="var(--ds-ink-2)" stopOpacity="0" />
            </radialGradient>
          </defs>
          {crowdDots.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.z} r={0.55 + Math.min(0.5, Math.log2(d.w) * 0.09)} fill="url(#crowd-dot)" />
          ))}
        </g>
      )}
      {(cameras || activeCamera) && (
        <g data-testid="camera-layer" aria-hidden="true" style={{ pointerEvents: 'none' }}>
          {(cameras ?? []).map((c) => (
            <g key={c.id} data-testid="camera-marker" data-simulated="true">
              <path d={coneOf({ ...c, range: 3 })} fill="var(--ds-brand)" opacity={0.25} />
              <circle cx={c.x} cy={c.z} r={0.7} fill="var(--ds-brand)" />
            </g>
          ))}
          {activeCamera && (
            <g data-testid="camera-cone" data-camera={activeCamera.id}>
              <path d={coneOf(activeCamera)} fill="var(--ds-brand)" opacity={0.28} stroke="var(--ds-brand)" strokeWidth={0.25} />
              <circle cx={activeCamera.x} cy={activeCamera.z} r={0.9} fill="var(--ds-brand)" />
              <text x={activeCamera.x + 1.2} y={activeCamera.z - 1} fontSize={1.8} fill="var(--ds-brand-ink)">{activeCamera.id}</text>
            </g>
          )}
        </g>
      )}
      {evacuation && (
        <g data-testid="evac-routes" aria-hidden="true" style={{ pointerEvents: 'none' }}>
          <defs>
            <marker id="evac-arrow" viewBox="0 0 6 6" refX="4.5" refY="3" markerWidth="2.6" markerHeight="2.6" orient="auto">
              <path d="M0 0 L6 3 L0 6 z" fill="var(--ds-scarlet)" />
            </marker>
          </defs>
          {evacuation.paths.map((path, i) => (
            <g key={i}>
              <polyline points={path.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--ds-scarlet)" strokeOpacity={0.35} strokeWidth={1.1} strokeLinejoin="round" strokeLinecap="round" />
              <polyline className="evac-flow" points={path.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--ds-scarlet)" strokeWidth={0.55} strokeDasharray="2 1.6" strokeLinejoin="round" markerEnd="url(#evac-arrow)" />
            </g>
          ))}
          {evacuation.exits.map((e, i) => (
            <circle key={i} cx={e.x} cy={e.z} r={3} fill="none" stroke="var(--ds-scarlet)" strokeWidth={0.5} />
          ))}
        </g>
      )}
      {onOpenZone &&
        data.zones
          .filter((z) => z.type !== 'Perimetru')
          .map((z) => (
            <polygon key={z.id} data-zone-shape={z.id} points={z.polygon.map((p) => p.join(',')).join(' ')} className="zone-shape" fill={zone?.id === z.id ? 'rgb(44 153 214 / 0.14)' : 'transparent'} stroke={zone?.id === z.id ? 'var(--ds-brand)' : 'var(--ds-ink-3)'} strokeOpacity={zone?.id === z.id ? 0.9 : 0.35} strokeWidth={zone?.id === z.id ? 0.5 : 0.2} strokeDasharray={zone?.id === z.id ? undefined : '1 0.8'} style={{ cursor: 'pointer', ...(zone && zone.id !== z.id ? { opacity: 0.5 } : {}) }} onClick={() => onOpenZone(z.id)}>
              <title>{t('map.openZone', { name: z.name, type: z.type })}</title>
            </polygon>
          ))}
      {data.work_points.map((w) => {
        const here = (people.get(w.id) ?? []).filter((p) => !walking?.has(p.post_id))
        const away = gaps.get(w.id) ?? []
        const posts = w.kind === 'central' ? t('map.posts', { n: w.posts }) : t('map.onDuty', { n: w.on_duty })
        const lit = inside(w.id)
        const line = stageLines?.[w.id]
        return (
          <g key={w.id} data-work-point={w.id} data-in-zone={zone ? (lit ? '1' : '0') : undefined} className="ground-point" style={lit ? undefined : DIMMED}>
            <Link href={hrefFor(w.id)} onClick={follow(onOpenPlace && (() => onOpenPlace(w.id)))} aria-label={`${w.display_name}: ${posts}${w.total > 0 ? `, ${t('map.todo', { n: w.total })}` : ''}`} scroll={false}>
              <title>{`${w.display_name} (${posts})`}</title>
              {selected === w.id && <circle cx={w.x} cy={w.z} r={w.kind === 'scena' ? 8.2 : w.kind === 'sector' ? 7 : 5} fill="none" stroke="var(--ds-brand)" strokeWidth={0.5} strokeDasharray="1.2 0.8" />}
              {w.kind === 'sector' && <circle cx={w.x} cy={w.z} r={5.5} fill="transparent" />}
              <Shape w={w} />
              <Label w={w} full={zone !== null && lit} />
              {line && (
                <text x={w.x} y={w.z + (w.kind === 'scena' ? (w.size === 'mare' || w.id === 'scena-1' ? 6.6 : 5.9) : 5.4)} textAnchor="middle" dominantBaseline="middle" fontSize={1.5} fontWeight={600} fill="var(--ds-warn-ink)" stroke="var(--ds-surface)" strokeWidth={0.4} paintOrder="stroke" style={{ pointerEvents: 'none' }} data-stage-line={w.id}>
                  {line}
                </text>
              )}
            </Link>
            {alerts?.[w.id] && <circle data-alert={alerts[w.id]} cx={w.x} cy={w.z} r={w.kind === 'scena' ? 8 : 4.6} fill="none" stroke={alerts[w.id] === 3 ? 'var(--ds-scarlet)' : 'var(--ds-warn)'} strokeWidth={0.5} className="alert-ring" />}
            {incident?.id === w.id && (
              <g data-incident={w.id} role="button" tabIndex={0} aria-label={incident.label} transform={`translate(${w.x} ${w.z - (w.kind === 'sector' ? 8.4 : 6.4)})`} style={{ cursor: 'pointer' }} onClick={() => onOpenPlace?.(w.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpenPlace?.(w.id) } }}>
                <title>{incident.label}</title>
                <circle r={2.3} fill="var(--ds-surface)" stroke={alerts?.[w.id] === 3 ? 'var(--ds-scarlet)' : 'var(--ds-warn)'} strokeWidth={0.55} />
                <text textAnchor="middle" dominantBaseline="central" fontSize={3.1} fontWeight={700} fill="var(--ds-ink)" style={{ pointerEvents: 'none' }}>!</text>
              </g>
            )}
            <Badge w={w} />
            {away.map((p) => {
              const home = slots.get(p.post_id)?.home
              return home ? <circle key={`gap-${p.post_id}`} data-gap={p.post_id} aria-hidden="true" cx={home.x} cy={home.y} r={p.lit && lit ? 0.75 : 0.45} fill="none" stroke={`hsl(${departmentHue(p.department_code)} 55% 45%)`} strokeWidth={0.3} strokeDasharray="0.5 0.4" opacity={p.lit && lit ? 0.85 : 0.2} style={{ pointerEvents: 'none' }}><title>{t('ctl.map.walkGap', { name: p.holder })}</title></circle> : null
            })}
            {here.map((p) => {
              const spot = slots.get(p.post_id)?.at
              if (!spot) return null
              return (
                <Link key={p.post_id} href={personHref(p.post_id)} aria-label={`${p.holder}, ${p.title}`} scroll={false}>
                  <title>{`${p.holder}, ${p.title} (${p.department_name})`}</title>
                  <circle data-person={p.post_id} data-lit={p.lit && lit ? '1' : '0'} cx={spot.x} cy={spot.y} r={p.lit && lit ? 0.75 : 0.45} fill={`hsl(${departmentHue(p.department_code)} 75% 62%)`} opacity={p.lit && lit ? 1 : 0.2} />
                </Link>
              )
            })}
          </g>
        )
      })}
      {walkers}
    </svg>
  )
}
