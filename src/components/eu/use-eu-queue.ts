'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { accept, arrived, fetchEu, refuse, report } from '../../lib/eu-client'
import { begin, cancel as cancelIn, enqueue, newAction, next, outcomeOf, parse, resend as resendIn, restore, ripen, serialize, settle, storageKey, type NewAction, type Outcome, type QueuedAction } from '../../lib/eu-queue'

/** How a tap ended for the screen that made it: the server's answer, or `queued` (kept on the phone, not arrived), or `full` (not kept). */
export type Submitted = Outcome | { type: 'queued' } | { type: 'full' }

/** An action that reached the server later, by itself: said once on screen, then gone. */
export interface Notice {
  id: string
  type: 'delivered' | 'already'
  action: QueuedAction
}

export interface EuQueue {
  items: QueuedAction[]
  notices: Notice[]
  /** Sends an action now if the signal allows, otherwise keeps it. It is on the phone's storage before anything is sent. */
  submit(input: NewAction): Promise<Submitted>
  /** Takes out an action that waits, stopped or was refused. */
  cancel(id: string): void
  /** Sends a stopped report again, because the person said so. */
  resend(id: string): void
  /** Tries the waiting actions, in order. Called when the connection is known to work again. */
  flush(): void
}

/** The client's words for an arrival that no longer has a request to arrive at; the strip says them in the page's language. */
export const NOT_WALKING_NOW = 'NOT_WALKING_NOW'
const NOTICE_MS = 10_000

const makeId = (): string => (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `a-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`)
const offline = (): boolean => typeof navigator !== 'undefined' && navigator.onLine === false

/** Only one tab of this phone sends from the queue at a time; a tab that finds another one sending leaves it to that one. */
async function withLock(name: string, job: () => Promise<void>): Promise<void> {
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined
  if (!locks) return job()
  await locks.request(name, { ifAvailable: true }, async (lock) => {
    if (lock) await job()
  })
}

/** One attempt of one action. An arrival has no id on the server (it acts on the request the post walks on now), so it is sent only while that is still the request it was tapped for. */
async function send(a: QueuedAction): Promise<Outcome> {
  const v = a.vars
  if (a.kind === 'arrive') {
    const view = await fetchEu()
    if (!view) return { type: 'network', left: false }
    const going = view.now.going
    if (going?.id === v.id && view.now.kind === 'ajuns') return { type: 'already' }
    if (going?.id !== v.id || view.now.kind !== 'drum') return { type: 'refused', error: NOT_WALKING_NOW }
    const done = await arrived()
    const arrivedNow = !done.ok && !done.network && done.code === 'NOT_WALKING' ? (await fetchEu())?.now.kind === 'ajuns' : false
    return outcomeOf(a, done, arrivedNow)
  }
  if (a.kind === 'accept') return outcomeOf(a, await accept(String(v.id)))
  if (a.kind === 'refuse') return outcomeOf(a, await refuse(String(v.id), String(v.reason ?? ''), String(v.text ?? '')))
  return outcomeOf(a, await report({ kind: String(v.kind), placeId: v.placeId === null ? null : String(v.placeId), severity: Number(v.severity), note: String(v.note ?? '') }))
}

/**
 * The queue of the phone page: in `localStorage` under the post's own key (in memory when the phone refuses storage), sent in order, one at a
 * time, by one tab. Nothing here ever says an action is done: an action leaves the queue only on the server's answer.
 */
export function useEuQueue(postId: string, onServerChange: () => void): EuQueue {
  const key = storageKey(postId)
  const [items, setItems] = useState<QueuedAction[]>([])
  const [notices, setNotices] = useState<Notice[]>([])
  const mem = useRef<QueuedAction[]>([])
  const waiters = useRef(new Map<string, (o: Submitted) => void>())
  const running = useRef(false)
  const again = useRef(false)
  const changed = useRef(onServerChange)
  useEffect(() => {
    changed.current = onServerChange
  }, [onServerChange])

  const load = useCallback((): QueuedAction[] => {
    try {
      const raw = window.localStorage.getItem(key)
      if (raw !== null) return parse(raw)
    } catch {
      // storage refused: the queue lives in memory for as long as the page is open
    }
    return mem.current
  }, [key])

  const save = useCallback(
    (queue: QueuedAction[]): void => {
      mem.current = queue
      try {
        if (queue.length === 0) window.localStorage.removeItem(key)
        else window.localStorage.setItem(key, serialize(queue))
      } catch {
        // kept in memory
      }
      setItems(queue)
    },
    [key],
  )

  const flush = useCallback(async (): Promise<void> => {
    if (running.current) {
      again.current = true
      return
    }
    running.current = true
    try {
      do {
        again.current = false
        if (load().length === 0) continue
        await withLock(`scena-eu-queue:${key}`, async () => {
          // this tab is not sending (the guard above) and no other tab is (the lock): a request left out by a page that went away may have arrived
          save(restore(load(), Date.now()))
          for (;;) {
            const queue = ripen(load(), Date.now())
            const a = next(queue)
            if (!a || offline()) {
              save(queue)
              return
            }
            save(begin(queue, a.id, Date.now()))
            const outcome = await send(a)
            const waiter = waiters.current.get(a.id)
            waiters.current.delete(a.id)
            const after = settle(load(), a.id, outcome, Date.now())
            // a refusal goes to the screen that asked, which says it in place; with nobody waiting it stays in the list
            save(outcome.type === 'refused' && waiter ? after.filter((x) => x.id !== a.id) : after)
            if (waiter) waiter(outcome.type === 'network' ? { type: 'queued' } : outcome)
            else if (outcome.type === 'delivered' || outcome.type === 'already') setNotices((list) => [...list, { id: a.id, type: outcome.type, action: a }].slice(-3))
            if (outcome.type === 'network') return
            changed.current()
          }
        })
      } while (again.current)
    } finally {
      running.current = false
      // whoever still waits was not sent: the action is kept
      for (const waiter of waiters.current.values()) waiter({ type: 'queued' })
      waiters.current.clear()
    }
  }, [key, load, save])

  const submit = useCallback(
    (input: NewAction): Promise<Submitted> => {
      const a = newAction(input, makeId(), Date.now())
      const r = enqueue(load(), a)
      if (!r.added) return Promise.resolve(r.why === 'full' ? { type: 'full' } : { type: 'queued' })
      save(r.queue)
      return new Promise<Submitted>((resolve) => {
        waiters.current.set(a.id, resolve)
        void flush()
      })
    },
    [flush, load, save],
  )

  const cancel = useCallback((id: string) => save(cancelIn(load(), id)), [load, save])
  const resend = useCallback(
    (id: string) => {
      save(resendIn(load(), id))
      void flush()
    },
    [flush, load, save],
  )

  useEffect(() => {
    const onOnline = () => void flush()
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) setItems(parse(e.newValue))
    }
    window.addEventListener('online', onOnline)
    window.addEventListener('storage', onStorage)
    // what an earlier visit left behind is shown at once and tried
    void flush()
    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('storage', onStorage)
    }
  }, [flush, key])

  useEffect(() => {
    if (notices.length === 0) return
    const first = notices[0].id
    const timer = setTimeout(() => setNotices((list) => list.filter((n) => n.id !== first)), NOTICE_MS)
    return () => clearTimeout(timer)
  }, [notices])

  const flushNow = useCallback(() => void flush(), [flush])
  return { items, notices, submit, cancel, resend, flush: flushNow }
}
