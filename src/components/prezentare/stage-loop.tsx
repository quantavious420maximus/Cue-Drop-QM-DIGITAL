'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { CONTROL_PATH } from '../../domain/prezentare/steps'
import { beatProgress } from '../../domain/prezentare/loop'
import type { PitchStepId } from '../../domain/prezentare/steps'
import { useT } from '../../lib/i18n/client'
import { LoopBar } from './prompter'

/** How long the name of a new moment stays on the stage screen. */
const ANNOUNCE_MS = 2600

/** What the room sees of the loop: a slim bar at the bottom, and the name of each new moment, large, for a moment. Nothing takes a click. */
export function StageLoopView({ stepId, announce, bar = true }: { stepId: PitchStepId | null; announce: boolean; bar?: boolean }) {
  const { t } = useT()
  if (stepId === null) return null
  const at = beatProgress(stepId)
  return (
    <div className="pz-sloop" data-testid="stage-loop" data-hide-in-pane aria-hidden="true">
      {announce && at.beat && (
        <div className="pz-sloop-card" data-testid="stage-loop-title" key={at.beat}>
          <span className="pz-sloop-n">{`${at.index + 1} / 4`}</span>
          <span className="pz-sloop-name">{t(`pz.loop.${at.beat}`)}</span>
        </div>
      )}
      {bar && (
        <div className="pz-sloop-bar">
          <LoopBar stepId={stepId} />
        </div>
      )}
    </div>
  )
}

/** The stage screen's loop: announces a moment when the pitch enters it, not on every step inside it. */
export function StageLoop({ stepId }: { stepId: PitchStepId | null }) {
  const beat = stepId === null ? null : beatProgress(stepId).beat
  const last = useRef<string | null>(null)
  const [announce, setAnnounce] = useState(false)
  useEffect(() => {
    if (beat === last.current) return
    last.current = beat
    if (beat === null) return
    const on = setTimeout(() => setAnnounce(true), 0)
    const off = setTimeout(() => setAnnounce(false), ANNOUNCE_MS)
    return () => {
      clearTimeout(on)
      clearTimeout(off)
    }
  }, [beat])
  // Event Control fills the screen with its own bars: there only the name of a new moment shows
  const onControl = usePathname() === CONTROL_PATH
  return <StageLoopView stepId={stepId} announce={announce} bar={!onControl} />
}
