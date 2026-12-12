import { describe, expect, it } from 'vitest'
import { IDLE, LISTEN, nextListen, type ListenState } from '../../src/domain/qm/listen'
import { MAX_AUDIO_BYTES, MAX_AUDIO_SECONDS, MAX_SPOKEN_WORDS } from '../../src/domain/qm/limits'
import { SPEECH_PIECE_MAX, speechText, splitForSpeech } from '../../src/domain/qm/speech'

describe('textul pentru voce', () => {
  it('orele, codurile și abrevierile se scriu cum le spune vocea', () => {
    expect(speechText('La 20:40 vine ACR-0042, 12%.', 'ro')).toBe('La 20 și 40 vine a ce er 0 0 4 2, 12 la sută.')
    expect(speechText('La 21:00', 'ro')).toBe('La 21')
    expect(speechText('1.200.000 lei', 'ro')).toBe('1200000 lei')
    expect(speechText('At 20:40, 5%', 'en')).toBe('At eight forty P M, five percent')
  })
  it('un răspuns lung nu se taie: toate propozițiile ajung în ordine, fiecare piesă sub limită', () => {
    const text = Array.from({ length: 40 }, (_, i) => `Aceasta este propoziția numărul ${i + 1} din răspuns.`).join(' ')
    const pieces = splitForSpeech(text)
    expect(pieces.length).toBeGreaterThan(3)
    for (const p of pieces) expect(p.length).toBeLessThanOrEqual(SPEECH_PIECE_MAX)
    expect(pieces.join(' ')).toBe(text)
  })
  it('o propoziție uriașă fără punct se taie la virgulă sau la spațiu, fără să se piardă nimic', () => {
    const text = Array.from({ length: 120 }, (_, i) => `cuvânt${i}`).join(' ')
    expect(splitForSpeech(text).join(' ')).toBe(text)
  })
  it('refuzurile și întrebările se citesc ca orice răspuns (au text, deci piese)', () => {
    expect(splitForSpeech('Nu pot face asta. Te referi la poarta 2 sau la poarta 3?')).toHaveLength(1)
    expect(MAX_SPOKEN_WORDS).toBeGreaterThan(60)
  })
})

describe('ascultarea: limite și mașina de stare', () => {
  it('limitele sunt constante: 60 de secunde, 2 secunde de liniște, 4 MB sub plafonul de 4,5 MB', () => {
    expect(LISTEN.max_seconds).toBe(60)
    expect(LISTEN.silence_ms).toBe(2000)
    expect(MAX_AUDIO_SECONDS).toBe(60)
    expect(MAX_AUDIO_BYTES).toBeLessThan(4_500_000)
    // 60 s at the bitrate asked for fit well under the cap
    expect((LISTEN.bits_per_second / 8) * LISTEN.max_seconds).toBeLessThan(MAX_AUDIO_BYTES)
  })
  const tap = (): ListenState => nextListen(nextListen(IDLE, { type: 'start' }), { type: 'press_up', held_ms: 100 })
  it('apăsare scurtă: ascultă mai departe, cu pauze naturale, și se oprește după 2 secunde de liniște', () => {
    let s = tap()
    expect(s.phase).toBe('listening')
    s = nextListen(s, { type: 'tick', at: 1000, level: 0.2 })
    s = nextListen(s, { type: 'tick', at: 2500, level: 0 })
    expect(s.phase).toBe('listening')
    s = nextListen(s, { type: 'tick', at: 3100, level: 0.2 })
    s = nextListen(s, { type: 'tick', at: 5200, level: 0 })
    expect(s).toMatchObject({ phase: 'done', reason: 'silence' })
  })
  it('apăsare lungă (push-to-talk): se oprește când dai drumul, nu din liniște', () => {
    let s = nextListen(IDLE, { type: 'start' })
    s = nextListen(s, { type: 'tick', at: 500, level: 0.3 })
    s = nextListen(s, { type: 'tick', at: 9000, level: 0 })
    expect(s.phase).toBe('listening')
    expect(nextListen(s, { type: 'press_up', held_ms: 9000 })).toMatchObject({ phase: 'done', reason: 'release' })
  })
  it('a doua apăsare oprește; după 60 de secunde se oprește oricum; fără nicio vorbă renunță', () => {
    expect(nextListen(tap(), { type: 'start' })).toMatchObject({ phase: 'done', reason: 'tap' })
    expect(nextListen(tap(), { type: 'tick', at: 60_000, level: 0.5 })).toMatchObject({ phase: 'done', reason: 'max' })
    expect(nextListen(tap(), { type: 'tick', at: 8000, level: 0 })).toMatchObject({ phase: 'done', reason: 'no_speech' })
  })
})
