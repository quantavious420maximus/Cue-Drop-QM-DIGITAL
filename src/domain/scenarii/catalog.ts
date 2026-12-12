import { applyCoupon, addProducts, createCart, setGuestEmail } from '../cart'
import { buyDemoTicket, buySyntheticTicket } from '../acces/demo-client'
import { startLaunch, stopLaunch } from '../antifrauda/launch'
import { simulateLaunch } from '../antifrauda/simulate'
import { leaderboard } from '../clipuri/leaderboard'
import { snapshotIndex } from '../clipuri/rules'
import { applyReadings, type Reading } from '../clipuri/sync'
import type { Clip } from '../clipuri/types'
import { decideIncident } from '../incident/decide'
import { chooseFanOption, offeredChoice, otherDays } from '../incident/fan-choice'
import { listReports, openReportOf, reportFromArtist } from '../incident/report'
import { finishTeamTask, listTeamTasks, takeTeamTask } from '../incident/team'
import type { Team } from '../incident/types'
import { detectConflicts } from '../juridic/conflicts'
import { changeRule } from '../juridic/change'
import { dayTickets } from '../logistica/move'
import { MOVABLE_SLOT } from '../logistica/seed'
import { placeOrder } from '../orders'
import { acceptOffer } from '../recomandari/decide'
import { offersFor } from '../recomandari/offers'
import { getPriorities, setPriorities } from '../recomandari/priorities'
import type { Store } from '../store'
import { answerQuestion } from '../suport/answer'
import { keywordClassifier } from '../suport/classifier'
import { closeCase, openCases } from '../suport/cases'
import { controlScenario } from './control'
import { jackpotScenario } from './jackpot'
import { searaGreaScenario } from './seara-grea'
import { siguranta } from './siguranta'
import { studioScenario } from './studio'
import { PROCEDURE_SCENARIOS } from './procedures'
import { ARTIST_CAST, CLIP_CAST, climbTarget, COACH_CAST, COACH_FANS, coachFans, HEADLINER, LAUNCH_CAST, liveCampaign, QUESTION_CAST, RULE_CAST } from './panes'
import type { Scenario, ScenarioStep } from './types'
import { runData, setRunData } from './state'
import { ticketing } from '../platform'

const GA = 'BEACHPLEASE_2027_GA'
const REGIE = 'organizator:regie'
const SUPPORT_DEPS = { classifier: keywordClassifier }


type Core = Omit<ScenarioStep, 'actor' | 'caption' | 'decision' | 'watch'>
type Narration = Pick<ScenarioStep, 'actor' | 'caption' | 'watch'> & { decision?: string }

/** Puts the words the wall shows on the steps: who acts, what is said, what a person decides, which windows change. */
function narrate(steps: Core[], words: Narration[]): ScenarioStep[] {
  if (steps.length !== words.length) throw new Error(`Scenariul are ${steps.length} pași și ${words.length} texte.`)
  return steps.map((step, i) => ({ ...step, ...words[i] }))
}

/** The headliner of 8 July is the act both artist scenarios play with. */
const headlinerBlocked = (store: Store): string | null => {
  const slot = store.slots.get(MOVABLE_SLOT)
  if (!slot) return 'Concertul din 8 iulie nu mai e în program. Apasă „Pornește de la zero”.'
  if (slot.change) return `„${slot.act}” a fost deja schimbat în program. Apasă „Pornește de la zero” ca să joci scenariul din nou.`
  if (openReportOf(store, HEADLINER)) return 'Artistul a anunțat deja ceva și așteaptă un răspuns. Apasă „Pornește de la zero” sau lucrează la anunț.'
  return null
}

/** The report of the headliner that a person has not answered yet. */
const waiting = (store: Store) => listReports(store).find((r) => r.act === HEADLINER && r.status === 'nou') ?? null
const inWork = (store: Store) => listReports(store).find((r) => r.act === HEADLINER && r.status === 'in_lucru') ?? null

function moveTeam(store: Store, team: Team, what: 'preluat' | 'gata', now: Date): void {
  const report = inWork(store)
  if (!report) return
  for (const t of listTeamTasks(store, { team, report_id: report.id })) {
    if (what === 'preluat') takeTeamTask(store, t.id, `echipa:${team}`, now)
    else finishTeamTask(store, t.id, `echipa:${team}`, now)
  }
}

function newDayBuyers(store: Store, n: number, now: Date): void {
  for (let i = 0; i < n; i++) buyDemoTicket(store, now)
}

/** A slice of the day's tickets that were told and did not answer yet: each picks one of the choices offered, in turn. */
function fansChoose(store: Store, count: number, offset: number, now: Date): void {
  const pending = dayTickets(store, '2027-07-08')
    .map((t) => t.barcode)
    .filter((b) => {
      const notice = offeredChoice(store, b)
      return notice?.incident && !store.choices.has(`${notice.incident.report_id}|${b}`)
    })
    .slice(0, count)
  pending.forEach((barcode, i) => {
    const offered = offeredChoice(store, barcode)?.incident?.choices ?? []
    const choice = offered[(i + offset) % Math.max(offered.length, 1)]
    if (!choice) return
    const detail = choice === 'alta_zi' ? (otherDays(store, barcode)[(i + offset) % 2] ?? '') : choice === 'beneficiu' ? ((i + offset) % 2 === 0 ? 'benefit:program:upgrade' : 'benefit:program:credit') : 'Nu pot veni în altă zi.'
    chooseFanOption(store, barcode, choice, detail, now)
  })
}

// ---------- a. the artist cannot come ----------

const artistCancels: Scenario = {
  id: 'artistul-nu-mai-poate-ajunge',
  title: 'Artistul nu mai poate ajunge',
  summary: 'Artistul anunță că nu mai poate veni. Organizatorul hotărăște, echipele preiau sarcinile și o duzină de fani aleg ce vor: altă zi, un beneficiu sau o cerere de rambursare.',
  blocked: headlinerBlocked,
  cast: ARTIST_CAST,
  steps: narrate([
    { at_seconds: 0, label: 'Trupa Nisipul Cântă anunță că nu mai poate ajunge (transport).', run: (s, now) => { if (!openReportOf(s, HEADLINER)) reportFromArtist(s, { act: HEADLINER, kind: 'anulare', reason: 'transport', note: 'Autocarul trupei a rămas în pană. (simulat)' }, now) } },
    { at_seconds: 8, label: 'Mai apar douăsprezece cumpărători inventați cu bilet pentru 8 iulie.', run: (s, now) => newDayBuyers(s, 12, now) },
    {
      at_seconds: 20,
      label: 'Organizatorul hotărăște: anulează concertul și lasă fanii să aleagă (altă zi, beneficiu, cerere de rambursare). Se aplică doar dacă nu hotărâse deja un om.',
      run: (s, now) => {
        const r = waiting(s)
        if (r) decideIncident(s, r.id, { option: 'anuleaza', fan_choices: ['alta_zi', 'beneficiu', 'rambursare'], by: REGIE }, now)
      },
    },
    { at_seconds: 30, label: 'Echipa de transport preia sarcinile.', run: (s, now) => moveTeam(s, 'transport', 'preluat', now) },
    { at_seconds: 36, label: 'Primii patru fani aleg.', run: (s, now) => fansChoose(s, 4, 0, now) },
    { at_seconds: 42, label: 'Transportul termină, echipa tehnică preia și termină.', run: (s, now) => { moveTeam(s, 'transport', 'gata', now); moveTeam(s, 'tehnic', 'preluat', now); moveTeam(s, 'tehnic', 'gata', now) } },
    { at_seconds: 48, label: 'Alți patru fani aleg.', run: (s, now) => fansChoose(s, 4, 1, now) },
    { at_seconds: 54, label: 'Comunicarea publică anularea și termină.', run: (s, now) => { moveTeam(s, 'comunicare', 'preluat', now); moveTeam(s, 'comunicare', 'gata', now) } },
    { at_seconds: 60, label: 'Ultimii patru fani aleg.', run: (s, now) => fansChoose(s, 4, 2, now) },
    { at_seconds: 70, label: 'Suportul preia cererile și termină. Anunțul e rezolvat.', run: (s, now) => { moveTeam(s, 'suport', 'preluat', now); moveTeam(s, 'suport', 'gata', now) } },
  ], [
    { actor: 'artist', caption: 'Trupa Nisipul Cântă anunță organizatorul că nu mai poate ajunge, din cauza transportului.', watch: ['artist', 'organizator'] },
    { actor: 'client', caption: 'Mai mulți fani cumpără bilet de o zi pentru 8 iulie, cu date inventate de noi.', watch: ['organizator'] },
    { actor: 'organizator', caption: 'Organizatorul hotărăște ce se întâmplă cu concertul și îi anunță pe fanii care au bilet pentru ziua aceea.', watch: ['organizator', 'artist', 'echipa', 'client'], decision: 'Organizatorul alege între patru variante: mută concertul, îl pune la alt interval, îl înlocuiește cu altă trupă sau îl anulează. Aici alege anularea și le dă fanilor trei variante: biletul valabil în altă zi, un beneficiu sau o cerere de rambursare.' },
    { actor: 'echipa', caption: 'Echipa de transport preia sarcinile pentru autocarele concertului anulat.', watch: ['echipa', 'organizator'] },
    { actor: 'client', caption: 'Primii patru fani aleg ce vor să facă cu biletul.', watch: ['client', 'organizator'], decision: 'Fiecare fan alege singur: biletul valabil în altă zi, un beneficiu din partea festivalului sau o cerere de rambursare. Nimic nu se rambursează automat, cererile ajung la un om.' },
    { actor: 'echipa', caption: 'Transportul termină, apoi echipa tehnică preia sarcina și o termină.', watch: ['echipa', 'organizator'] },
    { actor: 'client', caption: 'Alți patru fani își aleg varianta.', watch: ['client', 'organizator'] },
    { actor: 'echipa', caption: 'Comunicarea publică anularea și își bifează sarcina.', watch: ['echipa', 'organizator'] },
    { actor: 'client', caption: 'Ultimii patru fani își aleg varianta.', watch: ['client', 'organizator'] },
    { actor: 'echipa', caption: 'Suportul preia cererile și termină, iar anunțul artistului se rezolvă.', watch: ['echipa', 'organizator', 'artist'] },
  ]),
}

// ---------- b. the artist is two hours late ----------

const artistLate: Scenario = {
  id: 'artistul-intarzie',
  title: 'Artistul întârzie două ore',
  summary: 'Artistul anunță o întârziere de două ore. Concertul se mută, autocarele pleacă mai târziu, fanii sunt anunțați, iar câțiva primesc un beneficiu ales de ei.',
  blocked: headlinerBlocked,
  cast: ARTIST_CAST,
  steps: narrate([
    { at_seconds: 0, label: 'Trupa Nisipul Cântă anunță că întârzie două ore.', run: (s, now) => { if (!openReportOf(s, HEADLINER)) reportFromArtist(s, { act: HEADLINER, kind: 'intarziere', minutes: 120, note: 'Ne-a prins un ambuteiaj. (simulat)' }, now) } },
    {
      at_seconds: 10,
      label: 'Organizatorul mută concertul cu două ore (autocarele și sarcinile se mută odată cu el) și anunță fanii. Se aplică doar dacă nu hotărâse deja un om.',
      run: (s, now) => {
        const r = waiting(s)
        if (r) decideIncident(s, r.id, { option: `muta:${r.minutes ?? 120}`, fan_choices: ['beneficiu'], by: REGIE }, now) // follows what the artist said, even when a person wrote it
      },
    },
    { at_seconds: 20, label: 'Transportul preia și termină: autocarele pleacă mai târziu.', run: (s, now) => { moveTeam(s, 'transport', 'preluat', now); moveTeam(s, 'transport', 'gata', now) } },
    { at_seconds: 28, label: 'Patru fani aleg un beneficiu de compensare.', run: (s, now) => fansChoose(s, 4, 0, now) },
    { at_seconds: 36, label: 'Echipa tehnică și comunicarea termină.', run: (s, now) => { for (const t of ['tehnic', 'comunicare'] as const) { moveTeam(s, t, 'preluat', now); moveTeam(s, t, 'gata', now) } } },
    { at_seconds: 44, label: 'Suportul termină. Anunțul e rezolvat.', run: (s, now) => { moveTeam(s, 'suport', 'preluat', now); moveTeam(s, 'suport', 'gata', now) } },
  ], [
    { actor: 'artist', caption: 'Trupa Nisipul Cântă anunță că întârzie două ore, din cauza unui ambuteiaj.', watch: ['artist', 'organizator'] },
    { actor: 'organizator', caption: 'Organizatorul mută concertul cu două ore, iar autocarele și sarcinile se mută odată cu el.', watch: ['organizator', 'artist', 'echipa', 'client'], decision: 'Organizatorul alege între patru variante: mută concertul cu cât a anunțat artistul, îl pune la alt interval, îl înlocuiește cu altă trupă sau îl anulează. Aici îl mută cu două ore și le oferă fanilor un beneficiu de compensare.' },
    { actor: 'echipa', caption: 'Transportul reprogramează autocarele pentru ora nouă și își termină sarcinile.', watch: ['echipa', 'organizator'] },
    { actor: 'client', caption: 'Patru fani aleg un beneficiu de compensare pentru întârziere.', watch: ['client', 'organizator'], decision: 'Fiecare fan poate alege un beneficiu din partea festivalului, ca să fie compensat pentru ora nouă.' },
    { actor: 'echipa', caption: 'Echipa tehnică și comunicarea își termină sarcinile.', watch: ['echipa', 'organizator'] },
    { actor: 'echipa', caption: 'Suportul își termină sarcinile, iar anunțul artistului se rezolvă.', watch: ['echipa', 'organizator', 'artist'] },
  ]),
}

// ---------- c. launch with bots ----------

const wave = (humans: number, bots: number, seed: number) => (s: Store, now: Date) => void simulateLaunch(s, { humans, bots, seed }, now)

const launchWithBots: Scenario = {
  id: 'lansare-cu-boti',
  title: 'Lansare cu boți',
  summary: 'Pornește o lansare. Oameni și boți inventați vin în valuri, coada îi admite, iar încercările suspecte sunt oprite cu motivul scris. La sfârșit lansarea se oprește.',
  cast: LAUNCH_CAST,
  steps: narrate([
    { at_seconds: 0, label: 'Lansarea pornește: coada se deschide.', run: (s, now) => void startLaunch(s, { admit_per_tick: 10 }, REGIE, now) },
    { at_seconds: 6, label: 'Primul val: 20 de oameni și 5 boți (inventați de noi).', run: wave(20, 5, 101) },
    { at_seconds: 16, label: 'Al doilea val: 15 oameni și 15 boți.', run: wave(15, 15, 102) },
    { at_seconds: 26, label: 'Al treilea val: 10 oameni și 25 de boți.', run: wave(10, 25, 103) },
    { at_seconds: 40, label: 'Lansarea se oprește.', run: (s, now) => void stopLaunch(s, REGIE, now) },
  ], [
    { actor: 'organizator', caption: 'Organizatorul pornește lansarea și coada se deschide.', watch: ['organizator', 'public'], decision: 'Organizatorul alege câți oameni intră în magazin la fiecare tur al cozii. Aici alege zece.' },
    { actor: 'public', caption: 'Primul val intră în coadă: douăzeci de oameni și cinci boți, toți inventați de noi.', watch: ['organizator', 'public'] },
    { actor: 'public', caption: 'Al doilea val aduce cincisprezece oameni și cincisprezece boți inventați.', watch: ['organizator', 'public'] },
    { actor: 'public', caption: 'Al treilea val aduce zece oameni și douăzeci și cinci de boți, iar încercările suspecte sunt oprite cu motivul scris.', watch: ['organizator', 'semnale', 'public'] },
    { actor: 'organizator', caption: 'Organizatorul oprește lansarea.', watch: ['organizator', 'semnale', 'public'] },
  ]),
}

// ---------- d. a clip explodes ----------

const GAIN_SHARE = [0.3, 0.65, 1]

function latest(store: Store, clipId: string) {
  const list = snapshotIndex(store).get(clipId) ?? []
  return list[list.length - 1] ?? null
}

function readingOf(store: Store, clip: Clip, views: number, likes: number, comments: number, now: Date): Reading | null {
  const account = store.accounts.get(clip.account_id)
  if (!account) return null
  return { account_id: account.id, remote: [{ external_id: clip.external_id, url: clip.url, caption: clip.caption, published_at: clip.published_at ?? now.toISOString(), view_count: views, like_count: likes, comment_count: comments, owner_external_id: account.external_id }] }
}

/** Step k of the climb: views go up with likes and comments in proportion, so it is a real success and not a bought one. */
function climb(step: number) {
  return (store: Store, now: Date): void => {
    const campaign = liveCampaign(store)
    if (!campaign) return
    if (step === 0) {
      const target = climbTarget(store, campaign.id, now)
      if (!target) return
      const mine = new Set([...store.accounts.values()].filter((a) => a.fan_id === target.fan_id).map((a) => a.id))
      const clip = [...store.clips.values()].filter((c) => c.campaign_id === campaign.id && mine.has(c.account_id) && c.eligibility.ok && c.moderation === 'none' && latest(store, c.id)).sort((a, b) => (latest(store, b.id)?.view_count ?? 0) - (latest(store, a.id)?.view_count ?? 0))[0]
      const snap = clip ? latest(store, clip.id) : null
      if (!clip || !snap) return
      // it explodes: past the Top 10 and up to the fourth place
      const board = leaderboard(store, campaign.id, now, 10)
      const goal = board[3]?.total_views ?? board[board.length - 1]?.total_views ?? 0
      const gain = Math.max(goal - target.total_views, 0) + 3000
      setRunData(store, 'fan', target.fan_id)
      setRunData(store, 'clip', clip.id)
      setRunData(store, 'views', String(snap.view_count))
      setRunData(store, 'likes', String(snap.like_count))
      setRunData(store, 'comments', String(snap.comment_count))
      setRunData(store, 'gain', String(gain))
    }
    const clip = store.clips.get(runData(store, 'clip') ?? '')
    if (!clip) return
    const base = Number(runData(store, 'views'))
    const gained = Math.round(Number(runData(store, 'gain')) * GAIN_SHARE[step])
    const reading = readingOf(store, clip, base + gained, Number(runData(store, 'likes')) + Math.round(gained * 0.06), Number(runData(store, 'comments')) + Math.round(gained * 0.004), now)
    if (reading) applyReadings(store, campaign.id, [reading], now)
  }
}

function sellWithCode(store: Store, now: Date): void {
  const campaign = liveCampaign(store)
  const fan = runData(store, 'fan')
  const code = campaign && fan ? [...store.participants.values()].find((p) => p.campaign_id === campaign.id && p.fan_id === fan)?.code : undefined
  if (!code) return
  const cart = createCart(store, now)
  const steps = [addProducts(store, cart.id, [{ sku: GA, quantity: 1 }], now), setGuestEmail(store, cart.id, `cumparator.cu.cod.${ticketing(store).orderCount() + 1}@example.test`, now), applyCoupon(store, cart.id, code, now)]
  if (steps.every((r) => r.ok)) placeOrder(store, cart.id, now)
}

function fakeJump(store: Store, now: Date): void {
  const campaign = liveCampaign(store)
  if (!campaign) return
  const target = runData(store, 'fan')
  const accountFan = new Map([...store.accounts.values()].map((a) => [a.id, a.fan_id]))
  const clip = [...store.clips.values()]
    .filter((c) => c.campaign_id === campaign.id && c.moderation === 'none' && accountFan.get(c.account_id) !== target && latest(store, c.id))
    .sort((a, b) => a.id.localeCompare(b.id))[0]
  const snap = clip ? latest(store, clip.id) : null
  if (!clip || !snap) return
  // views jump, likes and comments stay where they were: nobody reacted to them
  const views = Math.max(snap.view_count * 4, snap.view_count + 4000)
  const reading = readingOf(store, clip, views, snap.like_count, snap.comment_count, now)
  if (reading) applyReadings(store, campaign.id, [reading], now)
}

const clipExplodes: Scenario = {
  id: 'un-clip-explodeaza',
  title: 'Un clip explodează',
  summary: 'Clipul unui participant din afara Top 10 urcă la fiecare citire până îl depășește. Se vinde un bilet cu codul lui. Alt clip are un salt fals de vizualizări, fără aprecieri, și e oprit la verificare.',
  cast: CLIP_CAST,
  steps: narrate([
    { at_seconds: 0, label: 'Prima citire: clipul unui participant aflat chiar sub Top 10 începe să urce.', run: climb(0) },
    { at_seconds: 10, label: 'A doua citire: urcă mai departe.', run: climb(1) },
    { at_seconds: 20, label: 'A treia citire: trece de locul 10 din Top.', run: climb(2) },
    { at_seconds: 28, label: 'Se vinde un bilet cu codul personal al participantului.', run: sellWithCode },
    { at_seconds: 38, label: 'Alt clip arată un salt fals: vizualizări multe, aprecieri deloc. Rămâne la verificare, în afara clasamentului.', run: fakeJump },
  ], [
    { actor: 'organizator', caption: 'Prima citire a vizualizărilor: clipul unui participant aflat chiar sub Top 10 începe să urce.', watch: ['organizator', 'public', 'client'] },
    { actor: 'organizator', caption: 'A doua citire: clipul urcă mai departe, iar aprecierile cresc odată cu vizualizările.', watch: ['organizator', 'public', 'client'] },
    { actor: 'organizator', caption: 'A treia citire: participantul trece de locul 10 și intră în Top.', watch: ['organizator', 'public', 'client'] },
    { actor: 'client', caption: 'Un fan cumpără un bilet cu codul personal al participantului.', watch: ['client', 'public'] },
    { actor: 'organizator', caption: 'Alt clip are un salt fals de vizualizări, fără aprecieri, și rămâne la verificare, în afara clasamentului.', watch: ['organizator', 'public'], decision: 'Organizatorul poate lăsa clipul în clasament sau îl poate scoate. Până hotărăște un om, clipul rămâne la verificare.' },
  ]),
}

// ---------- e. a rule changes ----------

const FEE_QUESTIONS = ['Cât costă taxa de check-in?', 'Care este taxa de check-in pentru biletul meu?', 'Cât se plătește la check-in?']

async function asks(store: Store, count: number, offset: number, question: string, now: Date): Promise<void> {
  const tickets = ticketing(store).tickets().sort((a, b) => a.entity_id - b.entity_id)
  for (let i = 0; i < count; i++) {
    const t = tickets[(offset + i) % tickets.length]
    if (t) await answerQuestion(store, { barcode: t.barcode, question }, SUPPORT_DEPS, now)
  }
}

const ruleChanges: Scenario = {
  id: 'se-schimba-o-regula',
  title: 'Se schimbă o regulă',
  summary: 'Două regulamente spun lucruri diferite despre taxa de check-in, așa că întrebările ajung la un om. Organizatorul aduce regulile la același număr, iar un val de fani primește răspunsul nou, cu sursa lui.',
  cast: RULE_CAST,
  steps: narrate([
    { at_seconds: 0, label: 'Un fan întreabă despre taxa de check-in: regulile se contrazic, deci cazul merge la un om.', run: (s, now) => asks(s, 1, 0, FEE_QUESTIONS[0], now) },
    {
      at_seconds: 12,
      label: 'Organizatorul aduce regula din regulamentul campaniei la valoarea din regulamentul festivalului.',
      run: (s, now) => {
        const conflict = detectConflicts(s).find((c) => c.key === 'checkin.fee')
        const keep = conflict?.rules.find((r) => r.document.startsWith('Regulamentul Festivalului'))
        if (!conflict || !keep) return
        for (const r of conflict.rules) if (r.id !== keep.id && r.value !== keep.value) changeRule(s, r.id, keep.value, REGIE, now)
      },
    },
    { at_seconds: 22, label: 'Primul val de fani întreabă și primește răspunsul nou, cu sursa.', run: (s, now) => asks(s, 4, 1, FEE_QUESTIONS[1], now) },
    { at_seconds: 32, label: 'Al doilea val.', run: (s, now) => asks(s, 4, 5, FEE_QUESTIONS[2], now) },
    { at_seconds: 42, label: 'Al treilea val.', run: (s, now) => asks(s, 4, 9, FEE_QUESTIONS[0], now) },
    {
      at_seconds: 50,
      label: 'Organizatorul închide cazul deschis la început: regula e clară acum.',
      run: (s, now) => {
        for (const c of openCases(s)) if (c.intent === 'checkin_fee') closeCase(s, c.id, REGIE, now)
      },
    },
  ], [
    { actor: 'client', caption: 'Un fan întreabă despre taxa de check-in, dar regulile se contrazic, așa că întrebarea ajunge la un om.', watch: ['client', 'suport'] },
    { actor: 'juridic', caption: 'Organizatorul aduce regula din regulamentul campaniei la valoarea din regulamentul festivalului.', watch: ['juridic', 'suport'], decision: 'Când două regulamente spun lucruri diferite, organizatorul alege ce valoare rămâne. Aici păstrează valoarea din regulamentul festivalului.' },
    { actor: 'client', caption: 'Primul val de fani întreabă și primește răspunsul nou, cu sursa scrisă.', watch: ['client', 'suport'] },
    { actor: 'client', caption: 'Al doilea val de fani primește același răspuns.', watch: ['suport'] },
    { actor: 'client', caption: 'Al treilea val de fani primește același răspuns.', watch: ['suport'] },
    { actor: 'suport', caption: 'Organizatorul închide cazul deschis la început, pentru că regula e clară acum.', watch: ['suport', 'juridic'] },
  ]),
}

// ---------- f. the coach fills up ----------

const COACH = 'benefit:recomandari:autocar-timisoara'

const coachFills: Scenario = {
  id: 'autocarul-se-umple',
  title: 'Autocarul se umple',
  summary: 'Opt fani din Timișoara primesc oferta de autocar. Unul după altul o acceptă, până când locurile se termină, iar oferta dispare pentru cei care mai vin.',
  cast: COACH_CAST,
  steps: narrate([
    {
      at_seconds: 0,
      label: 'Organizatorul urcă prioritatea transportului, iar opt cumpărători inventați din Timișoara își iau bilet.',
      run: (s, now) => {
        const current = getPriorities(s)
        if ((current.find((p) => p.gap === 'transport')?.weight ?? 0) < 5) void setPriorities(s, current.map((p) => (p.gap === 'transport' ? { ...p, weight: 5 } : p)), now)
        for (let i = 0; i < COACH_FANS; i++) buySyntheticTicket(s, { sku: GA, city: 'Timișoara' }, now)
      },
    },
    ...Array.from({ length: COACH_FANS }, (_, i) => ({
      at_seconds: 6 + i * 6,
      label: i < 6 ? `Fanul ${i + 1} din Timișoara acceptă autocarul.` : `Fanul ${i + 1} din Timișoara deschide biletul: dacă autocarul s-a umplut, oferta nu mai apare.`,
      run: (s: Store, now: Date) => {
        const fan = coachFans(s)[i]
        const offer = fan ? offersFor(s, fan.id, now).find((o) => o.benefit_id === COACH) : undefined
        if (offer) acceptOffer(s, offer.id, now)
      },
    })),
  ], [
    { actor: 'organizator', caption: 'Organizatorul urcă prioritatea transportului, iar opt cumpărători inventați din Timișoara își iau bilet.', watch: ['organizator', 'client', 'semnale'], decision: 'Organizatorul alege cât de important e transportul printre lipsurile festivalului. Aici îl pune la cea mai mare valoare, ca fanii din Timișoara să primească oferta de autocar.' },
    ...Array.from({ length: COACH_FANS }, (_, i): Narration => ({
      actor: 'client',
      caption: i < 6 ? `Fanul ${i + 1} din Timișoara acceptă oferta de autocar.` : `Fanul ${i + 1} din Timișoara deschide biletul, dar autocarul s-a umplut și oferta nu mai apare.`,
      watch: ['client', 'organizator', 'semnale'],
      ...(i === 0 ? { decision: 'Fiecare fan alege dacă acceptă oferta de autocar sau o lasă. Când locurile se termină, oferta nu mai apare nimănui.' } : {}),
    })),
  ]),
}

// ---------- g. a wave of questions ----------

const WAVE_QUESTIONS = [
  'Dacă se anulează un concert, ce se întâmplă cu biletul meu?',
  'Ce fac dacă anulează concertul la care vreau să merg?',
  'Se anulează festivalul dacă plouă?',
  'Concertul meu a fost anulat, cum aflu ce urmează?',
  'Pot afla ce se întâmplă dacă se anulează ziua mea?',
  'Anulează cineva concertul de sâmbătă? Biletul rămâne valabil?',
]
const WAVE_FANS = 25

const questionWave: Scenario = {
  id: 'val-de-intrebari',
  title: 'Val de întrebări',
  summary: 'Treizeci de întrebări despre același subiect într-un minut. Semnalele din „Ce arde azi” cresc, apoi răspunsul organizatorului închide cazurile.',
  cast: QUESTION_CAST,
  steps: narrate([
    { at_seconds: 0, label: 'Apar douăzeci și cinci de cumpărători inventați cu bilet.', run: (s, now) => { for (let i = 0; i < WAVE_FANS; i++) buySyntheticTicket(s, { sku: GA }, now) } },
    ...WAVE_QUESTIONS.map((q, i) => ({
      at_seconds: 5 + i * 10,
      label: `Valul ${i + 1}: cinci fani întreabă despre anularea unui concert.`,
      run: (s: Store, now: Date) => asks(s, 5, i * 5, q, now),
    })),
    {
      at_seconds: 75,
      label: 'Organizatorul răspunde pe pagina de suport și închide cazurile.',
      run: (s, now) => {
        for (const c of openCases(s)) if (c.intent === 'event_cancelled') closeCase(s, c.id, REGIE, now)
      },
    },
  ], [
    { actor: 'client', caption: 'Apar douăzeci și cinci de cumpărători inventați, fiecare cu bilet.', watch: [] },
    ...WAVE_QUESTIONS.map((_, i): Narration => ({
      actor: 'client',
      caption: `Valul ${i + 1}: cinci fani întreabă ce se întâmplă dacă se anulează un concert.`,
      watch: i === 0 ? ['client', 'suport', 'semnale'] : ['suport', 'semnale'],
    })),
    { actor: 'suport', caption: 'Organizatorul răspunde pe pagina de suport și închide cazurile deschise.', watch: ['suport', 'semnale'], decision: 'Pentru fiecare caz deschis, organizatorul poate răspunde fanului sau poate închide cazul. Aici le închide pe toate.' },
  ]),
}

/** In the order proposed for the pitch: the seven first, then the eight live procedures of the organisation, then Event Control (the main feature), then Studio from the scan to the approved clip, then Jackpot UGC from the song to six approved clips. */
export const SCENARIOS: Scenario[] = [artistCancels, artistLate, launchWithBots, clipExplodes, ruleChanges, coachFills, questionWave, ...PROCEDURE_SCENARIOS, controlScenario, studioScenario, jackpotScenario, siguranta]

/**
 * Scenarios that prepare a state instead of playing a story: one step, done at once, and a `clear` that takes the state away. They are started by id (the pitch
 * remote does), through the same engine, and are not part of the list Regie and the guide show.
 */
export const PREPARED_SCENARIOS: Scenario[] = [searaGreaScenario]

/** Every scenario the engine can start. */
export const ALL_SCENARIOS: Scenario[] = [...SCENARIOS, ...PREPARED_SCENARIOS]

