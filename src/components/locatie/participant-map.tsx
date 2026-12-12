import { heatCss } from '../../lib/heat-color'
import type { ShownCell } from '../../domain/locatie/cells'
import type { VisibleFriend } from '../../domain/locatie/friends'
import type { ParticipantGround } from '../../domain/locatie/participant'


export { heatCss as heatColor }

const pad = 3

/**
 * A flat, simplified map for the participant: the perimeter, the sectors, the stages and the gates, and on it the participant, the friends
 * who accepted and, when asked, the crowd (cells of at least twenty people). Nothing about staff or about the organisation.
 */
export function ParticipantMap({ ground, me, friends = [], heat = [], cell = 4, label, meLabel = 'Eu', nameOf = (n) => n }: { ground: ParticipantGround; me?: { x: number; z: number } | null; friends?: VisibleFriend[]; heat?: ShownCell[]; cell?: number; label: string; meLabel?: string; nameOf?: (name: string) => string }) {
  const [x0, z0, x1, z1] = ground.bounds
  const max = Math.max(1, ...heat.map((c) => c.n))
  return (
    <svg viewBox={`${x0 - pad} ${z0 - pad} ${x1 - x0 + 2 * pad} ${z1 - z0 + 2 * pad}`} role="img" aria-label={label} className="block h-auto w-full rounded-card border border-edge bg-surface shadow-e1" data-testid="participant-map">
      {ground.zones.map((z) => {
        const sector = z.type === 'Sector'
        const d = z.polygon.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ') + ' Z'
        return <path key={z.id} d={d} fill={sector ? 'var(--ds-brand)' : z.id === 'zona:perimetru' ? 'var(--ds-canvas)' : 'var(--ds-warn)'} fillOpacity={sector ? 0.08 : z.id === 'zona:perimetru' ? 1 : 0.12} stroke={sector ? 'var(--ds-ink-3)' : 'var(--ds-brand)'} strokeOpacity={sector ? 0.45 : 1} strokeWidth={sector ? 0.25 : 0.45} strokeDasharray={sector ? '1 1' : undefined} />
      })}
      {heat.map((c) => (
        <rect key={`${c.x},${c.z}`} x={c.x - cell / 2} y={c.z - cell / 2} width={cell} height={cell} fill={heatCss(c.n / max)} opacity={0.35 + 0.5 * (c.n / max)} />
      ))}
      {ground.zones.filter((z) => z.type !== 'Sector' && z.id !== 'zona:perimetru').map((z) => {
        const xs = z.polygon.map((p) => p[0])
        const zs = z.polygon.map((p) => p[1])
        const small = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs)) < 150
        return <text key={`n${z.id}`} x={(Math.min(...xs) + Math.max(...xs)) / 2} y={small ? Math.max(...zs) + 3.2 : (Math.min(...zs) + Math.max(...zs)) / 2} fontSize={small ? 2.6 : 3.4} textAnchor="middle" fill="var(--ds-ink-2)" stroke="var(--ds-surface)" strokeWidth={0.5} paintOrder="stroke">{nameOf(z.name)}</text>
      })}
      {ground.places.map((p) => (
        <g key={p.id}>
          {p.kind === 'scena' ? <rect x={p.x - 3} y={p.z - 1.6} width={6} height={3.2} rx={0.6} fill="var(--ds-surface)" stroke="var(--ds-brand)" strokeWidth={0.4} /> : <circle cx={p.x} cy={p.z} r={1.6} fill="var(--ds-surface)" stroke="var(--ds-warn)" strokeWidth={0.4} />}
          {p.kind === 'scena' && <text x={p.x} y={p.z + 5.2} fontSize={2.8} textAnchor="middle" fill="var(--ds-ink)" stroke="var(--ds-surface)" strokeWidth={0.5} paintOrder="stroke">{nameOf(p.name)}</text>}
        </g>
      ))}
      {friends.map((f) => (
        <g key={f.label}>
          <circle cx={f.x} cy={f.z} r={1.9} fill="var(--ds-ok)" stroke="var(--ds-surface)" strokeWidth={0.6} />
          <text x={f.x} y={f.z - 3} fontSize={3} textAnchor="middle" fill="var(--ds-ok-ink)" stroke="var(--ds-surface)" strokeWidth={0.6} paintOrder="stroke">{f.label}</text>
        </g>
      ))}
      {me && (
        <g data-testid="me-dot">
          <circle cx={me.x} cy={me.z} r={4.2} fill="var(--ds-scarlet)" fillOpacity={0.2} />
          <circle cx={me.x} cy={me.z} r={2.2} fill="var(--ds-scarlet)" stroke="var(--ds-surface)" strokeWidth={0.7} />
          <text x={me.x} y={me.z - 4.8} fontSize={3.2} textAnchor="middle" fill="var(--ds-ink)" stroke="var(--ds-surface)" strokeWidth={0.7} paintOrder="stroke" fontWeight={700}>{meLabel}</text>
        </g>
      )}
    </svg>
  )
}
