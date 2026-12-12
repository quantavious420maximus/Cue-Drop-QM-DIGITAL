'use client'

import { useActionState, useState, useTransition } from 'react'
import { ConfirmDialog } from '../components/ds/confirm-dialog'
import { Button } from '../components/ui/button'
import { Table, Td, Th } from '../components/ui/table'
import type { ResetGroup, ResetPreview } from '../domain/reset'
import { useT } from '../lib/i18n/client'
import type { Key } from '../lib/i18n'
import { previewResetAction, previewRestoreAction, resetAction, restoreAction, type ResetState, type RestoreListState } from './actions'
import { localeOf } from '../lib/i18n/lang'

/**
 * „Pornește de la zero”, in two steps: the first press reads the exact list of what the reset would erase and keep for the data as it is now; a
 * second press confirms that list; only then is anything erased. The list travels with the confirmation, so a reset can only be made for the list
 * that was read. Used on the start page, in Regie, on the wall and on the front page.
 */
export function ResetButton() {
  const { t } = useT()
  const [stage, setStage] = useState<'closed' | 'list' | 'final'>('closed')
  const [preview, setPreview] = useState<ResetPreview | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reading, startReading] = useTransition()
  const [state, action, pending] = useActionState<ResetState, FormData>(async (prev, form) => {
    const r = await resetAction(prev, form)
    setStage('closed')
    return r
  }, null)
  const [, startReset] = useTransition()

  const open = () =>
    startReading(async () => {
      setError(null)
      const r = await previewResetAction()
      if (!r.ok) return setError(r.message)
      setPreview(r.preview)
      setStage('list')
    })
  const close = () => setStage('closed')

  return (
    <div className="grid gap-3" data-testid="reset">
      <div>
        <Button type="button" variant="ghost" onClick={open} disabled={reading} data-testid="reset-open">{reading ? t('rs.loading') : t('rs.btn')}</Button>
      </div>
      <RestoreButton />
      {error && <p role="alert" className="text-sm text-scarlet-ink">{error}</p>}
      {stage === 'list' && preview && (
        <ConfirmDialog
          title={t('rs.list.title')}
          confirmLabel={t('rs.next')}
          cancelLabel={t('rs.cancel')}
          tone="primary"
          confirmDisabled={preview.clean}
          onCancel={close}
          onConfirm={() => setStage('final')}
        >
          <ResetList preview={preview} />
        </ConfirmDialog>
      )}
      {stage === 'final' && preview && (
        <ConfirmDialog
          title={t('rs.final.title')}
          confirmLabel={pending ? t('rs.busy') : t('rs.yes')}
          cancelLabel={t('rs.cancel')}
          busy={pending}
          onCancel={close}
          onConfirm={() => {
            const form = new FormData()
            form.set('confirm', 'da')
            form.set('digest', preview.digest)
            startReset(() => action(form))
          }}
        >
          <p>{t('rs.final.text')}</p>
        </ConfirmDialog>
      )}
      {state && <p role="status" className={`text-sm ${state.tone === 'error' ? 'text-scarlet-ink' : 'text-ok-ink'}`} data-testid="reset-result">{state.message}</p>}
    </div>
  )
}

function ResetList({ preview }: { preview: ResetPreview }) {
  const { t } = useT()
  const label = (g: ResetGroup): string => t(`rs.g.${g}` as Key)
  return (
    <div className="grid max-h-[60vh] gap-3 overflow-y-auto text-sm" data-testid="reset-list">
      <p>{t('rs.list.intro')}</p>
      {preview.clean ? (
        <p data-testid="reset-clean">{t('rs.clean')}</p>
      ) : (
        <>
          <Table aria-label={t('rs.list.title')}>
            <thead>
              <tr>
                <Th>{t('rs.th.group')}</Th>
                <Th num>{t('rs.th.erased')}</Th>
                <Th num>{t('rs.th.restored')}</Th>
              </tr>
            </thead>
            <tbody>
              {preview.rows.map((r) => (
                <tr key={r.group} data-group={r.group}>
                  <Td>{label(r.group)}</Td>
                  <Td num>{r.erased}</Td>
                  <Td num>{r.restored}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
          {preview.frontrowAccreditations > 0 && <p data-testid="reset-frontrow-acc">{t('rs.frontrowAcc', { n: preview.frontrowAccreditations })}</p>}
          <p>{t('rs.journal', { now: preview.journal.now, start: preview.journal.start })}</p>
        </>
      )}
      <div>
        <p className="font-semibold">{t('rs.keeps.title')}</p>
        <ul className="grid list-disc gap-1 pl-5">
          {(['rs.keeps.1', 'rs.keeps.2', 'rs.keeps.3', 'rs.keeps.4', 'rs.keeps.5'] as const).map((k) => (
            <li key={k}>{t(k)}</li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/**
 * „Adu înapoi”: the owner's way back after a reset. The first press reads which copy it would bring back and what of the data of now it would replace; a second
 * press, on that confirmation, does it. The copy travels with the confirmation, so the one brought back is the one that was read.
 */
function RestoreButton() {
  const { t, lang } = useT()
  const [info, setInfo] = useState<Extract<RestoreListState, { ok: true }> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reading, startReading] = useTransition()
  const [state, action, pending] = useActionState<ResetState, FormData>(async (prev, form) => {
    const r = await restoreAction(prev, form)
    setInfo(null)
    return r
  }, null)
  const [, startRestore] = useTransition()

  const open = () =>
    startReading(async () => {
      setError(null)
      const r = await previewRestoreAction()
      if (!r.ok) return setError(r.message)
      if (!r.backup) return setError(t('rs.restore.none'))
      setInfo(r)
    })

  return (
    <div className="grid gap-3" data-testid="restore">
      <div>
        <Button type="button" variant="ghost" onClick={open} disabled={reading} data-testid="restore-open">{reading ? t('rs.restore.loading') : t('rs.restore.btn')}</Button>
      </div>
      {error && <p role="alert" className="text-sm text-scarlet-ink" data-testid="restore-error">{error}</p>}
      {info?.backup && (
        <ConfirmDialog
          title={t('rs.restore.title')}
          confirmLabel={pending ? t('rs.restore.busy') : t('rs.restore.yes')}
          cancelLabel={t('rs.cancel')}
          busy={pending}
          onCancel={() => setInfo(null)}
          onConfirm={() => {
            const form = new FormData()
            form.set('confirm', 'da')
            form.set('backup', info.backup?.id ?? '')
            startRestore(() => action(form))
          }}
        >
          <p data-testid="restore-text">{t('rs.restore.text', { nowRecords: info.now.records, nowJournal: info.now.journal, at: new Date(info.backup.at).toLocaleString(localeOf(lang)), records: info.backup.records, journal: info.backup.journal })}</p>
        </ConfirmDialog>
      )}
      {state && <p role="status" className={`text-sm ${state.tone === 'error' ? 'text-scarlet-ink' : 'text-ok-ink'}`} data-testid="restore-result">{state.message}</p>}
    </div>
  )
}
