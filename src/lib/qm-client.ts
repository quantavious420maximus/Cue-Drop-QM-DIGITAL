import type { Reply } from '../domain/qm/types'
import type { TurnRecords } from './qm-records'
import { translate } from './i18n'
import { DEFAULT_LANG, type Lang } from './i18n/lang'

/** `lang` is the language QM replied in; `spoken` is the answer turned into what is read aloud; `records` are the ids of what the turn wrote (null from an older server, or for words QM says by itself). */
export type QmWire = Reply & { voice: 'elevenlabs' | 'browser'; lang?: 'ro' | 'en'; spoken?: string; records?: TurnRecords | null }
export interface QmCaps {
  brain: 'claude' | 'local'
  voice: 'elevenlabs' | 'browser'
  /** The language QM answers in (the owner's setting). */
  lang?: 'ro' | 'en'
  /** The greeting for the first opening of the window. */
  greeting?: { text: string; spoken: string }
}

export type QmAnswer = { ok: true; reply: QmWire } | { ok: false; error: string }

const headers = { 'content-type': 'application/json' }

/** One turn. A failure becomes a sentence the bubble can show, in the language of the screen (the server reads the same language from the cookie). */
export async function askQm(body: { text: string; pending: string | null; history: { role: 'user' | 'assistant'; text: string }[]; view_at?: string | null }, lang: Lang = DEFAULT_LANG): Promise<QmAnswer> {
  try {
    const res = await fetch('/api/qm/ask', { method: 'POST', headers, body: JSON.stringify(body), cache: 'no-store' })
    const data = (await res.json().catch(() => null)) as (QmWire & { error?: string }) | null
    if (!res.ok || !data || typeof data.text !== 'string') return { ok: false, error: data?.error ?? translate(lang, res.status === 429 ? 'qm.err.tooMany' : 'qm.err.down') }
    return { ok: true, reply: data }
  } catch {
    return { ok: false, error: translate(lang, 'qm.err.offline') }
  }
}

export async function fetchQmCaps(): Promise<QmCaps | null> {
  try {
    const res = await fetch('/api/qm/ask', { cache: 'no-store' })
    if (!res.ok) return null
    const d = (await res.json()) as Partial<QmCaps>
    return d.brain && d.voice ? { brain: d.brain, voice: d.voice, lang: d.lang === 'ro' ? 'ro' : 'en', ...(d.greeting ? { greeting: d.greeting } : {}) } : null
  } catch {
    return null
  }
}

/** The spoken line from the voice service, as audio, or null when it is not available (the browser's own voice is then used). */
export async function fetchQmSpeech(text: string): Promise<Blob | null> {
  try {
    const res = await fetch('/api/qm/voce', { method: 'POST', headers, body: JSON.stringify({ text }), cache: 'no-store' })
    if (!res.ok || !(res.headers.get('content-type') ?? '').startsWith('audio/')) return null
    const blob = await res.blob()
    return blob.size > 500 ? blob : null
  } catch {
    return null
  }
}

/** A short recording to words, when the browser cannot recognise speech itself. */
export async function transcribeQm(blob: Blob, seconds: number): Promise<string | null> {
  try {
    const res = await fetch('/api/qm/asculta', { method: 'POST', headers: { 'content-type': blob.type || 'audio/webm', 'x-audio-seconds': String(Math.round(seconds * 10) / 10) }, body: blob, cache: 'no-store' })
    if (!res.ok) return null
    const d = (await res.json()) as { text?: unknown }
    return typeof d.text === 'string' ? d.text : null
  } catch {
    return null
  }
}
