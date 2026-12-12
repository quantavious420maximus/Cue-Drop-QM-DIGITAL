#!/usr/bin/env node
// The answering end of the session bridge of „Mesajul artistului”. Plain Node, no dependencies.
//
//   node scripts/punte-trimite.mjs <id> <script-file>
//
// Sends the words written for one waiting clip (the text of <script-file>, as it is) to POST /api/punte/mesaj/<id>, then prints the status code and
// the body of the answer. Exit code 0 only when the app took the script (2xx); 1 for any other answer or when the app cannot be reached; 2 when the
// command itself is wrong (arguments, the script file, the key file).
// 422 means the script broke a limit (the body says which) and the clip still waits: correct it and send again before the deadline.
// 409 means the clip no longer waits (a script was already taken, or the deadline passed and the approved text was used).
//
// Where: SCENA_BRIDGE_URL (default https://scena-demo.vercel.app). The key: the file .secrets/SCENA_BRIDGE_KEY. It is never printed.
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = new URL('..', import.meta.url).pathname
const base = (process.env.SCENA_BRIDGE_URL || 'https://scena-demo.vercel.app').replace(/\/+$/, '')
const keyFile = join(root, '.secrets', 'SCENA_BRIDGE_KEY')
const [id, file] = process.argv.slice(2)

if (!id || !file || process.argv.length > 4) {
  console.error('folosire: node scripts/punte-trimite.mjs <id> <script-file>')
  process.exit(2)
}
if (!/^[0-9a-f-]{36}$/i.test(id)) {
  console.error('punte: id-ul nu are forma unui id de clip.')
  process.exit(2)
}
if (!existsSync(file)) {
  console.error(`punte: fișierul cu scriptul nu există: ${file}`)
  process.exit(2)
}
if (!existsSync(keyFile)) {
  console.error('punte: lipsește fișierul .secrets/SCENA_BRIDGE_KEY (aceeași valoare ca SCENA_BRIDGE_KEY din aplicație).')
  process.exit(2)
}
const key = readFileSync(keyFile, 'utf8').trim()
if (key === '') {
  console.error('punte: fișierul .secrets/SCENA_BRIDGE_KEY este gol.')
  process.exit(2)
}
const script = readFileSync(file, 'utf8')

let res
try {
  res = await fetch(`${base}/api/punte/mesaj/${encodeURIComponent(id)}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ script }),
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(30_000),
  })
} catch {
  console.error(`punte: aplicația nu răspunde la ${base}.`)
  process.exit(1)
}
console.log(res.status)
console.log(await res.text())
process.exit(res.ok ? 0 : 1)
