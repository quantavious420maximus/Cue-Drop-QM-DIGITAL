import { minuteOfDay } from '../control/curves'
import { sectorOf } from '../control/ground'
import { handledOpen, issuesAt, issueKey } from '../control/issues'
import { controlClock, controlState } from '../control/state'
import { setControlClock, settleControl, startSurge, takeAction } from '../control/take'
import { telemetryAt } from '../control/telemetry'
import type { Store } from '../store'
import { findPost } from '../structura/roles'
import { runData, setRunData } from './state'
import type { Pane, Scenario } from './types'

const STAGE = 'scena-1'
/** The hour the scenario plays at when the clock of the control room is outside the evening, as minutes since midnight. */
const EVENING = 21 * 60 + 45
/** Where the sector's fill should sit once the surge has risen: just under the threshold of severity 3. */
const TARGET_FILL = 0.9

/** The sector in front of the big stage: the zone the stage stands in. */
const sectorId = (store: Store): string => sectorOf(store, STAGE)?.id ?? 'sector-1'

const panes: Pane[] = [
  { id: 'control', role: 'organizator', title: 'Event Control', path: () => '/control' },
  { id: 'crowd', role: 'organizator', title: 'Event Control, crowd management', path: (store) => `/control?ca=${encodeURIComponent(findPost(store, 'Crowd Safety Manager')?.id ?? 'F47')}` },
  { id: 'public', role: 'public', title: 'Programul public', path: () => '/program' },
]

/** Puts the demo clock in the evening when the control room is outside it, so the crowd is there whatever hour the scenario is played at. */
function playInTheEvening(store: Store, now: Date): void {
  const ctl = minuteOfDay(controlClock(store, now))
  if (ctl >= 20 * 60 && ctl <= 23 * 60) return
  let offset = EVENING - minuteOfDay(now)
  if (offset > 720) offset -= 1440
  if (offset <= -720) offset += 1440
  setControlClock(store, offset, now)
}

/**
 * „Sectorul din fața scenei mari se aglomerează”: a surge fills the sector, Event Control sees the issue, and after a pause, if no person
 * acted, the action the chain's decider would take (crowd management sent to the sector) is taken. It acts through the same function a
 * person uses and does nothing when a person already acted on the issue, from the control room or from a pane of the wall.
 */
export const controlScenario: Scenario = {
  id: 'sectorul-din-fata-scenei-se-aglomereaza',
  title: 'Sectorul din fața scenei mari se aglomerează',
  summary: 'Mulțimea se strânge în sectorul din fața scenei mari. Event Control vede problema, arată cine trebuie să vorbească cu cine și propune acțiuni. Dacă nu hotărăște nimeni, după o pauză se trimite crowd management în sector, iar umplerea scade în câteva minute.',
  cast: panes,
  blocked: (store) => (store.workPoints.has(STAGE) && store.posts.size > 0 ? null : 'Structura nu e încărcată. Apasă „Pornește de la zero”.'),
  steps: [
    {
      at_seconds: 0,
      label: 'Mulțimea se strânge în sectorul din fața scenei mari.',
      actor: 'control',
      caption: 'Un șuvoi de oameni urcă umplerea sectorului din fața scenei mari spre prag. Numerele sunt simulate.',
      watch: ['control', 'crowd'],
      run: (s, now) => {
        const sector = sectorId(s)
        if (controlState(s).surges.some((x) => x.sector_id === sector && Date.parse(x.started_at) <= now.getTime() && now.getTime() - Date.parse(x.started_at) < 3_600_000)) return
        playInTheEvening(s, now)
        const base = telemetryAt(s, new Date(now.getTime() + 60_000)).sectors.find((x) => x.id === sector)?.fill ?? 0.6
        const strength = Math.min(0.5, Math.max(0.08, TARGET_FILL - base))
        if (startSurge(s, sector, strength, now, 4).ok) setRunData(s, 'issue', issueKey('sector_aglomerat', sector))
      },
    },
    {
      at_seconds: 10,
      label: 'Event Control vede problema și lanțul ei.',
      actor: 'control',
      caption: 'Problema apare în coloana „Ce cere atenție”, cu cine a observat, cine răspunde, cu cine se coordonează și cine hotărăște. Departamentul crowd management o vede și el.',
      watch: ['control', 'crowd'],
      run: () => undefined,
    },
    {
      at_seconds: 24,
      label: 'Se trimite crowd management în sector. Se aplică doar dacă nu hotărâse deja un om.',
      actor: 'crowd',
      caption: 'Cine hotărăște alege „Trimite echipa”: oamenii cei mai apropiați de la crowd management pleacă spre sector, iar decizia se scrie în registru.',
      decision: 'Cel care hotărăște alege între: trimite echipa, anunț pe ecrane și de la scenă, volum redus la scena cea mai apropiată sau o trecere deschisă. Aici alege trimiterea echipei.',
      watch: ['control', 'crowd'],
      run: (s, now) => {
        const key = runData(s, 'issue') ?? issueKey('sector_aglomerat', sectorId(s))
        if (handledOpen(s, key)) return // a person already acted
        const issue = issuesAt(s, now).find((i) => i.key === key)
        const by = issue?.chain.decides?.id
        if (!issue || !by) return
        const kind = issue.suggested_actions.find((a) => a.kind === 'trimite_echipa') ? 'trimite_echipa' : (issue.suggested_actions[0]?.kind ?? '')
        takeAction(s, key, kind, by, now)
      },
    },
    {
      at_seconds: 48,
      label: 'Echipa ajunge în sector.',
      actor: 'control',
      caption: 'Capsulele oamenilor trimiși ajung la sector, iar problema trece la „Zona se degajează”.',
      watch: ['control', 'crowd'],
      run: (s, now) => void settleControl(s, now),
    },
    {
      at_seconds: 75,
      label: 'Umplerea scade și problema pleacă din listă.',
      actor: 'control',
      caption: 'După câteva minute de timp simulat umplerea coboară sub prag, iar cardul iese din listă. Decizia rămâne în cronologie.',
      watch: ['control', 'crowd', 'public'],
      run: (s, now) => void settleControl(s, now),
    },
  ],
}
