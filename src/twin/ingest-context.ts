import { SupabaseSink } from '../domain/ingest/supabase-sink'
import { MemorySink, type EventSink } from '../domain/ingest/sink'
import { RateLimiter } from '../domain/ingest/producers'
import { remoteConfigFromEnv } from '../domain/remote-store'

const SINK = Symbol.for('scena.ingest.sink')
const LIMITER = Symbol.for('scena.ingest.limiter')
type G = typeof globalThis & { [SINK]?: EventSink; [LIMITER]?: RateLimiter }

/**
 * Where events are kept: Supabase (`supabase/scena_events.sql`) when the store is, otherwise memory (development and tests, one process,
 * nothing durable). One per server process, kept on globalThis so dev reloads and route bundles share it.
 */
export function getEventSink(): EventSink {
  const g = globalThis as G
  if (g[SINK]) return g[SINK]
  const config = remoteConfigFromEnv(process.env)
  g[SINK] = config ? new SupabaseSink(config) : new MemorySink()
  return g[SINK]
}

/** For tests: use this sink, or forget the current one (null). */
export function setEventSink(sink: EventSink | null): void {
  const g = globalThis as G
  if (sink) g[SINK] = sink
  else delete g[SINK]
}

/** The per-producer rate limits of this process. A limit per instance, not per deployment: see the README. */
export function getRateLimiter(): RateLimiter {
  const g = globalThis as G
  g[LIMITER] ??= new RateLimiter()
  return g[LIMITER]
}
