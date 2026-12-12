'use client'

import Link from 'next/link'
import { useActionState, type ReactNode } from 'react'
import { useFormStatus } from 'react-dom'
import type { FormState } from '../../lib/frontrow/form-state'
import { errorText, type Key } from '../../lib/i18n'
import { useT } from '../../lib/i18n/client'
import { Button, ButtonLink } from '../ds/button'
import { Field, Input } from '../ds/field'
import { Notice } from '../ds/page'

type Action = (prev: FormState, fd: FormData) => Promise<FormState>

/** The send button of a form: it waits while the action runs. */
export function Submit({ children, variant = 'primary', size = 'md', className = '', name, value, disabled = false }: { children: ReactNode; variant?: 'primary' | 'secondary' | 'quiet' | 'destructive'; size?: 'sm' | 'md' | 'lg'; className?: string; name?: string; value?: string; disabled?: boolean }) {
  const { pending } = useFormStatus()
  return (
    <Button type="submit" name={name} value={value} variant={variant} size={size} disabled={pending || disabled} className={className} aria-busy={pending}>
      {children}
    </Button>
  )
}

/** A form tied to a server action, with its errors and its notice under the fields. */
export function ActionForm({ action, children, className = 'grid gap-3' }: { action: Action; children: ReactNode; className?: string }) {
  const [state, run] = useActionState(action, {} as FormState)
  const { t } = useT()
  return (
    <form action={run} className={className}>
      {children}
      {state.codes && (
        <Notice tone="scarlet" role="alert">
          {state.codes.map((c) => errorText(t, c)).join(' ')}
        </Notice>
      )}
      {state.ok && state.notice && (
        <Notice tone="ok" role="status">
          {t(state.notice as Key, { n: state.n ?? 0, handle: state.handle ?? '', check: t('fr.feed.simCheck'), sim: t('fr.feed.sim') })}
        </Notice>
      )}
    </form>
  )
}

/** Entering as a member: a name, and then the code, shown once. */
export function EnterForm({ action }: { action: Action }) {
  const [state, run] = useActionState(action, {} as FormState)
  const { t } = useT()
  if (state.ok && state.code) {
    return (
      <div className="grid gap-3" data-testid="entry-code">
        <p className="ds-title">{t('fr.enter.codeTitle')}</p>
        <p className="ds-subtitle">{t('fr.enter.codeBody')}</p>
        <p className="ds-card px-4 py-4 text-center text-title3 font-semibold tracking-widest ds-num select-all" aria-live="polite">{state.code}</p>
        <ButtonLink href="/frontrow/eu" size="lg">{t('fr.enter.codeGo')}</ButtonLink>
      </div>
    )
  }
  return (
    <form action={run} className="grid gap-3">
      <Field label={t('fr.enter.name')}>
        <Input name="name" required minLength={2} maxLength={40} autoComplete="nickname" placeholder={t('fr.enter.namePh')} />
      </Field>
      <Submit size="lg">{t('fr.enter.go')}</Submit>
      {state.codes && <Notice tone="scarlet" role="alert">{state.codes.map((c) => errorText(t, c)).join(' ')}</Notice>}
    </form>
  )
}

export function ReturnForm({ action }: { action: Action }) {
  const { t } = useT()
  return (
    <ActionForm action={action}>
      <Field label={t('fr.enter.code')}>
        <Input name="code" required autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder={t('fr.enter.codePh')} />
      </Field>
      <Submit variant="secondary" size="lg">{t('fr.enter.back')}</Submit>
    </ActionForm>
  )
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="ds-link text-footnote">{children}</Link>
}

/** The first step of a signed-in buyer: the name shown in the feed and the boards (prefilled from the name on their order). The action sends them on to their panel. */
export function ProfileForm({ action, defaultName }: { action: Action; defaultName: string }) {
  const { t } = useT()
  return (
    <ActionForm action={action}>
      <Field label={t('fr.acct.stepName')}>
        <Input name="name" required minLength={2} maxLength={40} autoComplete="nickname" defaultValue={defaultName} data-testid="profile-name" />
      </Field>
      <Submit size="lg">{t('fr.acct.stepGo')}</Submit>
    </ActionForm>
  )
}

/** Ties the profile this browser entered as to the account (no field: the profile is the one the signed cookie names). */
export function LinkRememberedForm({ action }: { action: Action }) {
  const { t } = useT()
  return (
    <ActionForm action={action}>
      <Submit size="lg">{t('fr.acct.offerYes')}</Submit>
    </ActionForm>
  )
}

/** Ties an older profile to the account by its entry code. */
export function LinkByCodeForm({ action }: { action: Action }) {
  const { t } = useT()
  return (
    <ActionForm action={action}>
      <Field label={t('fr.enter.code')}>
        <Input name="code" required autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder={t('fr.enter.codePh')} />
      </Field>
      <Submit variant="secondary" size="lg">{t('fr.acct.codeGo')}</Submit>
    </ActionForm>
  )
}
