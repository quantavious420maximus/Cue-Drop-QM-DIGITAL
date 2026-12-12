/**
 * Who is on the way right now, for the camera that follows the people Event Control sent. The people layer writes it every frame (no re-render), the camera
 * reads it in its frame callback, and the map's label reads a copy a few times a second. Nothing here is stored or sent anywhere.
 */

export interface Walker {
  id: string
  x: number
  z: number
  /** The place they walk to. */
  to: string
  /** When they left and when they arrive (ISO). */
  left: string
  arrives: string
}

export interface Group {
  /** The place and the first departure: the same group keeps the same key while it walks. */
  key: string
  to: string
  count: number
  /** The middle of the group on the ground. */
  x: number
  z: number
  /** When the last of them arrives, ms. */
  arrivesAt: number
}

/** People sent together leave within this many seconds of each other. */
const TOGETHER_MS = 15_000

/** The group sent most recently: the people walking to the same place who left with the newest departure. */
export function pickGroup(walkers: readonly Walker[]): Group | null {
  if (walkers.length === 0) return null
  const newest = walkers.reduce((a, b) => (Date.parse(b.left) > Date.parse(a.left) ? b : a))
  const t = Date.parse(newest.left)
  const mine = walkers.filter((w) => w.to === newest.to && t - Date.parse(w.left) <= TOGETHER_MS)
  const first = mine.reduce((a, b) => (Date.parse(b.left) < Date.parse(a.left) ? b : a))
  return {
    key: `${newest.to}|${first.left}`,
    to: newest.to,
    count: mine.length,
    x: mine.reduce((s, w) => s + w.x, 0) / mine.length,
    z: mine.reduce((s, w) => s + w.z, 0) / mine.length,
    arrivesAt: Math.max(...mine.map((w) => Date.parse(w.arrives))),
  }
}

export const secondsLeft = (arrivesAt: number, now: number): number => Math.max(0, Math.ceil((arrivesAt - now) / 1000))

/** The live value: written by the people layer each frame. */
export const followLive: { group: Group | null } = { group: null }

/** Groups the person watching stopped following (a press on the map, or „Stop”). A new group is followed again. */
const stopped = new Set<string>()
export const isStopped = (key: string): boolean => stopped.has(key)

// the label's copy, a few times a second
type Listener = () => void
const listeners = new Set<Listener>()
let snapshot: Group | null = null
let lastPublish = 0
export function publish(group: Group | null, now: number): void {
  const changed = (group?.key ?? null) !== (snapshot?.key ?? null) || (group !== null && snapshot !== null && group.count !== snapshot.count)
  if (!changed && now - lastPublish < 500) return
  lastPublish = now
  snapshot = group
  listeners.forEach((l) => l())
}
export const subscribeFollow = (l: Listener): (() => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}
/** The group the label shows: none once the person stopped following it. */
export const followSnapshot = (): Group | null => (snapshot && !stopped.has(snapshot.key) ? snapshot : null)

export function stopFollowing(key: string): void {
  stopped.add(key)
  listeners.forEach((l) => l())
}
/** „Follow again” from the remote: forget the stops. */
export function followAgain(): void {
  stopped.clear()
  listeners.forEach((l) => l())
}
