/** A progress bar; the fill scales on the x axis, so it animates by transform only. */
export function Progress({ value, tone, label, className = '' }: { value: number; tone?: 'ok' | 'warn' | 'scarlet'; label?: string; className?: string }) {
  const v = Math.max(0.015, Math.min(1, value))
  return (
    <span className={`ds-progress ${className}`} data-tone={tone} role={label ? 'progressbar' : undefined} aria-label={label} aria-valuenow={label ? Math.round(v * 100) : undefined} aria-valuemin={label ? 0 : undefined} aria-valuemax={label ? 100 : undefined}>
      <span style={{ transform: `scaleX(${v})` }} />
    </span>
  )
}
