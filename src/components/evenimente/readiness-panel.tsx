import type { Lang } from '../../lib/i18n/lang'
import type { TFn } from '../../lib/i18n'
import type { Readiness } from '../../domain/evenimente/ready'
import { EMPTY_CAP } from '../../domain/evenimente/ready'
import { Figures } from '../console/calm'
import { CalmTabs } from '../console/calm-tabs'
import { Notice } from '../ds/page'
import { Badge } from '../ui/badge'
import { Table, Td, Th } from '../ui/table'

const SHOWN_DEPARTMENTS = 12

/**
 * „Gata de lucru”: the three lists (empty posts, people who have not entered, departments without a head) with their numbers. Every figure is the
 * event's own: it reads the structure of its template and its own people, nothing of the demo event.
 */
export function ReadinessPanel({ t, r, eventId, hasStructure }: { t: TFn; lang?: Lang; r: Readiness; eventId: string; hasStructure: boolean }) {
  if (!hasStructure) return <Notice tone="warn">{t('ev.ready.empty.struct')}</Notice>
  return (
    <div className="grid gap-4" data-testid="readiness" data-ready={r.ready ? 'true' : 'false'} data-complete={r.complete ? 'true' : 'false'}>
      <Notice tone={r.ready ? 'ok' : 'warn'} role="status" data-testid="readiness-verdict">
        {r.ready ? t('ev.ready.yes') : t('ev.ready.no')} {r.complete && t('ev.ready.complete')}
      </Notice>
      <Figures
        stats={[
          { label: t('ev.ready.k.posts'), value: r.posts_total, detail: t('ev.ready.k.posts.d', { n: r.posts_empty }) },
          { label: t('ev.ready.k.people'), value: r.people_total, detail: t('ev.ready.k.people.d', { n: r.people_active }) },
          { label: t('ev.ready.k.waiting'), value: r.not_entered.length, detail: t('ev.ready.k.waiting.d') },
          { label: t('ev.ready.k.heads'), value: r.departments_without_head.length, detail: t('ev.ready.k.heads.d') },
        ]}
      />
      <CalmTabs
        label={t('ev.ready.title')}
        tabs={[
          { id: 'gata-sefi', label: t('ev.ready.heads'), count: r.departments_without_head.length, body: (
      <section aria-labelledby="gata-sefi" className="grid gap-2" data-testid="ready-heads">
        <h3 id="gata-sefi" className="ds-section-title">
          {t('ev.ready.heads')} <Badge tone={r.departments_without_head.length === 0 ? 'success' : 'warn'}>{r.departments_without_head.length}</Badge>
        </h3>
        {r.departments_without_head.length === 0 ? (
          <p className="ds-body">{t('ev.ready.heads.none')}</p>
        ) : (
          <>
            <Table aria-label={t('ev.ready.heads')}>
              <tbody>
                {r.departments_without_head.slice(0, SHOWN_DEPARTMENTS).map((d) => (
                <tr key={d.department_id}>
                  <Td role="primary">
                    {d.code} · {d.name}
                  </Td>
                  <Td role="meta">
                    <span className="ds-subtitle">{d.head_post_id ? `${t('ev.ready.head.empty')} (${d.head_post_id})` : t('ev.ready.head.nopost')}</span>
                  </Td>
                </tr>
                ))}
              </tbody>
            </Table>
            {r.departments_without_head.length > SHOWN_DEPARTMENTS && (
              <details data-testid="ready-heads-rest">
                <summary className="ds-link cursor-pointer">{t('calm.ev.heads.rest', { n: r.departments_without_head.length - SHOWN_DEPARTMENTS })}</summary>
                <Table aria-label={t('ev.ready.heads')}>
                  <tbody>
                    {r.departments_without_head.slice(SHOWN_DEPARTMENTS).map((d) => (
                <tr key={d.department_id}>
                  <Td role="primary">
                    {d.code} · {d.name}
                  </Td>
                  <Td role="meta">
                    <span className="ds-subtitle">{d.head_post_id ? `${t('ev.ready.head.empty')} (${d.head_post_id})` : t('ev.ready.head.nopost')}</span>
                  </Td>
                </tr>
                    ))}
                  </tbody>
                </Table>
              </details>
            )}
          </>
        )}
      </section>
          ) },
          { id: 'gata-intrat', label: t('ev.ready.waiting'), count: r.not_entered.length, body: (
      <section aria-labelledby="gata-intrat" className="grid gap-2" data-testid="ready-waiting">
        <h3 id="gata-intrat" className="ds-section-title">
          {t('ev.ready.waiting')} <Badge tone={r.not_entered.length === 0 ? 'success' : 'warn'}>{r.not_entered.length}</Badge>
        </h3>
        {r.not_entered.length === 0 ? (
          <p className="ds-body">{t('ev.ready.waiting.none')}</p>
        ) : (
          <Table aria-label={t('ev.ready.waiting')}>
            <thead>
              <tr>
                <Th>{t('oam.th.name')}</Th>
                <Th>{t('oam.th.post')}</Th>
                <Th>{t('oam.th.state')}</Th>
              </tr>
            </thead>
            <tbody>
              {r.not_entered.slice(0, EMPTY_CAP).map((w) => (
                <tr key={w.person_id} data-state={w.state}>
                  <Td role="primary">{w.name}</Td>
                  <Td role="meta">
                    {w.post ?? <span className="text-ink-3">{t('oam.none')}</span>}
                    {w.post_id && <span className="ds-subtitle block">{w.post_id}</span>}
                  </Td>
                  <Td role="value">{t(`ev.ready.wait.${w.state}`)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </section>
          ) },
          { id: 'gata-goale', label: t('ev.ready.empty'), count: r.posts_empty, body: (
      <section aria-labelledby="gata-goale" className="grid gap-2" data-testid="ready-empty">
        <h3 id="gata-goale" className="ds-section-title">
          {t('ev.ready.empty')} <Badge tone={r.posts_empty === 0 ? 'success' : 'warn'}>{r.posts_empty}</Badge>
        </h3>
        {r.posts_empty === 0 ? (
          <p className="ds-body">{t('ev.ready.empty.none')}</p>
        ) : (
          <>
            <p className="ds-subtitle">{t('ev.ready.empty.by')}</p>
            <Table aria-label={t('ev.ready.empty.by')}>
              <tbody>
                {r.by_department.slice(0, SHOWN_DEPARTMENTS).map((d) => (
                  <tr key={d.department_id}>
                    <Td role="primary">
                      {d.code} · {d.name}
                    </Td>
                    <Td role="value" num>{t('ev.ready.empty.of', { empty: d.empty, total: d.total })}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <details>
              <summary className="ds-link cursor-pointer">{t('ev.ready.empty.list')}</summary>
              <Table aria-label={t('ev.ready.empty')} data-testid="empty-posts">
                <tbody>
                  {r.empty_posts.map((p) => (
                    <tr key={p.post_id}>
                      <Td role="primary">
                        {p.title}
                        <span className="ds-subtitle block">{p.post_id}</span>
                      </Td>
                      <Td role="meta">{p.department ?? <span className="text-ink-3">{t('oam.none')}</span>}</Td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </details>
            {r.posts_empty > r.empty_posts.length && <p className="ds-subtitle">{t('ev.ready.empty.more', { shown: r.empty_posts.length, n: r.posts_empty })}</p>}
          </>
        )}
      </section>
          ) },
        ]}
      />
      <p className="ds-body">
        <a className="ds-link" href={`/consola/export/evenimente/gata?eveniment=${eventId}`} download data-testid="readiness-csv" title={t('ev.ready.csv.note')}>
          {t('ev.ready.csv')}
        </a>
      </p>
    </div>
  )
}
