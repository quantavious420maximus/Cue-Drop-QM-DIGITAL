import type { TFn } from '../../lib/i18n'
import { eventErrorKey } from '../../lib/i18n/dict/evenimente'
import { Notice } from '../ds/page'
import { Button } from '../ui/button'
import { field } from '../ui/field'
import { NAME_MAX, VENUE_MAX } from '../../domain/evenimente/types'

export interface DetailValues {
  name: string
  starts_on: string
  ends_on: string
  venue: string
}

/** Step 1: the name, the days and the place. A form with a server action: it works without the page's scripts, and a refusal comes back in the address with what was typed. */
export function DetailsForm({ t, action, id, values, codes, submit }: { t: TFn; action: (f: FormData) => Promise<void>; id?: string; values: DetailValues; codes: string[]; submit: string }) {
  return (
    <form action={action} className="grid gap-4" data-testid="event-details-form" noValidate>
      {id && <input type="hidden" name="id" value={id} />}
      {codes.length > 0 && (
        <Notice tone="scarlet" role="alert" data-testid="event-errors">
          <ul className="grid gap-1">
            {codes.map((c) => (
              <li key={c}>{t(eventErrorKey(c))}</li>
            ))}
          </ul>
        </Notice>
      )}
      <label className="grid gap-1">
        <span className="ds-subtitle">{t('ev.f.name')}</span>
        <input name="name" defaultValue={values.name} maxLength={NAME_MAX} className={field} autoComplete="off" required />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1">
          <span className="ds-subtitle">{t('ev.f.start')}</span>
          <input name="starts_on" type="date" defaultValue={values.starts_on} className={field} required />
        </label>
        <label className="grid gap-1">
          <span className="ds-subtitle">{t('ev.f.end')}</span>
          <input name="ends_on" type="date" defaultValue={values.ends_on} className={field} aria-describedby="ev-end-hint" />
        </label>
        <p id="ev-end-hint" className="ds-subtitle sm:col-span-2">{t('ev.f.end.hint')}</p>
      </div>
      <label className="grid gap-1">
        <span className="ds-subtitle">{t('ev.f.venue')}</span>
        <input name="venue" defaultValue={values.venue} maxLength={VENUE_MAX} className={field} autoComplete="off" required />
      </label>
      <div>
        <Button type="submit" data-testid="event-details-submit">
          {submit}
        </Button>
      </div>
    </form>
  )
}
