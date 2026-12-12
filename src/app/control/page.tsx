import { connection } from 'next/server'
import { Suspense } from 'react'
import { ControlLoading, ControlRoom } from '../../components/control/control-room'
import { postIdOf } from '../../domain/acces/token'
import { rootOf } from '../../domain/control/explorer'
import { isAll, scopeForAccess, scopeOf, type Scope } from '../../domain/control/scope'
import { controlClock } from '../../domain/control/state'
import { resolveLevel, zoneByParam, zoneParamOf } from '../../domain/control/zone-level'
import { controlView } from '../../domain/control/view'
import { LAYOUTS } from '../../domain/structura/layouts'
import { mapData } from '../../domain/structura/map-data'
import { currentAccess, requireView } from '../../lib/session'
import { SCREEN_FULL, SCREEN_PARAM } from '../../components/control/map-screen'
import { staffStrip } from '../../domain/porti/staff'
import { getEventSink } from '../../twin/ingest-context'
import { activeOf } from '../../twin/active'
import { readStore } from '../../twin/request'
import { INCIDENT_OPEN, INCIDENT_PARAM } from '../../domain/prezentare/steps'
import { pageTitle } from '../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Event Control')
}

const one = (v: string | string[] | undefined): string | null => (typeof v === 'string' && v !== '' ? v : null)

async function Content({ searchParams }: { searchParams: PageProps<'/control'>['searchParams'] }) {
  await connection() // the numbers follow the clock
  const store = await readStore()
  await requireView(store, { page: 'control' })
  const access = await currentAccess()
  const params = await searchParams
  let scope = scopeForAccess(store, access, new Date()) as Scope
  let post: string | null = access?.kind === 'role' ? postIdOf(access.claim) : null
  // the owner may look at the screen as one post sees it (the director's wall does): that only narrows what is shown, never widens it
  const as = one(params.ca)
  if (access?.kind === 'owner' && as) {
    const narrowed = scopeOf(store, as)
    if (narrowed) {
      scope = narrowed
      post = as
    }
  }
  // the address carries the level: `?zona=<zone>&loc=<place>` (`?punct=` is the older name of `loc`); a name the session may not open, or does not exist, falls back to the level it may
  const legacy = one(params.punct)
  const ask = { zona: one(params.zona) ?? (legacy && zoneByParam(store, legacy) ? legacy : null), loc: one(params.loc) ?? (legacy && !zoneByParam(store, legacy) ? legacy : null) }
  const found = resolveLevel(store, scope, ask)
  const zone = found.zone ? zoneParamOf(found.zone) : null
  const real = new Date()
  const ctl = controlClock(store, real)
  const base = controlView(store, real, scope, post, zone)
  // the accredited staff are the organiser's to see, as one strip apart from the public figures
  const view = isAll(scope) ? { ...base, staff: await staffStrip(store, getEventSink(), real) } : base
  const map = mapData(store, ctl, { ...(isAll(scope) ? {} : { post_ids: scope.post_ids }), real_now: real })
  const preset = LAYOUTS[map.layout]
  const operator = (access?.kind === 'owner' && !as) || (access?.kind === 'role' && access.claim.role === 'organizator')
  const root = rootOf(store, scope)
  return (
    <ControlRoom
      initial={view}
      map={map}
      level={{ zone, loc: found.loc?.id ?? null, full: one(params[SCREEN_PARAM]) === SCREEN_FULL, report: one(params[INCIDENT_PARAM]) === INCIDENT_OPEN }}
      layout={{ label: preset.label, subtitle: preset.subtitle }}
      session={{ post_id: post, can_clock: operator, demo: (await activeOf(store)).kind === 'demo', links: operator, start: { kind: root.kind, id: root.id }, ops: access?.kind === 'owner' && !as }}
    />
  )
}

export default function ControlPage({ searchParams }: PageProps<'/control'>) {
  return (
    <Suspense fallback={<ControlLoading />}>
      <Content searchParams={searchParams} />
    </Suspense>
  )
}
