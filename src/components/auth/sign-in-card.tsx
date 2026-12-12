'use client'

import { OrbitBrand } from '../orbit/brand'
import { useT } from '../../lib/i18n/client'
import { Button } from '../ds/button'
import { Input } from '../ds/field'

/**
 * The password page: a calm card in the middle of the screen. One real form, the same route and the same field names as always
 * (POST /parola/intra, `parola`, hidden `inapoi`); it works without JavaScript.
 */
export function SignInCard({ error, back }: { error: boolean; back: string }) {
  const { t } = useT()
  return (
    <main className="signin" data-testid="signin">
      <div className="ds-card ds-material-thick signin-card ds-rise">
        <OrbitBrand />
        <p className="ds-eyebrow">{t('login.eyebrow')}</p>
        <h1 className="signin-title">{back === '/control' ? 'Event Control' : t('login.title')}</h1>
        <p className="ds-subtitle">{t('login.sub')}</p>
        <form method="post" action="/parola/intra" className="signin-form">
          <label className="grid gap-1">
            <span className="ds-subtitle">{t('login.password')}</span>
            <Input name="parola" type="password" required maxLength={200} autoComplete="current-password" aria-invalid={error ? true : undefined} aria-describedby={error ? 'parola-eroare' : undefined} />
          </label>
          <input type="hidden" name="inapoi" value={back} />
          {error && <p id="parola-eroare" role="alert" className="ds-notice" data-tone="scarlet">{t('login.error')}</p>}
          <Button type="submit" size="lg">{t('login.submit')}</Button>
        </form>
      </div>
    </main>
  )
}
