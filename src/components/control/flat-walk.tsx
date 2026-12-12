'use client'

import { useEffect, useRef, useState } from 'react'
import { walkerNow, type Walker, type WalkerNow } from '../harta/flat-walk'
import { departmentHue } from '../../domain/structura/labels'
import type { MapWorkPoint } from '../../domain/structura/map-data'
import { useT } from '../../lib/i18n/client'

/**
 * The server's clock as the flat map reads it: the browser's own clock plus the skew of the time cursor, exactly what the 3D map adds to
 * `Date.now()` to place the same people. While somebody walks it follows the frames of the browser (or, with „reduce motion”, twice a second:
 * the positions are then cut into a few steps by `walkerNow`, so nothing glides). With nobody on the way it does nothing at all.
 */
function useServerNow(active: boolean, reduced: boolean, skewMs: number): number {
  const skew = useRef(skewMs)
  const [now, setNow] = useState(() => Date.now() + skewMs)
  useEffect(() => {
    skew.current = skewMs
  })
  useEffect(() => {
    if (!active) return
    let raf = 0
    let timer: ReturnType<typeof setInterval> | undefined
    const read = (): void => setNow(Date.now() + skew.current)
    if (reduced) {
      raf = requestAnimationFrame(read)
      timer = setInterval(read, 500)
    } else {
      const loop = (): void => {
        read()
        raf = requestAnimationFrame(loop)
      }
      raf = requestAnimationFrame(loop)
    }
    return () => {
      cancelAnimationFrame(raf)
      if (timer) clearInterval(timer)
    }
  }, [active, reduced])
  return now
}

interface Group {
  key: string
  from: string
  to: string
  members: { w: Walker; at: WalkerNow }[]
}

const SIZE = 1.8

/** „Sânziana Dumbrăvescu” becomes „Sânziana D.”: the label is small, the full name is in the marker's tooltip. */
const shortName = (full: string): string => {
  const parts = full.trim().split(/\s+/)
  return parts.length < 2 ? full : `${parts[0]} ${parts[parts.length - 1][0]}.`
}

/** A label's box on the sheet (layout units), good enough to keep two labels from lying on each other. */
const boxOf = (x: number, y: number, text: string): [number, number, number, number] => {
  const w = text.length * SIZE * 0.52
  return [x - w / 2, y - SIZE, x + w / 2, y + SIZE * 0.4]
}
const overlap = (a: readonly number[], b: readonly number[]): boolean => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]

/**
 * The people on the way, drawn over the flat map: each one a marker that leaves the gap at their own place and moves along the alleys, a thin
 * route line for each leg, and one small label for the group on that leg (a name when it is one person, a count when several), with where they
 * go and the seconds left. Several teams at once get labels that do not lie on each other. Pointer events are off: it never covers a control.
 */
export function FlatWalkers({ walkers, places, skewMs, reduced }: { walkers: Walker[]; places: readonly Pick<MapWorkPoint, 'id' | 'display_name'>[]; skewMs: number; reduced: boolean }) {
  const { t } = useT()
  const now = useServerNow(walkers.length > 0, reduced, skewMs)
  const frame = walkers.map((w) => ({ w, at: walkerNow(w, now, reduced) }))
  const legs = new Map<string, Group>()
  for (const f of frame) {
    if (!f.at.walking) continue
    const key = `${f.w.from_id}>${f.w.to_id}`
    const g = legs.get(key) ?? { key, from: f.w.from_id, to: f.w.to_id, members: [] }
    g.members.push(f)
    legs.set(key, g)
  }
  const name = (id: string): string => places.find((p) => p.id === id)?.display_name ?? id
  const taken: number[][] = []
  const labels = [...legs.values()].map((g) => {
    const x = g.members.reduce((n, m) => n + m.at.x, 0) / g.members.length
    const y = g.members.reduce((n, m) => n + m.at.y, 0) / g.members.length
    const s = Math.max(...g.members.map((m) => m.at.seconds_left))
    const text = g.members.length === 1 ? t('ctl.map.walkOne', { name: shortName(g.members[0].w.holder), to: name(g.to), s }) : t('ctl.map.walkMany', { n: g.members.length, to: name(g.to), s })
    let placed = { x, y: y - 2.4 }
    for (const dy of [-2.4, 2.8, -4.8, 5.2, -7.2, 7.6]) {
      const box = boxOf(x, y + dy, text)
      if (!taken.some((b) => overlap(b, box))) {
        placed = { x, y: y + dy }
        break
      }
    }
    taken.push(boxOf(placed.x, placed.y, text))
    return { g, text, ...placed }
  })
  if (walkers.length === 0) return null
  return (
    <g data-testid="flat-walkers" aria-label={t('ctl.map.walkers')} style={{ pointerEvents: 'none' }}>
      {[...legs.values()].map((g) => (
        <polyline key={`line-${g.key}`} data-walk-line={g.key} points={g.members[0].w.line.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ')} fill="none" stroke="var(--ds-brand-strong)" strokeOpacity={0.9} strokeWidth={0.5} strokeDasharray="1.1 0.8" strokeLinejoin="round" strokeLinecap="round" />
      ))}
      {frame.map(({ w, at }) => (
        <g key={w.post_id} opacity={w.lit ? 1 : 0.3}>
          {at.walking && <circle cx={at.x} cy={at.y} r={2.1} fill="var(--ds-brand)" opacity={0.2} />}
          <circle data-walker={w.post_id} data-walking={at.walking ? '1' : '0'} data-t={at.t.toFixed(2)} data-from={w.from_id} data-to={w.to_id} cx={at.x} cy={at.y} r={w.lit ? 1.25 : 0.7} fill={`hsl(${departmentHue(w.department_code)} 75% 62%)`} stroke="var(--ds-brand-strong)" strokeWidth={0.4}>
            <title>{w.holder}</title>
          </circle>
        </g>
      ))}
      {labels.map((l) => (
        <text key={`label-${l.g.key}`} data-walk-label={l.g.key} x={l.x} y={l.y} textAnchor="middle" dominantBaseline="middle" fontSize={SIZE} fontWeight={600} fill="var(--ds-brand-ink)" stroke="var(--ds-surface)" strokeWidth={0.6} paintOrder="stroke">
          {l.text}
        </text>
      ))}
    </g>
  )
}
