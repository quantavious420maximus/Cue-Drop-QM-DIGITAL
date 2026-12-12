import { actsOf } from '../logistica/acts'
import type { Store } from '../store'
import { decideClip, requestClip, scheduleClip, sendForApproval } from '../studio/clips'
import { CONSENT_VERSION } from '../studio/consent'
import { readyModels, scanStatus } from '../studio/models'
import { approverPost, creatorPosts, studioWho, whoIsPost, type StudioWho } from '../studio/roles'
import { decideScan, giveConsent, liveScanOf, openConsent, submitScan } from '../studio/scans'
import type { Clip, ScanFile } from '../studio/types'
import { runData, setRunData } from './state'
import type { Pane, Scenario } from './types'

/** The act the scenario plays with: the second act of the programme (an invented name). The first is the headliner of the artist scenarios. */
export const studioAct = (store: Store): { slug: string; name: string } | null => actsOf(store)[1] ?? actsOf(store)[0] ?? null

/** Three files that stand for a scan: the scenario sends no image, only what the real flow keeps (name, size, hash). The images of the demo are the project's abstract avatars. */
export const FILES: ScanFile[] = [1, 2, 3].map((i) => ({ name: `scan-demo-${i}.svg`, size: 600 + i, hash: `5${i}`.repeat(32) }))

export const creatorOf = (store: Store): StudioWho => {
  const team = creatorPosts(store)
  const post = team.find((p) => p.title === 'Editor conținut live') ?? team[0]
  return post ? whoIsPost(store, post.id) : studioWho(store, null, new Date())
}
export const headOf = (store: Store): StudioWho => {
  const post = approverPost(store)
  return post ? whoIsPost(store, post.id) : studioWho(store, null, new Date())
}
export const artistOf = (store: Store): StudioWho => {
  const act = studioAct(store)
  return studioWho(store, act ? { kind: 'role', claim: { role: 'artist', sub: act.slug } } : null, new Date())
}
export const organizerOf = (store: Store): StudioWho => studioWho(store, { kind: 'role', claim: { role: 'organizator', sub: '-' } }, new Date())

const panes = (): Pane[] => [
  { id: 'artist', role: 'artist', title: 'Pagina artistului', path: (store) => `/artist/${studioAct(store)?.slug ?? ''}` },
  { id: 'organizator', role: 'organizator', title: 'Studio, organizatorul', path: () => '/consola/studio' },
  { id: 'creatori', role: 'organizator', title: 'Studio, echipa de conținut', path: (store) => `/consola/studio?ca=${encodeURIComponent(creatorOf(store).post_id ?? '')}` },
  { id: 'social', role: 'organizator', title: 'Studio, șeful Social Media', path: (store) => `/consola/studio?ca=${encodeURIComponent(headOf(store).post_id ?? '')}` },
]

/** The clip the scenario works on: made by this run, or by a person who got there first. Null until there is one. */
const clipOf = (store: Store): Clip | null => {
  const id = runData(store, 'clip')
  return id ? (store.studioClips.get(id) ?? null) : null
}

/** Makes the draft when the model is ready and nobody did. Quiet when the model is not ready yet (the next step tries again). */
function ensureClip(store: Store, now: Date): Clip | null {
  const have = clipOf(store)
  if (have) return have
  const act = studioAct(store)
  const model = readyModels(store, now).find((m) => m.act === act?.slug)
  if (!model) return null
  const r = requestClip(store, creatorOf(store), { model_id: model.id, track: 'Valul de vară', format: 'tiktok', style: 'ugc', text: 'Vine vara, vin și eu pe scenă.' }, now)
  if (!r.ok) return null
  setRunData(store, 'clip', r.value.id)
  return r.value
}

/** Every reason a step of this scenario can give for waiting; each has English in the glossary. */
export const STUDIO_WAITS: readonly string[] = []
const W_CONSENT = 'Pasul așteaptă acordul artistului.'
const W_SCAN = 'Pasul așteaptă ca artistul să trimită imaginile.'
const W_DECISION = 'Pasul așteaptă aprobarea scanării.'
const W_TRAINING_START = 'Pasul așteaptă ca antrenarea simulată să înceapă.'
const W_TRAINING = 'Modelul încă se antrenează, simulat. Pasul așteaptă ca antrenarea să se termine.'
const W_SENT = 'Pasul așteaptă ca macheta să fie trimisă la aprobare.'
const W_DECIDED = 'Pasul așteaptă decizia șefului Social Media.'
const W_WITHDRAWN = 'Acordul a fost retras, deci scenariul nu mai poate merge mai departe. Oprește-l.'
const W_STOPPED = 'Clipul a fost oprit, deci nu se mai poate programa. Oprește scenariul.'
const W_REJECTED = 'Clipul a fost respins, deci nu se mai poate programa. Oprește scenariul.'

Object.assign(STUDIO_WAITS, [W_CONSENT, W_SCAN, W_DECISION, W_TRAINING_START, W_TRAINING, W_SENT, W_DECIDED, W_WITHDRAWN, W_REJECTED, W_STOPPED])

/** The scan of the scenario's act, as it is now, or null while there is none. */
const scanNow = (store: Store, now: Date): { status: ReturnType<typeof scanStatus> } | null => {
  const act = studioAct(store)
  const scan = act ? liveScanOf(store, act.slug) : null
  return scan ? { status: scanStatus(store, scan, now) } : null
}

/** What a step that needs the model to be ready waits for: the training, which only the clock and the approval move. */
const needsReadyModel = (store: Store, now: Date): string | null => {
  if (clipOf(store)) return null
  const scan = scanNow(store, now)
  if (!scan) return W_SCAN
  if (scan.status === 'retrasa') return W_WITHDRAWN
  if (scan.status === 'primita') return W_DECISION
  return scan.status === 'gata' ? null : W_TRAINING
}

const clipStatus = (store: Store): Clip['status'] | null => {
  const c = clipOf(store)
  return c ? (store.studioClips.get(c.id)?.status ?? null) : null
}

export const studioScenario: Scenario = {
  id: 'de-la-scanare-la-clip-aprobat',
  title: 'De la scanare la clip aprobat',
  summary: 'Un artist dă acordul și trimite trei imagini, organizatorul aprobă scanarea, modelul de demo se pregătește (simulat), echipa de conținut, care vede doar numele, face o machetă de clip, șeful Social Media o aprobă și programează publicarea (simulat). Nimic nu pleacă din aplicație.',
  cast: panes(),
  blocked: (store) => {
    const act = studioAct(store)
    if (!act) return 'Programul nu are niciun act. Apasă „Pornește de la zero”.'
    if (!approverPost(store) || creatorPosts(store).length === 0) return 'Structura nu are postul de șef Social Media sau echipa Creatori.'
    if (liveScanOf(store, act.slug) || openConsent(store, act.slug)) return `„${act.name}” are deja un acord sau o scanare în Studio. Apasă „Pornește de la zero” ca să joci scenariul din nou.`
    return null
  },
  steps: [
    {
      at_seconds: 0,
      label: 'Artistul citește textul și dă acordul.',
      actor: 'artist',
      caption: 'Acordul e un pas separat, cu înregistrarea lui: scopul, textul exact de pe ecran, versiunea și data. Textul e de demo, neverificat juridic.',
      decision: 'Artistul alege dacă acceptă să existe un model de demo al imaginii lui. Poate retrage acordul oricând.',
      watch: ['artist'],
      run: (s, now) => {
        const act = studioAct(s)
        if (act && !openConsent(s, act.slug) && !liveScanOf(s, act.slug)) giveConsent(s, artistOf(s), { act: act.slug, version: CONSENT_VERSION }, now)
      },
    },
    {
      at_seconds: 8,
      label: 'Artistul trimite cele trei imagini de test.',
      actor: 'artist',
      caption: 'La server ajung doar numele, mărimea și amprenta fiecărei imagini, nu imaginile. Scanarea apare în coada organizatorului.',
      watch: ['artist', 'organizator'],
      waitFor: (s) => {
        const act = studioAct(s)
        return act && (openConsent(s, act.slug) || liveScanOf(s, act.slug)) ? null : W_CONSENT
      },
      run: (s, now) => {
        const act = studioAct(s)
        if (act && openConsent(s, act.slug) && !liveScanOf(s, act.slug)) submitScan(s, artistOf(s), { act: act.slug, files: FILES }, now)
      },
    },
    {
      at_seconds: 18,
      label: 'Organizatorul aprobă scanarea.',
      actor: 'organizator',
      caption: 'Aprobarea e o decizie în registru, cu scanarea și acordul ca temei. Modelul de demo începe să se pregătească.',
      decision: 'Organizatorul aprobă sau respinge scanarea (o respingere cere un motiv pe care artistul îl vede). Aici o aprobă.',
      watch: ['organizator', 'artist'],
      waitFor: (s, now) => {
        const scan = scanNow(s, now)
        return scan ? (scan.status === 'retrasa' ? W_WITHDRAWN : null) : W_SCAN
      },
      run: (s, now) => {
        const act = studioAct(s)
        const scan = act ? liveScanOf(s, act.slug) : null
        if (scan && scan.status === 'primita') decideScan(s, organizerOf(s), { scan_id: scan.id, approve: true }, now)
      },
    },
    {
      at_seconds: 40,
      label: 'Modelul se antrenează, simulat.',
      actor: 'artist',
      caption: 'Nu se antrenează nimic în realitate: stările trec doar după ceas, fără cronometre. Artistul vede „în antrenare”, echipa de conținut încă nu vede nimic.',
      watch: ['artist', 'creatori'],
      waitFor: (s, now) => {
        const scan = scanNow(s, now)
        if (!scan) return W_SCAN
        if (scan.status === 'retrasa') return W_WITHDRAWN
        return scan.status === 'primita' ? W_DECISION : scan.status === 'aprobata' ? W_TRAINING_START : null
      },
      run: () => undefined,
    },
    {
      at_seconds: 72,
      label: 'Modelul e gata: echipa de conținut vede numele artistului.',
      actor: 'creatori',
      caption: 'Echipa de conținut vede doar numele artistului, nu imaginile, nu acordul și nu calea modelului. Își poate cere o machetă de clip.',
      watch: ['creatori', 'artist'],
      waitFor: needsReadyModel,
      run: () => undefined,
    },
    {
      at_seconds: 82,
      label: 'Echipa de conținut face o machetă de clip.',
      actor: 'creatori',
      caption: 'Piesa, formatul TikTok, stilul UGC și un text. Motorul simulat desenează mișcare abstractă cu numele artistului, marcată „machetă de demo, conținut generat cu AI”.',
      watch: ['creatori'],
      waitFor: needsReadyModel,
      run: (s, now) => void ensureClip(s, now),
    },
    {
      at_seconds: 92,
      label: 'Clipul pleacă la aprobare.',
      actor: 'creatori',
      caption: 'Clipul trimis la aprobare devine o sarcină atribuită șefului Social Media, cu un fir de discuție în care se întoarce răspunsul.',
      watch: ['creatori', 'social'],
      waitFor: (s, now) => needsReadyModel(s, now) ?? (clipOf(s) ? null : W_SENT),
      run: (s, now) => {
        const clip = ensureClip(s, now)
        if (clip && (clip.status === 'ciorna' || clip.status === 'respins')) sendForApproval(s, creatorOf(s), { clip_id: clip.id }, now)
      },
    },
    {
      at_seconds: 104,
      label: 'Șeful Social Media aprobă clipul.',
      actor: 'social',
      caption: 'Aprobarea e o decizie înregistrată: cine a cerut, cine a aprobat și pe ce acord. O respingere ar cere un motiv, care ajunge în fir la cel care a cerut clipul.',
      decision: 'Șeful Social Media aprobă sau respinge clipul. Aici îl aprobă.',
      watch: ['social', 'creatori', 'artist'],
      waitFor: (s) => (clipStatus(s) === 'ciorna' || clipStatus(s) === 'respins' || clipStatus(s) === null ? W_SENT : null),
      run: (s, now) => {
        const clip = ensureClip(s, now)
        const current = clip ? s.studioClips.get(clip.id) : null
        if (current?.status === 'trimis') decideClip(s, headOf(s), { clip_id: current.id, approve: true }, now)
      },
    },
    {
      at_seconds: 116,
      label: 'Șeful Social Media programează publicarea, simulat.',
      actor: 'social',
      caption: 'Programarea scrie o înregistrare și o linie de jurnal, nimic altceva: niciun cont real nu e atins.',
      watch: ['social', 'creatori'],
      waitFor: (s) => {
        const status = clipStatus(s)
        if (status === 'respins') return W_REJECTED
        if (status === 'oprit') return W_STOPPED
        return status === 'trimis' || status === 'ciorna' || status === null ? W_DECIDED : null
      },
      run: (s, now) => {
        const clip = clipOf(s)
        const current = clip ? s.studioClips.get(clip.id) : null
        if (current?.status === 'aprobat') scheduleClip(s, headOf(s), { clip_id: current.id, at: new Date(now.getTime() + 3_600_000).toISOString() }, now)
      },
    },
  ],
}
