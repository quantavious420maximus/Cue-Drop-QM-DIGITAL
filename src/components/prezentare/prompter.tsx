'use client'

import { useState } from 'react'
import { BEATS, beatProgress } from '../../domain/prezentare/loop'
import type { PitchStepId } from '../../domain/prezentare/steps'
import { useT } from '../../lib/i18n/client'

/** The four moments of the loop as one bar under the text: the one on show is marked, and filled as far as its steps have gone. */
export function LoopBar({ stepId }: { stepId: PitchStepId | null }) {
  const { t } = useT()
  const at = beatProgress(stepId)
  return (
    <ol className="pz-loop" aria-label={t('pz.loop.label')} data-testid="prompter-loop">
      {BEATS.map((beat, i) => {
        const fill = i < at.index ? 1 : i === at.index ? Math.max(0.12, at.within) : 0
        return (
          <li key={beat} className="pz-loop-beat" data-beat={beat} data-state={i < at.index ? 'done' : i === at.index ? 'now' : 'next'} aria-current={i === at.index ? 'step' : undefined}>
            <span className="pz-loop-track" aria-hidden="true">
              <span className="pz-loop-fill" style={{ transform: `scaleX(${fill})` }} />
            </span>
            <span className="pz-loop-name">{t(`pz.loop.${beat}`)}</span>
          </li>
        )
      })}
    </ol>
  )
}

/**
 * What to say, set large for a phone held on stage. The sentence to say now is lit; a tap on the text moves to the next one. A new step starts again at the
 * first sentence. The buttons of the step stay under it, as on the remote.
 */
export function Prompter({ stepId, lines }: { stepId: PitchStepId | null; lines: string[] }) {
  const { t } = useT()
  // a new step starts again at the first sentence: the remote gives each step its own Prompter (key = the step)
  const [at, setAt] = useState(0)
  return (
    <section className="pz-prompter" aria-label={t('pz.remote.say')} data-testid="prompter">
      <button type="button" className="pz-prompter-text" onClick={() => setAt((i) => (i + 1 < lines.length ? i + 1 : i))} aria-label={t('pz.prompter.next')}>
        {lines.map((line, i) => (
          <span key={i} className="pz-prompter-line" data-testid="prompter-line" data-current={i === at ? 'true' : undefined} data-past={i < at ? 'true' : undefined}>
            {line}
          </span>
        ))}
      </button>
      <LoopBar stepId={stepId} />
    </section>
  )
}
