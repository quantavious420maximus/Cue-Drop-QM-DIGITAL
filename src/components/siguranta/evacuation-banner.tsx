'use client'

import type { ReactNode } from 'react'
import { useT } from '../../lib/i18n/client'
import { trSafety } from '../../lib/i18n/glossary-safety'
import './siguranta.css'

/**
 * The one banner of an evacuation in force, the same on Event Control, the wall and the phone page. An exercise says so first. The zone
 * and the reason come from the domain in Romanian and are said in the language of the screen; the props stay what they were.
 */
export function EvacuationBanner({ zone, exercise, minutes, reason, detail, action, className = '' }: { zone: string; exercise: boolean; minutes: number; reason?: string; detail?: ReactNode; action?: ReactNode; className?: string }) {
  const { lang, t } = useT()
  return (
    <div className={`evac-banner ${className}`} role="alert" data-exercise={exercise} data-testid="evac-banner">
      <span className="evac-title">{exercise ? t('safe.banner.drill') : ''}{t('safe.banner.title', { zone: trSafety(lang, zone) })}</span>
      <span className="evac-sub">{t('safe.banner.since', { minutes: Math.max(0, Math.floor(minutes)) })}{reason ? ` · ${trSafety(lang, reason)}` : ''} · {t('safe.banner.demo')}</span>
      {detail}
      {action && <span className="ml-auto flex gap-1.5">{action}</span>}
    </div>
  )
}
