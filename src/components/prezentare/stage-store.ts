'use client'

import { useSyncExternalStore } from 'react'

/**
 * What makes a browser „the stage screen”, and what it has already done. All of it lives in this browser's local storage: the mark (set on /prezentare/ecran),
 * the state it applied last and the sentence it gave QM last, so a reload neither moves the screen again nor asks QM the same thing twice. Nothing here makes a
 * request.
 */
const STAGE_KEY = 'scena.stage'
const APPLIED_KEY = 'scena.stage.applied'
const SAID_KEY = 'scena.stage.said'
const MAP_KEY = 'scena.stage.map'
const EVENT = 'scena-stage-changed'

/** Kept here too, for a browser that blocks storage: the mark then lasts until the page is reloaded. */
const memory = new Map<string, string>()
const read = (key: string): string | null => {
  try {
    return window.localStorage.getItem(key) ?? memory.get(key) ?? null
  } catch {
    return memory.get(key) ?? null
  }
}
const write = (key: string, value: string | null): void => {
  if (value === null) memory.delete(key)
  else memory.set(key, value)
  try {
    if (value === null) window.localStorage.removeItem(key)
    else window.localStorage.setItem(key, value)
  } catch {
    /* storage is blocked: the memory copy stands */
  }
}

const subscribe = (cb: () => void): (() => void) => {
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}
const isStage = (): boolean => read(STAGE_KEY) === '1'

/** Whether this browser is the stage screen. False on the server and until the browser has been asked. */
export const useIsStage = (): boolean => useSyncExternalStore(subscribe, isStage, () => false)

/** Marks this browser as the stage screen (or stops it). Starting forgets what an earlier run applied, so the screen goes straight to where the pitch is now. */
export function setStage(on: boolean): void {
  write(STAGE_KEY, on ? '1' : null)
  write(APPLIED_KEY, null)
  write(SAID_KEY, null)
  write(MAP_KEY, null)
  offered = null
  offeredMap = null
  window.dispatchEvent(new Event(EVENT))
  emit()
}

export const appliedToken = (): string | null => read(APPLIED_KEY)
export const setAppliedToken = (token: string): void => write(APPLIED_KEY, token)
/** The sentence given to QM last; null when this screen has not looked yet (the sentence it finds then is old news and is not submitted). */
export const saidToken = (): string | null => read(SAID_KEY)
export const setSaidToken = (token: string): void => write(SAID_KEY, token)

/** A sentence the remote relayed, waiting for QM's window to take it. */
export interface OfferedSay {
  token: string
  text: string
}
let offered: OfferedSay | null = null
const listeners = new Set<() => void>()
const emit = (): void => listeners.forEach((l) => l())

/** The stage follower hands QM a sentence. The same one offered again changes nothing. */
export function offerSay(say: OfferedSay): void {
  if (offered?.token === say.token) return
  offered = say
  emit()
}

/**
 * QM's side: `take` is called with every sentence offered from now on, and with the one already waiting (QM's window can mount after the sentence arrived:
 * the 3D room takes a moment). Each sentence reaches one taker once and is remembered as said, so nothing submits it again. Returns the way to stop listening.
 */
export function onOfferedSay(take: (text: string) => void): () => void {
  const deliver = (): void => {
    const say = offered
    if (!say) return
    offered = null
    setSaidToken(say.token)
    take(say.text)
  }
  listeners.add(deliver)
  queueMicrotask(deliver)
  return () => void listeners.delete(deliver)
}

/** The map command applied last; null when this screen has not looked yet (the command it finds then is old news and is not applied). */
export const mapToken = (): string | null => read(MAP_KEY)
export const setMapToken = (token: string): void => write(MAP_KEY, token)

/** A command for the 3D map, waiting for the map to take it (the map can mount after it arrived: the stage was elsewhere and went to Event Control). */
export interface OfferedMap {
  token: string
  cmd: string
}
let offeredMap: OfferedMap | null = null
const mapListeners = new Set<() => void>()

export function offerMap(m: OfferedMap): void {
  if (offeredMap?.token === m.token) return
  offeredMap = m
  mapListeners.forEach((l) => l())
}

/** The map's side, like `onOfferedSay`: each command reaches one taker once and is remembered as applied. */
export function onOfferedMap(take: (cmd: string) => void): () => void {
  const deliver = (): void => {
    const m = offeredMap
    if (!m) return
    offeredMap = null
    setMapToken(m.token)
    take(m.cmd)
  }
  mapListeners.add(deliver)
  queueMicrotask(deliver)
  return () => void mapListeners.delete(deliver)
}

/** Raised on the stage screen when the remote moved the address of the page it is already on: the page reads its view from the address, without loading again. */
export const STAGE_VIEW_EVENT = 'scena-stage-view'
