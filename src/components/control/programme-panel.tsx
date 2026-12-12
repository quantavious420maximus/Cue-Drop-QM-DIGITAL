'use client'

import { useEffect, useState } from 'react'
import { Popover } from '../ds/popover'
import { DAY_LABELS, DAY_FROM, DAY_TO, FESTIVAL_DAYS, UNPUBLISHED, hourText } from '../../domain/control/programme-shared'
import type { ProgrammeView } from '../../domain/control/programme-view'
import { setDemoClockTo } from '../../lib/control-client'
import { useT } from '../../lib/i18n/client'
import { tr } from '../../lib/i18n/glossary-control'

/** The simulated minute of the festival day right now: the one the answer carried, plus the time that has passed since it came. */
export function useSimMinute(p: ProgrammeView, answeredAt: string, skewMs: number | null, everyMs = 15_000): number {
  const [passed, setPassed] = useState(0)
  useEffect(() => {
    if (skewMs === null) return
    const measure = () => setPassed(Date.now() + skewMs - Date.parse(answeredAt))
    measure()
    const id = setInterval(measure, everyMs)
    return () => clearInterval(id)
  }, [answeredAt, skewMs, everyMs])
  return skewMs === null ? p.minute : p.minute + passed / 60_000
}

/** „Programul zilei” of one stage: the running order, the act playing now highlighted, a countdown to the next, estimated ends marked. */
export function StageProgramme({ stageId, programme, answeredAt, skewMs }: { stageId: string; programme: ProgrammeView; answeredAt: string; skewMs: number | null }) {
  const { t, lang } = useT()
  // `în 12 min` or `în 1 h 05 min`, as programme-shared's inText writes it
  const inText = (minutes: number): string => {
    const m = Math.max(0, Math.ceil(minutes))
    return m < 60 ? t('ctl.prog.inMin', { m }) : t('ctl.prog.inHours', { h: Math.floor(m / 60), m: String(m % 60).padStart(2, '0') })
  }
  const minute = useSimMinute(programme, answeredAt, skewMs)
  const stage = programme.stages.find((s) => s.id === stageId)
  if (!stage) return null
  if (!stage.published) {
    return (
      <section aria-label={t('ctl.prog.title')} className="grid gap-1">
        <h3 className="ds-title">{t('ctl.prog.title')}</h3>
        <p className="text-sm text-ink-3">{tr(lang, UNPUBLISHED)}</p>
      </section>
    )
  }
  const acts = programme.acts[stageId] ?? []
  const playing = acts.find((a) => a.start_min <= minute && minute < a.end_min) ?? null
  const next = acts.find((a) => a.start_min > minute) ?? null
  return (
    <section aria-label={t('ctl.prog.title')} className="grid gap-2" data-testid="stage-programme">
      <h3 className="ds-title flex items-baseline justify-between gap-2">
        <span>{t('ctl.prog.title')}</span>
        <span className="font-normal normal-case tracking-normal text-ink-3">{tr(lang, programme.day_label)}{programme.replay ? ` ${t('ctl.prog.replayed')}` : ''}</span>
      </h3>
      {acts.length === 0 ? (
        <p className="text-sm text-ink-3">{t('ctl.prog.nobody')}</p>
      ) : (
        <>
          <p className="text-sm" aria-live="polite" data-testid="stage-countdown">
            {playing ? <>{t('ctl.prog.now')} <strong>{playing.artist}</strong>, {t('ctl.prog.until', { end: playing.end })} <span className="text-ink-3">{t('ctl.prog.estimatedP')}</span>. </> : null}
            {next ? <>{t('ctl.prog.next')} <strong>{next.artist}</strong> {t('ctl.prog.at', { start: next.start, in: inText(next.start_min - minute) })}</> : <span className="text-ink-3">{t('ctl.prog.noNext')}</span>}
          </p>
          <ol className="grid gap-0.5 text-sm" aria-label={t('ctl.prog.acts')}>
            {acts.map((a) => {
              const on = playing?.id === a.id
              return (
                <li key={a.id} data-playing={on} className="flex items-baseline gap-2 rounded-ctl px-2 py-1 data-[playing=true]:bg-brand-tint-2 data-[playing=true]:font-semibold" aria-current={on ? 'true' : undefined}>
                  <span className="tabular-nums">{a.start}</span>
                  <span className="min-w-0 flex-1 truncate">{a.artist}</span>
                  <span className={`text-xs tabular-nums ${on ? '' : 'text-ink-3'}`}>{t('ctl.prog.until', { end: a.end })} <span>{t('ctl.prog.estimated')}</span></span>
                </li>
              )
            })}
          </ol>
        </>
      )}
      <p className="text-[11px] text-ink-3">{tr(lang, programme.source).replace(/\.$/, '')}. {t('ctl.prog.ends')}</p>
    </section>
  )
}

const HOURS: number[] = Array.from({ length: (DAY_TO - DAY_FROM) / 30 }, (_, i) => DAY_FROM + i * 30)

/** The demo clock: a festival day and an hour of it, or the real hour. Only for those who may move the clock. */
export function ClockPicker({ programme, onChanged, inline }: { programme: ProgrammeView; onChanged(): void; /** Inside a menu: the two fields as they are, with no button and no popover of their own. */ inline?: boolean }) {
  const { t, lang } = useT()
  const day = programme.real_clock ? '' : programme.day
  const hour = Math.min(DAY_TO - 30, Math.max(DAY_FROM, Math.floor(programme.minute / 30) * 30))
  const apply = async (nextDay: string, nextHour: number) => {
    await setDemoClockTo(nextDay === '' ? null : { day: nextDay, minute: nextHour })
    onChanged()
  }
  const summary = day === '' ? t('ctl.clk.real') : `${tr(lang, DAY_LABELS[day as keyof typeof DAY_LABELS] ?? day)}, ${hourText(hour)}`
  const fields = (
      <div className={inline ? 'grid gap-2' : 'grid w-64 gap-3 p-1'} data-testid="clock-picker">
        <label className="grid gap-1">
          <span className="ds-subtitle">{t('ctl.clk.label')}</span>
          <select className="ds-field" value={day} onChange={(e) => void apply(e.target.value, hour >= 20 * 60 || hour < 14 * 60 ? hour : 20 * 60)} aria-label={t('ctl.clk.dayAria')}>
            <option value="">{t('ctl.clk.realOption')}</option>
            {FESTIVAL_DAYS.map((d) => (
              <option key={d} value={d}>{tr(lang, DAY_LABELS[d])}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-1">
          <span className="ds-subtitle">{t('ctl.clk.hour')}</span>
          <select className="ds-field" value={hour} disabled={day === ''} onChange={(e) => void apply(day, Number(e.target.value))} aria-label={t('ctl.clk.hourAria')}>
            {HOURS.map((m) => (
              <option key={m} value={m}>{hourText(m)}{m >= 1440 ? ` ${t('ctl.clk.night')}` : ''}</option>
            ))}
          </select>
        </label>
      </div>
  )
  if (inline) return fields
  return (
    <Popover label={<>{t('ctl.clk.label')} <span className="font-normal text-ink-3">{summary}</span></>} triggerTitle={t('ctl.clk.move')}>
      {fields}
    </Popover>
  )
}
