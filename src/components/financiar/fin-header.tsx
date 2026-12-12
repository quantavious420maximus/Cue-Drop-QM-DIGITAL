import type { ReactNode } from 'react'
import { Badge } from '../ds/badge'
import { How, LinkTabs, PageHeader } from '../ds/page'
import { Button } from '../ds/button'
import { AutoSubmitSelect } from '../ds/auto-submit'
import { getT } from '../../lib/i18n/server'
import type { Key } from '../../lib/i18n'

export const FIN_PAGES = [{ slug: 'firme' }, { slug: 'contracte' }, { slug: 'facturi' }, { slug: 'bugete' }, { slug: 'stoc' }, { slug: 'salarizare' }] as const

/**
 * The head of every accounts page: the title with the one tag that says the numbers are demo values, the six pages as one row of tabs,
 * the choice of a department („partea lui de contabilitate”, sent as soon as it is chosen) and, folded, how the page is read.
 * Server component: the filter is a plain GET form, with its own button when scripts are off.
 */
export async function FinHeader({ current, title, departments, dep, note, badge, action, children }: { current: (typeof FIN_PAGES)[number]['slug']; title: string; departments: { id: string; name: string }[]; dep: string; note?: string; /** The tag beside the title when the page has a more exact one than „Date de demo”. */ badge?: string; /** The one action of the page, beside the title. */ action?: ReactNode; /** How the page is read, shown folded under the tabs. */ children?: ReactNode }) {
  const { t } = await getT()
  return (
    <div className="orbit-ledger-head">
      <PageHeader section className="!mb-2" title={title} subtitle={<Badge tone="warn">{badge ?? t('fin.demo')}</Badge>} action={action} />
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <details>
          <summary className="ds-link cursor-pointer text-sm">{t('fin.tabs')}</summary>
          <LinkTabs
          scroll
          label={t('fin.tabs')}
          items={FIN_PAGES.map((p) => ({ href: `/consola/${p.slug}${dep ? `?dep=${encodeURIComponent(dep)}` : ''}`, label: t(`fin.tab.${p.slug}` as Key), current: p.slug === current }))}
          />
        </details>
        {current !== 'stoc' && current !== 'salarizare' && (
          <form method="get" className="flex min-w-0 items-center gap-2 max-sm:w-full" role="search">
            <AutoSubmitSelect name="dep" defaultValue={dep} aria-label={t('fin.dep.label')} className="min-w-0 sm:!w-72">
              <option value="">{t('fin.dep.all')}</option>
              {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </AutoSubmitSelect>
            <noscript><Button type="submit" variant="secondary">{t('fin.dep.show')}</Button></noscript>
          </form>
        )}
      </div>
      <How label={t('fin.how')}>
        <p>{note ?? t('fin.note')}</p>
        {children}
      </How>
    </div>
  )
}
