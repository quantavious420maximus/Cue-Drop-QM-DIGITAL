'use client'

import { useRouter } from 'next/navigation'
import { useMemo, useState, useTransition } from 'react'
import { sendJackpotAction } from '../../app/consola/studio/jackpot/actions'
import { checkConcept } from '../../domain/jackpot/content-check'
import { CAPS, LANGS, PLATFORM_LABEL, PLATFORMS, STYLE_IDS, TONES, conceptSeconds, type Brain, type Concept, type Lang, type Platform, type StyleId, type Tone } from '../../domain/jackpot/types'
import type { TFn } from '../../lib/i18n'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-pages'
import type { ClipRow } from '../../domain/studio/views'
import { Segmented } from '../ds/segmented'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { Card } from '../ui/card'
import { field } from '../ui/field'
import { ExportButtons } from './export-buttons'
import { JackpotPhone } from './phone'

export const SOUND_NOTE = 'Clipul iese fără sunet. Atașezi sunetul oficial al piesei din TikTok sau Instagram.'
const STATUS_TONE: Record<ClipRow['status'], 'neutral' | 'warn' | 'accent' | 'success'> = { ciorna: 'neutral', trimis: 'accent', aprobat: 'success', respins: 'warn', programat: 'accent', oprit: 'neutral', publicat: 'success' }
const when = (iso: string | null): string => (iso ? iso.slice(0, 16).replace('T', ' ') : '')

const STATUS_KEY = { ciorna: 'pg.jp.status.ciorna', trimis: 'pg.jp.status.trimis', aprobat: 'pg.jp.status.aprobat', respins: 'pg.jp.status.respins', programat: 'pg.jp.status.programat', oprit: 'pg.jp.status.oprit', publicat: 'pg.jp.status.publicat' } as const
const STYLE_KEY = { pulse: 'pg.jp.style.pulse', strips: 'pg.jp.style.strips', grid: 'pg.jp.style.grid', orbit: 'pg.jp.style.orbit', paper: 'pg.jp.style.paper' } as const
const TONE_KEY = { pov: 'pg.jp.tone.pov', reactie: 'pg.jp.tone.reactie', trend: 'pg.jp.tone.trend', povestea: 'pg.jp.tone.povestea', behind: 'pg.jp.tone.behind', fan: 'pg.jp.tone.fan' } as const
const LANG_KEY = { ro: 'pg.jp.lang.ro', en: 'pg.jp.lang.en' } as const
const brainText = (b: Brain, t: TFn): string => t(b === 'claude' ? 'pg.jp.brain.claude' : 'pg.jp.brain.local')

interface Item {
  id: string
  concept: Concept
  original: Concept
  style: StyleId
  selected: boolean
  sent: boolean
}
interface Batch {
  brain: Brain
  notice: string | null
  diag: string
  artist: string
  song: string
  platform: Platform
  lang: Lang
  items: Item[]
}

/** A jackpot clip that was sent: the phone, the state chip and, in the trail, who asked, which brain made it and who edited what. */
export function SentTile({ clip, exportable }: { clip: ClipRow; exportable: boolean }) {
  const j = clip.jackpot
  if (!j) return null
  const meta = { artist: clip.artist_name, song: clip.track }
  return <SentTileBody clip={clip} jackpot={j} meta={meta} exportable={exportable} />
}

function SentTileBody({ clip, jackpot: j, meta, exportable }: { clip: ClipRow; jackpot: NonNullable<ClipRow['jackpot']>; meta: { artist: string; song: string }; exportable: boolean }) {
  const { t, lang } = useT()
  const brain = brainText(j.brain, t)
  return (
    <li className="jackpot-tile" data-clip={clip.id} data-status={clip.status}>
      <JackpotPhone id={clip.id} concept={j.concept} style={j.style_id} meta={meta} />
      <div className="flex flex-wrap items-center gap-1">
        <Badge tone={STATUS_TONE[clip.status]}>{t(STATUS_KEY[clip.status])}</Badge>
        <span className="text-xs text-ink-3">{brain}</span>
      </div>
      <p className="text-sm font-semibold">{j.concept.hook}</p>
      <p className="text-xs text-ink-3" data-testid="jackpot-trail">
        {t('pg.jp.trail.asked', { by: tr(lang, clip.trail.requested_by), at: when(clip.trail.requested_at), brain })} {tr(lang, j.edit_note)}
        {clip.trail.decided_by ? ` ${t('pg.jp.trail.decided', { by: tr(lang, clip.trail.decided_by), decision: clip.trail.decision_id ?? '', consent: clip.trail.consent_id, version: clip.trail.consent_version })}` : ` ${t('pg.jp.trail.consent', { consent: clip.trail.consent_id, version: clip.trail.consent_version })}`} {tr(lang, j.ai_label)}.
      </p>
      {clip.reject_reason && clip.status === 'respins' && <p className="text-xs text-warn-ink">{t('pg.jp.rejected', { reason: clip.reject_reason })}</p>}
      {exportable && <ExportButtons concept={j.concept} style={j.style_id} meta={meta} index={0} />}
    </li>
  )
}

function Editor({ item, artist, meta, onChange, onClose }: { item: Item; artist: string; meta: { artist: string; song: string }; onChange: (c: Concept, style?: StyleId) => void; onClose: () => void }) {
  const { t, lang } = useT()
  const c = item.concept
  const check = checkConcept(c, { artist, mode: 'strict' })
  const set = (patch: Partial<Concept>) => onChange({ ...c, ...patch })
  return (
    <Card aria-label={t('pg.jp.ed.aria')} data-testid="jackpot-editor">
      <div className="grid gap-4 sm:grid-cols-[13rem_1fr]">
        <div className="mx-auto w-full max-w-[13rem]">
          <JackpotPhone id={`${item.id}-edit`} concept={c} style={item.style} meta={meta} guides />
          <p className="mt-1 text-xs text-ink-3">{t('pg.jp.ed.zones')}</p>
        </div>
        <div className="grid content-start gap-3">
          <label className="grid gap-1 text-sm">{t('pg.jp.ed.hook', { n: CAPS.hook })}
            <input className={field} maxLength={CAPS.hook} value={c.hook} onChange={(e) => set({ hook: e.target.value })} />
          </label>
          <fieldset className="grid gap-2">
            <legend className="text-sm">{t('pg.jp.ed.beats', { n: CAPS.beat })}</legend>
            {c.beats.map((b, i) => (
              <div key={i} className="grid grid-cols-[1fr_4.5rem] gap-2">
                <input className={field} maxLength={CAPS.beat} aria-label={t('pg.jp.ed.beat', { i: i + 1 })} value={b.text} onChange={(e) => set({ beats: c.beats.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)) })} />
                <input className={field} type="number" min={1} max={8} step={0.5} aria-label={t('pg.jp.ed.beatLength', { i: i + 1 })} value={b.seconds} onChange={(e) => set({ beats: c.beats.map((x, k) => (k === i ? { ...x, seconds: Number(e.target.value) } : x)) })} />
              </div>
            ))}
          </fieldset>
          <label className="grid gap-1 text-sm">{t('pg.jp.ed.caption', { n: CAPS.caption })}
            <textarea className={field} rows={2} maxLength={CAPS.caption} value={c.caption} onChange={(e) => set({ caption: e.target.value })} />
          </label>
          <label className="grid gap-1 text-sm">{t('pg.jp.ed.tags')}
            <input className={field} defaultValue={c.hashtags.join(' ')} key={item.id} onChange={(e) => set({ hashtags: e.target.value.split(/[\s,]+/).filter(Boolean) })} />
          </label>
          <label className="grid gap-1 text-sm">{t('pg.jp.ed.style')}
            <select className={field} value={item.style} onChange={(e) => onChange(c, e.target.value as StyleId)}>{STYLE_IDS.map((s) => <option key={s} value={s}>{t(STYLE_KEY[s])}</option>)}</select>
          </label>
          <p className="text-xs text-ink-3">{t('pg.jp.ed.length', { s: conceptSeconds(c), format: c.format_note, why: c.rationale })}</p>
          {check.ok ? <p role="status" className="text-sm text-ok-ink">{t('pg.jp.ed.ok')}</p> : <p role="alert" className="text-sm text-scarlet-ink">{tr(lang, check.errors[0].message)}</p>}
          <div><Button type="button" variant="ghost" onClick={onClose}>{t('pg.jp.ed.done')}</Button></div>
        </div>
      </div>
    </Card>
  )
}

export function Workbench({ models, canCreate, sent, as, exportable }: { models: { id: string; name: string }[]; canCreate: boolean; sent: ClipRow[]; as: string; exportable: boolean }) {
  const router = useRouter()
  const { t, lang: uiLang } = useT()
  const [modelId, setModelId] = useState(models[0]?.id ?? '')
  const [song, setSong] = useState('')
  const [mood, setMood] = useState('')
  const [theme, setTheme] = useState('')
  const [platform, setPlatform] = useState<Platform>('tiktok')
  const [lang, setLang] = useState<Lang>('ro')
  const [count, setCount] = useState(6)
  const [tones, setTones] = useState<Tone[]>(['pov', 'reactie', 'trend'])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [batch, setBatch] = useState<Batch | null>(null)
  const [editing, setEditing] = useState<number | null>(null)
  const [status, setStatus] = useState<{ error: string } | { done: string } | null>(null)
  const [pending, start] = useTransition()

  const generate = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setStatus(null)
    setEditing(null)
    try {
      const res = await fetch('/api/jackpot/generate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model_id: modelId, song, mood, theme, platform, lang, count, tones }) })
      const j = await res.json()
      if (!res.ok) throw new Error(typeof j.error === 'string' ? j.error : 'Generarea nu a mers.')
      setBatch({
        brain: j.brain,
        notice: j.notice,
        diag: j.diag,
        artist: j.artist,
        song,
        platform,
        lang,
        items: j.variants.map((v: { concept: Concept; style_id: StyleId }, i: number) => ({ id: `v${Date.now()}-${i}`, concept: v.concept, original: v.concept, style: v.style_id, selected: true, sent: false })),
      })
    } catch (err) {
      setError(tr(uiLang, err instanceof Error ? err.message : 'Generarea nu a mers.'))
    } finally {
      setBusy(false)
    }
  }

  const items = useMemo(() => batch?.items ?? [], [batch])
  const validity = useMemo(() => items.map((it) => (batch ? checkConcept(it.concept, { artist: batch.artist, mode: 'strict' }).ok : false)), [items, batch])
  const toSend = items.filter((it, i) => it.selected && !it.sent && validity[i])
  const patch = (i: number, p: Partial<Item>) => setBatch((b) => (b ? { ...b, items: b.items.map((it, k) => (k === i ? { ...it, ...p } : it)) } : b))

  const send = () => {
    if (!batch) return
    start(async () => {
      const r = await sendJackpotAction({ as, model_id: modelId, brief: { song: batch.song, mood, theme, platform: batch.platform, lang: batch.lang, tones, count }, brain: batch.brain, variants: toSend.map((it) => ({ concept: it.concept, original: it.original, style_id: it.style })) })
      setStatus(r)
      if ('done' in r) {
        const ids = new Set(toSend.map((it) => it.id))
        setBatch((b) => (b ? { ...b, items: b.items.map((it) => (ids.has(it.id) ? { ...it, sent: true, selected: false } : it)) } : b))
        setEditing(null)
        router.refresh()
      }
    })
  }

  const soundIn = batch ? 'batch' : 'sent'
  const meta = () => ({ artist: batch?.artist ?? '', song: batch?.song ?? '' })

  return (
    <div className="grid gap-6">
      {canCreate && (
        <Card aria-label="Brief" data-testid="jackpot-brief">
          <h2 className="ds-section-title">{t('pg.jp.brief.title')}</h2>
          {models.length === 0 ? (
            <p className="mt-2 text-sm text-ink-3">{t('pg.jp.brief.noModels')}</p>
          ) : (
            <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={generate}>
              <label className="grid gap-1 text-sm">{t('pg.jp.brief.artist')}
                <select className={field} value={modelId} onChange={(e) => setModelId(e.target.value)}>{models.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
              </label>
              <label className="grid gap-1 text-sm">{t('pg.jp.brief.song')}
                <input className={field} required maxLength={CAPS.song} value={song} onChange={(e) => setSong(e.target.value)} placeholder={t('pg.jp.brief.songPh')} />
              </label>
              <label className="grid gap-1 text-sm">{t('pg.jp.brief.mood')}
                <input className={field} required maxLength={CAPS.mood} value={mood} onChange={(e) => setMood(e.target.value)} placeholder={t('pg.jp.brief.moodPh')} />
              </label>
              <label className="grid gap-1 text-sm">{t('pg.jp.brief.count')}
                <select className={field} value={count} onChange={(e) => setCount(Number(e.target.value))}>{[3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}</select>
              </label>
              <label className="grid gap-1 text-sm sm:col-span-2">{t('pg.jp.brief.theme', { n: CAPS.theme })}
                <textarea className={field} rows={2} maxLength={CAPS.theme} value={theme} onChange={(e) => setTheme(e.target.value)} />
                <span className="text-xs text-ink-3">{theme.length}/{CAPS.theme}. {t('pg.jp.brief.noLyrics')}</span>
              </label>
              <div className="grid gap-1 text-sm">{t('pg.jp.brief.platform')}
                <Segmented<Platform> label={t('pg.jp.brief.platform')} value={platform} onChange={setPlatform} options={PLATFORMS.map((p) => ({ id: p, label: PLATFORM_LABEL[p] }))} />
              </div>
              <div className="grid gap-1 text-sm">{t('pg.jp.brief.lang')}
                <Segmented<Lang> label={t('pg.jp.brief.langShort')} value={lang} onChange={setLang} options={LANGS.map((l) => ({ id: l, label: t(LANG_KEY[l]) }))} />
              </div>
              <fieldset className="sm:col-span-2">
                <legend className="text-sm">{t('pg.jp.brief.tones')}</legend>
                <div className="mt-1 flex flex-wrap gap-2">
                  {TONES.map((tone) => (
                    <label key={tone} className="flex min-h-9 items-center gap-2 rounded-ctl border border-edge px-3 text-sm">
                      <input type="checkbox" checked={tones.includes(tone)} onChange={(e) => setTones((cur) => (e.target.checked ? [...cur, tone] : cur.filter((x) => x !== tone)))} />
                      {t(TONE_KEY[tone])}
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <Button type="submit" disabled={busy || tones.length === 0}>{t(busy ? 'pg.jp.brief.generating' : 'pg.jp.brief.generate')}</Button>
                {error && <span role="alert" className="text-sm text-scarlet-ink">{error}</span>}
              </div>
            </form>
          )}
        </Card>
      )}

      {batch && (
        <Card aria-label={t('pg.jp.batch.aria')} data-testid="jackpot-batch">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="ds-section-title">{t('pg.jp.batch.title', { artist: batch.artist, song: batch.song })}</h2>
            <Badge tone={batch.brain === 'claude' ? 'accent' : 'warn'} data-testid="brain-label">{brainText(batch.brain, t)}</Badge>
          </div>
          {batch.notice && <p className="mt-1 text-sm text-warn-ink" data-testid="brain-notice">{tr(uiLang, batch.notice)}</p>}
          <p className="mt-1 text-xs text-ink-3">{t('pg.jp.demoMark')}. {t('pg.jp.batch.hint')}</p>
          {soundIn === 'batch' && <p className="mt-1 text-sm" data-testid="sound-note">{t('pg.jp.soundNote')}</p>}
          <ul className="jackpot-grid mt-4" data-testid="batch-grid">
            {items.map((it, i) => (
              <li key={it.id} className="jackpot-tile" data-off={it.sent ? 'true' : undefined} data-variant={i}>
                <JackpotPhone id={it.id} concept={it.concept} style={it.style} meta={meta()} />
                <div className="flex flex-wrap items-center gap-1">
                  <Badge tone={it.sent ? 'accent' : 'neutral'}>{t(it.sent ? 'pg.jp.tile.sent' : 'pg.jp.status.ciorna')}</Badge>
                  <span className="text-xs text-ink-3">{t(TONE_KEY[it.concept.tone])}</span>
                </div>
                <p className="text-sm font-semibold">{it.concept.hook}</p>
                <label className="flex min-h-9 items-center gap-2 text-sm">
                  <input type="checkbox" checked={it.selected} disabled={it.sent || !validity[i]} onChange={(e) => patch(i, { selected: e.target.checked })} />
                  {t(validity[i] ? 'pg.jp.tile.send' : 'pg.jp.tile.fix')}
                </label>
                <Button type="button" variant="ghost" disabled={it.sent} onClick={() => setEditing(editing === i ? null : i)}>{t(editing === i ? 'pg.jp.tile.close' : 'pg.jp.tile.edit')}</Button>
                <ExportButtons concept={it.concept} style={it.style} meta={meta()} index={i} />
              </li>
            ))}
          </ul>
          {editing !== null && items[editing] && (
            <div className="mt-4">
              <Editor item={items[editing]} artist={batch.artist} meta={meta()} onChange={(c, style) => patch(editing, { concept: c, ...(style ? { style } : {}) })} onClose={() => setEditing(null)} />
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button type="button" disabled={pending || toSend.length === 0} onClick={send}>{pending ? t('pg.jp.sending') : t('pg.jp.sendN', { n: toSend.length })}</Button>
            <span className="text-xs text-ink-3">{t('pg.jp.madeBy', { brain: brainText(batch.brain, t), diag: tr(uiLang, batch.diag) })} {t('pg.jp.demoMark')}.</span>
            {status && 'error' in status && <span role="alert" className="text-sm text-scarlet-ink">{tr(uiLang, status.error)}</span>}
            {status && 'done' in status && <span role="status" className="text-sm text-ok-ink">{status.done}</span>}
          </div>
        </Card>
      )}

      <Card aria-label={t('pg.jp.sentTitle')} data-testid="jackpot-sent">
        <h2 className="ds-section-title">{t('pg.jp.sentTitle')}</h2>
        {soundIn === 'sent' && sent.length > 0 && exportable && <p className="mt-1 text-sm" data-testid="sound-note">{t('pg.jp.soundNote')}</p>}
        {sent.length === 0 ? (
          <p className="mt-2 text-sm text-ink-3">{t('pg.jp.sentNone')}</p>
        ) : (
          <ul className="jackpot-grid mt-4" data-testid="sent-grid">
            {sent.map((c) => <SentTile key={c.id} clip={c} exportable={exportable} />)}
          </ul>
        )}
      </Card>
    </div>
  )
}
