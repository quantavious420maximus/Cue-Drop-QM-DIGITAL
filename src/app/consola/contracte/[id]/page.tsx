import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { RecordRows } from '../../../../components/dosar/record-rows'
import { Badge } from '../../../../components/ui/badge'
import { Card } from '../../../../components/ui/card'
import { Table, Td, Th } from '../../../../components/ui/table'
import { PageHeader } from '../../../../components/ds/page'
import { PageSkeleton } from '../../../../components/ds/skeleton'
import { contractRecord, invoiceRecords } from '../../../../domain/dosar/contracts'
import { inScope } from '../../../../domain/dosar/access'
import { leiIn, shortDay } from '../../../../lib/fin-page'
import { translator, type Key } from '../../../../lib/i18n'
import { dosarSession } from '../../../../lib/dosar-page'
import { getT } from '../../../../lib/i18n/server'
import { pageTitle } from '../../../../lib/i18n/titles'
import { readStore } from '../../../../twin/request'

export async function generateMetadata() {
  return pageTitle('Contract')
}

const SIGNING = ['signed_at', 'org_signatory_name', 'org_signatory_role', 'firm_signatory_name', 'firm_signatory_role']
const INV_STATUS: Record<string, Key> = { emisa: 'fin.ctr.d.inv.emisa', aprobata: 'fin.ctr.d.inv.aprobata', platita: 'fin.ctr.d.inv.platita' }

async function Content({ params }: { params: PageProps<'/consola/contracte/[id]'>['params'] }) {
  await connection()
  const store = await readStore()
  // the accounts of a department are seen by the session that owns the department, and by the organiser and Financiar: the same rule as QM
  const s = await dosarSession(store, 'oameni')
  const { id } = await params
  const raw = store.contracts.get(decodeURIComponent(id))
  if (!raw) notFound()
  const record = contractRecord(store, raw)
  const rec = record as unknown as Record<string, unknown>
  if (!s || !inScope(store, s.scope, 'contract', rec)) notFound()
  const { scope, lang, now } = s
  const t = translator(lang)
  const firm = store.firms.get(record.firm_id)
  const invoices = invoiceRecords(store).filter((i) => i.contract_id === record.id)
  const common = { entity: 'contract' as const, record: rec, store, scope, now, lang }
  return (
    <div className="grid gap-6" data-testid="dosar-contract">
      <PageHeader
        className="!mb-0"
        title={t('fin.ctr.d.title', { number: record.number })}
        subtitle={
          <span className="inline-flex flex-wrap items-center gap-2">
            <Badge tone="accent">{firm?.name ?? record.firm_id}</Badge>
            <Badge>{t('fin.ctr.d.demo')}</Badge>
            <span>{record.id}</span>
          </span>
        }
      />
      <Card data-testid="dosar-sectiune-contract">
        <h2 className="ds-section-title">{t('fin.ctr.d.contract')}</h2>
        <div className="mt-2">
          <RecordRows {...common} skip={SIGNING} />
        </div>
      </Card>
      <Card data-testid="dosar-sectiune-semnare">
        <h2 className="ds-section-title">{t('fin.ctr.d.signing')}</h2>
        <div className="mt-2">
          <RecordRows {...common} keys={SIGNING} />
        </div>
      </Card>
      <Card>
        <h2 className="ds-section-title">{t('fin.ctr.d.invoices', { n: invoices.length })}</h2>
        {invoices.length === 0 ? (
          <p className="mt-2 text-sm text-ink-3">{t('fin.ctr.d.noInvoices')}</p>
        ) : (
          <div className="mt-3"><Table>
            <thead>
              <tr><Th>{t('fin.ctr.d.th.number')}</Th><Th>{t('fin.ctr.d.th.issued')}</Th><Th>{t('fin.ctr.d.th.due')}</Th><Th num>{t('fin.ctr.d.th.amount')}</Th><Th>{t('fin.ctr.d.th.status')}</Th></tr>
            </thead>
            <tbody>
              {invoices.map((i) => (
                <tr key={i.id}>
                  <Td>{i.number}</Td>
                  <Td><time dateTime={i.issued}>{shortDay(lang, i.issued)}</time></Td>
                  <Td><time dateTime={i.due}>{shortDay(lang, i.due)}</time></Td>
                  <Td num>{leiIn(lang)(i.amount)}</Td>
                  <Td>{INV_STATUS[i.status] ? t(INV_STATUS[i.status]) : i.status}</Td>
                </tr>
              ))}
            </tbody>
          </Table></div>
        )}
      </Card>
    </div>
  )
}

export default async function Contract({ params }: PageProps<'/consola/contracte/[id]'>) {
  const { t } = await getT()
  return (
    <div>
      <p className="mb-3 text-sm"><Link className="ds-link" href="/consola/contracte">{t('fin.ctr.back')}</Link></p>
      <Suspense fallback={<PageSkeleton />}>
        <Content params={params} />
      </Suspense>
    </div>
  )
}
