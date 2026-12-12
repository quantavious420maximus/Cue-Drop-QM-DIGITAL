'use client'

import { useState, type ReactNode } from 'react'
import { MetricBody } from '../../components/ds/metric'
import type { CardArt } from '../../components/ds/card-art'
import { useT } from '../../lib/i18n/client'

const icons: CardArt[] = ['mic', 'ticket', 'film', 'pin', 'people']

export function DayPicker({ days }: { days: { id: string; date: string; count: number; panel: ReactNode }[] }) {
  const { lang, t } = useT()
  const [picked, setPicked] = useState<string>()
  const day = days.find(d => d.id === picked)
  const all = lang === 'ro' ? 'Toate zilele' : 'All days'
  return <section className="orbit-schedule" aria-label={t('pg.prog.title')}>
    <div className="ds-stats" data-kpi="">
      {days.map((d, i) => <button key={d.id} type="button" className="ds-card ds-stat"
        aria-controls="daily-programme" aria-pressed={day === d} onClick={() => setPicked(day === d ? undefined : d.id)}>
        <MetricBody art={icons[i % icons.length]} label={d.date} value={d.count} />
        <span className="ds-body">{t('lg.k.slots')}</span>
      </button>)}
    </div>
    {day && <button className="ds-btn justify-self-start" data-variant="secondary" data-size="md" type="button" onClick={() => setPicked(undefined)}>{all}</button>}
    <div id="daily-programme" aria-live="polite">
      {days.map(d => <div key={d.id} hidden={!!day && day !== d}>{d.panel}</div>)}
    </div>
  </section>
}
