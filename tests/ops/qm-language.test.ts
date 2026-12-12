import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { ROLE_COOKIE, signRoleSession } from '../../src/domain/acces/token'
import { DEFAULT_QM_LANG } from '../../src/domain/ops/types'
import { qmLangOf, setQmLang, setSwitch } from '../../src/domain/ops/switches'
import { dayPartOf, degradedFrom, greetingText } from '../../src/domain/qm/greeting'
import { speechText } from '../../src/domain/qm/speech'
import { GATE_COOKIE, signSession } from '../../src/lib/gate'
import { DEFAULT_VOICE_ID, DEFAULT_VOICE_ID_EN, handleAsk, handleListen, handleVoice, newLimiters, TTS_MODEL, TTS_MODEL_EN, voiceIdFor, type QmDeps, type QmEnv } from '../../src/lib/qm-server'
import { briefLevel } from '../../src/lib/ops-status'
import { greetingToken, pickBrowserVoice } from '../../src/components/control/use-qm'
import { currentQmLang, recordFail, resetRuntime, syncFlags } from '../../src/lib/ops-runtime'
import { list } from '../../src/domain/journal'
import { controlStore, NIGHT } from '../qm/helpers'
import type { ClaudeLike } from '../../src/domain/qm/claude'

const SECRET = 'o-cheie-de-sesiune-destul-de-lunga'
const ENV: QmEnv = { NODE_ENV: 'test', SCENA_PASSWORD: 'parola', SCENA_SESSION_SECRET: SECRET, ELEVENLABS_API_KEY: 'el-TEST' }
const store = controlStore()
const exp = Math.floor(NIGHT.getTime() / 1000) + 3600

beforeEach(() => {
  resetRuntime()
  store.ops.delete('setting:qm_lang')
})
afterEach(() => resetRuntime())

function deps(env: QmEnv = ENV) {
  const fetched: { url: string; body: unknown }[] = []
  const d: QmDeps = {
    env,
    now: () => NIGHT,
    withStore: (job) => Promise.resolve(job(store)),
    readStore: () => Promise.resolve(store),
    claudeFor: () => ({ messages: { create: () => Promise.reject(new Error('no network')) } }) as ClaudeLike,
    fetch: ((url: string, init: RequestInit) => {
      fetched.push({ url, body: typeof init.body === 'string' ? JSON.parse(init.body) : init.body })
      return Promise.resolve(new Response(Object.assign(new Uint8Array(3000).fill(7)), { status: 200, headers: { 'content-type': 'audio/mpeg' } }))
    }) as typeof fetch,
    limiters: newLimiters(),
  }
  return { d, fetched }
}
const owner = async () => `${GATE_COOKIE}=${await signSession(SECRET, exp)}`
const post = async (path: string, handler: typeof handleAsk, body: unknown, d: QmDeps, cookie?: string, extra: Record<string, string> = {}) =>
  handler(new Request(`http://localhost${path}`, { method: 'POST', headers: { cookie: cookie ?? (await owner()), 'content-type': 'application/json', ...extra }, body: JSON.stringify(body) }), d)

describe('limba în care vorbește QM', () => {
  it('implicit e engleza, o singură constantă, iar proprietarul o schimbă și rămâne în jurnal', () => {
    expect(DEFAULT_QM_LANG).toBe('en')
    expect(qmLangOf(store)).toBe('en')
    expect(setQmLang(store, 'ro', 'owner', NIGHT).ok).toBe(true)
    expect(qmLangOf(store)).toBe('ro')
    expect(list(store, { type: 'ops.setting' }).at(-1)?.actor).toBe('owner')
    expect(setQmLang(store, 'fr', 'owner', NIGHT).ok).toBe(false)
    expect(qmLangOf(store)).toBe('ro')
    syncFlags(store)
    expect(currentQmLang()).toBe('ro')
  })

  it('întrebarea în română, răspunsul în engleză: textul, copia rostită și limba vin în răspuns', async () => {
    const { d } = deps()
    const r = await post('/api/qm/ask', handleAsk, { text: 'cât stoc are bar 6' }, d)
    const body = (await r.json()) as { text: string; spoken: string; lang: string }
    expect(body.lang).toBe('en')
    expect(body.text).toMatch(/Bar 6 has its stock at/)
    expect(body.text).not.toMatch(/Stocul|are stocul/)
    expect(body.spoken).toMatch(/Bar six has its stock at \w+ percent/)
    expect(body.spoken).not.toMatch(/\d/)
    // the log keeps both the answer as shown and as spoken
    const last = [...(store.qmLog.get('log')?.entries ?? [])].at(-1)
    expect(last?.answer).toMatch(/Bar 6/)
    expect(last?.spoken).toMatch(/Bar six/)
    expect(last?.lang).toBe('en')
  })

  it('cu româna aleasă, răspunde în română; întrebările englezești se înțeleg tot', async () => {
    setQmLang(store, 'ro', 'owner', NIGHT)
    syncFlags(store)
    const { d } = deps()
    const ro = (await (await post('/api/qm/ask', handleAsk, { text: 'cât stoc are bar 6' }, d)).json()) as { text: string; lang: string }
    expect(ro.lang).toBe('ro')
    expect(ro.text).toMatch(/stoc/i)
    const en = (await (await post('/api/qm/ask', handleAsk, { text: 'how much stock does bar 6 have' }, d)).json()) as { text: string }
    expect(en.text).toMatch(/stoc/i)
  })

  it('caps spune limba și salutul', async () => {
    const { d } = deps()
    const res = await handleAsk(new Request('http://localhost/api/qm/ask', { headers: { cookie: await owner() } }), d)
    const body = (await res.json()) as { lang: string; greeting: { text: string; spoken: string } }
    expect(body.lang).toBe('en')
    expect(body.greeting.text).toMatch(/^Good (morning|afternoon|evening)\. All systems are online\.$/)
  })
})

describe('vocea', () => {
  it('Eleven v4 folosește limba de răspuns și vocea configurată', async () => {
    expect(DEFAULT_VOICE_ID_EN).toBe('onwK4e9ZLuTAKqWW03F9')
    expect(TTS_MODEL_EN).toBe('eleven_v4')
    const { d, fetched } = deps()
    await post('/api/qm/voce', handleVoice, { text: 'Bar six has zero point five liters left.' }, d)
    expect(fetched[0].url).toContain(`/text-to-speech/${DEFAULT_VOICE_ID_EN}/stream`)
    expect(fetched[0].body).toMatchObject({ model_id: 'eleven_v4', language_code: 'en' })
    setQmLang(store, 'ro', 'owner', NIGHT)
    syncFlags(store)
    await post('/api/qm/voce', handleVoice, { text: 'Salut' }, d)
    expect(fetched[1].url).toContain(`/text-to-speech/${DEFAULT_VOICE_ID}/stream`)
    expect(fetched[1].body).toMatchObject({ model_id: TTS_MODEL, language_code: 'ro' })
  })

  it('variabilele de mediu schimbă vocea și modelul englezești, nu și pe cele românești', async () => {
    const env = { ...ENV, ELEVENLABS_VOICE_ID_EN: 'alta-voce-en', ELEVENLABS_MODEL_EN: 'alt-model', ELEVENLABS_VOICE_ID: 'voce-ro' }
    expect(voiceIdFor(env, 'en')).toBe('alta-voce-en')
    expect(voiceIdFor(env, 'ro')).toBe('voce-ro')
    expect(voiceIdFor(ENV, 'en')).toBe(DEFAULT_VOICE_ID_EN)
    const { d, fetched } = deps(env)
    await post('/api/qm/voce', handleVoice, { text: 'Hello.' }, d)
    expect(fetched[0].url).toContain('/text-to-speech/alta-voce-en/stream')
    expect((fetched[0].body as { model_id: string }).model_id).toBe('alt-model')
  })

  it('recunoașterea vocii nu mai forțează româna: nu trimite niciun cod de limbă', async () => {
    const { d, fetched } = deps()
    const res = await handleListen(new Request('http://localhost/api/qm/asculta', { method: 'POST', headers: { cookie: await owner(), 'content-type': 'audio/webm' }, body: new Uint8Array(2000).fill(1) }), d)
    expect(res.status).toBeGreaterThan(0)
    expect(fetched).toHaveLength(1)
    const form = fetched[0].body as FormData
    expect(form.has('language_code')).toBe(false)
    expect(form.get('model_id')).toBe('scribe_v1')
  })

  it('vocea de rezervă a browserului: engleză cât timp răspunde în engleză, niciodată una de altă limbă', () => {
    const voices = [{ lang: 'ro-RO' }, { lang: 'en-US' }, { lang: 'en-GB' }, { lang: 'de-DE' }]
    expect(pickBrowserVoice(voices, 'en')?.lang).toBe('en-GB')
    expect(pickBrowserVoice(voices.filter((v) => v.lang !== 'en-GB'), 'en')?.lang).toBe('en-US')
    expect(pickBrowserVoice([{ lang: 'ro-RO' }, { lang: 'en-AU' }], 'en')?.lang).toBe('en-AU')
    expect(pickBrowserVoice([{ lang: 'ro-RO' }, { lang: 'de-DE' }], 'en')).toBeUndefined()
    expect(pickBrowserVoice(voices, 'ro')?.lang).toBe('ro-RO')
  })
})

describe('salutul', () => {
  const at = (h: number) => new Date(Date.UTC(2026, 6, 9, h, 0))
  it('partea zilei vine din ceasul simulat', () => {
    expect([5, 11, 12, 17, 18, 23, 2].map((h) => dayPartOf(at(h)))).toEqual(['morning', 'morning', 'afternoon', 'afternoon', 'evening', 'evening', 'evening'])
  })
  it('„all systems are online” doar când verificările sunt verzi; altfel o singură propoziție despre ce nu merge', () => {
    expect(greetingText('en', 'evening', [])).toBe('Good evening. All systems are online.')
    expect(greetingText('en', 'morning', ['model', 'clock'])).toBe('Good morning. The model is unavailable, so I am answering from rules.')
    expect(greetingText('ro', 'afternoon', [])).toBe('Bună ziua. Toate sistemele sunt online.')
    expect(degradedFrom([])).toEqual([])
    expect(degradedFrom(['switch:clock_paused', 'failing:store', 'switch:ai_off'])).toEqual(['store', 'model', 'clock'])
  })
  it('urmează comutatoarele și serviciile din pagina de stare', async () => {
    const { d } = deps()
    setSwitch(store, 'ai_off', true, 'owner', NIGHT)
    syncFlags(store)
    const body = (await (await handleAsk(new Request('http://localhost/api/qm/ask', { headers: { cookie: await owner() } }), d)).json()) as { greeting: { text: string } }
    expect(body.greeting.text).toMatch(/The model is unavailable/)
    expect(body.greeting.text).not.toMatch(/All systems/)
    setSwitch(store, 'ai_off', false, 'owner', NIGHT)
    recordFail('store', 'timeout', NIGHT)
    expect(briefLevel(NIGHT).reasons).toContain('failing:store')
  })
  it('rostită, engleza nu are cifre', () => {
    expect(speechText(greetingText('en', 'evening', []), 'en')).toBe('Good evening. All systems are online.')
  })
})

void ROLE_COOKIE
void signRoleSession

describe('salutul și prima întrebare', () => {
  it('dacă s-a pus deja o întrebare când sosesc capacitățile, salutul nu se rostește și nu ia jetonul întrebării (altfel răspunsul ei se pierde)', () => {
    expect(greetingToken(0)).toBe(0)
    expect(greetingToken(1)).toBeNull()
    expect(greetingToken(7)).toBeNull()
  })
})
