import type { ClipSpec } from '../../domain/studio/types'

const WIDTH = 90
const HEIGHT: Record<ClipSpec['aspect'], number> = { '9:16': 160, '4:5': 112 }

/** A text cut into lines of at most `max` characters, at most `lines` of them. */
function wrap(text: string, max: number, lines: number): string[] {
  const out: string[] = []
  let line = ''
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line === '' ? word : `${line} ${word}`
    if (next.length > max && line !== '') {
      out.push(line)
      line = word
    } else line = next
  }
  if (line !== '') out.push(line)
  const cut = out.slice(0, lines)
  if (out.length > lines) cut[lines - 1] = `${cut[lines - 1].slice(0, Math.max(0, max - 1))}…`
  return cut
}

/** A small stable number from the seed, for the positions of the shapes. */
const at = (seed: number, i: number, mod: number): number => ((Math.imul(seed ^ (i * 2654435761), 0x45d9f3b) >>> 8) % mod)

/**
 * The mock-up of a clip: abstract moving shapes in the clip's palette, the artist's name as text, the track and the caption, and, always, the mark
 * the demo mark (machetă de demo · conținut generat cu AI, or its English). It is drawn from the description the engine made; there is no picture of anybody in it.
 */
export function ClipPreview({ spec, mark: markText, label, className = '' }: { spec: ClipSpec; /** The demo mark, in the reader's language. */ mark: string; /** The accessible name of the picture, in the reader's language. */ label: string; className?: string }) {
  const h = HEIGHT[spec.aspect]
  const [a, b, bg] = spec.palette
  const shapes = Array.from({ length: spec.motion === 'grid' ? 12 : 6 }, (_, i) => i)
  const caption = wrap(spec.caption, 20, 3)
  const mark = wrap(markText, 24, 2)
  return (
    <svg viewBox={`0 0 ${WIDTH} ${h}`} role="img" aria-label={label} className={className} data-testid="clip-preview" data-aspect={spec.aspect}>
      <rect width={WIDTH} height={h} fill={bg} />
      {spec.motion === 'pulse' && shapes.map((i) => <circle key={i} className="studio-anim studio-pulse" style={{ animationDelay: `${(i * 0.37).toFixed(2)}s` }} cx={10 + at(spec.seed, i, 70)} cy={10 + at(spec.seed, i + 9, h - 50)} r={6 + at(spec.seed, i + 3, 12)} fill={i % 2 === 0 ? a : b} opacity={0.8} />)}
      {spec.motion === 'wave' && shapes.map((i) => <rect key={i} className="studio-anim studio-drift" style={{ animationDelay: `${(i * 0.5).toFixed(2)}s` }} x={0} y={12 + i * ((h - 60) / 6)} width={WIDTH} height={5} rx={2.5} fill={i % 2 === 0 ? a : b} opacity={0.75} />)}
      {spec.motion === 'orbit' && (
        <g className="studio-anim studio-spin">
          {shapes.map((i) => (
            <circle key={i} cx={WIDTH / 2 + Math.cos((i / 6) * Math.PI * 2) * (14 + (i % 3) * 8)} cy={h / 2 - 10 + Math.sin((i / 6) * Math.PI * 2) * (14 + (i % 3) * 8)} r={4 + (i % 3) * 2} fill={i % 2 === 0 ? a : b} />
          ))}
        </g>
      )}
      {spec.motion === 'grid' && shapes.map((i) => <rect key={i} className="studio-anim studio-pulse" style={{ animationDelay: `${(i * 0.21).toFixed(2)}s` }} x={8 + (i % 4) * 20} y={14 + Math.floor(i / 4) * 20} width={16} height={16} rx={3} fill={i % 3 === 0 ? a : b} />)}
      <text x={WIDTH / 2} y={h * 0.5} textAnchor="middle" fontFamily="sans-serif" fontWeight={700} fontSize={9} fill="var(--ds-slate-0)" stroke={bg} strokeWidth={0.6} paintOrder="stroke">
        {wrap(spec.headline, 14, 2).map((line, i) => (
          <tspan key={i} x={WIDTH / 2} dy={i === 0 ? 0 : 10}>{line}</tspan>
        ))}
      </text>
      <text x={WIDTH / 2} y={h * 0.5 + 24} textAnchor="middle" fontFamily="sans-serif" fontSize={6} fill={a}>{spec.track.slice(0, 28)}</text>
      <text x={WIDTH / 2} y={h * 0.5 + 36} textAnchor="middle" fontFamily="sans-serif" fontSize={4.6} fill="var(--ds-slate-0)" opacity={0.9}>
        {caption.map((line, i) => (
          <tspan key={i} x={WIDTH / 2} dy={i === 0 ? 0 : 6}>{line}</tspan>
        ))}
      </text>
      <rect x={0} y={h - 17} width={WIDTH} height={17} fill="var(--ds-ink)" opacity={0.72} />
      <text x={WIDTH / 2} y={h - 10} textAnchor="middle" fontFamily="sans-serif" fontSize={4.4} fontWeight={700} fill="var(--ds-slate-0)" data-testid="clip-mark">
        {mark.map((line, i) => (
          <tspan key={i} x={WIDTH / 2} dy={i === 0 ? 0 : 6}>{line}</tspan>
        ))}
      </text>
    </svg>
  )
}
