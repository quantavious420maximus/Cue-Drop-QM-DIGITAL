import { translate } from './index'
import { formatNumber, type Lang } from './lang'

/**
 * The English of the sentences the safety domain builds in Romanian: the reasons and steps, the zone of an evacuation, the plan's
 * assumptions and team tasks, the two confirmation questions, who started it, and the refusals the server sends back. The domain answers
 * once, in Romanian, for every screen; the screen (or QM, for a person who asks in English) turns it into English here. Exact strings first,
 * then templates whose names and numbers are kept (names are data; numbers are written the English way). Unknown text comes back unchanged.
 */

/** `12.345` (Romanian thousands) as `12,345`. */
const n = (s: string): string => formatNumber('en', Number(s.replace(/[.\s ]/g, '')))
/** `2,5` (Romanian decimal comma) as `2.5`. */
const dec = (s: string): string => s.replace(',', '.')

const REASONS = ['exercitiu', 'incendiu', 'furtuna', 'securitate', 'aglomeratie', 'altul'] as const
const STEPS = ['atentie', 'actiune', 'oprire'] as const

const EXACT: Record<string, string> = {
  ...Object.fromEntries(REASONS.map((r) => [translate('ro', `safe.reason.${r}`), translate('en', `safe.reason.${r}`)])),
  ...Object.fromEntries(STEPS.map((k) => [translate('ro', `safe.step.${k}`), translate('en', `safe.step.${k}`)])),
  'Toată incinta': 'Whole site',
  Organizator: 'Organiser',
  Proprietar: 'Owner',
  'Sesiune necunoscută': 'Unknown session',
  // notes of a plan and of an evacuation in force
  'Plan de demo. Decizia de evacuare aparține responsabilului de siguranță; platforma doar calculează și propune. Lățimile porților, viteza de mers și suprafețele sunt ipoteze de demo.':
    'Demo plan. The decision to evacuate belongs to the safety officer; the platform only calculates and proposes. Gate widths, walking speed and areas are demo assumptions.',
  'Plan de demo: decizia aparține responsabilului de siguranță, platforma doar calculează și propune.': 'Demo plan: the decision belongs to the safety officer, the platform only calculates and proposes.',
  // assumptions that carry no number
  'Lungimile vin de pe harta ilustrată, care nu e la scară: sunt estimări din suprafața anunțată de 21 ha.': 'Lengths come from the illustrated map, which is not to scale: they are estimates from the announced area of 21 ha.',
  'La o evacuare a întregii incinte nu se contează oamenii din camping și parcări.': 'An evacuation of the whole site does not count the people in the campsite and car parks.',
  'Nu se contează oamenii din afara sectoarelor evacuate.': 'People outside the evacuated sectors are not counted.',
  // team tasks
  'Oprește accesul în zonă: nimeni nu mai intră': 'Close access to the zone: nobody else goes in',
  // refusals
  'Doar proprietarul, organizatorul și șeful siguranței pot porni sau opri o evacuare.': 'Only the owner, the organiser and the head of safety can start or stop an evacuation.',
  'Alege un motiv din listă.': 'Pick a reason from the list.',
  'Scrie motivul.': 'Write the reason.',
  'O evacuare este deja în curs. Oprește-o întâi.': 'An evacuation is already under way. Stop it first.',
  'O evacuare este deja în curs.': 'An evacuation is already under way.',
  'Nicio evacuare nu e în curs.': 'No evacuation is under way.',
  'Evacuarea asta nu mai e în curs.': 'That evacuation is no longer under way.',
  'Confirmarea nu mai e valabilă. Cere din nou planul.': 'The confirmation is no longer valid. Ask for the plan again.',
  'Confirmarea nu mai e valabilă. Cere din nou.': 'The confirmation is no longer valid. Ask again.',
  'Confirmarea asta a fost deja folosită.': 'That confirmation has already been used.',
  'Zona aleasă nu există sau nu are un sector pe hartă.': 'The chosen zone does not exist or has no sector on the map.',
  'Terenul nu are nicio poartă, deci nu există ieșiri pe care să se calculeze un plan.': 'The ground has no gates, so there are no exits to work a plan out on.',
  'Nu pot calcula planul.': 'I cannot work out the plan.',
  'Treptele trebuie să crească: atenție, apoi acțiune, apoi oprire intrări, cu cel puțin 0,1 între ele.': 'The steps must go up: attention, then action, then entry stop, at least 0.1 apart.',
  'Rolul tău nu are voie să facă asta.': 'Your role is not allowed to do that.',
  'Site-ul nu este configurat.': 'The site is not configured.',
  'Nu s-a putut trimite. Încearcă din nou.': 'Could not send. Try again.',
}

const RULES: [RegExp, (m: RegExpExecArray) => string][] = [
  [/^Sectorul scenei (.+)$/, (m) => `Sector of ${m[1]}`],
  [/^(.+) \(sectorul scenei (.+)\)$/, (m) => `${m[1]} (sector of ${m[2]})`],
  [/^Fluxul printr-o ieșire: (\d+) persoane pe metru de lățime pe minut pe teren plat \(Green Guide, citat de sgsa\.org\.uk; ediția de verificat\)\.$/, (m) => `Flow through an exit: ${m[1]} people per metre of width per minute on level ground (Green Guide, as cited by sgsa.org.uk; edition to be checked).`],
  [/^Lățimile porților \(([\d,]+) m intrările, ([\d,]+) m culoarele Fast Lane\) sunt ipoteze de demo: harta oficială nu le dă\.$/, (m) => `Gate widths (${dec(m[1])} m for the entrances, ${dec(m[2])} m for the Fast Lane corridors) are demo assumptions: the official map does not give them.`],
  [/^Viteza de mers ([\d,]+) m\/s și o reacție de (\d+) de secunde sunt ipoteze de demo\.$/, (m) => `A walking speed of ${dec(m[1])} m/s and a reaction time of ${m[2]} seconds are demo assumptions.`],
  [/^Deschide (.+) ca ieșire și ține culoarul liber$/, (m) => `Open ${m[1]} as an exit and keep the corridor clear`],
  [/^Ghidează publicul spre (.+), fără să oprești fluxul$/, (m) => `Guide the audience towards ${m[1]} without stopping the flow`],
  [/^(.+), dat vocal, prin QM$/, (m) => `${en(m[1])}, by voice, through QM`],
  [
    /^(EXERCIȚIU\. )?Confirmi evacuarea „(.+)”, motiv: (.+)\? Se mută ([\d.\s ]+) de oameni \(estimare (din Live|simulată)\), timp estimat ([\d,]+) minute\. Decizia aparține responsabilului de siguranță\.$/,
    (m) => `${m[1] ? 'DRILL. ' : ''}Confirm the evacuation of “${en(m[2])}”, reason: ${en(m[3]).toLowerCase()}? ${n(m[4])} people move (${m[5] === 'din Live' ? 'estimate from Live' : 'simulated estimate'}), estimated time ${dec(m[6])} minutes. The decision belongs to the safety officer.`,
  ],
  [/^(EXERCIȚIU\. )?Confirmi încheierea evacuării „(.+)”\? Zona se consideră sigură, iar anunțul către participanți se retrage\.$/, (m) => `${m[1] ? 'DRILL. ' : ''}Confirm ending the evacuation of “${en(m[2])}”? The zone is considered safe, and the announcement to participants is withdrawn.`],
  [/^Pragul „(.+)” trebuie să fie un număr\.$/, (m) => `The “${en(m[1])}” threshold must be a number.`],
  [/^Pragul „(.+)” poate fi între ([\d,]+) și ([\d,]+) persoane pe m²\.$/, (m) => `The “${en(m[1])}” threshold can be between ${dec(m[2])} and ${dec(m[3])} people per m².`],
]

function en(text: string): string {
  const exact = EXACT[text]
  if (exact !== undefined) return exact
  for (const [re, build] of RULES) {
    const m = re.exec(text)
    if (m) return build(m)
  }
  return text
}

/** `text` in `lang`: unchanged in Romanian, in English when this glossary knows it, unchanged otherwise (names, text a person wrote). */
export function trSafety(lang: Lang, text: string): string {
  return lang === 'ro' || !text ? text : en(text)
}

/** Whether the glossary has an English for `text`, for the tests. */
export function knownSafety(text: string): boolean {
  return EXACT[text] !== undefined || RULES.some(([re]) => re.test(text))
}
