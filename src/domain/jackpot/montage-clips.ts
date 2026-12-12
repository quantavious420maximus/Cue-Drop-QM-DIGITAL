import type { Store } from '../store'
import { requestClip, sendForApproval } from '../studio/clips'
import type { StudioWho } from '../studio/roles'
import type { Clip, Result } from '../studio/types'
import { cleanField } from './content-check'
import { usableModel } from './clips'
import { CLIP_MAX, CLIP_MIN } from './montage-plan'
import { isTemplateId } from './montage-templates'
import { AI_LABEL, CAPS, LANGS, type Brain, type Lang, type MontageData, type Storyboard } from './types'

import { SHOTS_MAX, ASSETS_MAX, fileName, round2 } from './montage-shared'
export { SHOTS_MAX, ASSETS_MAX, NAME_MAX, downloadable, storyboardOf } from './montage-shared'

const fail = <T>(code: string, message: string): Result<T> => ({ ok: false, errors: [{ code, message }] })

export const TEXTS_MAX = 8
export const FILE_MAX_BYTES = 200_000_000
/** The only ratio the clip has: 9 to 16, with a little room for an encoder that rounds to an even number. */
export const RATIO = 9 / 16

export interface MontageInput {
  model_id: string
  song: unknown
  montage: unknown
}

const num = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) ? v : NaN)
const obj = (v: unknown): Record<string, unknown> | null => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null)

/** The storyboard, checked: bounded lists, moments inside the clip, asset numbers that exist, file names cleaned, lines through the same field checks as the texts. */
function checkStoryboard(raw: unknown, duration: number, artist: string): Result<Storyboard> {
  const bad = <T,>(): Result<T> => fail('BAD_STORYBOARD', 'Planșa montajului nu are forma cerută.')
  const b = obj(raw)
  if (!b || !Array.isArray(b.shots) || !Array.isArray(b.assets) || !Array.isArray(b.cues)) return bad()
  if (b.shots.length < 1 || b.shots.length > SHOTS_MAX || b.assets.length < 1 || b.assets.length > ASSETS_MAX || b.cues.length > TEXTS_MAX * 2) return bad()
  const assets: Storyboard['assets'] = []
  for (const a of b.assets) {
    const o = obj(a)
    if (!o || (o.kind !== 'image' && o.kind !== 'video')) return bad()
    assets.push({ name: fileName(o.name), kind: o.kind })
  }
  const shots: Storyboard['shots'] = []
  for (const x of b.shots) {
    const o = obj(x)
    const s = num(o?.s)
    const e = num(o?.e)
    const a = num(o?.a)
    if (!(s >= 0 && e > s && e <= duration + 0.5) || !Number.isInteger(a) || a < 0 || a >= assets.length) return bad()
    shots.push({ s: round2(s), e: round2(e), a })
  }
  const cues: Storyboard['cues'] = []
  for (const x of b.cues) {
    const o = obj(x)
    const s = num(o?.s)
    const e = num(o?.e)
    if (!(s >= 0 && e > s && e <= duration + 0.5)) return bad()
    const c = cleanField(o?.text, CAPS.hook, { mode: 'strict', artist })
    if (!c.ok) return fail(c.errors[0].code, `Text pe ecran: ${c.errors[0].message}`)
    cues.push({ s: round2(s), e: round2(e), text: c.value })
  }
  return { ok: true, value: { shots, assets, cues } }
}

/**
 * What a montage clip is allowed to be, checked here whatever the browser said: every text through the field checks, the artist's name spelled
 * as in the app, 15 to 30 seconds, a 9:16 file, a song of the project or one the person declared they may use. Returns the record the store keeps.
 */
export function checkMontage(raw: unknown, artist: string): Result<MontageData> {
  const m = obj(raw)
  if (!m) return fail('NOT_OBJECT', 'Montajul nu are forma cerută.')
  if (!isTemplateId(m.template)) return fail('BAD_TEMPLATE', 'Șablonul nu există.')
  const seed = num(m.seed)
  if (!Number.isInteger(seed) || seed < 0 || seed > 2_147_483_647) return fail('BAD_SEED', 'Sămânța montajului nu e validă.')
  const seg = obj(m.segment)
  const start = num(seg?.start)
  const end = num(seg?.end)
  const duration = num(m.duration)
  if (!(duration >= CLIP_MIN && duration <= CLIP_MAX)) return fail('LENGTH', `Clipul trebuie să țină între ${CLIP_MIN} și ${CLIP_MAX} de secunde.`)
  if (!(start >= 0 && end > start && Math.abs(end - start - duration) < 0.05)) return fail('BAD_SEGMENT', 'Secțiunea din piesă nu se potrivește cu durata clipului.')
  const bpm = num(m.bpm)
  if (!(bpm >= 40 && bpm <= 240)) return fail('BAD_BPM', 'Tempoul nu e valid.')
  const cuts = num(m.cuts)
  const assets = num(m.assets)
  if (!Number.isInteger(cuts) || cuts < 2 || cuts > 90) return fail('BAD_CUTS', 'Numărul de tăieturi nu e valid.')
  if (!Number.isInteger(assets) || assets < 1 || assets > 24) return fail('BAD_ASSETS', 'Numărul de imagini nu e valid.')
  if (!(LANGS as readonly unknown[]).includes(m.lang)) return fail('BAD_LANG', 'Limba e română sau engleză.')
  if (!Array.isArray(m.texts) || m.texts.length > TEXTS_MAX) return fail('BAD_TEXTS', `Cel mult ${TEXTS_MAX} rânduri de text pe ecran.`)
  const texts: string[] = []
  for (const t of m.texts) {
    const c = cleanField(t, CAPS.hook, { mode: 'strict', artist })
    if (!c.ok) return fail(c.errors[0].code, `Text pe ecran: ${c.errors[0].message}`)
    texts.push(c.value)
  }
  const track = obj(m.track)
  if (!track || (track.source !== 'demo' && track.source !== 'upload')) return fail('BAD_TRACK', 'Sursa piesei nu e validă.')
  const rights = track.rights_declared === true
  // a song that is not the project's own is used only with the declaration, made by the person who uploaded it
  if (track.source === 'upload' && !rights) return fail('RIGHTS_REQUIRED', 'Pentru o piesă încărcată trebuie să declari că ai dreptul s-o folosești.')
  const name = cleanField(track.name, CAPS.song, { mode: 'cap' })
  const file = obj(m.file)
  if (!file) return fail('NO_FILE', 'Clipul trimis la aprobare are nevoie de un fișier făcut în browser.')
  const container = file.container
  if (container !== 'mp4' && container !== 'webm') return fail('BAD_FILE', 'Fișierul e MP4 sau WebM.')
  const via = file.via
  if (via !== 'webcodecs' && via !== 'mediarecorder') return fail('BAD_FILE', 'Calea de codare nu e validă.')
  const width = num(file.width)
  const height = num(file.height)
  const bytes = num(file.bytes)
  const seconds = num(file.seconds)
  const fps = num(file.fps)
  if (!(width >= 240 && width <= 2160 && height >= 426 && height <= 3840) || Math.abs(width / height - RATIO) > 0.01) return fail('BAD_RATIO', 'Clipul trebuie să fie vertical, 9:16.')
  if (!(bytes > 0 && bytes <= FILE_MAX_BYTES)) return fail('BAD_FILE', 'Mărimea fișierului nu e validă.')
  if (!(seconds >= CLIP_MIN - 2 && seconds <= CLIP_MAX + 2 && Math.abs(seconds - duration) <= 2)) return fail('BAD_FILE', 'Durata fișierului nu se potrivește cu planul.')
  if (!(fps >= 10 && fps <= 60)) return fail('BAD_FILE', 'Cadrele pe secundă nu sunt valide.')
  const brain: Brain = m.brain === 'claude' ? 'claude' : 'local'
  let storyboard: Storyboard | undefined
  if (m.storyboard !== undefined && m.storyboard !== null) {
    const sb = checkStoryboard(m.storyboard, duration, artist)
    if (!sb.ok) return sb
    storyboard = sb.value
  }
  const value: MontageData = {
    version: 1,
    template: m.template,
    seed,
    segment: { start: Math.round(start * 1000) / 1000, end: Math.round(end * 1000) / 1000 },
    duration: Math.round(duration * 1000) / 1000,
    bpm: Math.round(bpm * 10) / 10,
    pulse: m.pulse !== false,
    cuts,
    assets,
    texts,
    lang: m.lang as Lang,
    brain,
    track: { source: track.source, name: name.ok ? name.value : '', rights_declared: rights },
    demo_material: m.demo_material === true,
    file: { container, width, height, fps, bytes, seconds: Math.round(seconds * 100) / 100, via },
    ...(storyboard ? { storyboard } : {}),
    ai_label: AI_LABEL,
  }
  return { ok: true, value }
}

/**
 * The creator sends a clip it made in the browser: the plan's facts and the file's facts become a Studio clip of kind „montage”, which goes to the
 * head of Social Media through the same assignment, message and decision as any other. The video is not in the request and never in the store.
 */
export function sendMontage(store: Store, who: StudioWho, input: MontageInput, now: Date): Result<Clip> {
  if (!who.creator || !who.post_id) return fail('NOT_ENTITLED', 'Clipurile le trimite echipa de conținut.')
  const model = usableModel(store, String(input.model_id ?? ''), now)
  if (!model) return fail('MODEL_NOT_READY', 'Artistul nu are modelul gata sau a retras acordul.')
  const song = cleanField(input.song, CAPS.song, { mode: 'strict', artist: model.artist })
  if (!song.ok) return fail(song.errors[0].code, `Piesa: ${song.errors[0].message}`)
  const montage = checkMontage(input.montage, model.artist)
  if (!montage.ok) return montage
  const made = requestClip(store, who, { model_id: model.id, track: song.value, format: 'tiktok', style: 'ugc', text: montage.value.texts[0] ?? song.value }, now)
  if (!made.ok) return made
  const draft: Clip = { ...made.value, kind: 'montage', montage: montage.value, spec: { ...made.value.spec, aspect: '9:16', seconds: Math.round(montage.value.duration), caption: montage.value.texts[0] ?? song.value } }
  store.studioClips.set(draft.id, draft)
  return sendForApproval(store, who, { clip_id: draft.id }, now)
}
