import type { EvacuationPlan } from './types'

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / Math.max(1e-9, b - a)))
  return t * t * (3 - 2 * t)
}

export interface Progress {
  /** Shares of the people of the area (they add up to 1): still where they were, walking to an exit, out. */
  in_zone: number
  moving: number
  gone: number
  elapsed_min: number
  done: boolean
}

/**
 * How far an evacuation has got after `elapsedMin` minutes, a model of the plan and not a measurement: nobody moves during the reaction time,
 * then the area empties steadily until the plan's clearing time, and the people are out of the gates a little behind.
 */
export function evacuationProgress(plan: Pick<EvacuationPlan, 'clear_minutes' | 'reaction_minutes'>, elapsedMin: number): Progress {
  const t = Math.max(0, elapsedMin)
  const walk = Math.max(0.5, plan.clear_minutes - plan.reaction_minutes)
  const left = smooth(plan.reaction_minutes, plan.reaction_minutes + walk * 0.7, t)
  const gone = smooth(plan.reaction_minutes + walk * 0.3, plan.clear_minutes, t)
  const moving = Math.max(0, left - gone)
  return { in_zone: round(1 - left), moving: round(moving), gone: round(Math.min(gone, left)), elapsed_min: Math.round(t * 10) / 10, done: t >= plan.clear_minutes }
}

const round = (n: number): number => Math.round(n * 1000) / 1000
