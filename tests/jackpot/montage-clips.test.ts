import { describe, expect, it } from 'vitest'
import { checkMontage, downloadable, sendMontage, storyboardOf } from '../../src/domain/jackpot/montage-clips'
import { decideClip } from '../../src/domain/studio/clips'
import { clipsFor } from '../../src/domain/studio/views'
import { actOf, newStore, readyModel, whoArtist, whoCreator, whoHead, whoOrganizer, whoOwner } from '../studio/helpers'

const s = newStore()
const r = readyModel(s)
const NOW = r.ready_at
const ARTIST = actOf(s).name

const good = () => ({
  template: 'reactie',
  seed: 1234,
  segment: { start: 12, end: 34 },
  duration: 22,
  bpm: 120,
  pulse: true,
  cuts: 30,
  assets: 6,
  texts: ['Dă play la Valul de vară', 'Pe repeat toată ziua'],
  lang: 'ro',
  brain: 'local',
  track: { source: 'demo', name: 'Sunet de demo', rights_declared: false },
  demo_material: true,
  file: { container: 'mp4', width: 720, height: 1280, fps: 30, bytes: 3_400_000, seconds: 22.03, via: 'webcodecs' },
})
const send = (over: Record<string, unknown> = {}, who = whoCreator(s), model = r.model_id, song: unknown = 'Valul de vară') => sendMontage(s, who, { model_id: model, song, montage: { ...good(), ...over } }, NOW)
const code = (x: ReturnType<typeof send>): string => (x.ok ? 'ok' : x.errors[0].code)

describe('un montaj trimis la aprobare', () => {
  it('devine un clip „montaj” trimis, cu faptele planului și ale fișierului, fără fișier', () => {
    const x = send()
    if (!x.ok) throw new Error(x.errors[0].message)
    expect(x.value).toMatchObject({ kind: 'montage', status: 'trimis', format: 'tiktok' })
    expect(x.value.spec).toMatchObject({ aspect: '9:16', seconds: 22 })
    expect(x.value.montage).toMatchObject({ template: 'reactie', seed: 1234, duration: 22, demo_material: true, ai_label: 'conținut generat cu AI' })
    expect(x.value.handoff_id).not.toBeNull()
    expect(s.handoffs.get(x.value.handoff_id!)?.detail).toMatch(/dispozitivul celui care l-a făcut/)
    // the record is small and holds no media
    const json = JSON.stringify(s.studioClips.get(x.value.id))
    expect(json.length).toBeLessThan(2500)
    expect(JSON.stringify(x.value.montage)).not.toContain('storyboard') // an old-style record without a storyboard stays valid
    expect(json).not.toMatch(/data:|blob:|base64/)
  })

  it('șeful Social îl aprobă ca pe orice clip; abia apoi fișierul se poate da mai departe', () => {
    const x = send()
    if (!x.ok) throw new Error('nu s-a trimis')
    expect(downloadable(x.value.status)).toBe(false)
    const d = decideClip(s, whoHead(s), { clip_id: x.value.id, approve: true }, NOW)
    if (!d.ok) throw new Error(d.errors[0].message)
    expect(d.value.status).toBe('aprobat')
    expect(downloadable(d.value.status)).toBe(true)
    expect(['aprobat', 'programat', 'publicat'].every(downloadable)).toBe(true)
    expect(['ciorna', 'trimis', 'respins', 'oprit'].some(downloadable)).toBe(false)
  })

  it('apare în clipurile echipei, șefului și proprietarului, cu montajul în rând', () => {
    const x = send()
    if (!x.ok) throw new Error('nu s-a trimis')
    for (const who of [whoCreator(s), whoHead(s), whoOwner(s)]) expect(clipsFor(s, who, NOW).find((c) => c.id === x.value.id)?.montage?.template).toBe('reactie')
    // the artist sees nothing until it is approved
    expect(clipsFor(s, whoArtist(s), NOW).some((c) => c.id === x.value.id)).toBe(false)
  })

  it('refuză ce nu e voie', () => {
    expect(code(send({}, whoHead(s)))).toBe('NOT_ENTITLED')
    expect(code(send({}, whoOrganizer(s)))).toBe('NOT_ENTITLED')
    expect(code(send({}, whoCreator(s), 'model-9999'))).toBe('MODEL_NOT_READY')
    expect(code(send({ template: 'altceva' }))).toBe('BAD_TEMPLATE')
    expect(code(send({ seed: -1 }))).toBe('BAD_SEED')
    expect(code(send({ seed: 1.5 }))).toBe('BAD_SEED')
    expect(code(send({ duration: 40, segment: { start: 0, end: 40 } }))).toBe('LENGTH')
    expect(code(send({ duration: 10, segment: { start: 0, end: 10 } }))).toBe('LENGTH')
    expect(code(send({ segment: { start: 0, end: 10 } }))).toBe('BAD_SEGMENT')
    expect(code(send({ lang: 'fr' }))).toBe('BAD_LANG')
    expect(code(send({ texts: Array.from({ length: 9 }, () => 'a') }))).toBe('BAD_TEXTS')
    expect(code(send({ file: null }))).toBe('NO_FILE')
    expect(code(send({ file: { ...good().file, width: 1280, height: 720 } }))).toBe('BAD_RATIO')
    expect(code(send({ file: { ...good().file, container: 'avi' } }))).toBe('BAD_FILE')
    expect(code(send({ file: { ...good().file, seconds: 5 } }))).toBe('BAD_FILE')
    expect(code(send({ file: { ...good().file, bytes: 0 } }))).toBe('BAD_FILE')
    expect(code(send({}, whoCreator(s), r.model_id, 'vezi www.exemplu.ro'))).toBe('HAS_URL')
  })

  it('textele de pe ecran trec prin aceleași verificări ca restul', () => {
    expect(code(send({ texts: ['vezi https://exemplu.ro'] }))).toBe('HAS_URL')
    expect(code(send({ texts: ['@cineva'] }))).toBe('HAS_MENTION')
    expect(code(send({ texts: ['votez mâine'] }))).toBe('FORBIDDEN')
    expect(code(send({ texts: [`Dă play la ${ARTIST.toLowerCase()}`] }))).toBe('ARTIST_SPELLING')
    expect(code(send({ texts: ['x'.repeat(61)] }))).toBe('TOO_LONG')
  })

  it('o piesă încărcată cere declarația că ai dreptul; sunetul de demo nu', () => {
    expect(code(send({ track: { source: 'upload', name: 'piesa-mea.mp3', rights_declared: false } }))).toBe('RIGHTS_REQUIRED')
    expect(code(send({ track: { source: 'upload', name: 'piesa-mea.mp3' } }))).toBe('RIGHTS_REQUIRED')
    const ok = send({ track: { source: 'upload', name: 'piesa-mea.mp3', rights_declared: true }, demo_material: false })
    expect(ok.ok && ok.value.montage?.track).toEqual({ source: 'upload', name: 'piesa-mea.mp3', rights_declared: true })
    expect(code(send({ track: { source: 'radio', name: 'x', rights_declared: true } }))).toBe('BAD_TRACK')
  })

  it('checkMontage nu ține nimic în afara câmpurilor cunoscute', () => {
    const c = checkMontage({ ...good(), blob: 'AAAA', audio: 'BBBB', file: { ...good().file, data: 'CCCC' } }, ARTIST)
    expect(c.ok && JSON.stringify(c.value)).not.toMatch(/AAAA|BBBB|CCCC/)
  })

  it('după ce artistul își retrage acordul, nu se mai trimite', () => {
    const s2 = newStore()
    const r2 = readyModel(s2)
    const consent = [...s2.studioConsents.values()][0]
    s2.studioConsents.set(consent.id, { ...consent, withdrawn_at: r2.ready_at.toISOString() })
    expect(sendMontage(s2, whoCreator(s2), { model_id: r2.model_id, song: 'x', montage: good() }, r2.ready_at)).toMatchObject({ ok: false })
  })

  describe('planșa (storyboard): ce vede cel care aprobă când fișierul e pe alt dispozitiv', () => {
    const board = () => ({
      shots: [{ s: 0, e: 2.1, a: 0 }, { s: 2.1, e: 4, a: 1 }, { s: 4, e: 22, a: 0 }],
      assets: [{ name: 'poza-1.jpg', kind: 'image' }, { name: 'scurt.mp4', kind: 'video' }],
      cues: [{ s: 0, e: 2, text: 'Dă play la Valul de vară' }, { s: 2, e: 6, text: 'Pe repeat toată ziua' }],
    })

    it('se păstrează ca date mici: momente, nume de fișiere și texte, fără niciun octet de media', () => {
      const x = send({ storyboard: board(), demo_material: false, track: { source: 'upload', name: 'piesa.mp3', rights_declared: true } })
      if (!x.ok) throw new Error(x.errors[0].message)
      expect(x.value.montage?.storyboard).toEqual(board())
      expect(JSON.stringify(s.studioClips.get(x.value.id)).length).toBeLessThan(5000)
      expect(JSON.stringify(s.studioClips.get(x.value.id))).not.toMatch(/data:|blob:|base64/)
    })

    it('storyboardOf scoate din plan tăieturile, numele pozelor și textele (fără etichetele șablonului) și trece de verificare', () => {
      const plan = { cuts: [{ start: 0, end: 3.004, asset: 1 }, { start: 3.004, end: 22, asset: 0 }], texts: [{ start: 0, end: 2, text: 'Hook', role: 'hook' }, { start: 3, end: 6, text: 'Înainte', role: 'label' }] } as never
      const sb = storyboardOf(plan, [{ label: 'a.jpg', ref: { kind: 'image', seconds: 0 } }, { label: 'b.mp4', ref: { kind: 'video', seconds: 4 } }])
      expect(sb).toEqual({ shots: [{ s: 0, e: 3, a: 1 }, { s: 3, e: 22, a: 0 }], assets: [{ name: 'a.jpg', kind: 'image' }, { name: 'b.mp4', kind: 'video' }], cues: [{ s: 0, e: 2, text: 'Hook' }] })
      expect(checkMontage({ ...good(), storyboard: sb }, ARTIST).ok).toBe(true)
    })

    it('are limite și verificări: prea multe tăieturi, momente imposibile, nume lungi sau cu semne de control, texte cu linkuri', () => {
      expect(code(send({ storyboard: { ...board(), shots: Array.from({ length: 91 }, () => ({ s: 0, e: 1, a: 0 })) } }))).toBe('BAD_STORYBOARD')
      expect(code(send({ storyboard: { ...board(), shots: [{ s: 5, e: 3, a: 0 }] } }))).toBe('BAD_STORYBOARD')
      expect(code(send({ storyboard: { ...board(), shots: [{ s: 0, e: 2, a: 7 }] } }))).toBe('BAD_STORYBOARD')
      expect(code(send({ storyboard: { ...board(), assets: Array.from({ length: 25 }, () => ({ name: 'a', kind: 'image' })) } }))).toBe('BAD_STORYBOARD')
      expect(code(send({ storyboard: { ...board(), cues: [{ s: 0, e: 1, text: 'vezi https://exemplu.ro' }] } }))).toBe('HAS_URL')
      expect(code(send({ storyboard: 'x' }))).toBe('BAD_STORYBOARD')
      const long = send({ storyboard: { ...board(), assets: [{ name: `${'n'.repeat(90)}\u0000.jpg`, kind: 'image' }, { name: 'b', kind: 'image' }] } })
      expect(long.ok && long.value.montage?.storyboard?.assets[0].name.length).toBeLessThanOrEqual(60)
      expect(long.ok && long.value.montage?.storyboard?.assets[0].name).not.toContain('\u0000')
    })
  })
})
