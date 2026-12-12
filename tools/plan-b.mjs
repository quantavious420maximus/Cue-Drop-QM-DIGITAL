#!/usr/bin/env node
// Plan B on the laptop: the whole app, from the production build, on this machine only, with no internet and no key of any kind.
//
//   npm run scena:plan-b                              start with the snapshot "seed" (what „Pornește de la zero” gives)
//   npm run scena:plan-b -- --snapshot demo-final     start with the named snapshot .plan-b/snapshots/demo-final.json
//   npm run scena:plan-b -- list                      the snapshots there are
//   npm run scena:plan-b -- save demo-final           keep the data of the last run as a named snapshot
//   npm run scena:plan-b -- save demo-final <file>    keep a snapshot or a „Adu înapoi” copy file as a named snapshot
//
// Options: --port <n> (default 4410) · --snapshot <name> (default seed) · --help
//
// What it does, in this order: checks that the port is free; builds the app if there is no build or the sources are newer; makes a fresh COPY of the
// snapshot in .plan-b/run/ (the folder of the previous run is kept as .plan-b/previous); starts `next start` on localhost with SCENA_DATA_DIR pointing at
// that copy; waits until the password page answers; prints the address. It never reads or writes .data/store.json (it refuses if asked to), and it
// checks before and after that the file is the same. The server runs with every key that needs the network EMPTY (Claude, ElevenLabs, Supabase,
// the store access key, the cron secret), so QM answers from its rules, the voice is the browser's, and the data is the copy. An extra guard
// (tools/offline-guard.mjs) refuses any connection to another machine and logs it in .plan-b/run/refused.log: the count is printed when you stop.
// The password is read from .secrets/SCENA_PASSWORD (or SCENA_PASSWORD in the environment) and is never printed.
import { spawn, spawnSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { closeSync, cpSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = new URL('..', import.meta.url).pathname
const planB = join(root, '.plan-b')
const snapshots = join(planB, 'snapshots')
const runDir = join(planB, 'run')
const previousDir = join(planB, 'previous')
const devStore = join(root, '.data', 'store.json')
const NAME = /^[a-z0-9][a-z0-9._-]{0,63}$/i

const args = process.argv.slice(2)
const flag = (name, fallback) => {
  const i = args.indexOf(`--${name}`)
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : fallback
}
const positional = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--') && args[i - 1] !== '--help'))
const die = (message, code = 1) => {
  console.error(`plan B: ${message}`)
  process.exit(code)
}
const md5Of = (file) => (existsSync(file) ? createHash('md5').update(readFileSync(file)).digest('hex') : 'absent')
const same = (a, b) => {
  try {
    return realpathSync(a) === realpathSync(b)
  } catch {
    return resolve(a) === resolve(b)
  }
}
const snapshotFile = (name) => join(snapshots, `${name}.json`)
const listSnapshots = () => (existsSync(snapshots) ? readdirSync(snapshots).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5)) : [])

/** A snapshot file is the store's own snapshot (`version`, `collections`, `journal`) or a copy of „Adu înapoi” (which holds one under `snapshot`). Returns the snapshot text. */
function snapshotText(file) {
  let parsed
  try {
    parsed = JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    die(`${file} is not a readable snapshot (not JSON).`)
  }
  const snap = parsed && typeof parsed === 'object' && parsed.snapshot && typeof parsed.snapshot === 'object' ? parsed.snapshot : parsed
  if (!snap || snap.version !== 1 || typeof snap.collections !== 'object' || !Array.isArray(snap.journal)) die(`${file} is not a snapshot of the Cue Drop store.`)
  return JSON.stringify(snap)
}

if (args.includes('--help') || args.includes('-h')) {
  console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'))
  process.exit(0)
}

if (positional[0] === 'list') {
  const names = listSnapshots()
  console.log(`snapshots: seed (built in)${names.length ? `, ${names.join(', ')}` : ''}`)
  process.exit(0)
}

if (positional[0] === 'save') {
  const name = positional[1] ?? ''
  if (!NAME.test(name) || name === 'seed') die('give the snapshot a name of letters, digits, dot, dash or underscore (not "seed", which is built in).')
  const from = positional[2] ? resolve(positional[2]) : join(runDir, 'store.json')
  if (same(from, devStore)) die('.data/store.json is never read by plan B. Take a copy from the plan B run or from an „Adu înapoi” copy file.')
  if (!existsSync(from)) die(`${from} does not exist (nothing to keep yet: start plan B first, or give a file).`)
  mkdirSync(snapshots, { recursive: true })
  writeFileSync(snapshotFile(name), snapshotText(from))
  console.log(`plan B: kept as snapshot "${name}" (${snapshotFile(name)}).`)
  process.exit(0)
}

const port = Number(flag('port', '4410'))
const snapshot = flag('snapshot', 'seed')
if (!Number.isInteger(port) || port < 1024 || port > 65535) die('--port must be a number from 1024 to 65535.')
if (!NAME.test(snapshot)) die('the snapshot name has letters, digits, dot, dash or underscore only.')
if (snapshot !== 'seed' && !existsSync(snapshotFile(snapshot))) die(`there is no snapshot "${snapshot}". There are: seed (built in)${listSnapshots().length ? `, ${listSnapshots().join(', ')}` : ''}.`)
if (same(runDir, join(root, '.data'))) die('the data folder of plan B cannot be .data.')

// the password: the same one as the online site, from the file the e2e run uses too; never printed
const passwordFile = join(root, '.secrets', 'SCENA_PASSWORD')
const password = existsSync(passwordFile) ? readFileSync(passwordFile, 'utf8').trim() : (process.env.SCENA_PASSWORD ?? '').trim()
if (password === '') die('the password is missing: put it in app/.secrets/SCENA_PASSWORD (it is the one in app/PAROLA-DEMO.txt) or set SCENA_PASSWORD.')

const portFree = await new Promise((done) => {
  const s = createServer()
  s.once('error', () => done(false))
  s.listen(port, '127.0.0.1', () => s.close(() => done(true)))
})
if (!portFree) die(`port ${port} is busy (something else is listening there). Stop it, or use --port <another>.`)

const devBefore = md5Of(devStore)

// no key of any kind, no database, no internet: empty strings win over .env.local (Next never overrides a variable that is already set)
const offlineEnv = {
  ANTHROPIC_API_KEY: '',
  ELEVENLABS_API_KEY: '',
  SUPABASE_URL: '',
  SUPABASE_SERVICE_ROLE_KEY: '',
  SCENA_STORE: '',
  SCENA_STORE_ACCESS_KEY: '',
  CRON_SECRET: '',
  NEXT_TELEMETRY_DISABLED: '1',
}

const newestSource = (dir) => {
  let newest = 0
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    newest = Math.max(newest, e.isDirectory() ? newestSource(p) : statSync(p).mtimeMs)
  }
  return newest
}
const buildId = join(root, '.next', 'BUILD_ID')
if (!existsSync(buildId) || statSync(buildId).mtimeMs < newestSource(join(root, 'src'))) {
  console.log('plan B: building the app (there is no build, or the sources are newer) ...')
  const b = spawnSync('npx', ['next', 'build'], { cwd: root, stdio: 'inherit', env: { ...process.env, ...offlineEnv, SCENA_PERSIST: '0' } })
  if (b.status !== 0) die('the build failed, see above.', b.status ?? 1)
}

// a fresh copy of the snapshot: the previous run is kept as .plan-b/previous (one generation), the copy is the working data of this run
mkdirSync(planB, { recursive: true })
if (existsSync(runDir)) {
  rmSync(previousDir, { recursive: true, force: true })
  cpSync(runDir, previousDir, { recursive: true })
  rmSync(runDir, { recursive: true, force: true })
}
mkdirSync(runDir, { recursive: true })
if (snapshot !== 'seed') writeFileSync(join(runDir, 'store.json'), snapshotText(snapshotFile(snapshot)))
const refusedLog = join(runDir, 'refused.log')
// the server's own messages go to a file, not to this window: the owner reads this window, and the server says things there (for example about pages it draws on request) that are not for a person
const serverLog = join(runDir, 'server.log')
const logFd = openSync(serverLog, 'a')

const emitterKey = randomBytes(12).toString('hex')
const ingestKey = (key) => createHash('sha256').update(key).digest('hex')
const env = {
  ...process.env,
  ...offlineEnv,
  NODE_ENV: 'production',
  PORT: String(port),
  SCENA_PERSIST: '1',
  SCENA_DATA_DIR: runDir,
  SCENA_PASSWORD: password,
  // throwaway secrets of this run: sessions end when plan B is stopped, nothing else depends on them
  SCENA_SESSION_SECRET: randomBytes(24).toString('hex'),
  SCENA_QUEUE_SECRET: randomBytes(24).toString('hex'),
  SCENA_TEREN_KEY: randomBytes(12).toString('hex'),
  SCENA_EMITTER_KEY: emitterKey,
  SCENA_INGEST_KEYS: JSON.stringify({ 'demo-emitter': ingestKey(emitterKey) }),
  SCENA_ISSUER_KEYS: JSON.stringify({ 'demo-platform': randomBytes(24).toString('hex') }),
  SCENA_OFFLINE_LOG: refusedLog,
  NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import ${pathToFileURL(join(root, 'tools', 'offline-guard.mjs')).href}`.trim(),
}
const server = spawn(process.execPath, [join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(port), '-H', 'localhost'], { cwd: root, env, stdio: ['ignore', logFd, logFd] })

const base = `http://localhost:${port}`
const refusedCount = () => (existsSync(refusedLog) ? readFileSync(refusedLog, 'utf8').split('\n').filter(Boolean).length : 0)
let stopping = false
const stop = (code) => {
  if (stopping) return
  stopping = true
  server.kill('SIGTERM')
  closeSync(logFd)
  const devAfter = md5Of(devStore)
  console.log(`\nplan B: stopped. Outgoing connections refused: ${refusedCount()}. .data/store.json ${devAfter === devBefore ? 'unchanged' : 'CHANGED (this should never happen)'}. The data of this run stays in ${runDir}; keep it with: npm run scena:plan-b -- save <name>`)
  process.exit(code)
}
process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))
server.on('exit', (code) => {
  if (!stopping) die(`the server stopped on its own (code ${code}).`, 1)
})

const deadline = Date.now() + 120_000
for (;;) {
  if (server.exitCode !== null) die('the server did not start.')
  try {
    const r = await fetch(`${base}/parola`, { redirect: 'manual' })
    if (r.status === 200) break
  } catch {
    // not up yet
  }
  if (Date.now() > deadline) {
    server.kill('SIGTERM')
    die('the server did not answer within two minutes.')
  }
  await new Promise((r) => setTimeout(r, 400))
}
console.log('')
console.log(`  PLAN B is up:  ${base}`)
console.log(`  data:          snapshot "${snapshot}", a copy in ${runDir} (not .data/store.json)`)
console.log('  password:      the usual one (app/PAROLA-DEMO.txt)')
console.log('  no internet:   QM answers from its rules, the voice is the browser\'s, there is no model and no database')
console.log(`  server log:    ${serverLog}`)
console.log('  stop:          Ctrl+C in this window')
console.log('')
await new Promise(() => {})
