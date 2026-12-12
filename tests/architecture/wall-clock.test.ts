import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

/**
 * Domain code never reads the wall clock by itself (CTO audit item 7). The time of a request is read ONCE at the door (the route, the page, the
 * server action) and handed down as `now`; everything under `src/domain/` computes from that value. The reason is the same as for the port:
 * a function that asks the machine what time it is cannot be tested at 23:59, cannot be replayed, and cannot tell the receive time of an event
 * from the demo clock (the simulated time, the `clock_paused` switch, the time cursor).
 *
 * The scan is syntactic, on the TypeScript compiler API: it finds `Date.now()`, `new Date()` with no argument and `Date()`, also through
 * `globalThis.Date`. It does not follow an alias (`const D = Date; D.now()`): nobody writes that here, and a review would catch it.
 */

const ROOT = process.cwd()
const DOMAIN = path.join(ROOT, 'src', 'domain')

/**
 * What is allowed to read the clock today, per file, with the number of reads and the reason. Frozen: the test fails when a file reads the clock
 * more times than listed (a new read) and also when it reads it fewer times (a read was removed: lower the number, or delete the line, so the list
 * only ever shrinks). A new entry is a decision made by a person, with a reason, never a way to make the test pass.
 */
export const KNOWN_READS: Record<string, { reads: number; why: string }> = {
  // composition roots of seeding: `now` has a default so a caller that seeds a fresh store need not pass one; the callers are the first start and many tests
  'src/domain/demo-data.ts': { reads: 1, why: 'seed default: createSeededStore(store, now = new Date())' },
  'src/domain/structura/seed.ts': { reads: 1, why: 'seed default: seedStructura(store, now = new Date())' },
  // the clock of the remote store is injectable (the tests pass a fake one); the real one is the default of the constructor
  'src/domain/remote-store.ts': { reads: 4, why: 'default clock of the constructor (1) and the elapsed time of a ping, a duration and not a date (3)' },
  // scenario scripts: `blocked(store)` and the panes' `path(store)` have no clock in their signature (changing it touches every scenario and the wall)
  'src/domain/scenarii/jackpot.ts': { reads: 1, why: 'blocked(store) has no `now`' },
  'src/domain/scenarii/studio.ts': { reads: 4, why: 'creatorOf, headOf, artistOf, organizerOf are called from panes and `blocked`, which have no `now`' },
}

export type Read = { file: string; line: number; text: string }

/** Every read of the wall clock in the given sources (path to text, relative to the repository root). */
export function scan(sources: Record<string, string>): Read[] {
  const out: Read[] = []
  const isDate = (e: ts.Expression): boolean => (ts.isIdentifier(e) && e.text === 'Date') || (ts.isPropertyAccessExpression(e) && e.name.text === 'Date' && ts.isIdentifier(e.expression) && e.expression.text === 'globalThis')
  for (const [file, text] of Object.entries(sources)) {
    const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS)
    const add = (n: ts.Node): void => void out.push({ file, line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1, text: n.getText(sf).slice(0, 60) })
    const visit = (n: ts.Node): void => {
      if (ts.isCallExpression(n) && ts.isPropertyAccessExpression(n.expression) && n.expression.name.text === 'now' && isDate(n.expression.expression)) add(n)
      else if (ts.isCallExpression(n) && isDate(n.expression)) add(n)
      else if (ts.isNewExpression(n) && isDate(n.expression) && (n.arguments?.length ?? 0) === 0) add(n)
      ts.forEachChild(n, visit)
    }
    visit(sf)
  }
  return out
}

function domainSources(): Record<string, string> {
  const out: Record<string, string> = {}
  const walk = (dir: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else if (/\.tsx?$/.test(e.name)) out[path.relative(ROOT, p)] = readFileSync(p, 'utf8')
    }
  }
  walk(DOMAIN)
  return out
}

describe('the scanner itself (so a green run means something)', () => {
  it('finds Date.now(), new Date() with no argument, Date() and the globalThis forms', () => {
    const r = scan({ 'src/domain/x.ts': ['const a = Date.now()', 'const b = new Date()', 'const c = Date()', 'const d = globalThis.Date.now()', 'const e = new globalThis.Date()', 'const f = () => new Date'].join('\n') })
    expect(r.map((x) => x.line)).toEqual([1, 2, 3, 4, 5, 6])
  })
  it('lets through everything that is not a read of the clock', () => {
    const r = scan({ 'src/domain/x.ts': ['new Date(0)', 'new Date(t.getTime() + 1)', 'new Date(iso)', 'Date.parse(s)', 'Date.UTC(2026, 0, 1)', 'now.getTime()', 'const Date2 = { now: () => 1 }; Date2.now()', 'performance.now()'].join('\n') })
    expect(r).toEqual([])
  })
  it('finds a read inside a nested function, a default parameter and a template string', () => {
    const r = scan({ 'src/domain/x.ts': 'export function f(now: Date = new Date()) {\n  return [1].map(() => `${Date.now()}`)\n}' })
    expect(r.map((x) => x.line)).toEqual([1, 2])
  })
})

describe('domain code does not read the wall clock', () => {
  const sources = domainSources()
  const found = scan(sources)
  const perFile = new Map<string, number>()
  for (const r of found) perFile.set(r.file, (perFile.get(r.file) ?? 0) + 1)

  it('scans the domain (not an empty folder)', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(300)
  })
  it('has no read outside the frozen list', () => {
    const extra = found.filter((r) => (perFile.get(r.file) ?? 0) > (KNOWN_READS[r.file]?.reads ?? 0)).map((r) => `${r.file}:${r.line} ${r.text}`)
    expect(extra, 'Pass `now` in from the door (route, page, action) instead of reading the clock here').toEqual([])
  })
  it('keeps the list exact: a read that was removed is removed from the list too', () => {
    const stale = Object.entries(KNOWN_READS).filter(([file, k]) => (perFile.get(file) ?? 0) !== k.reads).map(([file, k]) => `${file} lists ${k.reads}, reads ${perFile.get(file) ?? 0}`)
    expect(stale).toEqual([])
  })
  it('gives a reason for every entry', () => {
    for (const [file, k] of Object.entries(KNOWN_READS)) expect(k.why.length, file).toBeGreaterThan(10)
  })
  it('the ingest and the mirror, where the receive time is taken in, read no clock at all', () => {
    expect(found.filter((r) => r.file.startsWith('src/domain/ingest/') || r.file.startsWith('src/domain/platform/') || r.file.startsWith('src/domain/ops/') || r.file.startsWith('src/domain/control/'))).toEqual([])
  })
})
