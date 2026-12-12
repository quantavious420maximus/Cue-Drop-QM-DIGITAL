'use server'

import { revalidatePath } from 'next/cache'
import { confirmRule, rejectRule } from '../../../domain/juridic/ingest'
import { pickExtractor } from '../../../domain/juridic/claude-extractor'
import { loadLaunchExample } from '../../../domain/lansare/example'
import { prepareLaunchVia, type LaunchInput } from '../../../domain/lansare/prepare'
import { publishLaunch } from '../../../domain/lansare/publish'
import { modelNote, withModelTrace } from '../../../lib/claude'
import { LIMIT_TEXT, takeModelRequest } from '../../../lib/model-limits'
import { callerKey } from '../../../lib/session'
import { translate } from '../../../lib/i18n'
import { trLaunch } from '../../../lib/i18n/glossary-launch'
import { getLang } from '../../../lib/i18n/server'
import { withStore } from '../../../twin/request'

const ORGANISER = 'organizator:demo'
const PATH = '/consola/lansare'

export type PrepareState = { tone: 'ok' | 'error'; message: string } | null

/** „Încarcă exemplul”: the three texts of the invented Festivalul Dealul Verde 2027. */
export async function loadExampleAction(): Promise<LaunchInput> {
  return loadLaunchExample()
}

/** „Pregătește”: the regulation is read for rules with no store held (it may be the model), then the draft is written in a short job. One session may do it 6 times in 10 minutes. */
export async function prepareAction(_prev: PrepareState, formData: FormData): Promise<PrepareState> {
  const lang = await getLang()
  const text = (k: string) => String(formData.get(k) ?? '')
  if (!takeModelRequest('extract', await callerKey())) return { tone: 'error', message: LIMIT_TEXT[lang] }
  const { value: r, trace } = await withModelTrace(() =>
    prepareLaunchVia(
      (job) => withStore(job),
      { organizer: text('organizer'), event: text('event'), store_code: text('store_code'), regulament: text('regulament'), bilete: text('bilete'), produse: text('produse') },
      pickExtractor(),
      new Date(),
    ),
  )
  if (!r.ok) return { tone: 'error', message: r.errors.map((e) => trLaunch(lang, e.message)).join(' ') }
  revalidatePath(PATH)
  revalidatePath('/consola/juridic')
  const d = r.value
  const done = translate(lang, 'ln.f.done', { tickets: d.products.length, products: d.benefits.length, rules: d.rule_ids.length })
  return { tone: 'ok', message: trace.failed ? `${done} ${modelNote(lang, trace.failed)}` : done }
}

export async function confirmRuleAction(formData: FormData): Promise<void> {
  return withStore(async (store) => {
    confirmRule(store, String(formData.get('id') ?? ''), ORGANISER, new Date())
    revalidatePath(PATH)
    revalidatePath('/consola/juridic')
  })
}

export async function rejectRuleAction(formData: FormData): Promise<void> {
  return withStore(async (store) => {
    rejectRule(store, String(formData.get('id') ?? ''), ORGANISER, new Date())
    revalidatePath(PATH)
    revalidatePath('/consola/juridic')
  })
}

export async function publishAction(formData: FormData): Promise<void> {
  return withStore(async (store) => {
    publishLaunch(store, String(formData.get('id') ?? ''), ORGANISER, new Date())
    revalidatePath(PATH)
    revalidatePath('/magazin')
  })
}
