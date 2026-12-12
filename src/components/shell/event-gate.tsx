import { cookies, headers } from 'next/headers'
import { connection } from 'next/server'
import type { ReactNode } from 'react'
import { PATH_HEADER } from '../../lib/path-header'
import { EVENT_COOKIE, eventAwarePath, safePath } from '../../domain/evenimente/active'
import { getT } from '../../lib/i18n/server'
import { activeOf } from '../../twin/active'
import { readStore } from '../../twin/request'
import { Notice } from '../ds/page'
import { Card } from '../ui/card'
import { SwitchForm } from '../evenimente/switch-form'

/**
 * Frames the pages of the console. While the demo event is the active one (the default, and the only state of a browser that never switched), the
 * page is drawn as it always was. While a prepared event is active, a page that holds the demo event's data (the map, the telemetry, the revenue)
 * says so plainly instead of drawing the demo's figures under the new name; the pages that read the active event (people, accreditations, events) are drawn.
 */
export async function EventGate({ children }: { children: ReactNode }) {
  await connection()
  const jar = await cookies()
  if (!jar.get(EVENT_COOKIE)) return <>{children}</>
  const real = await readStore()
  const active = await activeOf(real)
  if (active.kind === 'demo') return <>{children}</>
  const path = (await headers()).get(PATH_HEADER)
  // without a path there is nothing to compare: draw the page, as before
  if (path === null || eventAwarePath(path)) return <>{children}</>
  const { t } = await getT()
  const name = active.event.name
  return (
    <Card className="mx-auto my-8 grid max-w-2xl gap-4" data-testid="demo-only">
      <h1 className="ds-title">{t('ev.only.title')}</h1>
      <p className="ds-body">{t('ev.only.body', { name })}</p>
      <Notice tone="neutral">{t('ev.only.what', { name })}</Notice>
      <div className="flex flex-wrap items-center gap-3">
        <SwitchForm event="demo" to={safePath(path, '/consola/evenimente')} testId="demo-only-back">
          {t('ev.bar.back')}
        </SwitchForm>
        <SwitchForm event={active.event.id} to={`/consola/evenimente/${active.event.id}`} variant="ghost">
          {t('ev.only.open', { name })}
        </SwitchForm>
      </div>
    </Card>
  )
}
