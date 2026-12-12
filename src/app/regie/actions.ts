'use server'

import { revalidatePath } from 'next/cache'
import { nextStep, startScenario, stopScenario } from '../../domain/scenarii/engine'
import { setQmLang, setSwitch } from '../../domain/ops/switches'
import { isSwitchId } from '../../domain/ops/types'
import { translate } from '../../lib/i18n'
import { getLang } from '../../lib/i18n/server'
import { refuseUnless, refuseUnlessOwner } from '../../lib/session'
import { withStore } from '../../twin/request'

export type RegieState = { error: string } | { done: string } | null

const refresh = () => {
  revalidatePath('/regie')
  revalidatePath('/consola')
}

/** „Pornește automat” and „Pornește pas cu pas”: the organiser (or the owner) only. */
export async function startScenarioAction(_prev: RegieState, formData: FormData): Promise<RegieState> {
  const refused = await refuseUnless('organizator')
  if (refused) return refused
  const id = String(formData.get('id') ?? '')
  const mode = formData.get('mode') === 'manual' ? 'manual' : 'automat'
  return withStore((store) => {
    const r = startScenario(store, id, mode, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    refresh()
    return { done: mode === 'manual' ? 'Pornit pas cu pas. Apasă „Pasul următor”.' : 'Pornit. Pașii se fac singuri, pe măsură ce trece timpul.' }
  })
}

export async function nextStepAction(): Promise<RegieState> {
  const refused = await refuseUnless('organizator')
  if (refused) return refused
  return withStore(async (store) => {
    const r = await nextStep(store, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    refresh()
    return { done: `Pasul ${r.value.done_steps} s-a făcut.` }
  })
}

export async function stopScenarioAction(): Promise<RegieState> {
  const refused = await refuseUnless('organizator')
  if (refused) return refused
  return withStore((store) => {
    const r = stopScenario(store, new Date())
    if (!r.ok) return { error: r.errors[0].message }
    refresh()
    return { done: 'Scenariul s-a oprit. Ce a făcut până acum rămâne în date.' }
  })
}

export type SwitchState = { error: string } | { done: string; on: boolean } | null

/** Turns one of the emergency switches on or off. The owner (the password session) only: an organiser's code, shown on a projector, must not be able to. Journalled. */
export async function setSwitchAction(id: string, on: boolean): Promise<SwitchState> {
  const lang = await getLang()
  if (await refuseUnlessOwner()) return { error: translate(lang, 'ops.sw.refused') }
  if (!isSwitchId(id)) return { error: translate(lang, 'ops.sw.failed') }
  const r = await withStore((store) => setSwitch(store, id, on, 'owner', new Date()))
  if (!r.ok) return { error: translate(lang, 'ops.sw.failed') }
  refresh()
  revalidatePath('/regie/stare')
  return { done: translate(lang, r.value.on ? 'ops.sw.done.on' : 'ops.sw.done.off'), on: r.value.on }
}

/** „QM vorbește: English / Română”. The owner only; journalled. */
export async function setQmLangAction(value: string): Promise<{ error: string } | { done: string; value: string }> {
  const lang = await getLang()
  if (await refuseUnlessOwner()) return { error: translate(lang, 'ops.sw.refused') }
  const r = await withStore((store) => setQmLang(store, value, 'owner', new Date()))
  if (!r.ok) return { error: translate(lang, 'ops.qmlang.failed') }
  revalidatePath('/regie/stare')
  return { done: translate(lang, 'ops.qmlang.done'), value: r.value }
}
