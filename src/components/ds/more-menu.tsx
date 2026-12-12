'use client'

import type { ReactNode } from 'react'
import { Popover } from './popover'

/** The other actions of a row or of a region, behind one „…” button, so one action stays in view. */
export function MoreMenu({ label, children, align = 'right', testId }: { /** The accessible name of the button, e.g. „Mai multe acțiuni”. */ label: string; children: ReactNode | ((close: () => void) => ReactNode); align?: 'left' | 'right'; testId?: string }) {
  return (
    <Popover label={<span aria-hidden="true">…</span>} triggerLabel={label} triggerTestId={testId} align={align} variant="quiet" triggerClass="ds-moremenu-btn" panelClass="ds-moremenu">
      {children}
    </Popover>
  )
}
