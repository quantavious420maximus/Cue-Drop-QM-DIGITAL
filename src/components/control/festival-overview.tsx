'use client'

import { useCallback, useState } from 'react'
import type { ControlView } from '../../domain/control/view'
import { useT } from '../../lib/i18n/client'
import { Popover } from '../ds/popover'
import { AnimatedNumber } from './animated-number'

export type Layer = 'overview' | 'sectors' | 'gates' | 'team' | 'stock' | 'stages' | 'issues' | 'sales'
const layers = {
  overview: ['Ansamblu', 'Overview'], sectors: ['Public și aglomerație', 'Crowd density'],
  gates: ['Porți și acces', 'Gates and access'], team: ['Personal și echipe', 'Staff and teams'],
  stock: ['Stocuri', 'Stock'], stages: ['Scene și program', 'Stages and schedule'],
  issues: ['Incidente', 'Incidents'], sales: ['Vânzări pe locații', 'Sales by location'],
}
export const layerLabel = (layer: Layer, en: boolean) => layers[layer][en ? 1 : 0]

export function LayerPicker({ layer, sales, onChange }: { layer: Layer; sales: boolean; onChange(layer: Layer): void }) {
  const en = useT().lang === 'en'
  const title = en ? 'Layers' : 'Straturi'
  return <Popover align="left" triggerClass="ec-layers" triggerLabel={title} triggerTestId="map-layers" panelClass="ec-layer-menu" label={<>
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      <path d="m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5"/>
    </svg>
    <span>{layer === 'overview' ? title : layerLabel(layer, en)}</span>
  </>}>
    {close => (Object.keys(layers) as Layer[]).filter(id => id !== 'sales' || sales).map(id => (
      <button key={id} type="button" aria-pressed={id === layer} onClick={() => { onChange(id); close() }}>
        {layerLabel(id, en)} <span aria-hidden="true">{layer === id && '✓'}</span>
      </button>
    ))}
  </Popover>
}

interface OverviewActions {
  view: ControlView
  choose(layer: Layer): void
  open(id: string): void
}

function showAt(view: ControlView) {
  const next = view.programme.stages.filter(s => s.next).sort((a,b) => a.next!.start_min - b.next!.start_min)[0]
  const current = view.programme.stages.find(s => s.now)
  return { next, current, stage: next ?? current, act: next?.next ?? current?.now }
}

/** With nothing to resolve, use the same space to prepare the next show. */
export function ShowPreview({ view, choose, open }: OverviewActions) {
  const en = useT().lang === 'en'
  const { next, stage, act } = showAt(view)
  if (!stage || !act) return null
  return <button type="button" className="ec-feature" onClick={() => { choose('stages'); open(stage.id) }}>
    <strong className="ec-feature-title">{act.artist}</strong>
    <span className="ec-feature-text">{next ? act.start : en ? 'On stage' : 'Acum'} · {stage.name}</span>
    <span className="ec-primary">{en ? 'View stage schedule' : 'Vezi programul scenei'}<span aria-hidden="true">→</span></span>
  </button>
}

export function FestivalNumbers({ view, choose, open }: OverviewActions) {
  const { lang, num } = useT()
  const en = lang === 'en'
  const c = view.counters
  const { next, current, stage, act } = showAt(view)
  return <div className="ec-numbers">
    <button type="button" onClick={() => choose('sectors')} title={en ? 'See attendance by area' : 'Vezi publicul pe zone'}>
      <span>{en ? 'On site' : 'În incintă'}</span>
      <strong><AnimatedNumber value={c.inside.value}/></strong>
      <small>{/^\d+$/.test(c.entered.value) ? num(Number(c.entered.value)) : c.entered.value} {en ? 'entries today' : 'intrări azi'}</small>
    </button>
    <button type="button" onClick={() => choose('team')} title={en ? 'See staff by location' : 'Vezi distribuția personalului'}>
      <span>{en ? 'On duty' : 'În tură'}</span>
      <strong><AnimatedNumber value={c.on_duty.value}/></strong>
    </button>
    <button type="button" onClick={() => { choose('stages'); if (stage) open(stage.id) }} title={act ? act.artist + ' · ' + stage?.name : layerLabel('stages', en)}>
      <span>{next ? (en ? 'Next show' : 'Următorul concert') : current ? (en ? 'On stage' : 'Pe scenă') : (en ? 'Schedule' : 'Program')}</span>
      {act && <strong>{act.start}</strong>}
      <small>{stage?.name ?? (en ? 'View stages' : 'Vezi scenele')}</small>
    </button>
  </div>
}

export function FirstVisit({ onStart }: { onStart(): void }) {
  const en = useT().lang === 'en'
  const [closed, setClosed] = useState(false)
  const [seen, setSeen] = useState(true)
  const checkVisit = useCallback((el: HTMLDivElement | null) => {
    if (!el) return
    try { setSeen(localStorage.getItem('orbit:control:intro:1') === 'seen' || location.hash !== '' || window.self !== window.top) } catch { setSeen(false) }
  }, [])
  function finish() {
    try { localStorage.setItem('orbit:control:intro:1', 'seen') } catch { /* private browsing */ }
    setClosed(true)
  }
  if (closed) return null
  return <div ref={checkVisit} hidden={seen} className="ec-welcome">
    <strong>{en ? 'Welcome. I’m QM.' : 'Bun venit. Sunt QM.'}</strong>
    <p>{en ? 'Ask me about queues, teams or supplies by voice or text.' : 'Întreabă-mă despre cozi, echipe sau stocuri, prin voce sau text.'}</p>
    <div><button type="button" onClick={() => { finish(); onStart() }}>{en ? 'Show me how' : 'Arată-mi cum'}</button>
    <button type="button" onClick={finish}>{en ? 'Explore on my own' : 'Explorez singur'}</button></div>
  </div>
}
