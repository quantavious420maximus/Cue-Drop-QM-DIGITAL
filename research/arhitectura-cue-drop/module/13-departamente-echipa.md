# Modulul 13: Departamente și arborele echipei

Prioritate la demo: **important**. Depinde de: [06 Structura și deciziile](06-structura-decizii.md), [12 Oameni](12-oameni.md). Folosește și: [11 Mesaje, predări și jurnal](11-mesaje-jurnal.md) (cererea dintre departamente este o predare), [08 Event Control](08-event-control.md) (ceasul, sursa cifrelor, problemele, stocul), [15 Firme și contracte](15-firme-contracte.md) și [16 Facturi, bugete, stoc și salarizare](16-facturi-bugete-stoc-salarizare.md) (bugetul și conturile departamentului), [19 Logistică și program](19-logistica-program.md) (sarcinile), [21 Siguranța publicului](21-siguranta-publicului.md) (sarcinile de echipă ale paginii `/echipa` se nasc din decizia unui incident), [33 Bucla](33-bucla.md) (blocul „Social și creatori”), [05 Evenimente](05-evenimente.md) (evenimentul pregătit și invitatul lui), [01 Poarta, roluri, coduri QR](01-poarta-roluri-qr.md) (poarta de căi și aterizarea după intrare), [03 Cadrul aplicației](03-cadru-limba-tur.md) (RO/EN, pagina „nu există”, turul).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).
Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; unde dicționarul are și varianta engleză, ea e dată după bară („RO” / „EN”). Numele cu litere mici și liniuță jos (`to_department_id`, `in_lucru`) sunt denumiri de câmpuri, de stări sau de chei de date, adică nume pe care le alegem noi; nu sunt cod. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. „Casa departamentului” este pagina `/consola/departament/[id]`. „Cerere” este numele pe care departamentele îl dau unei predări (o înregistrare din modulul 11) care merge de la un departament la altul. „Sesiune” este identitatea autentificată (proprietar, organizator, post, echipă). „Ceasul camerei de control” este ceasul simulat din [08 Event Control](08-event-control.md). Acest modul are trei suprafețe: casa departamentului (partea mare), arborele echipei (o vedere a paginii de structură din modulul 06, dar construită aici) și pagina `/echipa` (sarcinile echipelor, pentru rolul „echipă”).

## 1. Scop

Modulul răspunde la trei întrebări ale unui om care lucrează la festival: „ce am de făcut azi în departamentul meu”, „cine e în echipa mea și în a celor de lângă mine” și „ce am de făcut ca echipă după o decizie a organizatorului”.

1. **Casa departamentului** (`/consola/departament/[id]`). O pagină pe departament, aceeași pentru toate cele 84 de departamente ale demonstrației. De sus în jos: titlul („01 · Direcție generală”), direcția și sursa cifrelor, cine e șeful, lista „Ce ai de făcut azi”, patru cifre despre oameni, apoi cinci secțiuni în file: oamenii departamentului, cererile primite și trimise (cu formularul de trimitere), problemele deschise din zona departamentului, sarcinile deschise, bugetul și stocul, și o filă „Detalii” (toate posturile, echipele, deciziile, conturile).
2. **Cererile dintre departamente.** Un departament cere altuia ceva („zece oameni la poarta 2”) cu un termen. Cererea ajunge la șeful departamentului ales, are patru stări vizibile (Trimisă, Acceptată, Făcută, Refuzată), un refuz cere întotdeauna un motiv, iar fiecare mutare se vede la ambele părți, apare în firul de mesaje și intră în jurnal. Cererea este o predare din [11 Mesaje, predări și jurnal](11-mesaje-jurnal.md): aceeași înregistrare, același fir, aceeași istorie; modulul de față adaugă doar cele patru cuvinte, regula „cine o mută” și ecranul.
3. **Cine ajunge unde.** Un om care intră printr-un post al evenimentului de demonstrație (link din `/qr`, invitație din pagina Oameni, cod mai vechi de post) ajunge direct în casa departamentului lui, indiferent de nivel. Invitatul unui eveniment pregătit ajunge în casa departamentului lui din acel eveniment.
4. **Descărcarea tabelelor.** Șase tabele ale casei (oameni, cereri, probleme, sarcini, stoc, buget) se descarcă ca fișiere CSV, exact cu rândurile pe care le arată pagina, cu sursa cifrelor pe fiecare rând unde cifrele vin din Event Control.
5. **Casa într-un eveniment pregătit.** Un eveniment pregătit are structura, oamenii și invitațiile lui; cererile, problemele, sarcinile, bugetul și stocul nu sunt ale lui încă, iar pagina spune asta în loc să împrumute cifre din demonstrație.
6. **Arborele echipei.** Organizația (evenimentul, cele 12 direcții, departamentele lor, cele două echipe ale fiecărui departament și fiecare om) desenată ca un arbore care se deschide nivel cu nivel, cu căutare după om, rol sau departament, cu tastatura, pe laptop și pe telefon. Trăiește ca vedere „Arbore” a paginii `/consola/structura` (care aparține modulului 06) și este vederea ei implicită.
7. **Pagina `/echipa`.** Pagina rolului „echipă”: sarcinile pe care decizia organizatorului pentru un incident al unui concert le dă celor patru echipe (transport, tehnic, comunicare, suport), cu „Am preluat” și „Gata”.

### Non-scopuri

- Modulul nu scrie niciodată din citirea casei: deschiderea unei case, de câte ori, nu modifică magazia (nicio înregistrare, niciun contor, nicio intrare în jurnal).
- Nu creează departamente, posturi sau echipe și nu le oprește sau pornește: asta este structura din [06 Structura și deciziile](06-structura-decizii.md). Casa doar le citește și spune „este oprit” când un departament e oprit.
- Nu pune oameni pe posturi și nu trimite invitații: asta este [12 Oameni](12-oameni.md). Casa doar leagă spre pagina Oameni.
- Nu are un al doilea sistem de mesaje: cererea este o predare și firul ei se citește în Mesaje, nu într-o căsuță proprie a casei.
- Nu calculează stocul, problemele, ceasul, bugetul sau turele: le citește prin „vederea unică” din [08 Event Control](08-event-control.md) și din modulele financiare. O cifră a casei nu poate diferi de cea din Event Control.
- Nu are fotografii de oameni: arborele arată inițiale, niciodată o poză, și nu inventează poze.
- Nu are date personale în arbore (data nașterii, salariu, angajator, contract): doar nume, post, loc de muncă, dacă e de tură și dacă e șef de echipă.
- Nu are editare în arbore: arborele este numai citire.
- Nu are paginare pe server, filtre salvate, sortare aleasă de utilizator sau notificări.
- Pagina `/echipa` nu creează sarcini (ele se nasc din decizia unui incident, modulul 21) și nu are alt rol decât „preia” și „gata”.
- Rolul „echipă” nu deschide casa departamentului și nu deschide structura; rolul „client” și „artist” nu deschid nimic din acest modul.

## 2. Cine îl folosește

Matricea completă a rolurilor este în [../05-roluri-si-acces.md](../05-roluri-si-acces.md). Pentru acest modul:

| Sesiune | Casa departamentului | Arborele echipei | Pagina `/echipa` | Limite |
|---|---|---|---|---|
| Fără sesiune | nu (poarta o respinge) | nu | nu | nicio dată nu iese |
| Proprietar (sesiunea parolei) | deschide orice departament care există; mută cererile în numele șefului destinatar; vede bugetul oricărui departament | tot arborele (organizație întreagă) | da | nu are post propriu: scrie ca „șeful departamentului” |
| Rolul „organizator” | la fel ca proprietarul; vede și legăturile „Mesaje și predări”, „Înapoi la structură”, linkurile către contracte, facturi, bugete, decizii | tot arborele | da, preia și încheie sarcini | trimite o cerere în numele șefului propriului departament; într-un departament fără șef nu poate trimite |
| Rolul „post”, șef de departament | doar casa departamentului lui; mută cererile primite; trimite cereri; vede bugetul lui și conturile lui | nu are acces la `/consola/structura` (403), deci nici la arbore | nu (403) | nu deschide casa altui departament (pagina „nu există”) |
| Rolul „post”, șef de echipă sau post de execuție | casa departamentului lui, doar citire a cererilor (nu le mută); nu vede bugetul; poate trimite o cerere ca postul lui | nu | nu | un post simplu nu poate acționa în numele șefului |
| Rolul „post”, director de direcție | casele departamentelor direcției lui; nu are post de departament, deci nu poate trimite cereri de pe casă | nu | nu | aterizează unde ateriza înainte (nu în casă) |
| Rolul „post”, director general (DG) | deschide orice departament (domeniul „tot”), dar acționează ca postul lui: trimite cereri doar din casa departamentului lui și nu mută cererile altor departamente | nu | nu | nu vede legăturile rezervate organizatorului și proprietarului (vezi 6.3) |
| Rolul „post” legat de un post inexistent sau fără legătură | nu | nu | nu | pagina „nu există” |
| Rolul „echipă” | nu (403) | nu | da, preia și încheie sarcini | niciun alt ecran din consolă |
| Rolurile „client”, „artist”, „marketing” | nu | nu | nu | 403 |
| Invitat al unui eveniment pregătit (post cu link de eveniment) | casa departamentului lui în acel eveniment, doar oameni și pregătire | nu | nu | nu vede „Event Control” în legături |

Reguli de acces în cuvinte: proprietarul și organizatorul deschid orice departament care există; o sesiune legată de un post deschide departamentul postului ei (șef, șef de echipă sau post simplu) și, dacă este director de direcție, departamentele direcției; orice alt departament „nu există” pentru ea. Poarta de căi lasă un post doar pe pagina unui singur departament (calea `/consola/departament/<id>`, cu sau fără bară la sfârșit), nu pe `/consola/departament`, nu pe `/consola/departament/` goală, nu pe ceva mai jos (`/consola/departament/<id>/altceva`), nu pe căi cu `..`, nu pe `/consola/structura`.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (6), capturate din aplicația de referință:

- [/echipa · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=71-2) · 1440x900 · pagina 06 Instrumente
- [/consola/departament/[id] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=10-2) · 1440x1365 · pagina 01 Event Control (Acum)
- [/consola/departament [tab Buget și stoc] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=165-2) · 1440x900 · pagina 01 Event Control (Acum)
- [/consola/departament [tab Cereri] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=162-2) · 1440x1464 · pagina 01 Event Control (Acum)
- [/consola/departament [tab Probleme] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=163-2) · 1440x900 · pagina 01 Event Control (Acum)
- [/consola/departament [tab Sarcini] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=164-2) · 1440x938 · pagina 01 Event Control (Acum)
<!-- figma-end -->

Titlul filei browserului la casă este „Departament” (RO) / „Department” (EN). Toate textele au variantă RO și EN; limba o alege utilizatorul (modulul 03). Unde textul are un loc de completat, el apare ca `{nume}`.

### 3.1 Casa departamentului, `/consola/departament/[id]`, de sus în jos

Scopul: un om vede într-un loc ce are de făcut azi departamentul lui și poate răspunde la cererile primite. Elementele, în ordinea de pe ecran:

1. **Antet (titlu de pagină, h1).** Titlul este codul de două cifre, un punct de mijloc și numele departamentului: „01 · Direcție generală”, „02 · Producție executivă”. Sub titlu, pe un rând care trece la linie nouă dacă nu încape:
   - un ecuson de ton „brand” cu numele direcției („Conducere și coordonare”);
   - fișa sursei cifrelor (`data-testid="data-chip"`), doar în evenimentul de demonstrație: „Simulare” (ton avertisment) când sursa e simulatorul; „Live · acum 4 s” (ton ok), „Live (mixt) · acum 4 s”, „Live · fără date” (ton scarlet) sau „Live · fără date de 2 min” (ton scarlet) când sursa e live, exact ca în Event Control; titlul de tooltip este propoziția lungă a fișei (pentru simulare: „Toate numerele de pe acest ecran sunt inventate pentru demonstrație (date simulate).”);
   - un ecuson neutru „Date de test” / „Test data”, doar în demonstrație;
   - textul „Raportează către {to}.” / „Reports to {to}.” cu valoarea din departament (de exemplu „Raportează către Organizator.” pentru 01, „Raportează către Director general.” pentru 02).
2. **Nota evenimentului pregătit** (`data-testid="dep-event-note"`, ton „brand”), doar când pagina citește un eveniment pregătit. Pentru organizator care lucrează în acel eveniment: „Evenimentul pregătit „{name}” e cel activ. Aici sunt oamenii și pregătirea departamentului în el. Cererile, problemele, sarcinile, bugetul și stocul sunt ale evenimentului de demo și nu se arată pentru „{name}”.” / „The prepared event "{name}" is the active one. Here are the department's people and readiness in it. Requests, problems, tasks, budget and stock belong to the demo event and are not shown for "{name}".” Pentru invitatul evenimentului: „Ești în evenimentul pregătit „{name}”. Aici sunt oamenii și pregătirea departamentului tău în el; ce nu există încă în el e scris mai jos.” / „You are in the prepared event "{name}". Here are the people and the readiness of your department in it; what does not exist in it yet is listed below.”
3. **Avertisment fără date** (ton avertisment, `role="status"`), doar când sursa live nu a trimis încă nimic: „Sursa live nu a trimis încă nimic, deci nu e nicio cifră de arătat.” / „The live source has not sent anything yet, so there is no figure to show.”
4. **Rândul șefului** (`data-testid="dep-head"`), un paragraf. Trei variante: dacă departamentul are post de șef și are om pe el: „Șef: {title}, {holder}.” / „Head: {title}, {holder}.” (de exemplu „Șef: Director general, Cap Unu.”); dacă postul de șef nu are om: „Postul de șef, {title}, nu are încă un om pus pe el.” / „The head post, {title}, has nobody on it yet.”; dacă departamentul nu are post de șef: „Departamentul nu are un post de șef.” / „The department has no head post.”
5. **Cardul „Ce ai de făcut azi”** (`data-testid="azi"`, titlu h2 cu `id="azi-title"`).
   - Subtitlu în demonstrație: „Cele mai urgente lucruri ale departamentului, la ceasul {clock}.” / „The department's most urgent things, at the clock of {clock}.” (ceasul în forma `HH:MM`); în eveniment pregătit: „Ce mai lipsește departamentului ca să fie gata de lucru.”
   - Lista are câte un rând pe lucru de făcut (`data-todo=<fel>`), cu textul din tabelul 5.1 (DEP-10) și un link pe același rând, care duce la o secțiune a paginii (ancoră). Textele rândurilor și ale linkurilor:

| Fel (`data-todo`) | Text RO | Text EN | Link RO / EN | Ancora |
|---|---|---|---|---|
| decide | „Cereri de acceptat sau de refuzat: {n}” | „Requests to accept or refuse: {n}” | „Răspunde” / „Answer” | `#cereri` |
| in_work | „Cereri acceptate, încă nefăcute: {n}” | „Requests accepted, not yet done: {n}” | „Vezi cererile” / „See the requests” | `#cereri` |
| problems | „Probleme deschise în zona departamentului: {n}” | „Open problems in the department's area: {n}” | „Vezi problemele” / „See the problems” | `#probleme` |
| tasks | „Sarcini cu termenul azi sau trecut: {n}” | „Tasks due today or overdue: {n}” | „Vezi sarcinile” / „See the tasks” | `#sarcini` |
| stock | „Produse sub pragul de stoc: {n}” | „Products under their stock threshold: {n}” | „Vezi stocul” / „See the stock” | `#stoc` |
| no_head | „Postul de șef nu are încă un om pus pe el” (fără număr) | „The head post has nobody on it yet” | „Vezi oamenii” / „See the people” | `#oameni` |
| empty_posts | „Posturi fără om: {n}” | „Posts with nobody on them: {n}” | „Vezi oamenii” / „See the people” | `#oameni` |
| not_entered | „Oameni care nu au intrat încă: {n}” | „People who have not entered yet: {n}” | „Vezi oamenii” / „See the people” | `#oameni` |

   - Când nu e nimic de făcut (`data-testid="azi-empty"`): „Nimic urgent azi.” / „Nothing urgent today.” urmat, în demonstrație, de „Următorul pas: trimite o cerere altui departament sau verifică oamenii departamentului.” / „Next step: send a request to another department or check the department's people.”; în eveniment pregătit „Departamentul e pregătit. Următorul pas: verifică lista „Gata de lucru” a evenimentului.” / „The department is ready. Next step: check the event's "Ready for work" list.”
   - Un link cu ancoră deschide fila care conține ținta (vezi 3.1 „Filele”), apoi derulează la ea.
6. **Rândul de patru cifre** (maximum patru; fiecare cifră e un card; textul de detaliu apare la trecerea cu mouse-ul sau la focus de tastatură; cardul cu detaliu are `tabindex` 0):

| Etichetă RO / EN | Valoare | Detaliu RO / EN |
|---|---|---|
| „Pe post” / „On post” | numărul de oameni puși pe un post (au intrat + invitați + fără invitație) | „din {n} posturi, {empty} fără om.” / „of {n} posts, {empty} with nobody.”; dacă există titulari de test se adaugă, după un spațiu, „{test} au titular de test.” / „{test} have a test holder.” |
| „Au intrat” / „Entered” | numărul celor cu starea „a intrat” | „prin invitație” / „through their invitation” |
| „Invitați” / „Invited” | numărul celor invitați care n-au intrat | „încă nu au intrat; {n} pe post, neinvitați încă” / „not in yet; {n} on a post, not invited yet”, unde {n} este numărul celor pe post fără invitație |
| „De tură acum” / „On shift now” | numărul posturilor de tură acum după program; „-” în eveniment pregătit | în demonstrație „după program, la ceasul {clock}” / „by the schedule, at the clock of {clock}”; în eveniment „Turele sunt doar în evenimentul de demo” / „Shifts exist only in the demo event” |

7. **Blocul Social** (doar pentru departamentul „74 · Social și creatori”, doar în demonstrație): blocul „Bucla” cu aprobările de clipuri, clipurile aprobate, campaniile în curs și ce au adus linkurile, așa cum e descris în [33 Bucla](33-bucla.md). Aprobarea o poate face doar șeful social (vezi acel modul). Turul ghidat (`data-tour="department"`, pe containerul paginii) poposește aici: „Casa unui departament” / „A department home”: „Fiecare departament are casa lui: oamenii, cererile către alte departamente și, aici, clipurile de aprobat. Acesta e Social și creatori.”
8. **Filele** (componenta de file a aplicației; lista de file are eticheta „Secțiunile departamentului” / „The sections of the department”). Fiecare buton de filă are `data-testid="tab-<id>"`. O filă cu număr diferit de zero arată numărul lângă nume. Toate panourile rămân montate (un formular își păstrează ce s-a scris); doar cel ales se vede. O adresă cu ancoră care numește o filă, sau orice element dintr-o filă, o deschide.

| Id filă | Etichetă RO / EN | Număr în etichetă | Apare când |
|---|---|---|---|
| oameni | „Oameni” / „People” | niciunul | întotdeauna, prima |
| cereri | „Cereri” / „Requests” | cererile primite încă deschise (Trimisă sau Acceptată) | doar în demonstrație |
| probleme | „Probleme” / „Problems” | numărul problemelor | doar în demonstrație |
| sarcini | „Sarcini” / „Tasks” | numărul sarcinilor deschise | doar în demonstrație |
| resurse | „Buget și stoc” / „Budget and stock” | produsele sub prag (0 dacă sursa live nu are date) | doar când există buget (vizibil sesiunii) sau stoc |
| detalii | „Detalii” / „Details” | niciunul | întotdeauna, ultima |

   În eveniment pregătit există doar filele „Oameni” și „Detalii”.
9. **Legături de la sfârșit** (element de navigare cu eticheta „Mergi la” / „Go to”; deschis de textul „Vezi și” / „See also”):
   - „Event Control” (`/control`), pentru oricine nu e invitat de eveniment pregătit;
   - „Postul meu” / „My post” (`data-testid="dep-link-post"`), pentru sesiunea legată de un post: `/eu`, iar pentru invitatul evenimentului pregătit `/eu/eveniment`;
   - „Oameni” / „People” → `/consola/oameni?dep=<id>`, doar când sesiunea are domeniu de oameni (organizator, proprietar, șef de departament, director de direcție) și nu e invitat;
   - „Mesaje și predări” / „Messages and handoffs” → `/consola/mesaje?cutie=department:<id>`, doar organizatorul, doar în demonstrație;
   - „Înapoi la structură” / „Back to the structure” → `/consola/structura`, doar organizatorul.

**Stări ale paginii**

| Stare | Ce se vede |
|---|---|
| Încărcare | schelet de pagină până răspunde serverul; pagina se citește la fiecare cerere (ceasul și cine e de tură se schimbă) |
| Departament inexistent sau fără drept | pagina „nu există” a aplicației (titlul „Pagina nu există”, `data-testid="not-found"`), fără nicio cifră din departamentul cerut; starea HTTP rămâne 200, iar pe căile respinse de poartă (rol greșit) răspunsul este 403 |
| Departament oprit | un card cu textul „Departamentul „{name}” este oprit. Îl poți porni din pagina structurii.” / „The department "{name}" is switched off. You can switch it on from the structure page.” și linkul „Înapoi la structură” spre `/consola/structura`; nimic altceva |
| Eroare la mutarea sau trimiterea unei cereri | mesajul din 3.2 și 3.3, sub butoane, fără a pierde ce a scris omul |
| Telefon (sub 768 px) | cardurile se așază una sub alta; cele două liste de cereri se așază una sub alta (două coloane doar de la lățimea „lg”); lista de file se derulează pe orizontală în interiorul ei, nu împinge pagina; nicio derulare orizontală a paginii |
| Fără drept | vezi „Departament inexistent sau fără drept”; un rol fără drept la cale primește 403 de la poartă |
| Eveniment pregătit | vezi nota de la punctul 2 și lista de ce există doar în demonstrație, 3.1.1 |
| Sursă live fără date | avertismentul de la punctul 3; problemele sunt o listă goală, stocul arată „-” (3.1.5), fișa sursei arată „Live · fără date” |

#### 3.1.1 Fila „Oameni” (ancora `#oameni`)

- Secțiune cu `aria-labelledby` către titlul „Oamenii departamentului” / „The department's people” (h2, `id="oameni-title"`) și, sub el, „Fiecare post, cu omul de pe el și starea lui.” / „Every post, with the person on it and their state.”; cardul are `data-testid="people"`.
- Tabelul (eticheta „Oamenii departamentului”) are antetul „Post” / „Post”, „Om” / „Person”, „Stare” / „State”. Un rând pe post, în ordinea din regula DEP-12. Fiecare rând are atributul `data-state` cu starea (activ, invitat, pe_post, titular_test, gol). Celula „Post” arată titlul postului și, dedesubt, în text mic, numele locului de muncă. Celula „Om” arată numele omului sau o liniuță „-” dacă nu e nimeni. Celula „Stare” arată un ecuson cu starea și, dacă postul e de tură acum, încă un ecuson „De tură” / „On shift” (ton ok).
- Stările și tonurile ecusoanelor: „A intrat” / „Entered” (ok), „Invitat” / „Invited” (brand), „Pe post, neinvitat” / „On post, not invited” (avertisment), „Titular de test” / „Test holder” (neutru), „Fără om” / „Nobody” (neutru).
- Doar primele 8 rânduri se arată; dacă sunt mai multe: „Încă {n} posturi sunt la „Detalii”.” / „{n} more posts are under "Details".”
- Departament fără niciun post: stare goală cu titlul „Departamentul nu are posturi.” / „The department has no posts.” și subtitlul „Adaugă-le din constructorul de organigramă.” / „Add them from the org chart builder.”
- Sub tabel, un paragraf cu „Descarcă tabelul (CSV)” / „Download the table (CSV)” (`data-testid="dep-csv-oameni"`, atribut de descărcare, tooltip „Aceleași rânduri ca pe pagină, cât are voie sesiunea ta să vadă; cifrele din Event Control au sursa trecută pe fiecare rând.” / „The same rows as on the page, as much as your session may see; the figures of Event Control carry their source on every row.”) și, după „ · ”, linkul „Pune oameni pe posturi” / „Put people on posts” spre `/consola/oameni?dep=<id>`, doar când sesiunea are domeniu de oameni și nu e invitat.
- Doar în eveniment pregătit, sub secțiune apare cardul `data-testid="demo-only"`: titlul „Ce există doar în evenimentul de demo” / „What exists only in the demo event”, subtitlul „Un eveniment pregătit are structura, oamenii și invitațiile lui. Restul nu e al lui încă și nu se arată aici ca și cum ar fi.” / „A prepared event has its own structure, people and invitations. The rest is not its own yet and is not shown here as if it were.” și o listă cu cinci rânduri: „Cererile între departamente” / „Requests between departments”, „Problemele deschise din zona departamentului” / „Open problems in the department's area”, „Sarcinile departamentului” / „The department's tasks”, „Bugetul și stocul” / „Budget and stock”, „Turele și cine e de serviciu acum” / „Shifts and who is on duty now”.

#### 3.1.2 Fila „Cereri” (ancora `#cereri`)

- Dacă departamentul nu are post de șef (și nu e eveniment pregătit): o notă de ton avertisment, `role="status"`, `data-testid="dep-nohead"`. Pentru organizator: „Departamentul nu are un post de șef. Cererile primite le muți tu: accepți, închizi sau refuzi în numele celui mai înalt post rămas, iar jurnalul notează că a fost un înlocuitor.” / „The department has no head post. You move the requests it receives: accept, close or refuse in the name of its most senior remaining post, and the journal notes that it was a stand-in.” Pentru oricine altcineva: „Departamentul nu are un post de șef, deci cererile primite nu le poate muta nimeni din departament. Le mută organizatorul, până se pune un șef.” / „The department has no head post, so nobody in the department can move the requests it receives. The organiser moves them until a head is appointed.”
- Regiunea (secțiune cu `id="cereri"`, `aria-label` „Cereri primite, Cereri trimise”) are două carduri una lângă alta de la lățimea „lg”, una sub alta mai jos:
  - „Cereri primite” (`data-testid="cereri-primite"`, `id="cereri-primite"`), subtitlu „Ce așteaptă alte departamente de la voi.” / „What other departments are waiting for from you.”; titlu EN „Requests received”, subtitlu EN „What other departments are waiting for from you.” Gol: „Nicio cerere primită.” / „No request received.” cu subtitlul „Când un alt departament vă cere ceva, apare aici.” / „When another department asks you for something, it shows up here.”
  - „Cereri trimise” / „Requests sent” (`data-testid="cereri-trimise"`), subtitlu „Ce ați cerut voi altor departamente.” / „What you asked other departments for.” Gol: „Nicio cerere trimisă.” / „No request sent.” cu subtitlul „Trimite una din formularul de mai jos.” / „Send one from the form below.”
- Fiecare listă arată primele 6 cereri; restul sunt într-o secțiune pliabilă cu rezumatul „Detalii” / „Details”.
- **Un rând de cerere** (element de listă, `data-testid="request"`, cu `data-id` = id-ul predării, `data-state` = starea de mai jos, `data-side` = „received” sau „sent”), de sus în jos:
  1. Un ecuson cu starea, lângă subiectul cererii (text îngroșat): „Trimisă” / „Sent” (ton avertisment), „Acceptată” / „Accepted” (brand), „Făcută” / „Done” (ok), „Refuzată” / „Refused” (neutru).
  2. Linia „De la {from}” / „From {from}” (la cererile primite; {from} este numele departamentului trimițătorului, sau titlul postului dacă nu are departament) sau „Către {to}” / „To {to}” (la cele trimise; {to} este numele departamentului destinatar), apoi „ · ” și „Termen {due}” / „Due {due}”, unde termenul este scris ca `ZZ.LL HH:MM` din ceasul de perete al festivalului, de exemplu „27.11 18:00”.
  3. Dacă cererea e refuzată: „Motiv: {reason}” / „Reason: {reason}” (`data-testid="request-reason"`).
  4. Dacă sesiunea poate muta cererea acum: butoanele din 3.2 (`data-testid="request-moves"`).
  5. Dacă e o cerere primită, încă deschisă, și sesiunea nu are nicio mutare: o frază: „Cererea o acceptă sau o refuză șeful departamentului.” / „The head of the department accepts or refuses the request.”; dacă departamentul nu are șef: „Departamentul nu are șef: cererea o mută organizatorul.” / „The department has no head: the organiser moves the request.”
  6. Dacă cererea are detaliu sau sesiunea e organizator: o secțiune pliabilă cu rezumatul „Detalii” care conține detaliul (păstrează rândurile) și, doar pentru organizator, linkul „Firul de mesaje al cererii” / „The message thread of the request” spre `/consola/mesaje?cutie=department:<id departament>`.
- Sub liste, un paragraf cu „Descarcă tabelul (CSV)” (`data-testid="dep-csv-cereri"`).
- **Cardul „Trimite o cerere”** (`data-testid="send-request"`): titlu „Trimite o cerere” / „Send a request”, subtitlu „Cererea ajunge la șeful departamentului ales. Firul ei apare și în Mesaje.” / „The request goes to the head of the department you pick. Its thread also shows up in Messages.” Dacă sesiunea nu poate scrie ca post al acestui departament: „Nu te poți conecta ca post al acestui departament, deci cererile se trimit din alt cont.” / „You cannot write as a post of this department, so requests are sent from another account.” Altfel, formularul din 3.3.

#### 3.1.3 Fila „Probleme” (ancora `#probleme`)

- Card `data-testid="probleme"`, `id="probleme"`: titlu „Probleme deschise” / „Open problems”, subtitlu „În zona departamentului, după lanțul de răspuns din Event Control.” / „In the department's area, by the response chain of Event Control.”
- Lista (în ordinea primită din Event Control, fără re-sortare): fiecare problemă (`data-testid="problem"`) arată un ecuson „Gravitate {n}” / „Severity {n}” (ton scarlet la 3, avertisment la 2, neutru la 1), titlul problemei (text din domeniu, tradus prin glosarul aplicației când limba e engleza) și linkul „Deschide în Event Control” / „Open in Event Control” spre `/control?loc=<id loc de muncă>`.
- Gol: „Nicio problemă deschisă.” / „No open problem.” cu „Dacă apare una, o vezi aici și în Event Control.” / „If one appears, you see it here and in Event Control.”
- Linia de sub listă (`data-testid="prob-source"`): „Cifrele de stoc și problemele sunt simulate (date de test).” / „Stock figures and problems are simulated (test data).” când sursa e simulatorul, altfel „Cifrele de stoc și problemele vin din evenimentele primite.” / „Stock figures and problems come from the events received.”, urmată de linkul „Descarcă tabelul (CSV)” (`data-testid="dep-csv-probleme"`).

#### 3.1.4 Fila „Sarcini” (ancora `#sarcini`)

- Card `data-testid="sarcini"`, `id="sarcini"`: titlu „Sarcini deschise” / „Open tasks”, subtitlu „Cele de pe numele departamentului, cu termenul lor.” / „The ones in the department's name, with their due date.”
- Primele 8 sarcini: „{titlu} · termen {termen}” / „{title} · due {due}”, unde termenul este data în limba paginii („27 noiembrie 2026, 18:00” / „27 November 2026, 18:00”; când ora e 00:00 se arată doar data).
- Gol: „Nicio sarcină deschisă pe numele departamentului.” / „No open task in the department's name.” cu „Sarcinile vin din contractele confirmate; le găsești în Logistică.” / „Tasks come from confirmed contracts; you find them in Logistics.”
- Sub listă „Descarcă tabelul (CSV)” (`data-testid="dep-csv-sarcini"`).
- Ecusonul „Azi sau trecut” / „Today or overdue” există în dicționar, dar pagina nu îl afișează (vezi 6.3).

#### 3.1.5 Fila „Buget și stoc” (ancora `#stoc` pentru stoc)

- **Bugetul** (card `data-testid="buget"`), doar când sesiunea are voie să vadă conturile departamentului și departamentul are buget: titlu „Bugetul departamentului” / „The department's budget”, subtitlu „Sume de demo. Rămas = alocat minus angajat.” / „Demo amounts. Left = allocated minus committed.” Apoi „Rămas {left}” / „Left {left}” (suma în lei, formatată după limbă) și, dacă departamentul a angajat mai mult decât i s-a alocat, un ecuson avertisment „Depășit” / „Over budget”; apoi „Alocat {allocated}, angajat {committed}, plătit {paid}.” / „Allocated {allocated}, committed {committed}, paid {paid}.”; apoi „Descarcă tabelul (CSV)” (`data-testid="dep-csv-buget"`) și, doar pentru organizator, după „ · ”, „Deschide bugetul” / „Open the budget” spre `/consola/bugete?dep=<id>`.
- **Stocul** (card `data-testid="stoc"`, `id="stoc"`), doar când departamentul are baruri sau standuri unde stau posturile lui: titlu „Stocul departamentului” / „The department's stock”, subtitlu „Barurile și standurile la care stau posturile lui.” / „The bars and stands its posts stand at.” O linie îngroșată: „-” dacă sursa live nu are date; „Niciun produs sub prag.” / „No product under threshold.” dacă nu e niciunul; altfel „Produse sub prag: {n}” / „Products under threshold: {n}”. Dacă sursa are date, sub ea cel mult 5 produse, cele mai urgente primele: „{produs} · {loc} · {cantitate}” unde cantitatea este „{qty} {unit}, ajung pentru {min} min” / „{qty} {unit}, enough for {min} min”, sau „{qty} {unit}, nu mai ajung” / „{qty} {unit}, not enough” când rămân 0 minute, sau „{qty} {unit}” când ritmul consumului nu se poate estima. Apoi o secțiune pliabilă „Detalii” cu câte un rând pe loc: „{name}: {pct}% plin” / „{name}: {pct}% full” (procentul rotunjit la întreg) și linkul „Deschide în Event Control” / „Open in Event Control” spre `/control?loc=<id loc>`. În final, linia sursei (ca la probleme) și „Descarcă tabelul (CSV)” (`data-testid="dep-csv-stoc"`).

#### 3.1.6 Fila „Detalii” (`data-testid="detalii"`)

Un card cu până la patru secțiuni, fiecare cu titlu h3:
1. „Toate posturile” / „All the posts”: același tabel ca la oameni, dar cu toate rândurile.
2. „Echipele” / „The teams” (doar în demonstrație și doar dacă există subdepartamente): câte un rând pe echipă, numele îngroșat și dedesubt „Conducător: {lead}. Repartizare: {deployment}, {units}. Escaladează când: {when}, către {to}.” / „Lead: {lead}. Deployment: {deployment}, {units}. Escalates when: {when}, to {to}.”; {lead} este titlul postului de conducere, urmat de „, {titular}” dacă postul are titular.
3. „Decizii” / „Decisions” (doar în demonstrație): cele mai noi cel mult 10 decizii scrise de un post al departamentului; fiecare: textul deciziei (pentru organizator, link spre `/consola/decizii?dep=<id>#<id decizie>`), apoi, în text mic, „{loc}, ales: {ales}” / „{where}, chosen: {chosen}” sau „{loc}, încă nehotărâtă” / „{where}, not decided yet”. Fără decizii: „Nicio decizie scrisă de un post al departamentului.” / „No decision written by a post of the department.”
4. „Contracte, facturi și buget” / „Contracts, invoices and budget” (doar în demonstrație și doar când sesiunea vede conturile departamentului): „{contracts} contracte, {late} facturi restante.” / „{contracts} contracts, {late} overdue invoices.” și, doar pentru organizator, linkurile „Contracte”, „Facturi”, „Buget” (separate prin virgulă, cu punct la sfârșit) spre `/consola/contracte?dep=<id>`, `/consola/facturi?dep=<id>`, `/consola/bugete?dep=<id>`.

### 3.2 Butoanele unei cereri primite (`data-testid="request-moves"`)

Apar doar când sesiunea poate muta cererea (DEP-18, DEP-19). Un rând de butoane mici, în ordinea: „Acceptă” / „Accept” (`data-move="primeste"`), „Marchează făcută” / „Mark as done” (`data-move="inchide"`), „Refuză” / „Refuse” (`data-move="refuza"`). Ce butoane apar depinde de starea cererii: la „Trimisă” apar „Acceptă” și „Refuză”; la „Acceptată” (primită sau în lucru) apar „Marchează făcută” și „Refuză”; la „Făcută” și „Refuzată” nu apare niciun buton. „Acceptă” și „Marchează făcută” sunt butoane primare, „Refuză” este secundar. Toate sunt dezactivate cât timp o mutare e în curs.

- „Acceptă” și „Marchează făcută” trimit imediat mutarea; la succes pagina se reîncarcă și cererea apare în noua stare.
- „Refuză” nu trimite nimic: deschide dedesubt un câmp text cu eticheta „Motivul refuzului” / „Reason for refusing” (`data-testid="refuse-reason"`, 2 rânduri, cel mult 500 de caractere), butonul „Trimite refuzul” / „Send the refusal” (`data-testid="refuse-send"`, dezactivat cât timp motivul, fără spații la margini, e gol sau cât timp e o mutare în curs) și butonul liniștit „Înapoi” / „Back” care închide câmpul fără să trimită.
- La eroare apare sub butoane, ca alertă (`role="alert"`, text de eroare scarlet), mesajul serverului (vezi 5.2.2) sau, dacă nu a venit niciunul, „Nu s-a putut face. Încearcă din nou.” / „It could not be done. Try again.” Câmpul de motiv rămâne cum era.
- La succes câmpul de motiv se închide și se golește, eroarea dispare, pagina se reîncarcă.

### 3.3 Formularul „Trimite o cerere” (`aria-label` „Trimite o cerere”)

Câmpuri, în ordine (pe două coloane de la lățimea „sm”, una sub alta mai jos):

| Câmp | Etichetă RO / EN | Tip | Reguli |
|---|---|---|---|
| Departament | „Către departamentul” / „To the department” | listă de alegere cu opțiunea dezactivată „Alege departamentul” / „Pick the department” (valoarea inițială) | obligatoriu; opțiunile sunt toate departamentele pornite, în afară de cel al paginii, ordonate după cod, scrise „NN · Nume” (de exemplu „02 · Producție executivă”) |
| Termen | „Termen” / „Due” | dată și oră locală | obligatoriu; valoarea inițială este ora rotundă aflată la 3 ore după ceasul camerei de control (nu cade niciodată în trecut), de forma `AAAA-LL-ZZTHH:00` |
| Subiect | „Ce ceri” / „What you ask for” | text pe un rând, cel mult 140 de caractere, fără completare automată, substituent „de exemplu: zece oameni la poarta 2” / „for example: ten people at gate 2” | obligatoriu |
| Detalii | „Detalii (opțional)” / „Details (optional)” | text pe 2 rânduri, cel mult 1000 de caractere | opțional |

Butonul „Trimite cererea” / „Send the request” se schimbă în „Se trimite” / „Sending” cât durează trimiterea și e dezactivat. Mesajul de rezultat (`role="status"`, verde la succes, scarlet la eroare) apare lângă buton: „Cererea a fost trimisă.” / „The request was sent.” sau mesajul serverului (5.2.1), sau „Nu s-a putut face. Încearcă din nou.” Termenul se trimite cu ora scrisă ca ceas de perete în UTC (se adaugă „:00.000Z”). La succes formularul se golește (termenul revine la valoarea inițială) și pagina se reîncarcă; cererea apare în „Cereri trimise”.

Formularul se arată doar când sesiunea scrie ca un post al acestui departament (DEP-17).

### 3.4 Arborele echipei (vederea „Arbore” a paginii `/consola/structura`)

Pagina `/consola/structura` este a modulului 06; vederea „Arbore” este a acestui modul. Se alege cu adresa: fără parametru sau cu orice valoare în afară de „lista” se deschide arborele; `?vedere=lista` deschide lista pe niveluri (modulul 06). Adresa mai poate purta `nod=<id>` (ce e deschis) și `q=<text>` (ce se caută).

De sus în jos:
1. **Comutatorul** „Listă | Arbore” (grup de butoane radio cu eticheta „Cum vezi structura” / „How you see the structure”): „Listă” / „List” (`data-testid="vedere-lista"`) și „Arbore” / „Tree” (`data-testid="vedere-arbore"`). Alegerea trăiește în adresă: „Listă” pune `vedere=lista`; „Arbore” scoate parametrul; ambele scot `nod` și păstrează `q`; mutarea nu derulează pagina. Dacă valoarea aleasă e cea curentă, nu se întâmplă nimic.
2. **Bara de căutare** (`<section>` cu `aria-label` „Arborele echipei” / „The team tree” și `data-testid="arbore"`): câmp de căutare cu eticheta „Caută un om, un rol sau un departament” / „Find a person, a role or a department” (`data-testid="arbore-cauta"`), substituent „de exemplu: Stage Manager sau curățenie” / „for example: Stage Manager or cleaning”; când câmpul nu e gol apare un buton de ștergere cu eticheta „Șterge căutarea” / „Clear the search”. Lângă, un ecuson „Date de test” / „Test data” și nota „Oamenii sunt inventați. Fără fotografii: vezi inițialele.” / „The people are invented. No photos: you see initials.”; pentru un arbore tăiat pe ramura omului, nota este „Vezi doar ramura ta.” / „You see only your own branch.”
3. **Rezultatele căutării** (regiune cu eticheta „Rezultatele căutării” / „Search results”, `aria-live="polite"`, `data-testid="arbore-rezultate"`), doar când câmpul nu e gol: „Scrie cel puțin două litere.” / „Type at least two letters.” sub două litere; „Nu am găsit nimic.” / „Nothing found.” fără rezultate; altfel o listă de cel mult 6 butoane, fiecare cu un tip („Direcție” / „Direction”, „Departament” / „Department”, „Subdepartament” / „Sub-department”, „Om” / „Person”), numele și, dedesubt, o linie de detaliu; dacă sunt mai multe: „Sunt mai multe rezultate. Scrie mai mult ca să le restrângi.” / „There are more results. Type more to narrow them down.”
4. **Firul de pâine** (navigare cu eticheta „Unde ești în arbore” / „Where you are in the tree”, `data-testid="arbore-drum"`): o listă de butoane, de la „Evenimentul” / „The event” (sau „Ramura ta” / „Your branch” pentru un arbore parțial) la direcția, departamentul și echipa deschise; ultimul are `aria-current`. Când ceva e deschis apare butonul „Strânge tot” / „Collapse all” (`data-testid="arbore-strange"`).
5. **Arborele** (rol „tree”, eticheta „Arborele echipei”, descris de textul pentru cititoare de ecran „Săgețile mută între cartonașe, Enter deschide sau strânge, Escape strânge ultimul nivel deschis.” / „The arrows move between cards, Enter opens or closes, Escape closes the last open level.”). Fiecare cartonaș este un element „treeitem” cu `data-testid` `arbore-root`, `arbore-direction`, `arbore-department`, `arbore-sub`, cu `aria-level` 1 până la 4, `aria-posinset`, `aria-setsize`, `aria-expanded` și un singur cartonaș în ordinea de tabulare (cel cu focus). Conținutul cartonașelor:
   - **Rădăcina** („Evenimentul” / „The event”, sau „Ramura ta”): avatar cu inițialele directorului general (dacă sesiunea îl poate vedea), numele lui și o linie „{n} oameni · {m} direcții” (arbore întreg) sau „{n} oameni · {m} departamente” (arbore parțial); numerele cu forma cerută de limbă (DEP-31).
   - **Direcția**: numele, șeful (avatar mic cu inițiale și nume), numărul de oameni din dreapta și o săgeată care se rotește când e deschisă.
   - **Departamentul**: nume, șef, „{n} oameni · {m} subdepartamente”.
   - **Echipa (subdepartamentul)**: nume, șeful de echipă, „{n} oameni · {k} de tură acum” / „{k} on shift now”.
   - Un singur cartonaș deschis pe nivel (DEP-30): deschiderea unuia îl închide pe cel deschis dintre frații lui.
6. **Pe laptop** (coloana arborelui are cel puțin 860 px lățime): nivelurile stau unul lângă altul, legate de linii curbe desenate între cartonașe (ramura deschisă mai groasă și mai aproape de culoarea brandului, desenată ultima; liniile noi apar cu o animație scurtă la prima desenare, desenate din nou la redimensionare). **Pe telefon** (sub 860 px în coloana arborelui; în teste, 390 px lățime): aceleași cartonașe sunt o listă indentată, fiecare nivel mai în dreapta decât părintele lui și mai jos; nu se desenează linii (elementul liniilor e ascuns); nicio derulare orizontală. Pe ecrane cu atingere (`pointer: coarse`) cartonașul are înălțimea minimă de 3,5 rem.
7. **Indicii** (apar în coloana nivelului următor cât nu e nimic deschis la acel nivel): „Alege o direcție.” / „Pick a direction.”, „Alege un departament.” / „Pick a department.”, „Alege o echipă ca să-i vezi oamenii.” / „Pick a team to meet its people.”
8. **„Cunoaște echipa”** (`data-testid="arbore-echipa"`, card cu eticheta „Cunoaște echipa: {nume echipă}” / „Meet the team: {name}”), apare sub echipa deschisă (pe laptop, în coloana din dreapta, cu înălțimea egală cu a cardului):
   - antet: o etichetă mică „Cunoaște echipa” / „Meet the team”, numele echipei (h2), „{n} oameni · {k} de tură acum”, ecusonul „Date de test”, butonul „Închide echipa” / „Close the team”;
   - rândul „Răspunde către” / „Answers to” cu ecusoane-link (avatar mic, nume, „· {titlu post}”) către șeful departamentului și directorul direcției (fără dubluri; omul care apare ca șef de departament și ca director, cum e directorul general, apare o dată), fiecare spre pagina persoanei; lipsește când sesiunea nu vede pe nimeni deasupra;
   - lista de oameni (`<ul>`): fiecare om este un link (`data-testid="arbore-om"`, `data-person=<id post>`, `aria-label` „{nume}, {titlu}. Deschide pagina persoanei.” / „{name}, {title}. Open the page of the person.”) către `/consola/oameni/<id post>`, cu un avatar mare (inițiale, ton „brand” pentru șef de echipă), pentru șeful de echipă un ecuson „Șef de echipă” / „Team lead”, numele, titlul postului, locul de muncă, și o linie „De tură acum” / „On shift now” sau „În afara turei” / „Off shift” cu un punct colorat;
   - primele 24 de persoane; dacă echipa are mai mult de 24: butonul „Arată toți ({n})” / „Show all ({n})” (`data-testid="arbore-toti"`, cu `aria-expanded`), care devine „Arată mai puțini” / „Show fewer” și înapoi; dacă omul căutat e mai departe de al 24-lea, lista se deschide direct complet;
   - nicio imagine (`img`) în card; avatarul este un cerc cu una sau două litere mari.
9. **Tastatura**: pe un cartonaș, Săgeată jos mută pe următorul frate (de pe rădăcină, pe prima direcție); Săgeată sus pe fratele anterior (de pe prima direcție, pe rădăcină); Home și End pe primul și ultimul frate; Săgeată dreapta deschide cartonașul dacă e închis, altfel intră în primul copil (pe o echipă deschisă, pe primul link din lista de oameni); Săgeată stânga închide cartonașul dacă e deschis, altfel urcă pe părinte; Enter și Spațiu deschid sau închid; Escape închide ultimul nivel deschis și pune focusul pe cartonașul închis; în cardul echipei, Escape închide echipa.
10. **Adresa ține starea**: la fiecare deschidere sau închidere, parametrul `nod` primește id-ul celui mai adânc nod deschis (sau dispare), iar `q` primește textul căutat (sau dispare), fără a adăuga o intrare în istoricul browserului; la reîncărcare sau la întoarcere dintr-o pagină de persoană, arborele se deschide în același loc. Un `nod` necunoscut nu deschide nimic.

**Stări ale arborelui**: gol (organizație fără niciun om vizibil) arată „Nu ai nimic de văzut aici.” / „There is nothing for you to see here.” (`data-testid="arbore-gol"`); fără drept la pagină (orice rol în afară de organizator și proprietar): 403 de la poartă, fără niciun nume în corpul răspunsului.

### 3.5 Pagina `/echipa` (rolul „echipă”)

Pagina are antetul „Echipa” / „The team” (h1) cu subtitlul „Sarcinile de la organizator, pe echipe. Se actualizează singure. Date de test.” / „The organiser's tasks, by team. They update by themselves. Test data.” urmat de linkul „Programul” / „The programme” spre `/program`. Deasupra conținutului stă bara live (pagina primește singură sarcinile noi). Elementele:

1. **Fără nicio sarcină**: un panou cu titlul „Nicio sarcină acum.” / „No task right now.” și textul „Când organizatorul hotărăște ce se întâmplă cu un concert, sarcinile apar aici singure.” / „When the organiser decides what happens to a concert, the tasks show up here by themselves.”
2. **Trei cifre** (rând de statistici): „de făcut” / „to do”, „preluat” / „taken”, „gata” / „done”, cu numărul sarcinilor din fiecare stare.
3. **Un panou pe echipă**, în ordinea transport, tehnic, comunicare, suport; o echipă fără sarcini nu apare. Titlul panoului: numele echipei „Transport” / „Transport”, „Tehnic” / „Technical”, „Comunicare” / „Communication”, „Suport” / „Support” și un ecuson „{done} din {n} gata” / „{done} of {n} done”.
4. **Lista numerotată** a sarcinilor echipei (numerele 01, 02, … cu două cifre): titlul sarcinii (text construit de decizia incidentului; în engleză trece prin glosarul programului), un ecuson cu starea („de făcut” avertisment, „preluat” accent, „gata” succes), numele celui care a preluat (dacă e cazul), numele actului din raportul incidentului (dacă există) și, la sarcinile nefăcute, un formular cu butoanele „Am preluat” / „I took it” (doar când starea e „de făcut”; liniștit) și „Gata” / „Done”. Sarcinile făcute nu au butoane.
5. **Stări**: gol (punctul 1), încărcare (schelet), telefon (panourile se așază unul sub altul; butoanele trec la linie nouă), fără drept (403 de la poartă pentru orice rol în afară de echipă și organizator; proprietarul are acces).

## 4. Date

Entitățile partajate sunt descrise în [../04-date.md](../04-date.md); aici sunt doar câmpurile pe care modulul le citește sau le scrie.

### 4.1 Departamentul (citit)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text | da | cheia departamentului, „dep-” plus codul | `dep-46` |
| direction_id | text | da | direcția căreia îi aparține | `dir-7` |
| code | două cifre | da | numărul din document, de la 01 la 84 | `46` |
| name | text | da | numele | „Securitate și pază” |
| head_title | text | da | titlul postului de șef | „Manager securitate” |
| reports_to | text | da | cui raportează (text liber) | „Director siguranță operațională” |
| enabled | da sau nu | da | oprit = dispare din oamenii de tură, din hartă, din pagina proprie și din meniu | da |

### 4.2 Postul, echipa (subdepartamentul), direcția (citite)

| Entitate | Câmpuri citite | Sens |
|---|---|---|
| Post | id, title, level (cinci niveluri: directie_generala, director_directie, sef_departament, sef_echipa, executie), direction_id, department_id (poate lipsi pentru directori), subdepartment_id (poate lipsi), work_point_id, holder (titularul demo inventat; gol pentru evenimente pregătite), boss_id | un post al organigramei |
| Subdepartament (echipă) | id, department_id, name, lead_title, deployment, units, escalates_when, escalation_target | una din cele două echipe ale unui departament |
| Direcție | id, nr, name | una din cele 12 direcții |
| Loc de muncă | id, display_name, kind | unde stă postul; numele se arată în rânduri |

Etichetele nivelurilor, folosite în fișierul CSV: „Direcție generală”, „Director de direcție”, „Șef de departament”, „Șef de echipă”, „Execuție”.

### 4.3 Predarea, cererea (citită și scrisă prin modulul 11)

O cerere este o predare cu felul `predare`, cu `to_department_id` și `from_department_id` completate. Câmpurile (rezumat; descrierea completă în [11 Mesaje, predări și jurnal](11-mesaje-jurnal.md)):

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text | da | „pre-” plus număr de 4 cifre dintr-un contor | `pre-0001` |
| kind | `predare` sau `atribuire` | da | cererea e `predare` | `predare` |
| thread_id | text | da | firul ei de mesaje, „fir-” plus 4 cifre | `fir-0001` |
| subject | text, 1 la 140 de caractere | da | ce se cere | „Zece oameni la poarta 2” |
| detail | text | nu | detaliul, gol dacă lipsește | „De la 18:00” |
| from_post_id | text | da | postul care a scris cererea | `F47` |
| from_department_id | text | da la cerere | departamentul trimițătorului | `dep-47` |
| to_department_id | text | da la cerere | departamentul destinatar | `dep-46` |
| to_post_id | text sau nimic | nu | gol la cerere | |
| due | dată și oră ISO | da | termenul, normalizat | `2026-11-27T18:00:00.000Z` |
| status | `trimisa`, `primita`, `in_lucru`, `inchisa`, `refuzata` | da | starea reală | `trimisa` |
| refuse_reason | text sau nimic | nu | motivul refuzului | „Toți oamenii sunt pe tură” |
| created_at, updated_at | dată și oră ISO | da | momentele | |
| history | listă de pași | da | fiecare pas: status, at, by_post_id, reason (dacă e refuz), stand_in (adevărat când a răspuns organizatorul în locul unui departament fără șef) | |

Cele patru stări ale casei: `trimisa` → „Trimisă” (`trimisa`); `primita` și `in_lucru` → „Acceptată” (`acceptata`); `inchisa` → „Făcută” (`facuta`); `refuzata` → „Refuzată” (`refuzata`). Etichetele stărilor reale (folosite în firul de mesaje și în mesajele de eroare): „Trimisă”, „Primită”, „În lucru”, „Închisă”, „Refuzată”. O stare e „deschisă” dacă nu e închisă și nu e refuzată.

Rândul unei cereri pe casă (citire, nu se păstrează): id, kind, thread_id, subject, detail, status, status_label (eticheta reală), due, from (post_id, titlu post, titular, nume departament sau direcție), to (numele departamentului destinatar), object_label, refuse_reason, direction (`incoming` pentru primite, `outgoing` pentru trimise), steps (pașii permiși sesiunii acum), act_as (postul în numele căruia se acționează, doar dacă există pași), plus câmpurile casei: state (cele patru), side (`received` sau `sent`), moves (pașii permiși: primeste, inchide, refuza).

### 4.4 Alte date citite de casă

| Sursă | Ce se citește | Unde se folosește |
|---|---|---|
| Oameni ([12 Oameni](12-oameni.md)) | pentru fiecare post: omul pus pe el, numele, starea de intrare (a intrat, invitat, altfel „pe post, fără invitație”) | tabelul oamenilor, cifrele, „Pe post”, „Au intrat”, „Invitați” |
| Event Control ([08](08-event-control.md)) | ceasul camerei de control, cine e de tură, vederea unică a cifrelor (sursa, prospețimea), problemele deschise, stocul pe locuri | ceasul din subtitlu, „De tură acum”, fișa sursei, problemele, stocul |
| Sarcini ([19](19-logistica-program.md)) | sarcinile cu starea „de făcut” al căror responsabil este numele departamentului | fila „Sarcini” |
| Buget, contracte, facturi ([15](15-firme-contracte.md), [16](16-facturi-bugete-stoc-salarizare.md)) | rândul de buget al departamentului (alocat, angajat, plătit, rămas, depășit); contractele și facturile restante | fila „Buget și stoc”, „Detalii” |
| Decizii ([06](06-structura-decizii.md)) | cele mai noi 10 decizii scrise de un post al departamentului | „Detalii” |
| Evenimente ([05](05-evenimente.md)) | evenimentul pregătit al unui link de invitat | pagina în modul „eveniment” |

Rândul de buget are: department_id, department (nume), allocated, committed, paid, left (alocat minus angajat; poate fi negativ), over (adevărat când angajatul depășește alocatul). Sumele sunt în bani (unități minore) și se arată în lei, formatate după limbă (fără zecimale dacă suma e un număr întreg de lei, altfel cu două zecimale).

### 4.5 Rândurile casei, calculate (nu se păstrează)

Casa este o citire pură. Forma ei:

| Câmp | Sens |
|---|---|
| department, direction (nume sau nimic) | departamentul și numele direcției lui |
| mode | `demo` sau `event` (eveniment pregătit) |
| data | sursa cifrelor (simulator, live, mixt; prospețime; „fără date”); gol în eveniment |
| clock, clock_at | ceasul camerei de control ca `HH:MM` și ca moment ISO; goale în eveniment |
| head | postul de șef cu titular și stare, sau nimic |
| people | posturi, pe post, au intrat, invitați, fără invitație, titulari de test, goale, de tură (sau nimic în eveniment), liniile |
| requests | primite, trimise, de decis; nimic în eveniment |
| tasks | deschise, scadente azi sau trecute; nimic în eveniment |
| problems | lista problemelor; nimic în eveniment |
| budget, stock | rândul de buget, blocul de stoc; nimic în eveniment |
| social | blocul „Bucla”, doar pentru „Social și creatori” în demonstrație |
| todo | lista „Ce ai de făcut azi” |

Linia unui om: post_id, post_title, level, holder, state (`activ`, `invitat`, `pe_post`, `titular_test`, `gol`), on_shift (da, nu sau nimic în eveniment), work_point (numele locului).

Linia unei probleme: key, kind, headline, severity (1, 2 sau 3), since, work_point_id, place.

Blocul de stoc: places (id, name, level între 0 și 1, low = produse sub prag), low (cel mult 5 produse: place, name, qty, unit, minutes_left), low_total.

### 4.6 Tabelele de descărcat (CSV)

Șase tabele, fiecare cu un nume de fișier `scena-departament-<cod>-<tabel>.csv` (cod de două cifre, de exemplu `scena-departament-46-oameni.csv`). Formatul: separator „;”, UTF-8 cu BOM, rânduri terminate cu CRLF, câmpurile cu „;”, ghilimele sau spații la margini puse între ghilimele (cu ghilimelele duble duplicate), textul care începe cu „=”, „+”, „@”, tab sau „-” urmat de non-cifră primește un apostrof în față, numerele au virgulă ca zecimală. Coloanele:

| Tabel | Antetul (în ordine) | Un rând înseamnă |
|---|---|---|
| oameni | Cod post; Post; Nivel; Persoană; Stare; De tură acum; Loc de muncă | un post; Stare: „a intrat”, „invitat”, „pe post, fără invitație”, „titular de test (demo)”, „gol”; De tură acum: „da”, „nu” sau gol |
| cereri | Sens; Subiect; De la; Către; Termen; Stare; Motiv refuz | o cerere (întâi primitele, apoi trimisele); Sens: „primită” sau „trimisă”; De la: numele departamentului trimițătorului, altfel titlul postului; Stare: „trimisă”, „acceptată”, „făcută”, „refuzată”; Termen: valoarea ISO |
| probleme | Gravitate; Problemă; Loc; De când; Sursa cifrelor | o problemă; ultima coloană are cuvântul sursei |
| sarcini | Sarcină; Termen; Responsabil | o sarcină deschisă (toate, nu doar primele 8) |
| stoc | Loc; Produs; Cantitate; Unitate; Minute rămase; Sursa cifrelor | un produs sub prag (cel mult 5, ca pe pagină); fără rânduri când sursa live nu are date |
| buget | Departament; Alocat (lei); Angajat (lei); Plătit (lei); Rămas (lei); Depășit | un singur rând; sume în lei cu două zecimale; Depășit: „da” sau „nu” |

Cuvântul sursei (ultima coloană a problemelor și a stocului): „simulare (date de test)” când sursa e simulatorul sau lipsește; altfel textul fișei sursei, cu litere mici (de exemplu „live · acum 4 s”). Un tabel „nu există” (cerere 404) când: numele nu e unul din cele șase; sesiunea nu vede bugetul sau departamentul nu are buget (tabelul „buget”); departamentul nu are baruri sau standuri (tabelul „stoc”); evenimentul e pregătit (toate în afară de „oameni”). Un departament cu stoc, dar cu sursa live fără date, are tabelul „stoc” cu antet și fără rânduri.

### 4.7 Arborele echipei (calculat)

Un arbore are: whole (adevărat dacă sesiunea vede toată organizația), head (directorul general, dacă sesiunea îl poate vedea), directions, people, departments, subs. Direcția: id, nr, name, head, departments, people. Departamentul: id, code, name, head, subs, people (șeful plus oamenii echipelor). Echipa: id, name, lead (primul șef de echipă), people (șefii de echipă întâi, apoi ceilalți), on (câți sunt de tură). Omul din arbore are exact șase câmpuri: id (postul pe care îl ține), name, title, place, on (de tură acum), lead (șef de echipă). Nu are alte câmpuri personale. Un drum (path) este direcția, apoi departamentul și echipa când nodul e atât de adânc.

### 4.8 Pagina `/echipa`: sarcina de echipă

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text | da | `teamtask:` plus id-ul raportului, echipa și numărul sarcinii | `teamtask:rap-1:transport:1` |
| report_id | text | da | raportul de incident din care vine | |
| team | transport, tehnic, comunicare, suport | da | echipa | `transport` |
| title | text | da | ce are de făcut | |
| status | `de_facut`, `preluat`, `gata` | da | starea | `de_facut` |
| taken_by | text sau nimic | nu | cine a preluat prima dată | `echipa:demo` |
| created_at, done_at | dată și oră ISO, done_at poate lipsi | da, nu | momentele | |

### 4.9 Datele demo exacte

Structura demonstrației are 12 direcții, 84 de departamente, 168 de subdepartamente (două pe departament) și 959 de posturi (aceleași numere ca în [10 QM](10-qm.md), secțiunea 4.8, „2b. Direcții și departamente”, unde e tabelul complet al departamentelor; aici sunt doar cele pe care testele acestui modul le folosesc). Titularii posturilor sunt nume inventate; nu au fotografii.

| Departament | id | Direcția | Șef (id post) | Raportează către | Echipe (id, nume, conducătorul) | Posturi |
|---|---|---|---|---|---|---|
| 01 · Direcție generală | dep-01 | 1 Conducere și coordonare | Director general (`DG`) | Organizator | Cabinet executiv (`1a`, Șef de cabinet `1a.1`), Guvernanță (`1b`, Secretar general `1b.1`) | 7 |
| 02 · Producție executivă | dep-02 | 1 | Producător executiv (`F2`) | Director general | Integrare producție, Control livrare | 7 |
| 30 · Stage Management | dep-30 | 5 Producție tehnică | Head of Stage Management (`F30`) | Director producție tehnică | Desfășurare live, Comenzi spectacol (`sub-30b`, Show Caller, repartizare Scenă, 6 unități, escaladează la „comandă neconfirmată”) | 37 |
| 45 · Event Safety și SSM | dep-45 | 7 Siguranță și medical | Director siguranță (`F45`) | Director siguranță operațională | Siguranța evenimentului, Sănătate și securitate în muncă | 7 |
| 46 · Securitate și pază | dep-46 | 7 | Manager securitate (`F46`) | Director siguranță operațională | Perimetru și control (`sub-46a`, Șef dispozitiv pază `46a.1`), Zone restricționate (`sub-46b`, Șef tură securitate `46b.1`) | 7 |
| 47 · Crowd management | dep-47 | 7 | Crowd Safety Manager (`F47`) | Director siguranță operațională | Fluxuri public, Fața scenei | 35 |
| 49 · Medical | dep-49 | 7 | Director medical (`F49`) | Director siguranță operațională | Posturi medicale, Echipe mobile | 7 |
| 60 · Baruri și băuturi | dep-60 | 9 Baruri, alimentație și mediu | Bar Operations Director (`F60`) | Director servicii de amplasament | Servire (`sub-60a`, Șef de bar, 8 unități), Stocuri băuturi | 44 |
| 74 · Social și creatori | dep-74 | 11 Marketing și media | Head of Social (`F74`) | Director marketing și media | Canale proprii, Creatori | 7 |

Posturile lui dep-46: `F46` (Manager securitate, șef de departament), `46a.1` (Șef dispozitiv pază, șef de echipă), `46a.1.1.1` (Agent control), `46a.1.2.1` (Agent perimetru), `46b.1` (Șef tură securitate, șef de echipă), `46b.1.1.1` (Agent backstage), `46b.1.2.1` (Operator supraveghere), toate la „Central”. Posturile lui dep-01: `DG` (Director general), `1a.1` (Șef de cabinet), `1a.1.1.1` (Consilier executiv), `1a.1.2.1` (Secretar de cabinet), `1b.1` (Secretar general), `1b.1.1.1` (Referent mandate), `1b.1.2.1` (Referent decizii). Directorii de direcție au ids `D<nr direcție>`: `D5` („Director producție tehnică”), `D7` („Director siguranță operațională”). În direcția 1, directorul este însuși directorul general; el este și șeful lui dep-01 și se numără o singură dată.

Departamentele cu baruri sau standuri, deci cu bloc de stoc: doar 60 (Baruri și băuturi, barurile 1 la 8) și 61 (Food Court, standurile 1 la 10); toate celelalte nu au bloc de stoc. Departamentele financiare (conturile se văd întregi pentru șefii lor): dep-13, dep-14, dep-15, dep-16. Departamentul „Social și creatori” are codul 74 (blocul Bucla).

**Cererea folosită de teste** (modulul 11 o creează; aici e doar scenariul): trimițător `F47` (Crowd Safety Manager, dep-47), destinatar departamentul dep-46 (șef `F46`), subiect „Zece oameni la poarta 2”, detaliu „De la 18:00”, termen `2026-11-27T18:00:00.000Z`, creată la `2026-11-26T12:00:00Z`; a doua cerere: „Altă cerere”, termen `2026-11-27T10:00:00.000Z`, refuzată cu motivul „nu”. Postul simplu al lui dep-46 ales de teste este primul post de execuție în ordinea numerică a id-urilor (`46a.1.1.1`); șeful de echipă ales este `46a.1`; „alt departament” este dep-49 (șeful `F49`).

**Momentele de ceas ale testelor**: oameni, case și cereri se verifică la `2026-11-27T10:00:00Z` (departamentul ales de acel test este primul șef de departament, în ordinea magaziei, din a cărui direcție face parte un director de direcție și care are cel puțin 6 posturi de execuție; în datele demo alegerea cade pe `F23`, „Manager backstage”, dep-23, cu echipa `23a.1` și directorul `D4`; testele trebuie scrise cu regula, nu cu id-ul); cererile se scriu la `2026-11-26T12:00:00Z`; exporturile se verifică la ora 21:00 a zilei de demonstrație; arborele se verifică la `2026-11-26T12:30:00Z` (la prânz, directorul general e de tură) și `2026-11-26T02:30:00Z` (noaptea, directorul general nu e de tură).

**Valorile arborelui, întreg**: 12 direcții numerotate de la 1 la 12, 84 de departamente, 168 de echipe, 959 de oameni (egal cu numărul posturilor); fiecare post apare în arbore exact o dată; directorul general are id `DG` și titlul „Director general” și e capul direcției 1 și al departamentului ei dintâi; capul direcției 5 este `D5`. Echipa `sub-46a` are primul om `46a.1` cu titlul „Șef dispozitiv pază”. Echipa `sub-30b` se numește „Comenzi spectacol” și are post „Operator cue sheets” (de exemplu `30b.5.1.1`, titular din magazie). Echipa `sub-60a` se numește „Servire” și are peste 24 de oameni. Căutarea „agent” găsește mai mult de 6 rezultate; „producție executivă” găsește departamentul `dep-02` cu detaliul „Conducere și coordonare”; „siguranță și medical” găsește direcția `dir-7`.

**Date pentru `/echipa`**: sarcinile se nasc dintr-o decizie de incident (ex. „anulează” cu alegerile pentru fani „altă zi”): cel puțin câte o sarcină pe echipă, id-uri de forma `teamtask:<raport>:<echipă>:<n>`, toate începând „de făcut”.

### 4.10 Forma înregistrărilor scrise

Casa și arborele nu scriu nimic. Scrierile vin prin predări (modulul 11) și prin pagina `/echipa`.

| Înregistrare | Când | Câmpuri |
|---|---|---|
| Intrare de jurnal `mesaje.handoff_created` | la trimiterea unei cereri | actor = id-ul postului trimițător; subject = `handoff:<id>`; date: handoff_id, kind (`predare`), thread_id, to_department_id, to_post_id (gol); marcată sintetică |
| Intrare de jurnal `mesaje.handoff_status` | la fiecare mutare | actor = id-ul postului care a răspuns; subject = `handoff:<id>`; date: handoff_id, from (starea veche), to (starea nouă), reason (doar la refuz), stand_in (doar când a răspuns organizatorul în locul unui departament fără șef); marcată sintetică |
| Mesaj în firul cererii | la creare (mesajul de deschidere) și la fiecare mutare | deschidere: „Predare către {departament}: {subiect}. Termen: {AAAA-LL-ZZ HH:MM}.” urmat, pe un rând nou, de detaliu dacă există; la mutare: „{Stare nouă}: {subiect}.” plus „ Motiv: {motiv}” la refuz și „ (Departamentul nu are șef: a răspuns organizatorul.)” când e înlocuitor |
| Intrare de jurnal `team.task_status` | la „Am preluat” sau „Gata” | actor `echipa:demo`; subject `team:<echipă>`; date: task_id, report_id, team, title, from, to, act (numele actului raportului sau gol); sintetică |
| Intrare de jurnal `incident.resolved` | când ultima sarcină a unui raport în lucru devine „gata” | actor `echipa:demo`; subject `report:<id>`; date: report_id, act, act_name |

Exemplu de mesaj de deschidere: „Predare către Securitate și pază: Zece oameni la poarta 2. Termen: 2026-11-27 18:00.” urmat de „De la 18:00”. Exemplu de mesaj de refuz: „Refuzată: Zece oameni la poarta 2. Motiv: Toți oamenii sunt pe tură”.

## 5. Reguli

### 5.1 Reguli numerotate

**DEP-01.** **Cine deschide o casă.** Proprietarul și organizatorul deschid orice departament care există. O sesiune legată de un post deschide departamentul postului ei (șef, șef de echipă sau post de execuție, indiferent de nivel) și, dacă postul e director de direcție, departamentele direcției lui. Orice alt departament, inclusiv unul care nu există, „nu există” pentru ea: pagina „Pagina nu există”, fără nicio cifră din departamentul cerut. Fără sesiune, nu se deschide nimic.

**DEP-02.** **Poarta de căi.** Rolul „post” poate cere doar calea unei singure case (`/consola/departament/<id>`, cu sau fără bară finală), niciodată `/consola/departament`, `/consola/departament/`, `/consola/departament/<id>/<altceva>`, `/consola/departament/../<altceva>` sau `/consola/structura`. Organizatorul poate cere calea oricărui departament. Rolurile „client”, „artist” și „echipă” primesc 403 pe aceste căi.

**DEP-03.** **Departamentul oprit.** Un departament oprit nu își arată casa: pagina arată doar cardul „Departamentul „{name}” este oprit. Îl poți porni din pagina structurii.” și linkul înapoi la structură. Un departament oprit lipsește și din arbore și din alegerile formularului de cerere.

**DEP-04.** **Casa nu scrie.** Citirea unei case, de oricâte ori și pentru oricâte departamente, nu schimbă nimic în magazie: niciun contor, nicio înregistrare, nicio intrare de jurnal. Pagina poate fi cerută de ecran cât de des vrea.

**DEP-05.** **Un singur adevăr pentru cifre.** Sursa cifrelor, problemele și stocul vin din vederea unică din Event Control: sursa casei este exact cea a vederii de control (simulator, live sau mixt), „fără date” este același, iar nivelul stocului unui loc este egal cu cel din Event Control (cu toleranță de o sută-miime), iar fiecare problemă a casei este o problemă existentă în Event Control. Ceasul și turele urmează ceasul camerei de control (cu abaterea de demonstrație și cu pauza de ceas a proprietarului).

**DEP-06.** **Problemele departamentului.** O problemă aparține casei dacă un post al departamentului apare oriunde în lanțul de răspuns al problemei (cine observă, primul responsabil, cine decide, cu cine coordonează, cine se informează). Când sursa e live și n-a trimis nimic („fără date”), lista de probleme este goală (nu se arată estimări ca fapte).

**DEP-07.** **Evenimentul pregătit.** Casa unui departament dintr-un eveniment pregătit are doar oamenii, posturile și pregătirea: cererile, problemele, sarcinile, bugetul, stocul, sursa cifrelor, ceasul și turele sunt „nu există” (nimic), nu sunt împrumutate din demonstrație. Posturile unui eveniment nou sunt goale (fără titulari inventați); în tabel toate liniile au starea „Fără om”. „Ce ai de făcut azi” are doar: postul de șef fără om, oameni care n-au intrat, posturi fără om. Din tabelele de descărcat există doar „oameni”.

**DEP-08.** **Evenimentul vine din link.** Un om intrat prin invitația unui eveniment pregătit citește acel eveniment, numit de linkul din sesiunea lui, niciodată de un cookie sau de un argument. Un organizator care lucrează într-un eveniment pregătit îl numește cu parametrul `eveniment` al tabelelor; orice alt rol citește evenimentul de demonstrație.

**DEP-09.** **Aterizarea după intrare.** Un om care intră ca post al evenimentului de demonstrație (link făcut în `/qr`, invitație din pagina Oameni sau cod mai vechi) aterizează în casa departamentului lui, indiferent de nivel (șef, șef de echipă sau post simplu). Invitatul unui eveniment pregătit aterizează în casa departamentului lui din acel eveniment. Aterizarea veche rămâne pentru: un post fără departament (directorii de direcție), un post care nu e în magazie, un departament oprit, linkul unui eveniment care nu e în magazie (pagina lui pentru telefon, `/eu/eveniment`), organizatorul (`/control`), clientul, artistul, echipa (`/echipa`) și marketingul. Casa unui departament pornit și cu posturi are întotdeauna un post de șef.

**DEP-10.** **„Ce ai de făcut azi”: ce intră și în ce ordine.** În demonstrație, în ordine, doar rândurile cu număr mai mare ca zero (cu excepția „fără șef”, care are mereu numărul 1): cereri de acceptat sau de refuzat (primite în starea Trimisă la care sesiunea poate face o mutare), cereri acceptate încă nefăcute (primite în starea Acceptată), probleme deschise, sarcini cu termenul azi sau trecut (ziua termenului mai mică sau egală cu ziua ceasului camerei de control), produse sub prag (doar dacă departamentul are stoc), postul de șef fără om (sau lipsa postului de șef), oameni care n-au intrat (invitați plus fără invitație). În eveniment pregătit, în ordine: postul de șef fără om, oameni care n-au intrat, posturi fără om. Fără niciun rând: starea goală „Nimic urgent azi.”

**DEP-11.** **Ținta unui rând de „azi”.** Linkul fiecărui rând duce la ancora secțiunii lui: cereri (pentru „decide” și „in_work”), probleme, sarcini, stoc, oameni (pentru „no_head”, „empty_posts”, „not_entered”). O ancoră deschide fila care conține ținta.

**DEP-12.** **Oamenii: ordinea și stările.** Un rând pe post al departamentului. Ordinea: după nivel (direcție generală, director de direcție, șef de departament, șef de echipă, execuție), apoi după id-ul postului în ordine numerică naturală (`2` înainte de `10`, `1a` după `1`). Starea unui rând: dacă postul are un om pus de organizator, starea e „a intrat” (omul a intrat prin invitație), „invitat” (are o invitație încă neîntrebuințată) sau „pe post, fără invitație” (orice altceva); fără om pus, dar cu titular inventat în demonstrație: „titular de test”; altfel „gol”. Titularii inventați ai demonstrației nu se numără ca posturi goale. Șeful departamentului, când există, este prima linie a tabelului (el are cel mai înalt nivel din departament; directorii de direcție nu aparțin niciunui departament).

**DEP-13.** **Cifrele despre oameni.** Pe post = a intrat + invitați + fără invitație. Posturi = toate posturile departamentului. Pe post + titulari de test + goale = posturi. De tură = posturile din departament care sunt de tură acum după program la ceasul camerei de control; „-” (nimic) în eveniment pregătit.

**DEP-14.** **Cererile unui departament.** Un departament citește cererile pe care le-a primit (`to_department_id` egal cu el) și pe cele pe care le-a trimis (`from_department_id` egal cu el), numai dacă sesiunea are voie să-i deschidă casa; altfel liste goale. O cerere este o predare de felul `predare` cu ambele departamente completate; o atribuire către un singur post nu e cerere. Ordinea: întâi cele deschise (cel mai apropiat termen primul, apoi după id), apoi cele încheiate (cele mai recent mutate primele, apoi după id descrescător). Primite și trimise se separă după sens.

**DEP-15.** **Cele patru stări.** Stările reale ale unei predări se arată pe casă în patru cuvinte: Trimisă (`trimisa`), Acceptată (`primita` și `in_lucru`), Făcută (`inchisa`), Refuzată (`refuzata`). Mutarea „în lucru” nu are buton pe casă (rămâne în ecranul Mesajelor). Fiecare stare reală intră în exact una din cele patru; toate cele patru se folosesc.

**DEP-16.** **Cererea este o predare, nu o a doua căsuță.** Trimiterea unei cereri face o singură predare și un singur fir de mesaje; cele două departamente o văd, fiecare în partea ei (primită, trimisă), cu același `thread_id`. Nu există o înregistrare proprie a casei.

**DEP-17.** **Cine trimite o cerere.** Formularul apare doar în demonstrație și doar când sesiunea poate scrie ca un post al acestui departament: postul în numele căruia se scrie este postul sesiunii dacă sesiunea e legată de un post, altfel (organizator, proprietar) șeful departamentului casei; dacă departamentul casei nu are șef, organizatorul nu poate trimite de pe această casă; un director de direcție nu poate trimite (postul lui nu e în acel departament). Un post scrie numai în numele lui; organizatorul scrie în numele șefului departamentului casei.

**DEP-18.** **Cine mută o cerere.** Mută o cerere doar șeful departamentului primitor (postul de nivel „șef de departament”, sau directorul general pentru departamentul direcției generale), pentru o cerere deschisă. Organizatorul și proprietarul mută în numele acelui șef; dacă departamentul nu are șef, o mută în numele celui mai înalt post rămas (nivelul cel mai înalt, apoi cel mai mic id în ordine numerică) și istoria și jurnalul notează că a fost un înlocuitor. Un post simplu al departamentului primitor, un șef de echipă, șeful departamentului care a trimis și un post al altui departament nu o pot muta (primii o văd, ultimul n-o vede). Sesiunea directorului general are domeniul „tot”, dar acționează ca postul ei, deci nu mută cererile altor departamente. Un post nu poate acționa în numele șefului.

**DEP-19.** **Ordinea mutărilor.** „Acceptă” merge doar din Trimisă (devine Primită). „Marchează făcută” merge din Primită sau În lucru (devine Închisă). „Refuză” merge din Trimisă sau Primită (devine Refuzată). Din Închisă sau Refuzată nu se mai pleacă: orice mutare dă „Predarea e încheiată.”. Din Trimisă nu se închide direct: „Din „Trimisă” nu se poate face acest pas.”

**DEP-20.** **Refuzul cere motiv.** Un refuz fără motiv, sau cu motiv gol după tăierea spațiilor, se respinge cu „Un refuz are nevoie de un motiv.” Motivul se vede la ambele părți, în rând („Motiv: …”), în istoria cererii, în firul de mesaje și în jurnal. Butonul „Trimite refuzul” e dezactivat până când există motiv.

**DEP-21.** **Fiecare mutare lasă urme.** O mutare adaugă un pas în istoria cererii, scrie un mesaj în firul ei și o intrare `mesaje.handoff_status` în jurnal, iar contorul de actualizare al mesageriei crește cu 1 (ecranele își reîncarcă listele). O trimitere scrie o intrare `mesaje.handoff_created`.

**DEP-22.** **Departamentul fără șef.** Notele și mesajele de eroare diferă: organizatorul vede „Departamentul nu are un post de șef. Cererile primite le muți tu: …”; ceilalți „Departamentul nu are un post de șef, deci cererile primite nu le poate muta nimeni din departament. …”. Niciun post al departamentului nu devine destinatar; un alt post nu poate fi numit înlocuitor (doar cel mai înalt rămas); un post din departament nu primește mutări (răspuns „Predarea o primește departamentul destinatar.”). Un departament cu șef nu se schimbă: organizatorul acționează tot în numele șefului, iar jurnalul nu poartă semnul de înlocuitor.

**DEP-23.** **Matricea de operații pentru cereri.** Un rol „post” poate trimite o cerere doar cu postul expeditor egal cu postul sesiunii; poate muta o cerere doar cu postul care răspunde egal cu postul sesiunii și numai pentru o predare pe care sesiunea o vede. Organizatorul și proprietarul pot numi orice post. Rolul „client” nu poate trimite. Un post al altui departament care încearcă să atingă cererea este oprit de matrice; un post simplu al departamentului primitor trece de matrice (vede cererea) dar este refuzat în regulile domeniului cu „Predarea o primește departamentul destinatar.” (cod NOT_ENTITLED) și cererea rămâne neschimbată.

**DEP-24.** **Bugetul.** Rândul de buget al casei se arată doar când sesiunea are voie să vadă conturile departamentului (proprietar, organizator, șefii departamentelor financiare 13 la 16 pentru toate conturile; orice alt șef de departament sau director pentru departamentele pe care le deține întregi; un șef de echipă sau un post simplu nu deține niciun departament, deci nu vede bugetul) și când departamentul are buget. „Rămas” este alocatul minus angajatul și poate fi negativ; „Depășit” apare când angajatul întrece alocatul. Angajat = suma contractelor de prestări ale departamentului care nu sunt ciornă; plătit = suma facturilor plătite ale acelor contracte.

**DEP-25.** **Stocul.** Blocul de stoc există doar dacă departamentul are cel puțin un loc de tip bar sau stand unde stau posturile lui. Produsele sub prag (cantitatea rotunjită este mai mică sau egală cu pragul) se sortează după minutele rămase crescător (fără estimare la urmă), apoi după cantitate crescător; pagina arată primele 5, „Produse sub prag” numără toate. Minutele rămase: 0 dacă stocul e epuizat, necunoscut dacă nu se consumă, altfel până la 999. Procentul „plin” al unui loc este nivelul lui rotunjit la un număr întreg de procente. Când sursa live n-are date, linia sub titlu arată „-”, nu arată produse și fișierul CSV al stocului n-are rânduri (nu se inventează nimic).

**DEP-26.** **Sarcinile.** Casa arată sarcinile cu starea „de făcut” al căror responsabil este numele departamentului; „scadente” sunt cele cu ziua termenului mai mică sau egală cu ziua ceasului camerei de control. Pagina arată primele 8; fișierul CSV le are pe toate.

**DEP-27.** **Detaliile.** Tabelul „Toate posturile” are aceleași rânduri ca fila „Oameni”, dar fără limita de 8. Echipele, deciziile și conturile există doar în demonstrație (conturile și doar când sesiunea le vede). Linkurile de organizator (decizii, contracte, facturi, bugete, mesaje, structură) apar pentru sesiunea cu domeniul „tot” care nu e legată de un post, adică pentru organizator și proprietar (vezi 6.3).

**DEP-28.** **Tabelele descărcabile.** Ruta de descărcare a unui tabel folosește aceeași poartă ca pagina: același drept „departament”, 403 înaintea oricăror date, 404 pentru un nume de tabel necunoscut sau un tabel care nu există pentru acest departament sau eveniment. Cuprinsul fișierului este rândurile paginii, tăiate la ce are voie sesiunea să vadă. Fișierul nu aplică limita de 8 a paginii: tabelele „oameni” și „sarcini” au toate rândurile. Excepție: tabelul „stoc” are cel mult 5 rânduri, ca pagina.

**DEP-29.** **Sursa pe fiecare rând.** În tabelele „probleme” și „stoc” fiecare rând poartă, în ultima coloană, sursa cifrelor: „simulare (date de test)” în simulare, textul fișei în live.

**DEP-30.** **Un nivel deschis pe pas (arbore).** Deschiderea unui cartonaș închide ce aveau deschis frații lui; deschiderea unei direcții închide departamentul și echipa deschise; apăsarea pe un cartonaș deschis îl închide (și pe cele de sub el); apăsarea pe rădăcină închide tot. O echipă deschisă își afișează cardul „Cunoaște echipa” sub ea; după deschidere, cardul este adus în vedere (fără animație pentru cine a cerut mișcare redusă).

**DEP-31.** **Forma numărului în română.** „1 om”, „7 oameni”, „20 de oameni”, „105 oameni”, „959 de oameni”: de la 20 în sus substantivul ia „de”, în afară de cazul când ultimele două cifre sunt de la 01 la 19 („105 oameni”, „119 oameni”, „120 de oameni”); 0 ia forma scurtă („0 oameni”). Exact: unu → „one”; zero sau ultimele două cifre între 1 și 19 → „few”; altfel „many”. Pentru direcții, departamente și subdepartamente aceeași regulă („1 departament”, „7 departamente”, „20 de departamente”). Engleza distinge doar „one” (exact 1) de „few”/„many”, care au același text. Numerele se scriu cu separatorul limbii.

**DEP-32.** **Inițialele avatarului.** Prima literă a primului cuvânt și prima literă a ultimului cuvânt al numelui, cu majuscule românești („Ilinca Pufulescu” → „IP”; „  șerban   de la   țărmuri ” → „ȘȚ”; un singur cuvânt → o singură literă; nume gol → gol). Nu există fotografii și nu se inventează.

**DEP-33.** **Ce vede un om în arbore.** O persoană e în arbore dacă domeniul sesiunii cuprinde postul ei (proprietarul și organizatorul văd toate); o direcție, un departament sau o echipă apare doar ca drum spre o persoană pe care sesiunea o vede (un departament fără șef vizibil și fără echipe cu oameni vizibili nu apare; o echipă fără oameni vizibili nu apare). Un șef de departament ar vedea doar departamentul lui, cele două echipe și oamenii lor, fără șeful direcției deasupra (capul direcției e gol) și fără directorul general; un director de direcție ar vedea direcția întreagă; un șef de echipă doar echipa lui; un post simplu doar echipa de sub același șef. Un departament oprit nu apare. Sesiune absentă: arbore gol (întreg gol). Pagina `/consola/structura` este însă a organizatorului și a proprietarului, deci în demonstrație arborele întreg se vede doar acolo; tăierea pe ramură este regulă de domeniu verificată de teste și rămâne în construcție (vezi 6.3, punctul 1).

**DEP-34.** **Numărul unui nod.** Numărul unei direcții este suma oamenilor departamentelor ei plus directorul direcției (directorul general nu se adaugă a doua oară); numărul unui departament este șeful plus oamenii echipelor lui; numărul rădăcinii este suma direcțiilor. Un om apare în arbore o singură dată (directorul general, care e și șeful direcției 1 și al departamentului 01, e numărat într-un loc).

**DEP-35.** **Ordinea în arbore.** Direcțiile după număr; departamentele după cod; echipele după id în ordine numerică naturală; într-o echipă, șefii de echipă întâi, apoi ceilalți după id în ordine numerică naturală.

**DEP-36.** **De tură în arbore.** „De tură acum” folosește aceeași regulă și același ceas ca exploratorul din Event Control: pentru o echipă, `on` este egal cu numărul de oameni de tură din explorator, iar numărul de posturi este egal cu numărul de oameni din echipă; omul e de tură dacă postul e de tură la ceasul camerei de control (la prânz directorul general e de tură; noaptea, nu).

**DEP-37.** **Căutarea în arbore.** Textul se taie la margini, se aduce la litere mici și fără diacritice (descompunere și scoaterea semnelor combinate); sub două caractere nu se caută nimic (rezultate goale, „fără mai multe”). Se caută în arborele pe care sesiunea îl are deja (nu poate găsi ce nu poate vedea). Un departament se găsește după cod sau nume (textul „NN nume”, deci „02 prod” găsește dep-02); o echipă și o direcție după nume; o persoană după „nume titlu” (nume și titlul postului legate de un spațiu). Ordinea rezultatelor: departamentele (în ordinea documentului), apoi echipele și direcțiile (în ordinea în care se întâlnesc), apoi persoanele; cel mult 6 rezultate (`mai` fiind adevărat dacă sunt mai multe). O persoană se găsește o singură dată (directorul general nu se dublează). Detaliul unei persoane: „{titlu} · {nume nod}” (de exemplu „Operator cue sheets · Comenzi spectacol”); al unui departament: numele direcției; al unei echipe: numele departamentului; al unei direcții: gol.

**DEP-38.** **Ce face tastarea.** Pe fiecare literă tastată se caută din nou; dacă există cel puțin un rezultat, se deschide drumul spre primul (direcție, departament, echipă) și adresa primește `nod` și `q`; la text prea scurt sau fără rezultat, arborele rămâne cum era, doar `q` se actualizează. Apăsarea pe un rezultat deschide drumul lui și pune focusul pe cartonașul sau pe persoana găsită, derulând-o în vedere. Șterge căutarea golește câmpul. La încărcare cu `q` și fără `nod`, se deschide drumul primului rezultat.

**DEP-39.** **Echipa mare.** O echipă arată primii 24 de oameni; peste 24, butonul „Arată toți ({n})” îi arată pe toți, iar „Arată mai puțini” revine la 24. Dacă un om găsit prin căutare e dincolo de al 24-lea, cardul începe deja extins. Echipa „Servire” (`sub-60a`) are peste 24 de oameni.

**DEP-40.** **Fără nimic personal.** Arborele nu are data nașterii, salariu, angajator sau contract; omul din arbore are exact șase câmpuri (id, name, title, place, on, lead). Fiecare card de om duce la pagina persoanei (`/consola/oameni/<id post>`); întoarcerea cu butonul înapoi al browserului ajunge în aceeași echipă deschisă.

**DEP-41.** **Pagina `/echipa`: cine.** Rolul „echipă” și organizatorul (și proprietarul) deschid pagina și acționează; clientul, artistul, marketingul și rolul „post” primesc 403. Acțiunea „Am preluat” și „Gata” se refuză (nu face nimic) oricui nu e echipă sau organizator.

**DEP-42.** **Pagina `/echipa`: mutări.** „Am preluat” trece o sarcină din „de făcut” în „preluat” și îi pune cine a preluat (prima dată, actorul `echipa:demo`); „Gata” o duce în „gata” cu `done_at` pus la ora curentă. A prelua de două ori, sau a atinge o sarcină deja făcută, nu schimbă nimic; o sarcină neexistentă dă „Sarcina {id} nu există.” (cod TASK_NOT_FOUND). Fiecare schimbare scrie o intrare `team.task_status`. Când o sarcină devine „gata” și toate sarcinile raportului de incident sunt „gata”, raportul trece din „în lucru” în „rezolvat” și se scrie o intrare `incident.resolved`; semnalul incidentului dispare. După acțiune se reîncarcă `/echipa` și `/consola`.

**DEP-43.** **Pagina `/echipa`: ordinea.** Sarcinile se sortează după momentul creării și apoi după id; echipele apar în ordinea transport, tehnic, comunicare, suport; numerotarea e per echipă, cu două cifre, de la 01.

**DEP-44.** **Texte în ambele limbi.** Fiecare cheie a dicționarului acestui modul (casa, arborele, `/echipa`) are text în română și în engleză, cu aceleași locuri de completat în ambele; nicio linie lungă de pauză (em sau en dash) în niciun text; româna are diacriticele corecte (cu virgulă dedesubt la ș și ț). Exemple păstrate exact: „Ce ai de făcut azi”, „Refuzată”, „Făcută”. Casa are peste 100 de chei.

### 5.2 Fluxuri

#### 5.2.1 Trimiterea unei cereri (pas cu pas)

1. Omul completează formularul (3.3) și apasă „Trimite cererea”; browserul verifică „obligatoriu” pentru departament, termen și subiect; subiectul are cel mult 140 de caractere, detaliul cel mult 1000.
2. Clientul trimite o mutație GraphQL de creare a predării cu: postul expeditor (cel al casei), departamentul destinatar, subiectul, detaliul (șir gol dacă lipsește), termenul (valoarea câmpului plus „:00.000Z”) și, opțional, un obiect atașat (casa nu trimite obiect).
3. Poarta de operații: un rol „post” trece doar dacă postul expeditor este chiar postul sesiunii; organizatorul și proprietarul trec cu orice post; „client” și orice alt rol sunt oprite.
4. Serverul verifică, în ordine, și se oprește la prima greșeală (răspunsul are `ok` fals și lista `user_errors` cu cod și mesaj):
   1. fără sesiune: NOT_ENTITLED „Nu ești autentificat.”;
   2. postul expeditor nu există: POST_NOT_FOUND „Postul {id} nu există.”;
   3. sesiunea e un post și expeditorul nu e postul ei: NOT_ENTITLED „Scrii doar în numele postului tău.”;
   4. subiectul, după tăierea spațiilor, e gol: EMPTY_SUBJECT „Spune ce se predă.”;
   5. subiectul are peste 140 de caractere: SUBJECT_TOO_LONG „Titlul are peste 140 de caractere.”;
   6. termenul nu e o dată valabilă: BAD_DUE „Termenul nu e o dată validă.”;
   7. detaliul, dacă nu e gol după tăiere, trebuie să fie text valid (BAD_TEXT „Mesajul trebuie să fie text.”), să nu rămână gol (EMPTY_TEXT „Mesajul e gol.”) și să nu depășească 2000 de caractere (TEXT_TOO_LONG „Mesajul are peste 2000 de caractere.”); caracterele de control (în afară de rând nou și tab) se scot, rândurile se normalizează la rând nou;
   8. obiectul atașat, dacă există, are un fel valid (BAD_OBJECT „Obiectul nu e valid.”);
   9. departamentul destinatar lipsește sau nu există: DEPARTMENT_NOT_FOUND „Alege departamentul care primește.”;
   10. departamentul destinatar este chiar cel al expeditorului: SAME_DEPARTMENT „Predarea merge către alt departament; în același departament folosește atribuirea către un post.”;
   11. crearea firului: destinatar necunoscut sau obiect nevalid (vezi [11](11-mesaje-jurnal.md));
   12. textul de deschidere al firului nu poate depăși 2000 de caractere (TEXT_TOO_LONG).
5. La succes: se ia următorul număr din contorul de predări (`pre-0001`, `pre-0002`, …), se creează firul (`fir-0001`, …) cu tipul „departamente” (când departamentele sunt diferite), subiectul tăiat la 140 de caractere, departamentele participante (expeditor și destinatar) și postul expeditor; se scrie mesajul de deschidere (4.10); se salvează predarea cu starea `trimisa`, `due` normalizat ISO, `refuse_reason` gol, `created_at` și `updated_at` egale cu momentul curent, istoria cu un pas (`trimisa`, momentul, postul expeditor); contorul de actualizare al mesageriei crește cu 1; se scrie `mesaje.handoff_created`. Răspunsul are `ok`, `handoff_id` și `thread_id`.
6. Clientul afișează „Cererea a fost trimisă.”, golește formularul și reîncarcă pagina.
7. Pe orice eroare, afișează mesajul primului element din `user_errors`, sau „Nu s-a putut face. Încearcă din nou.” dacă nu există.

#### 5.2.2 Mutarea unei cereri (pas cu pas)

1. Omul apasă „Acceptă” / „Marchează făcută” sau, după câmpul de motiv, „Trimite refuzul”. Clientul trimite o mutație GraphQL de avansare cu: id-ul predării, pasul (`primeste`, `inchide` sau `refuza`), postul care răspunde (valoarea `act_as` a rândului) și motivul (doar la refuz).
2. Poarta de operații: rolul „post” trece doar dacă postul care răspunde e postul sesiunii și predarea e vizibilă sesiunii; altfel oprit; organizatorul și proprietarul trec.
3. Serverul verifică, în ordine:
   1. postul care răspunde: ca la 5.2.1 pașii 4.1 la 4.3 (NOT_ENTITLED, POST_NOT_FOUND);
   2. predarea există și firul ei e vizibil sesiunii (organizatorul vede toate): altfel HANDOFF_NOT_FOUND „Predarea nu există.”;
   3. pasul e unul din cele patru: BAD_STEP „Pasul nu există.”;
   4. postul poate răspunde (este destinatarul; sau, pentru un departament fără șef, sesiunea e organizator sau proprietar și postul este înlocuitorul): altfel NOT_ENTITLED, cu mesajul „Predarea o primește departamentul destinatar.” (pentru o predare către departament) sau „Doar cel căruia i s-a atribuit sarcina o confirmă.” (pentru o atribuire);
   5. predarea e deschisă: altfel ALREADY_CLOSED „Predarea e încheiată.”;
   6. pasul e permis din starea curentă: altfel STEP_ORDER „Din „{stare}” nu se poate face acest pas.” (cu eticheta stării reale, de exemplu „Trimisă”);
   7. la refuz, motivul trebuie să existe după tăiere și curățare: altfel REASON_REQUIRED „Un refuz are nevoie de un motiv.”
4. La succes: starea nouă (`primita`, `inchisa`, `refuzata`); `refuse_reason` se pune doar la refuz; `updated_at` devine momentul curent; istoria primește un pas cu starea, momentul, postul, motivul (la refuz) și semnul `stand_in` (când postul care a răspuns nu e destinatarul real, adică organizatorul a răspuns în locul unui departament fără șef); în firul cererii se scrie mesajul de mutare (4.10) ca postul care a răspuns; contorul mesageriei crește cu 1; se scrie `mesaje.handoff_status`. Răspunsul are `ok` și `status`.
5. Clientul închide câmpul de motiv, îl golește și reîncarcă pagina; cererea apare în noua stare la ambele departamente, iar „Ce ai de făcut azi” se recalculează.

Tabelul pașilor: `primeste`: din `trimisa` în `primita`; `in_lucru`: din `primita` în `in_lucru` (nu apare pe casă); `inchide`: din `primita` sau `in_lucru` în `inchisa`; `refuza`: din `trimisa` sau `primita` în `refuzata`, cu motiv.

Pașii permiși unui post sunt cei din lista de mai sus care se potrivesc cu starea curentă, în ordinea „primește, în lucru, închide, refuză”, filtrați la cele trei mutări ale casei (`primeste`, `inchide`, `refuza`). Din „Trimisă” apar `primeste` și `refuza`; din „Primită” `inchide` și `refuza`; din „În lucru” `inchide` și `refuza`.

Postul în numele căruia se mută pentru rândul „act_as”: postul sesiunii dacă sesiunea e legată de un post (și nu e proprietar sau organizator în locul unui departament fără șef); altfel, pentru organizator sau proprietar: șeful departamentului primitor; dacă n-are șef, cel mai înalt post rămas al lui (nivelul cel mai înalt; la egalitate cel cu id-ul cel mai mic în ordinea numerică naturală); dacă nu are niciun post, nimeni (fără mutări).

#### 5.2.3 Citirea unei case (serverul, în ordine)

1. Se așteaptă momentul cererii (pagina nu se păstrează în memorie: ceasul și cine e de tură se schimbă).
2. Se citește magazia reală și sesiunea. Dacă sesiunea e un post cu link de eveniment pregătit, se citește structura acelui eveniment (nu un cookie); altfel, se citește evenimentul activ al sesiunii (demonstrația, sau evenimentul pregătit la care lucrează un organizator).
3. Poarta paginii: dacă sesiunea nu poate vedea pagina „departament” cu acest id, pagina „nu există” (DEP-01).
4. Se calculează domeniul sesiunii (proprietar, organizator: tot; post: partea postului).
5. Casa: dacă departamentul nu există sau domeniul nu-l deschide: eroare `DEPARTMENT_NOT_FOUND` cu mesajul „Departamentul nu există.” (pagina „nu există”); dacă e oprit: eroare `DEPARTMENT_DISABLED` cu mesajul „Departamentul „{name}” este oprit.” (pagina arată cardul de oprit).
6. Se adună posturile departamentului, șeful, oamenii (DEP-12), turile (după ceasul camerei de control, doar în demonstrație).
7. În eveniment pregătit: doar oamenii, șeful, „ce lipsește”; sfârșit.
8. În demonstrație: sursa cifrelor (ultima citire a telemetriei, altfel simularea); problemele (DEP-06); cererile (DEP-14) și numărul celor de decis (primite în starea Trimisă la care sesiunea are cel puțin o mutare); sarcinile (DEP-26); bugetul (DEP-24); stocul (DEP-25); blocul Social (doar pentru codul 74); lista „azi” (DEP-10).
9. Pagina mai adaugă: detalii (echipe, decizii), conturile (contracte și facturi restante la ceasul financiar), alegerile formularului (toate departamentele pornite în afară de cel curent, ordonate după cod), termenul implicit al formularului (ceasul camerei de control plus 3 ore, rotunjit în jos la oră, `AAAA-LL-ZZTHH:00`).

#### 5.2.4 Descărcarea unui tabel

1. Cerere GET către `/consola/export/departament/<tabel>?dep=<id>` (cu `&eveniment=<id>` doar pentru organizator într-un eveniment pregătit).
2. Se citește sesiunea. Invitatul unui eveniment pregătit citește acel eveniment; altfel dacă parametrul `eveniment` e prezent și nevalid, nimic (403); altfel evenimentul activ al sesiunii.
3. Dacă sesiunea nu are dreptul „departament” pentru acel id: 403 cu textul „Neautorizat.”, înaintea oricărei date.
4. Dacă numele tabelului nu e unul din cele șase: 404 „Tabelul nu există.”
5. Se calculează casa; dacă tabelul nu există pentru casa aceasta (4.6): 404 „Tabelul nu există.”
6. Răspuns 200 cu `content-type` text/csv în UTF-8, `content-disposition` de tip atașament cu numele fișierului, `cache-control` fără păstrare și `x-content-type-options` „nosniff”.

#### 5.2.5 Alegerea vederii și deschiderea arborelui

Pagina `/consola/structura` cere dreptul „harta” (organizator, proprietar). Valoarea `vedere` din adresă: dacă e exact „lista”, lista; orice altceva (lipsă, „arbore”, „LISTA”, o listă de valori) înseamnă arbore. Pentru arbore, serverul calculează arborele tăiat pe domeniul sesiunii (DEP-33) la momentul cererii; clientul primește arborele gata tăiat și nu mai cere nimic serverului. Textul `q` și `nod` din adresă pornesc starea inițială (DEP-38).

#### 5.2.6 Rute și operații (rezumat)

| Cale / operație | Metodă | Intrare | Ieșire | Coduri |
|---|---|---|---|---|
| `/consola/departament/<id>` | GET | id în cale | pagina casei | 200; 403 de la poartă pentru rol greșit; pagina „nu există” pentru fără drept |
| `/consola/export/departament/<tabel>?dep=<id>[&eveniment=<id>]` | GET | tabel, dep, eveniment opțional | fișier CSV | 200; 403 „Neautorizat.”; 404 „Tabelul nu există.” |
| mutația „creează predare” (GraphQL) | POST `/api/graphql` | postul expeditor, departamentul destinatar, subiect, detaliu, termen, obiect opțional | ok, handoff_id, thread_id, user_errors | 200 cu `ok` adevărat sau fals |
| mutația „avansează predare” (GraphQL) | POST `/api/graphql` | id, pas, postul care răspunde, motiv | ok, status, user_errors | idem |
| `/consola/structura[?vedere=…&nod=…&q=…]` | GET | adresa | pagina structurii (arbore sau listă) | 200; 403 pentru orice rol în afară de organizator și proprietar |
| `/echipa` | GET | | pagina sarcinilor | 200; 403 pentru orice rol în afară de echipă, organizator, proprietar |
| acțiunea formularului `/echipa` | POST (acțiune de server) | id-ul sarcinii, `to` = „preluat” sau „gata” | reîncărcarea paginilor | fără răspuns vizibil; neautorizat = nimic nu se întâmplă |

Numele operațiilor GraphQL se pot alege liber; ele sunt aceleași operații ca ale modulului 11 ([11 Mesaje, predări și jurnal](11-mesaje-jurnal.md)). Aceeași poartă de operații a aplicației se aplică (DEP-23).

## 6. Integrări și cazuri limită

### 6.1 Servicii externe și API-uri ale browserului

Modulul nu folosește servicii externe și nu are variabile de mediu proprii. Folosește, în browser: `ResizeObserver` (liniile arborelui și înălțimea cardului echipei se recalculează la redimensionare), `matchMedia` cu `prefers-reduced-motion` (derularea către cardul echipei se face fără animație pentru cine a cerut mișcare redusă), `history.replaceState` (adresa arborelui fără intrări noi în istoric), `scrollIntoView`, atributul de descărcare al linkurilor CSV. Sursa cifrelor (simulator, live) vine din [08 Event Control](08-event-control.md) și [22 Integrare și ingestie](22-integrare-ingestie.md); când sursa live e căzută sau nu a trimis nimic, casa nu cade: arată avertismentul și „-”.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Un id de departament care nu există | pagina „nu există” (și pentru organizator); fără 500 |
| Un șef deschide casa departamentului de deasupra lui | pagina „nu există”, fără nicio cifră din acel departament |
| Un post simplu deschide casa departamentului lui | se deschide; cererile se citesc, nu se mută; bugetul lipsește |
| Directorul unei direcții deschide un departament al direcției | se deschide; nu poate trimite cereri (postul lui nu e în acel departament) |
| Departament fără post de șef | notă de avertisment; organizatorul mută cererile în numele celui mai înalt post rămas, cu semn de înlocuitor în istorie și în jurnal |
| Departament fără niciun post | tabelul oamenilor arată starea goală; nici înlocuitor nu există, deci „act_as” e gol și nu există mutări |
| Departament oprit | cardul „este oprit”; nimic altceva; nu apare în arbore și nu e țintă pentru cereri |
| Cerere către propriul departament | respinsă cu „Predarea merge către alt departament; în același departament folosește atribuirea către un post.” |
| Cerere cu subiect gol, spații, sau peste 140 | „Spune ce se predă.” / „Titlul are peste 140 de caractere.” |
| Cerere cu termen invalid | „Termenul nu e o dată validă.” |
| Cerere cu detaliu foarte lung | formularul taie la 1000; serverul acceptă până la 2000, iar textul de deschidere (subiect, termen, detaliu) tot sub 2000, altfel „Mesajul are peste 2000 de caractere.” |
| Refuz fără motiv | butonul e dezactivat; dacă ajunge totuși la server, „Un refuz are nevoie de un motiv.” |
| Mutarea unei cereri deja încheiate | „Predarea e încheiată.” |
| Două persoane mută aceeași cerere în același timp | a doua primește o eroare de ordine („Din „Primită” nu se poate face acest pas.”) sau „Predarea e încheiată.”; pagina nu se strică |
| Sursă live fără date | avertisment, fișa „Live · fără date”, probleme goale, stoc „-”, fișierul de stoc fără rânduri |
| Sursă live veche | fișa scarlet „Live · fără date de {n}” și problemele ultimei citiri |
| Eveniment pregătit | doar oameni și „Detalii” cu posturile; „Cereri” etc. lipsesc; notă de eveniment |
| Cerere de tabel necunoscut | 404 „Tabelul nu există.” |
| Tabelul „buget” pentru un post simplu | 404 (nu vede bugetul) |
| Tabelele în eveniment pregătit în afară de „oameni” | 404 |
| Textul unei probleme sau al unei sarcini în engleză | titlurile problemelor trec prin glosarul aplicației; titlurile sarcinilor nu |
| Mai mult de 6 cereri pe o parte | primele 6 se arată, restul sub „Detalii” |
| Mai mult de 8 oameni | primii 8 în fila „Oameni”, toți în „Detalii” |
| Arbore: id necunoscut în `nod` | nu se deschide nimic |
| Arbore: căutare sub două litere | „Scrie cel puțin două litere.”, fără rezultate |
| Arbore: căutare fără rezultat | „Nu am găsit nimic.”, arborele rămâne cum era |
| Arbore: echipă cu peste 24 de oameni | „Arată toți ({n})”; la „Arată mai puțini” revine |
| Arbore pe telefon | listă indentată, fără linii, fără derulare orizontală, căutarea nu împinge pagina |
| Arbore: un post fără titular în organizație pregătită | numele omului din arbore vine din titularul postului; dacă nu există, nume gol (inițiale goale) |
| `/echipa` fără sarcini | „Nicio sarcină acum.” |
| `/echipa`: client sau artist apasă o acțiune | nu se întâmplă nimic |
| `/echipa`: „Am preluat” pe o sarcină preluată sau făcută | nicio schimbare |

### 6.3 Precizări

Precizările de mai jos câștigă în fața secțiunilor de mai devreme când par să se contrazică.

1. **Rolul „echipă” și arborele.** Sarcina inițială numea arborele „pentru rolul Echipă”. Codul face altfel: rolul „echipă” deschide doar `/echipa` (sarcinile), nu deschide nici casa departamentului, nici structura. Arborele echipei este vederea „Arbore” a paginii `/consola/structura`, deschisă doar organizatorului și proprietarului. Regulile de tăiere pe ramură (DEP-33) există în domeniu și sunt testate, dar nicio pagină din demonstrație nu le arată unui șef (poarta îl oprește la structură cu 403, lucru verificat de testul de browser). Se reconstruiește exact așa.
2. **Legăturile de organizator.** „Mesaje și predări”, „Înapoi la structură”, linkurile către contracte, facturi, bugete, decizii și „Firul de mesaje al cererii” apar doar când sesiunea are domeniul „tot” și nu e legată de un post; deci apar pentru organizator și pentru proprietar. Postul directorului general are domeniul „tot”, dar e legat de un post, deci nu vede aceste legături (vezi 3.1).
3. **Cine primește legăturile de organizator.** Regula este „domeniul sesiunii e «tot» și sesiunea nu e legată de un post”: o primesc organizatorul și proprietarul.
4. **Chei de dicționar pe care pagina nu le afișează.** „Fără invitație” / „No invitation” cu detaliul „pe post, neinvitați încă” / „on a post, not invited yet”, și „Azi sau trecut” / „Today or overdue”. Se păstrează în dicționar (testul cere text în ambele limbi pentru fiecare cheie), dar casa nu le arată.
5. **Ora cererii.** Termenul din formular este un ceas de perete al festivalului; se trimite cu „:00.000Z” și se păstrează tot ca ceas de perete în UTC; pe pagină se arată ca `ZZ.LL HH:MM` fără conversie de fus.
6. **Numărul din fila „Cereri”.** Numără doar cererile primite încă deschise (Trimisă sau Acceptată), nu și pe cele trimise.
7. **„De decis”.** Numărul din „Cereri de acceptat sau de refuzat” numără cererile primite în starea Trimisă la care sesiunea are cel puțin o mutare; deci un post simplu are 0 și nu are rândul „decide”.
8. **Ordinea „Cereri”.** Deschise înaintea celor încheiate; deschise după termen (apoi după id); încheiate după ultima mutare descrescător, apoi după id descrescător.
9. **Blocul Social.** Doar pentru codul 74 și doar în demonstrație; conținutul lui este în [33 Bucla](33-bucla.md); aprobările le face șeful social.
10. **Alegerea „unui singur” departament în teste.** Testele aleg departamentele după reguli (primul șef cu cel puțin 6 posturi de execuție etc.), nu după id; datele demo exacte sunt în 4.9 și ele nu trebuie să schimbe acele reguli.
11. **Nicio dată nouă în arbore.** Arborele nu cere nimic serverului după încărcare; schimbările din structură apar la reîncărcarea paginii.
12. **Ultimul pas al scenariului de arbore.** Scenariul de browser 36 verifică la început că „Listă” pune `vedere=lista` în adresă, dar la sfârșit cere ca după „Listă” adresa să nu aibă `vedere=`. Cele două cerințe se contrazic; codul pune `vedere=lista`, deci se reconstruiește comportamentul din 3.4 (punctul 1) și ultima verificare se scrie cu `vedere=lista` prezent.

## 7. Criterii de acceptare

### 7.1 Grupul de teste «cine deschide casa» (acces)

- Dacă sesiunea este proprietarul sau organizatorul, atunci poate deschide casa oricărui departament care există, iar un id inexistent nu se deschide nici pentru ei.
- Dacă sesiunea este șeful unui departament, atunci deschide casa departamentului lui și i se refuză casa altui departament sau a unui id inexistent.
- Dacă sesiunea este un post simplu sau un șef de echipă, atunci deschide casa departamentului lui și niciun alt departament.
- Dacă sesiunea este directorul unei direcții, atunci deschide departamentele direcției lui și niciunul din altă direcție.
- Dacă sesiunea este clientul, artistul, echipa, un post fără post legat sau nimeni, atunci nu deschide nicio casă.
- Dacă un post cere calea unei case, cu sau fără bară finală, atunci poarta îl lasă; dacă cere `/consola/departament`, `/consola/departament/`, o cale mai jos, o cale cu `..` sau `/consola/structura`, atunci poarta îl oprește.
- Dacă cine cere calea e organizatorul, atunci poarta o lasă; dacă e client, artist sau echipă, o respinge.

### 7.2 Grupul de teste «unde ajunge cine intră» (aterizare)

- Dacă un post (șef, șef de echipă sau post simplu) intră pe un link sau pe un cod mai vechi, atunci aterizează în casa departamentului lui.
- Dacă postul este directorul unei direcții, un post care nu e în magazie sau un post al unui departament oprit, atunci aterizarea rămâne cea de dinainte.
- Dacă intră organizatorul, clientul, echipa sau artistul, atunci aterizează unde aterizau; dacă linkul e al unui eveniment pregătit și nu are casă, atunci pagina lui rămâne `/eu/eveniment`.
- Dacă un departament este pornit și are posturi, atunci are un post de șef.

### 7.3 Grupul de teste «casa: ce intră în ea» (home)

- Dacă se deschide casa, atunci rândurile oamenilor sunt posturile departamentului, șeful e primul, iar pe post + titulari de test + goale este egal cu numărul posturilor; numărul celor „Fără om” este egal cu cel al posturilor goale.
- Dacă organizatorul pune oameni pe posturi, atunci apar ca „pe post” (neinvitat), „invitat” sau „a intrat”, iar postul cu titular inventat e „titular de test” cu titular nevid.
- Dacă un departament trimite o cerere altuia, atunci cererea apare la primitor în „primite” (nu în „trimise”), cu „de decis” cel puțin 1 și primul rând „azi” de felul „decide”; apare la trimițător în „trimise”.
- Dacă un post simplu al departamentului primitor deschide casa, atunci vede cererea, are „de decis” 0 și nu are rând „decide”.
- Dacă o problemă din Event Control are un post al departamentului în lanțul ei, atunci apare în casa lui cu aceleași fel, loc și gravitate și rândul „probleme” e în „azi”; în casa unui departament din afara lanțului nu apare.
- Dacă deschide casa șeful sau organizatorul, atunci se vede bugetul departamentului; un post simplu nu-l vede; un departament fără buget nu are buget.
- Dacă un departament are baruri sau standuri, atunci are blocul de stoc cu cel puțin un loc; cel puțin un departament nu are stoc.
- Dacă se deschide casa în simulare, atunci sursa este simulatorul și „fără date” e fals, ceasul are forma `HH:MM`, iar numărul de tură nu e gol.
- Dacă departamentul cerut e al altui șef, nu există, sesiunea e nulă, atunci răspunsul este „DEPARTMENT_NOT_FOUND” cu mesajul „Departamentul nu există.”
- Dacă departamentul e oprit, atunci răspunsul este „DEPARTMENT_DISABLED” cu mesajul „Departamentul „{name}” este oprit.” pentru cine îl poate deschide.
- Dacă se citește casa de două ori pentru 12 departamente, atunci magazia nu s-a schimbat deloc (zero scrieri).
- Dacă casa se deschide într-un eveniment pregătit, atunci modul este „eveniment”; cererile, problemele, sarcinile, bugetul, stocul și sursa lipsesc; „de tură” e gol; toate liniile oamenilor sunt „Fără om”; lista „azi” are „posturi fără om”.

### 7.4 Grupul de teste «cererile» (requests)

- Dacă se iau toate stările reale, atunci dau exact [Trimisă, Acceptată, Acceptată, Făcută, Refuzată] în ordinea trimisă, primită, în lucru, închisă, refuzată, iar mulțimea lor este cele patru stări.
- Dacă un departament trimite o cerere, atunci există o singură predare și un singur fir, cu același `thread_id` la ambele părți, iar rândul primit are starea „Trimisă”, sens „primită” și subiectul trimis.
- Dacă o sesiune nu are voie să deschidă casa unui departament, sau nu are sesiune, atunci cererile lui sunt goale (primite și trimise).
- Dacă șeful departamentului primitor mută cererea, atunci are mai întâi [primește, refuză], după acceptare [închide, refuză], după închidere nimic; fiecare mutare intră în jurnal cu starea veche, starea nouă și actorul.
- Dacă refuzul nu are motiv, atunci răspunsul este REASON_REQUIRED; cu motiv, cererea e „Refuzată” și motivul se vede la ambele părți, iar jurnalul îl are.
- Dacă un post simplu al departamentului primitor încearcă oricare din cele trei mutări, atunci răspunsul este NOT_ENTITLED, cererea rămâne „Trimisă” și rândul lui nu are mutări; nici în numele șefului nu poate.
- Dacă șeful trimițătorului, un șef de echipă sau un alt departament încearcă să accepte, atunci nu poate; trimițătorul nu are mutări.
- Dacă organizatorul mută o cerere, atunci o poate face în numele șefului primitor, iar rândul are „act_as” egal cu șeful.
- Dacă ordinea nu e respectată, atunci din „Trimisă” nu se închide (STEP_ORDER), iar după „Refuzată” orice mutare dă ALREADY_CLOSED.
- Dacă există o cerere deschisă și una refuzată, atunci cea deschisă e înaintea celei refuzate.
- Dacă departamentul primitor nu are șef, atunci organizatorul poate accepta, închide sau refuza în numele celui mai înalt post rămas (șef de echipă) și istoria și jurnalul au `stand_in`; refuzul are tot nevoie de motiv.
- Dacă departamentul nu are șef, atunci niciun post din el nu primește mutări (NOT_ENTITLED), iar organizatorul nu poate numi alt post ca înlocuitor.
- Dacă departamentul are șef, atunci organizatorul acționează tot în numele șefului și niciun rând de jurnal nu are semnul de înlocuitor.

### 7.5 Grupul de teste «matricea cererilor» (matrix)

- Dacă un post trimite o cerere în numele lui, atunci poarta de operații o lasă; în numele altui post, nu; organizatorul o poate trimite în numele unui post; clientul nu o poate trimite.
- Dacă un post al altui departament sau trimițătorul în numele șefului primitor încearcă să mute cererea, atunci poarta îl oprește.
- Dacă un post simplu al departamentului primitor încearcă să refuze, atunci poarta îl lasă, dar regula domeniului îl refuză cu NOT_ENTITLED și cererea rămâne „Trimisă”; dacă șeful refuză cu motiv, atunci starea devine „Refuzată”.
- Dacă se citește dicționarul casei, atunci fiecare cheie are text în română și în engleză cu aceleași locuri de completat, textele nu au linii lungi de pauză și cheile cheie („Ce ai de făcut azi”, „Refuzată”, „Făcută”) au textul exact.

### 7.6 Grupul de teste «tabelele CSV» (export)

- Dacă se cer cele șase tabele ale unui departament cu stoc și buget, atunci fiecare există, începe cu BOM și are nume de forma `scena-departament-<cod>-<tabel>.csv`; un nume necunoscut nu e tabel.
- Dacă se cere „oameni”, atunci are un rând pe post și o coloană „Stare”, iar primul post al casei apare.
- Dacă se cere „cereri”, atunci o cerere trimisă are sensul „trimisă”, una primită „primită”, iar subiectul cu „;” e pus între ghilimele.
- Dacă se cer „probleme”, atunci antetul are „Sursa cifrelor”, numărul rândurilor este egal cu cel al problemelor, iar în simulare fiecare rând se termină cu „simulare (date de test)”.
- Dacă casa e într-un eveniment pregătit, atunci doar „oameni” există; celelalte cinci sunt „nu există”.
- Dacă sursa e simulatorul, live cu evenimente sau live fără evenimente, atunci sursa fiecărei case, „fără date”, nivelul fiecărui loc de stoc (cu toleranță) și fiecare problemă sunt cele din Event Control; fiecare rând al fișierului de probleme începe cu cuvântul sursei; pentru live fără evenimente, problemele sunt goale la toate departamentele.
- Dacă ruta de descărcare e cercetată, atunci deschide aceeași ușă ca pagina (dreptul „departament”), răspunde 403 înainte de orice dată, iar evenimentul vine din linkul invitatului sau din cererea organizatorului, nu dintr-un cookie.

### 7.7 Grupul de teste «arborele echipei: numerele» (team-tree)

- Dacă se ia toată organizația, atunci sunt 12 direcții numerotate 1 la 12, 84 de departamente, 168 de echipe, 959 de oameni, egal cu numărul posturilor, și fiecare post e în arbore o singură dată.
- Dacă se numără, atunci numărul unei direcții e suma departamentelor ei plus 1 (director), fără 1 la direcția 1; numărul unui departament e șeful plus echipele; capul arborelui e `DG` „Director general”, capul direcției 1 e `DG` și al departamentului 01 e `DG`; capul direcției 5 e `D5` „Director producție tehnică”.
- Dacă se deschide o echipă (`sub-46a`), atunci șeful de echipă e primul (`46a.1`, „Șef dispozitiv pază”, șef), ceilalți nu sunt șefi, oamenii sunt toate posturile echipei, fiecare om are exact șase câmpuri, locul e numele locului de muncă al postului, iar numele e titularul.
- Dacă se compară cu exploratorul din Event Control la prânz și la miezul nopții, atunci numărul de oameni de tură și numărul de oameni sunt aceleași pentru `sub-46a` și `sub-30b`; directorul general nu e de tură la 02:30 și e de tură la 12:30.
- Dacă un departament (`dep-46`) e oprit, atunci arborele are 83 de departamente, nu-l mai găsește pe drum, nu mai conține `F46` și o căutare după un post din el nu dă nimic.

### 7.8 Grupul de teste «arborele echipei: cine ce vede»

- Dacă nu există sesiune, atunci arborele e gol (întreg fals, capul gol, 0 oameni, departamente, echipe).
- Dacă sesiunea e șeful unui departament (`F46`), atunci arborele nu e întreg, capul și capul direcției sunt goale, există o direcție (`dir-7`) cu un departament (`dep-46`) cu șeful `F46` și echipele `sub-46a`, `sub-46b`, oamenii sunt exact posturile departamentului și toți sunt în domeniul sesiunii.
- Dacă un șef caută un om din afara ramurii sau titlul lui sau „Director general”, atunci nu găsește nimic, iar drumurile către `dep-30` și `sub-30b` nu există; „Agent control” găsește `46a.1.1.1`.
- Dacă sesiunea e directorul direcției (`D7`), atunci vede direcția `dir-7`, cu 7 departamente și toți oamenii direcției; dacă e șef de echipă (`46a.1`), vede doar echipa `sub-46a` și nu șeful departamentului; un post de execuție vede doar echipa de sub același șef.
- Dacă sesiunea e directorul general, atunci vede 959 de oameni.

### 7.9 Grupul de teste «arborele echipei: drumul și căutarea»

- Dacă se cere drumul până la `dir-5`, `dep-30`, `sub-30b`, atunci drumul e direcția, apoi departamentul, apoi echipa; un id necunoscut sau gol nu are drum.
- Dacă se caută un om după nume cu majuscule și fără diacritice, atunci se găsește, cu tipul „persoană”, drumul spre echipa lui și detaliul „Operator cue sheets · Comenzi spectacol”.
- Dacă se caută un rol, atunci toți rezultatele au titlul respectiv; „agent” dă 6 rezultate și „mai multe”; cu limita 3, dă 3.
- Dacă se caută un departament după nume sau număr, atunci e primul, înaintea oamenilor („producție executivă” → `dep-02` cu detaliul „Conducere și coordonare”; „02 prod” → `dep-02`); mai multe departamente sunt în ordinea documentului.
- Dacă se caută o echipă sau o direcție după nume, atunci se găsește („comenzi spectacol” → `sub-30b`; „siguranță și medical” → `dir-7`); șeful unui departament duce la departament; directorul general se găsește o singură dată.
- Dacă textul e gol, are mai puțin de două litere sau nu se potrivește, atunci nu există rezultate.

### 7.10 Grupul de teste «arborele echipei: mărunte»

- Dacă se cer inițialele, atunci „Ilinca Pufulescu” → „IP”; „  șerban   de la   țărmuri ” → „ȘȚ”; „Cher” → „C”; gol → gol.
- Dacă se cer formele numerelor pentru 0, 1, 2, 7, 19, 20, 84, 100, 101, 105, 119, 120, 168, 959, atunci sunt: few, one, few, few, few, many, many, many, few, few, few, many, many, many.
- Dacă se citește vederea din adresă, atunci doar „lista” dă lista; „arbore”, lipsa, o listă de valori și „LISTA” dau arborele; pagina echipei are 24 de oameni.

### 7.11 Scenariul de browser «7. Casa departamentului»

- Dacă doi oameni intră cu link-uri de invitație, unul ca `DG` (Cap Unu) și unul ca `F2` (Cap Doi), atunci fiecare aterizează în casa lui: `/consola/departament/dep-01` cu titlul „01 · Direcție generală” și „Șef: Director general, Cap Unu.”, respectiv `/consola/departament/dep-02` cu titlul „02 · Producție executivă”.
- Dacă șeful lui `dep-02` cere `/consola/departament/dep-01`, atunci vede pagina „Pagina nu există” (titlu) și niciun titlu „Direcție generală”.
- Dacă șeful lui `dep-01` deschide fila „Cereri”, alege în „Către departamentul” opțiunea „02 · Producție executivă”, scrie „Ce ceri” și apasă „Trimite cererea”, atunci cererea apare în regiunea „Cereri primite, Cereri trimise”; la fel pentru a doua („a doua cerere, de refuzat”).
- Dacă șeful lui `dep-02` deschide fila „Cereri”, atunci vede prima cerere „De la Direcție generală” în starea „Trimisă”; apăsând „Acceptă” devine „Acceptată”, apoi „Marchează făcută” o face „Făcută”.
- Dacă șeful lui `dep-02` apasă „Refuză” la a doua cerere, atunci „Trimite refuzul” este dezactivat până scrie motivul „Nu avem oameni liberi în ziua aceea.”; după trimitere cererea e „Refuzată”.
- Dacă șeful lui `dep-01` redeschide fila „Cereri”, atunci vede prima cerere „Făcută”, iar a doua „Refuzată” cu motivul „Nu avem oameni liberi în ziua aceea.”

### 7.12 Scenariul de browser «36. Arborele echipei» (proprietarul)

- Dacă proprietarul deschide `/consola/structura`, atunci „Arbore” e ales (`aria-checked`), sunt 12 cartonașe de direcție; „Listă” duce la `?vedere=lista` cu titlul „Organizația, nivel cu nivel” și fără elementul `arbore`; „Arbore” scoate parametrul și titlul listei dispare.
- Dacă arborele e strâns, atunci rădăcina conține „Evenimentul” și un text de forma „<n> de oameni · 12 direcții”, există 12 direcții, 0 departamente, niciun card de echipă, textele „Date de test” și „Oamenii sunt inventați.”, și pagina nu depășește lățimea.
- Dacă se deschide „Producție tehnică”, atunci `aria-expanded` e adevărat, apar 9 departamente și firul de pâine conține „Producție tehnică”; dacă se deschide apoi „Siguranță și medical”, prima se închide, a doua se deschide, apar 7 departamente și firul nu mai conține prima.
- Dacă se deschide departamentul „Securitate”, atunci textul lui este de forma „<n> oameni · 2 subdepartamente”, apar 2 echipe și nu e niciun card de echipă.
- Dacă se deschide prima echipă, atunci cardul „Cunoaște echipa” e vizibil, are titlul (h2) numele echipei, textele „Date de test” și „Răspunde către”, e în interiorul arborelui, are între 3 și 24 de oameni, primul are „Șef de echipă” și „De tură acum” sau „În afara turei”, cardul n-are imagini, avatarul are 1 sau 2 majuscule, firul de pâine conține numele echipei, adresa are `nod=sub-…`, iar pagina nu depășește lățimea.
- Dacă se apasă pe al doilea om, atunci se ajunge pe `/consola/oameni/<id>` cu dosarul persoanei care are numele și titlul; la „înapoi” același card al echipei e deschis cu același al doilea om.
- Dacă se apasă „Strânge tot”, atunci nu mai există departamente, card de echipă, cartonaș deschis sau `nod=` în adresă.
- Dacă se folosește tastatura, atunci Săgeată jos de pe rădăcină ajunge pe prima direcție, apoi pe a doua, Săgeată sus înapoi, Enter o deschide, Săgeată dreapta ajunge pe primul departament, încă o Săgeată dreapta îl deschide, Escape îl închide și îi dă focus, un al doilea Escape închide direcția și îi dă focus.
- Dacă se caută „operator cue sheets”, atunci primul rezultat conține „Operator cue sheets”, firul conține „Comenzi spectacol”, echipa e deschisă și un om marcat (`data-hit`) conține „Operator cue sheets”.
- Dacă se caută „productie executiva” (fără diacritice), atunci primul rezultat conține „Producție executivă”, departamentul se deschide și e marcat.
- Dacă se caută „zzzzqqq”, atunci apare „Nu am găsit nimic.”, arborele rămâne neschimbat, iar „Șterge căutarea” scoate regiunea.
- Dacă se revine la „Listă”, atunci lista cu titlul „Organizația, nivel cu nivel” e vizibilă și adresa poartă `vedere=lista` (vezi 6.3, punctul 12).
- Dacă scenariul rulează, atunci nu apar erori în consolă și nicio cerere de rețea eșuată.

### 7.13 Scenariul de browser «36. Echipa mare»

- Dacă se deschide `?vedere=arbore&nod=sub-60a`, atunci firul conține „Servire”, nodul e deschis, cardul are titlul „Servire” și un total de peste 24, se arată 24 de oameni și butonul „Arată toți (<total>)”; după apăsare se arată toți și butonul spune „Arată mai puțini”; după a doua apăsare, 24.
- Dacă se deschide un `nod` care nu există, atunci nu se deschide nimic (12 direcții, 0 departamente).

### 7.14 Scenariul de browser «36. Un șef nu deschide structura»

- Dacă postul `F46` cere `/consola/structura`, `/consola/structura?vedere=arbore` sau cu `nod=dep-30`, atunci poarta de căi nu le lasă și răspunsul este 403, fără textul „arbore-echipa” în corp.

### 7.15 Scenariul de browser «36. Pe telefon (390×844)»

- Dacă arborele se deschide pe telefon, atunci sunt 12 direcții, pagina nu depășește lățimea și elementul liniilor e ascuns.
- Dacă se deschide „Siguranță și medical”, apoi „Securitate”, atunci departamentul stă mai jos și mai în dreapta față de direcție.
- Dacă se deschide o echipă, atunci cardul ei e vizibil în interiorul arborelui, primul om e vizibil, se află între marginile ecranului și pagina nu depășește lățimea.
- Dacă se caută „operator cue sheets”, atunci firul conține „Comenzi spectacol”, pagina nu depășește lățimea și consola n-are erori.

### 7.16 Grupul de teste «pagina `/echipa`» (acces și acțiuni)

- Dacă rolul e „echipă”, atunci poarta lasă `/echipa` și orice dedesubt, plus `/api/graphql` și `/api/qm/ask`; respinge `/control`, `/consola`, `/magazin`, `/artist/...`, `/qr`, `/regie`, `/eu`.
- Dacă rolul e organizator, atunci `/echipa` trece; dacă e client, artist sau post, atunci primește 403.
- Dacă o sarcină de echipă există, atunci clientul, artistul și anonimul primesc NEAUTORIZAT la „preia” și „gata” și starea rămâne „de făcut”; echipa o preia („preluat”), organizatorul o termină („gata”), proprietarul preia; clientul vede lista goală, echipa vede sarcinile.
- Dacă ultima sarcină a unui incident devine „gata”, atunci raportul devine „rezolvat” și se scrie `incident.resolved`.

## 8. Prompt de construcție

> Construiești modulul 13 „Departamente și arborele echipei” al platformei Cue Drop, de la zero, fără cod luat din altă parte. Modulele 01 (poarta, rolurile), 02 (magazia de date și jurnalul), 03 (cadrul, RO/EN, pagina „nu există”), 05 (evenimente), 06 (structura: departamente, posturi, echipe, deciziile), 08 (Event Control: ceas, sursă de cifre, probleme, stoc), 11 (mesaje și predări) și 12 (oameni) există deja; le consumi doar prin ce expun. Urmează fișierele de bază: [../04-date.md](../04-date.md) pentru entități, [../05-roluri-si-acces.md](../05-roluri-si-acces.md) pentru acces, [../03-design.md](../03-design.md) pentru componente. Nu pune cod copiat; descrierea din fișierul de modul este singura sursă.
>
> Pașii, în ordine:
> 1. **Datele (secțiunea 4).** Pregătește citirea departamentelor, posturilor, echipelor, predărilor și a datelor demo din 4.9. Fără structură nouă: totul se citește din magazie.
> 2. **Accesul (DEP-01 la DEP-03, secțiunea 2).** Regula „cine deschide o casă”, poarta de căi (DEP-02) și dreptul „departament” (organizator: toate; post: al lui, plus direcția pentru directori; ceilalți: nu). Departamentul oprit (DEP-03).
> 3. **Aterizarea (DEP-09).** După intrarea ca post, redirecționează în casa departamentului.
> 4. **Citirea casei (5.2.3, DEP-04 la DEP-13, 4.5).** O funcție pură, fără scrieri: oameni, șef, sursă, probleme, cereri, sarcini, buget, stoc, social, lista „azi”; modul „eveniment pregătit” fără cereri/probleme/sarcini/buget/stoc (DEP-07).
> 5. **Cererile (DEP-14 la DEP-23, 5.2.1, 5.2.2).** Cererea este o predare din modulul 11: creează-o și mut-o cu regulile și mesajele exacte din 5.2; cele patru stări (DEP-15); „cine mută” (DEP-18); departament fără șef (DEP-22); matricea de operații (DEP-23); jurnalul (4.10).
> 6. **Pagina casei (secțiunea 3.1 la 3.3).** Antet, nota de eveniment, avertismentul „fără date”, șeful, „Ce ai de făcut azi”, patru cifre, blocul Social, filele (oameni, cereri, probleme, sarcini, buget și stoc, detalii), linkurile „Vezi și”. Toate textele RO și EN, toate `data-testid`-urile, toate stările (gol, încărcare, eroare, telefon, fără drept, oprit, eveniment).
> 7. **Descărcările (4.6, 5.2.4, DEP-28, DEP-29).** Cele șase tabele CSV și ruta lor, cu aceleași drepturi ca pagina.
> 8. **Arborele (3.4, 4.7, DEP-30 la DEP-40).** Domeniul de date (arborele tăiat pe domeniul sesiunii), vederea „Arbore” a paginii de structură cu comutatorul „Listă | Arbore”, căutarea, firul de pâine, tastatura, adresa care ține starea, cardul „Cunoaște echipa”, telefon și laptop.
> 9. **Pagina `/echipa` (3.5, 4.8, DEP-41 la DEP-43).** Lista pe echipe cu „Am preluat” și „Gata”, jurnalul și închiderea incidentului.
> 10. **Textele (DEP-44).** Dicționar RO și EN complet, aceleași locuri de completat, fără linii lungi de pauză, cu diacritice.
>
> Reguli non-negociabile: casa nu scrie nimic (DEP-04); o singură sursă de adevăr pentru cifre (DEP-05); un refuz cere motiv (DEP-20); un post simplu nu mută cereri (DEP-18); fără fotografii și fără date personale în arbore (DEP-32, DEP-40); fără em dash în texte; ș și ț cu virgulă dedesubt; niciun număr inventat (cifrele vin din magazie). Respectă secțiunea 6.3, care câștigă în fața secțiunilor anterioare.
>
> Scrie teste pentru fiecare linie din secțiunea 7, cu datele din 4.9, și consideri modulul gata doar când toate trec.

## 9. Prioritate la demo

**Important.** Modulul arată rolul „echipă” și delegarea (cererea dintre departamente cu motiv obligatoriu și urmă în jurnal) și dă fiecărui om un loc unde vede ce are de făcut azi. Fără el demonstrația stă în picioare (Event Control, structura și oamenii merg), dar povestea „fiecare om are casa lui” nu se vede. Arborele echipei este cea mai vizibilă parte pentru public (organizația desenată, cu oameni).

| Nivel | Ce intră | Ore estimate cu AI |
|---|---|---|
| Minim | Casa departamentului fără file: antet, șef, „Ce ai de făcut azi”, patru cifre, tabelul oamenilor (8 rânduri), aterizarea după intrare, accesul (DEP-01 la DEP-03, DEP-09); fără cereri, fără CSV, fără arbore | 3 |
| Bun | Minim plus: cererile (trimitere, acceptare, făcută, refuz cu motiv, departament fără șef), problemele, sarcinile, bugetul și stocul, fila „Detalii”, evenimentul pregătit, tabelele CSV, pagina `/echipa` | 8 |
| Complet | Bun plus: arborele echipei complet (căutare, tastatură, laptop și telefon, adresa care ține starea, „Cunoaște echipa”, 24 de oameni și „Arată toți”), toate textele RO și EN, toate testele din secțiunea 7 și cele două scenarii de browser | 16 |
