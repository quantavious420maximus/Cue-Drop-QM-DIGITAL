import { withStore } from '../twin/request'
import { createHeygen, type HeygenEnv } from './heygen'
import type { MesajDeps } from './mesaj-artist-server'

/** The real dependencies of „Mesajul artistului”: the environment, the clock, the store and the HeyGen client. The tests build their own, with a fake client. */
export function mesajDeps(): MesajDeps {
  const env = process.env as HeygenEnv
  return { env, now: () => new Date(), run: (job) => withStore(job), heygen: createHeygen(env) }
}
