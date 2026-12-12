import { gql } from './control-client'

export interface Done {
  ok: boolean
  error: string | null
  /** The server's code for a refusal (`DUPLICATE`, ...), so a screen can say it in the reader's language. */
  code?: string | null
  data?: Record<string, unknown> | null
}

type Errors = { code: string; message: string }[]
const FAILED = 'Nu s-a putut trimite. Încearcă din nou.'

async function write(query: string, variables: Record<string, unknown>, key: string): Promise<Done> {
  const data = await gql<Record<string, { ok: boolean; data: Record<string, unknown> | null; user_errors: Errors }>>(query, variables)
  const r = data?.[key]
  if (!r) return { ok: false, error: FAILED }
  return r.ok ? { ok: true, error: null, data: r.data } : { ok: false, error: r.user_errors[0]?.message ?? FAILED, code: r.user_errors[0]?.code ?? null }
}

/** One tap on the proposal of the next person after a request missed. */
export const sendProposalTo = (requestId: string): Promise<Done> => write('mutation ScenaProposal($requestId: String!) { scena_dispatchProposal(requestId: $requestId) { ok data user_errors { code message } } }', { requestId }, 'scena_dispatchProposal')
/** Written by the screen when it sees a request unanswered: never by the poll. */
export const settleDispatch = (): Promise<Done> => write('mutation ScenaSettleDispatch { scena_settleDispatch { ok data user_errors { code message } } }', {}, 'scena_settleDispatch')

export interface AnnouncementDraft {
  title: string
  text: string
  target: string
  severity: string
  minutes: number
}
export const sendAnnouncementNow = (a: AnnouncementDraft): Promise<Done> =>
  write('mutation ScenaAnnounce($title: String!, $text: String!, $target: String, $severity: String!, $minutes: Int!) { scena_sendAnnouncement(title: $title, text: $text, target: $target, severity: $severity, minutes: $minutes) { ok data user_errors { code message } } }', { ...a }, 'scena_sendAnnouncement')

export interface AnnouncementRow {
  id: string
  title: string
  text: string
  severity: 'info' | 'atentie' | 'urgent'
  created_at: string
  valid_until: string
  by_label: string
  via: 'ecran' | 'qm'
  shown: number
  active: boolean
  target_label: string
}
export interface AnnouncementPanelData {
  rows: AnnouncementRow[]
  targets: { id: string; label: string; group: 'zona' | 'scena' }[]
}
export const fetchAnnouncementRows = async (): Promise<AnnouncementPanelData | null> => (await gql<{ scena_announcementRows: AnnouncementPanelData | null }>('query ScenaAnnRows { scena_announcementRows }', {}))?.scena_announcementRows ?? null

export interface ParticipantAnnouncement {
  id: string
  title: string
  text: string
  severity: 'info' | 'atentie' | 'urgent'
  target_label: string
  valid_until: string
  targeted: boolean
}
export const fetchAnnouncements = async (barcode: string | null): Promise<{ banner: ParticipantAnnouncement[]; list: ParticipantAnnouncement[] } | null> =>
  (await gql<{ scena_announcements: { banner: ParticipantAnnouncement[]; list: ParticipantAnnouncement[] } }>('query ScenaAnn($barcode: String) { scena_announcements(barcode: $barcode) }', { barcode }))?.scena_announcements ?? null
export const markShown = (id: string): Promise<Done> => write('mutation ScenaShown($id: String!) { scena_announcementShown(id: $id) { ok data user_errors { code message } } }', { id }, 'scena_announcementShown')
