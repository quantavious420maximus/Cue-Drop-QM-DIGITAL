import { getIntrospectionQuery } from 'graphql'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { patternExtractor } from '../../src/domain/juridic/pattern-extractor'
import { openTwinStore } from '../../src/twin/context'
import { createTwinYoga } from '../../src/twin/yoga'

interface TypeRef { kind: string; name: string | null; ofType: TypeRef | null }
interface InputField { name: string; type: TypeRef }
interface Field { name: string; args: InputField[]; type: TypeRef }
interface FullType { kind: string; name: string; fields: Field[] | null; inputFields: InputField[] | null; enumValues: { name: string }[] | null }
interface Schema { queryType: { name: string }; mutationType: { name: string }; types: FullType[] }

const NOW = new Date('2026-11-26T12:00:00Z')
let yoga: ReturnType<typeof createTwinYoga>

async function run(query: string): Promise<{ data?: unknown; errors?: { message: string }[] }> {
  const res = await yoga.fetch('http://twin.test/api/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }) })
  return (await res.json()) as { data?: unknown; errors?: { message: string }[] }
}

beforeEach(() => {
  vi.stubEnv('YOUTUBE_API_KEY', '')
  vi.stubEnv('ANTHROPIC_API_KEY', '')
  yoga = createTwinYoga(openTwinStore(), () => NOW, patternExtractor, undefined, undefined, null, null)
})
afterEach(() => vi.unstubAllEnvs())

const unwrap = (t: TypeRef): TypeRef => (t.ofType && (t.kind === 'NON_NULL' || t.kind === 'LIST') ? unwrap(t.ofType) : t)

describe('toate operațiile GraphQL', () => {
  it('nicio operație nu aruncă pe id-uri necunoscute, texte ciudate sau numere extreme', async () => {
    const intro = (await run(getIntrospectionQuery())) as { data: { __schema: Schema } }
    const schema = intro.data.__schema
    const types = new Map(schema.types.map((t) => [t.name, t]))

    const literal = (ref: TypeRef, sample: 'unknown' | 'extreme' | 'empty'): string => {
      if (ref.kind === 'NON_NULL') return literal(ref.ofType as TypeRef, sample)
      if (ref.kind === 'LIST') return `[${literal(ref.ofType as TypeRef, sample)}]`
      const t = types.get(ref.name as string) as FullType
      switch (ref.name) {
        case 'String':
        case 'ID':
          return sample === 'empty' ? '""' : sample === 'extreme' ? JSON.stringify('x'.repeat(5000)) : '"nu-exista"'
        case 'Int':
        case 'Float':
          return sample === 'extreme' ? '99999999' : sample === 'empty' ? '0' : '-1'
        case 'Boolean':
          return sample === 'unknown' ? 'false' : 'true'
      }
      if (t.kind === 'ENUM') return (t.enumValues as { name: string }[])[0].name
      if (t.kind === 'INPUT_OBJECT') {
        const fields = (t.inputFields as InputField[]).filter((f) => f.type.kind === 'NON_NULL').map((f) => `${f.name}: ${literal(f.type, sample)}`)
        return `{ ${fields.join(', ')} }`
      }
      return 'null'
    }

    const selection = (ref: TypeRef): string => {
      const t = types.get(unwrap(ref).name as string)
      if (!t || t.kind !== 'OBJECT') return ''
      const leaves = (t.fields as Field[]).filter((f) => f.args.length === 0 && ['SCALAR', 'ENUM'].includes(types.get(unwrap(f.type).name as string)?.kind ?? ''))
      return ` { __typename ${leaves.map((f) => f.name).join(' ')} }`
    }

    const roots = [
      { op: 'query', fields: (types.get(schema.queryType.name) as FullType).fields as Field[] },
      { op: 'mutation', fields: (types.get(schema.mutationType.name) as FullType).fields as Field[] },
    ]
    const failures: string[] = []
    let count = 0
    for (const { op, fields } of roots) {
      for (const f of fields) {
        if (f.name.startsWith('__')) continue
        for (const sample of ['unknown', 'extreme', 'empty'] as const) {
          const args = f.args.filter((a) => a.type.kind === 'NON_NULL')
          const call = args.length > 0 ? `(${args.map((a) => `${a.name}: ${literal(a.type, sample)}`).join(', ')})` : ''
          const out = await run(`${op} { ${f.name}${call}${selection(f.type)} }`)
          count++
          // Unknown ids come back as null, an empty list or user_errors. Any entry in `errors` is a resolver that threw (or a query we built wrongly).
          if (out.errors) failures.push(`${op} ${f.name} (${sample}): ${out.errors.map((e) => e.message).join(' | ')}`)
        }
      }
    }
    expect(count).toBeGreaterThan(100)
    expect(failures).toEqual([])
  }, 60_000)
})
