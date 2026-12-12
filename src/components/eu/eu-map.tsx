import type { EuView } from '../../domain/teren/eu'
import { useT } from '../../lib/i18n/client'

/**
 * The flat map of the phone page: the perimeter and the sectors, centred on my place, with the route to where I must go. SVG only: the
 * 3D scene is never loaded on a phone. Nothing about other people.
 */
export function EuMap({ map }: { map: EuView['map'] }) {
  const { t } = useT()
  const { ground, me, dest, route } = map
  const pts = [me, dest].filter((p): p is NonNullable<typeof p> => !!p)
  const cx = me?.x ?? (ground.bounds[0] + ground.bounds[2]) / 2
  const cz = me?.z ?? (ground.bounds[1] + ground.bounds[3]) / 2
  const reach = Math.max(34, ...pts.map((p) => Math.max(Math.abs(p.x - cx), Math.abs(p.z - cz)) + 10), ...route.map(([x, z]) => Math.max(Math.abs(x - cx), Math.abs(z - cz)) + 6))
  // sizes are in layout units: scale them with the zoom, so the labels stay a readable size at any reach
  const k = reach / 34
  const label = dest ? t('pg.eu.map.fromTo', { from: me?.name ?? t('pg.eu.map.yourPlace'), to: dest.name }) : t('pg.eu.map.centred', { place: me?.name ?? t('pg.eu.map.festival') })
  return (
    <svg viewBox={`${cx - reach} ${cz - reach} ${reach * 2} ${reach * 2}`} role="img" aria-label={label} className="block h-auto w-full rounded-card border border-edge bg-surface shadow-e1" data-testid="eu-map">
      {ground.zones.map((z) => {
        const sector = z.type === 'Sector'
        const d = z.polygon.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ') + ' Z'
        return <path key={z.id} d={d} fill={sector ? 'var(--ds-brand)' : z.id === 'zona:perimetru' ? 'var(--ds-canvas)' : 'var(--ds-warn)'} fillOpacity={sector ? 0.08 : z.id === 'zona:perimetru' ? 1 : 0.12} stroke={sector ? 'var(--ds-ink-3)' : 'var(--ds-brand)'} strokeOpacity={sector ? 0.45 : 1} strokeWidth={sector ? 0.25 : 0.45} strokeDasharray={sector ? '1 1' : undefined} />
      })}
      {ground.places.map((p) => (
        <g key={p.id}>
          {p.kind === 'scena' ? <rect x={p.x - 3} y={p.z - 1.6} width={6} height={3.2} rx={0.6} fill="var(--ds-surface)" stroke="var(--ds-brand)" strokeWidth={0.4 * k} /> : <circle cx={p.x} cy={p.z} r={1.6 * k} fill="var(--ds-surface)" stroke="var(--ds-warn)" strokeWidth={0.4 * k} />}
          <text x={p.x} y={p.z + 5} fontSize={2.6 * k} textAnchor="middle" fill="var(--ds-ink)" stroke="var(--ds-surface)" strokeWidth={0.5 * k} paintOrder="stroke">{p.name}</text>
        </g>
      ))}
      {route.length > 1 && (
        <polyline points={route.map(([x, z]) => `${x},${z}`).join(' ')} fill="none" stroke="var(--ds-brand-strong)" strokeWidth={1.1 * k} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${2.2 * k} ${1.8 * k}`} data-testid="eu-route" />
      )}
      {dest && (
        <g>
          <circle cx={dest.x} cy={dest.z} r={3.6 * k} fill="var(--ds-brand)" fillOpacity={0.22} />
          <circle cx={dest.x} cy={dest.z} r={1.9 * k} fill="var(--ds-brand-strong)" stroke="var(--ds-surface)" strokeWidth={0.6 * k} />
          <text x={dest.x} y={dest.z - 4.4} fontSize={3 * k} textAnchor="middle" fontWeight={700} fill="var(--ds-ink)" stroke="var(--ds-surface)" strokeWidth={0.7 * k} paintOrder="stroke">{dest.name}</text>
        </g>
      )}
      {me && (
        <g>
          <circle cx={me.x} cy={me.z} r={3.4 * k} fill="var(--ds-ink)" fillOpacity={0.12} />
          <circle cx={me.x} cy={me.z} r={1.8 * k} fill="var(--ds-ink)" stroke="var(--ds-surface)" strokeWidth={0.6 * k} />
          <text x={me.x} y={me.z + 5.6} fontSize={2.8 * k} textAnchor="middle" fontWeight={700} fill="var(--ds-ink)" stroke="var(--ds-surface)" strokeWidth={0.7 * k} paintOrder="stroke">{t('pg.eu.map.me')}</text>
        </g>
      )}
    </svg>
  )
}
