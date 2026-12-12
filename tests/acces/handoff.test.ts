import { describe, expect, it } from 'vitest'
import { sign, toBase64Url } from '../../src/domain/acces/crypto'
import {
  consumeHandoff,
  handoffClaim,
  HANDOFF_AUDIENCE,
  HANDOFF_FIELDS,
  HANDOFF_MAX_LIFETIME_SECONDS,
  HANDOFF_SKEW_SECONDS,
  HANDOFF_VERSION,
  issuerKeysFromEnv,
  ISSUER_MIN_SECRET_CHARS,
  signHandoff,
  verifyHandoff,
  type HandoffClaim,
} from '../../src/domain/acces/handoff'
import { resetDemoData } from '../../src/domain/reset'
import { createMemoryStore } from '../../src/domain/store'
import { standInCustomerRef } from '../../src/domain/platform/customer-ref'

const KEY = 'cheie-de-proba-pentru-teste-0123456789-abcdef'
const OTHER_KEY = 'alta-cheie-de-proba-pentru-teste-9876543210'
const KEYS = new Map([['demo-platform', KEY]])
const NOW = 1_800_000_000
const REF = standInCustomerRef('cumparator@example.test')
const JTI = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'

const claim = (over: Partial<HandoffClaim> = {}): HandoffClaim => ({ ...handoffClaim('demo-platform', REF, JTI, NOW), ...over })

/** A token with any payload, signed the way the issuer does it: for the tokens that `signHandoff` would never make. */
async function forge(payload: unknown, key = KEY, iss = 'demo-platform'): Promise<string> {
  const body = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)))
  return `${iss}.${body}.${await sign(key, `platforma|${iss}.${body}`)}`
}
const asObject = (c: HandoffClaim): Record<string, unknown> => ({ ...c })

describe('trecerea semnată de la platformă: jetonul', () => {
  it('un jeton bun trece și poartă exact ce a semnat emitentul', async () => {
    const c = claim()
    const verdict = await verifyHandoff(KEYS, await signHandoff(KEY, c), NOW + 1)
    expect(verdict).toEqual({ ok: true, claim: c })
    expect(Object.keys(c).sort()).toEqual([...HANDOFF_FIELDS].sort())
    expect(c.exp - c.iat).toBe(HANDOFF_MAX_LIFETIME_SECONDS)
    expect(c.aud).toBe(HANDOFF_AUDIENCE)
    expect(c.v).toBe(HANDOFF_VERSION)
  })

  it('jetonul nu conține e-mail și nici nume: doar customer_ref și câmpurile din contract', async () => {
    const token = await signHandoff(KEY, claim())
    const payload = Buffer.from(token.split('.')[1], 'base64url').toString('utf8')
    expect(JSON.parse(payload)).toEqual({ v: 1, iss: 'demo-platform', aud: 'scena', sub: REF, iat: NOW, exp: NOW + 60, jti: JTI })
    expect(token).not.toMatch(/@|example\.test|cumparator/)
    expect(REF).toMatch(/^[0-9a-f]{64}$/)
  })

  it('semnătură greșită: un caracter schimbat, cheia altcuiva, semnătura tăiată sau lipsă', async () => {
    const token = await signHandoff(KEY, claim())
    const [iss, body, sig] = token.split('.')
    const flipped = `${iss}.${body}.${sig.slice(0, -1)}${sig.endsWith('A') ? 'B' : 'A'}`
    for (const bad of [flipped, await signHandoff(OTHER_KEY, claim()), `${iss}.${body}.${sig.slice(0, -4)}`, `${iss}.${body}.`, `${iss}.${body}`]) {
      const v = await verifyHandoff(KEYS, bad, NOW + 1)
      expect(v.ok).toBe(false)
    }
    expect(await verifyHandoff(KEYS, flipped, NOW + 1)).toEqual({ ok: false, reason: 'bad_signature' })
    expect(await verifyHandoff(KEYS, await signHandoff(OTHER_KEY, claim()), NOW + 1)).toEqual({ ok: false, reason: 'bad_signature' })
  })

  it('customer_ref schimbat în jeton: semnătura nu mai se potrivește, chiar dacă restul e la fel', async () => {
    const token = await signHandoff(KEY, claim())
    const [iss, body, sig] = token.split('.')
    const other = standInCustomerRef('altcineva@example.test')
    const tampered = toBase64Url(new TextEncoder().encode(Buffer.from(body, 'base64url').toString('utf8').replace(REF, other)))
    expect(tampered).not.toBe(body)
    expect(await verifyHandoff(KEYS, `${iss}.${tampered}.${sig}`, NOW + 1)).toEqual({ ok: false, reason: 'bad_signature' })
  })

  it('un customer_ref care nu are forma din contract este refuzat chiar dacă e semnat', async () => {
    for (const sub of ['ana.pop@example.test', 'ZZZ', REF.slice(0, 31), `${REF}00`, REF.toUpperCase(), '']) {
      expect(await verifyHandoff(KEYS, await forge(asObject(claim({ sub }))), NOW + 1)).toEqual({ ok: false, reason: 'bad_claims' })
    }
  })

  it('expirat, încă neintrat în vigoare și prea lung', async () => {
    const token = await signHandoff(KEY, claim())
    expect(await verifyHandoff(KEYS, token, NOW + 59)).toMatchObject({ ok: true })
    expect(await verifyHandoff(KEYS, token, NOW + 60)).toEqual({ ok: false, reason: 'expired' })
    expect(await verifyHandoff(KEYS, token, NOW + 3600)).toEqual({ ok: false, reason: 'expired' })
    expect(await verifyHandoff(KEYS, token, NOW - HANDOFF_SKEW_SECONDS - 1)).toEqual({ ok: false, reason: 'not_yet_valid' })
    expect(await verifyHandoff(KEYS, token, NOW - HANDOFF_SKEW_SECONDS)).toMatchObject({ ok: true })
    // un emitent care semnează un jeton de zece minute este refuzat: durata o hotărăște Scena, nu emitentul
    expect(await verifyHandoff(KEYS, await signHandoff(KEY, claim({ exp: NOW + 600 })), NOW + 1)).toEqual({ ok: false, reason: 'too_long' })
    expect(await verifyHandoff(KEYS, await signHandoff(KEY, claim({ exp: NOW })), NOW - 1)).toEqual({ ok: false, reason: 'too_long' })
  })

  it('audiență sau versiune greșită', async () => {
    expect(await verifyHandoff(KEYS, await forge({ ...asObject(claim()), aud: 'alta-aplicatie' }), NOW + 1)).toEqual({ ok: false, reason: 'wrong_audience' })
    expect(await verifyHandoff(KEYS, await forge({ ...asObject(claim()), aud: 'Scena' }), NOW + 1)).toEqual({ ok: false, reason: 'wrong_audience' })
    expect(await verifyHandoff(KEYS, await forge({ ...asObject(claim()), v: 2 }), NOW + 1)).toEqual({ ok: false, reason: 'unsupported_version' })
    expect(await verifyHandoff(KEYS, await forge({ ...asObject(claim()), v: 0 }), NOW + 1)).toEqual({ ok: false, reason: 'unsupported_version' })
    expect(await verifyHandoff(KEYS, await forge({ ...asObject(claim()), v: '1' }), NOW + 1)).toEqual({ ok: false, reason: 'bad_claims' })
  })

  it('un câmp în plus sau unul lipsă strică jetonul; emitentul din jeton trebuie să fie cel din antet', async () => {
    expect(await verifyHandoff(KEYS, await forge({ ...asObject(claim()), email: 'a@example.test' }), NOW + 1)).toEqual({ ok: false, reason: 'bad_claims' })
    const { jti: _jti, ...withoutJti } = asObject(claim())
    expect(await verifyHandoff(KEYS, await forge(withoutJti), NOW + 1)).toEqual({ ok: false, reason: 'bad_claims' })
    expect(await verifyHandoff(KEYS, await forge({ ...asObject(claim()), iss: 'alt-emitent' }), NOW + 1)).toEqual({ ok: false, reason: 'issuer_mismatch' })
    expect(await verifyHandoff(KEYS, await forge({ ...asObject(claim()), jti: 'scurt' }), NOW + 1)).toEqual({ ok: false, reason: 'bad_claims' })
    expect(await verifyHandoff(KEYS, await forge(['nu', 'un', 'obiect']), NOW + 1)).toEqual({ ok: false, reason: 'bad_claims' })
  })

  it('un emitent necunoscut nu trece, nici cu o semnătură bună făcută cu o cheie pe care Scena nu o are', async () => {
    const token = await forge(asObject(claim({ iss: 'alta-platforma' })), OTHER_KEY, 'alta-platforma')
    expect(await verifyHandoff(KEYS, token, NOW + 1)).toEqual({ ok: false, reason: 'unknown_issuer' })
  })

  it('gunoi, gol, prea lung: malformat', async () => {
    for (const bad of [undefined, null, '', 'gunoi', 'a.b', 'a.b.c.d', 'demo-platform..', 'Demo Platform.x.y', `demo-platform.${'a'.repeat(2000)}.x`]) {
      const v = await verifyHandoff(KEYS, bad as string, NOW)
      expect(v.ok).toBe(false)
    }
    expect(await verifyHandoff(KEYS, 'gunoi', NOW)).toEqual({ ok: false, reason: 'malformed' })
  })
})

describe('trecerea semnată: cheile emitenților din mediu', () => {
  it('fără cheie nu merge nimic: nici un mod fără semnătură, nici o cheie implicită', async () => {
    const token = await signHandoff(KEY, claim())
    for (const env of [{}, { SCENA_ISSUER_KEYS: '' }, { SCENA_ISSUER_KEYS: '   ' }, { SCENA_ISSUER_KEYS: 'nu e json' }, { SCENA_ISSUER_KEYS: '[]' }, { SCENA_ISSUER_KEYS: '"x"' }, { SCENA_ISSUER_KEYS: '{}' }]) {
      const keys = issuerKeysFromEnv(env)
      expect(keys.size).toBe(0)
      expect(await verifyHandoff(keys, token, NOW + 1)).toEqual({ ok: false, reason: 'not_configured' })
    }
  })

  it('o cheie prea scurtă sau un nume de emitent greșit sunt ignorate', () => {
    const keys = issuerKeysFromEnv({ SCENA_ISSUER_KEYS: JSON.stringify({ 'demo-platform': KEY, scurt: 'x'.repeat(ISSUER_MIN_SECRET_CHARS - 1), 'Nume Rau': KEY, 'cu-numar': 42 }) })
    expect([...keys.keys()]).toEqual(['demo-platform'])
    expect(keys.get('demo-platform')).toBe(KEY)
  })
})

describe('trecerea semnată: un jeton merge o singură dată', () => {
  const at = new Date(NOW * 1000)

  it('a doua folosire a aceluiași jeton este refuzată; alt jeton trece', () => {
    const store = createMemoryStore()
    const c = claim()
    expect(consumeHandoff(store, c, at)).toBe(true)
    expect(consumeHandoff(store, c, at)).toBe(false)
    expect(consumeHandoff(store, claim({ jti: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' }), at)).toBe(true)
    // același jti la alt emitent este alt jeton
    expect(consumeHandoff(store, { ...c, iss: 'alta-platforma' }, at)).toBe(true)
  })

  it('ține minte doar emitentul, jti și expirarea, fără clientul, și uită jetonul după ce a expirat', () => {
    const store = createMemoryStore()
    const c = claim()
    consumeHandoff(store, c, at)
    expect([...store.handoffSeen.values()]).toEqual([{ id: `demo-platform:${JTI}`, exp: c.exp, seen_at: at.toISOString() }])
    expect(JSON.stringify([...store.handoffSeen.values()])).not.toContain(REF)
    const later = new Date((c.exp + HANDOFF_SKEW_SECONDS + 1) * 1000)
    expect(consumeHandoff(store, claim({ jti: 'cccccccccccccccccccccccccccccccc', iat: c.exp, exp: c.exp + 60 }), later)).toBe(true)
    expect(store.handoffSeen.has(`demo-platform:${JTI}`)).toBe(false)
  })

  it('„Pornește de la zero” nu șterge ce s-a folosit: un link nu redevine bun după o resetare', () => {
    const store = createMemoryStore()
    const c = claim()
    expect(consumeHandoff(store, c, at)).toBe(true)
    resetDemoData(store, at)
    expect(consumeHandoff(store, c, at)).toBe(false)
  })
})
