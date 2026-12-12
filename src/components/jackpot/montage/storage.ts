/**
 * The files a person made live on their own device: a small database of the browser keeps each one under a key (a draft's, then the clip's id).
 * Nothing here reaches a server; the store of the app has only the facts of the file. Every call can fail (a private window, blocked site data),
 * and the page works without it: it then says that the file is not on this device.
 */
const DB = 'scena-jackpot-files'
const STORE = 'files'

export interface LocalFile {
  blob: Blob
  name: string
  container: 'mp4' | 'webm'
}

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    try {
      const req = indexedDB.open(DB, 1)
      req.onupgradeneeded = () => req.result.createObjectStore(STORE)
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => reject(req.error)
    } catch (e) {
      reject(e)
    }
  })
}

const run = async <T>(mode: IDBTransactionMode, job: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
  const db = await open()
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode)
    const req = job(tx.objectStore(STORE))
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
    tx.oncomplete = () => db.close()
  })
}

export async function saveLocal(key: string, file: LocalFile): Promise<boolean> {
  try {
    await run('readwrite', (s) => s.put(file, key))
    return true
  } catch {
    return false
  }
}

export async function loadLocal(key: string): Promise<LocalFile | null> {
  try {
    return ((await run('readonly', (s) => s.get(key))) as LocalFile | undefined) ?? null
  } catch {
    return null
  }
}

export async function dropLocal(key: string): Promise<void> {
  try {
    await run('readwrite', (s) => s.delete(key))
  } catch {
    // nothing to do
  }
}
