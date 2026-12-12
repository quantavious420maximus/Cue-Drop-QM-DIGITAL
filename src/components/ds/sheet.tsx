import { forwardRef, type HTMLAttributes, type ReactNode } from 'react'
import { IconButton } from './button'

/** A panel that slides in from an edge on a translucent material. It does not dim what is behind it: it never blocks. */
export const Sheet = forwardRef<HTMLElement, HTMLAttributes<HTMLElement> & { from?: 'left' | 'right' | 'bottom'; leaving?: boolean }>(function Sheet({ from = 'left', leaving, className = '', ...rest }, ref) {
  return <aside ref={ref} {...rest} className={`ds-sheet ${className}`} data-from={from} data-leaving={leaving ? 'true' : undefined} />
})

/** The head of a sheet: the title level, an optional subtitle, and a close button. */
export function SheetHead({ title, subtitle, onClose, closeLabel }: { title: ReactNode; subtitle?: ReactNode; onClose?(): void; closeLabel: string }) {
  return (
    <div className="ds-sheethead flex items-start justify-between gap-2 border-b border-line px-4 py-3">
      <div className="min-w-0">
        <h2 className="ds-title text-headline">{title}</h2>
        {subtitle && <p className="ds-subtitle">{subtitle}</p>}
      </div>
      {onClose && (
        <IconButton label={closeLabel} onClick={onClose}>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </IconButton>
      )}
    </div>
  )
}

/** A dim scrim for a modal task only (a destructive confirm). */
export const Scrim = (props: HTMLAttributes<HTMLDivElement>) => <div {...props} className={`ds-scrim ${props.className ?? ''}`} />
