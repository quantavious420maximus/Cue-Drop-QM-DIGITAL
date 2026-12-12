import { WORLD_SIZE } from '../coords'
import { pointAlong } from '../routes'
import { r2, slotOf } from './slots'
import type { CrowdPlan } from './types'

/**
 * The same crowd for the flat map: up to `max` points in layout units (0 to 100), spread over the tasks of the plan by their share, taken from
 * the same places the 3D figures stand at (a crowd's slots, a queue's slots, a point along a route). Deterministic, like the plan.
 */
export function planDots(plan: CrowdPlan, max: number): { x: number; z: number; w: number }[] {
  const total = plan.tasks.reduce((n, t) => n + t.figures, 0)
  if (total === 0) return []
  const toLayout = (v: number): number => (v / WORLD_SIZE + 0.5) * 100
  const out: { x: number; z: number; w: number }[] = []
  for (const t of plan.tasks) {
    const n = Math.min(t.figures, Math.max(t.figures > 0 ? 1 : 0, Math.round((t.figures / total) * max)))
    if (n === 0) continue
    // one dot stands for as many figures as were left out of this task, so the soft dots keep the weight of the crowd
    const w = Math.max(1, t.figures / n)
    for (let j = 0; j < n; j++) {
      if (t.type === 'pool') {
        const s = slotOf(t, j * Math.max(1, Math.floor(t.figures / n)))
        out.push({ x: toLayout(s.x), z: toLayout(s.z), w })
      } else {
        const [u] = r2(j + t.id.length * 31)
        const p = pointAlong(t.route, u)
        out.push({ x: toLayout(p.x), z: toLayout(p.z), w })
      }
    }
  }
  return out
}
