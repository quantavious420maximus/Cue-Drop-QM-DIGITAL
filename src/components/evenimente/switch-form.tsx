import type { ReactNode } from 'react'
import { switchEventAction } from '../../app/consola/evenimente/actions'
import { Button } from '../ui/button'

/** A button that switches to a prepared event (`event` = its id) or back to the demo event (`event` = `demo`), then goes to `to`. A form, so it works before the page has loaded its scripts. */
export function SwitchForm({ event, to, children, variant = 'primary', testId }: { event: string; to: string; children: ReactNode; variant?: 'primary' | 'ghost'; testId?: string }) {
  return (
    <form action={switchEventAction} className="inline-flex">
      <input type="hidden" name="event" value={event} />
      <input type="hidden" name="to" value={to} />
      <Button type="submit" variant={variant} data-testid={testId}>
        {children}
      </Button>
    </form>
  )
}
