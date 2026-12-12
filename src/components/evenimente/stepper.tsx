import Link from 'next/link'
import type { TFn } from '../../lib/i18n'
import { STEPS, type Step } from '../../domain/evenimente/types'

/** The five steps as links in the address (`?pas=n`). The steps after the template wait for a template. */
export function Stepper({ t, id, current, hasTemplate }: { t: TFn; id: string; current: Step | null; hasTemplate: boolean }) {
  return (
    <nav aria-label={t('ev.steps')} data-testid="stepper">
      <ol className="flex flex-wrap items-center gap-2">
        {STEPS.map((n) => {
          const open = n <= 2 || hasTemplate
          const label = (
            <>
              <span className="ds-eyebrow mr-1">{n}</span>{t(`ev.step.${n}`)}
            </>
          )
          return (
            <li key={n}>
              {open ? (
                <Link href={`/consola/evenimente/${id}?pas=${n}`} className="ds-linktab" aria-current={current === n ? 'step' : undefined} data-testid={`step-${n}`}>
                  {label}
                </Link>
              ) : (
                <span className="ds-linktab text-ink-3" aria-disabled="true">
                  {label}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
