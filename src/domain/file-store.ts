import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { isSnapshot, restoreSnapshot, takeSnapshot } from './snapshot'
import { buildStore, type Store } from './store'

/**
 * The memory store plus a JSON snapshot on disk, read at start and rewritten after the changes. The file is written once at the end of the tick that changed it
 * (a microtask), not after every entry: an action that sets fifty entries wrote the whole file fifty times, and the file is the one of the laptop's plan B.
 */
export function createFileStore(path: string): Store {
  let loading = true
  let scheduled = false
  const write = () => {
    scheduled = false
    mkdirSync(dirname(path), { recursive: true })
    const tmp = `${path}.tmp`
    writeFileSync(tmp, JSON.stringify(takeSnapshot(built)))
    renameSync(tmp, path)
  }
  const save = () => {
    if (loading || scheduled) return
    scheduled = true
    queueMicrotask(write)
  }
  const built = buildStore(save)

  try {
    const parsed: unknown = JSON.parse(readFileSync(path, 'utf8'))
    if (isSnapshot(parsed)) restoreSnapshot(built, parsed)
  } catch {
    // missing or corrupt file: start empty
  }
  loading = false
  return built.store
}
