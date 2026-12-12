import { trScenario } from './glossary-scenarios'
import { formatMoney, formatNumber, type Lang } from './lang'

/**
 * The English of the sentences Event Control's domain builds in Romanian (counters, issue headlines, actions and their effects, forecast
 * lines, the ticker, zone facts, chips). The domain answers once, in Romanian, for every screen and every poll; the browser turns what it
 * shows into English here. Exact strings first, then templates whose captured names and numbers are kept (names are data and never change;
 * numbers are written the English way). Text nobody here knows comes back unchanged. Never pass text a person wrote (messages, notes).
 */

const n = (s: string): string => formatNumber('en', Number(s))
/** `2,18` (Romanian decimal comma) as `2.18`. */
const dec = (s: string): string => s.replace(',', '.')
/** `416.600,00 lei` as `RON 416,600`. */
const lei = (s: string): string => {
  const m = /^([\d.]+)(?:,(\d{1,2}))? lei$/.exec(s.trim())
  if (!m) return s
  const minor = Number(m[1].replace(/\./g, '')) * 100 + Number((m[2] ?? '0').padEnd(2, '0'))
  return formatMoney('en', minor)
}
const pl = (count: string | number, one: string, many: string): string => (Number(count) === 1 ? one : many)

const EXACT: Record<string, string> = {
  // counters
  'Intrați': 'Entered',
  'În incintă': 'Inside',
  'Cea mai aglomerată zonă': 'Busiest zone',
  'Probleme deschise': 'Open issues',
  'Oameni de tură': 'Staff on shift',
  'Cel mai mic stoc': 'Lowest stock',
  'Blocuri indisponibile': 'Toilet blocks out of order',
  'de la deschidere': 'since opening',
  'în partea ta': 'in your area',
  'toată organizația': 'whole organisation',
  'niciun bar în partea ta': 'no bar in your area',
  'toate în funcțiune': 'all working',
  'nicio zonă': 'no zone',
  'nu a sosit niciun eveniment': 'no event has arrived',
  'Oameni în zonă': 'People in zone',
  'Probleme în zonă': 'Issues in zone',
  'De tură în zonă': 'On shift in zone',
  'capacitate nepublicată': 'capacity not published',
  'fără cifră pentru această zonă': 'no figure for this zone',
  'deschise acum, în partea ta': 'open now, in your area',
  'toate departamentele': 'all departments',
  // zone types
  'Sector': 'Sector',
  'Zonă de mâncare': 'Food area',
  'Zonă VIP': 'VIP area',
  'Zonă de joacă': 'Play area',
  'Parc de distracții': 'Amusement park',
  'Spital de campanie': 'Field hospital',
  'Camping': 'Camping',
  'Parcare': 'Car park',
  'Stație de autocare': 'Coach station',
  'Drop-off': 'Drop-off',
  'Heliport': 'Heliport',
  'Perimetru': 'Perimeter',
  // what the organisers made public about the zones
  'Capacitate': 'Capacity',
  'nepublicată': 'not published',
  'organizatorii nu au anunțat-o': 'the organisers have not announced it',
  'Ce spune ghidul': 'What the guide says',
  'parcare păzită, zone de parcare și zone de lăsare a pasagerilor (drop-off)': 'guarded parking, parking areas and passenger drop-off areas',
  'ghidul organizatorilor': 'the organisers\' guide',
  'Suprafață': 'Area',
  'aprox. 21 hectare': 'about 21 hectares',
  'presă, 2026 (anunțat public)': 'press, 2026 (announced publicly)',
  'Public anunțat pe zi': 'Announced audience per day',
  'aprox. 150.000 (anunțat de organizatori)': 'about 150,000 (announced by the organisers)',
  'TVR Info și Rador, iulie 2026; o altă sursă spune 30.000 până la 80.000': 'TVR Info and Rador, July 2026; another source says 30,000 to 80,000',
  'Operator': 'Operator',
  'LUN.R CAMP': 'LUN.R CAMP',
  '3×3 m': '3×3 m',
  'pagina publică de camping a organizatorilor': 'the organisers\' public camping page',
  'Distanța până la festival': 'Distance to the festival',
  'la 200 m de punctul de acces în festival': '200 m from the festival entry point',
  'Parcelă pentru cort propriu': 'Pitch for your own tent',
  'Loc pentru campervan': 'Campervan pitch',
  '4×8 m, cel mult 4 pasageri': '4×8 m, at most 4 passengers',
  'Tipuri de cazare': 'Accommodation types',
  'cort pre-montat (2 pers.), glamping (2 sau 4 pers.), Squad Cabin (4), container (2 sau 4), Premium Studio (2), Tiny House (2 până la 4), container extensibil (4 până la 6)':
    'pre-pitched tent (2 people), glamping (2 or 4 people), Squad Cabin (4), container (2 or 4), Premium Studio (2), Tiny House (2 to 4), expandable container (4 to 6)',
  'Autobuze shuttle': 'Shuttle buses',
  'peste 100 de autobuze': 'over 100 buses',
  'site-ul oficial': 'the official website',
  // actions, effects, progress
  'Anunț pe ecrane și de la scenă': 'Announce on screens and from the stage',
  'Deschide o trecere spre scenă': 'Open a passage to the stage',
  'oamenii ajung pe alei și preiau situația raportată': 'the team reaches the paths and takes over the reported situation',
  'publicul de aproape află ce se întâmplă': 'people nearby learn what is happening',
  'publicul de la scenă află ce se întâmplă, fără să se schimbe programul': 'the audience at the stage learns what is happening, with no change to the line-up',
  'Zona s-a degajat': 'The area has cleared',
  'Prima acțiune: problema e preluată': 'First action: the issue is taken on',
  'Decizie': 'Decision',
  // density steps and their procedure texts (demo texts)
  'Atenție': 'Watch',
  'Acțiune': 'Action',
  'Oprire intrări': 'Entry stopped',
  'Se opresc intrările în sector și, dacă densitatea nu scade, responsabilul de siguranță hotărăște dacă se oprește programul sau se evacuează o parte din sector.':
    'Entry to the sector stops and, if the density does not fall, the safety officer decides whether to stop the show or evacuate part of the sector.',
  'Crowd management urmărește sectorul din minut în minut și pregătește oamenii cei mai apropiați. Nu se schimbă nimic pentru public.':
    'Crowd management watches the sector minute by minute and gets the nearest staff ready. Nothing changes for the audience.',
  'Se reduce intrarea publicului în sector: echipa se mută la marginea lui, se face un anunț pe ecrane și de la scenă, se deschide un culoar de scurgere.':
    'Entry to the sector is slowed: the team moves to its edge, an announcement goes out on screens and from the stage, and an exit lane opens.',
  'Oprește intrările în sector, cere confirmarea responsabilului de siguranță și pregătește planul „Evacuare” pentru zonă.':
    'Stop entry to the sector, ask the safety officer to confirm and get the "Evacuation" plan ready for the zone.',
  'Pune echipa cea mai apropiată în așteptare lângă sector și verifică culoarele de ieșire.': 'Put the nearest team on standby by the sector and check the exit lanes.',
  'Trimite echipa la sector, anunță publicul să nu mai înainteze și deschide un culoar.': 'Send the team to the sector, tell the audience to stop moving forward and open a lane.',
  // forecast
  'ridicată': 'high',
  'medie': 'medium',
  // the ticker and the live notices
  'Decizie luată': 'Decision taken',
  'Decizie propusă': 'Decision proposed',
  'Decizie înlocuită': 'Decision replaced',
  'Posturi informate': 'Posts informed',
  'O preia cineva acum.': 'Someone is taking it on now.',
  'Problemă rezolvată': 'Issue resolved',
  // the prepared hard evening: the notices at the top of the room, the label and the report from the ground
  'Comanda de aprovizionare a fost trimisă': 'The restock order was sent',
  'Raportul echipei de securitate': 'Report from the security team',
  'Ajutoarele au ajuns la poartă': 'The help has arrived at the gate',
  'O persoană în stare de ebrietate a pornit un scandal și deranjează publicul din jur. (simulat)': 'A drunk person has started a row and is disturbing the public around. (simulated)',
  'Agent intervenție': 'Intervention agent',
  'Steward': 'Steward',
  'Cifrele au coborât sub prag.': 'The numbers dropped below the threshold.',
  'Program mutat': 'Set moved',
  'Programul s-a schimbat': 'The line-up changed',
  'Incident rezolvat': 'Incident resolved',
  'Sarcină terminată': 'Task done',
  'Sarcină preluată': 'Task taken on',
  'Un fan a ales': 'A fan chose',
  'Scanare nouă de aprobat': 'New scan to approve',
  'Acord retras în Studio': 'Consent withdrawn in Studio',
  'Lansare pornită': 'Launch started',
  'Coada e deschisă.': 'The queue is open.',
  'Lansare oprită': 'Launch stopped',
  'Coada s-a închis.': 'The queue has closed.',
  'Încercare oprită': 'Attempt stopped',
  'A fost trimisă în coada lentă.': 'It was sent to the slow queue.',
  'A primit un pas în plus de verificare.': 'It got an extra verification step.',
  'Clip trimis la verificare': 'Clip sent for review',
  'Vizualizările au crescut brusc, fără aprecieri sau comentarii pe măsură.': 'Views jumped suddenly, without likes or comments to match.',
  'Ofertă acceptată': 'Offer accepted',
  'Întrebare nouă la suport': 'New support question',
  'Caz deschis la suport': 'Support case opened',
  'Regulile se contrazic, deci decide un om.': 'The rules contradict each other, so a person decides.',
  'Răspunsul cere un om.': 'The answer needs a person.',
  'Regulă schimbată': 'Rule changed',
  'Se așteaptă confirmarea.': 'Waiting for confirmation.',
  'Bilet nou vândut': 'New ticket sold',
  // „Mesajul artistului”: what the organiser's, the artist's and the buyer's screens are told
  'A sosit portretul.': 'The portrait has arrived.',
  'Ascult-o și hotărăște: aprobi sau respingi.': 'Listen to it and decide: approve or reject.',
  'Proba ta e gata': 'Your sample is ready',
  'O vede și organizatorul. Aprobarea e a lui.': 'The organiser sees it too. The approval is theirs.',
  'Merge la mesajele de mulțumire pentru cumpărători. Alege și alte destinații, dacă vrei.': 'It goes to the thank-you messages for buyers. Choose other destinations too, if you like.',
  'Artistul vede motivul pe pagina lui.': 'The artist sees the reason on their page.',
  'Organizatorul a aprobat mesajul tău': 'The organiser approved your message',
  'Organizatorul a respins mesajul tău': 'The organiser rejected your message',
  'De acum cumpărătorii care te aleg primesc mesajul.': 'From now on the buyers who pick you get the message.',
  'Motivul e pe pagina ta.': 'The reason is on your page.',
  'Clipul unui cumpărător e gata': 'A buyer\'s clip is ready',
  'E pe biletul tău. Mesaj generat cu AI, cu acordul artistului.': 'It is on your ticket. Message generated with AI, with the artist\'s consent.',
  'Destinațiile probei aprobate': 'The destinations of the approved sample',
  'Proba aprobată nu merge nicăieri.': 'The approved sample goes nowhere.',
  'Hotărăște ce se întâmplă mai departe.': 'Decide what happens next.',
  'Praguri de densitate schimbate': 'Density thresholds changed',
  'Praguri de densitate puse înapoi pe valorile de pornire': 'Density thresholds reset to their starting values',
  'Proprietar': 'Owner',
  'Regie (exercițiu)': 'Regie (drill)',
  'Toată incinta': 'Whole site',
  // dispatch answers, handoffs, announcements
  'Sunt ocupat cu altceva': 'I\'m busy with something else',
  'Sunt la un incident': 'I\'m at an incident',
  'Sunt în pauză': 'I\'m on a break',
  'Sunt prea departe': 'I\'m too far away',
  'Alt motiv': 'Other reason',
  'Trimisă': 'Sent',
  'Primită': 'Received',
  'În lucru': 'In progress',
  'Închisă': 'Closed',
  'Refuzată': 'Refused',
  'toți participanții': 'all participants',
  'toți': 'everyone',
  // the programme
  'Miercuri 8 iulie': 'Wednesday 8 July',
  'Joi 9 iulie': 'Thursday 9 July',
  'Vineri 10 iulie': 'Friday 10 July',
  'Sâmbătă 11 iulie': 'Saturday 11 July',
  'Duminică 12 iulie': 'Sunday 12 July',
  'oră de demo': 'demo hours',
  'Sursa programului: presă, ediția 2026 (8 până la 12 iulie 2026), reluată în demo. Programul demo al ediției 2027 e în Logistică.': 'Line-up source: press, 2026 edition (8 to 12 July 2026), replayed in the demo. The demo programme of the 2027 edition is in Logistics.',
  'program nepublicat': 'line-up not published',
  // shifts, firms, contracts
  'Tura A, 07:00 până la 15:00': 'Shift A, 07:00 to 15:00',
  'Tura B, 15:00 până la 23:00': 'Shift B, 15:00 to 23:00',
  'Tura C, 23:00 până la 07:00': 'Shift C, 23:00 to 07:00',
  'Birou, 09:00 până la 18:00': 'Office, 09:00 to 18:00',
  'Pază': 'Security',
  'Curățenie și sanitar': 'Cleaning and sanitation',
  'Catering': 'Catering',
  'Tehnic': 'Technical',
  'Medical': 'Medical',
  'Transport': 'Transport',
  'Ciornă': 'Draft',
  'Semnat': 'Signed',
  'În derulare': 'Running',
  'Încheiat': 'Finished',
  // the data chip
  'Simulare': 'Simulation',
  'Toate numerele de pe acest ecran sunt inventate pentru demonstrație (date simulate).': 'Every number on this screen is made up for the demo (simulated data).',
  'Live · fără date': 'Live · no data',
  'Sursa live nu a primit încă niciun eveniment.': 'The live source has not received any event yet.',
  'Sursa live nu a primit încă niciun eveniment, deci nu e nimic de arătat. Pornește emițătorul din Regie sau conectează porțile, cashless-ul și aplicația.':
    'The live source has not received any event yet, so there is nothing to show. Start the emitter in Regie or connect the gates, the cashless system and the app.',
  // the time cursor
  'Acțiunile se fac doar în prezent': 'Actions only work in the present',
  'Deschide ceasul și alege „Continuă simularea” pentru a putea acționa.': 'Open the clock and choose “Run simulation” to take actions.',
  'Cu sursa live, trecutul e istoric înregistrat: acolo nu se lucrează. Acțiunile se fac doar în prezent.': 'With the live source the past is recorded history: nothing is done there. Actions only work in the present.',
  'Ceasul simulării e oprit. Pornește-l din comutatorul „Ceasul simulării oprit” și apoi alege momentul de lucru.': 'The simulation clock is stopped. Start it again from the “Simulation clock stopped” switch, then pick the moment to work from.',
  'Momentul nu poate fi citit.': 'The moment could not be read.',
  // the map: crowd quality, stage labels
  'Înaltă': 'High',
  'Economică': 'Eco',
  'fără program azi': 'no line-up today',
  'program încheiat azi': 'line-up over for today',
  // the organisation explorer
  'Organizația': 'Organisation',
  // the finance tab, the map layouts
  'Altele': 'Other',
  'Teren generic': 'Generic ground',
  'pătrat de test, fără decor': 'test square, no scenery',
  'așezare după harta publică 2026 · ediția următoare: 7\u201311 iulie 2027': 'layout from the public 2026 map · next edition: 7 to 11 July 2027',
}

const REPORT: Record<string, string> = { 'Coadă mare': 'Long queue', 'Lipsă stoc': 'Out of stock', 'Incident': 'Incident', 'Am nevoie de ajutor': 'Need help' }
const CHANNEL: Record<string, string> = { porți: 'gates', plăți: 'payments', stoc: 'stock', locație: 'location' }
const ISSUE_KIND: Record<string, string> = {
  'sector aglomerat': 'crowded sector',
  'coada poarta': 'gate queue',
  'stoc scazut': 'low stock',
  'bloc sanitar': 'toilet block',
  'intarziere artist': 'artist late',
  'coada inainte de scena': 'queue before the stage',
  'sector final noapte': 'sector, end of the night',
  'fluxuri incrucisate': 'crossing flows',
  'factura restanta': 'overdue invoice',
  'buget depasit': 'budget exceeded',
  'raport coada': 'queue report',
  'raport stoc': 'stock report',
  'raport incident': 'incident report',
  'raport ajutor': 'help request',
}

/** `12 de minute`, `1 minut`, `5 minute` as `12 minutes`. */
const minutes = (s: string): string => {
  const m = /^(\d+)(?: de)? minut[e]?$/.exec(s)
  return m ? `${n(m[1])} ${pl(m[1], 'minute', 'minutes')}` : s
}
const step = (s: string): string => EXACT[s] ?? s
/** An evacuation target: the whole site, a stage's sector, or a place (a name). */
const place = (s: string): string => EXACT[s] ?? s.replace(/^Sectorul scenei (.+)$/, 'Stage sector, $1')

type Rule = [RegExp, (m: RegExpExecArray) => string]

/** Templates, most specific first. A builder may hand a part back to `en` (a headline inside a ticker line). */
const RULES: Rule[] = [
  // counters
  [/^(\d+) au plecat$/, (m) => `${n(m[1])} left`],
  [/^și (\d+) ale altora la locurile tale$/, (m) => `plus ${n(m[1])} of others at your places`],
  [/^(\d+) operaționale · (\d+) financiare$/, (m) => `${n(m[1])} operational · ${n(m[2])} finance`],
  [/^(\d+)% din capacitatea de (\d+)$/, (m) => `${m[1]}% of ${n(m[2])} capacity`],
  [/^(.+) · ultimele primite$/, (m) => `${en(m[1])} · last received`],
  [/^(.+) · (\d+) pontaje live, 30 min$/, (m) => `${en(m[1])} · ${n(m[2])} live check-ins, 30 min`],
  // issue headlines
  [/^(.+) e plin în proporție de (\d+)% în ultimele două seturi de pe (.+) \(de la (\d\d:\d\d)\)$/, (m) => `${m[1]} is ${m[2]}% full during the last two sets on ${m[3]} (since ${m[4]})`],
  [/^(.+) e plin în proporție de (\d+)%, (\d+(?:,\d+)?) persoane pe m² \(estimat\), treapta „(.+)”$/, (m) => `${m[1]} is ${m[2]}% full, ${dec(m[3])} people per m² (estimated), level "${step(m[4])}"`],
  [/^(.+) e plin în proporție de (\d+)%, (\d+(?:,\d+)?) persoane pe m² \(estimat\)$/, (m) => `${m[1]} is ${m[2]}% full, ${dec(m[3])} people per m² (estimated)`],
  [/^(.+) e plin în proporție de (\d+)%$/, (m) => `${m[1]} is ${m[2]}% full`],
  [/^Coadă care se strânge la (.+): primul act de pe (.+) începe la (\d\d:\d\d), acum (\d+)(?: de)? oameni la poartă$/, (m) => `Queue building at ${m[1]}: the first act on ${m[2]} starts at ${m[3]}, ${n(m[4])} people at the gate now`],
  [/^Coadă care se strânge la (.+): primul act de pe (.+) începe la (\d\d:\d\d)$/, (m) => `Queue building at ${m[1]}: the first act on ${m[2]} starts at ${m[3]}`],
  [/^Coadă de (\d+)(?: de)? oameni la (.+)$/, (m) => `Queue of ${n(m[1])} people at ${m[2]}`],
  [/^Stoc scăzut la (.+): (\d+)%, ajunge cam (\d+)(?: de)? minute$/, (m) => `Low stock at ${m[1]}: ${m[2]}%, lasts about ${n(m[3])} minutes`],
  [/^Stoc scăzut la (.+): (\d+)%$/, (m) => `Low stock at ${m[1]}: ${m[2]}%`],
  [/^Fluxuri care se încrucișează la (.+): (.+?) și (.+) se termină aproape deodată \((\d\d:\d\d) și (\d\d:\d\d), sfârșit estimat\)$/, (m) => `Crossing flows at ${m[1]}: ${m[2]} and ${m[3]} end almost together (${m[4]} and ${m[5]}, estimated end)`],
  [/^(.+): rezolvat$/, (m) => `${m[1]}: resolved`],
  [/^(.+) e indisponibil$/, (m) => `${m[1]} is out of order`],
  [/^(.+) întârzie (\d+(?: de)? minut[e]?)$/, (m) => `${m[1]} is running ${minutes(m[2])} late`],
  [/^(Coadă mare|Lipsă stoc|Incident|Am nevoie de ajutor) la (.+?) \(\+(\d+) (?:confirmare|confirmări)\)$/, (m) => `${REPORT[m[1]]} at ${m[2]} (+${m[3]} ${pl(m[3], 'confirmation', 'confirmations')})`],
  [/^(Coadă mare|Lipsă stoc|Incident|Am nevoie de ajutor) la (.+)$/, (m) => `${REPORT[m[1]]} at ${m[2]}`],
  [/^(.+): (\d+) (?:factură restantă|facturi restante), ([\d.,]+ lei), cea mai veche de (\d+) (?:zi|zile) \(demo\)$/, (m) => `${m[1]}: ${m[2]} overdue ${pl(m[2], 'invoice', 'invoices')}, ${lei(m[3])}, oldest ${m[4]} ${pl(m[4], 'day', 'days')} late (demo)`],
  [/^(.+): bugetul e depășit cu ([\d.,]+ lei) \(angajat ([\d.,]+ lei) din ([\d.,]+ lei), demo\)$/, (m) => `${m[1]}: budget exceeded by ${lei(m[2])} (committed ${lei(m[3])} of ${lei(m[4])}, demo)`],
  // actions
  [/^Trimite (\d+) oameni de la crowd management$/, (m) => `Send ${n(m[1])} crowd management staff`],
  [/^Trimite (\d+) oameni la (.+)$/, (m) => `Send ${n(m[1])} people to ${m[2]}`],
  [/^Anunț pe ecrane și de la scenă la (.+)$/, (m) => `Announce on screens and from the stage at ${m[1]}`],
  [/^Redu volumul la (.+)$/, (m) => `Turn the volume down at ${m[1]}`],
  [/^Deschide un culoar în plus la (.+)$/, (m) => `Open an extra lane at ${m[1]}`],
  [/^Trimite marfă la (.+)$/, (m) => `Send stock to ${m[1]}`],
  [/^Cheamă service-ul sanitar la (.+)$/, (m) => `Call toilet maintenance to ${m[1]}`],
  [/^scade umplerea cu aproximativ (\d+) puncte în (\d+) minute, cât ține volumul redus \((\d+)(?: de)? minute\)$/, (m) => `cuts the fill by about ${m[1]} points in ${m[2]} minutes, while the volume stays down (${m[3]} minutes)`],
  [/^scade umplerea cu aproximativ (\d+) puncte în (\d+) minute$/, (m) => `cuts the fill by about ${m[1]} points in ${m[2]} minutes`],
  [/^poarta lasă să treacă cu (\d+)% mai mulți oameni pe minut, timp de (\d+)(?: de)? minute, iar coada se micșorează$/, (m) => `the gate lets ${m[1]}% more people through per minute for ${m[2]} minutes, and the queue shrinks`],
  [/^stocul urcă cu aproximativ (\d+) puncte, după ce ajunge livrarea, în (\d+) minute$/, (m) => `stock rises by about ${m[1]} points once the delivery arrives, in ${m[2]} minutes`],
  [/^blocul se redeschide în aproximativ (\d+) minute$/, (m) => `the block reopens in about ${m[1]} minutes`],
  [/^La (.+) nu mai rămâne nimeni de la crowd management\.$/, (m) => `No crowd management staff are left at ${m[1]}.`],
  [/^(\d+) (?:om ajunge|oameni ajung) la (.+)$/, (m) => `${n(m[1])} ${pl(m[1], 'person arrives', 'people arrive')} at ${m[2]}`],
  [/^(.+): de la început până la rezolvare$/, (m) => `${m[1]}: from the start to the fix`],
  [/^(.+): de la început până acum$/, (m) => `${m[1]}: from the start until now`],
  // forecast
  [/^În aproximativ (\d+) min (.+) trece de (\d+)% \(treapta „(.+)”, (\d+(?:,\d+)?) persoane pe m², estimat\)$/, (m) => `In about ${m[1]} min ${m[2]} passes ${m[3]}% (level "${step(m[4])}", ${dec(m[5])} people per m², estimated)`],
  [/^În aproximativ (\d+) min coada la (.+) trece de (\d+)(?: de)? oameni$/, (m) => `In about ${m[1]} min the queue at ${m[2]} passes ${n(m[3])} people`],
  [/^În aproximativ (\d+) min stocul de la (.+) scade sub (\d+)%$/, (m) => `In about ${m[1]} min the stock at ${m[2]} drops below ${m[3]}%`],
  [/^În aproximativ (\d+) min (.+) trece de (\d+)%$/, (m) => `In about ${m[1]} min ${m[2]} passes ${m[3]}%`],
  // muted lines and thread objects
  [/^Există o problemă aici\. Se ocupă: (.+)$/, (m) => `There is an issue here. Handled by: ${m[1]}`],
  [/^Problemă: ([a-z ]+), (.+)$/, (m) => (ISSUE_KIND[m[1]] ? `Issue: ${ISSUE_KIND[m[1]]}, ${m[2]}` : `Issue: ${en(`${m[1]}, ${m[2]}`)}`)],
  [/^Loc: (.+)$/, (m) => `Place: ${m[1]}`],
  [/^Sectorul de la (.+)$/, (m) => `Sector at ${m[1]}`],
  [/^acum: (.+)$/, (m) => `now: ${m[1]}`],
  [/^urmează (\d\d:\d\d) · (.+)$/, (m) => `next ${m[1]} · ${m[2]}`],
  // the prepared hard evening: the notice of a restock order, of the help at the gate, and the short report of the security team
  [/^(.+): marfa ajunge în cel mult (\d+) de minute de la aprobare\.$/, (m) => `${m[1]}: the stock arrives within ${m[2]} minutes of approval.`],
  [/^Cei (\d+) au ajuns la (.+): coada începe să scadă\.$/, (m) => `All ${m[1]} have arrived at ${m[2]}: the queue is starting to fall.`],
  [/^Ajutorul a ajuns la (.+): coada începe să scadă\.$/, (m) => `The help has arrived at ${m[1]}: the queue is starting to fall.`],
  [/^Incident de securitate rezolvat la (.+)\. Persoana a fost însoțită la punctul medical\. Fără pagube\. A intervenit o echipă de (\d+) agenți de securitate: (.+)\.$/, (m) => `Security incident at ${m[1]} resolved. The person was accompanied to the medical point. No damage. Handled by a team of ${m[2]} security agents: ${m[3]}.`],
  // the ticker
  [/^Începe în curând: (\d\d:\d\d)$/, (m) => `Starting soon: ${m[1]}`],
  [/^Începe (\d\d:\d\d)$/, (m) => `Starts ${m[1]}`],
  [/^(.*) \(sfârșit estimat (\d\d:\d\d)\)$/, (m) => `${m[1]} (estimated end ${m[2]})`],
  [/^Problemă: (.+)$/, (m) => `Issue: ${en(m[1])}`],
  [/^Acțiune: (.+)$/, (m) => `Action: ${en(m[1])}`],
  [/^Scenariu: (.+)$/, (m) => `Scenario: ${trScenario('en', m[1])}`],
  [/^Artistul (.+) a trimis materialele$/, (m) => `Artist ${m[1]} sent the material`],
  [/^A sosit mostra de voce, (\d+) (secundă|secunde)\.$/, (m) => `The voice sample has arrived, ${m[1]} ${m[1] === '1' ? 'second' : 'seconds'}.`],
  [/^Proba artistului (.+) e gata$/, (m) => `The sample of artist ${m[1]} is ready`],
  [/^Mesajul artistului (.+) a fost aprobat$/, (m) => `The message of artist ${m[1]} was approved`],
  [/^Mesajul artistului (.+) a fost respins$/, (m) => `The message of artist ${m[1]} was rejected`],
  [/^Mesajul de la (.+), pregătit dinainte\.$/, (m) => `The message from ${m[1]}, prepared ahead.`],
  [/^Mesajul de la (.+) a ajuns pe biletul lui\.$/, (m) => `The message from ${m[1]} is on their ticket.`],
  [/^Ai un mesaj de la (.+)$/, (m) => `You have a message from ${m[1]}`],
  [/^Proba aprobată merge la: (.+)\. Nu se publică nicăieri\.$/, (m) => `The approved sample goes to: ${m[1].split(', ').map((x) => ({ 'mesajele de mulțumire pentru cumpărători': 'the thank-you messages for buyers', 'echipa de conținut': 'the content team', promovare: 'promotion' })[x] ?? x).join(', ')}. Nothing is published anywhere.`],
  [/^(EXERCIȚIU: )?Evacuare pornită: (.+)$/, (m) => `${m[1] ? 'DRILL: ' : ''}Evacuation started: ${place(m[2])}`],
  [/^(EXERCIȚIU: )?Evacuare încheiată: (.+)$/, (m) => `${m[1] ? 'DRILL: ' : ''}Evacuation ended: ${place(m[2])}`],
  [/^(EXERCIȚIU: )?Evacuare: (.+)$/, (m) => `${m[1] ? 'DRILL: ' : ''}Evacuation: ${place(m[2])}`],
  [/^(EXERCIȚIU: )?Încheiere evacuare: (.+)$/, (m) => `${m[1] ? 'DRILL: ' : ''}End of evacuation: ${place(m[2])}`],
  [/^(Exercițiu: )?evacuarea „(.+)” a fost cerută, în așteptarea confirmării$/, (m) => `${m[1] ? 'Drill: e' : 'E'}vacuation of "${place(m[2])}" requested, waiting for confirmation`],
  [/^(Exercițiu: )?încheierea evacuării „(.+)” a fost cerută, în așteptarea confirmării$/, (m) => `${m[1] ? 'Drill: e' : 'E'}nd of the evacuation of "${place(m[2])}" requested, waiting for confirmation`],
  [/^(.+)\. Decizia aparține responsabilului de siguranță\.$/, (m) => `${en(m[1])}. The decision belongs to the safety officer.`],
  [/^(.+) nu mai poate ajunge$/, (m) => `${m[1]} can no longer make it`],
  [/^(.+), comanda (\S+)\.$/, (m) => `${m[1]}, order ${m[2]}.`],
  [/^(.+): de la (.+) la (.+)\.$/, (m) => `${m[1]}: from ${m[2]} to ${m[3]}.`],
  [/^(\d+) (?:post a aflat|posturi au aflat): (.+)$/, (m) => `${n(m[1])} ${pl(m[1], 'post was', 'posts were')} told: ${en(m[2])}`],
  // the data chip
  [/^Live · fără date de (\d+ (?:s|min))$/, (m) => `Live · no data for ${m[1]}`],
  [/^Live( \(mixt\))? · acum (\d+ (?:s|min))$/, (m) => `Live${m[1] ? ' (mixed)' : ''} · ${m[2]} ago`],
  [/^Ultimul eveniment a sosit acum (\d+ (?:s|min))\.(.*)$/, (m) => `The last event arrived ${m[1]} ago.${detail(m[2])}`],
  [/^Numerele vin din evenimentele primite\.(.*)$/, (m) => `The numbers come from the events received.${detail(m[1])}`],
  [/^Nu au mai sosit evenimente de (\d+ (?:s|min))\. Cifrele de mai jos sunt ultimele primite, nu cele de acum\.$/, (m) => `No events for ${m[1]}. The numbers below are the last ones received, not the current ones.`],
]

/** Known whole, by the exact table or a template. */
const whole = (text: string): boolean => EXACT[text] !== undefined || RULES.some(([re]) => re.test(text))

/**
 * A decision line of the ticker, `what: chosen.`: both halves are sentences of this glossary, and `what` may be cut short (`…`). Each `: ` is
 * tried, so a headline that has a colon of its own still splits at the right one.
 */
function decisionLine(text: string): string | null {
  if (!text.endsWith('.')) return null
  for (let i = text.indexOf(': '); i > 0; i = text.indexOf(': ', i + 1)) {
    const a = text.slice(0, i)
    const b = text.slice(i + 2, -1)
    if ((whole(a) || a.endsWith('…')) && whole(b)) return `${en(a)}: ${en(b)}.`
  }
  return null
}

/** The sentence a mixed source adds to the chip's tooltip. */
function detail(s: string): string {
  const m = /^ Nu au trimis nimic în ultimele minute: (.+)\. Cifrele lor sunt estimate sau din ora de început\.$/.exec(s)
  if (!m) return s
  return ` Nothing sent in the last few minutes: ${m[1].split(', ').map((c) => CHANNEL[c] ?? c).join(', ')}. Their numbers are estimates or from the starting hour.`
}

/** Pieces of the sentences above, for a line the ticker cut short (`…`): its end is lost, so the templates cannot match it whole. */
const PIECES: [string, string][] = [
  ['Coadă care se strânge la ', 'Queue building at '],
  [': primul act de pe ', ': the first act on '],
  [' începe la ', ' starts at '],
  [' de oameni la poartă', ' people at the gate'],
  [', acum ', ', now '],
  [' e plin în proporție de ', ' is filled to '],
  ['% în ultimele două seturi de pe ', '% during the last two sets on '],
  ['% în ultimele două seturi', '% during the last two sets'],
  [' persoane pe m² (estimat)', ' people per m² (estimated)'],
  [' persoane pe m²', ' people per m²'],
  [', treapta ', ', level '],
  ['Stoc scăzut la ', 'Low stock at '],
  [', ajunge cam ', ', lasts about '],
  [' de minute', ' minutes'],
  ['Coadă de ', 'Queue of '],
  [' de oameni la ', ' people at '],
  ['Fluxuri care se încrucișează la ', 'Crossing flows at '],
  [' se termină aproape deodată', ' end almost together'],
  ['sfârșit estimat', 'estimated end'],
  ['Trimite marfă la ', 'Send stock to '],
  ['Deschide un culoar în plus la ', 'Open an extra lane at '],
  ['Redu volumul la ', 'Turn the volume down at '],
  ['Anunț pe ecrane și de la scenă', 'Announce on screens and from the stage'],
  ['oameni de la crowd management', 'crowd management staff'],
  ['Trimite ', 'Send '],
  ['scade umplerea cu aproximativ ', 'cuts the fill by about '],
  [' puncte în ', ' points in '],
  [' (estimat)', ' (estimated)'],
  ['(estimat)', '(estimated)'],
  ['„', '"'],
  ['”', '"'],
]

function pieces(text: string): string {
  let out = text
  for (const [ro, eng] of PIECES) out = out.split(ro).join(eng)
  return out
}

function en(text: string): string {
  const exact = EXACT[text]
  if (exact !== undefined) return exact
  // before the templates: their open ends (`la (.+)`) would swallow the second half of a decision line
  const line = decisionLine(text)
  if (line !== null) return line
  for (const [re, build] of RULES) {
    const m = re.exec(text)
    if (m) return build(m)
  }
  return text.endsWith('…') ? pieces(text) : text
}

/** `text` in `lang`: unchanged in Romanian, in English when this glossary knows it, unchanged otherwise (names, user text). */
export function tr(lang: Lang, text: string): string {
  return lang === 'ro' || !text ? text : en(text)
}

/** Whether the glossary has an English for `text` (exact or a template), for the tests. */
export function known(text: string): boolean {
  return whole(text) || decisionLine(text) !== null
}
