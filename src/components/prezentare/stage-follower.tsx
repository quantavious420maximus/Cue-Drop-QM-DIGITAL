'use client'

import './prezentare.css'
import { usePathname, useRouter } from 'next/navigation'
import { useCallback, useRef, useState } from 'react'
import { tokenOf, type PitchState } from '../../domain/prezentare/state'
import { CONTROL_PATH, nearbyHrefs } from '../../domain/prezentare/steps'
import { useT } from '../../lib/i18n/client'
import { sendAck } from '../../lib/prezentare-client'
import { appliedToken, mapToken, offerMap, offerSay, saidToken, setAppliedToken, setMapToken, setSaidToken, setStage, STAGE_VIEW_EVENT, useIsStage } from './stage-store'
import { StageLoop } from './stage-loop'
import { usePitchPoll } from './use-pitch'

const pathOf = (href: string): string => href.split('?')[0]

/**
 * The stage screen follows the remote. Mounted once, in the root layout. In a browser that was not marked as the stage screen (on /prezentare/ecran) it does
 * nothing at all: no request, nothing drawn. In the one that was, it asks a little more than once a second where the pitch is, goes to the page the remote chose when that is
 * news, says so to the server, and hands QM a relayed sentence when Event Control is on the screen. Between two presses the screen is the presenter's: a click
 * on the laptop is never undone.
 */
export function StageFollower() {
  const path = usePathname()
  const stage = useIsStage() && path !== '/prezentare/tv' && path !== '/telecomanda/live'
  const router = useRouter()
  const { t } = useT()
  const acking = useRef<string | null>(null)
  // the step on show, for the loop the room sees at the bottom of the screen
  const [stepId, setStepId] = useState<PitchState['stepId']>(null)

  const apply = useCallback(
    (state: PitchState) => {
      setStepId(state.stepId)
      const token = tokenOf(state)
      if (token !== appliedToken()) {
        setAppliedToken(token)
        const here = `${window.location.pathname}${window.location.search}`
        if (state.href !== '' && here !== state.href) {
          if (pathOf(state.href) !== window.location.pathname) router.push(state.href)
          else if (window.location.pathname === CONTROL_PATH) {
            // Event Control with another view in its address (the map on the whole screen, the report from the ground open): the room reads the view from the
            // address when told, so the map is not loaded again
            window.history.pushState(null, '', state.href)
            window.dispatchEvent(new Event(STAGE_VIEW_EVENT))
          } else window.location.assign(state.href) // any other page reads its address only when it loads
        }
        // the pages the next press will most likely ask for are fetched ahead, so the move itself does not wait for them
        for (const href of nearbyHrefs(state)) if (pathOf(href) !== window.location.pathname) router.prefetch(href)
      }
      // said until the server has it (a lost answer is said again at the next poll), one at a time
      if (state.rev > state.ackRev && acking.current !== token) {
        acking.current = token
        void sendAck(state).finally(() => {
          if (acking.current === token) acking.current = null
        })
      }
      const sayToken = state.say ? `${state.epoch}|${state.say.rev}` : ''
      const said = saidToken()
      // a sentence relayed before this screen began to follow is old news: it is noted, not submitted
      if (said === null) setSaidToken(sayToken)
      else if (state.say && said !== sayToken && window.location.pathname === CONTROL_PATH) offerSay({ token: sayToken, text: state.say.text })
      // a command for the 3D map, the same way: old news when this screen starts following, then each one once, taken by the map when it is there
      const mapTok = state.map ? `${state.epoch}|${state.map.rev}` : ''
      const moved = mapToken()
      if (moved === null) setMapToken(mapTok)
      else if (state.map && moved !== mapTok) offerMap({ token: mapTok, cmd: state.map.cmd })
    },
    [router],
  )

  const online = usePitchPoll(stage, apply, true)
  if (!stage) return null
  return (
    <>
    <StageLoop stepId={stepId} />
    <div className="pz-chip" role="status" data-testid="stage-chip" data-online={online} data-hide-in-pane>
      <span className="pz-chip-dot" aria-hidden="true" />
      <span>{t(online ? 'pz.stage.chip' : 'pz.stage.chip.offline')}</span>
      <button type="button" className="pz-chip-stop" aria-label={t('pz.stage.chip.stop')} title={t('pz.stage.chip.stop')} onClick={() => setStage(false)} data-testid="stage-chip-stop">
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M7 7l10 10M17 7 7 17" /></svg>
      </button>
    </div>
    </>
  )
}
