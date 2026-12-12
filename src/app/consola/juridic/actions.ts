'use server'

import { revalidatePath } from 'next/cache'
import { changeRule, previewRuleChange } from '../../../domain/juridic/change'
import { pickExtractor } from '../../../domain/juridic/claude-extractor'
import { modelNote, withModelTrace } from '../../../lib/claude'
import { LIMIT_TEXT, takeModelRequest } from '../../../lib/model-limits'
import { getLang } from '../../../lib/i18n/server'
import { callerKey } from '../../../lib/session'
import { recordConflicts } from '../../../domain/juridic/conflicts'
import { confirmRule, ingestDocumentVia, rejectRule } from '../../../domain/juridic/ingest'
import { withStore } from '../../../twin/request'

const REVIEWER = 'jurist:demo'
const PATH = '/consola/juridic'

export type UploadState = { tone: 'ok' | 'error'; message: string } | null

/**
 * „Încarcă documentul”: the text is read for rules by the extractor (the model, when it is on) with no store held, and only then written in a short job. One session may
 * read 6 documents in 10 minutes. When the model is off, late or failed, the patterns read it alone and the message says so.
 */
export async function uploadDocumentAction(_prev: UploadState, formData: FormData): Promise<UploadState> {
  const lang = await getLang()
  const name = String(formData.get('name') ?? '')
  const text = String(formData.get('text') ?? '')
  const dataset = formData.get('dataset') === 'real' ? 'real' : 'inventat'
  if (!takeModelRequest('extract', await callerKey())) return { tone: 'error', message: LIMIT_TEXT[lang] }
  const now = new Date()
  const { value: r, trace } = await withModelTrace(() => ingestDocumentVia((job) => withStore(job), { name, text, dataset }, pickExtractor(), now))
  if (!r.ok) return { tone: 'error', message: r.errors[0].message }
  await withStore((store) => recordConflicts(store, now, { dataset: 'inventat' }))
  revalidatePath(PATH)
  const { accepted, rejected } = r.value
  const dropped = rejected.length > 0 ? ` ${rejected.length} propuneri au fost respinse, fiindcă propoziția-sursă nu apare în document.` : ''
  const note = trace.failed ? ` ${modelNote(lang, trace.failed)}` : ''
  return { tone: 'ok', message: `Documentul a fost încărcat. ${accepted.length} reguli așteaptă confirmarea.${dropped}${note}` }
}

export async function confirmRuleAction(formData: FormData): Promise<void> {
  return withStore(async (store) => {
    confirmRule(store, String(formData.get('id') ?? ''), REVIEWER, new Date())
    revalidatePath(PATH)
  })
}

export async function rejectRuleAction(formData: FormData): Promise<void> {
  return withStore(async (store) => {
    rejectRule(store, String(formData.get('id') ?? ''), REVIEWER, new Date())
    revalidatePath(PATH)
  })
}

export type PreviewState = { tickets: number; orders: number } | { error: string }

export async function previewChangeAction(id: string, newValue: string): Promise<PreviewState> {
  return withStore(async (store) => {
    if (!store.rules.has(id)) return { error: 'Regula nu mai există.' }
    if (newValue.trim() === '') return { error: 'Scrie noua valoare.' }
    const p = previewRuleChange(store, id, newValue)
    return { tickets: p.tickets_affected, orders: p.orders_affected }
  })
}

export async function applyChangeAction(id: string, newValue: string): Promise<{ error?: string }> {
  return withStore(async (store) => {
    const now = new Date()
    const r = changeRule(store, id, newValue, REVIEWER, now)
    if (!r.ok) return { error: r.errors[0].message }
    recordConflicts(store, now, { dataset: 'inventat' })
    revalidatePath(PATH)
    return {}
  })
}
