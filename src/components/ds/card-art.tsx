import { useId } from 'react'

import { colours, ink, type CardArt } from '../../styles/illustrations'
export type { CardArt } from '../../styles/illustrations'

const signs = {
  gate: 'M30 74V26l49-7v56M29 27l33 9v43L29 69Zm24 26v6',
  building: 'M27 74h56M33 74V28l30-8v54m0-34h15v34M45 37h6m-6 10h6m-6 11h6m-6 10h6',
  check: 'M29 51l17 16 34-40',
  chat: 'M33 22h42a8 8 0 0 1 8 8v27a8 8 0 0 1-8 8H52L32 78V65a8 8 0 0 1-7-8V30a8 8 0 0 1 8-8ZM40 39h28M40 50h14',
  chart: 'M26 70h58M33 59V46m14 13V34m14 25V43m14 16V23',
  pin: 'M55 77C45 64 33 53 33 39a22 22 0 1 1 44 0c0 14-12 25-22 38ZM63 39a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
  mic: 'M44 28a11 11 0 1 1 22 0v15a11 11 0 1 1-22 0ZM33 42a22 22 0 1 0 44 0M55 64v13m-10 0h20',
  report: 'M33 23h44v55H33ZM44 37h22M44 50h22M44 63h13',
  people: 'M55 42a11 11 0 1 0 0-22 11 11 0 0 0 0 22ZM36 72v-4a19 16 0 0 1 38 0v4zM30 43a8 8 0 0 1 0-16m-8 39v-3q0-9 10-10M80 43a8 8 0 0 0 0-16m8 39v-3q0-9-10-10',
  shield: 'M55 17q11 9 23 10v19q0 17-23 32Q32 63 32 46V27q12-1 23-10ZM55 35v15m0 11v1',
}

const ticket = 'M11 23h89a7 7 0 0 1 7 7v12a9 9 0 0 0 0 18v12a7 7 0 0 1-7 7H11a7 7 0 0 1-7-7V60a9 9 0 0 0 0-18V30a7 7 0 0 1 7-7Z'

export function CardIllustration({ art }: { art: CardArt }) {
  const id = useId()
  const [hi, colour, dark] = colours[art]
  const paint = (name: string) => 'url(#' + id + name + ')'
  const face = paint('face'), rim = paint('rim'), edge = paint('edge'), glass = paint('glass')
  return (
    <span className="id-illustration" data-art={art} aria-hidden="true" style={{ color: colour }}>
      <svg viewBox="0 0 126 110" fill="none" strokeLinecap="round" strokeLinejoin="round" focusable="false">
        <defs>
          <linearGradient id={id + 'face'} x2=".85" y2="1">
            <stop stopColor={hi} /><stop offset=".18" stopColor={colour} /><stop offset=".76" stopColor={dark} /><stop offset="1" stopColor={colour} />
          </linearGradient>
          <linearGradient id={id + 'glass'} x1=".2" y1="0" x2=".85" y2="1">
            <stop stopColor={colour} stopOpacity=".84" /><stop offset=".36" stopColor={dark} stopOpacity=".94" />
            <stop offset=".89" stopColor={ink.reflection} stopOpacity=".87" /><stop offset="1" stopColor={dark} />
          </linearGradient>
          <linearGradient id={id + 'rim'} x1="0" y1="0" x2=".8" y2="1">
            <stop stopColor="white" /><stop offset=".29" stopColor={colour} /><stop offset=".51" stopColor={hi} />
            <stop offset=".64" stopColor={dark} /><stop offset="1" stopColor={colour} />
          </linearGradient>
          <linearGradient id={id + 'edge'}>
            <stop stopColor={dark} /><stop offset=".13" stopColor={colour} /><stop offset=".23" stopColor={hi} />
            <stop offset=".34" stopColor={colour} /><stop offset=".72" stopColor={dark} /><stop offset=".98" stopColor={colour} />
          </linearGradient>
        </defs>
        {art === 'badge' ? <g transform="translate(6 3) rotate(-13 55 51) skewX(4)">
          <rect x="20" y="12" width="82" height="59" rx="9" fill={glass} stroke={rim} transform="rotate(13 64 37)" />
          <rect x="7" y="26" width="89" height="61" rx="9" fill={edge} stroke={dark} />
          <rect x="5" y="22" width="89" height="61" rx="9" fill={glass} stroke={rim} strokeWidth="1.6" />
          <path d="M5 31a9 9 0 0 1 9-9h71a9 9 0 0 1 9 9v2H5Z" fill={edge} />
          <path d="M14 30h18m4 0h6" stroke={dark} strokeWidth="2" />
          <rect x="14" y="40" width="32" height="35" rx="5" fill={ink.shadow} fillOpacity=".45" stroke={colour} strokeOpacity=".7" />
          <circle cx="30" cy="51" r="7" fill={hi} />
          <path d="M18 70q1-10 12-10t12 10" fill={rim} />
          <path d="M54 46h29m-29 8h19m-19 8h23" stroke={hi} strokeOpacity=".9" strokeWidth="3" />
          <path d="M55 72h1m4 0h1m4 0h1m4 0h1" stroke={colour} strokeWidth="2" />
          <path d="M12 23h44L21 82h-7q-8 0-8-8V31q0-6 6-8Z" fill="white" opacity=".12" />
        </g> : art === 'payment' ? <>
          <g transform="translate(4 -3) rotate(-18 58 51)">
            <rect x="12" y="20" width="90" height="59" rx="9" fill={edge} />
            <rect x="10" y="17" width="90" height="59" rx="9" fill={glass} stroke={rim} strokeWidth="1.5" />
            <rect x="19" y="29" width="18" height="14" rx="4" fill={edge} stroke={hi} />
            <path d="M25 29v4l-2 2v3l3 2v3m5-14v4l2 2v3l-3 2v3" stroke={dark} />
            <path d="M21 54h9m6 0h9m6 0h9m-39 9h20" stroke={hi} strokeWidth="3.3" />
            <path d="M52 17h20L48 76H28Z" fill={hi} opacity=".11" />
          </g>
          {[0, 1, 2].map(n => <g key={n} transform={'translate(0 ' + -11 * n + ')'}>
            <path d="M60 83v8a27 10 0 0 0 54 0v-8Z" fill={edge} stroke={dark} />
            <ellipse cx="87" cy="83" rx="27" ry="10" fill={face} stroke={hi} strokeWidth="1.2" />
            <ellipse cx="87" cy="83" rx="21" ry="7" stroke={dark} />
            <ellipse cx="87" cy="83" rx="13" ry="4" fill={hi} opacity=".48" />
          </g>)}
        </> : art === 'ticket' ? <g transform="translate(7 5) rotate(-16 55 51)">
          <path d={ticket} transform="translate(-2 -7) rotate(13 55 51)" stroke={rim} fill={glass} />
          <path d={ticket} transform="translate(0 4)" fill={edge} />
          <path d={ticket} stroke={rim} strokeWidth="1.5" fill={glass} />
          <path d="M38 31l5.5 12 13 1.6-9.6 9.2L49.5 67 38 60.5 26.5 67 29 53.8l-9.6-9.2 13-1.6Z" fill={rim} stroke={hi} />
          <path d="M71 23v56" stroke={hi} strokeDasharray="3 5" strokeWidth="2" />
          <path d="M81 33v35m4-35v35m7-35v35m5-35v35" stroke={hi} strokeWidth="1.5" />
          <path d="M88 33v35" stroke={colour} strokeWidth="3" />
          <path d="M53 24h18L42 78H23Z" fill="white" opacity=".12" />
        </g> : art === 'refund' ? <g transform="translate(9 1) rotate(10 54 54) skewY(-6)">
          <circle cx="64" cy="59" r="40" fill={edge} />
          <circle cx="58" cy="58" r="40" fill={glass} stroke={rim} strokeWidth="2" />
          <circle cx="58" cy="58" r="34" stroke={colour} strokeOpacity=".55" />
          <path d="M58 32v26l16 9" stroke={hi} strokeWidth="5" />
          <circle cx="58" cy="58" r="4" fill={hi} />
          <path d="M58 83v3m27-28h2M31 58h-2" stroke={colour} strokeWidth="3" />
          <path d="M42 13A49 49 0 0 0 12 77l3 6m-2-22 2 22-18-9" stroke={edge} strokeWidth="6.5" />
          <path d="M42 11A49 49 0 0 0 12 75" stroke={hi} strokeWidth="1.3" />
        </g> : art === 'film' ? <g transform="rotate(-9 64 55)">
          <rect x="20" y="42" width="90" height="56" rx="8" fill={edge} />
          <rect x="18" y="39" width="90" height="56" rx="8" fill={glass} stroke={rim} strokeWidth="1.5" />
          <path d="M53 55q0-4 4-2l22 13q3 2 0 4L57 83q-4 2-4-2Z" fill={rim} stroke={hi} />
          <g transform="rotate(-13 18 40)">
            <rect x="18" y="22" width="90" height="17" rx="4" fill={glass} stroke={rim} strokeWidth="1.5" />
            <path d="M25 38l12-15h14L39 38Zm26 0 12-15h14L65 38Zm26 0 12-15h14L91 38Z" fill={rim} />
          </g>
          <circle cx="25" cy="40" r="5" fill={edge} /><path d="M25 45h75" stroke={colour} />
        </g> : art === 'truck' ? <g transform="translate(0 3) rotate(-8 63 55)" stroke={rim} strokeWidth="1.5">
          <path fill={edge} d="M12 30 33 16h52v53L65 82H12Z" />
          <path fill={face} d="M12 30 33 16h52L65 30Z" />
          <rect x="12" y="30" width="54" height="51" rx="4" fill={glass} />
          <path d="M20 46h32m-32 9h20" stroke={hi} strokeWidth="4" />
          <path d="M69 43h19l14 20v19H69Z" fill={glass} />
          <path d="M69 43 86 31h17l14 20-15 12-14-20Z" fill={face} />
          <path d="M91 44l13-10 10 16-12 9Z" fill={dark} />
          <path d="M74 49h12l9 13H74Z" fill={dark} />
          <path d="m102 63 15-12v20l-15 11Z" fill={edge} />
          {[33,84].map(x => <g key={x}>
            <circle cx={x + 3} cy="81" r="11" fill={dark} />
            <circle cx={x} cy="82" r="11" fill={ink.tyre} />
            <circle cx={x} cy="82" r="5" fill={rim} />
          </g>)}
        </g> : art === 'tasks' ? <g transform="rotate(12 60 52)" stroke={rim} strokeWidth="1.6">
          <rect x="29" y="16" width="73" height="87" rx="10" fill={edge} />
          <rect x="24" y="13" width="73" height="87" rx="10" fill={glass} />
          <rect x="44" y="6" width="32" height="18" rx="7" fill={face} />
          <path d="M54 14h12" stroke={hi} strokeWidth="3" />
          {[39,58,77].map(y => <path key={y} d={'M36 '+y+'l4 4 8-10m11 5h24'} stroke={hi} strokeWidth="4" />)}
        </g> : art === 'box' ? <g stroke={rim} strokeWidth="1.5">
          <path d="M14 31 60 9l51 20-48 24Z" fill={face} />
          <path d="m14 31 49 22v49L14 78Z" fill={glass} />
          <path d="m63 53 48-24v49l-48 24Z" fill={glass} />
          <path d="m63 53 48-24v49l-48 24Z" fill={ink.shade} stroke={colour} opacity=".4" />
          <path d="M31 23 81 45v20l7-7 7 1V37L46 16Z" fill={rim} strokeWidth=".75" />
          <path d="m24 61 19 9m-19-2 10 5" stroke={hi} strokeWidth="3" />
        </g> : <g transform="translate(0 5) rotate(-12 56 50) skewX(6)">
          <rect x="15" y="11" width="86" height="84" rx="20" fill={edge} />
          <rect x="12" y="6" width="86" height="84" rx="19" stroke={rim} strokeWidth="2" fill={glass} />
          <path d={signs[art]} stroke={hi} strokeWidth="5.5" />
        </g>}
      </svg>
    </span>
  )
}
