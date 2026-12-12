import { GAP_LABEL, type Gap } from '../recomandari/types'
import { showSlotTime } from '../logistica/time'
import { actSlug, actsOf } from '../logistica/acts'
import { CHOICE_LABEL, minutesText, REASON_LABEL, TEAM_LABEL, type FanChoiceKind, type ReportReason, type Team } from '../incident/types'
import type { Role } from '../acces/roles'
import type { Store } from '../store'
import type { JournalEvent } from '../types'
import { ticketing } from '../platform'
import { messageArtist } from '../mesaj-artist/artists'

export interface Shown {
  title: string
  detail: string
  href: string
}

/** `null`: not for this role. `quiet`: the page should read its data again, but there is nothing to say. */
export type Verdict = Shown | 'quiet' | null

const clip = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text)
const str = (v: unknown): string => (typeof v === 'string' ? v : v === null || v === undefined ? '' : String(v))
const num = (v: unknown): number => (typeof v === 'number' ? v : Number(v) || 0)
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

const QUIET_FOR_ALL = new Set(['clip.snapshot', 'queue.joined', 'queue.admitted', 'order.placed', 'support.case_closed', 'clip.reviewed', 'task.status', 'notification.read', 'support.answered'])

/** How the artist's report reads in the organiser's list. */
function reportTitle(data: Record<string, unknown>): string {
  const name = str(data.act_name)
  return data.kind === 'anulare' ? `${name} nu mai poate ajunge` : `${name} întârzie ${minutesText(num(data.minutes))}`
}

function reportDetail(data: Record<string, unknown>): string {
  const reason = data.reason ? `Motiv: ${REASON_LABEL[str(data.reason) as ReportReason] ?? str(data.reason)}.` : ''
  return [reason, 'Hotărăște ce se întâmplă mai departe.'].filter(Boolean).join(' ')
}

/**
 * What one journal event says to one role. Nothing here reads a person's name or e-mail address: the client's
 * view in particular only ever says what the festival changed and what the client's own ticket did.
 * `subject` is the ticket's barcode for a client and the act's id for an artist.
 */
export function showEvent(store: Store, e: JournalEvent, role: Role, subject: string | undefined): Verdict {
  const d = e.data
  if (QUIET_FOR_ALL.has(e.type)) return role === 'artist' || role === 'echipa' ? null : 'quiet'
  const own = (key: string) => subject !== undefined && subject !== '' && e.subject === `${key}:${subject}`

  switch (e.type) {
    case 'ticket.issued': {
      if (role !== 'organizator') return null
      const name = ticketing(store).product(str(d.sku))?.name ?? str(d.sku)
      return { title: 'Bilet nou vândut', detail: `${name}, comanda ${str(d.order)}.`, href: '/consola' }
    }
    case 'artist.reported': {
      if (role === 'organizator') return { title: reportTitle(d), detail: reportDetail(d), href: `/consola/incident/${str(d.report_id)}` }
      if (role === 'artist' && str(d.act) === subject) return { title: 'Anunțul tău a ajuns la organizator', detail: 'Primești răspunsul aici, imediat ce hotărăște.', href: `/artist/${str(d.act)}` }
      return null
    }
    case 'incident.decided': {
      const kind = str(d.kind)
      if (role === 'organizator') return { title: 'Hotărârea a plecat la echipă', detail: `${str(d.option_label)}. ${plural(num(d.tasks), 'sarcină', 'sarcini')}, ${plural(num(d.tickets), 'bilet anunțat', 'bilete anunțate')}.`, href: `/consola/incident/${str(d.report_id)}` }
      if (role === 'echipa') return { title: 'Sarcini noi de la organizator', detail: `${plural(num(d.tasks), 'sarcină nouă', 'sarcini noi')} pentru „${str(d.act_name)}”.`, href: '/echipa' }
      if (role === 'artist' && str(d.act) === subject) return { title: 'Organizatorul a hotărât', detail: `${str(d.option_label)}.`, href: `/artist/${str(d.act)}` }
      // a move already has its own „slot.moved” notice
      if (role === 'client' && (kind === 'anuleaza' || kind === 'inlocuieste')) return { title: 'Programul s-a schimbat', detail: `Festivalul a publicat o modificare pentru „${str(d.act_name)}”.`, href: '/program' }
      return null
    }
    case 'incident.notified': {
      if (role === 'client' && own('ticket')) return { title: 'Mesaj pentru biletul tău', detail: `Programul s-a schimbat pentru „${str(d.act_name)}”. Poți alege ce faci mai departe.`, href: `/bilet/${subject}` }
      return null
    }
    case 'team.task_created':
      return role === 'echipa' || role === 'organizator' ? 'quiet' : null
    case 'team.task_status': {
      const done = d.to === 'gata'
      const shown: Shown = { title: done ? 'Sarcină terminată' : 'Sarcină preluată', detail: `${TEAM_LABEL[str(d.team) as Team] ?? str(d.team)}: ${clip(str(d.title), 90)}`, href: role === 'echipa' ? '/echipa' : `/consola/incident/${str(d.report_id)}` }
      if (role === 'organizator' || role === 'echipa') return shown
      return role === 'artist' && str(d.act) === subject ? 'quiet' : null
    }
    case 'incident.resolved': {
      if (role === 'organizator') return { title: 'Incident rezolvat', detail: `Echipele au terminat tot pentru „${str(d.act_name)}”.`, href: `/consola/incident/${str(d.report_id)}` }
      if (role === 'echipa') return { title: 'Incident rezolvat', detail: `Toate sarcinile pentru „${str(d.act_name)}” sunt gata.`, href: '/echipa' }
      if (role === 'artist' && str(d.act) === subject) return { title: 'Totul e rezolvat', detail: 'Echipele au terminat ce aveau de făcut pentru tine.', href: `/artist/${str(d.act)}` }
      return null
    }
    case 'fan.chose': {
      if (role === 'organizator') return { title: 'Un fan a ales', detail: CHOICE_LABEL[str(d.choice) as FanChoiceKind] ?? str(d.choice), href: `/consola/incident/${str(d.report_id)}` }
      if (role === 'client' && own('ticket')) return { title: 'Alegerea ta a fost înregistrată', detail: CHOICE_LABEL[str(d.choice) as FanChoiceKind] ?? str(d.choice), href: `/bilet/${subject}` }
      return null
    }
    case 'slot.moved': {
      const act = str(d.act)
      const text = `${act}: de la ${showSlotTime(str(d.from))} la ${showSlotTime(str(d.to))}.`
      if (role === 'client') return { title: 'Programul s-a schimbat', detail: text, href: '/program' }
      if (role === 'organizator') return { title: 'Program mutat', detail: text, href: '/consola/logistica' }
      if (role === 'artist' && actSlug(act) === subject) return { title: 'Ora ta s-a schimbat', detail: `Acum începi pe ${showSlotTime(str(d.to))}.`, href: `/artist/${subject}` }
      return null
    }
    case 'studio.scan_submitted': {
      const name = actsOf(store).find((a) => a.slug === str(d.act))?.name ?? str(d.act)
      if (role === 'organizator') return { title: 'Scanare nouă de aprobat', detail: `${name} a trimis cele trei imagini (doar nume, mărime și amprentă).`, href: '/consola/studio' }
      return role === 'artist' && str(d.act) === subject ? { title: 'Scanarea ta a ajuns la organizator', detail: 'Vezi aici cum merge.', href: `/artist/${str(d.act)}` } : null
    }
    case 'studio.scan_decided': {
      if (role === 'artist' && str(d.act) === subject) return { title: d.approved ? 'Scanarea ta e aprobată' : 'Scanarea ta a fost respinsă', detail: d.approved ? 'Modelul de demo se pregătește.' : 'Motivul e pe pagina ta.', href: `/artist/${str(d.act)}` }
      return role === 'organizator' ? 'quiet' : null
    }
    case 'studio.consent_withdrawn': {
      const name = actsOf(store).find((a) => a.slug === str(d.act))?.name ?? str(d.act)
      if (role === 'organizator') return { title: 'Acord retras în Studio', detail: `${name}: modelul e marcat retras, ${plural(num(d.clips_stopped), 'clip oprit', 'clipuri oprite')}.`, href: '/consola/studio' }
      return role === 'artist' && str(d.act) === subject ? 'quiet' : null
    }
    case 'studio.consent_given':
    case 'studio.clip_requested':
    case 'studio.clip_sent':
    case 'studio.clip_scheduled':
    case 'studio.clip_attached':
    case 'studio.clip_stopped':
      return role === 'organizator' ? 'quiet' : null
    case 'studio.clip_decided':
      return role === 'artist' && str(d.act) === subject && d.approved ? { title: 'Un clip cu tine a fost aprobat', detail: 'Machetă de demo, conținut generat cu AI.', href: `/artist/${str(d.act)}` } : role === 'organizator' ? 'quiet' : null
    case 'launch.started':
      if (role === 'client') return { title: 'Lansarea a început', detail: 'Intri în sala de așteptare, apoi în magazin.', href: '/lansare' }
      return role === 'organizator' ? { title: 'Lansare pornită', detail: 'Coada e deschisă.', href: '/consola/anti-frauda' } : null
    case 'launch.stopped':
      if (role === 'client') return { title: 'Lansarea s-a încheiat', detail: 'Magazinul e deschis oricum.', href: '/magazin' }
      return role === 'organizator' ? { title: 'Lansare oprită', detail: 'Coada s-a închis.', href: '/consola/anti-frauda' } : null
    case 'risk.scored': {
      if (role !== 'organizator') return null
      if (d.decision === 'trece') return 'quiet'
      return { title: 'Încercare oprită', detail: d.decision === 'coada_lenta' ? 'A fost trimisă în coada lentă.' : 'A primit un pas în plus de verificare.', href: '/consola/anti-frauda' }
    }
    case 'clip.flagged':
      return role === 'organizator' ? { title: 'Clip trimis la verificare', detail: 'Vizualizările au crescut brusc, fără aprecieri sau comentarii pe măsură.', href: '/consola/clipuri' } : role === 'client' ? 'quiet' : null
    case 'offer.accepted':
      return role === 'organizator' ? { title: 'Ofertă acceptată', detail: GAP_LABEL[str(d.gap) as Gap] ?? str(d.gap), href: '/consola/recomandari' } : null
    case 'support.asked':
      return role === 'organizator' ? { title: 'Întrebare nouă la suport', detail: clip(str(d.question), 90), href: '/consola/suport' } : null
    case 'support.escalated':
      return role === 'organizator' ? { title: 'Caz deschis la suport', detail: d.reason === 'conflict' ? 'Regulile se contrazic, deci decide un om.' : 'Răspunsul cere un om.', href: '/consola/suport' } : null
    case 'rule.changed':
      if (role === 'organizator') return { title: 'Regulă schimbată', detail: `${str(d.key)}: din ${str(d.from)} în ${str(d.to)}.`, href: '/consola/juridic' }
      return role === 'client' ? 'quiet' : null
    case 'decision.proposed':
      return role === 'organizator' ? { title: 'Decizie propusă', detail: clip(str(d.what), 110), href: '/consola/decizii' } : null
    case 'decision.informed':
      return role === 'organizator' ? { title: 'Posturi informate', detail: `${plural(num(d.informed), 'post a aflat', 'posturi au aflat')}: ${clip(str(d.what), 90)}`, href: '/consola/decizii' } : null
    case 'decision.taken':
      // an incident or a rule change already has its own notice; the record of it is written quietly
      if (d.source) return role === 'organizator' ? 'quiet' : null
      return role === 'organizator' ? { title: 'Decizie luată', detail: `${clip(str(d.what), 80)}: ${clip(str(d.chosen), 80)}.`, href: '/consola/decizii' } : null
    case 'decision.superseded':
      return role === 'organizator' ? { title: 'Decizie înlocuită', detail: clip(str(d.what), 110), href: '/consola/decizii' } : null
    case 'procedure.noticed':
    case 'procedure.recorded':
      return role === 'organizator' ? { title: str(d.title), detail: clip(str(d.detail), 140), href: '/consola/decizii' } : null
    case 'workpoint.moved':
    case 'workpoint.renamed':
    case 'department.toggled':
      return role === 'organizator' ? 'quiet' : null
    case 'control.issue_opened':
      return role === 'organizator' ? { title: `Problemă: ${clip(str(d.headline), 90)}`, detail: 'O preia cineva acum.', href: '/control' } : null
    case 'control.action_taken':
      return role === 'organizator' ? { title: `Acțiune: ${clip(str(d.label), 80)}`, detail: clip(str(d.effect), 140), href: '/control' } : null
    case 'control.issue_resolved':
      return role === 'organizator' ? { title: 'Problemă rezolvată', detail: 'Cifrele au coborât sub prag.', href: '/control' } : null
    case 'control.surge_started':
    case 'control.clock_set':
    case 'control.evening_started':
    case 'control.evening_stopped':
      return role === 'organizator' ? 'quiet' : null
    // the prepared hard evening: the three notices at the top of Event Control. Their text is built by the domain (place names and invented holders, no note of a person)
    case 'control.restock_ordered':
      return role === 'organizator' ? { title: 'Comanda de aprovizionare a fost trimisă', detail: str(d.label), href: '/control' } : null
    case 'control.gate_relieved':
      return role === 'organizator' ? { title: 'Ajutoarele au ajuns la poartă', detail: str(d.label), href: '/control' } : null
    case 'control.incident_closed':
      return role === 'organizator' ? { title: 'Raportul echipei de securitate', detail: str(d.label), href: '/control' } : null
    case 'qm.direct':
      // the owner's order QM carried out at once: the action itself already has its notice (`control.action_taken`); this line is for the record
      return null
    case 'siguranta.evacuation_asked':
      return role === 'organizator' ? { title: str(d.label), detail: 'Se așteaptă confirmarea.', href: '/control' } : null
    case 'siguranta.evacuation_started':
    case 'siguranta.evacuation_ended':
      return role === 'organizator' ? { title: str(d.label), detail: `${clip(str(d.by), 80)}. Decizia aparține responsabilului de siguranță.`, href: '/control' } : null
    case 'siguranta.thresholds':
      return role === 'organizator' ? { title: str(d.label), detail: clip(str(d.by), 80), href: '/control' } : null
    // „Mesajul artistului”: what the organiser's screens learn by themselves. The artist is named by the list's own name (the demo artist); a buyer is never named
    case 'mesaj.material_sent': {
      const slug = e.subject.replace(/^mesaj:/, '')
      const name = messageArtist(slug)?.name ?? slug
      if (role === 'organizator') return { title: `Artistul ${name} a trimis materialele`, detail: d.what === 'voice' ? `A sosit mostra de voce, ${plural(num(d.seconds), 'secundă', 'secunde')}.` : 'A sosit portretul.', href: '/consola/mesaj-artist' }
      return role === 'artist' && slug === subject ? 'quiet' : null
    }
    case 'mesaj.sample_ready': {
      const slug = e.subject.replace(/^mesaj:/, '')
      const name = messageArtist(slug)?.name ?? slug
      if (role === 'organizator') return { title: `Proba artistului ${name} e gata`, detail: 'Ascult-o și hotărăște: aprobi sau respingi.', href: '/consola/mesaj-artist' }
      return role === 'artist' && slug === subject ? { title: 'Proba ta e gata', detail: 'O vede și organizatorul. Aprobarea e a lui.', href: `/artist/${slug}` } : null
    }
    case 'mesaj.approved':
    case 'mesaj.rejected': {
      const slug = e.subject.replace(/^mesaj:/, '')
      const name = messageArtist(slug)?.name ?? slug
      const yes = e.type === 'mesaj.approved'
      if (role === 'organizator') return { title: yes ? `Mesajul artistului ${name} a fost aprobat` : `Mesajul artistului ${name} a fost respins`, detail: yes ? 'Merge la mesajele de mulțumire pentru cumpărători. Alege și alte destinații, dacă vrei.' : 'Artistul vede motivul pe pagina lui.', href: '/consola/mesaj-artist' }
      return role === 'artist' && slug === subject ? { title: yes ? 'Organizatorul a aprobat mesajul tău' : 'Organizatorul a respins mesajul tău', detail: yes ? 'De acum cumpărătorii care te aleg primesc mesajul.' : 'Motivul e pe pagina ta.', href: `/artist/${slug}` } : null
    }
    case 'mesaj.clip_ready': {
      const slug = e.subject.replace(/^mesaj:/, '')
      const name = messageArtist(slug)?.name ?? slug
      if (role === 'organizator') return { title: 'Clipul unui cumpărător e gata', detail: d.prepared ? `Mesajul de la ${name}, pregătit dinainte.` : `Mesajul de la ${name} a ajuns pe biletul lui.`, href: '/consola/mesaj-artist' }
      return role === 'client' && subject !== undefined && subject !== '' && str(d.barcode) === subject ? { title: `Ai un mesaj de la ${name}`, detail: 'E pe biletul tău. Mesaj generat cu AI, cu acordul artistului.', href: `/bilet/${subject}` } : null
    }
    case 'mesaj.destinations':
      return role === 'organizator' ? { title: 'Destinațiile probei aprobate', detail: clip(str(d.label), 140), href: '/consola/mesaj-artist' } : null
    case 'mesaj.picked':
    case 'mesaj.premade_attached':
    case 'mesaj.consent_given':
    case 'mesaj.consent_withdrawn':
    case 'mesaj.text_changed':
    case 'mesaj.generation_asked':
    case 'mesaj.script_source_changed':
    case 'mesaj.script_received':
    case 'mesaj.script_fallback': {
      if (role === 'organizator') return 'quiet'
      return role === 'artist' && e.subject === `mesaj:${subject}` ? 'quiet' : null
    }
    case 'scenario.started':
    case 'scenario.finished':
      // a scenario that only prepares a state (the hard evening) starts and ends in the same press: its one step says what is ready, and that is the one notice
      if (d.prepared === true) return role === 'organizator' ? 'quiet' : null
      return role === 'organizator' ? { title: `Scenariu: ${str(d.title)}`, detail: str(d.label), href: '/regie' } : null
    case 'scenario.step':
    case 'scenario.stopped':
      return role === 'organizator' ? { title: `Scenariu: ${str(d.title)}`, detail: str(d.label), href: '/regie' } : null
    case 'prezentare.step':
    case 'prezentare.opened':
    case 'prezentare.length':
    case 'prezentare.said':
    case 'prezentare.stopped':
    case 'prezentare.demo_name':
      // the pitch remote: said to nobody on purpose. A notification on the stage screen for every press of the presenter's phone would be noise in front of the
      // room; the journal keeps each press with a label in words (`data.label`), which is what QM reads back when asked for the latest events
      return null
    default:
      return null
  }
}
