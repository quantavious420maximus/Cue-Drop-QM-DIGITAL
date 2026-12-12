import { allItems, getItem } from './store'
import type { Store } from '../store'
import type { CreatieRun, CreatieViewer, GalleryItem, ItemKind, RunOutput } from './types'

/** The galleries a viewer may open: every one for the organiser and the owner, else only their own. */
export const mayOpen = (viewer: CreatieViewer, gallery: string): boolean => viewer.seesAll || (!!viewer.gallery && viewer.gallery === gallery)

/** What a viewer sees, newest first; `gallery` narrows it to one of theirs. */
export function visibleItems(store: Store, viewer: CreatieViewer, gallery?: string | null): GalleryItem[] {
  return allItems(store).filter((i) => mayOpen(viewer, i.gallery) && (!gallery || i.gallery === gallery))
}

/** The galleries with something in them that the viewer may open, with how many items each has. */
export function galleriesOf(store: Store, viewer: CreatieViewer): { id: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const i of allItems(store)) if (mayOpen(viewer, i.gallery)) counts.set(i.gallery, (counts.get(i.gallery) ?? 0) + 1)
  if (viewer.gallery && !counts.has(viewer.gallery)) counts.set(viewer.gallery, 0)
  return [...counts].map(([id, count]) => ({ id, count })).sort((a, b) => (a.id === viewer.gallery ? -1 : b.id === viewer.gallery ? 1 : a.id.localeCompare(b.id)))
}

/** Its author and whoever sees every gallery may delete an item. */
export function mayDelete(store: Store, viewer: CreatieViewer, id: string): GalleryItem | null {
  const item = getItem(store, id)
  if (!item) return null
  return viewer.seesAll || (item.author === viewer.author && mayOpen(viewer, item.gallery)) ? item : null
}

export function kindOf(type: string, mime: string): ItemKind {
  const t = `${type} ${mime}`.toLowerCase()
  if (t.includes('image')) return 'image'
  if (t.includes('video')) return 'video'
  if (t.includes('audio')) return 'audio'
  return 'other'
}

/** Where a run's file lives in storage: one folder per gallery and run. */
export const blobKeyOf = (run: Pick<CreatieRun, 'gallery' | 'id'>, file: string): string =>
  `creatie/${run.gallery.replace(/[^a-zA-Z0-9_.-]/g, '_')}/${run.id.replace(/[^a-zA-Z0-9_.-]/g, '_')}/${file.replace(/[^a-zA-Z0-9_.-]/g, '_')}`

export const itemIdOf = (runId: string, file: string): string => `${runId}~${file}`.replace(/[^a-zA-Z0-9_.~-]/g, '_')

export function galleryItem(run: CreatieRun, out: RunOutput, saved: { mime: string; bytes: number }, now: Date): GalleryItem {
  return {
    id: itemIdOf(run.id, out.file), runId: run.id, gallery: run.gallery, author: run.author, tool: run.tool, name: out.name || out.file,
    kind: kindOf(out.type, saved.mime), mime: saved.mime, bytes: saved.bytes, blobKey: blobKeyOf(run, out.file), createdAt: now.toISOString(),
  }
}
