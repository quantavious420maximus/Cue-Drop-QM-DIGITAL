import { bestCamera, camerasOf, cameraRegistry, CAMERA_TAG_EN, CAMERA_TAG_RO, landmarkName, observe, proposalFor, type Camera, type Observation } from '../cameras'
import { mayActAt, type QmContext } from './context'
import { clip, fail, L, num, obj, placeOf, S, str, type Tool } from './base-tools'
import { instantOfSaid } from './time'
import { say } from './speak'
import type { ToolResult } from './types'

/**
 * QM's simulated cameras. Every reply names the camera and its angle, says what is seen next to the landmarks, gives the estimate with its
 * margin, and ends with one proposal the app can really carry out, asked as yes or no (when something is wrong; when nothing is, it says
 * so and proposes nothing). Counts, density and patterns only: never a person.
 */

type Exec = (ctx: QmContext, tool: string, input: Record<string, unknown>) => ToolResult
let exec: Exec | null = null
/** Set by the registry: how a confirmed proposal is carried out (through the order tools, so the people walk the map). */
export const setProposalExecutor = (fn: Exec): void => {
  exec = fn
}

const ALLOWED = new Set(['send_people', 'passage', 'announce_participants', 'request_restock'])
const PERSON = /\b(persoan\w*|barbat\w*|femeie\w*|tip\w*|individ\w*|fata|baiat\w*|om\b|person|man|woman|guy|individual|someone|him|her)\b/i

const tagOf = (ctx: QmContext): string => (ctx.lang === 'en' ? CAMERA_TAG_EN : CAMERA_TAG_RO)

const PATTERN_RO = { concentric: (m: string) => `Oamenii se adună concentric lângă ${m}`, queue: (m: string) => `Se vede o coadă la ${m}`, blocked: (m: string) => `Trecerea e blocată lângă ${m}`, stream: (m: string) => `Oamenii trec în șuvoi pe lângă ${m}`, sparse: () => 'E liber, puțini oameni răspândiți' }
const PATTERN_EN = { concentric: (m: string) => `People are gathering concentrically near ${m}`, queue: (m: string) => `There is a queue at ${m}`, blocked: (m: string) => `The passage is blocked near ${m}`, stream: (m: string) => `People are streaming past ${m}`, sparse: () => 'It is clear, a few people spread out' }
const TREND_RO = { rising: 'în creștere', steady: 'stabil', falling: 'în scădere' }
const TREND_EN = { rising: 'rising', steady: 'steady', falling: 'falling' }

/** Below this many people the camera does not give a number: one or none are said as words, and a range whose two ends are both under it is never given. */
export const FEW_PEOPLE = 2

/** How many people a camera estimates, in words: nobody, almost nobody, or „aproximativ N de oameni, între A și B” (the range only when it is not just 0 to 1). */
export function peopleWords(ctx: QmContext, e: { value: number; low: number; high: number }): string {
  if (e.value <= 0) return L(ctx, 'nimeni', 'nobody')
  if (e.value < FEW_PEOPLE) return L(ctx, 'aproape nimeni', 'almost nobody')
  const ranged = e.high >= FEW_PEOPLE && e.low >= 0 && e.low < e.high
  return L(ctx, `aproximativ ${num(e.value)} de oameni${ranged ? `, între ${num(e.low)} și ${num(e.high)}` : ''}`, `about ${num(e.value)} people${ranged ? `, between ${num(e.low)} and ${num(e.high)}` : ''}`)
}

/** The same estimate as a clause of „changes”: „erau aproximativ 120 de oameni”, „nu era nimeni”. */
function sizeThen(ctx: QmContext, e: { value: number; low: number; high: number }, tense: 'was' | 'is'): string {
  if (e.value <= 0) return tense === 'was' ? L(ctx, 'nu era nimeni', 'there was nobody') : L(ctx, 'nu e nimeni', 'there is nobody')
  if (e.value < FEW_PEOPLE) return tense === 'was' ? L(ctx, 'era aproape nimeni', 'there was almost nobody') : L(ctx, 'e aproape nimeni', 'there is almost nobody')
  return tense === 'was' ? L(ctx, `erau aproximativ ${num(e.value)} de oameni`, `there were about ${num(e.value)} people`) : L(ctx, `sunt aproximativ ${num(e.value)} de oameni`, `there are about ${num(e.value)} people`)
}

/** What the camera sees, in words: the pattern next to a landmark, the estimate with its margin, the trend, and how it stands against the threshold. */
function describe(ctx: QmContext, o: Observation): string {
  const lm = landmarkName(o.landmark, ctx.lang)
  const pat = (ctx.lang === 'en' ? PATTERN_EN : PATTERN_RO)[o.pattern](lm)
  const trend = (ctx.lang === 'en' ? TREND_EN : TREND_RO)[o.trend]
  const th = o.above_threshold ? L(ctx, ', peste prag', ', above the threshold') : o.near_threshold ? L(ctx, ', aproape de prag', ', close to the threshold') : ''
  const few = o.estimate.value < FEW_PEOPLE
  // an empty view is not „puțini oameni răspândiți”: it says so, and names nobody
  const lead = few && o.pattern === 'sparse' ? L(ctx, 'E liber', 'It is clear') : pat
  const who = few ? L(ctx, `${peopleWords(ctx, o.estimate)} în cadru`, `${peopleWords(ctx, o.estimate)} in view`) : peopleWords(ctx, o.estimate)
  return L(ctx, `${lead}${few ? ':' : ','} ${who}, ${trend}. Densitatea e ${Math.round(o.density * 100)}% din cât arată harta${th}.`, `${lead}${few ? ':' : ','} ${who}, ${trend}. The map shows ${Math.round(o.density * 100)}% density here${th}.`)
}

const intro = (ctx: QmContext, c: Camera): string => L(ctx, `Accesez camera ${c.id}, unghiul ${num(c.direction)} de grade, spre ${c.place_name}.`, `Accessing camera ${c.id}, angle ${num(c.direction)} degrees, towards ${c.place_name}.`)

const wire = (ctx: QmContext, o: Observation): Record<string, unknown> => ({ id: o.camera.id, name: o.camera.name, place_id: o.camera.place_id, place: o.camera.place_name, x: o.camera.x, z: o.camera.z, direction: o.camera.direction, fov: o.camera.fov, range: o.camera.range, tag: tagOf(ctx), simulated: true, sketch: o.sketch, pattern: o.pattern, density: o.density })

const PROPOSAL_RO: Record<string, string> = { send_crowd: 'Vrei să trimit crowd control ca să degajeze oamenii?', send_stewards: 'Vrei să trimit stewarzi ca să ordoneze zona?', open_passage: 'Vrei să deschid o trecere ca să se descarce sectorul?', announce: 'Vrei să fac un anunț către participanți?', restock: 'Vrei să trimit oameni de la bar ca să servească mai repede?', first_aid: 'Vrei să trimit o echipă medicală?' }
export const PROPOSAL_EN: Record<string, string> = { send_crowd: 'Shall I send crowd control to clear the people?', send_stewards: 'Shall I send stewards to order the area?', open_passage: 'Shall I open a passage to relieve the sector?', announce: 'Shall I make an announcement to participants?', restock: 'Shall I send bar staff to serve faster?', first_aid: 'Shall I send a medical team?' }

const ITEM_RO: Record<string, string> = { send_crowd: 'Trimit crowd control să degajeze oamenii', send_stewards: 'Trimit stewarzi să ordoneze zona', open_passage: 'Deschid o trecere ca să se descarce sectorul', announce: 'Fac un anunț către participanți', restock: 'Trimit oameni de la bar să servească mai repede', first_aid: 'Trimit o echipă medicală' }
const ITEM_EN: Record<string, string> = { send_crowd: 'I send crowd control to clear the people', send_stewards: 'I send stewards to order the area', open_passage: 'I open a passage to relieve the sector', announce: 'I make an announcement to participants', restock: 'I send bar staff to serve faster', first_aid: 'I send a medical team' }

function look(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const askedPerson = input.find_person === true || PERSON.test(str(input.target))
  if (askedPerson) {
    return { ok: false, data: { privacy: true }, error: L(ctx, 'Nu caut, nu urmăresc și nu recunosc persoane: camerele simulate dau doar numere, densitate și tipare ale mulțimii. Pot să-ți spun câți oameni sunt într-un loc și unde se adună.', 'I do not look for, follow or recognise people: the simulated cameras give only counts, density and crowd patterns. I can tell you how many people are at a place and where they gather.'), denied: true }
  }
  let cam: Camera | null = null
  const named = str(input.camera).match(/(\d{1,3})/)
  if (named) cam = cameraRegistry(ctx.store).find((c) => c.id === `C-${named[1].padStart(2, '0')}`) ?? null
  if (!cam && str(input.camera) !== '') return fail(L(ctx, `Nu există camera „${clip(str(input.camera), 20)}”.`, `There is no camera “${clip(str(input.camera), 20)}”.`))
  let focusId: string | undefined
  if (!cam) {
    const p = placeOf(ctx, input.place)
    if ('result' in p) return p.result
    cam = bestCamera(ctx.store, p.place.id)
    focusId = p.place.id
    if (!cam) return { ok: false, data: {}, nodata: true, error: L(ctx, `Nu am nicio cameră care să vadă ${p.place.name}.`, `I have no camera that sees ${p.place.name}.`) }
  }
  let at = ctx.now
  let past = ctx.viewing
  if (str(input.time) !== '') {
    const w = instantOfSaid(ctx, input.time)
    if ('error' in w) return fail(w.error)
    at = w.at
    past = Math.abs(w.at.getTime() - ctx.real_now.getTime()) > 20_000
  }
  const o = observe(ctx.store, cam, at)
  const body = `${intro(ctx, cam)} ${describe(ctx, o)}`
  const base = { camera: wire(ctx, o), observation: { pattern: o.pattern, density: o.density, estimate: o.estimate, trend: o.trend, above_threshold: o.above_threshold }, simulated_camera: true }
  const focus = { id: focusId ?? cam.place_id }
  // on another moment: what was seen, and nothing proposed (nothing can be done there)
  if (past) return { ok: true, data: { ...base, said: `${body} ${L(ctx, 'Asta s-a văzut atunci; nu propun nimic.', 'That is what was seen then; I propose nothing.')}` }, ...(cam.place_id.startsWith('alee:') || cam.place_id.startsWith('zona:') ? {} : { focus }) }
  const proposal = proposalFor(o)
  if (!proposal) return { ok: true, data: { ...base, said: `${body} ${L(ctx, 'Nu e nicio problemă acum, nu propun nimic.', 'There is no problem now, so I propose nothing.')}` }, ...(cam.place_id.startsWith('alee:') || cam.place_id.startsWith('zona:') ? {} : { focus }) }
  const place = ctx.store.workPoints.get(cam.place_id)
  if (!place || (!mayActAt(ctx, cam.place_id))) {
    return { ok: true, data: { ...base, said: `${body} ${L(ctx, 'Locul acesta nu ține de partea ta, așa că nu propun nicio acțiune.', 'This place is not in your part, so I propose no action.')}` }, focus }
  }
  const question = (ctx.lang === 'en' ? PROPOSAL_EN : PROPOSAL_RO)[proposal.kind]
  const said = `${body} ${question}`
  if (ctx.confirmed && typeof input.execute === 'object' && input.execute !== null) {
    // „Da”: the proposal goes through the order path, so the people are seen walking on the map
    const ex = input.execute as { tool?: unknown; input?: unknown }
    if (typeof ex.tool === 'string' && ALLOWED.has(ex.tool) && exec) {
      const r = exec(ctx, ex.tool, (ex.input ?? {}) as Record<string, unknown>)
      // the answer is the order's own sentence (who was asked, how long they take), said in the name of the camera tool that carried the „Da”
      return { ...r, data: { ...r.data, ...(r.ok && !r.pending ? { said: say(ex.tool, r, ctx.lang) } : {}), camera: base.camera, simulated_camera: true } }
    }
  }
  return { ok: true, data: { ...base, said, described: body, proposal: proposal.kind, needs_confirmation: true, executed: false }, focus, pending: { prompt: said, item: (ctx.lang === 'en' ? ITEM_EN : ITEM_RO)[proposal.kind] ?? question, input: { ...input, execute: { tool: proposal.tool, input: proposal.input } } } }
}

function list(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const p = placeOf(ctx, input.place)
  if ('result' in p) return p.result
  const cams = camerasOf(ctx.store, p.place.id)
  if (cams.length === 0) return { ok: false, data: {}, nodata: true, error: L(ctx, `Nu am nicio cameră la ${p.place.name}.`, `I have no camera at ${p.place.name}.`) }
  const o = observe(ctx.store, cams[0], ctx.now)
  return { ok: true, data: { camera: wire(ctx, o), simulated_camera: true, said: L(ctx, `${p.place.name}: ${num(cams.length)} ${cams.length === 1 ? 'cameră simulată' : 'camere simulate'}, ${cams.map((c) => `${c.id} (unghi ${num(c.direction)} de grade)`).join(', ')}. Vede ${cams[0].landmarks.map((m) => landmarkName(m, 'ro')).join(', ')}.`, `${p.place.name}: ${num(cams.length)} simulated ${cams.length === 1 ? 'camera' : 'cameras'}, ${cams.map((c) => `${c.id} (angle ${num(c.direction)} degrees)`).join(', ')}. It sees ${cams[0].landmarks.map((m) => landmarkName(m, 'en')).join(', ')}.`) }, focus: { id: p.place.id } }
}

function densest(ctx: QmContext): ToolResult {
  const all = cameraRegistry(ctx.store).map((c) => observe(ctx.store, c, ctx.now)).filter((o) => o.camera.kind !== 'central')
  const top = all.sort((a, b) => b.density - a.density || a.camera.id.localeCompare(b.camera.id))[0]
  if (!top) return { ok: false, data: {}, nodata: true, error: L(ctx, 'Nu am nicio cameră.', 'I have no camera.') }
  const text = `${intro(ctx, top.camera)} ${L(ctx, 'Cel mai aglomerat loc acum.', 'The busiest place now.')} ${describe(ctx, top)}`
  return { ok: true, data: { camera: wire(ctx, top), simulated_camera: true, said: text }, focus: ctx.store.workPoints.has(top.camera.place_id) ? { id: top.camera.place_id } : undefined }
}

function compare(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const a = placeOf(ctx, input.a)
  if ('result' in a) return a.result
  const b = placeOf(ctx, input.b)
  if ('result' in b) return b.result
  const ca = bestCamera(ctx.store, a.place.id)
  const cb = bestCamera(ctx.store, b.place.id)
  if (!ca || !cb) return { ok: false, data: {}, nodata: true, error: L(ctx, 'Nu am camere la unul dintre locuri.', 'I have no camera at one of the places.') }
  const oa = observe(ctx.store, ca, ctx.now)
  const ob = observe(ctx.store, cb, ctx.now)
  const more = oa.density >= ob.density ? oa : ob
  return { ok: true, data: { camera: wire(ctx, more), simulated_camera: true, said: L(ctx, `Camera ${ca.id} la ${a.place.name}: densitate ${Math.round(oa.density * 100)}%, ${peopleWords(ctx, oa.estimate)}. Camera ${cb.id} la ${b.place.name}: ${Math.round(ob.density * 100)}%, ${peopleWords(ctx, ob.estimate)}. Mai aglomerat e ${more.camera.place_name}.`, `Camera ${ca.id} at ${a.place.name}: density ${Math.round(oa.density * 100)}%, ${peopleWords(ctx, oa.estimate)}. Camera ${cb.id} at ${b.place.name}: ${Math.round(ob.density * 100)}%, ${peopleWords(ctx, ob.estimate)}. ${more.camera.place_name} is busier.`) } }
}

function changes(ctx: QmContext, input: Record<string, unknown>): ToolResult {
  const p = placeOf(ctx, input.place)
  if ('result' in p) return p.result
  const cam = bestCamera(ctx.store, p.place.id)
  if (!cam) return { ok: false, data: {}, nodata: true, error: L(ctx, `Nu am nicio cameră la ${p.place.name}.`, `I have no camera at ${p.place.name}.`) }
  const minutes = Math.max(5, Math.min(60, typeof input.minutes === 'number' ? Math.floor(input.minutes) : 15))
  const now = observe(ctx.store, cam, ctx.now)
  const then = observe(ctx.store, cam, new Date(ctx.now.getTime() - minutes * 60_000))
  const diff = now.estimate.value - then.estimate.value
  return { ok: true, data: { camera: wire(ctx, now), simulated_camera: true, said: L(ctx, `${intro(ctx, cam)} Acum ${minutes} de minute ${sizeThen(ctx, then.estimate, 'was')}, acum ${sizeThen(ctx, now.estimate, 'is')}${now.estimate.value < FEW_PEOPLE && then.estimate.value < FEW_PEOPLE ? '' : `, adică ${diff >= 0 ? `cu ${num(diff)} mai mulți` : `cu ${num(-diff)} mai puțini`}`}. Tiparul acum: ${now.pattern === 'sparse' ? 'liber' : now.pattern === 'queue' ? 'coadă' : now.pattern === 'blocked' ? 'trecere blocată' : now.pattern === 'stream' ? 'șuvoi' : 'adunare concentrică'}.`, `${intro(ctx, cam)} ${minutes} minutes ago ${sizeThen(ctx, then.estimate, 'was')}, now ${sizeThen(ctx, now.estimate, 'is')}${now.estimate.value < FEW_PEOPLE && then.estimate.value < FEW_PEOPLE ? '' : `, that is ${diff >= 0 ? `${num(diff)} more` : `${num(-diff)} fewer`}`}. The pattern now: ${now.pattern}.`) }, focus: ctx.store.workPoints.has(p.place.id) ? { id: p.place.id } : undefined }
}

export const CAMERA_TOOLS: Tool[] = [
  { name: 'camera_look', description: 'SIMULATED cameras (no picture exists, the view is worked out from the map model). Looks at a place through its best camera, or the one named (“camera 7”), at now or at an hour: names the camera and angle, says where people gather relative to the landmarks (concentric, queue, blocked passage, stream, sparse), an estimate with its margin, the trend and the threshold, and ends with ONE proposal to confirm (send crowd control, open a passage...) or says nothing is wrong. Say “camera C-07” as the tool says. Counts and patterns only: if asked to find, follow or describe a particular person, call it with find_person true: it refuses.', input_schema: obj({ place: S('The place as said (by number too: “sanitary block 6”).'), camera: S('A camera, like “7” or “C-07”.'), time: S('An hour, like “21:00”, to see what was seen then.'), find_person: { type: 'boolean', description: 'True when the person asked to find, follow or identify a particular individual.' }, target: S('Who or what the person asked to see, in their words.') }), run: look, confirms: true },
  { name: 'camera_list', description: 'The simulated cameras of a place or zone, with their angles and what they see.', input_schema: obj({ place: S('A place or zone.') }, ['place']), run: list },
  { name: 'camera_densest', description: 'Where the densest spot is now, through the simulated cameras.', input_schema: obj({}), run: (ctx) => densest(ctx) },
  { name: 'camera_compare', description: 'Compares two places through their simulated cameras: which is busier.', input_schema: obj({ a: S('First place.'), b: S('Second place.') }, ['a', 'b']), run: compare },
  { name: 'camera_changes', description: 'What changed at a place in the last minutes, through its simulated camera.', input_schema: obj({ place: S('The place.'), minutes: { type: 'integer', description: 'How many minutes back, 5 to 60.' } }, ['place']), run: changes },
]
