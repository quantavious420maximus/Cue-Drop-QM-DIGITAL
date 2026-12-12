'use server'

import { revalidatePath } from 'next/cache'
import { clearRisk } from '../../../domain/antifrauda/attempts'
import { startLaunch, stopLaunch } from '../../../domain/antifrauda/launch'
import { admitNext } from '../../../domain/antifrauda/queue'
import { getRiskRule, setRiskRule, setThresholds } from '../../../domain/antifrauda/rules'
import { SIMULATED_LABEL, simulateLaunch } from '../../../domain/antifrauda/simulate'
import { DEMO_ORGANISER } from '../../../twin/antifrauda-resolvers'
import { withStore } from '../../../twin/request'

export type FormState = { tone: 'ok' | 'error'; message: string } | null

const refresh = () => {
  revalidatePath('/consola/anti-frauda')
  revalidatePath('/', 'layout')
}

const num = (v: FormDataEntryValue | null): number => (v === null || String(v).trim() === '' ? Number.NaN : Number(v))
const errors = (e: { message: string }[]) => e.map((x) => x.message).join(' ')

export async function startLaunchAction(_prev: FormState, form: FormData): Promise<FormState> {
  return withStore(async (store) => {
    const r = startLaunch(store, { admit_per_tick: num(form.get('admit_per_tick')) }, DEMO_ORGANISER, new Date())
    if (!r.ok) return { tone: 'error', message: errors(r.errors) }
    refresh()
    return { tone: 'ok', message: `Lansarea e pornită. Intră ${r.value.admit_per_tick} persoane la fiecare 3 secunde, plus una din coada lentă la al treilea ritm.` }
  })
}

/** Plain form actions: they answer by refreshing the page. */
export async function stopLaunchAction(): Promise<void> {
  return withStore(async (store) => {
    stopLaunch(store, DEMO_ORGANISER, new Date())
    refresh()
  })
}

export async function admitNowAction(): Promise<void> {
  return withStore(async (store) => {
    admitNext(store, new Date())
    refresh()
  })
}

export async function clearRiskAction(fanId: string): Promise<void> {
  return withStore(async (store) => {
    clearRisk(store, fanId, DEMO_ORGANISER, new Date())
    refresh()
  })
}

/** One rule: `id`, `points` and one `param_<name>` per number the rule has. */
export async function saveRuleAction(_prev: FormState, form: FormData): Promise<FormState> {
  return withStore(async (store) => {
    const id = String(form.get('id') ?? '')
    const rule = getRiskRule(store, id)
    if (!rule) return { tone: 'error', message: 'Regula nu există.' }
    const params: Record<string, number> = {}
    for (const key of Object.keys(rule.params)) params[key] = num(form.get(`param_${key}`))
    const r = setRiskRule(store, id, { points: num(form.get('points')), params }, DEMO_ORGANISER, new Date())
    if (!r.ok) return { tone: 'error', message: errors(r.errors) }
    refresh()
    return { tone: 'ok', message: 'Regula e salvată.' }
  })
}

export async function saveThresholdsAction(_prev: FormState, form: FormData): Promise<FormState> {
  return withStore(async (store) => {
    const r = setThresholds(store, { verificare: num(form.get('verificare')), coada_lenta: num(form.get('coada_lenta')) }, DEMO_ORGANISER, new Date())
    if (!r.ok) return { tone: 'error', message: errors(r.errors) }
    refresh()
    return { tone: 'ok', message: 'Pragurile sunt salvate.' }
  })
}

export async function simulateAction(_prev: FormState, form: FormData): Promise<FormState> {
  return withStore(async (store) => {
    const r = simulateLaunch(store, { humans: num(form.get('humans')), bots: num(form.get('bots')), seed: num(form.get('seed')) }, new Date())
    if (!r.ok) return { tone: 'error', message: errors(r.errors) }
    refresh()
    const s = r.value
    const stopped = s.by_decision.verificare + s.by_decision.coada_lenta
    return { tone: 'ok', message: `${SIMULATED_LABEL}: ${s.attempts} încercări, ${s.orders} comenzi plasate, ${stopped} oprite. Scor mediu: oameni ${s.average_score.humans}, boți ${s.average_score.bots}.` }
  })
}
