#!/usr/bin/env node
// An external system, in a terminal: sends events to a Scena installation through the same endpoint a gate, a cashless terminal or the
// participants' app would use. Nothing here reads the app's code or data: it asks /api/ingest/reference for the ids it may use, then makes up
// traffic (individual scans, payments, stock moves, pings, check-ins) and POSTs it in batches.
//
//   SCENA_INGEST_KEY=<the producer's key> node tools/emit-events.mjs --base http://localhost:4410 --producer porti
//
// The key is read from the environment only, never from an argument, and it is never printed. Wristbands and consents are hashes made here
// (SHA-256 of a made-up number): the app only ever sees the hash.
//
// Options: --base <url> (or SCENA_BASE_URL) · --producer porti|cashless|aplicatie|demo-emitter (default porti) · --interval <seconds> (3)
//          --rate <multiplier> (1) · --duration <seconds> (0 = until stopped) · --help

import { createHash, randomInt } from 'node:crypto'

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback
}
if (args.includes('--help') || args.includes('-h')) {
  console.log(readFileHeader())
  process.exit(0)
}

const base = (flag('base', process.env.SCENA_BASE_URL ?? '') || '').replace(/\/+$/, '')
const producer = flag('producer', 'porti')
const interval = Math.max(1, Number(flag('interval', '3')) || 3)
const rate = Math.max(0.05, Number(flag('rate', '1')) || 1)
const duration = Math.max(0, Number(flag('duration', '0')) || 0)
const key = process.env.SCENA_INGEST_KEY ?? ''

if (!base) fail('Lipsește --base (sau SCENA_BASE_URL), de exemplu http://localhost:4410')
if (!key) fail('Lipsește SCENA_INGEST_KEY în mediu (cheia producătorului; nu se primește ca argument și nu se afișează).')
if (!['porti', 'cashless', 'aplicatie', 'demo-emitter'].includes(producer)) fail('Producător necunoscut. Alege porti, cashless, aplicatie sau demo-emitter.')

const KINDS = {
  porti: ['gate_scan', 'staff_checkin'],
  cashless: ['payment', 'stock_move'],
  aplicatie: ['location_ping'],
  'demo-emitter': ['gate_scan', 'payment', 'stock_move', 'location_ping', 'staff_checkin'],
}[producer]

const headers = { 'content-type': 'application/json', authorization: `Bearer ${key}`, 'x-scena-producer': producer }
const sha = (text) => createHash('sha256').update(text).digest('hex')
const pick = (list) => list[randomInt(list.length)]
const poisson = (mean) => {
  // small means only: the count of a minute-long stretch at a few events a second
  let n = 0
  let p = Math.exp(-mean)
  let s = p
  const u = Math.random()
  while (u > s && n < 5000) {
    n++
    p *= mean / n
    s += p
  }
  return n
}

function fail(message) {
  console.error(message)
  process.exit(1)
}
function readFileHeader() {
  return 'Folosire: SCENA_INGEST_KEY=<cheie> node tools/emit-events.mjs --base <url> --producer porti|cashless|aplicatie|demo-emitter [--interval 3] [--rate 1] [--duration 0]'
}

async function call(path, init) {
  const res = await fetch(`${base}${path}`, { ...init, headers: { ...headers, ...(init?.headers ?? {}) }, signal: AbortSignal.timeout(15_000) })
  const body = await res.json().catch(() => null)
  return { status: res.status, body }
}

const ref = await call('/api/ingest/reference', { method: 'GET' })
if (ref.status !== 200 || !ref.body) fail(`Nu pot citi /api/ingest/reference (răspuns ${ref.status}${ref.body?.error?.code ? `, ${ref.body.error.code}` : ''}).`)
const R = ref.body
console.log(`Conectat. ${R.gates.length} porți, ${R.places.length} baruri și standuri, ${R.cells.length} celule în perimetru. Producător: ${producer}. Un lot la ${interval} s.`)

// a crowd of made-up people: a wristband hash each, and for the ones with the location on, a device that wanders from cell to cell
const people = Array.from({ length: 4000 }, (_, i) => sha(`persoana-${producer}-${i}-${process.pid}`))
const devices = Array.from({ length: Math.round(500 * rate) }, (_, i) => ({ consent: sha(`dispozitiv-${producer}-${i}-${process.pid}`), cell: pick(R.cells) }))
const cellSet = new Set(R.cells)
const near = (cell) => {
  const [, c, r] = cell.split(':').map((v, i) => (i === 0 ? v : Number(v)))
  const options = [`c:${c + 1}:${r}`, `c:${c - 1}:${r}`, `c:${c}:${r + 1}`, `c:${c}:${r - 1}`].filter((x) => cellSet.has(x))
  return options.length ? pick(options) : cell
}

let counter = 0
const nextId = () => `${producer}-${Date.now().toString(36)}-${(counter++).toString(36)}`
const ts = () => new Date().toISOString()

function tick() {
  const out = []
  const minutes = interval / 60
  if (KINDS.includes('gate_scan')) {
    for (const gate of R.gates) {
      const arrivals = poisson(40 * rate * minutes)
      for (let i = 0; i < arrivals; i++) out.push({ id: nextId(), source: producer, kind: 'gate_scan', ts: ts(), gate, dir: Math.random() < 0.88 ? 'in' : 'out', lane: 1 + randomInt(4), wristband: pick(people) })
    }
  }
  if (KINDS.includes('payment') || KINDS.includes('stock_move')) {
    const sales = poisson(R.places.length * 1.5 * rate * minutes * 3)
    for (let i = 0; i < sales; i++) {
      const place = pick(R.places)
      const items = 1 + randomInt(4)
      if (KINDS.includes('payment')) out.push({ id: nextId(), source: producer, kind: 'payment', ts: ts(), place: place.id, amount: 800 + randomInt(3700), items, wristband: pick(people) })
      if (KINDS.includes('stock_move') && place.products.length) out.push({ id: nextId(), source: producer, kind: 'stock_move', ts: ts(), place: place.id, product: pick(place.products), delta: -items })
    }
    if (KINDS.includes('stock_move') && Math.random() < 0.05) {
      const place = pick(R.places)
      if (place.products.length) out.push({ id: nextId(), source: producer, kind: 'stock_move', ts: ts(), place: place.id, product: pick(place.products), delta: 50 + randomInt(150) })
    }
  }
  if (KINDS.includes('location_ping')) {
    for (const d of devices) {
      if (Math.random() < minutes) {
        d.cell = near(d.cell)
        out.push({ id: nextId(), source: producer, kind: 'location_ping', ts: ts(), cell: d.cell, consent: d.consent })
      }
    }
  }
  if (KINDS.includes('staff_checkin') && R.posts.length) {
    for (let i = 0; i < poisson(2 * minutes * 3); i++) {
      const post = pick(R.posts)
      out.push({ id: nextId(), source: producer, kind: 'staff_checkin', ts: ts(), post: post.id, place: post.place })
    }
  }
  return out
}

let sent = 0
let stopped = false
process.on('SIGINT', () => (stopped = true))
const started = Date.now()
while (!stopped && (duration === 0 || Date.now() - started < duration * 1000)) {
  const events = tick()
  for (let i = 0; i < events.length; i += 500) {
    const r = await call('/api/ingest/events', { method: 'POST', body: JSON.stringify({ events: events.slice(i, i + 500) }) }).catch(() => ({ status: 0, body: null }))
    if (r.status === 200) {
      sent += r.body.accepted
      if (r.body.rejected > 0) console.warn(`${r.body.rejected} respinse, de exemplu: ${r.body.errors.slice(0, 3).map((e) => `${e.index}:${e.reason}`).join(', ')}`)
    } else if (r.status === 429) console.warn(`Prea multe cereri, aștept ${r.body?.error?.retry_after_seconds ?? 5} s.`)
    else console.warn(`Răspuns ${r.status}${r.body?.error?.code ? ` (${r.body.error.code})` : ''}.`)
  }
  process.stdout.write(`\r${new Date().toLocaleTimeString('ro-RO')} trimise ${sent} evenimente`)
  await new Promise((resolve) => setTimeout(resolve, interval * 1000))
}
console.log('\nOprit.')
