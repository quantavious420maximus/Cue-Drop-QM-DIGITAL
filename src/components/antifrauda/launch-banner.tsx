import { cookies } from 'next/headers'
import { connection } from 'next/server'
import { needsWaitingRoom } from '../../lib/antifrauda'
import { readStore } from '../../twin/request'
import { ButtonLink } from '../ui/button'
import { Card } from '../ui/card'

/** Shown on the shop pages while a launch is on and the visitor has no admission yet. */
export async function LaunchBanner() {
  await connection() // the launch is switched on and off at runtime
  if (!needsWaitingRoom((await readStore()), await cookies(), new Date())) return null
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-6">
      <Card className="border-warn">
        <p className="font-semibold">Lansarea biletelor e în desfășurare</p>
        <p className="mt-1 text-sm text-ink-3">Ca să cumperi, intră întâi în sala de așteptare. Când îți vine rândul, te trimitem aici.</p>
        <div className="mt-3"><ButtonLink href="/lansare">Mergi la sala de așteptare</ButtonLink></div>
      </Card>
    </div>
  )
}
