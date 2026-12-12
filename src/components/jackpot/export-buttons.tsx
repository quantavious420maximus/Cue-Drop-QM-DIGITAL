'use client'

import { useState, useSyncExternalStore } from 'react'
import type { Concept, StyleId } from '../../domain/jackpot/types'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-pages'
import { Button } from '../ui/button'
import { canRecord, download, fileName, recordClip, storyboardPng, supportedFormats, type Format } from './export'
import type { Meta } from './render'

let cached: Format[] | null = null
const formatsNow = (): Format[] => (cached ??= supportedFormats())
const never = () => () => undefined

type Clip = Pick<Concept, 'hook' | 'beats' | 'caption' | 'hashtags'>

/** „Descarcă” (WebM, and MP4 where the browser can) and „Copiază descrierea”. The file is made in this browser and never goes to the server. */
export function ExportButtons({ concept, style, meta, index }: { concept: Clip; style: StyleId; meta: Meta; index: number }) {
  // null on the server and during hydration, the browser's formats after
  const { t, lang } = useT()
  const formats = useSyncExternalStore(never, formatsNow, () => null)
  const [busy, setBusy] = useState<string | null>(null)
  const [share, setShare] = useState(0)
  const [note, setNote] = useState<string | null>(null)

  const run = async (label: string, job: () => Promise<void>) => {
    setBusy(label)
    setNote(null)
    setShare(0)
    try {
      await job()
    } catch (e) {
      setNote(e instanceof Error ? tr(lang, e.message) : t('pg.jp.exp.failed'))
    } finally {
      setBusy(null)
    }
  }
  const copy = async () => {
    const text = `${concept.caption}\n${concept.hashtags.map((t) => `#${t}`).join(' ')}`
    try {
      await navigator.clipboard.writeText(text)
      setNote(t('pg.jp.exp.copied'))
    } catch {
      setNote(t('pg.jp.exp.copyFailed'))
    }
  }

  return (
    <div className="grid gap-1" data-testid="export-buttons">
      {formats === null ? null : formats.length > 0 ? (
        formats.map((f) => (
          <Button key={f.id} type="button" variant="ghost" disabled={busy !== null} onClick={() => run(f.id, async () => download(await recordClip(concept, style, meta, f, setShare), fileName(meta, index, f.ext)))}>
            {busy === f.id ? t('pg.jp.exp.making', { p: Math.round(share * 100) }) : t('pg.jp.exp.download', { label: f.label })}
          </Button>
        ))
      ) : (
        <>
          <Button type="button" variant="ghost" disabled={busy !== null} onClick={() => run('png', async () => download(await storyboardPng(concept, style, meta), fileName(meta, index, 'png')))}>
            {t('pg.jp.exp.storyboard')}
          </Button>
          <p className="text-xs text-ink-3">{t('pg.jp.exp.fallback', { why: t(canRecord() ? 'pg.jp.exp.noFormat' : 'pg.jp.exp.noRecorder') })}</p>
        </>
      )}
      <Button type="button" variant="ghost" onClick={copy}>{t('pg.jp.exp.copy')}</Button>
      {note && <p role="status" className="text-xs text-ink-3">{note}</p>}
    </div>
  )
}
