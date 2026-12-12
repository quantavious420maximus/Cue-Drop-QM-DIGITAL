import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { Badge } from '../../../components/ui/badge'
import { Button } from '../../../components/ds/button'
import { Figures, Lead, SeeAlso } from '../../../components/console/calm'
import { CalmTabs } from '../../../components/console/calm-tabs'
import { Frame, Panel } from '../../../components/console/titanium'
import { RecordCard } from '../../../components/ds/record-card'
import { listSlots, listSuppliers, listTasks, listTransports } from '../../../domain/logistica/program'
import { PROGRAMME_STORE } from '../../../domain/logistica/seed'
import { tasksFromContracts } from '../../../domain/logistica/tasks'
import { showDue, showSlotTime } from '../../../domain/logistica/time'
import type { Slot } from '../../../domain/logistica/types'
import { readStore } from '../../../twin/request'
import { setTaskStatusAction } from './actions'
import { MoveSlot } from './forms'
import { PageHeader } from '../../../components/ds/page'
import { PageSkeleton } from '../../../components/ds/skeleton'
import { formatDate } from '../../../lib/i18n/lang'
import { getT } from '../../../lib/i18n/server'
import { trProgramme } from '../../../lib/i18n/glossary-programme'
import { pageTitle } from '../../../lib/i18n/titles'

export async function generateMetadata() {
  return pageTitle('Logistică')
}

const hhmm = (local: string) => local.slice(11, 16)

async function Content() {
  await connection() // the programme and the tasks change at runtime
  const store = await readStore()
  const { t, lang } = await getT()
  tasksFromContracts(store, new Date()) // contracts confirmed in Juridic since the last visit become tasks
  const slots = listSlots(store)
  const days = [...new Set(slots.map((s) => s.day))].sort()
  const stages = [...new Set(slots.map((s) => s.stage))].sort()
  const tasks = listTasks(store).toSorted((a, b) => Number(a.status === 'facut') - Number(b.status === 'facut'))
  const transports = listTransports(store)
  const suppliers = listSuppliers(store)
  const slotById = new Map(slots.map((s) => [s.id, s]))
  const supplierById = new Map(suppliers.map((s) => [s.id, s]))
  const label = slots[0]?.event ?? t('lg.program.default')
  const open = tasks.filter((x) => x.status === 'de_facut').length

  // the sentence of the rule is quoted only when it says something the task title does not already say
  const same = (a: string, b: string): boolean => a.trim().replace(/[.\s]+$/, '').toLowerCase() === b.trim().replace(/[.\s]+$/, '').toLowerCase()
  const cell = (day: string, stage: string): Slot[] => slots.filter((s) => s.day === day && s.stage === stage)
  const kind = (k: string): string => (['transport', 'tehnic', 'catering', 'securitate'].includes(k) ? t(`lg.kind.${k}` as 'lg.kind.transport') : k)

  return (
    <Frame>
      <Figures
        kpi className="tb-kpis"
        stats={[
          { art: 'mic', label: t('lg.k.slots'), value: slots.length, detail: t('lg.k.slots.d'), href: '#program' },
          { art: 'truck', label: t('lg.k.transports'), value: transports.length, detail: t('lg.k.transports.d'), href: '#transport' },
          { art: 'tasks', label: t('lg.k.open'), value: open, detail: t('lg.k.open.d', { n: tasks.length }), href: '#sarcini' },
          { art: 'building', label: t('lg.k.suppliers'), value: suppliers.length, detail: t('lg.k.suppliers.d'), href: '#furnizori' },
        ]}
      />

      <CalmTabs
        label={t('calm.lg.tabs')}
        tabs={[
          { id: 'sarcini', label: t('lg.tasks'), count: open, body: (
            <section id="sarcini" aria-label={t('lg.tasks')}>
              {tasks.length === 0 && <p className="ds-body">{t('lg.tasks.none')}</p>}
              <ul className="orbit-grid">
                {tasks.map(x => {
                  const rule = x.source.rule_id ? store.rules.get(x.source.rule_id) : undefined
                  const slot = x.source.slot_id ? slotById.get(x.source.slot_id) : undefined
                  const done = x.status === 'facut'
                  const title = trProgramme(lang, x.title)
                  return <li key={x.id}>
                    <RecordCard title={title} meta={x.owner} tone={done ? 'ok' : 'warn'}
                      tag={done ? t('lg.done') : t('lg.todo')}
                      footer={<>
                        <div><small>{t('lg.th.due')}</small><strong>{showDue(x.due_at, lang)}</strong></div>
                        <form action={setTaskStatusAction}>
                          <input type="hidden" name="id" value={x.id} />
                          <input type="hidden" name="status" value={done ? 'de_facut' : 'facut'} />
                          <Button type="submit" variant="secondary" aria-pressed={done} aria-label={done ? t('lg.reopen', { title }) : t('lg.tick', { title })}>
                            {done ? (lang === 'ro' ? 'Redeschide' : 'Reopen') : (lang === 'ro' ? 'Finalizează' : 'Complete')}
                          </Button>
                        </form>
                      </>}>
                      {(x.source.document || slot || rule) && <details>
                        <summary>{t('lg.th.source')}</summary>
                        {[x.source.document, slot ? t('lg.linked', { act: slot.act }) : null].filter(Boolean).join(' · ')}
                        {rule && !same(rule.source_sentence, x.title) && <p>{rule.source_sentence}</p>}
                      </details>}
                    </RecordCard>
                  </li>
                })}
              </ul>
            </section>
          ) },
          { id: 'transport', label: t('lg.k.transports'), body: (
            <ul id="transport" className="orbit-grid" aria-label={t('lg.transports')}>
              {transports.map(x => (
                <li key={x.id}>
                  <RecordCard title={trProgramme(lang, x.label)} tag={x.from} meta={supplierById.get(x.supplier_id)?.name}
                    footer={<>
                      <div><small>{t('lg.th.departs')}</small><strong>{showSlotTime(x.departs_at, lang)}</strong></div>
                      {x.serves_slot_id && <div><small>{t('lg.th.for')}</small><strong>{slotById.get(x.serves_slot_id)?.act}</strong></div>}
                    </>} />
                </li>
              ))}
              {!transports.length && <li className="ds-body">{lang === 'ro' ? 'Niciun transport planificat.' : 'No scheduled trips.'}</li>}
            </ul>
          ) },
          { id: 'furnizori', label: t('lg.k.suppliers'), body: (
            <ul id="furnizori" className="orbit-grid" aria-label={t('lg.k.suppliers')}>
              {suppliers.map(s => (
                <li key={s.id}>
                  <RecordCard title={s.name} tag={kind(s.kind)} art={s.kind === 'transport' ? 'truck' : s.kind === 'securitate' ? 'shield' : s.kind === 'tehnic' ? 'mic' : 'box'} />
                </li>
              ))}
              {!suppliers.length && <li className="ds-body">{lang === 'ro' ? 'Niciun furnizor.' : 'No suppliers.'}</li>}
            </ul>
          ) },
          { id: 'program', label: lang === 'ro' ? 'Program' : 'Schedule', body: (
      <Panel titleId="program" title={<>{t('lg.program')} <Badge tone="warn">{label}</Badge></>} action={<Link className="ds-link text-sm" href={`/magazin?magazin=${PROGRAMME_STORE}`}>{t('lg.shop')}</Link>}>
        {days.length === 0 ? (
          <p className="ds-body">{t('lg.program.none')}</p>
        ) : (
          <div className="grid gap-4">
            {days.map((day) => (
              <div key={day} className="tb-item">
                <h3 className="ds-title mb-1">{formatDate(lang, `${day}T12:00:00`)}</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  {stages.map((stage) => (
                    <div key={stage}>
                      <p className="ds-eyebrow mb-2">{stage}</p>
                      <ul className="grid gap-2">
                        {cell(day, stage).length === 0 && <li className="ds-body">{t('lg.nothing')}</li>}
                        {cell(day, stage).map((s) => (
                          <li key={s.id} className="rounded-ctl border border-edge bg-surface p-3">
                            <p className="ds-title">{s.act}</p>
                            <p className="ds-subtitle">{t('lg.until', { a: hhmm(s.starts_at), b: hhmm(s.ends_at) })}</p>
                            <div className="mt-2">
                              <MoveSlot slotId={s.id} act={s.act} startsAt={s.starts_at} />
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>
          ) },
        ]}
      />
      <SeeAlso store={store} pages={['firme', 'venituri', 'structura']} />

    </Frame>
  )
}

async function Header() {
  const { t, lang } = await getT()
  return (
    <PageHeader section
      title={t('nav.logistica')}
      subtitle={<Lead text="Demo 2027" compact more={lang === 'ro' ? 'Despre program și sarcini' : 'About the schedule and tasks'}>
        <p>{t('lg.sub')}</p><p>{t('lg.detail')}</p>
      </Lead>}
    />
  )
}

export default function Logistica() {
  return (
    <div>
      <Suspense fallback={null}>
        <Header />
      </Suspense>
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </div>
  )
}
