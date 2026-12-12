import { ROLE_LABEL } from '../domain/acces/roles'
import type { PaneRole } from '../domain/scenarii/types'
import type { WallPane, WallState } from '../domain/scenarii/wall-types'
import { withPaneFlag } from './pane'

const FIELDS = `layout step_index done
  run { scenario_id started_at done_steps mode status }
  scenario { id title summary steps }
  current { label actor caption decision watch }
  next { label actor caption }
  panes { id role title href }
  evacuation { zone exercise minutes }`

export const WALL_QUERY = `query ScenaWall($scenario: String, $layout: String) { scena_wall(scenario: $scenario, layout: $layout) { ${FIELDS} } }`

export const wallRequest = (scenario: string | null, layout: string): { query: string; variables: { scenario: string | null; layout: string } } => ({ query: WALL_QUERY, variables: { scenario, layout } })

/** The wall's answer, or null for anything else (an error, null for a session that is not the owner's, an empty body). */
export function parseWall(body: unknown): WallState | null {
  const w = (body as { data?: { scena_wall?: unknown } } | null)?.data?.scena_wall as Partial<WallState> | null | undefined
  if (!w || typeof w !== 'object' || !Array.isArray(w.panes) || typeof w.step_index !== 'number' || typeof w.done !== 'boolean') return null
  return w as WallState
}

/**
 * The new list of panes, but with the old object for every pane whose address did not change, and the old list itself when
 * nothing changed. The frame of such a pane gets the same `src` again and is not reloaded.
 */
export function keepUnchanged(before: WallPane[], after: WallPane[]): WallPane[] {
  const merged = after.map((p) => {
    const old = before.find((b) => b.id === p.id)
    return old && old.href === p.href && old.role === p.role && old.title === p.title ? old : p
  })
  return merged.length === before.length && merged.every((p, i) => p === before[i]) ? before : merged
}

export const frameSrc = (href: string): string => withPaneFlag(href)

/** The pane whose step has just landed is `actor`; the one whose turn it is next is `next`. */
export function highlightOf(wall: WallState, id: string): 'actor' | 'next' | null {
  if (wall.current?.actor === id) return 'actor'
  if (wall.next?.actor === id) return 'next'
  return null
}

/** Panes that visibly change after the step that has just landed pulse once. */
export const pulses = (wall: WallState, id: string): boolean => wall.step_index > 0 && !!wall.current?.watch.includes(id)

export function stepLine(wall: WallState): string {
  if (!wall.scenario) return 'Alege un scenariu'
  if (wall.step_index === 0) return `Gata de pornire, ${wall.scenario.steps} pași`
  const base = `Pasul ${wall.step_index} din ${wall.scenario.steps}`
  if (!wall.done) return base
  return wall.run?.status === 'oprit' ? `${base}, scenariul s-a oprit` : `${base}, scenariul s-a terminat`
}

export const PHONE_WIDTH = 390

export interface PaneCell {
  pane: WallPane
  kind: 'phone' | 'window'
  /** Fixed width in pixels for a phone, null for a window that shares what is left. */
  width: number | null
}

/** Clients are framed like a phone, in portrait; everything else like a laptop window. */
export const gridPlan = (panes: WallPane[]): PaneCell[] => panes.map((pane) => (pane.role === 'client' ? { pane, kind: 'phone', width: PHONE_WIDTH } : { pane, kind: 'window', width: null }))

export const paneRoleLabel = (role: PaneRole): string => (role === 'public' ? 'Public' : ROLE_LABEL[role])
