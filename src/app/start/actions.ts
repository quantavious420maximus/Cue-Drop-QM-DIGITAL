'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { START_COOKIE, START_FIRST } from '../../lib/start'

const YEAR = 60 * 60 * 24 * 365

/** „Show this page first after signing in”: a cookie of this browser, nothing on the server. Turning it off removes the cookie (the Orbit introduction opens first again). */
export async function setStartSkipAction(formData: FormData): Promise<void> {
  const jar = await cookies()
  if (formData.get('first') === 'da') jar.set(START_COOKIE, START_FIRST, { httpOnly: true, sameSite: 'lax', path: '/', maxAge: YEAR })
  else jar.delete(START_COOKIE)
  revalidatePath('/start')
}
