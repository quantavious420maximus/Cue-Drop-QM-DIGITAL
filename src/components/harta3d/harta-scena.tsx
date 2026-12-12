'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import type { MapData } from '../../domain/structura/map-data'
import { Button } from '../ui/button'
import { saveChoice, useChoice, useReducedMotion, useWebgl } from './env'
import { SceneErrorBoundary } from './error-boundary'
import { decideMapMode } from './fallback'
import { Legend } from './legend'
import { overviewHref, pointHref, postHref } from './links'
import type { Scene3DProps } from './scene'

/** The flat map, handed down by the page (drawn on the server): it is what shows while the 3D scene loads and when it cannot run. */
const FlatContext = createContext<ReactNode>(null)
const FlatWhileLoading = () => <>{useContext(FlatContext)}</>

const Scene3D = dynamic<Scene3DProps>(() => import('./scene'), { ssr: false, loading: FlatWhileLoading })

export interface HartaScenaProps {
  data: MapData
  /** The work point whose panel is open. */
  selected: string | null
  /** The flat map, as the page draws it. */
  flat: ReactNode
}

/**
 * The map of the ground: the 3D one when the browser can show it, the flat one otherwise (no WebGL, an error in the canvas, a request for
 * less motion, or the person's own choice, remembered in this browser). It opens the same panels: a work point through `?punct=`,
 * a person on the post page.
 */
export function HartaScena({ data, selected, flat }: HartaScenaProps) {
  const router = useRouter()
  const webgl = useWebgl()
  const reducedMotion = useReducedMotion()
  const choice = useChoice()
  const [canvasError, setCanvasError] = useState(false)
  const [overviewTick, setOverviewTick] = useState(0)
  const [legend, setLegend] = useState(false)
  const mode = decideMapMode({ webgl, reducedMotion, choice, canvasError })
  const department = data.department_id

  const openPoint = useCallback((id: string) => router.push(pointHref(id, department), { scroll: false }), [router, department])
  const openPerson = useCallback((postId: string) => router.push(postHref(postId), { scroll: false }), [router])
  const overview = useCallback(() => router.push(overviewHref(department), { scroll: false }), [router, department])
  const onError = useCallback(() => setCanvasError(true), [])
  function start3d() {
    setCanvasError(false)
    saveChoice('3d')
  }

  return (
    <div className="grid gap-2" data-testid="harta-scena" data-mode={mode.mode}>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {mode.mode === '3d' ? (
          <>
            <Button variant="ghost" onClick={() => setOverviewTick((n) => n + 1)}>Vedere de ansamblu</Button>
            <Button variant="ghost" aria-pressed={legend} onClick={() => setLegend((v) => !v)}>Legendă</Button>
            <Button variant="ghost" onClick={() => saveChoice('plat')}>Hartă plată</Button>
          </>
        ) : (
          mode.offer3d && (
            <>
              {mode.reason === 'reduced-motion' && <span className="text-[var(--muted)]">Ai cerut mai puțină mișcare, așa că arăt harta plată.</span>}
              <Button variant="ghost" onClick={start3d}>{mode.reason === 'reduced-motion' ? 'Pornește harta 3D' : 'Hartă 3D'}</Button>
            </>
          )
        )}
        {mode.mode === 'flat' && mode.reason === 'no-webgl' && <span className="text-[var(--muted)]">Acest browser nu poate desena harta 3D, așa că arăt harta plată.</span>}
        {mode.mode === 'flat' && mode.reason === 'canvas-error' && <span className="text-[var(--muted)]">Harta 3D nu a putut porni, așa că arăt harta plată.</span>}
      </div>
      {mode.mode === '3d' ? (
        <FlatContext.Provider value={flat}>
          <div className="relative aspect-[4/3] max-h-[78vh] min-h-[22rem] w-full overflow-hidden rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-3)]" data-testid="harta-3d">
            <SceneErrorBoundary onError={onError}>
              <Scene3D data={data} selected={selected} animate={mode.animate} overviewTick={overviewTick} onOpenPoint={openPoint} onOpenPerson={openPerson} onOverview={overview} onError={onError} />
            </SceneErrorBoundary>
            {legend && (
              <div className="absolute top-3 left-3">
                <Legend />
              </div>
            )}
            <nav aria-label="Locurile de pe teren">
              <ul className="sr-only">
                {data.work_points.map((w) => (
                  <li key={w.id}>
                    <Link href={pointHref(w.id, department)} scroll={false}>{w.display_name}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </FlatContext.Provider>
      ) : (
        flat
      )}
    </div>
  )
}
