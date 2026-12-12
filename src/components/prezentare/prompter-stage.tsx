'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { follow, wordsOf } from '../../domain/prezentare/follow'
import type { PitchStepId } from '../../domain/prezentare/steps'
import { useT } from '../../lib/i18n/client'
import { LoopBar } from './prompter'
import { recognitionCtor } from './speech'

type Pace = 'tap' | 'pace' | 'voice'

/** About 155 words a minute: a calm stage pace. */
const WORD_MS = 390

/**
 * The prompter on the whole phone screen, held on stage. Word by word: the words said go dim, the one to say now is lit and kept in the middle of the screen.
 * It moves on by a tap (to the next sentence), at a steady pace, or by following the voice where the browser can hear (Chrome, Safari). The step's own
 * buttons stay on the remote; here there is only „Back” and „Next”, under the thumb.
 */
export function PrompterStage({ stepId, title, count, lines, onBack, onNext, onClose }: { stepId: PitchStepId; title: string; count: string; lines: string[]; onBack: () => void; onNext: () => void; onClose: () => void }) {
  const { t, lang } = useT()
  const words = useMemo(() => wordsOf(lines), [lines])
  const [at, setAt] = useState(0)
  const [pace, setPace] = useState<Pace>('tap')
  const [playing, setPlaying] = useState(false)
  const [canHear, setCanHear] = useState(false)
  const [hearing, setHearing] = useState(false)
  const current = useRef<HTMLSpanElement>(null)
  const atRef = useRef(0)
  useEffect(() => {
    atRef.current = at
  }, [at])

  useEffect(() => {
    const id = setTimeout(() => setCanHear(recognitionCtor() !== null), 0)
    return () => clearTimeout(id)
  }, [])

  // the word to say now stays in the middle of the screen
  useEffect(() => {
    current.current?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [at])

  // a steady pace
  useEffect(() => {
    if (pace !== 'pace' || !playing) return
    const id = setInterval(() => setAt((i) => Math.min(words.length, i + 1)), WORD_MS)
    return () => clearInterval(id)
  }, [pace, playing, words.length])

  // following the voice: every piece heard moves the light forward, never back
  useEffect(() => {
    if (pace !== 'voice' || !playing) return
    const Ctor = recognitionCtor()
    if (!Ctor) return
    const rec = new Ctor()
    rec.lang = lang === 'en' ? 'en-US' : 'ro-RO'
    rec.continuous = true
    rec.interimResults = true
    let alive = true
    let base = atRef.current
    rec.onresult = (e) => {
      let heard = ''
      for (let i = e.resultIndex; i < e.results.length; i++) heard += ` ${e.results[i][0].transcript}`
      const next = follow(words, base, heard)
      if (next > atRef.current) setAt(next)
      if (e.results[e.results.length - 1]?.isFinal) base = Math.max(base, next)
    }
    rec.onend = () => {
      if (alive) {
        base = atRef.current
        try {
          rec.start()
        } catch {
          setHearing(false)
        }
      }
    }
    rec.onerror = () => setHearing(false)
    rec.onstart = () => setHearing(true)
    try {
      rec.start()
    } catch {
      // the browser refused (no permission, another recogniser running): the hint says the microphone is off
    }
    return () => {
      alive = false
      rec.stop()
      setHearing(false)
    }
  }, [pace, playing, lang, words])

  const nextSentence = () => {
    const line = words[at]?.line ?? -1
    const i = words.findIndex((w, k) => k > at && w.line > line)
    setAt(i === -1 ? words.length : i)
  }
  const done = at >= words.length

  return (
    <div className="pz-pstage" role="dialog" aria-modal="true" aria-label={t('pz.prompter.full')} data-testid="prompter-stage" data-pace={pace} data-playing={playing ? 'true' : undefined}>
      <header className="pz-pstage-top">
        <div className="min-w-0">
          <p className="pz-pstage-title">{title}</p>
          <p className="pz-pstage-count">{count}</p>
        </div>
        <button type="button" className="pz-pstage-close" onClick={onClose} data-testid="prompter-stage-close">
          {t('pz.prompter.exit')}
        </button>
      </header>
      <button type="button" className="pz-pstage-text" onClick={nextSentence} aria-label={t('pz.prompter.next')} data-testid="prompter-stage-text">
        {words.length === 0 && <span className="pz-pstage-empty">{t('pz.remote.noSay')}</span>}
        {words.map((w, i) => (
          <span key={i} ref={i === at ? current : undefined} className="pz-pstage-word" data-state={i < at ? 'said' : i === at ? 'now' : 'next'} data-line-start={i > 0 && words[i - 1].line !== w.line ? 'true' : undefined} data-testid="prompter-word">
            {w.text}{' '}
          </span>
        ))}
        {done && words.length > 0 && <span className="pz-pstage-done">{t('pz.prompter.done')}</span>}
      </button>
      <footer className="pz-pstage-foot">
        <LoopBar stepId={stepId} />
        <div className="pz-pstage-modes" role="radiogroup" aria-label={t('pz.prompter.pace')}>
          {(['tap', 'pace', ...(canHear ? (['voice'] as const) : [])] as Pace[]).map((p) => (
            <button key={p} type="button" role="radio" aria-checked={pace === p} className="pz-pstage-mode" onClick={() => { setPace(p); setPlaying(p !== 'tap') }} data-testid={`prompter-pace-${p}`}>
              {t(`pz.prompter.pace.${p}`)}
            </button>
          ))}
          {pace !== 'tap' && (
            <button type="button" className="pz-pstage-play" onClick={() => setPlaying((v) => !v)} data-testid="prompter-play">
              {playing ? t('pz.prompter.pause') : t('pz.prompter.play')}
            </button>
          )}
        </div>
        {pace === 'voice' && <p className="pz-pstage-hint" role="status">{t(hearing ? 'pz.prompter.hearing' : 'pz.prompter.notHearing')}</p>}
        <div className="pz-pstage-nav">
          <button type="button" className="ds-btn" data-variant="secondary" data-size="lg" onClick={onBack} data-testid="prompter-stage-back">
            {t('pz.remote.back')}
          </button>
          <button type="button" className="ds-btn" data-variant="primary" data-size="lg" onClick={onNext} data-testid="prompter-stage-next">
            {t('pz.remote.next')}
          </button>
        </div>
      </footer>
    </div>
  )
}
