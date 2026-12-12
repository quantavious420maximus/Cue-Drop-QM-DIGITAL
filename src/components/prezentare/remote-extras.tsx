'use client'

import { useEffect, useRef, useState } from 'react'
import { MAP_COMMANDS, type MapCommand } from '../../domain/prezentare/state'
import { useT } from '../../lib/i18n/client'
import { recognitionCtor, type Recognition } from './speech'

/** The stage's 3D map from the phone: the same moves as the buttons on the laptop, sent like a sentence to QM. */
export function MapPad({ onCommand, disabled }: { onCommand: (cmd: MapCommand) => void; disabled: boolean }) {
  const { t } = useT()
  const fly = MAP_COMMANDS.filter((c) => c.startsWith('fly:'))
  const button = (cmd: MapCommand, wide = false) => (
    <button key={cmd} type="button" className="ds-btn pz-map-btn" data-variant="secondary" data-size="lg" data-wide={wide ? 'true' : undefined} disabled={disabled} onClick={() => onCommand(cmd)} data-testid={`remote-map-${cmd.replace(':', '-')}`}>
      {t(`pz.map.${cmd}`)}
    </button>
  )
  return (
    <div className="pz-map" data-testid="remote-map">
      <div className="pz-map-row">{button('overview')}{button('zoom-in')}{button('zoom-out')}</div>
      <div className="pz-map-row">{button('tour')}{button('tour-stop')}</div>
      {button('follow', true)}
      <div className="pz-map-col">{fly.map((c) => button(c, true))}</div>
      <p className="ds-subtitle">{t('pz.map.note')}</p>
    </div>
  )
}

/**
 * Speak to QM from the phone: hold the button and talk, lift the finger, read what the phone understood, send it. The sentence goes the way a typed one goes
 * (to the stage, where QM answers aloud). Nothing is sent without the press on „Send to QM”.
 */
export function VoiceToQm({ onSend }: { onSend: (text: string) => void }) {
  const { t, lang } = useT()
  const [can, setCan] = useState<boolean | null>(null)
  const [listening, setListening] = useState(false)
  const [heard, setHeard] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const rec = useRef<Recognition | null>(null)
  const text = useRef('')

  useEffect(() => {
    const id = setTimeout(() => setCan(recognitionCtor() !== null), 0)
    return () => clearTimeout(id)
  }, [])

  const begin = () => {
    const Ctor = recognitionCtor()
    if (!Ctor || rec.current) return
    const r = new Ctor()
    r.lang = lang === 'en' ? 'en-US' : 'ro-RO'
    r.continuous = true
    r.interimResults = true
    text.current = ''
    setHeard('')
    setProblem(null)
    r.onstart = () => setListening(true)
    r.onresult = (e) => {
      let all = ''
      for (let i = 0; i < e.results.length; i++) all += e.results[i][0].transcript
      text.current = all.trim()
      setHeard(text.current)
    }
    r.onerror = (e) => setProblem(e?.error === 'not-allowed' || e?.error === 'service-not-allowed' ? t('pz.qm.micDenied') : null)
    r.onend = () => {
      setListening(false)
      rec.current = null
      if (text.current === '') setProblem((p) => p ?? t('pz.qm.nothing'))
    }
    rec.current = r
    try {
      r.start()
    } catch {
      rec.current = null
      setProblem(t('pz.qm.micDenied'))
    }
  }
  const end = () => rec.current?.stop()

  if (can === false) return <p className="ds-subtitle" data-testid="remote-voice-none">{t('pz.qm.noMic')}</p>
  return (
    <div className="pz-voice" data-testid="remote-voice">
      <button
        type="button"
        className="pz-voice-btn"
        data-listening={listening ? 'true' : undefined}
        disabled={can === null}
        onPointerDown={(e) => {
          e.preventDefault()
          begin()
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onPointerLeave={() => listening && end()}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) (rec.current ? end : begin)()
        }}
        onContextMenu={(e) => e.preventDefault()}
        data-testid="remote-voice-hold"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" /></svg>
        <span>{listening ? t('pz.qm.listening') : t('pz.qm.mic')}</span>
      </button>
      {heard !== '' && !listening && (
        <div className="pz-voice-heard" data-testid="remote-voice-heard">
          <p>
            <span className="ds-eyebrow">{t('pz.qm.heard')}</span> „{heard}”
          </p>
          <div className="pz-map-row">
            <button type="button" className="ds-btn" data-variant="primary" data-size="lg" onClick={() => { onSend(heard); setHeard('') }} data-testid="remote-voice-send">
              {t('pz.qm.sendHeard')}
            </button>
            <button type="button" className="ds-btn" data-variant="secondary" data-size="lg" onClick={() => setHeard('')}>
              {t('pz.qm.again')}
            </button>
          </div>
        </div>
      )}
      {listening && heard !== '' && <p className="pz-voice-live">{heard}</p>}
      {problem && <p className="ds-subtitle" role="status">{problem}</p>}
    </div>
  )
}
