'use client'

import { useState } from 'react'
import type { Way } from '../../domain/frontrow/state'
import type { Key } from '../../lib/i18n'
import { useT } from '../../lib/i18n/client'
import { Field, Input } from '../ds/field'
import { Badge } from '../ds/badge'
import { ActionForm, Submit } from './forms'
import { submitProofAction } from '../../app/frontrow/actions'

/**
 * The three ways of doing a creation mission and the form that sends the proof. The AI and the automatic clips are not built in this
 * tranche: they are shown, with the note that they come later, and cannot be selected; only the own-content way sends a proof.
 */
export function SubmitProof({ missionId, ways, liveWays }: { missionId: string; ways: Way[]; liveWays: Way[] }) {
  const { t } = useT()
  const [way, setWay] = useState<Way>(ways.find((w) => liveWays.includes(w)) ?? ways[0])
  const live = liveWays.includes(way)
  return (
    <div className="grid gap-4">
      {ways.length > 1 && (
        <fieldset className="ds-choices">
          <legend className="ds-subtitle mb-1.5">{t('fr.miss.how')}</legend>
          {ways.map((w) => (
            <label key={w} className="ds-choice" data-off={liveWays.includes(w) ? undefined : ''}>
              <input type="radio" name="way-picker" value={w} checked={w === way} onChange={() => setWay(w)} disabled={!liveWays.includes(w)} />
              <span className="grid gap-0.5">
                <span className="flex flex-wrap items-center gap-2 font-semibold">
                  {t(`fr.miss.way.${w}` as Key)}
                  {!liveWays.includes(w) && <Badge tone="neutral">{t('fr.miss.soon')}</Badge>}
                </span>
                {w === way && <span className="ds-body">{t(`fr.miss.way.${w}.body` as Key)}</span>}
              </span>
            </label>
          ))}
        </fieldset>
      )}
      {ways.some((w) => !liveWays.includes(w)) && <p className="ds-body" data-testid="soon-note">{t('fr.miss.soonNote')}</p>}
      {live && (
        <ActionForm action={submitProofAction}>
          <input type="hidden" name="mission" value={missionId} />
          <input type="hidden" name="way" value={way} />
          <Field label={t('fr.miss.link')}>
            <Input name="link" type="url" inputMode="url" required maxLength={500} placeholder={t('fr.miss.linkPh')} autoComplete="off" />
          </Field>
          <p className="ds-body">{t('fr.miss.linkHint')}</p>
          <p className="ds-body">{t('fr.miss.ownNote')}</p>
          {/* the one filled button of the page: on a phone it stays at the bottom of the screen, above the tab bar */}
          <div className="ds-paybar" data-plain="">
            <Submit size="lg" className="ds-paybar-go">{t('fr.miss.send')}</Submit>
          </div>
        </ActionForm>
      )}
    </div>
  )
}
