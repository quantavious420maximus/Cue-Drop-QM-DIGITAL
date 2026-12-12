import { headers } from 'next/headers'
import { connection } from 'next/server'
import { PATH_HEADER } from '../../lib/path-header'
import { listEvents, mayManageEvents } from '../../domain/evenimente/events'
import { safePath } from '../../domain/evenimente/active'
import { getT } from '../../lib/i18n/server'
import { currentAccess } from '../../lib/session'
import { activeOf } from '../../twin/active'
import { readStore } from '../../twin/request'
import { SwitchForm } from '../evenimente/switch-form'
import Link from 'next/link'

/**
 * Which event this browser works in. A prepared event is always announced, with the way back to the demo event. While the demo event is the active one
 * the line only appears once there is another event to switch to (and never over Event Control, which is drawn edge to edge), so a console that never
 * made an event looks as it always did.
 */
export async function EventBar({ zone, slot }: { zone: string; /** `top`: the notice of a prepared event, above the page. `bottom`: the quiet line of the demo event, under the page, so no title is pushed down by it. */ slot: 'top' | 'bottom' }) {
  await connection()
  const real = await readStore()
  if (!mayManageEvents(await currentAccess())) return null
  const events = listEvents(real)
  if (events.length === 0) return null
  const active = await activeOf(real)
  const { t } = await getT()
  if (active.kind === 'demo') {
    if (zone === 'control' || slot === 'top') return null
    // the events pages already list every event: the line would only repeat them
    const here = (await headers()).get(PATH_HEADER) ?? ''
    if (here === '/consola/evenimente' || here.startsWith('/consola/evenimente/')) return null
    return (
      <p className="ds-body mt-8 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-line pt-3" data-testid="event-bar" data-event="demo" aria-label={t('ev.bar.label')}>
        <span>{t('ev.bar.demo', { n: events.length })}</span>
        <Link className="ds-link" href="/consola/evenimente">
          {t('ev.bar.list')}
        </Link>
      </p>
    )
  }
  if (slot === 'bottom') return null
  const path = safePath((await headers()).get(PATH_HEADER), '/consola/evenimente')
  return (
    <div className="ds-notice mb-4 flex flex-wrap items-center justify-between gap-3" data-tone="brand" role="status" data-testid="event-bar" data-event={active.event.id} aria-label={t('ev.bar.label')}>
      <span>{t('ev.bar.event', { name: active.event.name })}</span>
      <span className="inline-flex flex-wrap items-center gap-3">
        <Link className="ds-link" href="/consola/evenimente">
          {t('ev.bar.list')}
        </Link>
        <SwitchForm event="demo" to={path} variant="ghost" testId="event-back">
          {t('ev.bar.back')}
        </SwitchForm>
      </span>
    </div>
  )
}
