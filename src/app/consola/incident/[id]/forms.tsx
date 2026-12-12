'use client'

import { useState, useTransition, type ReactNode } from 'react'
import { DeskIcon } from '../../../../components/incident/desk-elements'
import { FAN_CHOICES, type FanChoiceKind } from '../../../../domain/incident/types'
import { useT } from '../../../../lib/i18n/client'
import { decideAction, type DecideState } from './actions'

export interface OptionView {
  id: string
  label: string
  sentence: string
}

export function DecideForm({ reportId, options, mustChoose, children }: { reportId: string; options: OptionView[]; mustChoose: boolean; children?: ReactNode }) {
  const [option, setOption] = useState(options[0]?.id ?? '')
  const [choices, setChoices] = useState<FanChoiceKind[]>(mustChoose ? ['alta_zi'] : [])
  const [state, setState] = useState<DecideState | null>(null)
  const [pending, start] = useTransition()
  const { t } = useT()
  const picked = options.find(o => o.id === option)
  const blocked = !picked || (mustChoose && choices.length === 0)
  const sent = state && 'done' in state
  const lower = (text: string) => text.charAt(0).toLocaleLowerCase() + text.slice(1)
  const toggle = (choice: FanChoiceKind) => {
    setState(null)
    setChoices(cur => cur.includes(choice) ? cur.filter(x => x !== choice) : [...cur, choice])
  }

  return (
    <div className="id-layout id-file" data-testid="incident-decision">
      <section className="id-main">
        {children}
        <fieldset className="id-options" disabled={pending || !!sent}>
          <legend>{t('inc.f.what')}</legend>
          {options.length === 1 ? (
            <p className="id-option" data-testid="only-option">
              <span><strong>{options[0].label}</strong>{options[0].sentence}</span>
            </p>
          ) : options.map(o => (
            <label key={o.id} className="id-option">
              <input type="radio" name="option" value={o.id} checked={option === o.id} onChange={() => { setOption(o.id); setState(null) }} />
              <span><strong>{o.label}</strong>{o.sentence}</span>
            </label>
          ))}
        </fieldset>
        <fieldset className="id-options" disabled={pending || !!sent}>
          <legend>{t('inc.f.fans')}<span>{mustChoose ? t('inc.f.atLeastOne') : t('inc.f.optional')}</span></legend>
          {FAN_CHOICES.map(c => (
            <label key={c} className="id-option">
              <input type="checkbox" checked={choices.includes(c)} onChange={() => toggle(c)} />
              <span><strong>{t(`inc.choice.${c}`)}</strong>{t(`inc.help.${c}`)}</span>
            </label>
          ))}
        </fieldset>
      </section>
      <aside className="id-aside">
        <div className="id-details">
          <h3 className="id-section-title">{t('desk.summary')}</h3>
          <div aria-live="polite">
            {picked && !blocked ? <p className="id-desc" data-testid="decide-summary">
              {choices.length > 0 ? t('inc.f.summary', { option: picked.label, choices: FAN_CHOICES.filter(c => choices.includes(c)).map(c => lower(t(`inc.choice.${c}`))).join(', ') }) : t('inc.f.summary.none', { option: picked.label })}
            </p> : <p className="id-exercise">{t(!picked ? 'inc.noOptions' : 'inc.f.pick')}</p>}
          </div>
          <button type="button" className="id-action" disabled={pending || blocked || !!sent}
            onClick={() => start(async () => setState(await decideAction(reportId, option, choices)))}>
            {pending ? t('inc.f.sending') : t('inc.f.send')}<DeskIcon name="arrow" />
          </button>
          {state && 'error' in state && <p role="alert" className="id-exercise">{state.error}</p>}
          {sent && <p role="status" className="id-desc">{state.done}</p>}
        </div>
      </aside>
    </div>
  )
}
