import { createContext, useContext, useEffect, useRef, type Dispatch, type RefObject } from 'react'
import type { ControlView } from '../../domain/control/view'
import type { CameraMark } from '../harta/ground-map'
import type { ShownCell } from '../../domain/locatie/cells'
import type { SceneModel } from './adapter'
import type { Lighting } from './daylight'
import type { CrowdPlan } from './crowd/types'
import type { Profile } from './crowd/quality'
import type { SceneAction, SceneState } from './state'

/** The parts of the scene that depend only on where the places are, so a new badge never rebuilds them. */
export type StaticParts = Pick<SceneModel, 'quadrants' | 'paths' | 'crowds' | 'queues' | 'trees' | 'poles' | 'garlands' | 'decor' | 'zones' | 'fences'>

/** The zone opened on the map: its outline in the layout square and the work points inside it. */
export interface ZoneFocus {
  id: string
  polygon: [number, number][]
  places: readonly string[]
}

/** The crowd of the people with the location on, as cells of at least twenty (what the organiser gets): drawn as a heatmap on the ground. */
export interface HeatLayer {
  cells: ShownCell[]
  /** The side of a cell, in layout units. */
  cell: number
}

export interface SceneContextValue {
  model: SceneModel
  stat: StaticParts
  state: SceneState
  dispatch: Dispatch<SceneAction>
  /** False when the person asked for less motion: nothing moves by itself and the camera jumps. */
  animate: boolean
  /** What Event Control polled last (the numbers of the places, the issues, the people walking), or null on a map without it. Read in frame callbacks through `useLatest`. */
  control: ControlView | null
  /** Add to `Date.now()` to get the server's time. */
  skewMs: number
  /** The zone opened on the map, or null at the festival level. */
  zone: ZoneFocus | null
  /** The markers of the SIMULATED cameras (null while they are switched off) and the one QM is talking about, whose cone is highlighted. */
  cameras: CameraMark[] | null
  activeCamera: CameraMark | null
  /** The location heatmap, or null while it is off. */
  heat: HeatLayer | null
  /** The light of the hour as it is now (it moves towards the hour of the clock): read it in frame callbacks. */
  light: RefObject<Lighting>
  /** The light the scene started with (for the first draw of the sky and the lights). */
  lightStart: Lighting
  /** The ids of the places inside that zone (empty when none is open): they stay lit and named, the rest dims. */
  zonePlaces: ReadonlySet<string>
  /** The crowd at the simulated instant, or null on a map without Event Control's numbers. */
  plan: CrowdPlan | null
  /** What the quality level allows. */
  profile: Profile
  openPoint(id: string): void
  openPerson(id: string): void
  overview(): void
}

export const SceneContext = createContext<SceneContextValue | null>(null)

export function useScene(): SceneContextValue {
  const v = useContext(SceneContext)
  if (!v) throw new Error('useScene outside the scene')
  return v
}

/** The latest value, readable inside a frame callback without making the callback depend on it. */
export function useLatest<T>(value: T): RefObject<T> {
  const ref = useRef(value)
  useEffect(() => {
    ref.current = value
  })
  return ref
}
