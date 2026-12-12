import { readFileSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

/**
 * The seam. The catalogue, carts, orders, tickets, coupons and instalment plans belong to the organiser's ticketing platform. Outside the
 * adapter (`src/domain/platform/`) and the stand-in shop that plays that platform, nothing in `src/` may read them from the store directly:
 * it asks `ticketing(store)` (the `TicketingPort`). The scan is by type, not by name: it finds every access, by property, by index or by
 * destructuring, whose value is a store `Collection`, so a renamed variable or an alias does not get past it.
 */

const ROOT = process.cwd()
const SRC = path.join(ROOT, 'src')
const PLATFORM_OWNED = new Set(['products', 'carts', 'orders', 'tickets', 'coupons', 'installmentPlans'])

/**
 * The stand-in shop: the modules that ARE the demo platform (checkout, catalogue, coupons, instalments, the seeds that stock it, the shop pages).
 * In real life these stay on the organiser's side. Each line is a decision; adding one is a reason to stop and ask whether the port should grow instead.
 */
const STAND_IN_FILES = new Set([
  'src/domain/cart.ts',
  'src/domain/orders.ts',
  'src/domain/coupons.ts',
  'src/domain/catalog.ts',
  'src/domain/installments.ts',
  'src/domain/installment-plans.ts',
  'src/domain/installment-pay.ts',
  'src/domain/demo-data.ts',
  'src/domain/demo-seed.ts',
  'src/domain/logistica/seed.ts',
  'src/lib/shop.ts',
])
const STAND_IN_PREFIXES = ['src/domain/platform/', 'src/app/(magazin)/']

/**
 * Writes that still go straight to the store, because the write side of the port does not exist yet (CTO audit, item 5 is the read side).
 * Frozen on purpose: a new write is a new entry here, made by a person, not an accident.
 */
const KNOWN_WRITES = [
  'src/domain/bucla/attribution.ts carts.set',
  'src/domain/incident/fan-choice.ts tickets.set',
  'src/domain/lansare/publish.ts products.set',
  'src/domain/porti/validare.ts tickets.set',
  'src/domain/recomandari/decide.ts carts.delete',
]
const WRITE_METHODS = new Set(['set', 'delete', 'clear'])

const isStandIn = (rel: string): boolean => STAND_IN_FILES.has(rel) || STAND_IN_PREFIXES.some((p) => rel.startsWith(p))

export type Finding = { file: string; line: number; name: string; use: string }

/** Every use of a platform-owned store collection in the given sources (path to text), outside the stand-in. */
export function scan(sources?: Record<string, string>): Finding[] {
  const cfgFile = ts.readConfigFile(path.join(ROOT, 'tsconfig.json'), ts.sys.readFile)
  const parsed = ts.parseJsonConfigFileContent(cfgFile.config, ts.sys, ROOT)
  const roots = parsed.fileNames.filter((f) => f.startsWith(SRC + path.sep) && /\.tsx?$/.test(f)).concat(path.join(ROOT, 'next-env.d.ts'))
  const host = ts.createCompilerHost(parsed.options)
  if (sources) {
    const read = host.readFile.bind(host)
    const exists = host.fileExists.bind(host)
    host.readFile = (f) => sources[path.relative(ROOT, f)] ?? read(f)
    host.fileExists = (f) => path.relative(ROOT, f) in sources || exists(f)
    const get = host.getSourceFile.bind(host)
    host.getSourceFile = (f, lang, onErr, shouldCreate) => {
      const text = sources[path.relative(ROOT, f)]
      return text !== undefined ? ts.createSourceFile(f, text, lang, true) : get(f, lang, onErr, shouldCreate)
    }
  }
  const extra = sources ? Object.keys(sources).map((f) => path.join(ROOT, f)) : []
  const program = ts.createProgram([...new Set([...roots, ...extra])], parsed.options, host)
  const checker = program.getTypeChecker()
  const out: Finding[] = []

  const isCollection = (t: ts.Type): boolean => (t.getSymbol() ?? t.aliasSymbol)?.getName() === 'Collection'

  for (const sf of program.getSourceFiles()) {
    if (!sf.fileName.startsWith(SRC + path.sep)) continue
    const rel = path.relative(ROOT, sf.fileName)
    if (isStandIn(rel)) continue
    const visit = (n: ts.Node): void => {
      let name: string | null = null
      let at: ts.Type | null = null
      if (ts.isPropertyAccessExpression(n)) name = n.name.text
      else if (ts.isElementAccessExpression(n) && ts.isStringLiteralLike(n.argumentExpression)) name = n.argumentExpression.text
      else if (ts.isBindingElement(n) && ts.isObjectBindingPattern(n.parent)) name = (n.propertyName ?? n.name).getText()
      if (name !== null && PLATFORM_OWNED.has(name)) {
        at = ts.isBindingElement(n) ? checker.getTypeAtLocation(n.name) : checker.getTypeAtLocation(n)
        if (isCollection(at)) {
          const p = n.parent
          const use = ts.isPropertyAccessExpression(p) && p.expression === n ? p.name.text : 'other'
          out.push({ file: rel, line: sf.getLineAndCharacterOfPosition(n.getStart()).line + 1, name, use })
        }
      }
      ts.forEachChild(n, visit)
    }
    visit(sf)
  }
  return out
}

const isWrite = (f: Finding): boolean => WRITE_METHODS.has(f.use)
const show = (f: Finding): string => `${f.file}:${f.line} ${f.name}.${f.use}`

describe('nothing but the platform adapter reads the platform-owned part of the store', () => {
  const found = scan()

  it('no read of products, carts, orders, tickets, coupons or instalment plans outside the adapter and the stand-in shop', () => {
    expect(found.filter((f) => !isWrite(f)).map(show)).toEqual([])
  })

  it('the writes that still go straight to the store are exactly the known ones', () => {
    const writes = [...new Set(found.filter(isWrite).map((f) => `${f.file} ${f.name}.${f.use}`))].sort()
    expect(writes).toEqual([...KNOWN_WRITES].sort())
  })

  it('the scan is not blind: the adapter code, copied outside its directory, is caught; inside it is exempt', () => {
    const adapter = readFileSync(path.join(ROOT, 'src/domain/platform/demo-twin-adapter.ts'), 'utf8')
    const inside = scan({ 'src/domain/platform/zz-copy.ts': adapter }).filter((f) => f.file.endsWith('zz-copy.ts'))
    expect(inside).toEqual([])
    const outside = scan({ 'src/domain/zz-copy.ts': adapter.replaceAll("'../", "'./").replace("'./port'", "'./platform/port'") }).filter((f) => f.file.endsWith('zz-copy.ts'))
    expect(outside.length).toBeGreaterThanOrEqual(15)
  })

  it('catches a direct read added to a page, a domain module, an alias and a destructuring', () => {
    const probe = (text: string): string[] => scan({ 'src/domain/zz-probe.ts': text }).filter((f) => f.file === 'src/domain/zz-probe.ts').map((f) => `${f.name}.${f.use}`)
    const head = "import type { Store } from './store'\n"
    expect(probe(head + 'export const a = (store: Store) => store.tickets.get("x")')).toEqual(['tickets.get'])
    expect(probe(head + 'export const b = (s: Store) => [...s.orders.values()]')).toEqual(['orders.values'])
    expect(probe(head + 'export const c = (s: Store) => { const t = s.products; return t.size }')).toEqual(['products.other'])
    expect(probe(head + 'export const d = (s: Store) => { const { carts } = s; return carts.size }')).toEqual(['carts.other'])
    expect(probe(head + 'export const e = (s: Store) => s["coupons"].has("A")')).toEqual(['coupons.has'])
    expect(probe(head + 'export const f = (s: Store) => s.installmentPlans.entries()')).toEqual(['installmentPlans.entries'])
    // a record that merely has a field of that name is not the store
    expect(probe('export const g = (v: { tickets: { orders: number } }) => v.tickets.orders')).toEqual([])
  })
}, 120_000)
