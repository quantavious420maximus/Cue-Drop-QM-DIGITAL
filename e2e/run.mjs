// `npm run e2e`: starts its OWN production server of this app on a free port, with a throwaway in-memory store
// (SCENA_PERSIST=0), no Supabase and no paid keys, runs the Playwright suite against it and stops only the server it started.
// It does that twice, one server after the other. The first runs every spec but the session bridge's, with no HeyGen key and no bridge key
// (SCENA_BRIDGE_KEY=''). The second runs only `33-punte-mesaj.spec.ts`, `35-telecomanda-artist.spec.ts` and `40-telecomanda-selfie.spec.ts`, on a fresh server that has a throwaway bridge key and a stand-in for HeyGen
// inside its own process (e2e/fake-heygen.mjs): still no real key anywhere, and no call leaves the machine.
// A throwaway password is generated for each test run and handed on through the environment; it is never printed or written.
import { spawn, spawnSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = new URL('..', import.meta.url).pathname
const storeFile = join(root, '.data', 'store.json')
const md5 = () => (existsSync(storeFile) ? createHash('md5').update(readFileSync(storeFile)).digest('hex') : 'absent')

const password = randomBytes(24).toString('hex')
const ingestKey = `e2e-${randomBytes(12).toString('hex')}`
const ingestHash = createHash('sha256').update(ingestKey).digest('hex')
// a throwaway session secret of this run only: the access-matrix spec signs role cookies with it. It has nothing to do with the real one.
const sessionSecret = randomBytes(24).toString('hex')
// the phone page's "Sunt la post" sends a check-in as producer `teren` with a server-side key: a throwaway one, registered below
const terenKey = randomBytes(12).toString('hex')
const terenHash = createHash('sha256').update(terenKey).digest('hex')
// the demo emitter signs its own batches (the /regie tick), and the platform's producer `ticketing` gets the e2e key, so the Integrare journey can run the whole road: a throwaway key of this run
const emitterKey = randomBytes(12).toString('hex')
const emitterHash = createHash('sha256').update(emitterKey).digest('hex')
// the stand-in shop signs the hand-off of a customer into Scena with its own issuer key (`demo-platform`): a throwaway one of this run, never written anywhere
const issuerKey = randomBytes(24).toString('hex')
// the session bridge of „Mesajul artistului”: a throwaway key of this run, given only to the second server and to its one spec
const bridgeKey = `e2e-punte-${randomBytes(16).toString('hex')}`
// the specs of the second server: the bridge's own, the pitch remote's walk through the artist's message and the selfie with the clip made ahead (they need a clip to be generated, so they need the stand-in for HeyGen)
const BRIDGE_SPECS = ['33-punte-mesaj', '35-telecomanda-artist', '40-telecomanda-selfie']
const isBridgeSpec = (f) => BRIDGE_SPECS.some((name) => f.includes(name))

const freePort = () =>
  new Promise((resolve, reject) => {
    const s = createServer()
    s.once('error', reject)
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address()
      s.close(() => resolve(port))
    })
  })

const newestSource = (dir) => {
  let newest = 0
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    newest = Math.max(newest, e.isDirectory() ? newestSource(p) : statSync(p).mtimeMs)
  }
  return newest
}

const before = md5()
console.log(`e2e: .data/store.json md5 before: ${before}`)

const buildId = join(root, '.next', 'BUILD_ID')
const stale = !existsSync(buildId) || statSync(buildId).mtimeMs < newestSource(join(root, 'src'))
if (stale || process.env.E2E_REBUILD === '1') {
  console.log('e2e: building the app (the build is missing or older than src/) ...')
  // the build prerenders pages, which reads the store: it must not write app/.data/store.json, whatever the shell that started the run has set
  const b = spawnSync('npx', ['next', 'build'], { cwd: root, stdio: 'inherit', env: { ...process.env, SCENA_PERSIST: '0' } })
  if (b.status !== 0) process.exit(b.status ?? 1)
}

/** The environment of a server of the suite. An empty string beats .env.local: Next never overrides a variable that is already set. */
const serverEnvFor = (port, more) => ({
  ...process.env,
  NODE_ENV: 'production',
  PORT: String(port),
  SCENA_PERSIST: '0',
  SCENA_STORE: '',
  SUPABASE_URL: '',
  SUPABASE_SERVICE_ROLE_KEY: '',
  SCENA_STORE_ACCESS_KEY: '',
  ANTHROPIC_API_KEY: '',
  ELEVENLABS_API_KEY: '',
  // the video service of „Mesajul artistului” is never reached from a test run: no key, no voice, the default cap
  HEYGEN_API_KEY: '',
  HEYGEN_VOICE_ID: '',
  HEYGEN_DAILY_CAP: '',
  // RunPod is never reached from a test run: no GPU can be listed, started or billed
  RUNPOD_API_KEY: '',
  CREATIE_POD_KEY: '',
  HF_TOKEN: '',
  // and the session bridge is off: its two routes answer 404
  SCENA_BRIDGE_KEY: '',
  CRON_SECRET: '',
  SCENA_PASSWORD: password,
  SCENA_SESSION_SECRET: sessionSecret,
  SCENA_QUEUE_SECRET: randomBytes(24).toString('hex'),
  SCENA_TEREN_KEY: terenKey,
  SCENA_EMITTER_KEY: emitterKey,
  SCENA_INGEST_KEYS: JSON.stringify({ porti: ingestHash, cashless: ingestHash, ticketing: ingestHash, teren: terenHash, 'demo-emitter': emitterHash }),
  SCENA_ISSUER_KEYS: JSON.stringify({ 'demo-platform': issuerKey }),
  NEXT_TELEMETRY_DISABLED: '1',
  ...more,
})

mkdirSync(join(root, 'e2e-results'), { recursive: true })
/** The server that is up right now, so a signal stops it whichever phase is running. */
let stopCurrent = () => {}
process.on('SIGINT', () => {
  stopCurrent()
  process.exit(130)
})
process.on('SIGTERM', () => {
  stopCurrent()
  process.exit(143)
})

/**
 * One phase: its own server on its own free port and its own empty in-memory store, the Playwright run against it, and the server stopped again.
 * Returns Playwright's exit code (1 when the server did not come up).
 */
async function phase({ label, log, serverEnv, playwrightArgs, playwrightEnv, serve }) {
  const port = await freePort()
  const base = `http://localhost:${port}`
  // The server writes straight into a file (not a pipe): this script blocks while Playwright runs, and a pipe nobody reads fills up and freezes the server.
  const logPath = join(root, 'e2e-results', log)
  const logFd = openSync(logPath, 'w')
  const server = spawn(process.execPath, [join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'start', '-p', String(port), '-H', 'localhost'], { cwd: root, env: serverEnvFor(port, serverEnv), stdio: ['ignore', logFd, logFd] })
  const serverLog = () => (existsSync(logPath) ? readFileSync(logPath, 'utf8').slice(-2000) : '')
  let stopped = false
  const stop = () => {
    if (stopped) return
    stopped = true
    server.kill('SIGTERM')
  }
  stopCurrent = stop
  try {
    const deadline = Date.now() + 120_000
    for (;;) {
      if (server.exitCode !== null) throw new Error(`server exited early:\n${serverLog()}`)
      try {
        const r = await fetch(`${base}/parola`, { redirect: 'manual' })
        if (r.status === 200) break
      } catch {
        // not up yet
      }
      if (Date.now() > deadline) throw new Error(`server did not start:\n${serverLog()}`)
      await new Promise((r) => setTimeout(r, 500))
    }
    console.log(`e2e: own server up at ${base} (${label})`)
    if (serve) {
      // for exploring by hand: keep the server up until it is stopped
      // the throwaway keys of this run, for a hand-started `npx playwright test` against it (e2e-results/ is git-ignored)
      writeFileSync(join(root, 'e2e-results', 'serve.env'), `E2E_BASE_URL=${base}\nE2E_INGEST_KEY=${ingestKey}\nE2E_SESSION_SECRET=${sessionSecret}\n`, { mode: 0o600 })
      console.log('e2e: serve-only mode, waiting for SIGTERM')
      await new Promise(() => {})
    }
    const pw = spawnSync('npx', ['playwright', 'test', ...playwrightArgs], {
      cwd: root,
      stdio: 'inherit',
      env: { ...process.env, E2E_BASE_URL: base, E2E_PASSWORD: password, E2E_INGEST_KEY: ingestKey, E2E_SESSION_SECRET: sessionSecret, ...playwrightEnv },
    })
    return pw.status ?? 1
  } catch (e) {
    console.error(String(e))
    return 1
  } finally {
    stop()
    closeSync(logFd)
  }
}

// `npm run e2e -- <files or flags>`: a file of the bridge goes to the second server, every other file to the first, a flag to both
const args = process.argv.slice(2)
const files = args.filter((a) => !a.startsWith('-'))
const flags = args.filter((a) => a.startsWith('-'))
const mainFiles = files.filter((f) => !isBridgeSpec(f))
const bridgeFiles = files.filter(isBridgeSpec)
const runMain = files.length === 0 || mainFiles.length > 0
const runBridge = process.env.E2E_SERVE !== '1' && (files.length === 0 || bridgeFiles.length > 0)

let code = 0
try {
  if (runMain) {
    code = await phase({ label: 'in-memory store, no Supabase, no Anthropic/ElevenLabs/HeyGen key, the session bridge off', log: 'server.log', serverEnv: {}, playwrightArgs: [...mainFiles, ...flags], playwrightEnv: {}, serve: process.env.E2E_SERVE === '1' })
  }
  if (runBridge) {
    const bridgeCode = await phase({
      label: 'the session bridge: in-memory store, a throwaway bridge key, HeyGen answered by a stand-in inside the server',
      log: 'server-punte.log',
      serverEnv: {
        SCENA_BRIDGE_KEY: bridgeKey,
        // made-up words, so the app counts the video service as connected; the stand-in answers every call before it could leave the process
        HEYGEN_API_KEY: 'e2e-not-a-real-key',
        HEYGEN_VOICE_ID: 'e2e-voice',
        NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import=${pathToFileURL(join(root, 'e2e', 'fake-heygen.mjs')).href}`.trim(),
      },
      playwrightArgs: [...bridgeFiles, ...flags],
      playwrightEnv: { E2E_PUNTE: '1', E2E_BRIDGE_KEY: bridgeKey },
      serve: false,
    })
    code = code || bridgeCode
  }
} finally {
  const after = md5()
  console.log(`e2e: .data/store.json md5 after: ${after} (${after === before ? 'unchanged' : 'CHANGED'})`)
}
process.exit(code)
