import type { ReactNode } from 'react'
import { LinkTabs } from '../ds/page'
import { posterFont } from './font'
import './fanstudio.css'

export interface StudioTab {
  id: string
  label: string
  href: string
}

/**
 * The one studio frame, the same for a fan in Frontrow and for the organiser's marketing team in the console: the poster heading, the tabs, the
 * tab's content and the prompt dock at the bottom. Only the tabs differ: the team has „To approve” (and the organiser „Settings”) as well.
 */
/** `app`: the Creație studio is the page itself, edge to edge under the console bar, with the tabs as a thin strip above it and no poster heading. */
export function StudioShell({ title, lead, tabs, current, testId, note, dock, app = false, children }: { title: string; lead: string; tabs: StudioTab[]; current: string; testId: string; note?: ReactNode; dock?: ReactNode; app?: boolean; children: ReactNode }) {
  return (
    <div className={`fs-root ${posterFont.variable}${app ? ' fs-app' : ''}`} data-testid={testId} data-tab={current}>
      {app ? <h1 className="fs-sr">{title}</h1> : (
        <header className="fs-head">
          <h1 className="fs-head-title">{title}</h1>
          <p className="fs-head-lead">{lead}</p>
        </header>
      )}
      {note}
      {tabs.length > 1 && <LinkTabs label={title} scroll items={tabs.map((x) => ({ href: x.href, label: x.label, current: x.id === current }))} />}
      {children}
      {dock}
    </div>
  )
}
