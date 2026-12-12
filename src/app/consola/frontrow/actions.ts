'use server'

import { revalidatePath } from 'next/cache'
import { setTicketOnly } from '../../../domain/frontrow/rewards'
import { decideRequestInStore } from '../../../domain/frontrow/accreditation'
import { organiserActor } from '../../../domain/frontrow/actor'
import { may } from '../../../domain/frontrow/access'
import { grantWeeklyBonus } from '../../../domain/frontrow/leaderboard'
import { addFeedPost } from '../../../domain/frontrow/feed'
import { closeMission, createMission, reviewMission } from '../../../domain/frontrow/missions'
import { decideSubmission, syncViews } from '../../../domain/frontrow/submissions'
import { mutateState } from '../../../domain/frontrow/store'
import type { FormState } from '../../../lib/frontrow/form-state'
import { missionInput, text } from '../../../lib/frontrow/mission-input'
import { withFrontrow } from '../../../lib/frontrow/runtime'
import { currentAccess, refuseUnless } from '../../../lib/session'

const errors = (...codes: string[]): FormState => ({ codes })
const refresh = () => {
  revalidatePath('/consola/frontrow')
  revalidatePath('/frontrow', 'layout')
  revalidatePath('/artist/[act]/misiuni', 'page')
  revalidatePath('/consola/acreditari')
}

/** Everything the organiser does in Frontrow starts here: the role organizator (or the owner), and then the same `may` of the domain. */
async function organiser() {
  if (await refuseUnless('organizator')) return null
  return organiserActor(await currentAccess())
}

export async function createMissionAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const actor = await organiser()
  if (!actor) return errors('not_allowed')
  const input = missionInput(fd)
  if ('codes' in input) return errors(...input.codes)
  const r = await withFrontrow((store) => mutateState(store, (s) => createMission(s, { ...input, artistId: text(fd, 'artist') }, actor, new Date())))
  if (!r.ok) return errors(...r.errors.map((e) => e.code))
  refresh()
  return { ok: true, notice: 'fr.org.created' }
}

export async function closeMissionAction(fd: FormData): Promise<void> {
  const actor = await organiser()
  if (!actor) return
  await withFrontrow((store) => mutateState(store, (s) => closeMission(s, text(fd, 'mission'), actor, new Date())))
  refresh()
}

export async function reviewMissionAction(fd: FormData): Promise<void> {
  const actor = await organiser()
  if (!actor) return
  const decision = text(fd, 'decision') === 'approve' ? 'approve' : 'decline'
  await withFrontrow((store) => mutateState(store, (s) => reviewMission(s, text(fd, 'mission'), decision, actor, new Date())))
  refresh()
}

export async function decideAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const actor = await organiser()
  if (!actor) return errors('not_allowed')
  const approve = text(fd, 'decision') === 'approve'
  const r = await withFrontrow((store) => mutateState(store, (s) => decideSubmission(s, text(fd, 'submission'), approve ? { kind: 'approve' } : { kind: 'reject', reason: text(fd, 'reason') }, actor, new Date())))
  if (!r.ok) return errors(...r.errors.map((e) => e.code))
  refresh()
  return { ok: true, notice: approve ? 'fr.org.approved' : 'fr.org.rejected' }
}

export async function syncViewsAction(_prev: FormState, _fd: FormData): Promise<FormState> {
  const actor = await organiser()
  if (!actor || !may(actor, 'views.sync')) return errors('not_allowed')
  const r = await withFrontrow((store) => mutateState(store, (s) => syncViews(s, actor, new Date())))
  if (!r.ok) return errors(...r.errors.map((e) => e.code))
  refresh()
  return { ok: true, notice: 'fr.org.synced', n: r.value.pointsAdded }
}

/** Approves a reward request (the held points leave the account) or refuses it with a reason (they stay and the unit goes back on the shelf). */
export async function decideRequestAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const actor = await organiser()
  if (!actor) return errors('not_allowed')
  const approve = text(fd, 'decision') === 'approve'
  const r = await withFrontrow((store) => decideRequestInStore(store, text(fd, 'request'), approve ? { kind: 'approve' } : { kind: 'refuse', reason: text(fd, 'reason') }, actor, new Date()))
  if (!r.ok) return errors(...r.errors.map((e) => e.code))
  refresh()
  return { ok: true, notice: approve ? 'fr.org.rewards.approved' : 'fr.org.rewards.refused' }
}

/** "Acordă bonusul": the end-of-week bonus of one artist, once per artist and week. Asking again adds nothing and says so. */
export async function grantBonusAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const actor = await organiser()
  if (!actor) return errors('not_allowed')
  const r = await withFrontrow((store) => mutateState(store, (s) => grantWeeklyBonus(s, text(fd, 'artist'), text(fd, 'week'), actor, new Date())))
  if (!r.ok) return errors(...r.errors.map((e) => e.code))
  refresh()
  return r.value.alreadyGranted ? { ok: true, notice: 'fr.org.bonus.already' } : { ok: true, notice: 'fr.org.bonus.granted', n: r.value.lines.length }
}

/** „Doar pentru posesori de bilet” on one reward, on or off. Nothing else about the reward changes (a request already waiting stays). */
export async function setTicketOnlyAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const actor = await organiser()
  if (!actor) return errors('not_allowed')
  const on = text(fd, 'on') === 'on'
  const r = await withFrontrow((store) => mutateState(store, (s) => setTicketOnly(s, text(fd, 'reward'), on, actor)))
  if (!r.ok) return errors(...r.errors.map((e) => e.code))
  refresh()
  return { ok: true, notice: on ? 'fr.org.ticketOnly.setOn' : 'fr.org.ticketOnly.setOff' }
}

/** The organiser adds a post of an artist to the feed: a link (https, on TikTok, Instagram or YouTube only), the artist and a short text. The network comes from the address. */
export async function addFeedPostAction(_prev: FormState, fd: FormData): Promise<FormState> {
  const actor = await organiser()
  if (!actor) return errors('not_allowed')
  const r = await withFrontrow((store) => mutateState(store, (s) => addFeedPost(s, { artistId: text(fd, 'artist'), url: text(fd, 'url'), caption: text(fd, 'caption') }, actor, new Date())))
  if (!r.ok) return errors(...r.errors.map((e) => e.code))
  refresh()
  return { ok: true, notice: 'fr.org.feed.added' }
}
