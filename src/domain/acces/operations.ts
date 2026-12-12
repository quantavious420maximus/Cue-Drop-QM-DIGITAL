import { Kind, parse, valueFromASTUntyped, type DocumentNode, type FieldNode, type SelectionSetNode } from 'graphql'
import type { Access } from './access'
import { buyerOf } from './token'

const NODE_KINDS = ['direction', 'department', 'subdepartment', 'workpoint', 'post', 'team']
const isNodeKind = (v: unknown): v is Parameters<ScopeGuard['allows']>[0] => typeof v === 'string' && NODE_KINDS.includes(v)

export type OperationVerdict = { ok: true } | { ok: false; status: 401 | 403; message: string }

/** The operations of the shop that a client may call; everything else in the twin and in the console is the organiser's. */
const CLIENT = new Set([
  'currentStoreProducts', 'storeConfig', 'eps_cart', 'installmentOptionsForCart',
  'eps_createEmptyCart', 'eps_addProductsToCart', 'eps_updateCartItems', 'eps_removeItemFromCart', 'eps_setGuestEmailOnCart', 'eps_applyCouponToCart',
  'setInstallmentsOnCart', 'eps_placeRedirectPaymentOrder',
  'scena_campaigns', 'scena_campaign', 'scena_leaderboard', 'scena_participant', 'scena_joinCampaign', 'scena_connectAccount', 'scena_registerClip',
  'scena_launch', 'scena_queueStatus', 'scena_joinQueue', 'scena_programme', 'scena_live',
  'scena_ask', 'scena_notifications', 'scena_chooseFanOption',
  'scena_locMe', 'scena_locSetConsent', 'scena_locAddFriend', 'scena_locRemoveFriend', 'scena_locSimOutside',
  'scena_announcements', 'scena_announcementShown',
])
/** The location operations that answer for one participant: only that participant's own client session may call them (the password session owns every ticket). */
const PARTICIPANT_LOCATION = new Set(['scena_locMe', 'scena_locSetConsent', 'scena_locAddFriend', 'scena_locRemoveFriend', 'scena_locSimOutside'])
/** Studio: what only an artist's own session does (the consent, the scan, the withdrawal). An organiser session has no act, so these are not its to call. */
const STUDIO_ARTIST_WRITES = new Set(['scena_studioConsent', 'scena_studioScan', 'scena_studioWithdraw'])
const ARTIST = new Set(['scena_live', 'scena_programme', 'scena_reportFromArtist', 'scena_studioArtist', ...STUDIO_ARTIST_WRITES])
/** Studio operations of a post session, and what its post has to be: a content creator, the head of Social Media, or either. */
const STUDIO_POST: Record<string, 'creator' | 'head' | 'either'> = {
  scena_studioModels: 'either',
  scena_studioClips: 'either',
  scena_studioRequestClip: 'creator',
  scena_studioSendClip: 'creator',
  scena_studioDecideClip: 'head',
  scena_studioScheduleClip: 'head',
  scena_studioAttachClip: 'head',
}
const ECHIPA = new Set(['scena_live', 'scena_teamTasks', 'scena_takeTeamTask', 'scena_finishTeamTask'])
/** A session bound to a post: Event Control for its part of the organisation, and the detail pages of what is its own. */
/** Starting, ending and planning an evacuation, and the density thresholds: a post session may call them only when its post is a safety head (`scope.evacuate`); the owner and the organiser always may. */
export const EVACUATE_OPS = ['scena_evacuationPlan', 'scena_evacuationAsk', 'scena_evacuationConfirm', 'scena_evacuationEndAsk', 'scena_evacuationEndConfirm', 'scena_setDensityThresholds']
const POST = new Set(['scena_live', 'scena_control', 'scena_orgNode', 'scena_zone', 'scena_takeControlAction', 'scena_settleControl', 'scena_controlDay', 'scena_issueReplay', 'scena_acceptForecast', 'scena_department', 'scena_post', 'scena_finPanel', 'scena_finance', 'scena_threads', 'scena_thread', 'scena_messageTargets', 'scena_handoffs', 'scena_sendMessage', 'scena_markThreadRead', 'scena_markAllRead', 'scena_createHandoff', 'scena_assignTask', 'scena_advanceHandoff', 'scena_eu', 'scena_euHeartbeat', 'scena_euAnswer', 'scena_euArrive', 'scena_euReport', 'scena_dispatchProposal', 'scena_settleDispatch', 'scena_entryLinks', 'scena_issueLink', 'scena_revokeLink', ...Object.keys(STUDIO_POST), ...EVACUATE_OPS, 'scena_incidentRows', 'scena_incidentLog'])

/** The part of the organisation a post session may open, asked by kind and id (the real rule is `scopeAllows`). */
export interface ScopeGuard {
  /** The post the session is bound to. */
  post_id: string
  allows(kind: 'direction' | 'department' | 'subdepartment' | 'workpoint' | 'post' | 'team', id: string): boolean
  /** Whether the issue with this key is in the session's scope (an unknown key is not). */
  issue(key: string): boolean
  /** Whether the session may read the thread with this id (an unknown id is not readable). Missing: nothing is. */
  thread?(id: string): boolean
  /** Whether the session may open this box of messages (a department, or a post). */
  box?(kind: string, id: string): boolean
  /** Whether the session may see the handoff with this id. */
  handoff?(id: string): boolean
  /** What the post is in Studio. Missing: nothing. */
  studio?: { creator: boolean; head: boolean }
  /** Whether the post is a safety head, who alone may start or end an evacuation. Missing: no. */
  evacuate?: boolean
}

/** Arguments that name a ticket: the client must own it. */
const TICKET_ARGS: Record<string, string> = {
  scena_ask: 'barcode',
  scena_notifications: 'barcode',
  scena_chooseFanOption: 'barcode',
  scena_locMe: 'barcode',
  scena_locSetConsent: 'barcode',
  scena_locAddFriend: 'barcode',
  scena_locRemoveFriend: 'barcode',
  scena_locSimOutside: 'barcode',
}

interface Root {
  name: string
  args: Record<string, unknown>
}

function collect(set: SelectionSetNode, doc: DocumentNode, vars: Record<string, unknown>, out: Root[], seen: Set<string>): void {
  for (const sel of set.selections) {
    if (sel.kind === Kind.FIELD) {
      const f: FieldNode = sel
      out.push({ name: f.name.value, args: Object.fromEntries((f.arguments ?? []).map((a) => [a.name.value, valueFromASTUntyped(a.value, vars)])) })
    } else if (sel.kind === Kind.INLINE_FRAGMENT) {
      collect(sel.selectionSet, doc, vars, out, seen)
    } else if (!seen.has(sel.name.value)) {
      seen.add(sel.name.value)
      const frag = doc.definitions.find((d) => d.kind === Kind.FRAGMENT_DEFINITION && d.name.value === sel.name.value)
      if (frag && frag.kind === Kind.FRAGMENT_DEFINITION) collect(frag.selectionSet, doc, vars, out, seen)
    }
  }
}

/** The root fields of every operation in the document, with their arguments (variables filled in). Null when it does not parse. */
export function rootFields(query: string, variables: Record<string, unknown> = {}): Root[] | null {
  let doc: DocumentNode
  try {
    doc = parse(query)
  } catch {
    return null
  }
  const out: Root[] = []
  for (const d of doc.definitions) if (d.kind === Kind.OPERATION_DEFINITION) collect(d.selectionSet, doc, variables, out, new Set())
  return out
}

/**
 * Whether a session may run a GraphQL request, operation by operation. The owner may run anything. A role may run
 * only the operations of its job, a client only on its own tickets, an artist only for its own act, and everyone
 * only reads the events of their own role. A document that does not parse is refused for a role (the owner's goes on to GraphQL, which says what is wrong).
 */
export function decideOperation(
  access: Access | null,
  request: { query: string; variables?: Record<string, unknown> },
  ownsTicket: (barcode: string) => boolean,
  scope: ScopeGuard | null = null,
): OperationVerdict {
  if (!access) return { ok: false, status: 401, message: 'Neautorizat.' }
  if (access.kind === 'owner') return { ok: true }
  const roots = rootFields(request.query, request.variables ?? {})
  if (roots === null) return { ok: false, status: 403, message: 'Cererea nu poate fi citită.' }
  const { role, sub } = access.claim
  const deny = (name: string): OperationVerdict => ({ ok: false, status: 403, message: `Rolul „${role}” nu poate apela „${name}”.` })
  for (const root of roots) {
    const { name, args } = root
    if (name === '__typename') continue
    // the director's wall frames the pages of every role, so it is the password session's alone, the organiser's role included
    if (name === 'scena_wall') return deny(name)
    // location is the participant's own: an organiser session has no ticket, so the operations about one person's location are not its to call
    if (role === 'organizator' && (PARTICIPANT_LOCATION.has(name) || STUDIO_ARTIST_WRITES.has(name))) return deny(name)
    if (role === 'organizator') continue
    // the marketing team works only in the studio, through its own routes: no GraphQL operation is theirs
    if (role === 'marketing') return deny(name)
    const allowed = role === 'client' ? CLIENT : role === 'artist' ? ARTIST : role === 'post' ? POST : ECHIPA
    if (!allowed.has(name)) return deny(name)
    if (name === 'scena_live') {
      if (args.role !== role) return deny(name)
      const subject = typeof args.subject === 'string' ? args.subject : ''
      if (role === 'artist' && subject !== sub) return deny(name)
      if (role === 'client' && subject !== '' && !ownsTicket(subject)) return deny(name)
    }
    if (role === 'post' && name in STUDIO_POST) {
      const need = STUDIO_POST[name]
      const mine = scope?.studio
      if (!mine || (need === 'creator' && !mine.creator) || (need === 'head' && !mine.head) || (need === 'either' && !mine.creator && !mine.head)) return deny(name)
    }
    // the zone a participant is in is theirs alone: with a barcode, only the client session of that ticket
    if (name === 'scena_announcements' && typeof args.barcode === 'string' && args.barcode !== '' && (buyerOf(access.claim) === null || !ownsTicket(args.barcode))) return deny(name)
    if (role === 'artist' && (name === 'scena_studioArtist' || STUDIO_ARTIST_WRITES.has(name)) && args.act !== sub) return deny(name)
    if (role === 'post' && EVACUATE_OPS.includes(name) && !scope?.evacuate) return deny(name)
    if (role === 'post') {
      // a session bound to a post opens only what the shared scope rule gives it: every id it asks about is checked here and again in the resolver
      if (!scope) return deny(name)
      const id = typeof args.id === 'string' ? args.id : ''
      if (name === 'scena_orgNode' && !(args.kind === 'start' || (isNodeKind(args.kind) && scope.allows(args.kind, id)))) return deny(name)
      if (name === 'scena_department' && !scope.allows('department', id)) return deny(name)
      if (name === 'scena_post' && !scope.allows('post', id)) return deny(name)
      if (name === 'scena_takeControlAction' && (args.byPostId !== scope.post_id || typeof args.issueKey !== 'string' || !scope.issue(args.issueKey))) return deny(name)
      if (name === 'scena_acceptForecast' && (args.byPostId !== scope.post_id || typeof args.alertKey !== 'string')) return deny(name)
      if (name === 'scena_issueReplay' && (typeof args.key !== 'string' || !scope.issue(args.key))) return deny(name)
      if (name === 'scena_settleControl' && (typeof args.issueKey !== 'string' || !scope.issue(args.issueKey))) return deny(name)
      if (name === 'scena_finPanel' && args.level !== 'zone' && !scope.allows('workpoint', id)) return deny(name)
      // messages: a post session writes only as its own post, and opens only the threads, boxes and handoffs its scope gives it
      if (name === 'scena_threads' && args.box != null && (typeof args.box !== 'string' || typeof args.boxId !== 'string' || !scope.box?.(args.box, args.boxId))) return deny(name)
      if ((name === 'scena_thread' || name === 'scena_markThreadRead') && (typeof args.id !== 'string' && typeof args.threadId !== 'string' || !scope.thread?.(String(args.id ?? args.threadId)))) return deny(name)
      if ((name === 'scena_thread' || name === 'scena_markThreadRead' || name === 'scena_markAllRead') && args.box != null && (typeof args.box !== 'string' || typeof args.boxId !== 'string' || !scope.box?.(args.box, args.boxId))) return deny(name)
      if (name === 'scena_handoffs' && !scope.box?.('department', typeof args.department === 'string' ? args.department : '')) return deny(name)
      if (name === 'scena_sendMessage' && (args.fromPostId !== scope.post_id || (typeof args.threadId === 'string' && args.threadId !== '' && !scope.thread?.(args.threadId)))) return deny(name)
      if ((name === 'scena_createHandoff' || name === 'scena_assignTask') && args.fromPostId !== scope.post_id) return deny(name)
      if (name === 'scena_advanceHandoff' && (args.byPostId !== scope.post_id || typeof args.id !== 'string' || !scope.handoff?.(args.id))) return deny(name)
      if (name === 'scena_dispatchProposal' && typeof args.requestId !== 'string') return deny(name)
      if (name === 'scena_issueLink' && (typeof args.postId !== 'string' || !scope.allows('post', args.postId))) return deny(name)
      if (name === 'scena_control' && typeof args.focus === 'string' && args.focus !== '' && !scope.allows('workpoint', args.focus)) return deny(name)
    }
    if (name === 'scena_reportFromArtist' && args.act !== sub) return deny(name)
    const ticketArg = TICKET_ARGS[name]
    if (ticketArg && (role !== 'client' || buyerOf(access.claim) === null || !ownsTicket(String(args[ticketArg] ?? '')))) return deny(name)
  }
  return { ok: true }
}
