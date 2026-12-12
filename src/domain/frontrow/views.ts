import { POINTS, type PointsConfig } from './config'

/** Points a post earns from its views: so many per full thousand, never more than the cap of one post. */
export function viewsToPoints(views: number, cfg: PointsConfig = POINTS): number {
  if (!Number.isFinite(views) || views <= 0) return 0
  return Math.min(cfg.viewsCapPerPost, Math.floor(views / 1000) * cfg.viewsPerThousand)
}

/** A small stable number from a text, so the model gives the same post the same size every time. */
function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/**
 * The DEMO model of a post's views. It is not a measurement: no social network is read. A post gets a size from its id and grows
 * toward it with the hours since approval, so the number never goes down. Everywhere it is shown it is marked MODEL.
 */
export function modelViews(submissionId: string, approvedAt: Date | string, now: Date): number {
  const hours = Math.max(0, (now.getTime() - new Date(approvedAt).getTime()) / 3_600_000)
  const size = 2_000 + (hash(submissionId) % 16_000)
  return Math.round(size * (1 - Math.exp(-hours / 36)))
}
