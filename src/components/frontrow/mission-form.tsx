import { MISSION_TYPES, WAYS, type Artist } from '../../domain/frontrow/state'
import type { TFn } from '../../lib/i18n'
import type { FormState } from '../../lib/frontrow/form-state'
import { Field, Input, Select, Textarea } from '../ds/field'
import { ActionForm, Submit } from './forms'

/** The form of a new mission. The organiser picks the artist; an artist's form has none, because the act is theirs by session. */
export function MissionForm({ action, t, artists, today, submit }: { action: (prev: FormState, fd: FormData) => Promise<FormState>; t: TFn; artists?: Artist[]; today: string; submit: string }) {
  return (
    <ActionForm action={action}>
      {artists && (
        <Field label={t('fr.org.f.artist')}>
          <Select name="artist" required defaultValue={artists[0]?.id}>
            {artists.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </Select>
        </Field>
      )}
      <Field label={t('fr.org.f.title')}>
        <Input name="title" required minLength={3} maxLength={80} />
      </Field>
      <Field label={t('fr.org.f.description')}>
        <Textarea name="description" rows={3} maxLength={500} />
      </Field>
      <Field label={t('fr.org.f.song')}>
        <Input name="song" maxLength={80} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('fr.org.f.deadline')}>
          <Input name="deadline" type="date" required min={today} />
        </Field>
        <Field label={t('fr.org.f.points')}>
          <Input name="points" type="number" required min={1} max={1000} step={1} defaultValue={100} inputMode="numeric" />
        </Field>
      </div>
      <Field label={t('fr.org.f.type')}>
        <Select name="type" defaultValue="creare">
          {MISSION_TYPES.map((m) => (
            <option key={m} value={m}>
              {t(`fr.miss.type.${m}`)}
            </option>
          ))}
        </Select>
      </Field>
      <fieldset className="grid gap-2">
        <legend className="ds-subtitle mb-1">{t('fr.org.f.ways')}</legend>
        {WAYS.map((w) => (
          <label key={w} className="flex items-center gap-2 text-body">
            <input type="checkbox" name="ways" value={w} defaultChecked={w === 'propriu'} />
            {t(`fr.miss.way.${w}`)}
          </label>
        ))}
      </fieldset>
      <Submit size="lg">{submit}</Submit>
    </ActionForm>
  )
}
