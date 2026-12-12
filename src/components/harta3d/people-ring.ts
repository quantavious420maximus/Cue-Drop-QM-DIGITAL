import type { Ground2 } from './coords'

/** The room one person takes on the ring, in world units. */
const SPACING = 1.5
/** How much each next ring is further out. */
const RING_STEP = 1.7

/**
 * Offsets (world units, from the middle of a work point) for `count` people standing on rings around it: the same count and radius
 * always give the same offsets, and no two share a spot. The first ring starts at `radius`, the next ones go outwards.
 */
export function placeAround(count: number, radius: number): Ground2[] {
  const out: Ground2[] = []
  let ring = 0
  while (out.length < count) {
    const r = radius + ring * RING_STEP
    const slots = Math.max(6, Math.floor((2 * Math.PI * r) / SPACING))
    for (let i = 0; i < slots && out.length < count; i++) {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / slots + ring * 0.37
      out.push({ x: r * Math.cos(angle), z: r * Math.sin(angle) })
    }
    ring++
  }
  return out
}
