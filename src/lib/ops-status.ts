import { ingestConfig } from '../domain/ingest/config'
import type { BackupMeta } from '../domain/ops/backup'
import { qmLangOf, qmLangRecord, switchRecord } from '../domain/ops/switches'
import { SWITCH_IDS, type QmLang, type SwitchId } from '../domain/ops/types'
import { archiveOf } from '../domain/journal-archive'
import { clockText, minuteOfDay } from '../domain/control/curves'
import { controlClock, controlState } from '../domain/control/state'
import { snapshotOf } from '../domain/snapshot'
import type { Store } from '../domain/store'
import { wallClockOf } from '../domain/time'
import { modelCallsLastHour, runtime, type ErrorClass, type ServiceHealth, type ServiceId } from './ops-runtime'

export type Level = 'ok' | 'amber' | 'red'

export interface SwitchView {
  id: SwitchId
  on: boolean
  /** Who flipped it last (`owner`) and when; null when nobody ever did. */
  by: string | null
  at: string | null
}

/**
 * What the status page shows. Nothing secret and nothing about a person: whether a key is set (never its value), classes of error (never their text),
 * counts and times, and `owner` as the only name there is.
 */
export interface OpsStatus {
  generated_at: string
  level: Level
  store: {
    backend: 'supabase' | 'file' | 'memory'
    row: string
    size_bytes: number
    version: number | null
    records: number
    /** Every event of the journal: the ones in the row and the older ones kept in the archive table. */
    journal: number
    /** The older events kept outside the row, and how the table that holds them is doing: `idle` (nothing moved yet), `ok`, or `fallback` (it does not answer; the journal stays in the row and nothing is lost). */
    journal_archive: { archived: number; state: 'idle' | 'ok' | 'fallback'; last_fail_at: string | null; error_class: ErrorClass | null }
    last_write_at: string | null
    health: { ok: boolean; ms: number }
  }
  keys: { anthropic: boolean; elevenlabs: boolean; heygen: boolean; runpod: boolean }
  services: Record<ServiceId, ServiceHealth & { configured: boolean }>
  model: { calls_last_hour: { total: number; failed: number; fallback: number } }
  emitter: { running: boolean; last_tick_at: string | null; sent_total: number; failing: boolean }
  switches: SwitchView[]
  /**
   * The clock the Live screens follow (`controlClock`) next to the wall clock in Bucharest, both as `HH:MM`. With the real clock (`offset_min` 0, not paused) the screens read
   * the UTC hour as the wall clock, so they are `behind_min` (120 in winter, 180 in summer) behind Bucharest; `offset_min` is the demo clock's shift, `paused` the switch.
   */
  clock: { shown: string; bucharest: string; offset_min: number; paused: boolean; behind_min: number }
  /** The language QM answers and speaks in, and who chose it and when (null while it is the default). */
  qm_lang: { value: QmLang; by: string | null; at: string | null }
  backups: Pick<BackupMeta, 'at' | 'by' | 'records' | 'journal' | 'bytes'>[]
  instance: { started_at: string; switches_read_at: string | null }
}

/** A service is failing when its last failure is newer than its last success and not older than this. */
export const FAILING_WINDOW_MS = 15 * 60_000

export function failing(h: ServiceHealth, nowMs: number): boolean {
  if (!h.last_fail_at) return false
  const fail = Date.parse(h.last_fail_at)
  if (nowMs - fail > FAILING_WINDOW_MS) return false
  return !h.last_ok_at || Date.parse(h.last_ok_at) < fail
}

/**
 * The colour of the small indicator in the header of Event Control. Red: the store cannot be reached, or the stage is read-only. Amber: any other switch is on,
 * or a service the stage uses is failing right now. Otherwise ok.
 */
export function levelOf(input: { switches: Record<SwitchId, boolean>; storeFailing: boolean; storeHealthy: boolean; others: boolean[] }): Level {
  if (!input.storeHealthy || input.storeFailing || input.switches.read_only) return 'red'
  if (SWITCH_IDS.some((id) => input.switches[id]) || input.others.some(Boolean)) return 'amber'
  return 'ok'
}

export interface StatusInput {
  store: Store
  backend: 'supabase' | 'file' | 'memory'
  row: string
  version: number | null
  health: { ok: boolean; ms: number }
  keys: { anthropic: boolean; elevenlabs: boolean; heygen?: boolean; runpod?: boolean }
  backups: BackupMeta[]
  now: Date
}

/** The whole payload, from a store that was just read and the numbers this instance keeps. */
export function buildStatus(i: StatusInput): OpsStatus {
  const rt = runtime()
  const nowMs = i.now.getTime()
  const snapshot = snapshotOf(i.store)
  const switches = SWITCH_IDS.map((id): SwitchView => {
    const r = switchRecord(i.store, id)
    return { id, on: r?.on === true, by: r?.by ?? null, at: r?.at ?? null }
  })
  const flags = Object.fromEntries(switches.map((s) => [s.id, s.on])) as Record<SwitchId, boolean>
  const emitter = ingestConfig(i.store).emitter
  const services = {
    store: { ...rt.services.store, configured: true },
    heygen: { ...rt.services.heygen, configured: !!i.keys.heygen },
    runpod: { ...rt.services.runpod, configured: !!i.keys.runpod },
    anthropic: { ...rt.services.anthropic, configured: i.keys.anthropic },
    elevenlabs: { ...rt.services.elevenlabs, configured: i.keys.elevenlabs },
  }
  const level = levelOf({
    switches: flags,
    storeHealthy: i.health.ok,
    storeFailing: failing(rt.services.store, nowMs),
    others: [services.heygen.configured && failing(services.heygen, nowMs), services.runpod.configured && failing(services.runpod, nowMs), i.keys.anthropic && failing(rt.services.anthropic, nowMs), i.keys.elevenlabs && failing(rt.services.elevenlabs, nowMs), emitter.running && emitter.last_error !== null, i.backend === 'supabase' && failing(rt.journal, nowMs)],
  })
  const shown = controlClock(i.store, i.now)
  const wall = wallClockOf(i.now)
  const archived = archiveOf(i.store).archived
  const journalState = i.backend === 'supabase' && failing(rt.journal, nowMs) ? 'fallback' : archived > 0 || rt.journal.last_ok_at ? 'ok' : 'idle'
  return {
    generated_at: i.now.toISOString(),
    level,
    store: {
      backend: i.backend,
      row: i.row,
      size_bytes: JSON.stringify(snapshot).length,
      version: i.version,
      records: Object.values(snapshot.collections).reduce((n, e) => n + e.length, 0),
      journal: snapshot.journal.length + archived,
      journal_archive: { archived, state: journalState, last_fail_at: rt.journal.last_fail_at, error_class: rt.journal.error_class },
      last_write_at: rt.last_write_at,
      health: i.health,
    },
    keys: { ...i.keys, heygen: !!i.keys.heygen, runpod: !!i.keys.runpod },
    services,
    model: { calls_last_hour: modelCallsLastHour(nowMs) },
    emitter: { running: emitter.running, last_tick_at: emitter.last_tick_at, sent_total: emitter.sent_total, failing: emitter.last_error !== null },
    switches,
    clock: { shown: clockText(minuteOfDay(shown)), bucharest: clockText(minuteOfDay(wall)), offset_min: controlState(i.store).clock_offset_min, paused: flags.clock_paused, behind_min: Math.round((wall.getTime() - i.now.getTime()) / 60_000) },
    qm_lang: { value: qmLangOf(i.store), by: qmLangRecord(i.store)?.by ?? null, at: qmLangRecord(i.store)?.at ?? null },
    backups: i.backups.map((b) => ({ at: b.at, by: b.by, records: b.records, journal: b.journal, bytes: b.bytes })),
    instance: { started_at: rt.started_at, switches_read_at: rt.flags_at },
  }
}

/** Just the colour and what is behind it, for the indicator, from what this instance already knows: no store read, no request to any service. */
export function briefLevel(now: Date = new Date()): { level: Level; reasons: string[] } {
  const rt = runtime()
  const nowMs = now.getTime()
  const reasons: string[] = []
  for (const id of SWITCH_IDS) if (rt.flags[id]) reasons.push(`switch:${id}`)
  for (const id of ['store', 'anthropic', 'elevenlabs', 'heygen', 'runpod'] as const) if (failing(rt.services[id], nowMs)) reasons.push(`failing:${id}`)
  if (failing(rt.journal, nowMs)) reasons.push('failing:journal')
  const level = levelOf({ switches: rt.flags, storeHealthy: true, storeFailing: reasons.includes('failing:store'), others: [reasons.includes('failing:heygen'), reasons.includes('failing:runpod'), reasons.includes('failing:anthropic'), reasons.includes('failing:elevenlabs'), reasons.includes('failing:journal')] })
  return { level, reasons }
}

export type { ErrorClass }
