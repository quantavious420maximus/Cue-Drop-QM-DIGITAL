import { participantKey } from '../clipuri/campaign'
import type { Store } from '../store'
import { allSubmissions } from './store'
import { mayDownload, memberFanId, submissionsOf } from './submissions'
import type { StudioSubmission, SubmissionStatus, TemplateId } from './types'

export interface GalleryRow {
  id: string
  templateId: TemplateId
  status: SubmissionStatus
  reason?: string
  aiLabel: boolean
  downloadHref?: string
  /** The fan may now post it and paste the link. */
  canPost: boolean
  /** The fan's personal campaign code (it tracks the sales the clip brings), shown once approved. */
  code?: string
  campaignId: string
  who?: string
  postUrl?: string
}

const href = (id: string) => `/api/studio/download/${id}`
const participantOf = (store: Store, s: StudioSubmission) => store.participants.get(participantKey(s.campaignId, memberFanId(s.fanId)))

export function fanGallery(store: Store, fanId: string): GalleryRow[] {
  return submissionsOf(store, { fanId }).map((s) => {
    const open = mayDownload(s, fanId, false)
    return {
      id: s.id,
      templateId: s.templateId,
      status: s.status,
      ...(s.reason ? { reason: s.reason } : {}),
      aiLabel: s.aiLabel,
      ...(open ? { downloadHref: href(s.id), code: participantOf(store, s)?.code } : {}),
      canPost: s.status === 'aprobat',
      campaignId: s.campaignId,
      ...(s.postUrl ? { postUrl: s.postUrl } : {}),
    }
  })
}

export function teamGallery(store: Store, status?: SubmissionStatus): GalleryRow[] {
  return allSubmissions(store)
    .filter((s) => status === undefined || s.status === status)
    .map((s) => ({
      id: s.id,
      templateId: s.templateId,
      status: s.status,
      ...(s.reason ? { reason: s.reason } : {}),
      aiLabel: s.aiLabel,
      downloadHref: href(s.id),
      canPost: false,
      campaignId: s.campaignId,
      who: participantOf(store, s)?.display_name ?? s.fanId,
      ...(s.postUrl ? { postUrl: s.postUrl } : {}),
    }))
}

export interface FanCampaign {
  id: string
  title: string
  joined: boolean
  code?: string
  materials: { id: string; title: string; url: string }[]
}

/** The live campaigns a fan can send to, with whether the fan joined. */
export function campaignsFor(store: Store, fanId: string): FanCampaign[] {
  return [...store.campaigns.values()]
    .filter((c) => c.status === 'live')
    .map((c) => {
      const p = store.participants.get(participantKey(c.id, memberFanId(fanId)))
      return { id: c.id, title: c.title, joined: !!p, ...(p ? { code: p.code } : {}), materials: c.materials.map((m) => ({ id: m.id, title: m.title, url: m.url })) }
    })
}
