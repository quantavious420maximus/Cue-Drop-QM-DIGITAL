import type { Store } from '../store'
import { findPost } from './roles'
import type { DecisionOption, Post } from './types'

/** A post named by its title. `here`: the one at the work point where the procedure plays; else the one at the command building. */
export interface PostRef {
  title: string
  here?: boolean
}

const at = (title: string): PostRef => ({ title, here: true })
const central = (title: string): PostRef => ({ title })

/**
 * Who plays each of the eight live procedures, by the titles of the document, and what they write down. The procedure itself
 * (who notices, who acts first, who is told, who decides, what is recorded) is the document's own text in the store; this adds
 * the posts that fit those words, the place where it plays and the plain options of the decision. All invented for the demo.
 */
export interface ProcedureCast {
  /** The work point where the procedure plays. */
  work_point_id: string
  notices: PostRef
  first_responder: PostRef
  coordinates_with: PostRef[]
  /** The posts the procedure names as deciders, the first one decides in the run. */
  deciders: PostRef[]
  options: DecisionOption[]
  /** The option the run chooses. */
  choose: number
  why: string
  tasks: string[]
  changed: string
}

export const CASTS: Record<string, ProcedureCast> = {
  'proc-1': {
    work_point_id: 'scena-1',
    notices: central('Artist liaison'),
    first_responder: central('Manager backstage'),
    coordinates_with: [central('Director booking'), at('Stage Manager'), central('Manager Event Control'), central('Director comunicare')],
    deciders: [central('Director artistic'), central('Director general')],
    options: [
      { label: 'Mută concertul și anunță publicul', consequence: 'Programul se mută, iar autocarele și sarcinile se mută odată cu el.' },
      { label: 'Scurtează setul și păstrează ora de final', consequence: 'Ora de final rămâne, setul e mai scurt, iar agentul artistului trebuie să accepte.' },
      { label: 'Păstrează programul și așteaptă confirmarea', consequence: 'Nimic nu se schimbă până ajunge artistul.' },
    ],
    choose: 0,
    why: 'Programul rămâne corect pentru public și pentru echipe, iar angajamentele ediției nu se schimbă.',
    tasks: ['Confirmă noua oră cu agentul artistului', 'Publică versiunea nouă a programului'],
    changed: 'Orarul confirmat și versiunea publicată a programului.',
  },
  'proc-2': {
    work_point_id: 'poarta-2',
    notices: at('Operator scanner'),
    first_responder: at('Șef poartă'),
    coordinates_with: [central('Manager infrastructură IT'), central('Ticketing Manager'), central('Crowd Safety Manager'), central('Manager Event Control')],
    deciders: [central('Gate Operations Manager')],
    options: [
      { label: 'Treci la alternativa din plan, scanare locală', consequence: 'Intrarea merge mai departe, iar validările se reconciliază după reluarea conexiunii.' },
      { label: 'Redirecționează publicul către alte porți', consequence: 'Coada se mută la porțile vecine, iar Event Control urmărește aglomerația.' },
    ],
    choose: 0,
    why: 'Alternativa din plan păstrează fluxul public fără să încarce celelalte porți.',
    tasks: ['Notează intervalul fără conexiune', 'Reconciliază validările după reluarea conexiunii'],
    changed: 'Intervalul, porțile afectate și validările de reconciliat.',
  },
  'proc-3': {
    work_point_id: 'scena-3',
    notices: at('Operator cue sheets'),
    first_responder: at('Stage Manager'),
    coordinates_with: [central('Manager Event Control'), central('Manager producție scene'), central('Artist Liaison Lead'), central('Director comunicare')],
    deciders: [central('Director siguranță')],
    options: [
      { label: 'Oprește spectacolul acum', consequence: 'Scena se golește pe cale controlată, iar reluarea cere o decizie nouă.' },
      { label: 'Pauză scurtă, cu publicul anunțat', consequence: 'Spectacolul se reia numai după confirmarea siguranței.' },
    ],
    choose: 1,
    why: 'O pauză scurtă dă timp verificării fără să mute publicul din loc.',
    tasks: ['Transmite decizia scenei prin Stage Manager', 'Anunță publicul și artistul'],
    changed: 'Ora, decidentul, confirmările și condițiile de reluare.',
  },
  'proc-4': {
    work_point_id: 'sector-2',
    notices: at('Agent curățenie teren'),
    first_responder: central('Dispecer medical'),
    coordinates_with: [central('Coordonator medical mobil'), central('Manager Event Control')],
    deciders: [central('Director medical')],
    options: [
      { label: 'Trimite echipa medicală mobilă', consequence: 'Echipa ajunge la sector, iar Event Control deschide drumul de acces.' },
      { label: 'Îndrumă persoana spre postul medical', consequence: 'Persoana e însoțită până la postul medical cel mai apropiat.' },
    ],
    choose: 0,
    why: 'Conduita clinică o stabilește personalul medical, iar echipa mobilă ajunge cea mai repede.',
    tasks: ['Deschide accesul echipei medicale', 'Notează impactul operațional fără date clinice'],
    changed: 'Evidența clinică rămâne separată; în jurnal doar impactul operațional.',
  },
  'proc-5': {
    work_point_id: 'bloc-sanitar-5',
    notices: at('Agent igienizare'),
    first_responder: at('Șef bloc sanitar'),
    coordinates_with: [central('Coordonator service sanitar'), central('Guest Services Manager'), central('Director operațiuni teren')],
    deciders: [central('Manager facilități sanitare')],
    options: [
      { label: 'Cheamă service-ul sanitar și indică blocul vecin', consequence: 'Publicul e îndrumat spre alternativa accesibilă cât durează intervenția.' },
      { label: 'Închide blocul până la remediere', consequence: 'Blocul nu mai primește public, iar Guest Services anunță alternativa.' },
    ],
    choose: 0,
    why: 'Publicul are o alternativă accesibilă, iar intervenția începe imediat.',
    tasks: ['Cheamă service-ul sanitar', 'Anunță alternativa accesibilă'],
    changed: 'Blocul afectat, alternativa accesibilă și ora redeschiderii.',
  },
  'proc-6': {
    work_point_id: 'central',
    notices: central('Brand account manager'),
    first_responder: central('Account Director'),
    coordinates_with: [central('Brand Production Manager'), central('Director juridic'), central('Controller principal')],
    deciders: [central('Director comercial')],
    options: [
      { label: 'Acceptă livrabilul, cu anexă la contract', consequence: 'Costul intră în buget, iar financiarul aprobă impactul.' },
      { label: 'Refuză livrabilul suplimentar', consequence: 'Contractul rămâne neschimbat, iar sponsorul primește o ofertă pentru ediția viitoare.' },
    ],
    choose: 0,
    why: 'Cererea se încadrează în mandatul comercial, cu impactul bugetar aprobat separat.',
    tasks: ['Pregătește anexa la contract', 'Cere aprobarea financiară a costului'],
    changed: 'Costul, aprobarea, anexa și termenul.',
  },
  'proc-7': {
    work_point_id: 'central',
    notices: central('Contabil furnizori'),
    first_responder: central('Șef contabilitate furnizori'),
    coordinates_with: [central('Manager achiziții'), central('Coordonator recepții'), central('Manager contractori')],
    deciders: [central('Director financiar')],
    options: [
      { label: 'Plătește partea necontestată', consequence: 'Diferența rămâne în discuție până la confirmarea recepției.' },
      { label: 'Oprește plata până se confirmă recepția', consequence: 'Nimic nu se plătește până când responsabilul de recepție confirmă prestația.' },
    ],
    choose: 1,
    why: 'Plata se aprobă numai pe baza dovezii de recepție.',
    tasks: ['Cere dovada de recepție', 'Notează diferența contestată'],
    changed: 'Comanda, dovada de recepție, diferența și soluția.',
  },
  'proc-8': {
    work_point_id: 'central',
    notices: central('Analist securitate'),
    first_responder: central('Responsabil securitate IT'),
    coordinates_with: [central('Director juridic'), central('Manager confidențialitate'), central('Director general')],
    deciders: [central('Manager confidențialitate')],
    options: [
      { label: 'Aplică procedura de incident și restrânge accesul', consequence: 'Dosarul are acces restrâns, iar obligațiile de notificare se evaluează.' },
      { label: 'Monitorizează și revino cu o evaluare', consequence: 'Nu se schimbă nimic până la evaluare, cu risc ca termenele să se strângă.' },
    ],
    choose: 0,
    why: 'Procedura de incident cere acces restrâns la dosar de la început.',
    tasks: ['Restrânge accesul la dosar', 'Evaluează obligațiile de notificare'],
    changed: 'Cronologia, sistemele afectate și accesul restrâns la dosar.',
  },
}

export interface ResolvedCast {
  cast: ProcedureCast
  notices: Post
  first_responder: Post
  coordinates_with: Post[]
  deciders: Post[]
}

const resolve = (store: Store, ref: PostRef, point: string): Post | null => findPost(store, ref.title, ref.here ? point : undefined)

/** The posts that play a procedure, at the work point where it plays (or `point`), or null when the store lacks one of them. */
export function resolveCast(store: Store, procedureId: string, point?: string): ResolvedCast | null {
  const cast = CASTS[procedureId]
  if (!cast) return null
  const where = point ?? cast.work_point_id
  const notices = resolve(store, cast.notices, where)
  const first_responder = resolve(store, cast.first_responder, where)
  const coordinates_with = cast.coordinates_with.map((r) => resolve(store, r, where))
  const deciders = cast.deciders.map((r) => resolve(store, r, where))
  if (!notices || !first_responder || coordinates_with.includes(null) || deciders.includes(null)) return null
  return { cast, notices, first_responder, coordinates_with: coordinates_with as Post[], deciders: deciders as Post[] }
}

/** Whether the procedure names this post as one that decides. */
export function namesDecider(store: Store, procedureId: string, point: string, post: Post): boolean {
  return resolveCast(store, procedureId, point)?.deciders.some((p) => p.id === post.id) ?? false
}
