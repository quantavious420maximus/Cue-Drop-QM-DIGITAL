'use client'

import { useEffect, useRef, useState } from 'react'
import { TEXT_MAX, TITLE_MAX, VALIDITIES } from '../../domain/teren/types'
import { clockLabel } from '../../lib/live-client'
import { fetchAnnouncementRows, sendAnnouncementNow, type AnnouncementPanelData } from '../../lib/teren-client'
import { Badge } from '../ds/badge'
import { Button } from '../ds/button'
import { Field, Input, Select, Textarea } from '../ds/field'
import { Segmented } from '../ds/segmented'
import { Scrim, Sheet, SheetHead } from '../ds/sheet'
import { useModalFocus } from '../ds/use-modal-focus'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-control'
import './overlays.css'

const SEV = ['info', 'atentie', 'urgent'] as const

/**
 * „Anunț către participanți”: the organiser writes a title, a text, picks everybody or a zone, how long it holds and how serious it is. It
 * needs a tap on „Trimite” and shows, for what was sent, only how many sessions showed it. Urgent is the only scarlet.
 */
export function AnnouncePanel({ onClose, frozen, onSent }: { onClose(): void; frozen: boolean; onSent(): void }) {
  const { t, lang } = useT()
  const [data, setData] = useState<AnnouncementPanelData | null | undefined>(undefined)
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [target, setTarget] = useState('all')
  const [severity, setSeverity] = useState<(typeof SEV)[number]>('info')
  const [minutes, setMinutes] = useState('30')
  const [busy, setBusy] = useState(false)
  // a second tap in the same frame, before „busy” renders, must not send a second request
  const inFlight = useRef(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [tick, setTick] = useState(0)
  const sheet = useRef<HTMLElement>(null)
  useModalFocus(sheet, true, onClose)
  useEffect(() => {
    let alive = true
    void fetchAnnouncementRows().then((d) => alive && setData(d))
    return () => {
      alive = false
    }
  }, [tick])
  const send = async () => {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    const r = await sendAnnouncementNow({ title, text, target, severity, minutes: Number(minutes) }).finally(() => {
      inFlight.current = false
    })
    setBusy(false)
    setMsg(r.ok ? { ok: true, text: t('ctl.ann.sent') } : { ok: false, text: r.code === 'DUPLICATE' ? t('ctl.ann.duplicate') : (r.error ?? t('ctl.ann.failed')) })
    if (r.ok) {
      setTitle('')
      setText('')
      setTick((n) => n + 1)
      onSent()
    }
  }
  return (
    <>
    {/* writing to every participant is a task of its own: what is behind dims and cannot be pressed by mistake */}
    <Scrim onClick={onClose} aria-hidden="true" data-testid="announce-scrim" />
    <Sheet ref={sheet} from="right" role="dialog" aria-modal="true" className="announce-panel ov-sheet ov-dialog fixed top-20 right-4 flex w-[min(26rem,calc(100vw-2rem))] flex-col overflow-hidden" aria-label={t('ctl.ann.title')} data-testid="announce-panel">
      <SheetHead title={t('ctl.ann.title')} subtitle={t('ctl.ann.subtitle')} onClose={onClose} closeLabel={t('ctl.ann.close')} />
      <div className="ov-body">
        <Field label={t('ctl.ann.to')}>
          <Select value={target} onChange={(e) => setTarget(e.target.value)} data-testid="ann-target">
            <option value="all">{t('ctl.ann.all')}</option>
            {(data?.targets ?? []).map((x) => (
              <option key={x.id} value={x.id}>{tr(lang, x.label)}</option>
            ))}
          </Select>
        </Field>
        <Field label={t('ctl.ann.fieldTitle', { n: title.length, max: TITLE_MAX })}>
          <Input value={title} maxLength={TITLE_MAX} onChange={(e) => setTitle(e.target.value)} data-testid="ann-title" data-autofocus="" />
        </Field>
        <Field label={t('ctl.ann.fieldText', { n: text.length, max: TEXT_MAX })}>
          <Textarea rows={4} value={text} maxLength={TEXT_MAX} onChange={(e) => setText(e.target.value)} data-testid="ann-text" />
        </Field>
        <div className="ov-two">
          <div className="grid gap-1">
            <span className="ov-label">{t('ctl.ann.howImportant')}</span>
            <Segmented<(typeof SEV)[number]> label={t('ctl.ann.severity')} value={severity} options={SEV.map((s) => ({ id: s, label: t(`ctl.ann.sev.${s}`) }))} onChange={setSeverity} />
          </div>
          <div className="grid gap-1">
            <span className="ov-label">{t('ctl.ann.howLong')}</span>
            <Segmented<string> label={t('ctl.ann.validity')} value={minutes} options={VALIDITIES.map((m) => ({ id: String(m), label: t('ctl.ann.minutes', { m }) }))} onChange={setMinutes} />
          </div>
        </div>
        <div className="ov-note">
          <strong>{t('tda.ann.check')}</strong>
          <p>{t('tda.ann.checkBody')}</p>
          {frozen && <p className="ds-body">{t('ctl.ann.frozen')}</p>}
          {!frozen && !busy && (title.trim() === '' || text.trim() === '') && <p className="ds-body" data-testid="ann-need">{t('ctl.ann.need')}</p>}
        </div>
        <div className="ov-foot">
          <Button variant="secondary" onClick={onClose} data-testid="ann-cancel">{t('tda.cancel')}</Button>
          <Button variant={severity === 'urgent' ? 'destructive' : 'primary'} disabled={busy || frozen || title.trim() === '' || text.trim() === ''} onClick={() => void send()} data-testid="ann-send">{busy ? t('ctl.sending') : t('ctl.ann.send')}</Button>
        </div>
        {msg && <p role={msg.ok ? 'status' : 'alert'} data-testid="ann-msg" className={msg.ok ? 'ds-body' : 'text-xs text-scarlet-ink'}>{msg.text}</p>}
        <section aria-label={t('ctl.ann.sentList')} className="ov-sent">
          <p className="ds-title">{t('ctl.ann.sentList')}</p>
          {data?.rows.length === 0 && <p className="ds-body">{t('ctl.ann.noneYet')}</p>}
          {(data?.rows ?? []).slice(0, 8).map((r) => (
            <div key={r.id} className="ov-card">
              <div className="flex items-center justify-between gap-2">
                <span className="ds-title min-w-0 truncate">{r.title}</span>
                <Badge tone={r.severity === 'urgent' ? 'scarlet' : r.severity === 'atentie' ? 'warn' : 'brand'}>{t(`ctl.ann.sev.${r.severity}`)}</Badge>
              </div>
              <p className="ds-body">{tr(lang, r.target_label)} · {clockLabel(r.created_at)}, {r.active ? t('ctl.ann.holds', { t: clockLabel(r.valid_until) }) : t('ctl.ann.ended')} · {t('ctl.ann.by', { who: tr(lang, r.by_label) })}{r.via === 'qm' ? ` ${t('ctl.ann.viaQm')}` : ''}</p>
              <p className="ds-body" data-testid="ann-shown">{r.shown === 1 ? t('ctl.ann.shown1', { n: r.shown }) : t('ctl.ann.shown', { n: r.shown })}</p>
            </div>
          ))}
        </section>
      </div>
    </Sheet>
    </>
  )
}
