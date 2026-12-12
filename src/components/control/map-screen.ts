/**
 * The map's full screen and its keyboard, as pure functions: what the address says, which key means what, when the wheel zooms, and what
 * Escape does. No browser object is read here (a target is only the few fields these functions look at), so every rule is tested.
 */

/** The address carries the full screen like the rest of the view: `?ecran=complet`. A view state only: nothing is written to the store. */
export const SCREEN_PARAM = 'ecran'
export const SCREEN_FULL = 'complet'

/** Whether the address (a query string, with or without `?`) asks for the full screen. */
export const readScreen = (search: string): boolean => new URLSearchParams(search).get(SCREEN_PARAM) === SCREEN_FULL

/** The query string (without `?`) with the full screen set or cleared; every other parameter stays as it was. */
export function withScreen(search: string, full: boolean): string {
  const q = new URLSearchParams(search)
  if (full) q.set(SCREEN_PARAM, SCREEN_FULL)
  else q.delete(SCREEN_PARAM)
  return q.toString()
}

export type Dir = 'left' | 'right' | 'up' | 'down'

/** What a key does to the map. */
export type MapKey = { kind: 'pan'; dir: Dir } | { kind: 'turn'; dir: Dir } | { kind: 'zoom'; dir: 1 | -1 } | { kind: 'full' }

/** The few fields of a keyboard event the rules read. */
export interface KeyLike {
  key: string
  ctrlKey?: boolean
  metaKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
  defaultPrevented?: boolean
  isComposing?: boolean
}

/** The few fields of an element the rules read: its tag, whether it is editable, and the nearest ancestor that matches a selector. */
export interface TargetLike {
  tagName?: string
  isContentEditable?: boolean
  closest?(selector: string): unknown
}

const PAN_KEYS: Record<string, Dir> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' }

/** The direction a key means, whatever the context: the release of a key must always let go, even when the focus has moved since it went down. */
export function panDirOf(key: string): Dir | null {
  return PAN_KEYS[key.length === 1 ? key.toLowerCase() : key] ?? null
}
/** Q and E turn the map around its middle; with shift, the arrows turn it (left, right) and tilt it (up: seen more from above, down: more from the side). */
const TURN_KEYS: Record<string, Dir> = { q: 'left', e: 'right' }
const ARROW_KEYS: Record<string, Dir> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }
/** The turn a key lets go of when it is released, whatever the context (an arrow released lets go of its turn and of its move). */
export function turnDirOf(key: string): Dir | null {
  return TURN_KEYS[key.length === 1 ? key.toLowerCase() : key] ?? ARROW_KEYS[key] ?? null
}

/**
 * Where the arrows of the keyboard belong to something else: a text field (the QM assistant's among them), a list, a slider, a menu, a tab
 * strip, or anything inside a dialog. The map never takes a key from these.
 */
const OWN_KEYS = '[role="textbox"],[role="searchbox"],[role="combobox"],[role="listbox"],[role="slider"],[role="spinbutton"],[role="menu"],[role="menubar"],[role="tablist"],[role="radiogroup"],[role="tree"],[role="grid"],[role="dialog"],[role="alertdialog"],[aria-modal="true"],dialog'
export function takesKeys(target: TargetLike | null | undefined): boolean {
  if (!target) return false
  const tag = (target.tagName ?? '').toUpperCase()
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable === true) return true
  return typeof target.closest === 'function' && !!target.closest(OWN_KEYS)
}

export interface KeyContext {
  /** Where the key was pressed. */
  target: TargetLike | null | undefined
  /** The map is in full screen. */
  full: boolean
  /** The map (or something inside it) has the focus. */
  focused: boolean
}

/**
 * What a key does, or null when it is not the map's. F toggles the full screen from anywhere that is not a field or a dialog. The arrows,
 * W A S D, + and - move the map only while it has the focus or is in full screen: elsewhere the arrows scroll the page, which on a short
 * window must stay possible. A key with ctrl, cmd or alt belongs to the browser (cmd and + is the browser's zoom). A key the tour already
 * took (it prevents the default) is not taken twice.
 */
export function mapKey(e: KeyLike, ctx: KeyContext): MapKey | null {
  if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || e.isComposing) return null
  if (takesKeys(ctx.target)) return null
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
  if (key === 'f') return { kind: 'full' }
  if (!ctx.focused && !ctx.full) return null
  if (e.shiftKey && ARROW_KEYS[key]) return { kind: 'turn', dir: ARROW_KEYS[key] }
  if (TURN_KEYS[key]) return { kind: 'turn', dir: TURN_KEYS[key] }
  const dir = PAN_KEYS[key]
  if (dir) return { kind: 'pan', dir }
  if (key === '+' || key === '=' || key === 'Add') return { kind: 'zoom', dir: 1 }
  if (key === '-' || key === '_' || key === 'Subtract') return { kind: 'zoom', dir: -1 }
  return null
}

/**
 * A plain wheel zooms the map only when it has the focus or is in full screen; otherwise it scrolls the page, which is never left locked.
 * Ctrl or cmd and the wheel (a trackpad pinch arrives as one) always zoom, as before.
 */
export const wheelZooms = (ctx: { ctrl: boolean; meta: boolean; focused: boolean; full: boolean }): boolean => ctx.ctrl || ctx.meta || ctx.focused || ctx.full

/**
 * What Escape does. In full screen it leaves the full screen and nothing else (the browser's own full screen takes Escape the same way, so
 * the two behave alike, and a place or a zone is not closed by the same press). Out of full screen it goes one level up (place, zone,
 * festival), when there is one.
 */
export const escapeAction = (ctx: { full: boolean; level: boolean }): 'exit-full' | 'up' | 'none' => (ctx.full ? 'exit-full' : ctx.level ? 'up' : 'none')

/** A window under this many pixels tall is short: in full screen the numbers and the panel on the right start folded, or they would cover most of the map. */
export const SHORT_FULL_HEIGHT = 800
/** Whether the numbers and the right panel start folded in full screen at this window height. One rule for the button and for an address that opens full screen. */
export const foldsOnFull = (innerHeight: number): boolean => innerHeight < SHORT_FULL_HEIGHT

/** The most one wheel event counts for, in wheel units: a mouse notch is 100 or 120, and a fast flick of a trackpad sends many large ones. */
const WHEEL_CLAMP = 40
/** The exponent of the camera distance per wheel unit: a plain notch (clamped to 40) is about 11 percent in or out; a pinch (ctrl, small deltas) is firmer per unit and so stays proportional to the gesture. */
const WHEEL_PLAIN = 0.0027
const WHEEL_PINCH = 0.012

/** The exponent a wheel event gives the camera distance (`distance * Math.exp(step)`): positive zooms out, negative in. `firm`: ctrl or cmd is down (a trackpad pinch arrives as one). */
export const wheelStep = (deltaY: number, firm: boolean): number => Math.max(-WHEEL_CLAMP, Math.min(WHEEL_CLAMP, deltaY)) * (firm ? WHEEL_PINCH : WHEEL_PLAIN)
