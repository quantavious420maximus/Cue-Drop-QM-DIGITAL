'use client'

import type { ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import { linkAccountAction, replyAction } from '../../app/frontrow/actions'
import { NETWORKS, type Network } from '../../domain/frontrow/state'
import { useT } from '../../lib/i18n/client'
import { Button } from '../ds/button'
import { Field, Input, Select } from '../ds/field'
import { Notice } from '../ds/page'
import { Popover } from '../ds/popover'
import { ActionForm, Submit } from './forms'

function ReplyButton({ done, primary, children }: { done: boolean; primary: boolean; children: ReactNode }) {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" size="lg" variant={done ? 'quiet' : primary ? 'primary' : 'secondary'} disabled={pending || done} aria-busy={pending} aria-pressed={done} className="w-full">
      {children}
    </Button>
  )
}

/**
 * "Am răspuns": the fan says they replied on the network after opening the link. The check is simulated and says so. Without a linked account of the network the server
 * answers with the reason (the account must be linked first), and the card says it before the press as well. `primary` only where it is the main thing left to do on the card.
 */
export function ReplyBar({ postId, done, primary = false }: { postId: string; done: boolean; primary?: boolean }) {
  const { t } = useT()
  return (
    <ActionForm action={replyAction} className="grid gap-1.5">
      <input type="hidden" name="post" value={postId} />
      <ReplyButton done={done} primary={primary}>{done ? t('fr.feed.replied') : t('fr.feed.reply')}</ReplyButton>
      <p className="ds-body text-center">{t('fr.feed.simCheck')}</p>
    </ActionForm>
  )
}

/** What the feed is, behind one small button of the feed's bar, so the first post starts at the top of the screen. */
export function FeedAbout({ children }: { children: ReactNode }) {
  const { t } = useT()
  return (
    <Popover label="i" triggerLabel={t('fr.feed.about')} triggerClass="ds-feedbar-info" variant="secondary" panelClass="ds-feedbar-pop">
      {children}
    </Popover>
  )
}

/** The simulated link of an account on one network: the network and the name of the account, nothing else. No password, no sign-in, no call to the network. */
export function LinkAccountForm({ networks = NETWORKS }: { networks?: readonly Network[] }) {
  const { t } = useT()
  return (
    <ActionForm action={linkAccountAction}>
      <Notice tone="warn" data-testid="link-sim">{t('fr.link.sim')}</Notice>
      <Field label={t('fr.link.network')}>
        <Select name="network" defaultValue={networks[0]}>
          {networks.map((n) => (
            <option key={n} value={n}>
              {t(`fr.host.${n}`)}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t('fr.link.handle')}>
        <Input name="handle" required minLength={2} maxLength={31} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder={t('fr.link.handlePh')} data-testid="link-handle" />
      </Field>
      <p className="ds-body">{t('fr.link.noPassword')}</p>
      <Submit>{t('fr.link.go')}</Submit>
    </ActionForm>
  )
}
