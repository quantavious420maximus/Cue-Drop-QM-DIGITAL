import { clockText } from '../control/curves'
import { festivalMinute } from '../control/programme'
import { controlClock } from '../control/state'
import { simulatedTrace, telemetryAt } from '../control/telemetry'
import { dataSourceOf } from '../ingest/config'
import { aggregate, type ShownCell } from '../locatie/cells'
import { MIN_CELL, populationAt, SLOT_MINUTES } from '../locatie/population'
import type { Store } from '../store'
import type { WorkPoint } from '../structura/types'

/** The places of the terrain that partners run: the food stands and the shops. The names are the terrain's own; no sponsor is named. */
export const PARTNER_KINDS = ['stand', 'magazin'] as const

/** People are counted within this many layout units of the place (two cells of the heat field). */
export const NEARBY_RADIUS = 8

export const partnerPlaces = (store: Store): WorkPoint[] =>
  [...store.workPoints.values()].filter((w) => (PARTNER_KINDS as readonly string[]).includes(w.kind)).sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))

/** People with the location on in the cells near a place, from the cells the field shows (each at least `MIN_CELL`). Null when no cell near it is shown. */
export function nearbyPeople(cells: readonly ShownCell[], at: { x: number; z: number }): number | null {
  const n = cells.filter((c) => c.n >= MIN_CELL && Math.hypot(c.x - at.x, c.z - at.z) <= NEARBY_RADIUS).reduce((sum, c) => sum + c.n, 0)
  return n >= MIN_CELL ? n : null
}

export interface HourFootfall {
  hour: number
  label: string
  /** Mean people near the place over the hour; null when the field showed nothing there. */
  people: number | null
}

export interface PartnerRow {
  id: string
  name: string
  kind: 'stand' | 'magazin'
  /** People near it at the moment; null: fewer than `MIN_CELL`, so nothing is shown. */
  now: number | null
  peak: { people: number; at: string } | null
  /** Mean over the samples of the day in which anybody was shown. */
  average: number | null
  hours: HourFootfall[]
}

export interface PartnersView {
  source: 'simulator' | 'live'
  label: string
  note: string
  clock: string
  min_cell: number
  radius: number
  rows: PartnerRow[]
  /** Samples used (one every ten minutes), 0 in Live. */
  samples: number
}

const SAMPLE_EVERY = SLOT_MINUTES / 2 // trace steps are 2 minutes: every fifth is ten minutes

/**
 * Footfall of every partner place from the aggregated heat field and nothing else. A cell with fewer than `MIN_CELL` people is never part of a
 * number, so a place near only quiet cells shows nothing. The simulation walks the day in ten-minute samples; Live has only the pings of the
 * last minutes, so it shows the present and says there is no history.
 *
 * There is no „average dwell” figure on purpose: the position model draws everybody again every ten-minute slot, so any dwell worked out of it
 * is about ten minutes for every place and says nothing about the place. What is shown is what does differ: people nearby, peaks, hours.
 */
export function partnersView(store: Store, now: Date): PartnersView {
  const places = partnerPlaces(store)
  const live = dataSourceOf(store) === 'live'
  const minute = festivalMinute(controlClock(store, now))
  if (live) {
    const pop = populationAt(store, now, telemetryAt(store, now))
    const agg = aggregate(pop)
    return {
      source: 'live',
      label: 'live',
      note: 'Din pingurile primite, în ultimele minute. Istoricul, vârfurile și timpul de stat nu se păstrează în Live: câmpul agregat nu ține trasee.',
      clock: clockText(minute),
      min_cell: MIN_CELL,
      radius: NEARBY_RADIUS,
      rows: places.map((p) => ({ id: p.id, name: p.display_name, kind: p.kind as 'stand' | 'magazin', now: nearbyPeople(agg.cells, p), peak: null, average: null, hours: [] })),
      samples: 0,
    }
  }
  const trace = simulatedTrace(store, now, 24 * 60)
  const sampled = trace.filter((_, i) => i % SAMPLE_EVERY === 0 || i === trace.length - 1)
  const series = sampled.map((s) => {
    const pop = populationAt(store, new Date(s.at), s)
    const agg = aggregate(pop)
    return { minute: festivalMinute(new Date(s.clock)), cells: agg.cells, active: agg.active }
  })
  const rows = places.map((p): PartnerRow => {
    const counts = series.map((s) => ({ minute: s.minute, n: nearbyPeople(s.cells, p), active: s.active }))
    const shown = counts.filter((c): c is { minute: number; n: number; active: number | null } => c.n !== null)
    let peak: PartnerRow['peak'] = null
    for (const c of shown) if (!peak || c.n > peak.people) peak = { people: c.n, at: clockText(c.minute) }
    const byHour = new Map<number, number[]>()
    for (const c of counts) {
      const h = Math.floor(c.minute / 60)
      const list = byHour.get(h) ?? []
      if (c.n !== null) list.push(c.n)
      byHour.set(h, list)
    }
    const hours: HourFootfall[] = [...byHour.entries()].sort((a, b) => a[0] - b[0]).map(([hour, list]) => ({ hour, label: clockText(hour * 60), people: list.length > 0 ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null }))
    const last = counts[counts.length - 1]
    return {
      id: p.id,
      name: p.display_name,
      kind: p.kind as 'stand' | 'magazin',
      now: last?.n ?? null,
      peak,
      average: shown.length > 0 ? Math.round(shown.reduce((a, c) => a + c.n, 0) / shown.length) : null,
      hours,
    }
  })
  return {
    source: 'simulator',
    label: 'simulat',
    note: 'Cifre simulate din câmpul de căldură agregat (celule de 4 unități, doar cele cu cel puțin 20 de oameni).',
    clock: clockText(minute),
    min_cell: MIN_CELL,
    radius: NEARBY_RADIUS,
    rows,
    samples: sampled.length,
  }
}
