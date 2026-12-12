'use client'

import { useState, useTransition } from 'react'
import { confirmImportAction, previewImportAction, type PlanView } from '../../app/consola/oameni/actions'
import type { ImportReport } from '../../domain/oameni/import'
import { MAX_CSV_CHARS } from '../../domain/oameni/types'
import { errorKey } from '../../lib/i18n/dict/oameni'
import { useT } from '../../lib/i18n/client'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { field } from '../ui/field'
import { Table, Td, Th } from '../ui/table'
import { Notice } from '../ds/page'
import { FileButton } from '../ds/file-button'

/**
 * The CSV import in two steps. „Previzualizează” reads and checks the text and writes nothing; only „Confirmă” writes, and it checks the text again
 * against what is there by then. The file is read in the browser into the box, so what is checked is exactly what is shown.
 */
export function ImportPanel({ eventId = null, sample }: { /** The prepared event the page draws (null: the demo event). The actions write there and nowhere else. */ eventId?: string | null; /** The example of a prepared event: its department heads, by the codes of its own posts. */ sample?: string }) {
  const { t } = useT()
  const [text, setText] = useState('')
  const [plan, setPlan] = useState<PlanView | null>(null)
  const [report, setReport] = useState<ImportReport | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [pending, start] = useTransition()

  const edit = (value: string) => {
    setText(value)
    setPlan(null)
    setReport(null)
    setErrors([])
  }
  const preview = () =>
    start(async () => {
      setReport(null)
      const r = await previewImportAction(text, eventId)
      if (r.ok) {
        setPlan(r.plan)
        setErrors([])
      } else {
        setPlan(null)
        setErrors(r.codes)
      }
    })
  const confirm = () =>
    start(async () => {
      const r = await confirmImportAction(text, eventId)
      if (r.ok) {
        setReport(r.report)
        setPlan(null)
        setText('')
        setErrors([])
      } else setErrors(r.codes)
    })
  const read = async (file: File | undefined) => {
    if (!file) return
    if (file.size > MAX_CSV_CHARS * 2) {
      edit('')
      setErrors(['CSV_TOO_BIG'])
      return
    }
    edit(await file.text())
  }

  return (
    <div className="grid gap-4">
      <p className="ds-body">{t('oam.imp.help')}</p>
      {sample && sample !== '' && <p className="ds-subtitle">{t('ev.imp.sample.note')}</p>}
      <label className="grid gap-1">
        <span className="ds-subtitle">{t('oam.imp.paste')}</span>
        <textarea data-testid="import-text" value={text} onChange={(e) => edit(e.target.value)} rows={7} spellCheck={false} className={`${field} font-mono`} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <FileButton label={t('oam.imp.file')} accept=".csv,text/csv,text/plain" onFiles={(files) => read(files?.[0])} data-testid="import-file" />
        <Button type="button" variant="ghost" onClick={() => edit(sample && sample !== '' ? sample : t('oam.imp.sample.csv'))}>
          {t('oam.imp.sample')}
        </Button>
        <Button type="button" onClick={preview} disabled={pending || text.trim() === ''} data-testid="import-preview">
          {pending && !plan ? t('oam.a.working') : t('oam.imp.preview')}
        </Button>
      </div>

      {errors.length > 0 && (
        <Notice tone="scarlet" role="alert">
          {errors.map((c) => t(errorKey(c))).join(' ')}
        </Notice>
      )}

      {plan && (
        <div className="grid gap-3" data-testid="import-plan">
          <Notice tone={plan.add > 0 ? 'brand' : 'warn'} role="status">
            {t('oam.imp.summary', { add: plan.add, skip: plan.skip })}
          </Notice>
          {plan.ignored.length > 0 && <p className="ds-subtitle">{t('oam.imp.ignored', { cols: plan.ignored.join(', ') })}</p>}
          <Table aria-label={t('oam.imp.rows')}>
            <thead>
              <tr>
                <Th>{t('oam.imp.line')}</Th>
                <Th>{t('oam.th.name')}</Th>
                <Th>{t('oam.th.post')}</Th>
                <Th>{t('oam.th.state')}</Th>
              </tr>
            </thead>
            <tbody>
              {plan.rows.map((r) => (
                <tr key={r.line} data-testid="import-row" data-ok={r.errors.length === 0 ? 'true' : 'false'}>
                  <Td role="detail" num>{r.line}</Td>
                  <Td role="primary">
                    {r.name || <span className="text-ink-3">{t('oam.none')}</span>}
                    {r.email && <span className="ds-subtitle block">{r.email}</span>}
                  </Td>
                  <Td role="meta">
                    {r.post_title ? (
                      <>
                        {r.post_title}
                        <span className="ds-subtitle block">{r.post_id}</span>
                      </>
                    ) : (
                      <span className="text-ink-3">{r.post_ref || t('oam.none')}</span>
                    )}
                    {r.candidates.length > 0 && <span className="ds-subtitle block">{t('oam.imp.cands', { list: r.candidates.join(', ') })}</span>}
                  </Td>
                  <Td role="meta">
                    {r.errors.length === 0 ? (
                      <Badge tone="success">{t('oam.imp.row.ok')}</Badge>
                    ) : (
                      <>
                        <Badge tone="warn">{t('oam.imp.row.skip')}</Badge>
                        <ul className="mt-1 grid gap-0.5 text-sm">
                          {r.errors.map((c) => (
                            <li key={c}>{t(errorKey(c))}</li>
                          ))}
                        </ul>
                      </>
                    )}
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" onClick={confirm} disabled={pending || plan.add === 0} data-testid="import-confirm">
              {plan.add > 0 ? t('oam.imp.confirm', { n: plan.add }) : t('oam.imp.nothing')}
            </Button>
            <Button type="button" variant="ghost" onClick={() => edit('')}>
              {t('oam.imp.discard')}
            </Button>
          </div>
        </div>
      )}

      {report && (
        <div className="grid gap-2" data-testid="import-report">
          <Notice tone="ok" role="status">
            {t('oam.imp.report', { added: report.added, skipped: report.skipped })}
          </Notice>
          {report.skipped > 0 && (
            <>
              <p className="ds-title">{t('oam.imp.report.why')}</p>
              <ul className="grid gap-1 text-sm">
                {Object.entries(report.reasons).map(([code, n]) => (
                  <li key={code}>
                    {n} × {t(errorKey(code))}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}
