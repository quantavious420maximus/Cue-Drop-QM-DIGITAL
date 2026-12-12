'use client'

import type { EngineState } from '../../../domain/fanstudio/engine-state'
import { useT } from '../../../lib/i18n/client'

/** The one line under the button when it cannot run: why, and what to do. */
export function EngineNotice({ state }: { state: EngineState }) {
  const { t } = useT()
  if (state === 'ready') return null
  return (
    <p className="ds-subtitle" role="status" data-testid="fs-engine-notice" data-state={state}>
      {t(`fs.engine.${state}`)}
    </p>
  )
}
