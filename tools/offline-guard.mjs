// Loaded into the plan B server with `node --import` (see tools/plan-b.mjs). The laptop's plan B must work with no internet and must not
// reach anything that is not this laptop: every outgoing connection to another machine is refused here, and written to SCENA_OFFLINE_LOG.
// It changes nothing in the app. If a part of the app ever tried to call out (a model, a voice, a database), this is where it would be seen.
import fs from 'node:fs'
import net from 'node:net'

const logFile = process.env.SCENA_OFFLINE_LOG || ''
const LOCAL = new Set(['localhost', '127.0.0.1', '::1', '0.0.0.0', '::', ''])

const isLocal = (host) => LOCAL.has(String(host ?? '').toLowerCase()) || String(host).toLowerCase().endsWith('.localhost')

/** The host of the arguments of `socket.connect`: (options), (port, host), (path). A path is a local socket. */
function hostOf(args) {
  const first = args[0]
  if (first && typeof first === 'object' && !Array.isArray(first)) return first.path ? '' : first.host
  if (typeof first === 'string' && Number.isNaN(Number(first))) return ''
  return typeof args[1] === 'string' ? args[1] : ''
}

const original = net.Socket.prototype.connect
net.Socket.prototype.connect = function guarded(...args) {
  const host = hostOf(args)
  if (isLocal(host)) return original.apply(this, args)
  if (logFile) {
    try {
      fs.appendFileSync(logFile, `${new Date().toISOString()} refused ${host}\n`)
    } catch {
      // the log is a courtesy
    }
  }
  const error = new Error(`plan B: no outgoing connection to ${host} (the laptop is offline on purpose)`)
  process.nextTick(() => this.destroy(error))
  return this
}
