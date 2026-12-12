/**
 * The pitch, as the presenter walks it from the phone: 18 steps in 7 movements (docs/PITCH-SCENARIU.md). Pure data: a step says what the stage screen opens,
 * the one or two sentences the presenter says and the buttons the phone shows. Nothing here reads a clock or a store. It is a different thing from the guided
 * tour (`domain/tour`): its own ids, its own state, and it is driven from another device.
 *
 * To add something in a later wave: add an action to a step (or turn a `pending` one into `open`, `scenario` or `say`). The allow-list of what the stage may
 * open is built from this list, so a new address needs nothing else.
 */
import type { Key } from '../../lib/i18n'
import { STUDIO_DEMO } from '../fanstudio/templates'
import { SEED_CAMPAIGN_ID } from '../clipuri/campaign-id'
import { DEMO_ARTIST_SLUG } from '../mesaj-artist/artists'
import type { Destination } from '../mesaj-artist/types'

export type PitchStepId =
  | 'seara'
  | 'fraza'
  | 'cinci'
  | 'intrarea'
  | 'poarta'
  | 'barul'
  | 'scandalul'
  | 'tranzitia'
  | 'stratul'
  | 'legatura'
  | 'artistul'
  | 'pagina'
  | 'aprobarea'
  | 'roata'
  | 'clipul'
  | 'cumparare'
  | 'arata-bilet'
  | 'codurile'
  | 'biletul'
  | 'cererea'

/** The seven movements of the arc, in order. */
export type Movement = 1 | 2 | 3 | 4 | 5 | 6 | 7
export const MOVEMENTS: readonly Movement[] = [1, 2, 3, 4, 5, 6, 7]

/** The slides the stage can show: one idea each. */
export const SLIDE_IDS = ['seara', 'fraza', 'cinci', 'stratul', 'roata', 'cererea'] as const
export type SlideId = (typeof SLIDE_IDS)[number]
export const isSlideId = (v: string): v is SlideId => (SLIDE_IDS as readonly string[]).includes(v)
export const slideHref = (id: SlideId): string => `/prezentare/s/${id}`

/** Event Control with the map on the whole screen: where the proof is shown and where QM lives. */
export const CONTROL_PATH = '/control'
export const CONTROL_FULL = `${CONTROL_PATH}?ecran=complet`
/** The same room with the report from the ground open: what „pressing the exclamation mark” on the phone shows on the stage. */
export const INCIDENT_PARAM = 'raport'
export const INCIDENT_OPEN = 'incident'
export const CONTROL_INCIDENT = `${CONTROL_FULL}&${INCIDENT_PARAM}=${INCIDENT_OPEN}`
/** The prepared evening of steps 4 to 7 (`domain/scenarii/seara-grea.ts`). */
export const EVENING_SCENARIO = 'seara-grea'

interface ActionBase {
  /** Unique inside its step. */
  id: string
  label: Key
}
export type PitchAction =
  /** The stage opens another address (a page or a slide). */
  | (ActionBase & { kind: 'open'; href: string })
  /** Starts an existing scenario, through the same function Regie uses. */
  | (ActionBase & { kind: 'scenario'; scenario: string })
  /** Takes away the state a prepared scenario left on the screens (the hard evening): the clock and its effects go back. */
  | (ActionBase & { kind: 'scenario-stop'; scenario: string })
  /** A prepared sentence for QM: it is submitted on the stage screen exactly as if it had been typed there. Said in English, the language QM answers in by default. */
  | (ActionBase & { kind: 'say'; text: string })
  /** A link the PHONE itself opens (the stage does not move): the artist's page, where the photo is taken and the voice is recorded with the phone's own camera and microphone. */
  | (ActionBase & { kind: 'phone'; href: string })
  /** The organiser's „Aprobă” on the ready sample of an artist, pressed by the owner from the phone. It needs a sample that is ready: the phone never approves what does not exist. */
  | (ActionBase & { kind: 'approve'; artist: string })
  /** Switches one of the places the approved sample goes to on or off. */
  | (ActionBase & { kind: 'destination'; artist: string; to: Destination })
  /** The stage opens the page of the newest ticket bought during the pitch (where the buyer's clip appears). */
  | (ActionBase & { kind: 'ticket' })
  /**
   * The selfie, on the phone itself: the phone's camera takes the picture, it becomes the artist's portrait through the same route the artist's page uses,
   * and the clip for the demo client is asked for at once. The consent is pressed by the presenter, who is the artist; the app never presses it.
   */
  | (ActionBase & { kind: 'selfie'; artist: string })
  /** Not built yet: the phone shows it disabled, with „urmează”. Never faked. */
  | (ActionBase & { kind: 'pending' })

export interface PitchStep {
  id: PitchStepId
  movement: Movement
  /** Part of the short, five-minute version. */
  inShort: boolean
  title: Key
  /** What the presenter says, one or two sentences. */
  say: readonly Key[]
  /** A stage direction for the presenter (what to do with the hands), when the step has one. */
  note?: Key
  /** What the stage screen opens when the step is entered. */
  href: string
  actions: readonly PitchAction[]
  /** Entering the step opens the newest ticket bought during the pitch instead of `href`, when there is one. */
  opensTicket?: true
}

const k = (id: PitchStepId, part: string): Key => `pz.st.${id}.${part}` as Key
const a = (name: string): Key => `pz.act.${name}` as Key

function step(id: PitchStepId, movement: Movement, inShort: boolean, href: string, says: 0 | 1 | 2, more: { note?: true; actions?: readonly PitchAction[]; opensTicket?: true } = {}): PitchStep {
  return { id, movement, inShort, title: k(id, 'title'), say: says === 0 ? [] : says === 1 ? [k(id, 'say1')] : [k(id, 'say1'), k(id, 'say2')], ...(more.note ? { note: k(id, 'note') } : {}), href, actions: more.actions ?? [], ...(more.opensTicket ? { opensTicket: true as const } : {}) }
}

const CAMPAIGN = `/campanii/${encodeURIComponent(SEED_CAMPAIGN_ID)}`
/** The demo artist's own page, and the organiser's side of „Mesajul artistului”. */
export const ARTIST_PAGE = `/artist/${DEMO_ARTIST_SLUG}`
export const ORGANISER_PAGE = '/consola/mesaj-artist'
/** The organisers' ticket shop, where the demo client buys at the end of the movement. */
export const SHOP_PAGE = '/magazin'
/** The steps of the artist's message: the phone shows what arrived, where the sample and the clip made ahead stand and the newest purchase while one of them is on. */
export const MESSAGE_STEPS: readonly PitchStepId[] = ['pagina', 'aprobarea', 'cumparare', 'arata-bilet', 'biletul']

export const PITCH_STEPS: readonly PitchStep[] = [
  // 1. the hook
  step('seara', 1, true, slideHref('seara'), 2),
  // 2. who we are
  step('fraza', 2, true, slideHref('fraza'), 2),
  step('cinci', 2, false, slideHref('cinci'), 2),
  // 3. the proof: the control room
  step('intrarea', 3, true, CONTROL_FULL, 2, {
    note: true,
    actions: [
      { id: 'seara-pregatita', kind: 'scenario', label: a('evening'), scenario: EVENING_SCENARIO },
      { id: 'opreste-seara', kind: 'scenario-stop', label: a('eveningStop'), scenario: EVENING_SCENARIO },
    ],
  }),
  step('poarta', 3, true, CONTROL_FULL, 2, { note: true, actions: [{ id: 'trimite', kind: 'say', label: a('say.gate'), text: 'QM, send three more people from the gates to help at the northwest gate.' }] }),
  step('barul', 3, false, CONTROL_FULL, 2, {
    note: true,
    actions: [
      { id: 'intreaba', kind: 'say', label: a('say.bar'), text: 'QM, I see an issue at bar six. What is it?' },
      { id: 'aprovizioneaza', kind: 'say', label: a('say.restock'), text: 'Send the restock order.' },
    ],
  }),
  step('scandalul', 3, false, CONTROL_FULL, 2, {
    note: true,
    actions: [
      { id: 'semn', kind: 'open', label: a('marker'), href: CONTROL_INCIDENT },
      { id: 'securitate', kind: 'say', label: a('say.security'), text: 'QM, send security.' },
      { id: 'harta', kind: 'open', label: a('backToMap'), href: CONTROL_FULL },
    ],
  }),
  step('tranzitia', 3, false, CONTROL_FULL, 2),
  // 4. the breadth
  step('stratul', 4, false, slideHref('stratul'), 1),
  step('legatura', 4, false, '/consola/integrare', 2),
  // 5. the money
  step('artistul', 5, false, '/demo/client', 2),
  step('pagina', 5, true, ARTIST_PAGE, 1, {
    note: true,
    actions: [
      { id: 'selfie', kind: 'selfie', label: a('selfie'), artist: DEMO_ARTIST_SLUG },
      { id: 'voce', kind: 'phone', label: a('voiceRecording'), href: ARTIST_PAGE },
      { id: 'organizator', kind: 'open', label: a('organiser'), href: ORGANISER_PAGE },
      { id: 'artist', kind: 'open', label: a('artistPage'), href: ARTIST_PAGE },
    ],
  }),
  step('aprobarea', 5, true, ORGANISER_PAGE, 2, {
    note: true,
    actions: [
      { id: 'aproba', kind: 'approve', label: a('approve'), artist: DEMO_ARTIST_SLUG },
      { id: 'dest-multumire', kind: 'destination', label: a('dest.thanks'), artist: DEMO_ARTIST_SLUG, to: 'thanks' },
      { id: 'dest-continut', kind: 'destination', label: a('dest.content'), artist: DEMO_ARTIST_SLUG, to: 'content' },
      { id: 'dest-promovare', kind: 'destination', label: a('dest.promo'), artist: DEMO_ARTIST_SLUG, to: 'promo' },
    ],
  }),
  step('roata', 5, false, slideHref('roata'), 2),
  step('clipul', 5, false, CAMPAIGN, 2, { note: true, actions: [{ id: 'explodeaza', kind: 'scenario', label: a('clipClimbs'), scenario: 'un-clip-explodeaza' }, { id: 'organizator', kind: 'open', label: a('clipsOrganiser'), href: '/consola/clipuri' }, { id: 'studio', kind: 'open', label: a('studio'), href: STUDIO_DEMO }] }),
  // the demo client buys in the organisers' shop, then the ticket with the clip made ahead goes on the stage
  step('cumparare', 5, true, SHOP_PAGE, 2, { note: true, actions: [{ id: 'magazin', kind: 'open', label: a('shop'), href: SHOP_PAGE }] }),
  step('arata-bilet', 5, true, ORGANISER_PAGE, 2, {
    note: true,
    opensTicket: true,
    actions: [
      { id: 'bilet', kind: 'ticket', label: a('ticket') },
      { id: 'organizator', kind: 'open', label: a('organiser'), href: ORGANISER_PAGE },
    ],
  }),
  // 6. try it yourselves
  step('codurile', 6, false, '/qr', 2),
  step('biletul', 6, true, ORGANISER_PAGE, 1, {
    note: true,
    actions: [
      { id: 'coduri', kind: 'open', label: a('codes'), href: '/qr' },
      { id: 'bilet', kind: 'ticket', label: a('ticket') },
      { id: 'organizator', kind: 'open', label: a('organiser'), href: ORGANISER_PAGE },
    ],
  }),
  // 7. the ask
  step('cererea', 7, true, slideHref('cererea'), 2, { note: true }),
]

export const isPitchStepId = (v: unknown): v is PitchStepId => typeof v === 'string' && PITCH_STEPS.some((s) => s.id === v)
export const stepOf = (id: PitchStepId): PitchStep => PITCH_STEPS.find((s) => s.id === id) as PitchStep
/** The place of a step in the whole script, from 1. */
export const numberOf = (id: PitchStepId): number => PITCH_STEPS.findIndex((s) => s.id === id) + 1

export type PitchLength = 'full' | 'short'
export const isPitchLength = (v: unknown): v is PitchLength => v === 'full' || v === 'short'

/** The steps of one length, in order. */
export const stepsOf = (length: PitchLength): readonly PitchStep[] => (length === 'short' ? PITCH_STEPS.filter((s) => s.inShort) : PITCH_STEPS)

/**
 * The step after (`+1`) or before (`-1`) `from` in the given length, or null at the end. From „not started” the walk begins at the first step (and there is
 * nothing before it). A step that is not part of the short version (the length was switched while standing on it) moves to its nearest neighbour that is.
 */
export function neighbour(from: PitchStepId | null, length: PitchLength, dir: 1 | -1): PitchStepId | null {
  if (from === null) return dir === 1 ? (stepsOf(length)[0]?.id ?? null) : null
  const at = PITCH_STEPS.findIndex((s) => s.id === from)
  for (let i = at + dir; i >= 0 && i < PITCH_STEPS.length; i += dir) if (length === 'full' || PITCH_STEPS[i].inShort) return PITCH_STEPS[i].id
  return null
}

/** Every address the stage screen may be sent to: the steps' own and the ones their `open` actions name, plus the room QM lives in. Nothing else, whoever asks. */
export const ALLOWED_HREFS: ReadonlySet<string> = new Set([CONTROL_FULL, ...PITCH_STEPS.flatMap((s) => [s.href, ...s.actions.flatMap((x) => (x.kind === 'open' ? [x.href] : []))])])

/** The page of one ticket, the only address outside the list the stage may be sent to: the newest ticket bought during the pitch. A barcode is letters, digits and dashes. */
export const ticketHref = (barcode: string): string | null => (/^[A-Za-z0-9][A-Za-z0-9._-]{2,63}$/.test(barcode) ? `/bilet/${barcode}` : null)
export const isTicketHref = (href: string): boolean => href.startsWith('/bilet/') && ticketHref(href.slice('/bilet/'.length)) === href

export const actionOf = (stepId: PitchStepId, actionId: string): PitchAction | null => stepOf(stepId).actions.find((x) => x.id === actionId) ?? null

/** Where the remote can send the stage with one press from a step: the step after, the step before, and what the buttons of the step on show open. The stage fetches these ahead. */
export function nearbyHrefs(at: { stepId: PitchStepId | null; length: PitchLength }): string[] {
  const out = new Set<string>()
  for (const dir of [1, -1] as const) {
    const to = neighbour(at.stepId, at.length, dir)
    if (to) out.add(stepOf(to).href)
  }
  if (at.stepId) for (const a of stepOf(at.stepId).actions) if (a.kind === 'open') out.add(a.href)
  return [...out]
}
