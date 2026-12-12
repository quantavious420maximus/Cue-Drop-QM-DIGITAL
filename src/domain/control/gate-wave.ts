import type { Store } from '../store'
import { REPORT_TTL_MIN } from '../teren/report-readings'
import { terenState } from '../teren/state'
import { travelMs } from './deployments'
import { scenarios } from './drill-scenarios'
import type { ControlState } from './types'

const minute = 60_000
const initial = 150
const incoming = 120
const arrivalRate = 60
const scannerRate = 6

/** A finite group outside the fence. Scanners serve the line only after opening.
 * Integrating each helper's actual time on site makes replay independent of polling. */
export function gateWaves(store: Store, state: ControlState, opening: number) {
  const waves = [...(state.gate_waves ?? [])]
  // A test already open when this feature was installed has only its field report.
  const preset = scenarios.find((s) => s.kind === 'coada')
  for (const r of terenState(store).reports) {
    if (r.kind === 'coada' && preset && r.note === preset.note && r.work_point_id === preset.place_id && !waves.some((w) => w.id === r.id))
      waves.push({ id: r.id, gate: r.work_point_id, at: r.at })
  }
  return waves.map((wave) => {
    const start = Date.parse(wave.at)
    const service = Math.max(start, opening)
    const helpers = state.deployments.filter((d) => d.to_work_point_id === wave.gate).map((d) => ({
      from: Math.max(service, Date.parse(d.started_at) + travelMs(store, d.from_work_point_id, d.to_work_point_id)),
      until: Date.parse(d.until),
      count: d.post_ids.length,
    }))
    return {
      gate: wave.gate,
      read(ms: number) {
        const age = (ms - start) / minute
        if (age < 0 || (service > start + REPORT_TTL_MIN * minute && age >= REPORT_TTL_MIN)) return { queue: 0, admitted: 0, rate: 0, approaching: 0 }
        const approaching = Math.round(Math.max(0, incoming - age * arrivalRate))
        const arrived = initial + incoming - approaching
        const extra = helpers.reduce((n, h) => n + h.count * Math.max(0, Math.min(ms, h.until) - h.from), 0)
        const admitted = Math.min(arrived, Math.floor(scannerRate * (Math.max(0, ms - service) + extra) / minute))
        const queue = arrived - admitted
        const rate = ms < service || queue <= 0 ? 0 : scannerRate * (1 + helpers.reduce((n, h) => n + (ms >= h.from && ms < h.until ? h.count : 0), 0))
        return { queue, admitted, rate, approaching }
      },
    }
  })
}
