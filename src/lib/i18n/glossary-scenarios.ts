import type { Lang } from './lang'

/**
 * English for the fixed Romanian text of the Regie scenarios: titles, summaries, step labels, captions, the decisions a person takes, pane titles and the
 * reasons a scenario cannot start. The wall and the Regie page pass every scenario string through `trScenario`; a string not listed comes back unchanged,
 * and `tests/i18n/scenarios.test.ts` fails when a scenario string has no English. Names of posts and of procedure options stay as the org chart writes them.
 */
const EXACT: Readonly<Record<string, string>> = {
  "Pregătit, pe lângă scenariul care rulează.":
    "Prepared, alongside the scenario that is running.",
  "Seara grea":
    "The hard evening",
  "Joi, 21:45, festivalul plin. Coadă de aproape 2000 de oameni la Intrarea de nord-vest cu un singur scanner, barul 6 la 14% din stoc și un steward care raportează un scandal în mulțime. Problemele le rezolvă prezentatorul, cu QM. Totul e simulat; pornit din nou, o ia de la capăt.":
    "Thursday, 21:45, the festival full. A queue of almost 2000 people at Intrarea de nord-vest with a single scanner, bar 6 at 14% of its stock and a steward reporting a row in the crowd. The presenter solves the problems, with QM. Everything is simulated; started again, it begins from the start.",
  "Seara grea e pregătită: coadă la poartă, un bar aproape gol, un raport de pe teren.":
    "The hard evening is ready: a queue at the gate, a bar almost empty, a report from the ground.",
  "Ceasul demo trece la joi, 21:45. La Intrarea de nord-vest se strânge o coadă de aproape 2000 de oameni cu un singur scanner, barul 6 rămâne cu 14% din stoc, iar un steward raportează un scandal în mulțime. Numerele sunt simulate.":
    "The demo clock moves to Thursday, 21:45. A queue of almost 2000 people gathers at Intrarea de nord-vest with a single scanner, bar 6 is left with 14% of its stock, and a steward reports a row in the crowd. The numbers are simulated.",
  "Artistul nu mai poate ajunge":
    "The artist can no longer make it",
  "Artistul anunță că nu mai poate veni. Organizatorul hotărăște, echipele preiau sarcinile și o duzină de fani aleg ce vor: altă zi, un beneficiu sau o cerere de rambursare.":
    "The artist says they can no longer come. The organiser decides, the teams take over the tasks and a dozen fans choose what they want: another day, a benefit or a refund request.",
  "Pagina artistului":
    "The artist's page",
  "Consola organizatorului":
    "The organiser's console",
  "Echipele":
    "The teams",
  "Biletul unui fan":
    "A fan's ticket",
  "Trupa Nisipul Cântă anunță că nu mai poate ajunge (transport).":
    "The band Nisipul Cântă says it can no longer make it (transport).",
  "Trupa Nisipul Cântă anunță organizatorul că nu mai poate ajunge, din cauza transportului.":
    "The band Nisipul Cântă tells the organiser it can no longer make it, because of transport.",
  "Mai apar douăsprezece cumpărători inventați cu bilet pentru 8 iulie.":
    "Twelve more made-up buyers appear with a ticket for 8 July.",
  "Mai mulți fani cumpără bilet de o zi pentru 8 iulie, cu date inventate de noi.":
    "Several fans buy a one-day ticket for 8 July, with data we made up.",
  "Organizatorul hotărăște: anulează concertul și lasă fanii să aleagă (altă zi, beneficiu, cerere de rambursare). Se aplică doar dacă nu hotărâse deja un om.":
    "The organiser decides: cancels the concert and lets the fans choose (another day, a benefit, a refund request). Applies only if a person had not already decided.",
  "Organizatorul hotărăște ce se întâmplă cu concertul și îi anunță pe fanii care au bilet pentru ziua aceea.":
    "The organiser decides what happens to the concert and tells the fans who hold a ticket for that day.",
  "Organizatorul alege între patru variante: mută concertul, îl pune la alt interval, îl înlocuiește cu altă trupă sau îl anulează. Aici alege anularea și le dă fanilor trei variante: biletul valabil în altă zi, un beneficiu sau o cerere de rambursare.":
    "The organiser chooses between four options: move the concert, put it in another slot, replace it with another band or cancel it. Here they cancel and give the fans three options: the ticket valid on another day, a benefit or a refund request.",
  "Echipa de transport preia sarcinile.":
    "The transport team takes over the tasks.",
  "Echipa de transport preia sarcinile pentru autocarele concertului anulat.":
    "The transport team takes over the tasks for the buses of the cancelled concert.",
  "Primii patru fani aleg.":
    "The first four fans choose.",
  "Primii patru fani aleg ce vor să facă cu biletul.":
    "The first four fans choose what to do with their ticket.",
  "Fiecare fan alege singur: biletul valabil în altă zi, un beneficiu din partea festivalului sau o cerere de rambursare. Nimic nu se rambursează automat, cererile ajung la un om.":
    "Each fan chooses alone: the ticket valid on another day, a benefit from the festival or a refund request. Nothing is refunded automatically, requests go to a person.",
  "Transportul termină, echipa tehnică preia și termină.":
    "Transport finishes, the technical team takes over and finishes.",
  "Transportul termină, apoi echipa tehnică preia sarcina și o termină.":
    "Transport finishes, then the technical team takes the task and finishes it.",
  "Alți patru fani aleg.":
    "Four more fans choose.",
  "Alți patru fani își aleg varianta.":
    "Four more fans pick their option.",
  "Comunicarea publică anularea și termină.":
    "Communications announces the cancellation and finishes.",
  "Comunicarea publică anularea și își bifează sarcina.":
    "Communications announces the cancellation and ticks off its task.",
  "Ultimii patru fani aleg.":
    "The last four fans choose.",
  "Ultimii patru fani își aleg varianta.":
    "The last four fans pick their option.",
  "Suportul preia cererile și termină. Anunțul e rezolvat.":
    "Support takes the requests and finishes. The notice is resolved.",
  "Suportul preia cererile și termină, iar anunțul artistului se rezolvă.":
    "Support takes the requests and finishes, and the artist's notice is resolved.",
  "Artistul întârzie două ore":
    "The artist is two hours late",
  "Artistul anunță o întârziere de două ore. Concertul se mută, autocarele pleacă mai târziu, fanii sunt anunțați, iar câțiva primesc un beneficiu ales de ei.":
    "The artist reports a two-hour delay. The concert moves, the buses leave later, the fans are told and a few get a benefit of their own choosing.",
  "Trupa Nisipul Cântă anunță că întârzie două ore.":
    "The band Nisipul Cântă says it is two hours late.",
  "Trupa Nisipul Cântă anunță că întârzie două ore, din cauza unui ambuteiaj.":
    "The band Nisipul Cântă says it is two hours late, because of a traffic jam.",
  "Organizatorul mută concertul cu două ore (autocarele și sarcinile se mută odată cu el) și anunță fanii. Se aplică doar dacă nu hotărâse deja un om.":
    "The organiser moves the concert by two hours (the buses and tasks move with it) and tells the fans. Applies only if a person had not already decided.",
  "Organizatorul mută concertul cu două ore, iar autocarele și sarcinile se mută odată cu el.":
    "The organiser moves the concert by two hours, and the buses and tasks move with it.",
  "Organizatorul alege între patru variante: mută concertul cu cât a anunțat artistul, îl pune la alt interval, îl înlocuiește cu altă trupă sau îl anulează. Aici îl mută cu două ore și le oferă fanilor un beneficiu de compensare.":
    "The organiser chooses between four options: move the concert by as much as the artist said, put it in another slot, replace it with another band or cancel it. Here they move it by two hours and offer the fans a compensation benefit.",
  "Transportul preia și termină: autocarele pleacă mai târziu.":
    "Transport takes over and finishes: the buses leave later.",
  "Transportul reprogramează autocarele pentru ora nouă și își termină sarcinile.":
    "Transport reschedules the buses for the new time and finishes its tasks.",
  "Patru fani aleg un beneficiu de compensare.":
    "Four fans choose a compensation benefit.",
  "Patru fani aleg un beneficiu de compensare pentru întârziere.":
    "Four fans choose a compensation benefit for the delay.",
  "Fiecare fan poate alege un beneficiu din partea festivalului, ca să fie compensat pentru ora nouă.":
    "Each fan can choose a benefit from the festival, to make up for the new time.",
  "Echipa tehnică și comunicarea termină.":
    "The technical team and communications finish.",
  "Echipa tehnică și comunicarea își termină sarcinile.":
    "The technical team and communications finish their tasks.",
  "Suportul termină. Anunțul e rezolvat.":
    "Support finishes. The notice is resolved.",
  "Suportul își termină sarcinile, iar anunțul artistului se rezolvă.":
    "Support finishes its tasks, and the artist's notice is resolved.",
  "Lansare cu boți":
    "Launch with bots",
  "Pornește o lansare. Oameni și boți inventați vin în valuri, coada îi admite, iar încercările suspecte sunt oprite cu motivul scris. La sfârșit lansarea se oprește.":
    "A launch starts. Made-up people and bots arrive in waves, the queue admits them, and suspicious attempts are stopped with the reason written down. At the end the launch stops.",
  "Anti-fraudă":
    "Anti-fraud",
  "Ce arde azi":
    "What is burning today",
  "Sala de așteptare":
    "The waiting room",
  "Lansarea pornește: coada se deschide.":
    "The launch starts: the queue opens.",
  "Organizatorul pornește lansarea și coada se deschide.":
    "The organiser starts the launch and the queue opens.",
  "Organizatorul alege câți oameni intră în magazin la fiecare tur al cozii. Aici alege zece.":
    "The organiser chooses how many people enter the shop on each turn of the queue. Here they choose ten.",
  "Primul val: 20 de oameni și 5 boți (inventați de noi).":
    "First wave: 20 people and 5 bots (made up by us).",
  "Primul val intră în coadă: douăzeci de oameni și cinci boți, toți inventați de noi.":
    "The first wave joins the queue: twenty people and five bots, all made up by us.",
  "Al doilea val: 15 oameni și 15 boți.":
    "Second wave: 15 people and 15 bots.",
  "Al doilea val aduce cincisprezece oameni și cincisprezece boți inventați.":
    "The second wave brings fifteen people and fifteen made-up bots.",
  "Al treilea val: 10 oameni și 25 de boți.":
    "Third wave: 10 people and 25 bots.",
  "Al treilea val aduce zece oameni și douăzeci și cinci de boți, iar încercările suspecte sunt oprite cu motivul scris.":
    "The third wave brings ten people and twenty-five bots, and suspicious attempts are stopped with the reason written down.",
  "Lansarea se oprește.":
    "The launch stops.",
  "Organizatorul oprește lansarea.":
    "The organiser stops the launch.",
  "Un clip explodează":
    "A clip takes off",
  "Clipul unui participant din afara Top 10 urcă la fiecare citire până îl depășește. Se vinde un bilet cu codul lui. Alt clip are un salt fals de vizualizări, fără aprecieri, și e oprit la verificare.":
    "The clip of a participant outside the Top 10 climbs with every reading until it passes it. A ticket is sold with their code. Another clip has a fake jump in views, with no likes, and is held at review.",
  "Clasamentul campaniei":
    "The campaign leaderboard",
  "Clipuri":
    "Clips",
  "Pagina participantului":
    "The participant's page",
  "Prima citire: clipul unui participant aflat chiar sub Top 10 începe să urce.":
    "First reading: the clip of a participant just below the Top 10 starts to climb.",
  "Prima citire a vizualizărilor: clipul unui participant aflat chiar sub Top 10 începe să urce.":
    "First reading of the views: the clip of a participant just below the Top 10 starts to climb.",
  "A doua citire: urcă mai departe.":
    "Second reading: it keeps climbing.",
  "A doua citire: clipul urcă mai departe, iar aprecierile cresc odată cu vizualizările.":
    "Second reading: the clip keeps climbing, and the likes grow with the views.",
  "A treia citire: trece de locul 10 din Top.":
    "Third reading: it passes 10th place in the Top.",
  "A treia citire: participantul trece de locul 10 și intră în Top.":
    "Third reading: the participant passes 10th place and enters the Top.",
  "Se vinde un bilet cu codul personal al participantului.":
    "A ticket is sold with the participant's personal code.",
  "Un fan cumpără un bilet cu codul personal al participantului.":
    "A fan buys a ticket with the participant's personal code.",
  "Alt clip arată un salt fals: vizualizări multe, aprecieri deloc. Rămâne la verificare, în afara clasamentului.":
    "Another clip shows a fake jump: lots of views, no likes at all. It stays at review, outside the leaderboard.",
  "Alt clip are un salt fals de vizualizări, fără aprecieri, și rămâne la verificare, în afara clasamentului.":
    "Another clip has a fake jump in views, with no likes, and stays at review, outside the leaderboard.",
  "Organizatorul poate lăsa clipul în clasament sau îl poate scoate. Până hotărăște un om, clipul rămâne la verificare.":
    "The organiser can leave the clip in the leaderboard or take it out. Until a person decides, the clip stays at review.",
  "Se schimbă o regulă":
    "A rule changes",
  "Două regulamente spun lucruri diferite despre taxa de check-in, așa că întrebările ajung la un om. Organizatorul aduce regulile la același număr, iar un val de fani primește răspunsul nou, cu sursa lui.":
    "Two rulebooks say different things about the check-in fee, so the questions go to a person. The organiser brings the rules to the same value, and a wave of fans gets the new answer, with its source.",
  "Juridic":
    "Legal",
  "Suport":
    "Support",
  "Un fan întreabă despre taxa de check-in: regulile se contrazic, deci cazul merge la un om.":
    "A fan asks about the check-in fee: the rules contradict each other, so the case goes to a person.",
  "Un fan întreabă despre taxa de check-in, dar regulile se contrazic, așa că întrebarea ajunge la un om.":
    "A fan asks about the check-in fee, but the rules contradict each other, so the question reaches a person.",
  "Organizatorul aduce regula din regulamentul campaniei la valoarea din regulamentul festivalului.":
    "The organiser brings the rule in the campaign rulebook to the value in the festival rulebook.",
  "Când două regulamente spun lucruri diferite, organizatorul alege ce valoare rămâne. Aici păstrează valoarea din regulamentul festivalului.":
    "When two rulebooks say different things, the organiser chooses which value stays. Here they keep the value from the festival rulebook.",
  "Primul val de fani întreabă și primește răspunsul nou, cu sursa.":
    "The first wave of fans asks and gets the new answer, with the source.",
  "Primul val de fani întreabă și primește răspunsul nou, cu sursa scrisă.":
    "The first wave of fans asks and gets the new answer, with the source written out.",
  "Al doilea val.":
    "The second wave.",
  "Al doilea val de fani primește același răspuns.":
    "The second wave of fans gets the same answer.",
  "Al treilea val.":
    "The third wave.",
  "Al treilea val de fani primește același răspuns.":
    "The third wave of fans gets the same answer.",
  "Organizatorul închide cazul deschis la început: regula e clară acum.":
    "The organiser closes the case opened at the start: the rule is clear now.",
  "Organizatorul închide cazul deschis la început, pentru că regula e clară acum.":
    "The organiser closes the case opened at the start, because the rule is clear now.",
  "Autocarul se umple":
    "The bus fills up",
  "Opt fani din Timișoara primesc oferta de autocar. Unul după altul o acceptă, până când locurile se termină, iar oferta dispare pentru cei care mai vin.":
    "Eight fans in Timișoara get the bus offer. One after another they accept, until the seats run out, and the offer disappears for those who arrive later.",
  "Recomandări":
    "Recommendations",
  "Fanul din Timișoara":
    "The fan from Timișoara",
  "Organizatorul urcă prioritatea transportului, iar opt cumpărători inventați din Timișoara își iau bilet.":
    "The organiser raises the priority of transport, and eight made-up buyers from Timișoara get a ticket.",
  "Organizatorul alege cât de important e transportul printre lipsurile festivalului. Aici îl pune la cea mai mare valoare, ca fanii din Timișoara să primească oferta de autocar.":
    "The organiser chooses how important transport is among the festival's gaps. Here they set it to the highest value, so the fans from Timișoara get the bus offer.",
  "Fanul 1 din Timișoara acceptă autocarul.":
    "Fan 1 from Timișoara accepts the bus.",
  "Fanul 1 din Timișoara acceptă oferta de autocar.":
    "Fan 1 from Timișoara accepts the bus offer.",
  "Fiecare fan alege dacă acceptă oferta de autocar sau o lasă. Când locurile se termină, oferta nu mai apare nimănui.":
    "Each fan chooses whether to accept the bus offer or leave it. When the seats run out, the offer no longer appears for anyone.",
  "Fanul 2 din Timișoara acceptă autocarul.":
    "Fan 2 from Timișoara accepts the bus.",
  "Fanul 2 din Timișoara acceptă oferta de autocar.":
    "Fan 2 from Timișoara accepts the bus offer.",
  "Fanul 3 din Timișoara acceptă autocarul.":
    "Fan 3 from Timișoara accepts the bus.",
  "Fanul 3 din Timișoara acceptă oferta de autocar.":
    "Fan 3 from Timișoara accepts the bus offer.",
  "Fanul 4 din Timișoara acceptă autocarul.":
    "Fan 4 from Timișoara accepts the bus.",
  "Fanul 4 din Timișoara acceptă oferta de autocar.":
    "Fan 4 from Timișoara accepts the bus offer.",
  "Fanul 5 din Timișoara acceptă autocarul.":
    "Fan 5 from Timișoara accepts the bus.",
  "Fanul 5 din Timișoara acceptă oferta de autocar.":
    "Fan 5 from Timișoara accepts the bus offer.",
  "Fanul 6 din Timișoara acceptă autocarul.":
    "Fan 6 from Timișoara accepts the bus.",
  "Fanul 6 din Timișoara acceptă oferta de autocar.":
    "Fan 6 from Timișoara accepts the bus offer.",
  "Fanul 7 din Timișoara deschide biletul: dacă autocarul s-a umplut, oferta nu mai apare.":
    "Fan 7 from Timișoara opens the ticket: if the bus has filled up, the offer no longer appears.",
  "Fanul 7 din Timișoara deschide biletul, dar autocarul s-a umplut și oferta nu mai apare.":
    "Fan 7 from Timișoara opens the ticket, but the bus has filled up and the offer no longer appears.",
  "Fanul 8 din Timișoara deschide biletul: dacă autocarul s-a umplut, oferta nu mai apare.":
    "Fan 8 from Timișoara opens the ticket: if the bus has filled up, the offer no longer appears.",
  "Fanul 8 din Timișoara deschide biletul, dar autocarul s-a umplut și oferta nu mai apare.":
    "Fan 8 from Timișoara opens the ticket, but the bus has filled up and the offer no longer appears.",
  "Val de întrebări":
    "A wave of questions",
  "Treizeci de întrebări despre același subiect într-un minut. Semnalele din „Ce arde azi” cresc, apoi răspunsul organizatorului închide cazurile.":
    "Thirty questions on the same subject within a minute. The signals in “What is burning today” rise, then the organiser's answer closes the cases.",
  "Apar douăzeci și cinci de cumpărători inventați cu bilet.":
    "Twenty-five made-up buyers with a ticket appear.",
  "Apar douăzeci și cinci de cumpărători inventați, fiecare cu bilet.":
    "Twenty-five made-up buyers appear, each with a ticket.",
  "Valul 1: cinci fani întreabă despre anularea unui concert.":
    "Wave 1: five fans ask about a concert being cancelled.",
  "Valul 1: cinci fani întreabă ce se întâmplă dacă se anulează un concert.":
    "Wave 1: five fans ask what happens if a concert is cancelled.",
  "Valul 2: cinci fani întreabă despre anularea unui concert.":
    "Wave 2: five fans ask about a concert being cancelled.",
  "Valul 2: cinci fani întreabă ce se întâmplă dacă se anulează un concert.":
    "Wave 2: five fans ask what happens if a concert is cancelled.",
  "Valul 3: cinci fani întreabă despre anularea unui concert.":
    "Wave 3: five fans ask about a concert being cancelled.",
  "Valul 3: cinci fani întreabă ce se întâmplă dacă se anulează un concert.":
    "Wave 3: five fans ask what happens if a concert is cancelled.",
  "Valul 4: cinci fani întreabă despre anularea unui concert.":
    "Wave 4: five fans ask about a concert being cancelled.",
  "Valul 4: cinci fani întreabă ce se întâmplă dacă se anulează un concert.":
    "Wave 4: five fans ask what happens if a concert is cancelled.",
  "Valul 5: cinci fani întreabă despre anularea unui concert.":
    "Wave 5: five fans ask about a concert being cancelled.",
  "Valul 5: cinci fani întreabă ce se întâmplă dacă se anulează un concert.":
    "Wave 5: five fans ask what happens if a concert is cancelled.",
  "Valul 6: cinci fani întreabă despre anularea unui concert.":
    "Wave 6: five fans ask about a concert being cancelled.",
  "Valul 6: cinci fani întreabă ce se întâmplă dacă se anulează un concert.":
    "Wave 6: five fans ask what happens if a concert is cancelled.",
  "Organizatorul răspunde pe pagina de suport și închide cazurile.":
    "The organiser answers on the support page and closes the cases.",
  "Organizatorul răspunde pe pagina de suport și închide cazurile deschise.":
    "The organiser answers on the support page and closes the open cases.",
  "Pentru fiecare caz deschis, organizatorul poate răspunde fanului sau poate închide cazul. Aici le închide pe toate.":
    "For each open case, the organiser can answer the fan or close the case. Here they close them all.",
  "Procedura: Headliner întârziat":
    "Procedure: Headliner late",
  "Procedura din organigramă pentru „Headliner întârziat”: artist liaison observă, manager backstage acționează primul, booking, Stage Manager, Event Control, comunicare sunt informați, iar decizia se scrie în registru.":
    "The procedure from the org chart for “Headliner întârziat”: the artist liaison notices, the backstage manager acts first, booking, the Stage Manager, Event Control and communications are informed, and the decision is written in the log.",
  "Harta, la punctul de lucru":
    "The map, at the work point",
  "Registrul deciziilor":
    "The decision log",
  "Un post observă situația.":
    "A post notices the situation.",
  "Postul „Artist liaison” observă situația: headliner întârziat.":
    "The post “Artist liaison” notices the situation: headliner late.",
  "Primul responsabil acționează și scrie propunerea.":
    "The first responder acts and writes the proposal.",
  "Postul „Manager backstage” preia situația și scrie propunerea de decizie, cu variantele procedurii.":
    "The post “Manager backstage” takes over the situation and writes the decision proposal, with the procedure's options.",
  "Posturile de coordonare sunt informate.":
    "The coordination posts are informed.",
  "Sunt informați booking, Stage Manager, Event Control, comunicare, înainte să hotărască cineva.":
    "Booking, the Stage Manager, Event Control and communications are informed before anyone decides.",
  "Deciderul hotărăște.":
    "The decider decides.",
  "Postul „Director artistic” hotărăște, în limitele mandatului lui, și spune de ce.":
    "The post “Director artistic” decides, within its mandate, and says why.",
  "Deciderul alege între: „Mută concertul și anunță publicul” sau „Scurtează setul și păstrează ora de final” sau „Păstrează programul și așteaptă confirmarea”. Aici alege „Mută concertul și anunță publicul”.":
    "The decider chooses between: “Mută concertul și anunță publicul” (move the concert and tell the public), “Scurtează setul și păstrează ora de final” (shorten the set and keep the end time) or “Păstrează programul și așteaptă confirmarea” (keep the schedule and wait for confirmation). Here they choose “Mută concertul și anunță publicul”.",
  "Decizia e scrisă în registru.":
    "The decision is written in the log.",
  "Registrul păstrează ce cere procedura: orar confirmat, acord agent, versiune publicată.":
    "The log keeps what the procedure asks for: confirmed schedule, agent agreement, published version.",
  "Procedura: Poarta pierde conexiunea":
    "Procedure: The gate loses its connection",
  "Procedura din organigramă pentru „Poarta pierde conexiunea”: operator scanner observă, șef poartă acționează primul, iT, ticketing, crowd management, Event Control sunt informați, iar decizia se scrie în registru.":
    "The procedure from the org chart for “Poarta pierde conexiunea”: the scanner operator notices, the gate chief acts first, IT, ticketing, crowd management and Event Control are informed, and the decision is written in the log.",
  "Postul „Operator scanner” observă situația: poarta pierde conexiunea.":
    "The post “Operator scanner” notices the situation: the gate loses its connection.",
  "Postul „Șef poartă” preia situația și scrie propunerea de decizie, cu variantele procedurii.":
    "The post “Șef poartă” takes over the situation and writes the decision proposal, with the procedure's options.",
  "Sunt informați iT, ticketing, crowd management, Event Control, înainte să hotărască cineva.":
    "IT, ticketing, crowd management and Event Control are informed before anyone decides.",
  "Postul „Gate Operations Manager” hotărăște, în limitele mandatului lui, și spune de ce.":
    "The post “Gate Operations Manager” decides, within its mandate, and says why.",
  "Deciderul alege între: „Treci la alternativa din plan, scanare locală” sau „Redirecționează publicul către alte porți”. Aici alege „Treci la alternativa din plan, scanare locală”.":
    "The decider chooses between: “Treci la alternativa din plan, scanare locală” (switch to the plan's alternative, local scanning) or “Redirecționează publicul către alte porți” (redirect the public to other gates). Here they choose “Treci la alternativa din plan, scanare locală”.",
  "Registrul păstrează ce cere procedura: interval, porți afectate, validări de reconciliat.":
    "The log keeps what the procedure asks for: the interval, the affected gates, the validations to reconcile.",
  "Procedura: Întrerupere de spectacol":
    "Procedure: Show interruption",
  "Procedura din organigramă pentru „Întrerupere de spectacol”: orice membru al echipei observă, event Control și Stage Manager prin canalul convenit acționează primul, siguranță, producție, artist, comunicare sunt informați, iar decizia se scrie în registru.":
    "The procedure from the org chart for “Întrerupere de spectacol”: any team member notices, Event Control and the Stage Manager act first through the agreed channel, safety, production, the artist and communications are informed, and the decision is written in the log.",
  "Postul „Operator cue sheets” observă situația: întrerupere de spectacol.":
    "The post “Operator cue sheets” notices the situation: show interruption.",
  "Postul „Stage Manager” preia situația și scrie propunerea de decizie, cu variantele procedurii.":
    "The post “Stage Manager” takes over the situation and writes the decision proposal, with the procedure's options.",
  "Sunt informați siguranță, producție, artist, comunicare, înainte să hotărască cineva.":
    "Safety, production, the artist and communications are informed before anyone decides.",
  "Postul „Director siguranță” hotărăște, în limitele mandatului lui, și spune de ce.":
    "The post “Director siguranță” decides, within its mandate, and says why.",
  "Deciderul alege între: „Oprește spectacolul acum” sau „Pauză scurtă, cu publicul anunțat”. Aici alege „Pauză scurtă, cu publicul anunțat”.":
    "The decider chooses between: “Oprește spectacolul acum” (stop the show now) or “Pauză scurtă, cu publicul anunțat” (short pause, with the public informed). Here they choose “Pauză scurtă, cu publicul anunțat”.",
  "Registrul păstrează ce cere procedura: ora, decident, confirmări și condiții de reluare.":
    "The log keeps what the procedure asks for: the time, the decider, confirmations and conditions for resuming.",
  "Procedura: Solicitare medicală":
    "Procedure: Medical request",
  "Procedura din organigramă pentru „Solicitare medicală”: participant sau membru al personalului observă, dispecer medical conform circuitului local acționează primul, coordonator medical; Event Control pentru acces și resurse sunt informați, iar decizia se scrie în registru.":
    "The procedure from the org chart for “Solicitare medicală”: an attendee or staff member notices, the medical dispatcher acts first according to the local circuit, the medical coordinator and Event Control (for access and resources) are informed, and the decision is written in the log.",
  "Postul „Agent curățenie teren” observă situația: solicitare medicală.":
    "The post “Agent curățenie teren” notices the situation: medical request.",
  "Postul „Dispecer medical” preia situația și scrie propunerea de decizie, cu variantele procedurii.":
    "The post “Dispecer medical” takes over the situation and writes the decision proposal, with the procedure's options.",
  "Sunt informați coordonator medical; Event Control pentru acces și resurse, înainte să hotărască cineva.":
    "The medical coordinator and Event Control (for access and resources) are informed before anyone decides.",
  "Postul „Director medical” hotărăște, în limitele mandatului lui, și spune de ce.":
    "The post “Director medical” decides, within its mandate, and says why.",
  "Deciderul alege între: „Trimite echipa medicală mobilă” sau „Îndrumă persoana spre postul medical”. Aici alege „Trimite echipa medicală mobilă”.":
    "The decider chooses between: “Trimite echipa medicală mobilă” (send the mobile medical team) or “Îndrumă persoana spre postul medical” (direct the person to the medical post). Here they choose “Trimite echipa medicală mobilă”.",
  "Registrul păstrează ce cere procedura: evidență clinică separată; impact operațional minimal în jurnal.":
    "The log keeps what the procedure asks for: a separate clinical record, minimal operational impact in the journal.",
  "Procedura: Grup sanitar indisponibil":
    "Procedure: Restroom block unavailable",
  "Procedura din organigramă pentru „Grup sanitar indisponibil”: agent igienizare observă, șef bloc sanitar acționează primul, service sanitar, manager zonă, Guest Services sunt informați, iar decizia se scrie în registru.":
    "The procedure from the org chart for “Grup sanitar indisponibil”: the sanitation agent notices, the restroom block chief acts first, sanitary service, the zone manager and Guest Services are informed, and the decision is written in the log.",
  "Postul „Agent igienizare” observă situația: grup sanitar indisponibil.":
    "The post “Agent igienizare” notices the situation: restroom block unavailable.",
  "Postul „Șef bloc sanitar” preia situația și scrie propunerea de decizie, cu variantele procedurii.":
    "The post “Șef bloc sanitar” takes over the situation and writes the decision proposal, with the procedure's options.",
  "Sunt informați service sanitar, manager zonă, Guest Services, înainte să hotărască cineva.":
    "Sanitary service, the zone manager and Guest Services are informed before anyone decides.",
  "Postul „Manager facilități sanitare” hotărăște, în limitele mandatului lui, și spune de ce.":
    "The post “Manager facilități sanitare” decides, within its mandate, and says why.",
  "Deciderul alege între: „Cheamă service-ul sanitar și indică blocul vecin” sau „Închide blocul până la remediere”. Aici alege „Cheamă service-ul sanitar și indică blocul vecin”.":
    "The decider chooses between: “Cheamă service-ul sanitar și indică blocul vecin” (call the sanitary service and point to the next block) or “Închide blocul până la remediere” (close the block until it is fixed). Here they choose “Cheamă service-ul sanitar și indică blocul vecin”.",
  "Registrul păstrează ce cere procedura: bloc afectat, alternativă accesibilă, ora redeschiderii.":
    "The log keeps what the procedure asks for: the affected block, an accessible alternative, the reopening time.",
  "Procedura: Sponsor solicită livrabil suplimentar":
    "Procedure: Sponsor asks for an extra deliverable",
  "Procedura din organigramă pentru „Sponsor solicită livrabil suplimentar”: brand account manager observă, account Director acționează primul, producție activări, juridic, controlling sunt informați, iar decizia se scrie în registru.":
    "The procedure from the org chart for “Sponsor solicită livrabil suplimentar”: the brand account manager notices, the Account Director acts first, activation production, legal and controlling are informed, and the decision is written in the log.",
  "Postul „Brand account manager” observă situația: sponsor solicită livrabil suplimentar.":
    "The post “Brand account manager” notices the situation: sponsor asks for an extra deliverable.",
  "Postul „Account Director” preia situația și scrie propunerea de decizie, cu variantele procedurii.":
    "The post “Account Director” takes over the situation and writes the decision proposal, with the procedure's options.",
  "Sunt informați producție activări, juridic, controlling, înainte să hotărască cineva.":
    "Activation production, legal and controlling are informed before anyone decides.",
  "Postul „Director comercial” hotărăște, în limitele mandatului lui, și spune de ce.":
    "The post “Director comercial” decides, within its mandate, and says why.",
  "Deciderul alege între: „Acceptă livrabilul, cu anexă la contract” sau „Refuză livrabilul suplimentar”. Aici alege „Acceptă livrabilul, cu anexă la contract”.":
    "The decider chooses between: “Acceptă livrabilul, cu anexă la contract” (accept the deliverable, with a contract annex) or “Refuză livrabilul suplimentar” (refuse the extra deliverable). Here they choose “Acceptă livrabilul, cu anexă la contract”.",
  "Registrul păstrează ce cere procedura: cost, aprobare, anexă și termen.":
    "The log keeps what the procedure asks for: cost, approval, annex and deadline.",
  "Procedura: Factură contestată":
    "Procedure: Disputed invoice",
  "Procedura din organigramă pentru „Factură contestată”: contabil furnizori observă, șef contabilitate furnizori acționează primul, achiziții, recepții, contract owner sunt informați, iar decizia se scrie în registru.":
    "The procedure from the org chart for “Factură contestată”: the accounts payable accountant notices, the head of accounts payable acts first, procurement, goods receipt and the contract owner are informed, and the decision is written in the log.",
  "Postul „Contabil furnizori” observă situația: factură contestată.":
    "The post “Contabil furnizori” notices the situation: disputed invoice.",
  "Postul „Șef contabilitate furnizori” preia situația și scrie propunerea de decizie, cu variantele procedurii.":
    "The post “Șef contabilitate furnizori” takes over the situation and writes the decision proposal, with the procedure's options.",
  "Sunt informați achiziții, recepții, contract owner, înainte să hotărască cineva.":
    "Procurement, goods receipt and the contract owner are informed before anyone decides.",
  "Postul „Director financiar” hotărăște, în limitele mandatului lui, și spune de ce.":
    "The post “Director financiar” decides, within its mandate, and says why.",
  "Deciderul alege între: „Plătește partea necontestată” sau „Oprește plata până se confirmă recepția”. Aici alege „Oprește plata până se confirmă recepția”.":
    "The decider chooses between: “Plătește partea necontestată” (pay the undisputed part) or “Oprește plata până se confirmă recepția” (hold the payment until receipt is confirmed). Here they choose “Oprește plata până se confirmă recepția”.",
  "Registrul păstrează ce cere procedura: comandă, dovadă recepție, diferență, soluție.":
    "The log keeps what the procedure asks for: the order, proof of receipt, the difference, the solution.",
  "Procedura: Incident cu date personale":
    "Procedure: Personal data incident",
  "Procedura din organigramă pentru „Incident cu date personale”: agent suport sau analist securitate observă, responsabil securitate IT și manager confidențialitate acționează primul, juridic, furnizor implicat, conducere sunt informați, iar decizia se scrie în registru.":
    "The procedure from the org chart for “Incident cu date personale”: a support agent or security analyst notices, the IT security officer and the privacy manager act first, legal, the vendor involved and management are informed, and the decision is written in the log.",
  "Postul „Analist securitate” observă situația: incident cu date personale.":
    "The post “Analist securitate” notices the situation: personal data incident.",
  "Postul „Responsabil securitate IT” preia situația și scrie propunerea de decizie, cu variantele procedurii.":
    "The post “Responsabil securitate IT” takes over the situation and writes the decision proposal, with the procedure's options.",
  "Sunt informați juridic, furnizor implicat, conducere, înainte să hotărască cineva.":
    "Legal, the vendor involved and management are informed before anyone decides.",
  "Postul „Manager confidențialitate” hotărăște, în limitele mandatului lui, și spune de ce.":
    "The post “Manager confidențialitate” decides, within its mandate, and says why.",
  "Deciderul alege între: „Aplică procedura de incident și restrânge accesul” sau „Monitorizează și revino cu o evaluare”. Aici alege „Aplică procedura de incident și restrânge accesul”.":
    "The decider chooses between: “Aplică procedura de incident și restrânge accesul” (apply the incident procedure and restrict access) or “Monitorizează și revino cu o evaluare” (monitor and come back with an assessment). Here they choose “Aplică procedura de incident și restrânge accesul”.",
  "Registrul păstrează ce cere procedura: cronologie, sisteme afectate, acces restrâns la dosar.":
    "The log keeps what the procedure asks for: timeline, affected systems, restricted access to the file.",
  "Sectorul din fața scenei mari se aglomerează":
    "The sector in front of the main stage gets crowded",
  "Mulțimea se strânge în sectorul din fața scenei mari. Event Control vede problema, arată cine trebuie să vorbească cu cine și propune acțiuni. Dacă nu hotărăște nimeni, după o pauză se trimite crowd management în sector, iar umplerea scade în câteva minute.":
    "The crowd gathers in the sector in front of the main stage. Event Control sees the problem, shows who must talk to whom and proposes actions. If nobody decides, after a pause crowd management is sent to the sector, and the fill level drops within a few minutes.",
  "Event Control":
    "Event Control",
  "Event Control, crowd management":
    "Event Control, crowd management",
  "Programul public":
    "The public programme",
  "Mulțimea se strânge în sectorul din fața scenei mari.":
    "The crowd gathers in the sector in front of the main stage.",
  "Un șuvoi de oameni urcă umplerea sectorului din fața scenei mari spre prag. Numerele sunt simulate.":
    "A stream of people pushes the fill level of the sector in front of the main stage towards the threshold. The numbers are simulated.",
  "Event Control vede problema și lanțul ei.":
    "Event Control sees the problem and its chain.",
  "Problema apare în coloana „Ce cere atenție”, cu cine a observat, cine răspunde, cu cine se coordonează și cine hotărăște. Departamentul crowd management o vede și el.":
    "The problem appears in the “What needs attention” column, with who noticed it, who answers, who it is coordinated with and who decides. The crowd management department sees it too.",
  "Se trimite crowd management în sector. Se aplică doar dacă nu hotărâse deja un om.":
    "Crowd management is sent to the sector. Applies only if a person had not already decided.",
  "Cine hotărăște alege „Trimite echipa”: oamenii cei mai apropiați de la crowd management pleacă spre sector, iar decizia se scrie în registru.":
    "Whoever decides picks “Send the team”: the nearest crowd management people head for the sector, and the decision is written in the log.",
  "Cel care hotărăște alege între: trimite echipa, anunț pe ecrane și de la scenă, volum redus la scena cea mai apropiată sau o trecere deschisă. Aici alege trimiterea echipei.":
    "Whoever decides chooses between: send the team, an announcement on screens and from the stage, reduced volume at the nearest stage or an open passage. Here they choose to send the team.",
  "Echipa ajunge în sector.":
    "The team reaches the sector.",
  "Capsulele oamenilor trimiși ajung la sector, iar problema trece la „Zona se degajează”.":
    "The capsules of the people sent reach the sector, and the problem moves to “Zone clearing”.",
  "Umplerea scade și problema pleacă din listă.":
    "The fill level drops and the problem leaves the list.",
  "După câteva minute de timp simulat umplerea coboară sub prag, iar cardul iese din listă. Decizia rămâne în cronologie.":
    "After a few minutes of simulated time the fill level falls below the threshold and the card leaves the list. The decision stays in the timeline.",
  "De la scanare la clip aprobat":
    "From scan to approved clip",
  "Un artist dă acordul și trimite trei imagini, organizatorul aprobă scanarea, modelul de demo se pregătește (simulat), echipa de conținut, care vede doar numele, face o machetă de clip, șeful Social Media o aprobă și programează publicarea (simulat). Nimic nu pleacă din aplicație.":
    "An artist gives consent and sends three images, the organiser approves the scan, the demo model gets ready (simulated), the content team, who see only the name, make a clip mock-up, and the Social Media lead approves it and schedules publishing (simulated). Nothing leaves the app.",
  "Studio, organizatorul":
    "Studio, the organiser",
  "Studio, echipa de conținut":
    "Studio, the content team",
  "Studio, șeful Social Media":
    "Studio, the Social Media lead",
  "Artistul citește textul și dă acordul.":
    "The artist reads the text and gives consent.",
  "Acordul e un pas separat, cu înregistrarea lui: scopul, textul exact de pe ecran, versiunea și data. Textul e de demo, neverificat juridic.":
    "Consent is a separate step, with its own record: the purpose, the exact text on screen, the version and the date. The text is a demo one, not legally verified.",
  "Artistul alege dacă acceptă să existe un model de demo al imaginii lui. Poate retrage acordul oricând.":
    "The artist chooses whether to accept that a demo model of their likeness exists. They can withdraw consent at any time.",
  "Artistul trimite cele trei imagini de test.":
    "The artist sends the three test images.",
  "La server ajung doar numele, mărimea și amprenta fiecărei imagini, nu imaginile. Scanarea apare în coada organizatorului.":
    "Only the name, size and fingerprint of each image reach the server, not the images. The scan appears in the organiser's queue.",
  "Organizatorul aprobă scanarea.":
    "The organiser approves the scan.",
  "Aprobarea e o decizie în registru, cu scanarea și acordul ca temei. Modelul de demo începe să se pregătească.":
    "The approval is a decision in the log, with the scan and the consent as its basis. The demo model starts to get ready.",
  "Organizatorul aprobă sau respinge scanarea (o respingere cere un motiv pe care artistul îl vede). Aici o aprobă.":
    "The organiser approves or rejects the scan (a rejection needs a reason the artist can see). Here they approve it.",
  "Pasul așteaptă acordul artistului.":
    "The step waits for the artist's consent.",
  "Pasul așteaptă ca artistul să trimită imaginile.":
    "The step waits for the artist to send the images.",
  "Pasul așteaptă aprobarea scanării.":
    "The step waits for the scan to be approved.",
  "Pasul așteaptă ca antrenarea simulată să înceapă.":
    "The step waits for the simulated training to begin.",
  "Modelul încă se antrenează, simulat. Pasul așteaptă ca antrenarea să se termine.":
    "The model is still training, simulated. The step waits for the training to finish.",
  "Pasul așteaptă ca macheta să fie trimisă la aprobare.":
    "The step waits for the mock-up to be sent for approval.",
  "Pasul așteaptă decizia șefului Social Media.":
    "The step waits for the decision of the head of Social Media.",
  "Acordul a fost retras, deci scenariul nu mai poate merge mai departe. Oprește-l.":
    "The consent was withdrawn, so the scenario cannot go on. Stop it.",
  "Clipul a fost respins, deci nu se mai poate programa. Oprește scenariul.":
    "The clip was rejected, so it can no longer be scheduled. Stop the scenario.",
  "Clipul a fost oprit, deci nu se mai poate programa. Oprește scenariul.":
    "The clip was stopped, so it can no longer be scheduled. Stop the scenario.",
  "Modelul se antrenează, simulat.":
    "The model trains, simulated.",
  "Nu se antrenează nimic în realitate: stările trec doar după ceas, fără cronometre. Artistul vede „în antrenare”, echipa de conținut încă nu vede nimic.":
    "Nothing is actually trained: the states only move with the clock, with no timers. The artist sees “in training”, the content team still sees nothing.",
  "Modelul e gata: echipa de conținut vede numele artistului.":
    "The model is ready: the content team sees the artist's name.",
  "Echipa de conținut vede doar numele artistului, nu imaginile, nu acordul și nu calea modelului. Își poate cere o machetă de clip.":
    "The content team sees only the artist's name, not the images, not the consent and not the model's path. They can request a clip mock-up.",
  "Echipa de conținut face o machetă de clip.":
    "The content team makes a clip mock-up.",
  "Piesa, formatul TikTok, stilul UGC și un text. Motorul simulat desenează mișcare abstractă cu numele artistului, marcată „machetă de demo, conținut generat cu AI”.":
    "The track, the TikTok format, the UGC style and a text. The simulated engine draws abstract motion with the artist's name, marked “demo mock-up, AI-generated content”.",
  "Clipul pleacă la aprobare.":
    "The clip goes for approval.",
  "Clipul trimis la aprobare devine o sarcină atribuită șefului Social Media, cu un fir de discuție în care se întoarce răspunsul.":
    "The clip sent for approval becomes a task assigned to the Social Media lead, with a thread where the answer comes back.",
  "Șeful Social Media aprobă clipul.":
    "The Social Media lead approves the clip.",
  "Aprobarea e o decizie înregistrată: cine a cerut, cine a aprobat și pe ce acord. O respingere ar cere un motiv, care ajunge în fir la cel care a cerut clipul.":
    "The approval is a recorded decision: who asked, who approved and on which consent. A rejection would need a reason, which reaches the requester in the thread.",
  "Șeful Social Media aprobă sau respinge clipul. Aici îl aprobă.":
    "The Social Media lead approves or rejects the clip. Here they approve it.",
  "Șeful Social Media programează publicarea, simulat.":
    "The Social Media lead schedules publishing, simulated.",
  "Programarea scrie o înregistrare și o linie de jurnal, nimic altceva: niciun cont real nu e atins.":
    "Scheduling writes a record and a journal line, nothing else: no real account is touched.",
  "Jackpot: de la piesă la șase clipuri aprobate":
    "Jackpot: from a track to six approved clips",
  "Un artist cu model gata și acord activ, o piesă, un brief. Generatorul local (fără model, fără rețea) dă șase variante în cinci stiluri; echipa de conținut editează hook-ul uneia și trimite toate șase; șeful Social Media le aprobă și programează publicarea (simulat). Clipurile se desenează în browser; nimic nu se publică.":
    "An artist with a ready model and active consent, a track, a brief. The local generator (no model, no network) gives six variants in five styles; the content team edits the hook of one and sends all six; the Social Media lead approves them and schedules publishing (simulated). The clips are drawn in the browser; nothing is published.",
  "Jackpot UGC, echipa de conținut":
    "Jackpot UGC, the content team",
  "Artistul dă acordul (dacă nu există deja un model gata).":
    "The artist gives consent (if there is no ready model yet).",
  "Jackpot lucrează doar cu artiști care au dat acordul și au un model gata. Dacă nu există unul, scenariul îl pornește pe cel din Studio.":
    "Jackpot works only with artists who gave consent and have a ready model. If there is none, the scenario starts the one from Studio.",
  "La server ajung doar numele, mărimea și amprenta fiecărei imagini.":
    "Only the name, size and fingerprint of each image reach the server.",
  "Aprobarea e o decizie în registru. Modelul de demo se pregătește, simulat.":
    "The approval is a decision in the log. The demo model gets ready, simulated.",
  "Organizatorul aprobă sau respinge scanarea. Aici o aprobă.":
    "The organiser approves or rejects the scan. Here they approve it.",
  "Modelul e gata: echipa de conținut scrie brief-ul piesei.":
    "The model is ready: the content team writes the track's brief.",
  "Artistul (doar numele), piesa „Valul de vară”, mood, o frază despre temă fără versuri, TikTok, română, șase variante, toate tonurile. Nu se cere și nu se păstrează nici versuri, nici audio.":
    "The artist (name only), the track “Valul de vară”, a mood, one sentence about the theme with no lyrics, TikTok, Romanian, six variants, all tones. No lyrics and no audio are asked for or kept.",
  "Generatorul local dă șase variante în cinci stiluri.":
    "The local generator gives six variants in five styles.",
  "În scenariu nu se apelează niciun model: variantele vin din șabloane, etichetate „variantă locală”. În aplicație, același brief merge la Claude și cade pe șabloane doar când nu merge.":
    "No model is called in the scenario: the variants come from templates, labelled “local variant”. In the app, the same brief goes to Claude and falls back to templates only when that does not work.",
  "Un creator editează hook-ul uneia și trimite toate șase la aprobare.":
    "A creator edits the hook of one and sends all six for approval.",
  "Fiecare variantă devine un clip Studio de tip jackpot, cu brief-ul, creierul care l-a făcut, nota de editare și eticheta „conținut generat cu AI”, și pleacă la șeful Social Media ca sarcină.":
    "Each variant becomes a Studio clip of the jackpot type, with the brief, the engine that made it, the edit note and the label “AI-generated content”, and goes to the Social Media lead as a task.",
  "Echipa de conținut alege ce trimite și poate edita orice text înainte (și editările trec verificarea). Aici le trimite pe toate șase.":
    "The content team chooses what to send and can edit any text first (and the edits pass the check). Here they send all six.",
  "Șeful Social Media aprobă primele trei.":
    "The Social Media lead approves the first three.",
  "Fiecare aprobare e o decizie înregistrată: cine a cerut, cine a aprobat, pe ce acord. O respingere ar cere un motiv, care ajunge în fir la creator.":
    "Each approval is a recorded decision: who asked, who approved, on which consent. A rejection would need a reason, which reaches the creator in the thread.",
  "Șeful Social Media aprobă sau respinge fiecare clip. Aici le aprobă.":
    "The Social Media lead approves or rejects each clip. Here they approve them.",
  "Șeful Social Media aprobă ultimele trei.":
    "The Social Media lead approves the last three.",
  "Nu are rost să stea o săptămână pe șase clipuri: le trece pe rând, fiecare cu decizia lui.":
    "There is no point in sitting a week on six clips: they go through one by one, each with its own decision.",
  "Șeful Social Media programează publicarea celor șase, simulat.":
    "The Social Media lead schedules publishing of the six, simulated.",
  "Programarea scrie o înregistrare și o linie de jurnal, nimic altceva: niciun cont real nu e atins. Artistul vede clipurile aprobate pe pagina lui, doar citire.":
    "Scheduling writes a record and a journal line, nothing else: no real account is touched. The artist sees the approved clips on their page, read only.",
  "Evacuare parțială a sectorului scenei mari":
    "Partial evacuation of the main stage sector",
  "EXERCIȚIU, rulat accelerat de la plan la încheiere, în doi pași la pornire și la oprire. Nu rămâne nimic activ după el. Cifrele sunt estimări de demo; decizia aparține responsabilului de siguranță.":
    "EXERCISE, run accelerated from plan to close, in two steps at start and at stop. Nothing stays active after it. The figures are demo estimates; the decision belongs to the safety officer.",
  "Event Control, EXERCIȚIU de evacuare":
    "Event Control, evacuation EXERCISE",
  "Jurnal de incident":
    "Incident log",
  "Programul public (anunțul pentru participanți)":
    "The public programme (the announcement for attendees)",
  "EXERCIȚIU: platforma calculează planul de evacuare al sectorului scenei mari.":
    "EXERCISE: the platform calculates the evacuation plan of the main stage sector.",
  "EXERCIȚIU. Platforma calculează trasee spre porți pe aleile terenului, capacitatea fiecărei porți, timpul și echipele care se mută. Nu pornește nimic: cere confirmarea.":
    "EXERCISE. The platform calculates routes to the gates along the site's paths, the capacity of each gate, the time and the teams that move. Nothing starts: it asks for confirmation.",
  "EXERCIȚIU: organizatorul confirmă. Evacuarea pornește.":
    "EXERCISE: the organiser confirms. The evacuation starts.",
  "EXERCIȚIU. A doua confirmare pornește evacuarea: bannerul apare pe Event Control, pe perete și pe telefoanele echipelor, iar participanții primesc un anunț marcat „exercițiu”.":
    "EXERCISE. The second confirmation starts the evacuation: the banner appears on Event Control, on the wall and on the teams' phones, and attendees get an announcement marked “exercise”.",
  "Aici hotărăște un om, responsabilul de siguranță: confirmă planul sau renunță. În exercițiu, regia confirmă în locul lui.":
    "Here a person decides, the safety officer: confirms the plan or drops it. In the exercise, the director's desk confirms in their place.",
  "EXERCIȚIU: echipele pleacă spre porți, mulțimea curge spre ieșiri.":
    "EXERCISE: the teams head for the gates, the crowd flows towards the exits.",
  "EXERCIȚIU. Oamenii de la crowd management și de la securitate primesc cererea pe telefon (sau răspund simulat), iar pe hartă săgețile arată traseele și mulțimea pornește spre porți.":
    "EXERCISE. The crowd management and security people get the request on their phones (or answer in simulation), and on the map the arrows show the routes and the crowd heads for the gates.",
  "EXERCIȚIU: sectorul se golește.":
    "EXERCISE: the sector empties.",
  "EXERCIȚIU. Planul rulează de cincisprezece ori mai repede decât în realitate: zona se golește, iar timpul estimat de platformă se apropie de sfârșit.":
    "EXERCISE. The plan runs fifteen times faster than in reality: the zone empties and the time the platform estimated nears its end.",
  "EXERCIȚIU: organizatorul încheie evacuarea, în doi pași.":
    "EXERCISE: the organiser ends the evacuation, in two steps.",
  "EXERCIȚIU. Încheierea cere și ea o confirmare. După ea, bannerul dispare, anunțul se retrage, oamenii se întorc la posturi și nu rămâne nimic activ.":
    "EXERCISE. Closing also asks for a confirmation. After it, the banner disappears, the announcement is withdrawn, people go back to their posts and nothing stays active.",
  "Aici hotărăște un om: zona se consideră sigură abia după ce responsabilul de siguranță confirmă.":
    "Here a person decides: the zone counts as safe only after the safety officer confirms.",
  "EXERCIȚIU încheiat: jurnalul păstrează tot.":
    "EXERCISE ended: the log keeps everything.",
  "Jurnalul de incident are linia întregului exercițiu: cine a cerut, cine a confirmat, cine a fost trimis, ce a răspuns fiecare și când s-a încheiat, cu export CSV și variantă de tipărit.":
    "The incident log has the line of the whole exercise: who asked, who confirmed, who was sent, what each answered and when it ended, with CSV export and a printable version.",

  // why a scenario cannot start, and what the run controls answer
  'Structura nu e încărcată. Apasă „Pornește de la zero”.': 'The structure is not loaded. Press \u201cStart from zero\u201d.',
  'O evacuare este deja în curs. Încheie-o întâi din Event Control.': 'An evacuation is already under way. End it first from Event Control.',
  'Concertul din 8 iulie nu mai e în program. Apasă „Pornește de la zero”.': 'The 8 July concert is no longer in the programme. Press \u201cStart from zero\u201d.',
  'Artistul a anunțat deja ceva și așteaptă un răspuns. Apasă „Pornește de la zero” sau lucrează la anunț.': 'The artist has already reported something and is waiting for an answer. Press \u201cStart from zero\u201d or work on the notice.',
  'Programul nu are niciun act. Apasă „Pornește de la zero”.': 'The programme has no act. Press \u201cStart from zero\u201d.',
  'Structura nu are postul de șef Social Media sau echipa Creatori.': 'The structure has no Social Media lead post or no Creators team.',
  'Pornit pas cu pas. Apasă „Pasul următor”.': 'Started step by step. Press \u201cNext step\u201d.',
  'Pornit. Pașii se fac singuri, pe măsură ce trece timpul.': 'Started. The steps happen by themselves as time passes.',
  'Gata. Datele au revenit la cele de la început.': 'Done. The data is back to how it started.',
  'Confirmă mai întâi, ca să nu ștergi din greșeală.': 'Confirm first, so nothing is deleted by mistake.',
  'Scenariul s-a oprit. Ce a făcut până acum rămâne în date.': 'The scenario stopped. What it did so far stays in the data.',
}

const RULES: ReadonlyArray<readonly [RegExp, (m: RegExpExecArray) => string]> = [
  [/^Pasul (\d+) s-a făcut\.$/, (m) => `Step ${m[1]} done.`],
  [/^„(.+)” a fost deja schimbat în program\. Apasă „Pornește de la zero” ca să joci scenariul din nou\.$/, (m) => `\u201c${m[1]}\u201d was already changed in the programme. Press \u201cStart from zero\u201d to play the scenario again.`],
  [/^„(.+)” are deja un acord sau o scanare în Studio( care nu e gata)?\. Apasă „Pornește de la zero” ca să joci scenariul din nou\.$/, (m) => `\u201c${m[1]}\u201d already has a consent or a scan in Studio${m[2] ? ' that is not ready' : ''}. Press \u201cStart from zero\u201d to play the scenario again.`],
]

export function trScenario(lang: Lang, text: string | null | undefined): string {
  if (!text) return text ?? ''
  if (lang === 'ro') return text
  const hit = EXACT[text]
  if (hit !== undefined) return hit
  for (const [re, f] of RULES) {
    const m = re.exec(text)
    if (m) return f(m)
  }
  return text
}

/** Whether the glossary has an English for `text`, for the tests. */
export const knownScenario = (text: string): boolean => EXACT[text] !== undefined || RULES.some(([re]) => re.test(text))
