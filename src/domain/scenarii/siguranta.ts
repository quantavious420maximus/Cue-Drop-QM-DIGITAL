import { minuteOfDay } from '../control/curves'
import { sectorOf } from '../control/ground'
import { controlClock, controlState } from '../control/state'
import { setControlClock } from '../control/take'
import type { Store } from '../store'
import { OWNER } from '../acces/access'
import { accelerate, askEnd, askStart, confirmEnd, confirmStart, type Actor } from '../siguranta/evacuation'
import { activeEvacuation } from '../siguranta/state'
import { settleRequests } from '../teren/dispatch'
import { findPost } from '../structura/roles'
import { runData, setRunData } from './state'
import type { Pane, Scenario } from './types'

const STAGE = 'scena-1'
const EVENING = 21 * 60 + 45
/** The exercise runs this many times faster than real time, so a plan of about a quarter of an hour plays in about a minute. */
const SPEED = 15
/** Signs the two confirmations of the exercise: they are made and used inside the run, by the director's session. */
const SECRET = 'regie-exercitiu-evacuare'
const REGIE: Actor = { access: OWNER, label: 'Regie (exercițiu)', post_id: null }

const sectorId = (store: Store): string => sectorOf(store, STAGE)?.id ?? 'sector-1'

const panes: Pane[] = [
  { id: 'control', role: 'organizator', title: 'Event Control, EXERCIȚIU de evacuare', path: () => '/control' },
  { id: 'crowd', role: 'organizator', title: 'Event Control, crowd management', path: (store) => `/control?ca=${encodeURIComponent(findPost(store, 'Crowd Safety Manager')?.id ?? 'F47')}` },
  { id: 'jurnal', role: 'organizator', title: 'Jurnal de incident', path: () => '/consola/jurnal' },
  { id: 'public', role: 'public', title: 'Programul public (anunțul pentru participanți)', path: () => '/program' },
]

/** Puts the control clock in the evening (the crowd is there), remembering what it was so the end of the exercise puts it back. */
function playInTheEvening(store: Store, now: Date): void {
  const ctl = minuteOfDay(controlClock(store, now))
  if (ctl >= 20 * 60 && ctl <= 23 * 60) return
  const before = controlState(store).clock_offset_min
  let offset = EVENING - minuteOfDay(now)
  if (offset > 720) offset -= 1440
  if (offset <= -720) offset += 1440
  setRunData(store, 'clock_before', String(before))
  setControlClock(store, offset, now)
}

/**
 * „Evacuare parțială a sectorului scenei mari”: an EXERCISE, run end to end through the same two-step start and end a real evacuation uses.
 * The plan is worked out, the director confirms, the banner shows on every screen marked as an exercise, the teams are asked to move, the
 * plan runs fifteen times faster than real time, and it is ended with a second confirmation. When it ends nothing of it stays active: the
 * evacuation, its announcement, the people sent and the clock are all back as they were.
 */
export const siguranta: Scenario = {
  id: 'evacuare-partiala-a-sectorului-scenei-mari',
  title: 'Evacuare parțială a sectorului scenei mari',
  summary: 'EXERCIȚIU, rulat accelerat de la plan la încheiere, în doi pași la pornire și la oprire. Nu rămâne nimic activ după el. Cifrele sunt estimări de demo; decizia aparține responsabilului de siguranță.',
  cast: panes,
  blocked: (store) => (activeEvacuation(store) ? 'O evacuare este deja în curs. Încheie-o întâi din Event Control.' : store.workPoints.has(STAGE) && store.posts.size > 0 ? null : 'Structura nu e încărcată. Apasă „Pornește de la zero”.'),
  steps: [
    {
      at_seconds: 0,
      label: 'EXERCIȚIU: platforma calculează planul de evacuare al sectorului scenei mari.',
      actor: 'control',
      caption: 'EXERCIȚIU. Platforma calculează trasee spre porți pe aleile terenului, capacitatea fiecărei porți, timpul și echipele care se mută. Nu pornește nimic: cere confirmarea.',
      watch: ['control', 'crowd'],
      run: async (s, now) => {
        if (activeEvacuation(s)) return
        playInTheEvening(s, now)
        const asked = await askStart(s, { target: sectorId(s), reason: 'exercitiu' }, REGIE, SECRET, now)
        if (asked.ok) setRunData(s, 'token', asked.value.token)
      },
    },
    {
      at_seconds: 10,
      label: 'EXERCIȚIU: organizatorul confirmă. Evacuarea pornește.',
      actor: 'control',
      caption: 'EXERCIȚIU. A doua confirmare pornește evacuarea: bannerul apare pe Event Control, pe perete și pe telefoanele echipelor, iar participanții primesc un anunț marcat „exercițiu”.',
      decision: 'Aici hotărăște un om, responsabilul de siguranță: confirmă planul sau renunță. În exercițiu, regia confirmă în locul lui.',
      watch: ['control', 'crowd', 'jurnal', 'public'],
      run: async (s, now) => {
        if (activeEvacuation(s)) return
        const token = runData(s, 'token')
        if (!token) return
        const r = await confirmStart(s, token, REGIE, SECRET, now)
        if (r.ok) {
          accelerate(s, r.value.id, SPEED)
          setRunData(s, 'evacuation', r.value.id)
        }
      },
    },
    {
      at_seconds: 22,
      label: 'EXERCIȚIU: echipele pleacă spre porți, mulțimea curge spre ieșiri.',
      actor: 'crowd',
      caption: 'EXERCIȚIU. Oamenii de la crowd management și de la securitate primesc cererea pe telefon (sau răspund simulat), iar pe hartă săgețile arată traseele și mulțimea pornește spre porți.',
      watch: ['control', 'crowd'],
      run: (s, now) => void settleRequests(s, now),
    },
    {
      at_seconds: 45,
      label: 'EXERCIȚIU: sectorul se golește.',
      actor: 'control',
      caption: 'EXERCIȚIU. Planul rulează de cincisprezece ori mai repede decât în realitate: zona se golește, iar timpul estimat de platformă se apropie de sfârșit.',
      watch: ['control', 'crowd'],
      run: (s, now) => void settleRequests(s, now),
    },
    {
      at_seconds: 70,
      label: 'EXERCIȚIU: organizatorul încheie evacuarea, în doi pași.',
      actor: 'control',
      caption: 'EXERCIȚIU. Încheierea cere și ea o confirmare. După ea, bannerul dispare, anunțul se retrage, oamenii se întorc la posturi și nu rămâne nimic activ.',
      decision: 'Aici hotărăște un om: zona se consideră sigură abia după ce responsabilul de siguranță confirmă.',
      watch: ['control', 'crowd', 'public'],
      run: async (s, now) => {
        const e = activeEvacuation(s)
        if (!e || !e.exercise) return
        const asked = await askEnd(s, REGIE, SECRET, now)
        if (asked.ok) await confirmEnd(s, asked.value.token, REGIE, SECRET, now)
        const before = runData(s, 'clock_before')
        if (before !== undefined) setControlClock(s, Number(before), now)
      },
    },
    {
      at_seconds: 82,
      label: 'EXERCIȚIU încheiat: jurnalul păstrează tot.',
      actor: 'jurnal',
      caption: 'Jurnalul de incident are linia întregului exercițiu: cine a cerut, cine a confirmat, cine a fost trimis, ce a răspuns fiecare și când s-a încheiat, cu export CSV și variantă de tipărit.',
      watch: ['jurnal'],
      run: () => undefined,
    },
  ],
}
