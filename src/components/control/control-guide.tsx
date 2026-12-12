'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useT } from '../../lib/i18n/client'
import { useTour } from '../tour/tour-store'
import './control-guide.css'

const steps = [
  ['.room-time', 'Verifică ora și sursa', 'Verifică dacă vezi date live sau o simulare. Ora indică momentul afișat.', 'Check the time and source', 'Check whether you’re viewing a simulation or live data. The clock tells you which moment the figures describe.'],
  ['[data-tour="kpi"]', 'Citește cifrele cheie', 'Vezi publicul, echipa de tură și programul scenelor. Alege o zonă pe hartă pentru a filtra cifrele.', 'Read the key figures', 'Check attendance, open issues and staff on duty. Select a zone to narrow the figures to that area.'],
  ['.map-frame', 'Explorează harta', 'Alege o zonă, apoi un punct de lucru pentru detalii. Apasă „Festival” ca să revii la harta completă.', 'Explore the map', 'Select a zone, then a location to see its details. Use the breadcrumb at the top to return to the whole map.'],
  ['.attention-head, .attention-rail', 'Ce cere atenție?', 'Alege o problemă din listă ca să vezi locul și prioritatea intervenției.', 'What needs attention?', 'Check the open issue count. Expand the panel and select an issue to see where help is needed.'],
  ['.ec-layers', 'Găsește blocajul', 'Alege un strat pentru a vedea publicul, cozile la porți, echipele sau stocurile pe hartă.', 'Find the bottleneck', 'Compare sectors and gates. If a queue forms, check the entry flow before requesting help. Stock levels appear here when available.'],
  ['.qm-orb', 'Întreabă-l pe QM', 'Întreabă „Unde sunt cele mai mari cozi?” și verifică răspunsul pe hartă.', 'Ask QM', 'Open the assistant and ask “Where are the longest queues?” Check the answer on the map before acting.'],
  ['[data-testid="messages-button"]', 'Coordonează echipa', 'Cere ajutor prin Mesaje. Precizează locul și acțiunea de care ai nevoie.', 'Coordinate your team', 'Open Messages to read updates and ask for help. Include the exact location and the action you need.'],
  ['[data-testid="announce-open"]', 'Informează publicul', 'Verifică textul și destinatarii înainte de a trimite un anunț participanților.', 'Inform attendees', 'Use announcements to share updates with attendees. Check the audience and wording before sending.'],
  ['[data-tour="safety"]', 'Consultă planul de siguranță', 'Aici găsești planul de evacuare. Urmează procedura evenimentului și rolul tău. Tutorialul nu activează evacuarea.', 'Review the safety plan', 'Find the evacuation plan here. Follow the event procedure for your role. This tutorial does not trigger an evacuation.'],
] as const

export function ControlGuide({ onLight }: { onLight?: (minute: number | null) => void }) {
  const { lang } = useT()
  const en = lang === 'en'
  const tour = useTour()
  const trigger = useRef<HTMLButtonElement>(null)
  const [targets, setTargets] = useState<typeof steps[number][]>([])
  const [index, setIndex] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const card = useRef<HTMLElement>(null)
  const step = targets[index]
  function start() {
    const room = trigger.current?.closest('.control-room')
    setTargets(steps.filter(([selector]) => room?.querySelector(selector)?.getClientRects().length))
    setIndex(0)
  }
  useEffect(() => {
    if (location.hash === '#tutorial') trigger.current?.click()
  }, [])

  const open = !!step && !tour
  useLayoutEffect(() => {
    if (!open || !onLight) return
    // Reach night before the last card, even when some steps are hidden.
    const progress = Math.min(1, index / Math.max(1, targets.length - 2))
    onLight(Math.round(1110 + progress * 210))
    return () => onLight(null)
  }, [open, index, targets.length, onLight])
  useLayoutEffect(() => {
    const modal = dialog.current
    if (!open || !modal) return
    const original = window.scrollY
    modal.showModal()
    return () => {
      modal.close()
      window.scrollTo({top: original, behavior: 'instant'})
    }
  }, [open])

  useLayoutEffect(() => {
    const target = trigger.current?.closest('.control-room')?.querySelector<HTMLElement>(step?.[0] ?? '.room-time')
    const panel = card.current
    if (!open || !target || !panel) return
    target.classList.add('ec-current')
    const bounds = target.getBoundingClientRect()
    const aside = target.closest('.attention')?.getBoundingClientRect()
    if (bounds.top < 12 || bounds.bottom > window.innerHeight - 80 ||
        (aside && (bounds.top < aside.top || bounds.bottom > aside.bottom))) {
      target.scrollIntoView({block: 'center', inline: 'nearest', behavior: 'instant'})
    }

    const position = () => {
      const r = target.getBoundingClientRect()
      const w = panel.offsetWidth, h = panel.offsetHeight
      const vw = document.documentElement.clientWidth, vh = window.innerHeight
      const gap = 17
      const clamp = (v: number, max: number, min = 12) => Math.max(min, Math.min(v, max - min))
      const cx = r.left + r.width/2, cy = r.top + r.height/2
      let x = clamp(cx - w/2, vw - w)
      let y = clamp(cy - h/2, vh - h)
      let edge: string
      if (vh - r.bottom >= h + gap + 12) {
        y = r.bottom + gap
        edge = 'top'
      } else if (r.top >= h + gap + 12) {
        y = r.top - h - gap
        edge = 'bottom'
      } else if (r.left >= w + gap + 12) {
        x = r.left - w - gap
        edge = 'right'
      } else if (vw - r.right >= w + gap + 12) {
        x = r.right + gap
        edge = 'left'
      } else {
        // A map or KPI grid can fill the viewport. Keep its middle visible.
        y = cy >= vh/2 ? 12 : vh - h - 12
        edge = 'inside'
      }
      panel.dataset.edge = edge
      panel.style.left = x+'px'
      panel.style.top = y+'px'
      panel.style.setProperty('--tip-x', clamp(cx-x,w,22)+'px')
      panel.style.setProperty('--tip-y', clamp(cy-y,h,22)+'px')
    }
    position()
    const observer = new ResizeObserver(position)
    observer.observe(target)
    observer.observe(panel)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position, true)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position, true)
      target.classList.remove('ec-current')
    }
  }, [step, open])

  const last = index === targets.length - 1
  function exit() {
    setTargets([])
    trigger.current?.focus({preventScroll:true})
  }
  const next = () => last ? exit() : setIndex(index+1)
  if (tour) return null
  return <>
    <button className="ec-help" title="Tutorial" aria-label="Tutorial" type="button" ref={trigger} onClick={open ? exit : start} aria-haspopup="dialog" aria-expanded={open}>
      <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden="true"><circle cx="10" cy="10" r="8.5" stroke="currentColor" strokeWidth="1.6"/><path d="M8 6v8l6-4Z" fill="currentColor"/></svg>
      Tutorial
    </button>
    {step && <dialog ref={dialog} className="ec-guide" onCancel={exit} aria-labelledby="ec-guide-title" onKeyDown={e => {
        if (!['ArrowRight','ArrowLeft','Escape'].includes(e.key)) return
        e.stopPropagation()
        e.preventDefault()
        if (e.key === 'Escape') exit()
        if (e.key === 'ArrowRight') next()
        if (e.key === 'ArrowLeft' && index) setIndex(index-1)
      }}>
      <section ref={card} className="ec-card">
        <div className="ec-copy" aria-live="polite" aria-atomic="true">
          <h2 id="ec-guide-title"><span>{index+1} / {targets.length}</span>{step[en ? 3 : 1]}</h2>
          <p>{step[en ? 4 : 2]}</p>
        </div>
        <div className="ec-controls">
          <button type="button" onClick={index ? () => setIndex(index-1) : exit}>{index ? (en ? '← Back' : '← Înapoi') : (en ? 'Skip' : 'Omite')}</button>
          <button type="button" className="ds-btn ec-next" data-variant="primary" data-size="sm" onClick={next}>{last ? (en ? 'Finish ✓' : 'Gata ✓') : (en ? 'Next →' : 'Continuă →')}</button>
          <button type="button" className="ec-close" onClick={exit} aria-label={en ? 'Close tutorial' : 'Închide tutorialul'}>×</button>
        </div>
        <div className="ec-progress" aria-hidden="true"><i style={{transform: 'scaleX('+((index+1)/targets.length)+')'}} /></div>
      </section>
    </dialog>}
  </>
}
