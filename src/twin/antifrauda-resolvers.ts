import { clearRisk } from '../domain/antifrauda/attempts'
import { getLaunch, startLaunch, stopLaunch } from '../domain/antifrauda/launch'
import { accountNetworks, type AccountNetwork } from '../domain/antifrauda/networks'
import { pickNetworkSummarizer, summarizeNetwork, type NetworkSummarizer } from '../domain/antifrauda/network-writer'
import { admitNext, joinQueue, queueStatus } from '../domain/antifrauda/queue'
import { getRiskRule, getRiskRules, getThresholds, ruleSentence, setRiskRule, setThresholds } from '../domain/antifrauda/rules'
import { SIMULATED_LABEL, simulateLaunch } from '../domain/antifrauda/simulate'
import { launchStats, stoppedAttempts } from '../domain/antifrauda/stats'
import type { QueueStatus, RiskRule } from '../domain/antifrauda/types'
import type { Store } from '../domain/store'
import type { Result } from '../domain/types'

/** Who acts in the demo; there is no login. */
export const DEMO_ORGANISER = 'organizator:demo'

const errorsOf = (r: Result<unknown>) => (r.ok ? [] : r.errors)

const startOfDay = (now: Date) => new Date(`${now.toISOString().slice(0, 10)}T00:00:00.000Z`)

function sinceOf(raw: string | null | undefined, now: Date): Date {
  const parsed = raw ? new Date(raw) : null
  return parsed && !Number.isNaN(parsed.getTime()) ? parsed : startOfDay(now)
}

export function mapRiskRule(r: RiskRule) {
  return { id: r.id, label: r.label, points: r.points, params: Object.entries(r.params).map(([key, value]) => ({ key, value })), sentence: ruleSentence(r) }
}

const mapStatus = (s: QueueStatus) => ({ ...s })

/**
 * Thin resolvers for Anti-fraudă. They never throw for bad input: unknown sessions and ids come back as an empty
 * answer or as user_errors. `summarizer`: undefined picks Claude when ANTHROPIC_API_KEY is set; null never uses one.
 */
export function createAntiFraudaResolvers(store: Store, now: () => Date, summarizer?: NetworkSummarizer | null) {
  const writer = summarizer === undefined ? pickNetworkSummarizer() : (summarizer ?? undefined)
  const launchPayload = (r: Result<unknown>) => ({ launch: getLaunch(store), user_errors: errorsOf(r) })
  return {
    Query: {
      scena_launch: () => getLaunch(store),
      scena_queueStatus: (_: unknown, a: { sessionId: string }) => mapStatus(queueStatus(store, a.sessionId, now())),
      scena_riskRules: () => getRiskRules(store).map(mapRiskRule),
      scena_riskThresholds: () => getThresholds(store),
      scena_networks: () => accountNetworks(store).map((n) => ({ ...n, members: n.members.map((m) => ({ fan_id: 'fan_id' in m ? m.fan_id : null, email: 'email' in m ? m.email : null, label: m.label })) })),
      scena_launchStats: (_: unknown, a: { since?: string | null }) => launchStats(store, sinceOf(a.since, now())),
      scena_stoppedAttempts: (_: unknown, a: { since?: string | null; limit?: number | null }) => stoppedAttempts(store, sinceOf(a.since, now()), a.limit ?? 50),
    },
    Mutation: {
      scena_startLaunch: (_: unknown, a: { admitPerTick?: number | null }) =>
        launchPayload(startLaunch(store, a.admitPerTick === null || a.admitPerTick === undefined ? {} : { admit_per_tick: a.admitPerTick }, DEMO_ORGANISER, now())),
      scena_stopLaunch: () => launchPayload(stopLaunch(store, DEMO_ORGANISER, now())),
      scena_joinQueue: (_: unknown, a: { sessionId: string }) => {
        const id = a.sessionId.trim()
        if (id === '' || id.length > 200) {
          return { status: mapStatus(queueStatus(store, '', now())), user_errors: [{ code: 'BAD_SESSION', message: 'Sesiunea nu are un id valid.' }] }
        }
        return { status: mapStatus(joinQueue(store, id, now())), user_errors: [] }
      },
      scena_admitNext: () => ({ admitted: admitNext(store, now()), launch: getLaunch(store) }),
      scena_setRiskRule: (_: unknown, a: { id: string; points?: number | null; params?: { key: string; value: number }[] | null }) => {
        const params = a.params ? Object.fromEntries(a.params.map((p) => [p.key, p.value])) : undefined
        const r = setRiskRule(store, a.id, { ...(a.points === null || a.points === undefined ? {} : { points: a.points }), ...(params ? { params } : {}) }, DEMO_ORGANISER, now())
        const rule = r.ok ? r.value : getRiskRule(store, a.id)
        return { rule: rule && r.ok ? mapRiskRule(rule) : null, user_errors: errorsOf(r) }
      },
      scena_setThresholds: (_: unknown, a: { verificare: number; coadaLenta: number }) => {
        const r = setThresholds(store, { verificare: a.verificare, coada_lenta: a.coadaLenta }, DEMO_ORGANISER, now())
        return { thresholds: getThresholds(store), user_errors: errorsOf(r) }
      },
      scena_clearRisk: (_: unknown, a: { fanId: string }) => {
        const r = clearRisk(store, a.fanId, DEMO_ORGANISER, now())
        return r.ok ? { fan_id: r.value.id, risk_score: r.value.risk_score, user_errors: [] } : { fan_id: null, risk_score: null, user_errors: r.errors }
      },
      scena_simulateLaunch: (_: unknown, a: { humans: number; bots: number; seed: number }) => {
        const r = simulateLaunch(store, { humans: a.humans, bots: a.bots, seed: a.seed }, now())
        return r.ok ? { simulation: { ...r.value, label: SIMULATED_LABEL }, user_errors: [] } : { simulation: null, user_errors: r.errors }
      },
    },
    scena_Network: {
      summary: (n: AccountNetwork) => summarizeNetwork(n, writer),
    },
  }
}
