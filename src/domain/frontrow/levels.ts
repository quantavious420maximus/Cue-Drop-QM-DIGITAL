import { LEVELS, type Level, type LevelConfig } from './config'

export const LEVEL_ORDER: readonly Level[] = ['fan', 'superfan', 'crew']

const thresholdOf = (level: Level, cfg: LevelConfig): number => (level === 'fan' ? 0 : level === 'superfan' ? cfg.superfanAt : cfg.crewAt)

/** The level a fan has reached from the points earned over time (never from the balance). */
export function levelOf(lifetime: number, cfg: LevelConfig = LEVELS): Level {
  if (lifetime >= cfg.crewAt) return 'crew'
  if (lifetime >= cfg.superfanAt) return 'superfan'
  return 'fan'
}

export interface LevelProgress {
  level: Level
  next: Level | null
  /** Points still missing for the next level; 0 at the top. */
  pointsToNext: number
  /** 0 to 1 inside the current level; 1 at the top. */
  ratio: number
}

export function progressToNext(lifetime: number, cfg: LevelConfig = LEVELS): LevelProgress {
  const level = levelOf(lifetime, cfg)
  const i = LEVEL_ORDER.indexOf(level)
  const next = LEVEL_ORDER[i + 1] ?? null
  if (!next) return { level, next: null, pointsToNext: 0, ratio: 1 }
  const from = thresholdOf(level, cfg)
  const to = thresholdOf(next, cfg)
  return { level, next, pointsToNext: Math.max(0, to - lifetime), ratio: Math.min(1, Math.max(0, (lifetime - from) / (to - from))) }
}
