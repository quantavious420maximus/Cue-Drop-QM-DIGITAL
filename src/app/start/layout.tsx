import type { ReactNode } from 'react'
import { ToolShell } from '../../components/shell/console-shell'

/** A tool of the console menu: a session that has the menu keeps it around this page; everybody else sees the page under the site header. */
export default function StartLayout({ children }: { children: ReactNode }) {
  return <ToolShell zone="start" live>{children}</ToolShell>
}
