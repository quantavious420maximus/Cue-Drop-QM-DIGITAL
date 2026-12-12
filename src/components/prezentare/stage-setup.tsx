'use client'

import './prezentare.css'
import { useT } from '../../lib/i18n/client'
import { Badge } from '../ds/badge'
import { Button } from '../ds/button'
import { setStage, useIsStage } from './stage-store'

/** The one switch of /prezentare/ecran: this browser becomes the stage screen, or stops being it. The choice stays in this browser only. */
export function StageSetup() {
  const { t } = useT()
  const on = useIsStage()
  return (
    <div className="grid justify-items-start gap-3" data-testid="stage-setup" data-on={on}>
      <p role="status" className="flex flex-wrap items-center gap-2">
        <Badge tone={on ? 'ok' : 'neutral'} pill>{t(on ? 'pz.stage.on' : 'pz.stage.off')}</Badge>
      </p>
      {on ? (
        <Button variant="secondary" size="lg" onClick={() => setStage(false)} data-testid="stage-disable">{t('pz.stage.disable')}</Button>
      ) : (
        <Button size="lg" onClick={() => setStage(true)} data-testid="stage-enable">{t('pz.stage.enable')}</Button>
      )}
    </div>
  )
}
