import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { isSnapshot, type Snapshot } from '../snapshot'

/** How many copies are kept: the newest three. */
export const KEEP_BACKUPS = 3

export interface BackupMeta {
  /** Sorts by time: the instant the copy was made, as `YYYYMMDDTHHMMSSmmmZ`, then a counter when two share a millisecond. */
  id: string
  at: string
  /** `owner`: only the password session may reset. Never a name or an address. */
  by: string
  /** What came before the copy: always a reset. */
  reason: 'reset'
  bytes: number
  /** How many records and journal lines the copy holds, so the confirmation can say what it will bring back. */
  records: number
  journal: number
}

export interface Backup {
  meta: BackupMeta
  snapshot: Snapshot
}

/** Where the copies are kept. The three stores (memory, file, remote) keep the same promises: the newest `KEEP_BACKUPS`, newest first. */
export interface BackupStore {
  /** Keeps the copy and drops the ones beyond the newest three. Rejects when the copy could not be kept: the caller then must not reset. */
  save(snapshot: Snapshot, by: string, now: Date): Promise<BackupMeta>
  list(): Promise<BackupMeta[]>
  latest(): Promise<Backup | null>
}

export const idOf = (now: Date, n = 0): string => `${now.toISOString().replace(/[-:.]/g, '')}${n === 0 ? '' : `-${n}`}`

export function describe(snapshot: Snapshot, by: string, now: Date, id: string, bytes: number): BackupMeta {
  let records = 0
  for (const entries of Object.values(snapshot.collections)) records += entries.length
  return { id, at: now.toISOString(), by, reason: 'reset', bytes, records, journal: snapshot.journal.length }
}

/** Newest first, whatever order they came in. */
export const newest = <T extends { meta?: BackupMeta; id?: string }>(items: T[]): T[] => [...items].sort((a, b) => ((b.meta?.id ?? b.id) ?? '').localeCompare((a.meta?.id ?? a.id) ?? ''))

/** Copies in memory, for a server that keeps nothing on disk (a test, the e2e run, a laptop started with SCENA_PERSIST=0). */
export class MemoryBackups implements BackupStore {
  private readonly items: Backup[] = []

  async save(snapshot: Snapshot, by: string, now: Date): Promise<BackupMeta> {
    const json = JSON.stringify(snapshot)
    let n = 0
    while (this.items.some((b) => b.meta.id === idOf(now, n))) n++
    const meta = describe(snapshot, by, now, idOf(now, n), json.length)
    this.items.push({ meta, snapshot: JSON.parse(json) as Snapshot })
    this.items.sort((a, b) => a.meta.id.localeCompare(b.meta.id))
    while (this.items.length > KEEP_BACKUPS) this.items.shift()
    return { ...meta }
  }

  async list(): Promise<BackupMeta[]> {
    return newest(this.items).map((b) => ({ ...b.meta }))
  }

  async latest(): Promise<Backup | null> {
    return structuredClone(newest(this.items)[0] ?? null)
  }
}

/** Copies as files next to the store file: `backup-<id>.json`, each holding its own description and the snapshot. */
export class FileBackups implements BackupStore {
  constructor(private readonly dir: string) {}

  private files(): string[] {
    try {
      return readdirSync(this.dir).filter((f) => /^backup-[0-9TZ-]+\.json$/.test(f)).sort()
    } catch {
      return []
    }
  }

  async save(snapshot: Snapshot, by: string, now: Date): Promise<BackupMeta> {
    mkdirSync(this.dir, { recursive: true })
    const json = JSON.stringify(snapshot)
    let n = 0
    while (this.files().includes(`backup-${idOf(now, n)}.json`)) n++
    const meta = describe(snapshot, by, now, idOf(now, n), json.length)
    const path = join(this.dir, `backup-${meta.id}.json`)
    writeFileSync(`${path}.tmp`, JSON.stringify({ meta, snapshot }))
    renameSync(`${path}.tmp`, path)
    for (const old of this.files().slice(0, -KEEP_BACKUPS)) rmSync(join(this.dir, old), { force: true })
    return meta
  }

  private read(file: string): Backup | null {
    try {
      const parsed = JSON.parse(readFileSync(join(this.dir, file), 'utf8')) as { meta?: BackupMeta; snapshot?: unknown }
      return parsed.meta && isSnapshot(parsed.snapshot) ? { meta: parsed.meta, snapshot: parsed.snapshot } : null
    } catch {
      return null
    }
  }

  async list(): Promise<BackupMeta[]> {
    return this.files()
      .map((f) => this.read(f)?.meta)
      .filter((m): m is BackupMeta => !!m)
      .reverse()
  }

  async latest(): Promise<Backup | null> {
    for (const f of this.files().reverse()) {
      const b = this.read(f)
      if (b) return b
    }
    return null
  }
}
