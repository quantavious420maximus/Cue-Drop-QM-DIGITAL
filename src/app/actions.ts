'use server'

import { revalidatePath } from 'next/cache'
import type { BackupMeta } from '../domain/ops/backup'
import { append, journalSize } from '../domain/journal'
import { confirmReset, performReset, previewReset, type ResetPreview } from '../domain/reset'
import { restoreInto, snapshotOf } from '../domain/snapshot'
import { translate, type Key } from '../lib/i18n'
import { getLang } from '../lib/i18n/server'
import { refuseUnlessOwner } from '../lib/session'
import { getBackups } from '../twin/context'
import { readStore, withStore } from '../twin/request'

export type ResetState = { tone: 'ok' | 'error'; message: string } | null
export type ResetListState = { ok: true; preview: ResetPreview } | { ok: false; message: string }
export type RestoreListState = { ok: true; backup: BackupMeta | null; now: { records: number; journal: number } } | { ok: false; message: string }

/** Only the password session may reset or bring back: a code on the projector must not be enough to erase the stage. The journal names it `owner`. */
const OWNER = 'owner'

/** Step one of „Pornește de la zero”: the list of what it would erase and keep, for the data as it is now. Reads only; nothing is reset. */
export async function previewResetAction(): Promise<ResetListState> {
  const lang = await getLang()
  const refused = await refuseUnlessOwner()
  if (refused) return { ok: false, message: translate(lang, 'rs.refused') }
  return withStore((store) => ({ ok: true as const, preview: previewReset(store, new Date()) }))
}

const MESSAGES: Record<'NOT_CONFIRMED' | 'STALE', Key> = { NOT_CONFIRMED: 'rs.notConfirmed', STALE: 'rs.stale' }

/**
 * Step two: the reset itself, for the list the person saw (its digest). If the data changed since, nothing is reset. Before anything is erased the data of now
 * is kept as a copy (the newest three are kept); if the copy cannot be kept, nothing is erased. It is journalled in the owner's name.
 */
export async function resetAction(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const lang = await getLang()
  const refused = await refuseUnlessOwner()
  if (refused) return { tone: 'error', message: translate(lang, 'rs.refused') }
  const digest = String(formData.get('digest') ?? '')
  const backups = getBackups()
  return withStore(async (store) => {
    const now = new Date()
    const confirmed = confirmReset(store, formData.get('confirm') === 'da' ? digest : null, now)
    if (!confirmed.ok) return { tone: 'error' as const, message: translate(lang, MESSAGES[confirmed.code]) }
    try {
      await backups.save(snapshotOf(store), OWNER, now)
    } catch {
      return { tone: 'error' as const, message: translate(lang, 'rs.backupFailed') }
    }
    performReset(store, OWNER, confirmed.preview, now)
    revalidatePath('/', 'layout')
    return { tone: 'ok' as const, message: translate(lang, 'rs.done') }
  })
}

/** What „Adu înapoi” would do: the copy it would bring back (when it was made) and how much the data of now holds, so the confirmation can say what is replaced. */
export async function previewRestoreAction(): Promise<RestoreListState> {
  const lang = await getLang()
  const refused = await refuseUnlessOwner()
  if (refused) return { ok: false, message: translate(lang, 'rs.refused') }
  const backup = (await getBackups().list())[0] ?? null
  const store = await readStore()
  const records = Object.values(snapshotOf(store).collections).reduce((n, entries) => n + entries.length, 0)
  return { ok: true, backup, now: { records, journal: journalSize(store) } }
}

/** „Adu înapoi”: the data of now is replaced by the newest copy, for the copy the person saw (its id). Journalled in the owner's name. The switches stay as they are. */
export async function restoreAction(_prev: ResetState, formData: FormData): Promise<ResetState> {
  const lang = await getLang()
  const refused = await refuseUnlessOwner()
  if (refused) return { tone: 'error', message: translate(lang, 'rs.refused') }
  if (formData.get('confirm') !== 'da') return { tone: 'error', message: translate(lang, 'rs.restore.notConfirmed') }
  const wanted = String(formData.get('backup') ?? '')
  const backups = getBackups()
  return withStore(async (store) => {
    const latest = await backups.latest().catch(() => null)
    if (!latest) return { tone: 'error' as const, message: translate(lang, 'rs.restore.none') }
    if (latest.meta.id !== wanted) return { tone: 'error' as const, message: translate(lang, 'rs.restore.stale') }
    const now = new Date()
    restoreInto(store, latest.snapshot)
    append(store, { type: 'demo.restore', actor: OWNER, subject: 'demo', data: { backup_id: latest.meta.id, backup_at: latest.meta.at, records: latest.meta.records, journal: latest.meta.journal }, synthetic: true }, now)
    revalidatePath('/', 'layout')
    return { tone: 'ok' as const, message: translate(lang, 'rs.restore.done') }
  })
}
