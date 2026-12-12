import { useCrowdInfo } from './crowd/quality'
import { type WorkPointKind } from '../../domain/structura/types'
import { useT } from '../../lib/i18n/client'
import type { Key } from '../../lib/i18n'

const STROKE = 'var(--ds-brand-strong)'

/** One small shape for each kind of place, the same silhouette the 3D map gives it. */
function Icon({ kind }: { kind: WorkPointKind | 'persoana' }) {
  const common = { width: 26, height: 22, viewBox: '0 0 26 22', fill: 'none', stroke: STROKE, strokeWidth: 1.5, 'aria-hidden': true, className: 'ds-icon-obj' } as const
  switch (kind) {
    case 'scena':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="20" height="9" rx="1" />
          <path d="M2 17h22M6 12v5M20 12v5" />
        </svg>
      )
    case 'poarta':
      return (
        <svg {...common}>
          <path d="M5 19V11a8 8 0 0 1 16 0v8" />
        </svg>
      )
    case 'bar':
      return (
        <svg {...common}>
          <path d="M3 10 13 3l10 7M5 10v9h16v-9" />
        </svg>
      )
    case 'stand':
      return (
        <svg {...common}>
          <path d="M4 8h18l-2-4H6zM6 8v10h14V8M9 8v3M13 8v3M17 8v3" />
        </svg>
      )
    case 'bloc_sanitar':
      return (
        <svg {...common}>
          <rect x="6" y="3" width="14" height="16" rx="1" />
          <path d="M11 9h4" />
        </svg>
      )
    case 'magazin':
      return (
        <svg {...common}>
          <rect x="4" y="7" width="18" height="12" />
          <path d="M3 7h20M8 11h10v8H8z" />
        </svg>
      )
    case 'punct_info':
      return (
        <svg {...common}>
          <path d="M13 19V9" />
          <ellipse cx="13" cy="7" rx="6" ry="2.4" />
        </svg>
      )
    case 'central':
      return (
        <svg {...common}>
          <rect x="3" y="9" width="20" height="10" />
          <path d="M18 9V2M16 4h4" />
        </svg>
      )
    case 'sector':
      return (
        <svg {...common}>
          <circle cx="13" cy="11" r="7" strokeDasharray="3 2" />
          <circle cx="13" cy="11" r="2" />
        </svg>
      )
    case 'persoana':
      return (
        <svg {...common}>
          <rect x="10" y="4" width="6" height="13" rx="3" fill="var(--ds-brand)" />
        </svg>
      )
  }
}

const ORDER: WorkPointKind[] = ['scena', 'sector', 'poarta', 'bar', 'stand', 'bloc_sanitar', 'magazin', 'punct_info', 'central']

/** What is drawn on the map right now, besides the places: the legend names only these. */
export interface LegendLayers {
  /** Where the tint of a sector comes from, in words („date simulate”, „date live”). */
  tintSource: string
  /** People on shift are drawn. */
  people: boolean
  /** Open issues ring their places. */
  alerts: boolean
  /** People sent somewhere are walking. */
  walkers: boolean
  /** The markers or the cone of a simulated camera. */
  cameras: boolean
  /** The evacuation routes. */
  evacuation: boolean
  /** The location heatmap, with the share of people inside it is observed for (null: no data) and where that comes from. Null: the layer is off. */
  heat: { pct: number | null; source: string } | null
}

/**
 * The kinds of place with their shapes. Hidden until the person asks for it. With `kinds` and `layers` (Event Control) it names only what is
 * on the map now, and says of each layer whether it is observed, estimated or simulated; without them it lists every kind.
 */
export function Legend({ kinds, layers }: { kinds?: readonly WorkPointKind[]; layers?: LegendLayers }) {
  const { t, lang } = useT()
  const crowd = useCrowdInfo()
  const shown = kinds ? ORDER.filter((k) => kinds.includes(k)) : ORDER
  const people = layers ? layers.people : true
  return (
    <div className="ds-sheet max-w-xs p-4 text-body" role="region" aria-label={t('map.legend.aria')} data-testid="map-legend">
      <p className="ds-title mb-2">{t('map.legend')}</p>
      {(shown.length > 0 || people) && (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5">
          {shown.map((kind) => (
            <li key={kind} className="flex items-center gap-2">
              <Icon kind={kind} />
              <span>{t(`map.kind.${kind}` as Key)}</span>
            </li>
          ))}
          {people && (
            <li className="col-span-2 flex items-center gap-2">
              <Icon kind="persoana" />
              <span>{t('map.legend.person')}</span>
            </li>
          )}
        </ul>
      )}
      {shown.length > 0 && <p className="ds-body mt-2">{t('map.legend.number')}</p>}
      {(!layers || crowd) && <p className="ds-body mt-1" data-testid="legend-crowd">{crowd ? t('map.legend.crowd', { per: crowd.perFigure === 1 ? t('map.legend.person1') : t('map.legend.persons', { n: crowd.perFigure }), n: crowd.figures.toLocaleString(lang === 'en' ? 'en-GB' : 'ro-RO') }) : t('map.legend.crowd.none')}</p>}
      {layers && (
        <div className="mt-3 border-t border-line pt-2" data-testid="legend-layers">
          <p className="ds-subtitle mb-1">{t('leg.on')}</p>
          <ul className="ds-body grid gap-1">
            <li>{t('leg.tint', { source: layers.tintSource })}</li>
            {crowd && <li>{t('leg.crowd.note')}</li>}
            {layers.heat && <li data-testid="legend-heat">{layers.heat.pct === null ? t('leg.heat.none') : t('leg.heat', { pct: layers.heat.pct, source: layers.heat.source })}</li>}
            {layers.alerts && <li>{t('leg.alert')}</li>}
            {layers.walkers && <li>{t('leg.walk')}</li>}
            {layers.cameras && <li>{t('leg.cameras')}</li>}
            {layers.evacuation && <li>{t('leg.evac')}</li>}
          </ul>
        </div>
      )}
    </div>
  )
}
