'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Opening } from '../../../domain/prezentare/opening'

export const endpoint = '/api/prezentare/live'
type Result = { show: Opening; now: number; connected: boolean }
export type Shot = { blob: Blob; engine: string }
export async function post<T>(action: string, headers: Record<string, string>, body?: Blob): Promise<T> {
  const response = await fetch(endpoint, { method: 'POST', headers: { ...headers, 'x-orbit-action': action }, body, signal: AbortSignal.timeout(25000) })
  const value = await response.json()
  if (!response.ok) throw Error(value.error || 'Comandă nereușită.')
  return value
}

/**
 * The phone and the screen read the same presentation from the server, a little more than once a second each. Neither pairs with the other: both are
 * the owner's browsers, and each says which of the two it is. One poll that fails is not „offline”: only two in a row are.
 */
export function useScreen(tv: boolean) {
  const [error, setError] = useState('')
  const [online, setOnline] = useState(false)
  const [busy, setBusy] = useState(false)
  const [state, setState] = useState<Result>()
  const pending = useRef(false)
  const counter = useRef(0)
  const role = tv ? 'tv' : 'phone'
  useEffect(() => {
    let disposed = false
    let timer: ReturnType<typeof setTimeout>
    let misses = 0
    let tick = 0
    const poll = async () => {
      const start = counter.current
      try {
        // every third question also asks the provider where the clip is (the server does it only while one is in the making)
        const headers: Record<string, string> = { 'x-orbit-role': role }
        if (tick++ % 3 === 0) headers['x-orbit-check'] = '1'
        const response = await fetch(endpoint, { headers, cache: 'no-store', signal: AbortSignal.timeout(8000) })
        const value = await response.json()
        if (disposed) return
        if (!response.ok) {
          if (response.status === 403 || response.status === 503) { setOnline(false); setError(value.error); return }
          if (++misses > 1) setOnline(false)
        } else {
          misses = 0
          setOnline(true)
          if (start === counter.current && !pending.current) setState(value)
        }
      } catch { if (!disposed && ++misses > 1) setOnline(false) }
      if (!disposed) timer = setTimeout(poll, tv ? 600 : 800)
    }
    void poll()
    return () => { disposed = true; clearTimeout(timer) }
  }, [role, tv])
  const s = state?.show
  const run = s?.run
  const rev = s?.rev
  const send = useCallback(async (action: string, shot?: Shot, status?: string) => {
    if (!run || (pending.current && !tv)) return
    pending.current = true
    const seq = ++counter.current
    setBusy(true)
    setError('')
    try {
      const headers: Record<string,string> = { 'x-orbit-role': role, 'x-orbit-run': run, 'x-orbit-rev': String(rev) }
      if (shot) Object.assign(headers, { 'x-orbit-consent': 'yes', 'x-orbit-engine': shot.engine })
      if (status) headers['x-orbit-status'] = status
      const value = await post<Result>(action, headers, shot?.blob)
      if (counter.current === seq) { setState(value); setOnline(true) }
    } catch (e) { setError(e instanceof Error ? e.message : 'Verifică legătura cu ecranul.') }
    finally {
      if (counter.current === seq) { pending.current = false; setBusy(false); counter.current++ }
    }
  }, [run, rev, role, tv])
  return { s, error, now: state?.now || 0, connected: online, online, busy, send }
}

/** The clip to play: the provider's own address when it hosts it, otherwise the file this computer rendered, fetched once. */
export function useFilm(run?: string, hosted?: string) {
  const [film, setFilm] = useState({ url: '', run: '' })
  const [failed, setFailed] = useState('')
  useEffect(() => {
    if (!run || hosted) return
    let url = ''
    const abort = new AbortController()
    async function download() {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const response = await fetch(endpoint + '?video=' + run, { signal: AbortSignal.any([abort.signal, AbortSignal.timeout(25000)]) })
          if (!response.ok) throw Error()
          const blob = await response.blob()
          if (abort.signal.aborted) return
          url = URL.createObjectURL(blob)
          setFilm({ url, run: run! })
          return
        } catch { if (abort.signal.aborted) return }
      }
      setFailed(run!)
    }
    void download()
    return () => { abort.abort(); if (url) URL.revokeObjectURL(url) }
  }, [run, hosted])
  return { url: !run ? '' : hosted || (run === film.run ? film.url : ''), failed: failed === run }
}
