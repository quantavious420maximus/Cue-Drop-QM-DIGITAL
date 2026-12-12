import { authorizeLive, OWNER, type Access } from '../domain/acces/access'
import { liveSince } from '../domain/live/since'
import { advanceScenarios } from '../domain/scenarii/engine'
import { settleHardEvening } from '../domain/scenarii/seara-grea'
import type { Store } from '../domain/store'

/** What the GraphQL route passes to every resolver. Without it (a test talking to Yoga directly) the caller is the owner. */
export interface TwinContext {
  access?: Access | null
}

export const accessOf = (ctx: TwinContext | undefined): Access | null => (ctx && 'access' in ctx ? (ctx.access ?? null) : OWNER)

/** The poll every open screen makes. The session decides the role and the subject, the arguments are only hints that must match. It reads the journal and writes only when a scenario step is due. */
export function createLiveResolvers(store: Store, now: () => Date) {
  return {
    Query: {
      scena_live: async (_: unknown, a: { since: number; role: string; subject?: string | null }, ctx?: TwinContext) => {
        const verdict = authorizeLive(store, accessOf(ctx), a.role, a.subject ?? undefined)
        if (!verdict.ok) return { seq: 0, events: [], changed: false, error: verdict.message }
        // any open screen keeps a running scenario moving; nothing is written when no step is due
        await advanceScenarios(store, now())
        // the prepared hard evening closes its loops when the people sent have arrived; nothing is written before that
        settleHardEvening(store, now())
        return { ...liveSince(store, a.since, verdict.role, verdict.subject), error: null }
      },
    },
  }
}
