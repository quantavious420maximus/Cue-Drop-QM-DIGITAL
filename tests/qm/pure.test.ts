import { describe, expect, it } from 'vitest'
import { answerTo, CONFIRM_TTL_MS, readPending, signPending, type Pending } from '../../src/domain/qm/confirm'
import { answerDelaySeconds, pickNearestFree, type Sendable } from '../../src/domain/qm/dispatch'
import { numbersIn, ungroundedNumbers } from '../../src/domain/qm/grounding'
import { AttemptLimiter } from '../../src/lib/limiter'
import { capTts, capWords, checkAudio, MAX_AUDIO_BYTES, MAX_AUDIO_SECONDS, MAX_SPOKEN_WORDS, MAX_TTS_CHARS, MAX_TURNS, newTurnLimiter, TURN_WINDOW_MS, takeTurn } from '../../src/domain/qm/limits'

const person = (id: string, at: string, dep = 'dep-47', level = 'executie', title = 'Steward'): Sendable => ({ post_id: id, department_id: dep, title, level, at_work_point_id: at })
/** Distances on a line: a=0, b=10, c=20, d=30, target=t at 12. */
const pos: Record<string, number> = { a: 0, b: 10, c: 20, d: 30, t: 12 }
const distance = (x: string, y: string) => Math.abs(pos[x] - pos[y])

describe('cei mai apropiați oameni liberi', () => {
  const people = [person('p1', 'a'), person('p2', 'b'), person('p3', 'c'), person('p4', 'd'), person('p5', 'b', 'dep-46', 'executie', 'Agent pază')]
  const pick = (over: Partial<Parameters<typeof pickNearestFree>[0]> = {}) => pickNearestFree({ people, busy: new Set(), target_id: 't', count: 2, distance, ...over })

  it('aleg cei mai apropiați, în ordinea distanței pe alei', () => {
    expect(pick().chosen.map((p) => p.post_id)).toEqual(['p2', 'p5'])
    expect(pick({ department_id: 'dep-47' }).chosen.map((p) => p.post_id)).toEqual(['p2', 'p3'])
  })
  it('numai din departamentul sau rolul cerut', () => {
    expect(pick({ department_id: 'dep-46', count: 3 }).chosen.map((p) => p.post_id)).toEqual(['p5'])
    expect(pick({ titles: ['Agent pază'], count: 3 }).chosen.map((p) => p.post_id)).toEqual(['p5'])
  })
  it('nu aleg pe cine e deja trimis, nici pe cine e deja acolo', () => {
    expect(pick({ busy: new Set(['p2']) }).chosen.map((p) => p.post_id)).toEqual(['p5', 'p3'])
    expect(pick({ people: [...people, person('p6', 't')], count: 9 }).chosen.some((p) => p.post_id === 'p6')).toBe(false)
  })
  it('șefii de echipă abia după oamenii de execuție, chiar dacă sunt mai aproape', () => {
    const r = pick({ people: [person('lead', 't2', 'dep-47', 'sef_echipa'), ...people], count: 6, distance: (x, y) => (x === 't2' ? 1 : distance(x, y)) })
    expect(r.chosen[r.chosen.length - 1].post_id).toBe('lead')
  })
  it('spune cât lipsește și răspunde la fel de fiecare dată', () => {
    const r = pick({ department_id: 'dep-46', count: 3 })
    expect(r.short).toBe(2)
    expect(pick()).toEqual(pick())
    expect(pick({ count: 0 }).chosen).toEqual([])
  })
  it('un loc fără drum (distanță infinită) nu se alege', () => {
    expect(pick({ distance: (x) => (x === 'b' ? Infinity : distance(x, 't')) }).chosen.some((p) => p.post_id === 'p2')).toBe(false)
  })
  it('răspunsul simulat vine după 2 până la 4 secunde, același pentru aceeași persoană', () => {
    for (const id of ['p1', 'p2', 'x.1.2', 'zzz']) {
      const s = answerDelaySeconds(id)
      expect(s).toBeGreaterThanOrEqual(2)
      expect(s).toBeLessThanOrEqual(4)
      expect(answerDelaySeconds(id)).toBe(s)
    }
  })
})

describe('limite', () => {
  it('cel mult 30 de ture în 10 minute pe sesiune, apoi iar', () => {
    const l = newTurnLimiter()
    for (let i = 0; i < MAX_TURNS; i++) expect(takeTurn(l, 's', 1000 + i)).toBe(true)
    expect(takeTurn(l, 's', 2000)).toBe(false)
    expect(takeTurn(l, 'alta', 2000)).toBe(true)
    expect(takeTurn(l, 's', 1000 + TURN_WINDOW_MS + 100)).toBe(true)
  })
  it('limita e cea din regulile casei', () => {
    expect(new AttemptLimiter(MAX_TURNS, TURN_WINDOW_MS)).toBeTruthy()
    expect(MAX_TURNS).toBe(30)
    expect(TURN_WINDOW_MS).toBe(600_000)
  })
  it('răspunsul rostit are cel mult 60 de cuvinte, tăiat la capăt de propoziție', () => {
    const long = Array.from({ length: 30 }, (_, i) => `Propoziția numărul ${i} are câteva cuvinte.`).join(' ')
    const out = capWords(long)
    expect(out.split(' ').length).toBeLessThanOrEqual(MAX_SPOKEN_WORDS)
    expect(out.endsWith('.')).toBe(true)
    expect(capWords('scurt')).toBe('scurt')
    expect(capWords(Array.from({ length: 100 }, () => 'cuvânt').join(' ')).split(' ').length).toBeLessThanOrEqual(MAX_SPOKEN_WORDS)
  })
  it('textul pentru voce are cel mult 400 de caractere, tăiat la cuvânt', () => {
    const out = capTts(Array.from({ length: 200 }, () => 'cuvânt').join(' '))
    expect(out.length).toBeLessThanOrEqual(MAX_TTS_CHARS)
    expect(out.endsWith('cuvânt')).toBe(true)
    expect(capTts('  salut   lume ')).toBe('salut lume')
  })
  it('înregistrarea: cel mult 20 de secunde și 1 MB', () => {
    expect(checkAudio(1000, 5).ok).toBe(true)
    expect(checkAudio(MAX_AUDIO_BYTES, MAX_AUDIO_SECONDS).ok).toBe(true)
    expect(checkAudio(MAX_AUDIO_BYTES + 1, 5)).toMatchObject({ ok: false, status: 413 })
    expect(checkAudio(1000, MAX_AUDIO_SECONDS + 0.5)).toMatchObject({ ok: false, status: 413 })
    expect(checkAudio(0, 5)).toMatchObject({ ok: false, status: 400 })
    expect(checkAudio(1000, Number.NaN).ok).toBe(false)
    expect(checkAudio(1000, null).ok).toBe(true)
  })
})

describe('numerele rostite vin dintr-o unealtă', () => {
  it('numerele dintr-un text, fără separatorul de mii', () => {
    expect(numbersIn('17.767 de oameni din 24.200, ora 22:20')).toEqual(['17767', '24200', '22', '20'])
  })
  it('un răspuns cu numere din rezultate trece', () => {
    expect(ungroundedNumbers('Sunt 17.767 de oameni, 73%.', [{ people: 17767, fill_pct: 73 }])).toEqual([])
    expect(ungroundedNumbers('Cântă la 23:20.', [{ next: { start: '23:20' } }])).toEqual([])
  })
  it('un număr inventat sau cuvântul lui nu trece', () => {
    expect(ungroundedNumbers('Sunt 18 oameni.', [{ people: 17 }])).toEqual(['18'])
    expect(ungroundedNumbers('Sunt trei oameni.', [{ people: 17 }])).toEqual(['3'])
    expect(ungroundedNumbers('Sunt trei oameni.', [{ people: 3 }])).toEqual([])
    expect(ungroundedNumbers('Sunt 17 oameni.', [])).toEqual(['17'])
  })
  it('un text fără numere trece', () => {
    expect(ungroundedNumbers('Nu am datele.', [])).toEqual([])
  })
})

describe('„Confirmi?” e legat de sesiune, de timp și de semnătură', () => {
  const secret = 'o-cheie-de-test-destul-de-lunga'
  const p: Pending = { who: 'owner', tool: 'passage', input: { place: 'sector-1' }, prompt: 'Confirmi?', exp: 10_000 + CONFIRM_TTL_MS }
  it('se citește pentru aceeași sesiune, înainte de expirare', async () => {
    const t = await signPending(secret, p)
    expect(await readPending(secret, t, 'owner', 10_000)).toMatchObject({ tool: 'passage' })
    expect(await readPending(secret, t, 'organizator:-', 10_000)).toBeNull()
    expect(await readPending(secret, t, 'owner', p.exp + 1)).toBeNull()
  })
  it('o semnătură greșită sau o cheie greșită nu trece', async () => {
    const t = await signPending(secret, p)
    expect(await readPending('alta-cheie-de-test-destul-de-lunga', t, 'owner', 1)).toBeNull()
    const [body, sig] = t.split('.')
    const forged = `${Buffer.from(JSON.stringify({ ...p, tool: 'announce' })).toString('base64url')}.${sig}`
    expect(await readPending(secret, forged, 'owner', 1)).toBeNull()
    expect(await readPending(secret, `${body}.x`, 'owner', 1)).toBeNull()
    expect(await readPending(secret, null, 'owner', 1)).toBeNull()
    expect(await readPending(secret, 'x'.repeat(5000), 'owner', 1)).toBeNull()
  })
  it('da, nu și altceva', () => {
    for (const yes of ['da', 'Da!', 'da, confirm', 'confirm', 'sigur', 'ok']) expect(answerTo(yes), yes).toBe('da')
    for (const no of ['nu', 'anulează', 'stop', 'nu mai']) expect(answerTo(no), no).toBe('nu')
    for (const other of ['mergi la poarta 2', 'ok arată scena', 'da, dar trimite 3 oameni la poarta 2 acum', 'cât stoc are bar 3', 'poate mai târziu']) expect(answerTo(other), other).toBe('altceva')
  })
})
