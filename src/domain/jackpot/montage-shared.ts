import type { AssetRef, MontagePlan } from './montage-plan'
import type { Storyboard } from './types'

export const SHOTS_MAX = 90
export const ASSETS_MAX = 24
export const NAME_MAX = 60

export const round2 = (x: number): number => Math.round(x * 100) / 100
/** A file name as the storyboard keeps it: no control characters, no path, at most `NAME_MAX` characters. */
export const fileName = (v: unknown): string => String(typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f]/g, '').split(/[\\/]/).pop()!.trim().slice(0, NAME_MAX)

/** Whether the file of a clip may be handed out: only once a human approved it. */
export const downloadable = (status: string): boolean => status === 'aprobat' || status === 'programat' || status === 'publicat'

/** The storyboard of a plan, made in the browser that made the clip: the shots, the names of the pictures the creator chose and the lines on screen (the labels „before” and „after” are the template's own and are left out). */
export function storyboardOf(plan: MontagePlan, assets: { label: string; ref: AssetRef }[]): Storyboard {
  return {
    shots: plan.cuts.slice(0, SHOTS_MAX).map((c) => ({ s: round2(c.start), e: round2(c.end), a: c.asset })),
    assets: assets.slice(0, ASSETS_MAX).map((a) => ({ name: fileName(a.label), kind: a.ref.kind })),
    cues: plan.texts.filter((x) => x.role !== 'label').map((x) => ({ s: round2(x.start), e: round2(x.end), text: x.text })),
  }
}
