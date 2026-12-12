import { createHmac, randomBytes } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { CONTRACT, EXAMPLES, jsonSchemas } from '../../src/domain/ingest/docs'
import { EVENT_KINDS, EVENT_SCHEMA_VERSION, MAX_BATCH, MAX_BODY_BYTES, MAX_FUTURE_MS, MAX_MONEY, MAX_ORDER_LINES, MAX_PAST_MS, REJECT_REASONS, SCHEMAS } from '../../src/domain/ingest/events'
import { HANDOFF_AUDIENCE, HANDOFF_FIELD, HANDOFF_FIELDS, HANDOFF_MAX_BODY_CHARS, HANDOFF_MAX_LIFETIME_SECONDS, HANDOFF_NEXT_FIELD, HANDOFF_PATH, HANDOFF_SKEW_SECONDS, HANDOFF_VERSION, ISSUER_MIN_SECRET_CHARS, verifyHandoff } from '../../src/domain/acces/handoff'
import { PRODUCERS, RATE_LIMITS } from '../../src/domain/ingest/producers'
import { INGEST_ERROR_CODES } from '../../src/twin/ingest-http'

/**
 * `docs/CONTRACT-INTEGRARE.md` is what an engineer on the platform's side reads to integrate. It must not drift from the code: every event, field, reason,
 * error code, producer and limit that exists in one has to exist in the other, with the same values. This test reads the document as data.
 */
const DOC = readFileSync(join(process.cwd(), 'docs', 'CONTRACT-INTEGRARE.md'), 'utf8')

const rowsOf = (text: string): string[][] =>
  text
    .split('\n')
    .filter((l) => l.startsWith('|') && !/^\|[-| ]+\|$/.test(l))
    .map((l) => l.slice(1, l.lastIndexOf('|')).split('|').map((c) => c.trim()))
const tick = (cell: string): string => cell.replace(/^`|`$/g, '')
const sectionOf = (heading: RegExp): string => {
  const start = DOC.search(heading)
  expect(start, `heading ${heading} is in the document`).toBeGreaterThanOrEqual(0)
  const rest = DOC.slice(start + 1)
  const next = rest.search(/\n## /)
  return next < 0 ? rest : rest.slice(0, next)
}
/** The rows of the first table of a section, without its header row. */
const tableOf = (heading: RegExp): string[][] => rowsOf(sectionOf(heading)).slice(1)

const eventsSection = sectionOf(/\n## 12\. /)
const kindBlocks = eventsSection.split(/\n### /).slice(1)
const blockOf = (kind: string): string => {
  const b = kindBlocks.find((x) => x.startsWith(`\`${kind}\``))
  expect(b, `${kind} has a section`).toBeDefined()
  return b as string
}

const TYPE: Record<string, string> = { string: 'text', integer: 'număr întreg', number: 'număr', array: 'listă' }
type Prop = { type: string; enum?: string[]; const?: unknown; items?: { properties: Record<string, Prop>; required?: string[] } }
type Schema = { properties: Record<string, Prop>; required: string[] }
/** Every field a schema has, nested ones as `list[].field`, with the facts the document states about it. */
function fieldsOf(kind: (typeof EVENT_KINDS)[number]) {
  const schema = jsonSchemas()[kind] as Schema
  const out = new Map<string, { type: string; required: boolean; enum?: string[]; example: unknown }>()
  const ex = EXAMPLES[kind]
  for (const [name, p] of Object.entries(schema.properties)) {
    out.set(name, { type: TYPE[p.type], required: schema.required.includes(name), enum: p.enum, example: ex[name] })
    if (p.items) for (const [sub, sp] of Object.entries(p.items.properties)) out.set(`${name}[].${sub}`, { type: TYPE[sp.type], required: (p.items.required ?? []).includes(sub), enum: sp.enum, example: (ex[name] as Record<string, unknown>[] | undefined)?.[0]?.[sub] })
  }
  return out
}

describe('CONTRACT-INTEGRARE.md nu se desparte de cod', () => {
  it('are exact tipurile de eveniment din cod, nici unul în plus, nici unul în minus', () => {
    const inDoc = kindBlocks.map((b) => /^`([a-z_]+)`/.exec(b)?.[1])
    expect(new Set(inDoc).size).toBe(inDoc.length)
    expect([...inDoc].sort()).toEqual([...EVENT_KINDS].sort())
    expect(Object.keys(SCHEMAS).sort()).toEqual([...EVENT_KINDS].sort())
  })

  it.each([...EVENT_KINDS])('%s: câmpurile, tipul, obligatoriul, valorile enum și exemplul sunt cele din schemă', (kind) => {
    const block = blockOf(kind)
    const table = rowsOf(block.slice(0, block.indexOf('Exemplu:\n'))).slice(1)
    const documented = new Map(table.map((r) => [tick(r[0]), r]))
    expect(documented.size, 'a field is documented once').toBe(table.length)
    const expected = fieldsOf(kind)
    expect([...documented.keys()].sort()).toEqual([...expected.keys()].sort())
    for (const [name, f] of expected) {
      const [, type, required, example] = documented.get(name) as string[]
      expect(type, `${kind}.${name} type`).toBe(f.type)
      expect(required.startsWith(f.required ? 'da' : 'nu'), `${kind}.${name} required`).toBe(true)
      for (const v of f.enum ?? []) expect(documented.get(name)?.[4], `${kind}.${name} names ${v}`).toContain(`\`${v}\``)
      expect(example, `${kind}.${name} example`).toBe(f.example === undefined ? '-' : `\`${JSON.stringify(f.example)}\``)
    }
  })

  it.each([...EVENT_KINDS])('%s: exemplul din document este exemplul din cod și trece schema', (kind) => {
    const json = /```json\n([\s\S]*?)\n```/.exec(blockOf(kind))?.[1]
    expect(json).toBeDefined()
    const parsed = JSON.parse(json as string)
    expect(parsed).toEqual(EXAMPLES[kind])
    expect(SCHEMAS[kind].safeParse(parsed).success).toBe(true)
  })

  it('motivele de respingere sunt cele din cod, cu același text', () => {
    const rows = tableOf(/\n## 6\. /)
    expect(rows.map((r) => tick(r[0])).sort()).toEqual(Object.keys(REJECT_REASONS).sort())
    for (const [reason, text] of rows) expect(text, reason).toBe(REJECT_REASONS[tick(reason) as keyof typeof REJECT_REASONS])
  })

  it('erorile HTTP sunt codurile pe care le dă ruta', () => {
    expect(tableOf(/\n## 5\. /).map((r) => tick(r[0])).sort()).toEqual([...INGEST_ERROR_CODES].sort())
  })

  it('producătorii și ce are voie să trimită fiecare sunt cei din cod', () => {
    const rows = tableOf(/\n## 3\. /)
    expect(rows.map((r) => tick(r[0])).sort()).toEqual(PRODUCERS.map((p) => p.id).sort())
    for (const [id, kinds] of rows) expect(kinds.split(',').map((k) => tick(k.trim())).sort(), id).toEqual([...(PRODUCERS.find((p) => p.id === tick(id))?.kinds ?? [])].sort())
  })

  it('limitele și versiunea sunt cele din cod', () => {
    const expected: Record<string, number> = {
      maxBatch: MAX_BATCH,
      maxBodyKb: MAX_BODY_BYTES / 1024,
      schemaVersion: EVENT_SCHEMA_VERSION,
      maxFutureMinutes: MAX_FUTURE_MS / 60_000,
      maxPastHours: MAX_PAST_MS / 3_600_000,
      batchesPerMinute: RATE_LIMITS.batchesPerMinute,
      eventsPerMinute: RATE_LIMITS.eventsPerMinute,
      maxOrderLines: MAX_ORDER_LINES,
      maxMoney: MAX_MONEY,
    }
    const rows = tableOf(/\n## 11\. /)
    expect(Object.fromEntries(rows.map((r) => [tick(r[0]), Number(r[1])]))).toEqual(expected)
    expect(CONTRACT).toMatchObject({ version: EVENT_SCHEMA_VERSION, maxBatch: MAX_BATCH, maxBodyKb: MAX_BODY_BYTES / 1024 })
    expect(DOC).toContain(`Versiunea curentă a schemei este **${EVENT_SCHEMA_VERSION}**`)
    expect(DOC).toContain(`X-Scena-Schema: ${EVENT_SCHEMA_VERSION}`)
    expect(DOC).toContain(`1 la ${MAX_BATCH} de evenimente`)
    expect(DOC).toContain(`${MAX_BODY_BYTES / 1024} KB`)
  })

  it('spune ce nu cerem niciodată și cum se vede stand-in-ul, fără liniuță lungă', () => {
    expect(sectionOf(/\n## 2\. /)).toMatch(/refuzat/)
    expect(DOC).toContain('demo-emitter')
    expect(DOC).not.toContain('—')
  })
})

describe('CONTRACT-INTEGRARE.md, secțiunea 15 (trecerea clientului) nu se desparte de cod', () => {
  const section = sectionOf(/\n## 15\. /)
  // the first table of the section is the token's fields; the second is the HTTP answers
  const rows = tableOf(/\n## 15\. /).slice(0, HANDOFF_FIELDS.length)

  it('jetonul are exact câmpurile din cod, toate obligatorii, iar exemplul din tabel este un jeton bun', async () => {
    expect(rows.map((r) => tick(r[0]))).toEqual([...HANDOFF_FIELDS])
    for (const r of rows) expect(r[2].startsWith('da'), `${r[0]} is required`).toBe(true)
    const example = Object.fromEntries(rows.map((r) => [tick(r[0]), JSON.parse(tick(r[3]))])) as Record<string, unknown>
    expect(example).toMatchObject({ v: HANDOFF_VERSION, aud: HANDOFF_AUDIENCE })
    expect((example.exp as number) - (example.iat as number)).toBe(HANDOFF_MAX_LIFETIME_SECONDS)
    const key = 'k'.repeat(ISSUER_MIN_SECRET_CHARS)
    const body = Buffer.from(JSON.stringify(example)).toString('base64url')
    const token = `${example.iss}.${body}.${createHmac('sha256', key).update(`platforma|${example.iss}.${body}`).digest('base64url')}`
    expect(await verifyHandoff(new Map([[example.iss as string, key]]), token, (example.iat as number) + 1)).toMatchObject({ ok: true })
  })

  it('rețeta de semnare din document (HMAC-SHA256, base64url, platforma|iss.payload) este cea pe care o verifică Scena', async () => {
    expect(section).toContain('createHmac(\'sha256\', cheie).update(`platforma|${iss}.${payload}`).digest(\'base64url\')')
    const key = randomBytes(24).toString('hex')
    const now = Math.floor(Date.now() / 1000)
    const iss = 'platforma-voastra'
    const payload = Buffer.from(JSON.stringify({ v: 1, iss, aud: 'scena', sub: 'a'.repeat(64), iat: now, exp: now + 60, jti: randomBytes(16).toString('hex') })).toString('base64url')
    const jeton = `${iss}.${payload}.${createHmac('sha256', key).update(`platforma|${iss}.${payload}`).digest('base64url')}`
    expect(await verifyHandoff(new Map([[iss, key]]), jeton, now)).toMatchObject({ ok: true })
  })

  it('ruta, câmpurile, limitele, cheia și codurile HTTP din document sunt cele din cod', () => {
    expect(section).toContain(`POST ${HANDOFF_PATH}`)
    expect(section).toContain(`\`${HANDOFF_FIELD}\``)
    expect(section).toContain(`\`${HANDOFF_NEXT_FIELD}\``)
    expect(section).toContain(`cel mult ${HANDOFF_MAX_BODY_CHARS} de caractere`)
    expect(section).toContain(`nu poate trece de ${HANDOFF_MAX_LIFETIME_SECONDS}`)
    expect(section).toContain(`până la ${HANDOFF_SKEW_SECONDS} secunde`)
    expect(section).toContain(`cel puțin ${ISSUER_MIN_SECRET_CHARS} de caractere`)
    expect(section).toContain('SCENA_ISSUER_KEYS')
    expect(section.match(/^\| `(\d{3})` \|/gm)?.map((m) => m.slice(3, 6))).toEqual(['403', '405', '503'])
  })
})
