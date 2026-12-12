import { sendJackpotBatch } from '../jackpot/clips'
import { localVariants, styleFor } from '../jackpot/local-generator'
import type { Brief } from '../jackpot/types'
import type { Store } from '../store'
import { decideClip, scheduleClip } from '../studio/clips'
import { CONSENT_VERSION } from '../studio/consent'
import { readyModels } from '../studio/models'
import { approverPost, creatorPosts } from '../studio/roles'
import { decideScan, giveConsent, liveScanOf, openConsent, submitScan } from '../studio/scans'
import { runData, setRunData } from './state'
import { artistOf, creatorOf, FILES, headOf, organizerOf, studioAct } from './studio'
import type { Pane, Scenario } from './types'

const SONG = 'Valul de vară'
const MOOD = 'pop luminos, de vară'
const THEME = 'o vară care nu se mai termină'

/** The model the scenario works with: any artist whose model is ready (a person may have prepared one), else the act of the Studio scenario. */
const readyOf = (store: Store, now: Date) => readyModels(store, now).find((m) => store.studioConsents.get(m.consent_id)?.withdrawn_at === null) ?? null

const panes = (): Pane[] => [
  { id: 'creatori', role: 'organizator', title: 'Jackpot UGC, echipa de conținut', path: (store) => `/consola/studio/jackpot?ca=${encodeURIComponent(creatorOf(store).post_id ?? '')}` },
  { id: 'social', role: 'organizator', title: 'Studio, șeful Social Media', path: (store) => `/consola/studio?ca=${encodeURIComponent(headOf(store).post_id ?? '')}` },
  { id: 'artist', role: 'artist', title: 'Pagina artistului', path: (store) => `/artist/${studioAct(store)?.slug ?? ''}` },
]

const clipIds = (store: Store): string[] => (runData(store, 'clips') ?? '').split(',').filter(Boolean)

/** The six variants the local generator makes for the song, the first one with a new hook as a creator's edit. No model is called. */
function sixVariants(store: Store, artist: string) {
  const brief: Pick<Brief, 'song' | 'mood' | 'theme' | 'lang' | 'tones' | 'count'> = { song: SONG, mood: MOOD, theme: THEME, lang: 'ro', tones: ['pov', 'reactie', 'trend', 'povestea', 'behind', 'fan'], count: 6 }
  void store
  return localVariants(brief, artist).map((original, i) => ({ concept: i === 0 ? { ...original, hook: `Vara începe cu ${artist}`.slice(0, 60) } : original, original, style_id: styleFor(i) }))
}

export const jackpotScenario: Scenario = {
  id: 'jackpot-de-la-piesa-la-sase-clipuri-aprobate',
  title: 'Jackpot: de la piesă la șase clipuri aprobate',
  summary: 'Un artist cu model gata și acord activ, o piesă, un brief. Generatorul local (fără model, fără rețea) dă șase variante în cinci stiluri; echipa de conținut editează hook-ul uneia și trimite toate șase; șeful Social Media le aprobă și programează publicarea (simulat). Clipurile se desenează în browser; nimic nu se publică.',
  cast: panes(),
  blocked: (store) => {
    const act = studioAct(store)
    if (!act) return 'Programul nu are niciun act. Apasă „Pornește de la zero”.'
    if (!approverPost(store) || creatorPosts(store).length === 0) return 'Structura nu are postul de șef Social Media sau echipa Creatori.'
    if (!readyOf(store, new Date()) && (liveScanOf(store, act.slug) || openConsent(store, act.slug))) return `„${act.name}” are deja un acord sau o scanare în Studio care nu e gata. Apasă „Pornește de la zero” ca să joci scenariul din nou.`
    return null
  },
  steps: [
    {
      at_seconds: 0,
      label: 'Artistul dă acordul (dacă nu există deja un model gata).',
      actor: 'artist',
      caption: 'Jackpot lucrează doar cu artiști care au dat acordul și au un model gata. Dacă nu există unul, scenariul îl pornește pe cel din Studio.',
      watch: ['artist'],
      run: (s, now) => {
        const act = studioAct(s)
        if (!readyOf(s, now) && act && !openConsent(s, act.slug) && !liveScanOf(s, act.slug)) giveConsent(s, artistOf(s), { act: act.slug, version: CONSENT_VERSION }, now)
      },
    },
    {
      at_seconds: 8,
      label: 'Artistul trimite cele trei imagini de test.',
      actor: 'artist',
      caption: 'La server ajung doar numele, mărimea și amprenta fiecărei imagini.',
      watch: ['artist'],
      run: (s, now) => {
        const act = studioAct(s)
        if (!readyOf(s, now) && act && openConsent(s, act.slug) && !liveScanOf(s, act.slug)) submitScan(s, artistOf(s), { act: act.slug, files: FILES }, now)
      },
    },
    {
      at_seconds: 18,
      label: 'Organizatorul aprobă scanarea.',
      actor: 'artist',
      caption: 'Aprobarea e o decizie în registru. Modelul de demo se pregătește, simulat.',
      decision: 'Organizatorul aprobă sau respinge scanarea. Aici o aprobă.',
      watch: ['artist'],
      run: (s, now) => {
        const act = studioAct(s)
        const scan = act ? liveScanOf(s, act.slug) : null
        if (scan && scan.status === 'primita') decideScan(s, organizerOf(s), { scan_id: scan.id, approve: true }, now)
      },
    },
    {
      at_seconds: 74,
      label: 'Modelul e gata: echipa de conținut scrie brief-ul piesei.',
      actor: 'creatori',
      caption: `Artistul (doar numele), piesa „${SONG}”, mood, o frază despre temă fără versuri, TikTok, română, șase variante, toate tonurile. Nu se cere și nu se păstrează nici versuri, nici audio.`,
      watch: ['creatori'],
      run: () => undefined,
    },
    {
      at_seconds: 84,
      label: 'Generatorul local dă șase variante în cinci stiluri.',
      actor: 'creatori',
      caption: 'În scenariu nu se apelează niciun model: variantele vin din șabloane, etichetate „variantă locală”. În aplicație, același brief merge la Claude și cade pe șabloane doar când nu merge.',
      watch: ['creatori'],
      run: () => undefined,
    },
    {
      at_seconds: 94,
      label: 'Un creator editează hook-ul uneia și trimite toate șase la aprobare.',
      actor: 'creatori',
      caption: 'Fiecare variantă devine un clip Studio de tip jackpot, cu brief-ul, creierul care l-a făcut, nota de editare și eticheta „conținut generat cu AI”, și pleacă la șeful Social Media ca sarcină.',
      decision: 'Echipa de conținut alege ce trimite și poate edita orice text înainte (și editările trec verificarea). Aici le trimite pe toate șase.',
      watch: ['creatori', 'social'],
      run: (s, now) => {
        if (clipIds(s).length > 0) return
        const ready = readyOf(s, now)
        if (!ready) return
        const sent = sendJackpotBatch(s, creatorOf(s), { model_id: ready.id, brief: { song: SONG, mood: MOOD, theme: THEME, platform: 'tiktok', lang: 'ro', tones: ['pov', 'reactie', 'trend', 'povestea', 'behind', 'fan'], count: 6 }, brain: 'local', variants: sixVariants(s, ready.artist_name) }, now)
        if (sent.ok) setRunData(s, 'clips', sent.value.map((c) => c.id).join(','))
      },
    },
    {
      at_seconds: 106,
      label: 'Șeful Social Media aprobă primele trei.',
      actor: 'social',
      caption: 'Fiecare aprobare e o decizie înregistrată: cine a cerut, cine a aprobat, pe ce acord. O respingere ar cere un motiv, care ajunge în fir la creator.',
      decision: 'Șeful Social Media aprobă sau respinge fiecare clip. Aici le aprobă.',
      watch: ['social', 'creatori', 'artist'],
      run: (s, now) => {
        for (const id of clipIds(s).slice(0, 3)) if (s.studioClips.get(id)?.status === 'trimis') decideClip(s, headOf(s), { clip_id: id, approve: true }, now)
      },
    },
    {
      at_seconds: 116,
      label: 'Șeful Social Media aprobă ultimele trei.',
      actor: 'social',
      caption: 'Nu are rost să stea o săptămână pe șase clipuri: le trece pe rând, fiecare cu decizia lui.',
      watch: ['social', 'creatori', 'artist'],
      run: (s, now) => {
        for (const id of clipIds(s).slice(3)) if (s.studioClips.get(id)?.status === 'trimis') decideClip(s, headOf(s), { clip_id: id, approve: true }, now)
      },
    },
    {
      at_seconds: 126,
      label: 'Șeful Social Media programează publicarea celor șase, simulat.',
      actor: 'social',
      caption: 'Programarea scrie o înregistrare și o linie de jurnal, nimic altceva: niciun cont real nu e atins. Artistul vede clipurile aprobate pe pagina lui, doar citire.',
      watch: ['social', 'creatori', 'artist'],
      run: (s, now) => {
        clipIds(s).forEach((id, i) => {
          if (s.studioClips.get(id)?.status === 'aprobat') scheduleClip(s, headOf(s), { clip_id: id, at: new Date(now.getTime() + (i + 1) * 3_600_000).toISOString() }, now)
        })
      },
    },
  ],
}
