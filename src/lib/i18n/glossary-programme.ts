import type { Lang } from './lang'

/**
 * English for the labels the code of the programme builds from a template and stores in Romanian: the coaches of the test programme, the tasks
 * of a slot, the tasks the teams get when the organiser decides on an artist's notice, the notice a ticket gets, what a fan may choose, what the
 * ticket says after the choice and what a refused choice says. The name of an act, of a stage, of a supplier and of a benefit is a name: it stays
 * as the data has it. A label that is plain stored text with no template (a contract sentence, a benefit's name) is not here. A text not listed
 * comes back unchanged.
 */
const MONTHS: Readonly<Record<string, string>> = { ianuarie: 'January', februarie: 'February', martie: 'March', aprilie: 'April', mai: 'May', iunie: 'June', iulie: 'July', august: 'August', septembrie: 'September', octombrie: 'October', noiembrie: 'November', decembrie: 'December' }

/** „8 iulie, 21:30” as „8 July, 21:30”; anything else as it came. */
const when = (s: string): string => s.replace(/^(\d{1,2}) ([a-zăâîșț]+)(, \d{2}:\d{2})?$/, (m, d: string, mo: string, hm?: string) => (MONTHS[mo] ? `${d} ${MONTHS[mo]}${hm ?? ''}` : m))
/** „2027-07-09” as „9 July 2027”; anything else as it came. */
const day = (s: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s)
  const month = m ? Object.values(MONTHS)[Number(m[2]) - 1] : undefined
  return m && month ? `${Number(m[3])} ${month} ${m[1]}` : s
}

const EXACT: Readonly<Record<string, string>> = {
  // what a fan may choose
  'Anulează concertul': 'Cancel the concert',
  'Biletul valabil într-o altă zi': 'The ticket valid on another day',
  'Un beneficiu din partea festivalului': 'A benefit from the festival',
  'O cerere de rambursare': 'A refund request',
  'să folosești biletul într-o altă zi din program': 'use the ticket on another day of the programme',
  'un beneficiu din partea festivalului (un upgrade sau un credit pe brățară, cât timp sunt în stoc)': 'a benefit from the festival (an upgrade or a credit on the wristband, while they are in stock)',
  'să ceri rambursarea; cererea ajunge la un om din echipa de suport, care o analizează, iar nimic nu se rambursează automat': 'ask for a refund; the request reaches a person on the support team, who looks at it, and nothing is refunded automatically',
  // after the choice
  'Cererea ta de rambursare a ajuns la echipa de suport. Un om o analizează și îți scrie; deocamdată nu s-a hotărât nimic.': 'Your refund request has reached the support team. A person looks at it and writes to you; nothing has been decided yet.',
  // a refused choice
  'Rolul tău nu are voie să facă asta.': 'Your role is not allowed to do this.',
  'Nu am găsit biletul cu acest cod.': 'We could not find the ticket with this code.',
  'Pentru biletul acesta nu e nicio alegere de făcut.': 'There is no choice to make for this ticket.',
  'Alege una dintre variantele de pe bilet.': 'Choose one of the options on the ticket.',
  'Varianta aceasta nu e printre cele oferite pentru biletul tău.': 'This option is not among those offered for your ticket.',
  'Ai ales deja pentru acest bilet. Alegerea nu se mai schimbă aici.': 'You have already chosen for this ticket. The choice can no longer be changed here.',
  'Alege o zi din program, alta decât cea de acum.': 'Choose a day of the programme, other than the current one.',
  'Alege unul dintre beneficiile din listă.': 'Choose one of the benefits in the list.',
  // the tasks of the teams
  'Analizează cererile de rambursare: le hotărăște un om, nimic nu se rambursează automat': 'Review the refund requests: a person decides them, nothing is refunded automatically',
}

type Rule = readonly [RegExp, (m: RegExpExecArray, tr: (s: string) => string) => string]

const RULES: readonly Rule[] = [
  // the coaches and the tasks of the test programme
  [/^Autocar spre (.+)$/, (m) => `Coach to ${m[1]}`],
  [/^Autocar de întoarcere, seara de (\d{1,2}) ([a-zăâîșț]+)$/, (m) => `Return coach, evening of ${m[1]} ${MONTHS[m[2]] ?? m[2]}`],
  [/^Probă de sunet pentru (.+)$/, (m) => `Sound check for ${m[1]}`],
  [/^Primirea și cazarea trupei (.+)$/, (m) => `Welcoming and lodging the band ${m[1]}`],
  [/^Pregătirea camerei de backstage și a cinei pentru (.+)$/, (m) => `Preparing the backstage room and the dinner for ${m[1]}`],
  // the tasks the teams get from a decision
  [/^Anulează sau reprogramează „(.+)”: concertul „(.+)” nu mai are loc$/, (m, tr) => `Cancel or reschedule “${tr(m[1])}”: the concert “${m[2]}” is no longer on`],
  [/^Verifică „(.+)” pentru „(.+)”, care cântă în locul lui „(.+)”$/, (m, tr) => `Check “${tr(m[1])}” for “${m[2]}”, who play in place of “${m[3]}”`],
  [/^Reprogramează „(.+)” la (.+)$/, (m, tr) => `Reschedule “${tr(m[1])}” to ${when(m[2])}`],
  [/^Confirmă furnizorului de transport că pentru „(.+)” nu e nimic de schimbat$/, (m) => `Confirm to the transport supplier that nothing needs to change for “${m[1]}”`],
  [/^Scoate „(.+)” din planul de scenă și de sunet, scena (.+)$/, (m) => `Take “${m[1]}” out of the stage and sound plan, stage ${m[2]}`],
  [/^Pregătește scena (.+) pentru „(.+)” \(cerințe tehnice noi\)$/, (m) => `Prepare stage ${m[1]} for “${m[2]}” (new technical requirements)`],
  [/^Mută proba de sunet și lumina pentru „(.+)” la (.+)$/, (m) => `Move the sound check and the lighting for “${m[1]}” to ${when(m[2])}`],
  [/^Publică anularea concertului „(.+)” și actualizează programul public$/, (m) => `Publish the cancellation of the concert “${m[1]}” and update the public programme`],
  [/^Anunță că „(.+)” cântă în locul lui „(.+)”$/, (m) => `Announce that “${m[1]}” is playing in place of “${m[2]}”`],
  [/^Anunță noua oră a lui „(.+)” pe canalele festivalului$/, (m) => `Announce the new time of “${m[1]}” on the festival's channels`],
  [/^Actualizează (\d+) (materialul de campanie legat|materialele de campanie legate) de „(.+)”$/, (m) => `Update ${m[1]} linked campaign ${m[2] === 'materialul de campanie legat' ? 'material' : 'materials'} of “${m[3]}”`],
  [/^Răspunde fanilor cu bilet de o zi pentru (\S+): (\d+) (bilet anunțat|bilete anunțate)$/, (m) => `Reply to the fans with a one-day ticket for ${day(m[1])}: ${m[2]} ${m[3] === 'bilet anunțat' ? 'ticket' : 'tickets'} notified`],
  // the notice on a ticket
  [/^Concertul „(.+)” de pe scena (.+?), (\d{1,2} [a-zăâîșț]+, \d{2}:\d{2}), nu va mai avea loc\.(?: Poți alege: (.+)\. Alegerea o faci pe biletul tău\.)?$/, (m, tr) => `The concert “${m[1]}” on stage ${m[2]}, ${when(m[3])}, will no longer take place.${choicesEn(m[4], tr)}`],
  [/^Programul s-a schimbat: în locul lui „(.+)”, pe scena (.+?), (\d{1,2} [a-zăâîșț]+, \d{2}:\d{2}), cântă „(.+)”\.(?: Poți alege: (.+)\. Alegerea o faci pe biletul tău\.)?$/, (m, tr) => `The programme has changed: in place of “${m[1]}”, on stage ${m[2]}, ${when(m[3])}, “${m[4]}” is playing.${choicesEn(m[5], tr)}`],
  [/^Programul s-a schimbat: „(.+)”, de pe scena (.+?), nu mai începe pe (\d{1,2} [a-zăâîșț]+, \d{2}:\d{2}), ci pe (\d{1,2} [a-zăâîșț]+, \d{2}:\d{2})\.(?: Poți alege: (.+)\. Alegerea o faci pe biletul tău\.)?(?: Pentru întrebări despre bilet, scrie-ne la Suport\.)?$/, (m, tr) => `The programme has changed: “${m[1]}”, on stage ${m[2]}, no longer starts on ${when(m[3])}, but on ${when(m[4])}.${choicesEn(m[5], tr)}${/Pentru întrebări despre bilet/.test(m[0]) ? ' For questions about the ticket, write to Support.' : ''}`],
  // what the organiser picked (the label of the option, kept on the artist's notice)
  [/^Mută cu (\d+)(?: de)? (minute|minut)(?:, cel mai apropiat interval liber \(cu (\d+)(?: de)? (?:minute|minut) s-ar suprapune\))?$/, (m) => `Move by ${m[1]} ${m[2] === 'minut' ? 'minute' : 'minutes'}${m[3] ? `, the nearest free slot (by ${m[3]} minutes it would overlap)` : ''}`],
  [/^Mută în alt interval liber: (\d{1,2} [a-zăâîșț]+, \d{2}:\d{2}), (.+)$/, (m) => `Move to another free slot: ${when(m[1])}, ${m[2]}`],
  [/^Înlocuiește cu (.+)$/, (m) => `Replace with ${m[1]}`],
  // after the choice
  [/^Biletul tău e acum valabil pe (\S+)\.$/, (m) => `Your ticket is now valid on ${day(m[1])}.`],
  [/^Ai ales (.+)\. L-am trecut pe biletul tău\.$/, (m) => `You chose ${m[1] === 'un beneficiu' ? 'a benefit' : m[1]}. We put it on your ticket.`],
  // a refused choice
  [/^Textul poate avea cel mult (\d+) de caractere\.$/, (m) => `The text can have at most ${m[1]} characters.`],
  [/^Nu mai e stoc pentru (.+)\.$/, (m) => `There is no more stock for ${m[1]}.`],
  // the support case a refund request opens
  [/^Cerere de rambursare după schimbarea programului(?: \(„(.+)”\))?\.(?: Nota fanului: ([\s\S]+))?$/, (m) => `Refund request after the programme change${m[1] ? ` (“${m[1]}”)` : ''}.${m[2] ? ` The fan's note: ${m[2]}` : ''}`],
]

const EXPLAIN = ['să folosești biletul într-o altă zi din program', 'un beneficiu din partea festivalului (un upgrade sau un credit pe brățară, cât timp sunt în stoc)', 'să ceri rambursarea; cererea ajunge la un om din echipa de suport, care o analizează, iar nimic nu se rambursează automat'] as const

/** The explanations of the choices in a notice, as English after „ You can choose: ”. One of them has a „; ” inside, so they are replaced by their text, not split. */
function choicesEn(list: string | undefined, tr: (s: string) => string): string {
  if (!list) return ''
  return ` You can choose: ${EXPLAIN.reduce((out, ro) => out.replace(ro, tr(ro)), list)}. The choice is made on your ticket.`
}

export function lookupProgramme(text: string): string | null {
  if (EXACT[text] !== undefined) return EXACT[text]
  for (const [re, f] of RULES) {
    const m = re.exec(text)
    if (m) return f(m, (s) => lookupProgramme(s) ?? s)
  }
  return null
}

export const trProgramme = (lang: Lang, text: string): string => (lang === 'ro' ? text : (lookupProgramme(text) ?? text))
export const knownProgramme = (text: string): boolean => lookupProgramme(text) !== null
