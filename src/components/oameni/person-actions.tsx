'use client'

import { useState, useTransition } from 'react'
import { inviteAction, placePersonAction, revokeInvitationAction, revokePersonAction, type Answer } from '../../app/consola/oameni/actions'
import { ACCREDITATION_TYPES, isAccreditationType, type AccreditationType } from '../../domain/acreditari/types'
import type { PersonStatus } from '../../domain/oameni/types'
import { errorKey } from '../../lib/i18n/dict/oameni'
import { useT } from '../../lib/i18n/client'
import { ConfirmDialog } from '../ds/confirm-dialog'
import { Button } from '../ui/button'
import { field } from '../ui/field'

interface Props {
  personId: string
  name: string
  status: PersonStatus
  postId: string | null
  /** The invitation standing for this person (not stopped), if any. */
  invitationId: string | null
  listId: string
  /** The prepared event the page draws (null: the demo event). */
  eventId?: string | null
}

/** What can be done with one person: put them on a post or move them, invite them, stop the invitation, withdraw the access. Each says why in the page's language when it is refused. */
export function PersonActions({ personId, name, status, postId, invitationId, listId, eventId = null }: Props) {
  const { t } = useT()
  const [pending, start] = useTransition()
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [ask, setAsk] = useState(false)
  const [hours, setHours] = useState('24')
  const [type, setType] = useState<AccreditationType>('staff')
  const [post, setPost] = useState('')

  const run = (job: () => Promise<Answer>, done: string) =>
    start(async () => {
      const r = await job()
      setMessage(r.ok ? { ok: true, text: done } : { ok: false, text: r.codes.map((c) => t(errorKey(c))).join(' ') })
      if (r.ok) setPost('')
    })

  if (status === 'revocat') return <span className="ds-subtitle">{t('oam.st.revocat')}</span>
  return (
    <div className="grid gap-2" data-testid="person-actions">
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          run(() => placePersonAction(personId, post, eventId), t('oam.a.placed', { name }))
        }}
      >
        <input value={post} onChange={(e) => setPost(e.target.value)} list={listId} aria-label={`${postId ? t('oam.a.move') : t('oam.a.place')}: ${name}`} placeholder={t('oam.a.post.ph')} className={`${field} max-w-[14rem]`} maxLength={120} autoComplete="off" />
        <Button type="submit" variant="ghost" disabled={pending || post.trim() === ''}>
          {postId ? t('oam.a.move') : t('oam.a.place')}
        </Button>
      </form>

      {postId && status === 'pe_post' && (
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2">
            <span className="ds-subtitle">{t('oam.a.hours')}</span>
            <select value={hours} onChange={(e) => setHours(e.target.value)} className={field} data-size="sm">
              <option value="4">{t('oam.a.h4')}</option>
              <option value="24">{t('oam.a.h24')}</option>
              <option value="48">{t('oam.a.h48')}</option>
            </select>
          </label>
          <label className="inline-flex items-center gap-2">
            <span className="ds-subtitle">{t('acr.type.label')}</span>
            <select value={type} onChange={(e) => setType(isAccreditationType(e.target.value) ? e.target.value : 'staff')} className={field} data-size="sm" data-testid="invite-type">
              {ACCREDITATION_TYPES.map((k) => (
                <option key={k} value={k}>
                  {t(`acr.type.${k}`)}
                </option>
              ))}
            </select>
          </label>
          <Button type="button" disabled={pending} onClick={() => run(() => inviteAction(personId, Number(hours), type, eventId), t('oam.a.invited', { name }))} data-testid="invite">
            {t('oam.a.invite')}
          </Button>
        </div>
      )}
      {invitationId && (status === 'invitat' || status === 'activ') && (
        <div>
          <Button type="button" variant="ghost" disabled={pending} onClick={() => run(() => revokeInvitationAction(invitationId, eventId), t('oam.a.invstopped'))}>
            {t('oam.a.revokeInv')}
          </Button>
        </div>
      )}
      <div>
        <Button type="button" variant="ghost" disabled={pending} onClick={() => setAsk(true)} data-testid="revoke-person">
          {t('oam.a.revokePerson')}
        </Button>
      </div>
      {message && (
        <p role="status" className={message.ok ? 'text-ok-ink' : 'text-scarlet-ink'}>
          {message.text}
        </p>
      )}
      {ask && (
        <ConfirmDialog
          title={t('oam.a.revokePerson')}
          confirmLabel={t('oam.a.confirm.yes')}
          cancelLabel={t('oam.a.cancel')}
          busy={pending}
          onCancel={() => setAsk(false)}
          onConfirm={() => {
            setAsk(false)
            run(() => revokePersonAction(personId, eventId), t('oam.a.revoked', { name }))
          }}
        >
          {t('oam.a.confirm', { name })}
        </ConfirmDialog>
      )}
    </div>
  )
}
