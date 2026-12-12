import { formatNumber, type Lang } from './lang'

/**
 * „1 punct”, „2 puncte”, „20 de puncte”, „1 point”, „2 points”. The one place that decides how a count of points is written.
 * Romanian: exactly 1 is singular; 0 to 19 take „puncte”; from 20 on the count needs „de” unless its last two digits are 1 to 19 (101 puncte, 120 de puncte).
 * The number is written with the language's own thousands separator. Anything that is not a whole number is rounded first.
 */
export function pointsLabel(lang: Lang, n: number): string {
  const whole = Math.round(n)
  const abs = Math.abs(whole)
  const shown = formatNumber(lang, whole)
  if (lang === 'en') return `${shown} ${abs === 1 ? 'point' : 'points'}`
  if (abs === 1) return `${shown} punct`
  const last = abs % 100
  return abs > 0 && (last === 0 || last >= 20) ? `${shown} de puncte` : `${shown} puncte`
}
