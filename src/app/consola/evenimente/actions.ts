'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { EVENT_COOKIE, eventIdText, safePath } from '../../../domain/evenimente/active'
import { chooseTemplate, createEvent, finishSetup, mayManageEvents, updateDetails } from '../../../domain/evenimente/events'
import { inviteAllWaiting } from '../../../domain/evenimente/invite-all'
import { eventStore } from '../../../domain/evenimente/scoped'
import { peopleScope } from '../../../domain/oameni/scope'
import { currentAccess } from '../../../lib/session'
import { readStore, withStore } from '../../../twin/request'

const LIST = '/consola/evenimente'
const DAY = 24 * 60 * 60

const text = (f: FormData, k: string, cap = 300): string => {
  const v = f.get(k)
  return typeof v === 'string' ? v.slice(0, cap) : ''
}

const fieldsOf = (f: FormData) => ({ name: text(f, 'name'), starts_on: text(f, 'starts_on', 20), ends_on: text(f, 'ends_on', 20), venue: text(f, 'venue') })

const back = (path: string, codes: string[], fields?: Record<string, string>): never => {
  const q = new URLSearchParams({ e: codes.join(',') })
  for (const [k, v] of Object.entries(fields ?? {})) q.set(k, v)
  return redirect(`${path}${path.includes('?') ? '&' : '?'}${q.toString()}`)
}

/** The session's choice of event: stored in a cookie of the browser, nowhere else. Nothing in the store changes. */
async function select(id: string | null): Promise<void> {
  const jar = await cookies()
  if (id === null) jar.delete(EVENT_COOKIE)
  else jar.set(EVENT_COOKIE, id, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/', maxAge: 30 * DAY })
}

/** Switches to a prepared event (`event=ev1`) or back to the demo event (`event=demo`), then goes to `to`. Only the owner and the organiser may. */
export async function switchEventAction(formData: FormData): Promise<void> {
  const access = await currentAccess()
  if (!mayManageEvents(access)) return redirect('/')
  const wanted = text(formData, 'event', 20)
  const to = safePath(formData.get('to'), LIST)
  if (wanted === 'demo') {
    await select(null)
    return redirect(to === LIST ? LIST : to)
  }
  const id = eventIdText(wanted)
  if (!id || !(await readStore()).evenimente.has(id)) return back(LIST, ['EVENT_NOT_FOUND'])
  await select(id)
  return redirect(to)
}

/** Step 1, a new event: made in preparation, selected, and the wizard goes on to the template. */
export async function createEventAction(formData: FormData): Promise<void> {
  const access = await currentAccess()
  const fields = fieldsOf(formData)
  const made = await withStore((store) => createEvent(store, access, fields, new Date()))
  if (!made.ok) return back(`${LIST}/nou`, made.errors.map((e) => e.code), fields)
  await select(made.value.id)
  return redirect(`${LIST}/${made.value.id}?pas=2`)
}

/** Step 1 again, for an event that exists. */
export async function saveDetailsAction(formData: FormData): Promise<void> {
  const access = await currentAccess()
  const id = eventIdText(text(formData, 'id', 20)) ?? ''
  const fields = fieldsOf(formData)
  const r = await withStore((store) => updateDetails(store, access, id, fields, new Date()))
  if (!r.ok) return back(`${LIST}/${id}?pas=1`, r.errors.map((e) => e.code), fields)
  return redirect(`${LIST}/${id}?pas=2`)
}

/** Step 2: the template. */
export async function chooseTemplateAction(formData: FormData): Promise<void> {
  const access = await currentAccess()
  const id = eventIdText(text(formData, 'id', 20)) ?? ''
  const template = text(formData, 'template', 60)
  const r = await withStore((store) => chooseTemplate(store, access, id, template, new Date()))
  if (!r.ok) return back(`${LIST}/${id}?pas=2`, r.errors.map((e) => e.code))
  return redirect(`${LIST}/${id}?pas=3`)
}

/** Step 4: one invitation for everybody who stands on a post and has none. The answer rides in the address, so a reload shows it again. */
export async function inviteAllAction(formData: FormData): Promise<void> {
  const access = await currentAccess()
  const id = eventIdText(text(formData, 'id', 20)) ?? ''
  const hours = Number(text(formData, 'hours', 4))
  const out = await withStore((real) => {
    if (!mayManageEvents(access)) return null
    const store = eventStore(real, id)
    const now = new Date()
    const scope = store ? peopleScope(store, access, now) : null
    return store && scope ? inviteAllWaiting(store, scope, hours, now) : null
  })
  if (!out) return back(`${LIST}/${id}?pas=4`, [mayManageEvents(access) ? 'EVENT_NOT_FOUND' : 'NOT_ALLOWED'])
  const why = Object.keys(out.reasons)[0]
  return redirect(`${LIST}/${id}?pas=4&sent=${out.sent}&refused=${out.refused}${why ? `&why=${encodeURIComponent(why)}` : ''}`)
}

/** Step 5: the preparation is done. The event stays in preparation. */
export async function finishAction(formData: FormData): Promise<void> {
  const access = await currentAccess()
  const id = eventIdText(text(formData, 'id', 20)) ?? ''
  const r = await withStore((store) => finishSetup(store, access, id, new Date()))
  if (!r.ok) return back(`${LIST}/${id}?pas=5`, r.errors.map((e) => e.code))
  return redirect(`${LIST}/${id}`)
}
