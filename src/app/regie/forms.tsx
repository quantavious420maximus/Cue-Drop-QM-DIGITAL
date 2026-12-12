'use client'

import { useActionState, useTransition } from 'react'
import { useT } from '../../lib/i18n/client'
import { trScenario } from '../../lib/i18n/glossary-scenarios'
import { Button } from '../../components/ui/button'
import { MoreMenu } from '../../components/ds/more-menu'
import { nextStepAction, startScenarioAction, stopScenarioAction, type RegieState } from './actions'

function Message({ state }: { state: RegieState }) {
  const { lang } = useT()
  if (!state) return null
  return 'error' in state ? <p role="alert" className="text-sm text-scarlet-ink">{trScenario(lang, state.error)}</p> : <p role="status" className="text-sm text-ok-ink">{state.done}</p>
}

/** Starting one scenario: the one action in view runs it by itself; step by step and the wall of this scenario wait behind „…”. */
export function StartButtons({ id, disabled, wall }: { id: string; disabled: boolean; /** The address of the wall of this scenario, for a session that may open it. */ wall?: string }) {
  const { t } = useT()
  const [state, action, pending] = useActionState<RegieState, FormData>(startScenarioAction, null)
  return (
    <form action={action} className="grid justify-items-end gap-1">
      <input type="hidden" name="id" value={id} />
      <div className="flex items-center gap-1">
        <Button type="submit" name="mode" value="automat" data-tint="" disabled={pending || disabled}>{t('regie.start.auto')}</Button>
        <MoreMenu label={t('calm.moreActions')}>
          <button type="submit" name="mode" value="manual" disabled={pending || disabled}>{t('regie.start.manual')}</button>
          {wall && <a href={wall}>{t('regie.openWall')}</a>}
        </MoreMenu>
      </div>
      <Message state={state} />
    </form>
  )
}

/** „Pasul următor” and „Oprește” for the run that is going on. */
export function RunControls({ manual }: { manual: boolean }) {
  const { t } = useT()
  const [state, setState] = useActionState<RegieState, 'next' | 'stop'>(async (_prev, what) => (what === 'next' ? nextStepAction() : stopScenarioAction()), null)
  const [pending, start] = useTransition()
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        {manual && <Button type="button" disabled={pending} onClick={() => start(() => setState('next'))}>{t('regie.next')}</Button>}
        <Button type="button" variant="danger" disabled={pending} onClick={() => start(() => setState('stop'))}>{t('regie.stop')}</Button>
      </div>
      <Message state={state} />
    </div>
  )
}
