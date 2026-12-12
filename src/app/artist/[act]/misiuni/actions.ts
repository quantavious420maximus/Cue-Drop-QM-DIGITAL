'use server'

import { revalidatePath } from 'next/cache'
import { proposerOf } from '../../../../domain/frontrow/actor'
import { proposeMission } from '../../../../domain/frontrow/missions'
import { artistBySlug } from '../../../../domain/frontrow/queries'
import { mutateState } from '../../../../domain/frontrow/store'
import type { FormState } from '../../../../lib/frontrow/form-state'
import { missionInput } from '../../../../lib/frontrow/mission-input'
import { withFrontrow } from '../../../../lib/frontrow/runtime'
import { currentAccess, refuseUnless } from '../../../../lib/session'

const errors = (...codes: string[]): FormState => ({ codes })

/**
 * The artist asks for a mission for their own act. The act is the one in the artist session (Scena's own signed link), never a field of
 * the form, so an artist cannot propose for another act. The mission waits for the organiser to open it.
 */
export async function proposeMissionAction(_prev: FormState, fd: FormData): Promise<FormState> {
  if (await refuseUnless('artist')) return errors('not_allowed')
  const access = await currentAccess()
  const input = missionInput(fd)
  if ('codes' in input) return errors(...input.codes)
  const r = await withFrontrow((store) =>
    mutateState(store, (s) => {
      const actor = proposerOf(access, access?.kind === 'role' ? artistBySlug(s, access.claim.sub) : undefined)
      return actor.ok ? proposeMission(s, input, actor.value, new Date()) : actor
    }),
  )
  if (!r.ok) return errors(...r.errors.map((e) => e.code))
  revalidatePath('/artist/[act]/misiuni', 'page')
  revalidatePath('/consola/frontrow')
  return { ok: true, notice: 'fr.art.proposed' }
}
