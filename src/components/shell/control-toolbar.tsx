'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'

// Keep the server-provided search (including its permissions and keyboard shortcuts)
// inside the control header. The printable briefing still uses the normal top bar.
const Bar = createContext<ReactNode>(null)

export function ControlToolbarSlot({ bar, children }: { bar: ReactNode; children: ReactNode }) {
  const embedded = usePathname() === '/control'
  return <Bar.Provider value={embedded ? bar : null}>{!embedded && bar}{children}</Bar.Provider>
}

export function ControlToolbar() {
  return useContext(Bar)
}
