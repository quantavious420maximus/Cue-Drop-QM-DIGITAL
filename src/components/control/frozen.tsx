'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { ANCHOR_HINT, PAST_REFUSAL } from '../../domain/control/cursor-shared'
import { Tooltip } from '../ds/tooltip'
import { tr } from '../../lib/i18n/glossary-control'
import { useLang } from '../../lib/i18n/client'

/** True where the session may press „Lucrează de aici” (the simulation, a session that may move the clock): the hint then points to that button. */
export const CanAnchorContext = createContext(false)

/** The one short sentence a frozen control says, in the language of the screen. */
export function useFrozenTip(): string {
  const anchor = useContext(CanAnchorContext)
  return tr(useLang(), anchor ? ANCHOR_HINT : PAST_REFUSAL)
}

/**
 * What cannot be done while the cursor looks at another moment: the children stay in place but nothing in them can be used (`inert`), and a hint
 * says why. Outside that state it is not there at all.
 */
export function Frozen({ on, children, className = '' }: { on: boolean; children: ReactNode; className?: string }) {
  const tip = useFrozenTip()
  if (!on) return <>{children}</>
  return (
    <Tooltip tip={tip} className={className}>
      <span className="frozen" inert data-testid="frozen" aria-disabled="true">
        {children}
      </span>
    </Tooltip>
  )
}
