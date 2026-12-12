#!/usr/bin/env node
// The listening end of the session bridge of „Mesajul artistului”, for the owner's Mac. Plain Node, no dependencies.
//
//   node scripts/punte-asculta.mjs
//
// It asks the app every 3 seconds for the buyers' clips that wait for their words (GET /api/punte/mesaj). The moment there is at least one, it prints
// one line of JSON per clip on stdout and exits 0, so whoever started it (the assistant in the work session) wakes up with the work in hand:
//
//   {"id":"<uuid>","artist":"Andru","buyer_name":"Ioana","lang":"ro","date_label":"8 iulie 2027","approved_text":"Salut, Ioana! ...","deadline":"2026-12-03T10:00:40.000Z"}
//
// The answer goes back with `node scripts/punte-trimite.mjs <id> <script-file>`, before `deadline`; after it the app uses the approved text by itself.
//
// Where: SCENA_BRIDGE_URL (default https://scena-demo.vercel.app). The key: the file .secrets/SCENA_BRIDGE_KEY, the same value the app has in
// SCENA_BRIDGE_KEY. The key is sent in the Authorization header and never printed.
// While the app cannot be reached it keeps trying and says so on stderr at most once a minute. Three answers in a row of 401 (wrong key) or 404 (the
// bridge is off on the app) end it with exit code 2. It only works while it runs: the session must be open and the Mac awake.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const base = (process.env.SCENA_BRIDGE_URL || 'https://scena-demo.vercel.app').replace(/\/+$/, '')
const keyFile = join(root, '.secrets', 'SCENA_BRIDGE_KEY')
const POLL_MS = 3000
const REQUEST_TIMEOUT_MS = 10_000
const NOTE_EVERY_MS = 60_000
const REFUSALS_BEFORE_STOP = 3

if (!existsSync(keyFile)) {
  console.error('punte: lipsește fișierul .secrets/SCENA_BRIDGE_KEY (aceeași valoare ca SCENA_BRIDGE_KEY din aplicație).')
  process.exit(2)
}
const key = readFileSync(keyFile, 'utf8').trim()
if (key === '') {
  console.error('punte: fișierul .secrets/SCENA_BRIDGE_KEY este gol.')
  process.exit(2)
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let lastNote = 0
/** One line on stderr, at most once a minute, however often the trouble repeats. */
const note = (text) => {
  if (Date.now() - lastNote < NOTE_EVERY_MS) return
  lastNote = Date.now()
  console.error(`punte: ${text}`)
}
const text = (v) => (typeof v === 'string' ? v : '')

let refusals = 0
for (;;) {
  let res = null
  try {
    res = await fetch(`${base}/api/punte/mesaj`, { headers: { Authorization: `Bearer ${key}` }, cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
  } catch {
    note(`aplicația nu răspunde la ${base}; încerc din nou la fiecare ${POLL_MS / 1000} secunde.`)
  }
  if (res) {
    if (res.status === 401 || res.status === 404) {
      refusals += 1
      if (refusals >= REFUSALS_BEFORE_STOP) {
        console.error(res.status === 401 ? 'punte: cheia a fost refuzată de trei ori (401). Verifică .secrets/SCENA_BRIDGE_KEY.' : 'punte: aplicația răspunde 404 de trei ori: puntea nu este pornită acolo (SCENA_BRIDGE_KEY lipsește) sau adresa e greșită.')
        process.exit(2)
      }
    } else {
      refusals = 0
      if (res.status === 200) {
        let jobs = []
        try {
          const body = await res.json()
          jobs = Array.isArray(body?.jobs) ? body.jobs : []
        } catch {
          note('răspunsul aplicației nu a putut fi citit; încerc din nou.')
        }
        if (jobs.length > 0) {
          for (const j of jobs) console.log(JSON.stringify({ id: text(j.id), artist: text(j.artist), buyer_name: text(j.buyer_name), lang: text(j.lang), date_label: text(j.date_label), approved_text: text(j.approved_text), deadline: text(j.deadline) }))
          process.exit(0)
        }
      } else {
        note(`aplicația a răspuns ${res.status}; încerc din nou la fiecare ${POLL_MS / 1000} secunde.`)
      }
    }
  }
  await sleep(POLL_MS)
}
