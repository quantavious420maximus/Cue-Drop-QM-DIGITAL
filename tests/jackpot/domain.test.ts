import { describe, expect, it } from 'vitest'
import { checkConcept, cleanField, cleanTag, diffNote, fitDurations, forbiddenIn } from '../../src/domain/jackpot/content-check'
import { generateConcepts, GENERATE_MAX, newGenerateLimiter, takeGenerate, timeoutFor, tokensFor, variantsFromAnswer } from '../../src/domain/jackpot/generate'
import { localVariant, localVariants, styleFor } from '../../src/domain/jackpot/local-generator'
import { cleanBrief, sendJackpotBatch, usableModel } from '../../src/domain/jackpot/clips'
import { conceptSeconds, STYLE_IDS, TONES, type Brief, type Concept } from '../../src/domain/jackpot/types'
import type { ClaudeLike } from '../../src/domain/qm/claude'
import { clipsFor } from '../../src/domain/studio/views'
import { decideClip, scheduleClip, stopClipsOfModel } from '../../src/domain/studio/clips'
import { withdrawConsent } from '../../src/domain/studio/scans'
import { artistStudio } from '../../src/domain/studio/views'
import { actOf, newStore, readyModel, whoArtist, whoCreator, whoHead, whoOrganizer } from '../studio/helpers'

const ARTIST = 'Vlad Nistor'
const brief = (over: Partial<Brief> = {}): Brief => ({ model_id: 'm', song: 'Valul de vară', mood: 'pop luminos', theme: 'o vară care nu se termină', platform: 'tiktok', lang: 'ro', count: 6, tones: [...TONES], ...over })
const good = (): Concept => localVariant(brief(), ARTIST, 0)

describe('verificarea de conținut', () => {
  it('scoate caracterele de control și unește rândurile', () => {
    const r = cleanField('  Salut\u0000\n\tlume​  ', 50)
    expect(r).toEqual({ ok: true, value: 'Salut lume' })
  })
  it('refuză link-uri, @mențiuni și cuvinte interzise', () => {
    for (const t of ['vezi https://exemplu.ro', 'intră pe www.ceva.com', 'ceva.ro/x', 'scrie-mi @cineva', 'despre alegeri', 'un tratament nou', 'Despre ALEGERI']) expect(cleanField(t, 80).ok, t).toBe(false)
    expect(cleanField('o seară cu prietenii, la mare', 80).ok).toBe(true)
    expect(forbiddenIn('Pe scena partidului')).toBe('partid')
    expect(forbiddenIn('Apartament nou')).toBeNull()
  })
  it('lungimea: strict refuză, cap taie la cuvânt', () => {
    expect(cleanField('a'.repeat(61), 60, { mode: 'strict' }).ok).toBe(false)
    const cut = cleanField('cuvânt '.repeat(20), 60, { mode: 'cap' })
    expect(cut.ok && cut.value.length).toBeLessThanOrEqual(60)
  })
  it('numele artistului trebuie scris exact', () => {
    expect(cleanField('cu Vlad Nistor pe scenă', 80, { artist: ARTIST }).ok).toBe(true)
    expect(cleanField('cu vlad nistor pe scenă', 80, { artist: ARTIST }).ok).toBe(false)
  })
  it('hashtagurile: doar litere, cifre și _, fără #', () => {
    expect(cleanTag('#Valul de vară!')).toBe('Valuldevară')
    expect(cleanTag('#a')).toBeNull()
    expect(cleanTag('#alegeri')).toBeNull()
  })
  it('un concept valid trece; unul cu link în orice câmp nu', () => {
    const c = good()
    expect(checkConcept(c, { artist: ARTIST, mode: 'strict' }).ok).toBe(true)
    for (const field of ['hook', 'caption', 'format_note', 'rationale'] as const) expect(checkConcept({ ...c, [field]: 'vezi ceva.com' }, { artist: ARTIST }).ok, field).toBe(false)
    expect(checkConcept({ ...c, beats: c.beats.map((b, i) => (i === 1 ? { ...b, text: 'scrie @cineva' } : b)) }, { artist: ARTIST }).ok).toBe(false)
    expect(checkConcept({ ...c, hashtags: ['a', 'b'] }, { artist: ARTIST }).ok).toBe(false)
  })
  it('durata: 9 până la 20 de secunde, hook-ul numără 2; modelul e ajustat, omul nu', () => {
    const c = good()
    const long = { ...c, beats: c.beats.map((b) => ({ ...b, seconds: 7 })) }
    expect(checkConcept(long, { artist: ARTIST, mode: 'strict' }).ok).toBe(false)
    const fixed = checkConcept(long, { artist: ARTIST, mode: 'cap' })
    expect(fixed.ok && conceptSeconds(fixed.value)).toBeLessThanOrEqual(20)
    expect(fitDurations({ beats: [{ seconds: 1 }, { seconds: 1 }, { seconds: 1 }] }).beats.reduce((s, b) => s + b.seconds, 0)).toBeGreaterThanOrEqual(7)
  })
  it('nota de editare spune ce s-a schimbat', () => {
    const c = good()
    expect(diffNote(c, c, 'Ana')).toBe('Neschimbat de Ana.')
    expect(diffNote(c, { ...c, hook: 'Altceva', caption: 'Alta' }, 'Ana')).toBe('Editat de Ana: hook, descrierea.')
    expect(diffNote(null, c, 'Ana')).toContain('fără comparație')
  })
})

describe('generatorul local', () => {
  it('fiecare șablon, în ambele limbi, pentru fiecare ton, trece verificarea', () => {
    for (const lang of ['ro', 'en'] as const)
      for (const tone of TONES)
        for (let i = 0; i < 12; i++) {
          const c = localVariant(brief({ lang, tones: [tone], song: 'A'.repeat(80), mood: 'm'.repeat(60), theme: 't'.repeat(200) }), ARTIST, i)
          expect(c.tone).toBe(tone)
          expect(conceptSeconds(c)).toBeGreaterThanOrEqual(9)
          expect(conceptSeconds(c)).toBeLessThanOrEqual(20)
        }
  })
  it('e determinist și dă 6 variante diferite, cu cinci stiluri vizuale', () => {
    const a = localVariants(brief(), ARTIST)
    expect(a).toEqual(localVariants(brief(), ARTIST))
    expect(new Set(a.map((c) => c.hook)).size).toBe(6)
    expect(new Set([0, 1, 2, 3, 4, 5].map(styleFor)).size).toBe(STYLE_IDS.length)
  })
  it('numele artistului apare exact ca în aplicație', () => {
    const all = JSON.stringify(localVariants(brief(), ARTIST))
    expect(all).toContain(ARTIST)
    expect(all.toLowerCase().split('vlad nistor').length).toBe(all.split(ARTIST).length)
  })
})

const answer = (variants: unknown[], stop = 'end_turn') => ({ stop_reason: stop, content: [{ type: 'text', text: JSON.stringify({ variants }) }] })
const fake = (replies: (() => unknown)[]): ClaudeLike & { calls: number; bodies: unknown[] } => {
  const f = { calls: 0, bodies: [] as unknown[], messages: { create: (body: unknown) => { f.calls++; f.bodies.push(body); const r = replies[Math.min(f.calls - 1, replies.length - 1)]; return Promise.resolve().then(() => r()) } } }
  return f as unknown as ClaudeLike & { calls: number; bodies: unknown[] }
}

describe('generare cu Claude (clientul e injectat, fără rețea)', () => {
  const six = () => localVariants(brief(), ARTIST)
  it('un apel, toate variantele, valid: brain claude', async () => {
    const c = fake([() => answer(six())])
    const out = await generateConcepts(c, brief(), ARTIST)
    expect(out).toMatchObject({ brain: 'claude', notice: null, model_calls: 1 })
    expect(out.variants).toHaveLength(6)
    expect(c.calls).toBe(1)
    const body = c.bodies[0] as { model: string; max_tokens: number; output_config: { format: { type: string } }; system: string }
    expect(body.model).toBe('claude-sonnet-5-5')
    expect(body.max_tokens).toBe(tokensFor(6))
    expect(body.max_tokens).toBeLessThan(4000)
    expect(body.output_config.format.type).toBe('json_schema')
    expect(body.system).toMatch(/Never quote or paraphrase song lyrics/)
  })
  it('fără cheie: local, fără niciun apel', async () => {
    const out = await generateConcepts(null, brief(), ARTIST)
    expect(out).toMatchObject({ brain: 'local', model_calls: 0 })
    expect(out.variants).toHaveLength(6)
  })
  it('JSON nevalid: fără a doua generare plătită', async () => {
    const c = fake([() => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: 'nu e json' }] }), () => answer(six())])
    expect(await generateConcepts(c, brief(), ARTIST)).toMatchObject({ brain: 'local', model_calls: 1 })
  })
  it('JSON incomplet: local', async () => {
    const c = fake([() => ({ stop_reason: 'end_turn', content: [{ type: 'text', text: '{' }] })])
    expect(await generateConcepts(c, brief(), ARTIST)).toMatchObject({ brain: 'local', model_calls: 1 })
    expect(c.calls).toBe(1)
  })
  it('un link într-un singur câmp respinge tot lotul', async () => {
    const bad = six()
    bad[3] = { ...bad[3], caption: 'vezi exemplu.com' }
    const c = fake([() => answer(bad)])
    expect(await generateConcepts(c, brief(), ARTIST)).toMatchObject({ brain: 'local' })
    expect(variantsFromAnswer(JSON.stringify({ variants: bad }), brief(), ARTIST)).toBeNull()
  })
  it('eroare, refuz, tăiat: local', async () => {
    expect(await generateConcepts(fake([() => { throw new Error('x') }]), brief(), ARTIST)).toMatchObject({ brain: 'local', model_calls: 1 })
    expect(await generateConcepts(fake([() => answer([], 'refusal')]), brief(), ARTIST)).toMatchObject({ brain: 'local' })
    expect(await generateConcepts(fake([() => answer(six(), 'max_tokens')]), brief(), ARTIST)).toMatchObject({ brain: 'local', model_calls: 1 })
  })
  it('termenul: 12 secunde la 3 variante, încă 4 la fiecare în plus', () => {
    expect([3, 4, 5, 6].map(timeoutFor)).toEqual([12_000, 16_000, 20_000, 24_000])
  })
  it('după termen nu mai încearcă', async () => {
    let t = 0
    const c = fake([() => { t += 13_000; return { stop_reason: 'end_turn', content: [{ type: 'text', text: 'x' }] } }])
    const out = await generateConcepts(c, brief({ count: 3 }), ARTIST, () => t)
    expect(out).toMatchObject({ brain: 'local' })
    expect(c.calls).toBe(1)
  })
  it('cel mult 6 cereri pe sesiune în 10 minute', () => {
    const l = newGenerateLimiter()
    const t0 = 1_000_000
    for (let i = 0; i < GENERATE_MAX; i++) expect(takeGenerate(l, 's', t0 + i)).toBe(true)
    expect(takeGenerate(l, 's', t0 + 100)).toBe(false)
    expect(takeGenerate(l, 'alta', t0 + 100)).toBe(true)
    expect(takeGenerate(l, 's', t0 + 10 * 60_000 + 1000)).toBe(true)
  })
})

describe('de la brief la clip de aprobat', () => {
  const setup = () => {
    const s = newStore()
    const r = readyModel(s)
    const send = (n = 3, over: Record<string, unknown> = {}) => sendJackpotBatch(s, whoCreator(s), { model_id: r.model_id, brief: { song: 'Valul de vară', mood: 'pop', theme: '', platform: 'tiktok', lang: 'ro', tones: ['pov'], count: n }, brain: 'local', variants: localVariants(brief({ count: n, tones: ['pov'] }), actOf(s).name).map((c, i) => ({ concept: c, original: c, style_id: styleFor(i) })), ...over }, r.ready_at)
    return { s, r, send }
  }
  it('briefu: doar artiști cu model gata și acord activ; fără versuri', () => {
    const { s, r } = setup()
    const base = { model_id: r.model_id, song: 'Piesa', mood: 'pop', theme: '', platform: 'tiktok', lang: 'ro', count: 4, tones: ['pov'] }
    expect(cleanBrief(s, base, r.ready_at).ok).toBe(true)
    expect(cleanBrief(s, { ...base, model_id: 'model-9999' }, r.ready_at).ok).toBe(false)
    expect(cleanBrief(s, { ...base, theme: 'x'.repeat(201) }, r.ready_at).ok).toBe(false)
    expect(cleanBrief(s, { ...base, count: 7 }, r.ready_at).ok).toBe(false)
    expect(cleanBrief(s, { ...base, count: 2 }, r.ready_at).ok).toBe(false)
    expect(cleanBrief(s, { ...base, tones: [] }, r.ready_at).ok).toBe(false)
    expect(cleanBrief(s, { ...base, song: 'vezi https://x.ro' }, r.ready_at).ok).toBe(false)
    expect(usableModel(s, r.model_id, at0(r.ready_at, -60))).toBeNull() // training not over
  })
  it('trimiterea face clipuri „jackpot” prin aprobarea existentă, cu urma completă', () => {
    const { s, send, r } = setup()
    const out = send(3)
    if (!out.ok) throw new Error(out.errors[0].message)
    expect(out.value).toHaveLength(3)
    for (const c of out.value) {
      expect(c).toMatchObject({ kind: 'jackpot', status: 'trimis', act: r.act })
      expect(c.handoff_id).not.toBeNull()
      expect(c.jackpot).toMatchObject({ brain: 'local', ai_label: 'conținut generat cu AI', edit_note: expect.stringContaining('Neschimbat') })
      expect(JSON.stringify(c)).not.toMatch(/data:|blob:/)
    }
    const head = whoHead(s)
    const approved = decideClip(s, head, { clip_id: out.value[0].id, approve: true }, at0(r.ready_at, 5))
    expect(approved.ok && approved.value.decision_id).toBeTruthy()
    expect(decideClip(s, head, { clip_id: out.value[1].id, approve: false }, at0(r.ready_at, 6))).toMatchObject({ ok: false })
    const rejected = decideClip(s, head, { clip_id: out.value[1].id, approve: false, reason: 'Prea lung' }, at0(r.ready_at, 7))
    expect(rejected.ok && rejected.value.reject_reason).toBe('Prea lung')
    expect(scheduleClip(s, head, { clip_id: out.value[0].id, at: new Date(r.ready_at.getTime() + 3_600_000).toISOString() }, at0(r.ready_at, 8)).ok).toBe(true)
  })
  it('editările se văd în nota clipului și trec prin aceeași verificare', () => {
    const { s, send, r } = setup()
    const base = localVariants(brief({ count: 3, tones: ['pov'] }), actOf(s).name)
    const edited = { ...base[0], hook: 'Un hook nou' }
    const ok = send(3, { variants: [{ concept: edited, original: base[0], style_id: 'grid' }] })
    expect(ok.ok && ok.value[0].jackpot?.edit_note).toMatch(/Editat de .*: hook\./)
    expect(ok.ok && ok.value[0].jackpot?.style_id).toBe('grid')
    const bad = send(3, { variants: [{ concept: { ...base[0], hook: 'vezi ceva.ro' }, original: base[0], style_id: 'grid' }] })
    expect(bad).toMatchObject({ ok: false })
    expect(send(3, { variants: [{ concept: base[0], style_id: 'nu-exista' }] })).toMatchObject({ ok: false })
    expect(send(3, { variants: [] })).toMatchObject({ ok: false })
    void r
  })
  it('doar echipa de conținut trimite', () => {
    const { s, r } = setup()
    const input = { model_id: r.model_id, brief: { song: 'P', mood: 'm', theme: '', platform: 'tiktok', lang: 'ro', tones: ['pov'] }, brain: 'claude', variants: [{ concept: good(), style_id: 'pulse' }] }
    for (const who of [whoHead(s), whoOrganizer(s), whoArtist(s)]) expect(sendJackpotBatch(s, who, input, r.ready_at)).toMatchObject({ ok: false, errors: [{ code: 'NOT_ENTITLED' }] })
  })
  it('retragerea acordului oprește clipurile jackpot ca pe oricare altele', () => {
    const { s, send, r } = setup()
    const out = send(3)
    if (!out.ok) throw new Error('send')
    expect(withdrawConsent(s, whoArtist(s, r.act), { act: r.act }, at0(r.ready_at, 20)).ok).toBe(true)
    expect([...s.studioClips.values()].every((c) => c.status === 'oprit')).toBe(true)
    expect(stopClipsOfModel(s, r.model_id, 'x', at0(r.ready_at, 21))).toBe(0)
    expect(send(3)).toMatchObject({ ok: false })
  })
  it('artistul vede clipurile jackpot despre el, doar citire, cu starea, fără motivul respingerii', () => {
    const { s, send, r } = setup()
    const out = send(3)
    if (!out.ok) throw new Error('send')
    decideClip(s, whoHead(s), { clip_id: out.value[0].id, approve: false, reason: 'Nu merge' }, at0(r.ready_at, 9))
    const rows = clipsFor(s, whoArtist(s, r.act), at0(r.ready_at, 10))
    expect(rows).toHaveLength(3)
    expect(rows.map((x) => x.status).sort()).toEqual(['respins', 'trimis', 'trimis'])
    expect(rows.every((x) => x.reject_reason === null && x.jackpot !== null)).toBe(true)
    const view = artistStudio(s, whoArtist(s, r.act), r.act, at0(r.ready_at, 10))
    expect(view.ok && view.value.clips).toHaveLength(3)
    expect(clipsFor(s, whoArtist(s, actOf(s).slug === r.act ? 'altul' : r.act), at0(r.ready_at, 10))).toHaveLength(0)
  })
})

function at0(d: Date, seconds: number): Date {
  return new Date(d.getTime() + seconds * 1000)
}
