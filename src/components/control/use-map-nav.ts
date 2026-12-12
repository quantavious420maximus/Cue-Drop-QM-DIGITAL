'use client'

import { useEffect, useState, type FocusEvent } from 'react'
import type { MapNav } from '../harta3d/rig'
import { mapKey, panDirOf, turnDirOf, type Dir } from './map-screen'

export interface MapNavHandle {
  /** What the camera reads each frame: the arrows held, and whether a plain wheel zooms. Mutated without a render. */
  nav: MapNav
  /** A direction pressed or released from the on-screen pad (the same flags the keyboard sets). */
  press(dir: Dir, on: boolean): void
  /** A turn (left, right) or a tilt (up, down) pressed or released from the on-screen buttons (the same flags Q, E and shift with the arrows set). */
  turn(dir: Dir, on: boolean): void
  /** Put these on the element that is the map: it knows when the map has the focus. */
  focusProps: { onFocusCapture(e: FocusEvent<HTMLElement>): void; onBlurCapture(e: FocusEvent<HTMLElement>): void }
}

export interface MapNavOptions {
  /** The map is in full screen: the keys and the wheel are the map's whatever has the focus. */
  full: boolean
  onZoom(dir: 1 | -1): void
  onFull(): void
  /** An arrow went down (the flat map starts its own loop; the 3D camera reads the flags every frame by itself). */
  onHeld?(): void
}

/** A direction held for less than this is held this long: a tap on an arrow is a nudge the eye can follow, not a frame that never comes. */
export const MIN_HOLD_MS = 140

interface Inner {
  focused: boolean
  full: boolean
  calls: Pick<MapNavOptions, 'onZoom' | 'onFull' | 'onHeld'>
}

/**
 * The map's keyboard and focus: arrows and W A S D held move it, + and - zoom, F asks for the full screen (rules in `mapKey`). It keeps
 * the arrows that are held in one mutable object that the camera reads, so a key press never renders anything. The flags are cleared when
 * the window loses the focus, or a key released elsewhere would leave the map drifting.
 */
export function useMapNav({ full, onZoom, onFull, onHeld }: MapNavOptions): MapNavHandle {
  // one object for the life of the map: the handlers inside it read the latest options from `inner`, which an effect keeps current
  const [made] = useState(() => {
    const nav: MapNav = { keys: { left: false, right: false, up: false, down: false }, turn: { left: false, right: false, up: false, down: false }, wheel: false }
    const turning = nav.turn as NonNullable<MapNav['turn']>
    const inner: Inner = { focused: false, full, calls: { onZoom, onFull, onHeld } }
    const since: Record<Dir, number> = { left: 0, right: 0, up: 0, down: 0 }
    const timers: Partial<Record<Dir, ReturnType<typeof setTimeout>>> = {}
    const turnSince: Record<Dir, number> = { left: 0, right: 0, up: 0, down: 0 }
    const turnTimers: Partial<Record<Dir, ReturnType<typeof setTimeout>>> = {}
    const releaseTurns = () => {
      for (const d of ['left', 'right', 'up', 'down'] as const) {
        clearTimeout(turnTimers[d])
        turning[d] = false
      }
    }
    const release = () => {
      for (const d of ['left', 'right', 'up', 'down'] as const) {
        clearTimeout(timers[d])
        nav.keys[d] = false
      }
      releaseTurns()
    }
    /** A turn goes down or up, with the same minimum hold as a move: a tap is a small turn the eye can follow. */
    const setTurn = (dir: Dir, on: boolean) => {
      if (on) {
        clearTimeout(turnTimers[dir])
        if (!turning[dir]) {
          turnSince[dir] = performance.now()
          turning[dir] = true
        }
        return
      }
      if (!turning[dir]) return
      const wait = MIN_HOLD_MS - (performance.now() - turnSince[dir])
      if (wait <= 0) turning[dir] = false
      else turnTimers[dir] = setTimeout(() => { turning[dir] = false }, wait)
    }
    /** One direction goes down or up; going up waits out the minimum hold. */
    const set = (dir: Dir, on: boolean) => {
      if (on) {
        clearTimeout(timers[dir])
        if (!nav.keys[dir]) {
          since[dir] = performance.now()
          nav.keys[dir] = true
          inner.calls.onHeld?.()
        }
        return
      }
      if (!nav.keys[dir]) return
      const wait = MIN_HOLD_MS - (performance.now() - since[dir])
      if (wait <= 0) nav.keys[dir] = false
      else timers[dir] = setTimeout(() => { nav.keys[dir] = false }, wait)
    }
    const handle: MapNavHandle = {
      nav,
      press: set,
      turn: setTurn,
      focusProps: {
        onFocusCapture() {
          inner.focused = true
          nav.wheel = true
        },
        onBlurCapture(e) {
          if (e.currentTarget.contains(e.relatedTarget as Node | null)) return
          inner.focused = false
          nav.wheel = inner.full
          release()
        },
      },
    }
    // the page tells the handlers what it now means by zoom, full screen and held (a method, so no state value is modified from outside)
    const sync = (calls: Inner['calls'], isFull: boolean) => {
      inner.calls = calls
      inner.full = isFull
      nav.wheel = inner.focused || isFull
    }
    return { handle, inner, release, releaseTurns, sync, set, setTurn }
  })
  const { handle, inner, release, releaseTurns, sync, set, setTurn } = made

  useEffect(() => {
    sync({ onZoom, onFull, onHeld }, full)
  })

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const action = mapKey(e, { target: e.target as HTMLElement | null, full: inner.full, focused: inner.focused })
      if (!action) return
      e.preventDefault()
      if (action.kind === 'pan') set(action.dir, true)
      else if (action.kind === 'turn') setTurn(action.dir, true)
      else if (action.kind === 'zoom') inner.calls.onZoom(action.dir)
      else if (!e.repeat) inner.calls.onFull()
    }
    const up = (e: KeyboardEvent) => {
      // shift let go: the arrows held go back to moving, so no turn is left running
      if (e.key === 'Shift') {
        releaseTurns()
        return
      }
      const dir = panDirOf(e.key)
      if (dir) set(dir, false)
      const turn = turnDirOf(e.key)
      if (turn) setTurn(turn, false)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', release)
      release()
    }
  }, [inner, release, releaseTurns, set, setTurn])

  return handle
}
