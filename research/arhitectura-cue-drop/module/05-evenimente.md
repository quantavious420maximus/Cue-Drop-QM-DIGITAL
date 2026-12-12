# Modulul 05: Evenimente și linkuri de invitație

Prioritate la demo: **important**. Depinde de: [01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md), [02 Magazia de date și gemenul digital](02-magazie-date.md), [03 Cadrul aplicației](03-cadru-limba-tur.md). Folosește și: [06 Structura evenimentului, harta plată, constructorul de organigramă, registrul deciziilor](06-structura-decizii.md) (catalogul celor cinci șabloane și pagina de structură a evenimentului), [12 Oameni și acces](12-oameni.md) (importul CSV, adăugarea unui om, invitațiile, linkul copiat, starea unui om), [13 Departamente și arborele echipei](13-departamente-echipa.md) (casa departamentului, unde ajunge cel invitat), [14 Acreditări, poarta de acces și oamenii de pe teren](14-acreditari-poarta-teren.md) (acreditarea făcută odată cu invitația), [04 Start, ghid de testare și „Pornește de la zero”](04-start-reset.md) (ștergerea evenimentelor la reset), [23 Lansare cu coadă și anti-fraudă](23-lansare-anti-frauda.md) (vezi nota din secțiunea 1 despre `/lansare`).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md).
Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact, cu varianta în engleză alături (RO | EN). `{nume}` într-un text este un loc rezervat, înlocuit la afișare (de exemplu `{n}` este un număr). Numele cu litere mici și liniuță jos (de exemplu `setup_done_at`, `pe_post`) sunt denumiri de câmpuri sau de stări pe care le alegem noi; nu sunt cod. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. „Evenimentul de demo” este festivalul cu care vine aplicația (structura, oamenii, harta, telemetria, încasările). „Eveniment pregătit” este unul făcut de organizator în acest modul. „Magazia reală” este magazia de date a aplicației ([02](02-magazie-date.md)); „vederea unui eveniment” este magazia așa cum o vede un eveniment pregătit (secțiunea 5.3). Codurile de refuz din acest fișier (de exemplu `name_taken`) sunt identificatori stabili alese de noi; ele apar în adresă (`?e=`) și leagă fiecare refuz de textul lui.

## 1. Scop

Modulul 05 lasă organizatorul sau proprietarul să pregătească, în cinci pași, un al doilea (sau al treilea, al patrulea) eveniment, separat de cel de demo, fără să atingă o singură cifră din demo. Face următoarele:

1. **Lista evenimentelor** (`/consola/evenimente`): evenimentul de demo, mereu primul, și cele cel mult trei evenimente pregătite, fiecare cu perioada, locul, șablonul, o linie de stare („Gata de lucru” sau ce lipsește) și butoane de deschidere și de continuare a asistentului.
2. **Crearea unui eveniment în cinci pași**: (1) detaliile (nume, zile, loc), (2) șablonul de organigramă, (3) oamenii (import CSV sau adăugare de mână), (4) invitațiile (câte un link semnat pentru fiecare om de pe un post, de copiat sau de arătat ca QR), (5) verificarea finală „Gata de lucru”. Primul pas stă pe `/consola/evenimente/nou`; pașii 2 până la 5 stau pe `/consola/evenimente/[id]` cu parametrul `pas`.
3. **Evenimentul activ**: organizatorul și proprietarul aleg în ce eveniment lucrează (demo sau unul pregătit). Alegerea se ține într-un cookie al browserului, nu în magazie. Paginile care știu de mai multe evenimente (Oameni, Acreditări, Evenimente, casa unui departament) citesc evenimentul ales; toate celelalte pagini ale consolei arată doar evenimentul de demo și o spun pe față.
4. **Linkurile de invitație ale unui eveniment pregătit**: fiecare link poartă prefixul evenimentului în identificator (de exemplu `ev1-link-0004`), așa încât se știe din identificator cărui eveniment aparține. Linkul se deschide pe `/intra/<jeton>` (poarta din [01](01-poarta-roluri-qr.md)); prima intrare face omul „activ” în eveniment, iar cel intrat ajunge în casa departamentului lui din eveniment sau pe pagina lui de pe telefon `/eu/eveniment`.
5. **Izolarea**: un eveniment pregătit are structura (din șablon), oamenii, invitațiile și linkurile lui. Evenimentul de demo rămâne identic octet cu octet după un parcurs întreg al asistentului.
6. **„Gata de lucru”**: o listă a ceea ce lipsește (posturi goale, oameni care n-au intrat, departamente fără șef), cu cifre și un export CSV al tuturor rândurilor.
7. **Date de probă pentru pasul cu oamenii**: un CSV de exemplu cu șefii departamentelor evenimentului și un rând greșit intenționat, ca previzualizarea să arate cum se refuză un rând.

### Non-scopuri

- Evenimentul pregătit nu se deschide publicului: singura lui stare este „În pregătire”. „Termină pregătirea” doar notează că cei cinci pași au fost parcurși.
- Nu se trimite nicio invitație: niciun e-mail, SMS sau apel. Invitația este un link semnat pe care organizatorul îl copiază sau îl arată ca QR.
- Un eveniment pregătit nu are hartă, telemetrie, încasări, cereri, probleme, sarcini, buget sau stoc. Paginile care le arată spun că sunt ale evenimentului de demo (secțiunea 3.12).
- Nu se copiază structura: evenimentul ține doar identificatorul șablonului și lista schimbărilor făcute peste el. Pagina de structură `/consola/evenimente/[id]/structura` (redenumire, ștergere, adăugare de post, cu previzualizare și anulare) este specificată în [06](06-structura-decizii.md), nu aici; acest modul doar leagă la ea.
- Nu se șterge și nu se redenumește un eveniment pregătit după ce a fost făcut în afara pasului 1 (detaliile se pot schimba, evenimentul nu se șterge). Singurul mod de a-l elimina este „Pornește de la zero” ([04](04-start-reset.md)).
- Nu se importă oameni din alt eveniment și nu se copiază oameni din demo în evenimentul pregătit.
- `/lansare` și `/consola/lansare` nu aparțin acestui modul: sunt lansarea unei vânzări de bilete cu sală de așteptare (publicare, coadă, anti-fraudă) și sunt specificate în [23 Lansare cu coadă și anti-fraudă](23-lansare-anti-frauda.md). Crearea unui eveniment nu trece prin ele.

## 2. Cine îl folosește

Matricea completă a accesului este în [../05-roluri-si-acces.md](../05-roluri-si-acces.md). Aici, doar ce ține de evenimente.

| Rol | Acces | Ce vede și ce face | Limite |
|---|---|---|---|
| Proprietar | `/consola/evenimente`, `/consola/evenimente/nou`, `/consola/evenimente/[id]`, exportul „Gata de lucru”, comutarea evenimentului activ | Tot: face evenimente, schimbă detalii și șablon, adaugă oameni, face invitații, încheie pregătirea. În jurnal apare ca „proprietar”. | La fel ca organizatorul. |
| Organizator | La fel ca proprietarul | La fel. În jurnal apare ca „organizator”. | Nu poate deschide `/start` sau magazinul (regula generală a rolurilor). |
| Post (șef de departament, director, execuție) | Nu deschide paginile de evenimente: poarta răspunde 403 la `/consola/evenimente` (scenariul de browser 14). Dacă a intrat printr-un link de eveniment, vede `/eu/eveniment` și casa departamentului lui din eveniment. | Doar locul lui în evenimentul în care a fost invitat. | Evenimentul îi vine din link, niciodată din cookie sau dintr-un argument (EVN-13). Nu poate comuta evenimentul. |
| Client, artist, echipă, marketing | Nu deschid nicio pagină a acestui modul | Nimic | Cookie-ul de eveniment nu are niciun efect la ei: citesc evenimentul de demo (EVN-14). |
| Fără sesiune | Este trimis la poartă cu parolă ([01](01-poarta-roluri-qr.md)) | Nimic | |

Regulă: orice sesiune care a trecut de poartă dar nu este proprietar sau organizator primește „nu există” (404) pe paginile `/consola/evenimente...`; nicio acțiune de scriere nu se execută pentru ea (refuzul este `not_allowed`: „Doar organizatorul și proprietarul pregătesc evenimente.”).

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (9), capturate din aplicația de referință:

- [/consola/evenimente · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=19-2) · 1440x900 · pagina 02 Oameni și acces
- [/consola/evenimente/nou · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=20-2) · 1440x900 · pagina 02 Oameni și acces
- [/consola/evenimente (două evenimente) · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=203-2) · 1440x900 · pagina 02 Oameni și acces
- [/consola/evenimente/[id] pas 2 · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=198-2) · 1440x1020 · pagina 02 Oameni și acces
- [/consola/evenimente/[id] pas 3 · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=199-2) · 1440x1077 · pagina 02 Oameni și acces
- [/consola/evenimente/[id] pas 4 · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=200-2) · 1440x1077 · pagina 02 Oameni și acces
- [/consola/evenimente/[id] pas 5 · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=201-2) · 1440x1077 · pagina 02 Oameni și acces
- [/consola/evenimente/[id] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=197-2) · 1440x900 · pagina 02 Oameni și acces
- [/consola/evenimente/[id]/structura · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=202-2) · 1440x900 · pagina 02 Oameni și acces
<!-- figma-end -->

Convenții valabile pe toate ecranele din acest modul:

- Datele se arată în limba aleasă (RO sau EN), cu luna scrisă în litere (de exemplu „10 decembrie 2026” | „10 December 2026”), în fusul orar Europe/Bucharest; ora, unde apare, are 24 de ore („14:05”).
- Perioada unui eveniment se scrie „{from} până la {to}” | „{from} to {to}”; dacă ziua de început și cea de sfârșit coincid, se scrie doar ziua: „{day}”.
- Mesajele de refuz apar într-un chenar de avertizare roșu (ton „scarlet”, `role="alert"`), unul sub altul, în ordinea codurilor din adresă.
- Pagina nu cere scripturi ca să meargă: formularele sunt formulare obișnuite cu acțiune pe server, iar butoanele de comutare sunt formulare cu un buton. Refuzul întoarce în adresă `?e=<coduri separate prin virgulă>` și, la pasul 1, ce s-a scris.
- Telefon (sub 768 px): coloanele se așază una sub alta (cardurile de șabloane, cele două coloane de la pasul 3 sub 1024 px), tabelele trec în celule cu etichetă, nimic nu depășește lățimea (pentru `/eu/eveniment` este un criteriu verificat la 390 px).
- Încărcare: paginile `/consola/evenimente`, `/consola/evenimente/nou` și `/consola/evenimente/[id]` arată schelet de pagină până vin datele; `/eu/eveniment` arată pagină goală până vin datele.

### 3.0 Unde apare modulul în aplicație

| Loc | Text RO \| EN | Ce face |
|---|---|---|
| Meniul consolei, intrarea „Evenimente” | „Evenimente” \| „Events” | Duce la `/consola/evenimente`. Apare doar pentru proprietar și organizator. |
| Blocul de eveniment din meniul lateral | Numele evenimentului activ (pentru demo: numele locului pe care e așezată harta, înainte de primul „ · ”); sub el, pentru un eveniment pregătit: „Eveniment în pregătire” \| „Event in preparation”, pentru demo: restul locului sau, dacă nu există, textul de date de test al antetului | Pentru proprietar și organizator, blocul este link spre `/consola/evenimente`; pentru oricine altcineva nu este link. |
| Bara evenimentului (sus, deasupra paginii) | Vezi 3.12 | Anunță evenimentul pregătit în care lucrezi. |
| Pagina „doar demo” | Vezi 3.12 | Înlocuiește paginile care țin datele de demo cât timp un eveniment pregătit este activ. |

### 3.1 `/consola/evenimente` (lista evenimentelor)

Scop: să vezi toate evenimentele, să alegi în care lucrezi și să continui asistentul unui eveniment pregătit. Titlul paginii (fila browserului): „Evenimente” \| „Events”.

De sus în jos:

1. **Antetul paginii.** Titlu: „Evenimente” \| „Events”. Sub titlu, o frază de deschidere: „Evenimentul de demo e cel activ de la început. Aici pregătești unul nou, în cinci pași, fără să-l atingi pe cel de demo.” \| „The demo event is the active one from the start. Here you prepare a new one in five steps, without touching the demo event.” Prima propoziție (până la primul „. ”) stă la vedere; restul stă pliat sub eticheta „Despre această pagină” \| „About this page”.
2. **Butonul „Eveniment nou”** \| „New event” (dreapta antetului, `data-testid="event-new"`): link spre `/consola/evenimente/nou`. Apare doar când există mai puțin de trei evenimente pregătite. Când sunt trei, butonul nu se desenează.
3. **Nota de limită** (doar la trei evenimente): chenar neutru cu „Ai deja trei evenimente în pregătire. Nu mai încape altul în această versiune.” \| „You already have three events in preparation. This version has no room for another.”
4. **Panoul „Evenimentele tale”** \| „Your events”, cu un card pentru demo și apoi câte un card pentru fiecare eveniment pregătit, în ordinea creării (cel mai vechi primul; la aceeași clipă, după identificator).
5. **Linia „Vezi și”** \| „See also” la sfârșit: trei trimiteri către paginile Oameni, Acreditări și Structură, fiecare apărând doar dacă sesiunea o poate vedea.

**Cardul evenimentului de demo** (`data-testid="event-card"`, `data-id="demo"`, `data-active="true"` când demo este activ, altfel `"false"`):

| Element | Text RO \| EN | Detalii |
|---|---|---|
| Titlu | „Evenimentul de demo” \| „The demo event” | |
| Insignă (doar când demo e activ) | „Activ acum” \| „Active now” | ton de accent |
| Descriere | „Festivalul cu care vine aplicația: harta, telemetria, încasările, turul și toate paginile consolei se bazează pe el. Rămâne cel implicit.” \| „The festival the app ships with: the map, the telemetry, the revenue, the tour and every page of the console rest on it. It stays the default.” | Prima propoziție la vedere, restul pliat sub eticheta „Detalii” \| „Details”. |
| Buton (doar când demo NU e activ) | „Deschide evenimentul de demo” \| „Open the demo event” (`data-testid="open-demo"`) | Formular care comută la demo și duce la `/consola/evenimente`. |

**Cardul unui eveniment pregătit** (`data-testid="event-card"`, `data-id="<id>"` de forma `ev1`, `data-active="true"` dacă este cel activ):

| Element | Text RO \| EN | Detalii |
|---|---|---|
| Titlu | numele evenimentului | |
| Insignă | „În pregătire” \| „In preparation” | ton de avertizare, mereu prezentă |
| Insignă (doar dacă e activ) | „Activ acum” \| „Active now” | ton de accent |
| Perioada și locul | „{from} până la {to} · {venue}” (sau „{day} · {venue}”) | |
| Șablonul | „Șablon: {name}” \| „Template: {name}” unde `{name}` este numele șablonului (secțiunea 4.4); dacă nu e ales: „Șablonul nu e ales încă” \| „No template chosen yet” | |
| Linia de stare (`data-testid="event-summary"`) | Dacă evenimentul nu are posturi: „Fără structură încă” \| „No structure yet”. Dacă e „gata de lucru”: „Gata de lucru” \| „Ready to work”. Altfel: „{empty} posturi goale · {waiting} oameni care n-au intrat · {heads} departamente fără șef” \| „{empty} empty posts · {waiting} people who have not entered · {heads} departments without a head” | Cifrele vin din „Gata de lucru” al evenimentului (secțiunea 5.5). |
| Butonul „Deschide evenimentul” \| „Open the event” | Dacă evenimentul e deja activ: link (`data-testid="event-details-link"`) spre `/consola/evenimente/<id>`. Dacă nu: formular de comutare (`data-testid="open-event"`) care face evenimentul activ și duce la `/consola/evenimente/<id>`. | Este butonul principal (plin) dacă pregătirea e încheiată (`setup_done_at` nu e gol), altfel secundar (contur). |
| Butonul „Continuă asistentul” \| „Continue the wizard” | Link spre `/consola/evenimente/<id>?pas=5` dacă pregătirea e încheiată, altfel spre pasul la care a ajuns evenimentul (regula EVN-09). | Principal dacă pregătirea NU e încheiată, secundar altfel. |

Starea „gol”: lista nu este niciodată goală, pentru că cardul de demo e mereu acolo; fără evenimente pregătite se vede doar acel card și butonul „Eveniment nou”.
Fără drept: sesiune care nu e proprietar sau organizator, 404.
Eroare: dacă o comutare a fost cerută pentru un eveniment care nu mai există, acțiunea întoarce pe această pagină cu `?e=event_not_found`; pagina nu desenează niciun mesaj pentru el (vezi întrebările deschise).

### 3.2 `/consola/evenimente/nou` (pasul 1, evenimentul nou)

Scop: primul pas din cinci, făcut înainte să existe evenimentul. Titlul filei: „Eveniment nou” \| „New event”.

1. Antet: titlu „Eveniment nou” \| „New event”; subtitlu „Primul pas din cinci: numele, datele și locul. Restul vine după.” \| „Step one of five: the name, the dates and the place. The rest comes after.”
2. Un card lat de cel mult 42 rem (`data-testid="step-panel-1"`, atribut de tur `data-tour="newevent"`, folosit de turul ghidat, vezi [03](03-cadru-limba-tur.md)):
   - Etichetă mică: „Pasul 1 din 5” \| „Step 1 of 5”.
   - Titlu de secțiune: „Evenimentul” \| „The event”.
   - Text: „Numele, zilele și locul. Evenimentul pornește în pregătire, gol, separat de cel de demo.” \| „The name, the days and the place. The event starts in preparation, empty, apart from the demo event.”
   - Formularul pasului 1 (secțiunea 3.4, fără câmpul ascuns de identificator), cu butonul „Creează evenimentul și continuă” \| „Create the event and continue”.
3. Dacă sunt deja trei evenimente, în chenarul de erori apare și „Ai deja trei evenimente în pregătire.” \| „You already have three events in preparation.” (adăugat de pagină chiar dacă adresa nu poartă nicio eroare); la trimitere, creația este refuzată cu `limit_events`.
4. Ce s-a scris înainte de un refuz revine în câmpuri (nume, început, sfârșit, loc), citit din adresă.
5. La succes: evenimentul este creat, este făcut activ (cookie) și browserul merge la `/consola/evenimente/<id>?pas=2`.

Fără drept: 404.

### 3.3 `/consola/evenimente/[id]` (cadrul comun al paginii evenimentului)

Titlul filei: „Eveniment” \| „Event”. Identificator necunoscut: 404. Fără drept: 404.

De sus în jos:

1. **Antet.** Firimitură deasupra titlului: link „Evenimente” \| „Events” spre lista. Titlu: numele evenimentului. Subtitlu: „{perioada} · {locul}”. În dreapta: insigna „În pregătire” \| „In preparation” (`data-testid="event-status"`, ton de avertizare); apoi, dacă evenimentul e cel activ, insigna „Activ acum” \| „Active now”; dacă nu, butonul „Deschide evenimentul” \| „Open the event” (`data-testid="event-open"`, formular de comutare spre `/consola/evenimente/<id>`; principal dacă pregătirea e încheiată, altfel secundar).
2. **Bara de pași** (`data-testid="stepper"`, navigație cu eticheta „Pașii asistentului” \| „Wizard steps”): o listă de cinci elemente, fiecare cu numărul pasului (etichetă mică) urmat de numele lui: „Eveniment” \| „Event”, „Șablon” \| „Template”, „Oameni” \| „People”, „Invitații” \| „Invitations”, „Verificare” \| „Check”. Pașii 1 și 2 sunt mereu link-uri; pașii 3, 4 și 5 sunt link-uri doar când evenimentul are șablon, altfel sunt text șters (`aria-disabled="true"`). Link-ul pasului n are `data-testid="step-n"` și duce la `/consola/evenimente/<id>?pas=n`; pasul curent are `aria-current="step"`.
3. **Corpul** depinde de parametrul `pas` din adresă:
   - `pas` este 1, 2, 3, 4 sau 5: panoul pasului respectiv (3.4 până la 3.8).
   - `pas` este 3, 4 sau 5 dar evenimentul nu are șablon: se arată pasul 2, iar chenarul de erori conține întâi „Alege mai întâi șablonul de organigramă.” \| „Choose the org chart template first.” (cod `no_template`), apoi eventualele alte coduri din adresă.
   - `pas` lipsește sau are orice altă valoare (0, 6, un text): pagina de pornire a evenimentului (3.9). Niciun pas nu e marcat curent.

### 3.4 Pasul 1: detaliile (pe `/consola/evenimente/[id]?pas=1`)

Card (`data-testid="step-panel-1"`): etichetă „Pasul 1 din 5” \| „Step 1 of 5”; titlu „Evenimentul” \| „The event”; text „Numele, zilele și locul. Evenimentul pornește în pregătire, gol, separat de cel de demo.” \| „The name, the days and the place. The event starts in preparation, empty, apart from the demo event.”; apoi formularul (același și pe `/consola/evenimente/nou`, `data-testid="event-details-form"`, fără validare a browserului, pentru ca refuzurile să vină de la server):

| Element | Text RO \| EN | Tip și limite | Detalii |
|---|---|---|---|
| Chenar de erori (`data-testid="event-errors"`) | lista mesajelor de refuz (3.4.1) | apare doar dacă există coduri | ton roșu, `role="alert"`, o listă cu un mesaj pe rând |
| Câmp „Nume” \| „Name” | | text, cel mult 80 de caractere în câmp, fără completare automată | valoarea inițială: numele evenimentului (sau ce s-a scris înainte de un refuz) |
| Câmp „Începe la” \| „Starts on” | | dată (selector de zi) | |
| Câmp „Se termină la” \| „Ends on” | | dată | legat de textul de ajutor de mai jos |
| Text de ajutor | „Lasă gol pentru un eveniment de o zi.” \| „Leave empty for a one-day event.” | | sub cele două date, pe tot rândul |
| Câmp „Loc” \| „Place” | | text, cel mult 80 de caractere | |
| Buton (`data-testid="event-details-submit"`) | pe `/consola/evenimente/nou`: „Creează evenimentul și continuă” \| „Create the event and continue”; pe pasul 1 al unui eveniment existent: „Salvează și continuă” \| „Save and continue” | trimite formularul | la succes duce la `?pas=2` |

Pe un eveniment existent formularul poartă și un câmp ascuns cu identificatorul. Cele două date stau pe un rând pe ecrane de peste 640 px și una sub alta sub această lățime.

#### 3.4.1 Mesajele de refuz ale detaliilor și ale pașilor (RO \| EN)

| Cod | Text RO | Text EN |
|---|---|---|
| `not_allowed` | „Doar organizatorul și proprietarul pregătesc evenimente.” | „Only the organiser and the owner prepare events.” |
| `name_missing` | „Scrie numele evenimentului.” | „Write the name of the event.” |
| `name_short` | „Numele e prea scurt: cel puțin 3 caractere.” | „The name is too short: at least 3 characters.” |
| `name_long` | „Numele e prea lung: cel mult 80 de caractere.” | „The name is too long: at most 80 characters.” |
| `name_taken` | „Ai deja un eveniment cu acest nume.” | „You already have an event with this name.” |
| `date_bad` | „Data nu e bună. Alege o zi din calendar.” | „The date is not right. Pick a day from the calendar.” |
| `end_before_start` | „Sfârșitul e înaintea începutului.” | „The end is before the start.” |
| `start_past` | „Evenimentul nu poate începe în trecut.” | „The event cannot start in the past.” |
| `too_long` | „Un eveniment ține cel mult 14 zile.” | „An event runs at most 14 days.” |
| `venue_missing` | „Scrie locul evenimentului.” | „Write the place of the event.” |
| `venue_long` | „Locul e prea lung: cel mult 80 de caractere.” | „The place is too long: at most 80 characters.” |
| `limit_events` | „Ai deja trei evenimente în pregătire.” | „You already have three events in preparation.” |
| `event_not_found` | „Evenimentul nu există.” | „The event does not exist.” |
| `unknown_template` | „Șablonul nu există.” | „The template does not exist.” |
| `template_locked` | „Sunt oameni pe posturi: schimbarea șablonului ar rupe legăturile. Scoate-i de pe posturi sau fă alt eveniment.” | „There are people on posts: changing the template would break the links. Take them off their posts or make another event.” |
| `no_template` | „Alege mai întâi șablonul de organigramă.” | „Choose the org chart template first.” |
| orice alt cod | „Nu s-a putut face. Încearcă din nou.” | „It could not be done. Try again.” |

Propozițiile scurte pe care domeniul le întoarce (fără partea cu „cel puțin 3 caractere”) sunt aceleași în română și nu apar pe ecran; pe ecran se arată mereu textele din tabel.

### 3.5 Pasul 2: șablonul (`?pas=2`)

Card (`data-testid="step-panel-2"`): „Pasul 2 din 5” \| „Step 2 of 5”; titlu „Șablonul de organigramă” \| „The org chart template”; text „Structura pornește dintr-un șablon al constructorului. Toate posturile încep goale: oamenii din organigrama de demo nu trec în evenimentul nou.” \| „The structure starts from a template of the builder. Every post starts empty: the people of the demo org chart do not carry over to the new event.”

De sus în jos:

1. Chenar de erori roșu (`data-testid="event-errors"`) când adresa poartă coduri sau când s-a cerut un pas peste 2 fără șablon (3.3).
2. Dacă există cel puțin un om pe post (nerevocat): chenar de avertizare „Sunt deja oameni pe posturi, așa că șablonul nu se mai schimbă: posturile s-ar schimba sub ei.” \| „People already stand on posts, so the template can no longer change: the posts would change under them.”
3. Un formular cu cinci carduri (`data-testid="template-<id>"` pentru fiecare id din 4.4), pe două coloane de la 768 px în sus, una sub alta mai jos. Fiecare card este o etichetă cu: un buton radio (obligatoriu; dezactivat pentru toate șabloanele în afară de cel ales când există oameni pe posturi; bifat pentru șablonul curent), numele șablonului (titlu), insigna „Ales” \| „Chosen” (doar pe cel curent), descrierea șablonului și o linie de cifre „{departments} departamente · {posts} posturi · {places} locuri de lucru” \| „{departments} departments · {posts} posts · {places} work places”. Numele, descrierile și cifrele sunt în 4.4.
4. Butonul „Folosește șablonul și continuă” \| „Use this template and continue” (`data-testid="template-submit"`). Trimite identificatorul evenimentului și al șablonului ales. La succes: `?pas=3`.

### 3.6 Pasul 3: oamenii (`?pas=3`, doar cu șablon)

Card (`data-testid="step-panel-3"`): „Pasul 3 din 5” \| „Step 3 of 5”; titlu „Oamenii” \| „The people”; text „Adu oamenii dintr-un CSV sau adaugă-i de mână. Previzualizarea arată fiecare rând și de ce e refuzat; nu se scrie nimic până nu confirmi.” \| „Bring people in from a CSV or add them by hand. The preview shows every row and why it is refused; nothing is written until you confirm.”

1. Rând de numărare (`data-testid="people-count"`): dacă nu e niciun om „Nu ai adăugat încă pe nimeni.” \| „Nobody added yet.”, altfel „{people} oameni adăugați, {onpost} pe un post.” \| „{people} people added, {onpost} on a post.” (`people` = toți oamenii din eveniment; `onpost` = cei cu post și fără acces retras).
2. Două coloane (una sub alta sub 1024 px):
   - Stânga: titlu „Import CSV” \| „CSV import” și panoul de import din [12](12-oameni.md), pornit pe evenimentul acesta (`eventId` = identificatorul lui) și cu exemplul din 5.6 pus la butonul „Pune un exemplu” \| „Insert an example”. Butoanele și mesajele panoului („Previzualizează”, „Confirmă importul ({n})”, „{add} de adăugat, {skip} de sărit. Nimic nu e scris încă.” etc.) sunt cele din modulul 12; scrierea merge în evenimentul acesta, niciodată în demo.
   - Dreapta: titlu „Adaugă un om” \| „Add a person” și formularul de adăugare din [12](12-oameni.md), pe evenimentul acesta, cu lista de sugestii de posturi libere (mai jos).
3. O listă de sugestii (identificator `ev-free-posts`, element „datalist”) cu posturile libere ale evenimentului: pentru fiecare, valoarea este codul postului, iar textul „{titlu}, {punct de lucru}”.
4. Rând de butoane: „Deschide lista completă a oamenilor evenimentului” \| „Open the full list of the event's people” (`data-testid="open-people"`, secundar; formular de comutare care face evenimentul activ și duce la `/consola/oameni`), apoi „Mai departe” \| „Next” (`data-testid="to-step-4"`, link spre `?pas=4`).

### 3.7 Pasul 4: invitațiile (`?pas=4`, doar cu șablon)

Card (`data-testid="step-panel-4"`): „Pasul 4 din 5” \| „Step 4 of 5”; titlu „Invitațiile” \| „The invitations”; text „O invitație e un link semnat spre postul omului, de copiat sau de arătat ca QR. Nu se trimite niciun e-mail sau SMS.” \| „An invitation is a signed link to the person's post, to copy or show as a QR code. No e-mail or SMS is sent.”

De sus în jos:

1. Chenar de erori roșu cu mesajele din adresă (3.4.1; pentru `why`, vezi 3.7.1).
2. Chenar de rezultat (`data-testid="invite-result"`, `role="status"`), doar dacă adresa poartă `sent`: „Invitații făcute: {sent}. Refuzate: {refused}.” \| „Invitations made: {sent}. Refused: {refused}.” Tonul este „ok” (verde) dacă `refused` este 0, altfel „warn” (galben). Dacă adresa poartă `why`, se adaugă „Motiv: {why}” \| „Reason: {why}”, unde `{why}` este mesajul codului din registrul oamenilor (3.7.1).
3. Rând de stare: „{n} oameni sunt pe un post fără invitație.” \| „{n} people are on a post without an invitation.” dacă `n` > 0, altfel „Nimeni nu așteaptă o invitație.” \| „Nobody is waiting for an invitation.” (`n` = oameni nerevocați, cu post, fără o invitație deschisă; invitația deschisă este una neoprită și neexpirată).
4. Formularul de invitare în bloc: câmp „Valabilă” \| „Valid for” (listă de alegere cu „24 de ore” \| „24 hours”, valoare 24, implicit, și „48 de ore” \| „48 hours”, valoare 48) și butonul „Invită pe toți cei de pe post fără invitație” \| „Invite everyone on a post without an invitation” (`data-testid="invite-all"`).
5. Dacă nu există nicio invitație: „Nicio invitație încă.” \| „No invitation yet.” (`data-testid="invitations-empty"`). Altfel: textul „Prima intrare prin link face omul „activ” și schimbă lista „Gata de lucru”.” \| „The first entry through a link makes the person "active" and changes the "Ready to work" list.” și tabelul de invitații (`data-testid="invitations-table"`, etichetă „Invitațiile” \| „The invitations”), sortat cu cea mai recent făcută invitație prima (după data facerii descrescător, apoi după identificatorul invitației descrescător). Rândul poartă `data-state` cu starea invitației (`trimisa`, `acceptata`, `expirata`, `revocata`). Coloanele:

| Coloană RO \| EN | Conținut |
|---|---|
| „Persoană” \| „Person” | numele omului |
| „Post” \| „Post” | titlul postului, iar dedesubt codul postului |
| „Expiră” \| „Expires” | data și ora expirării, „{zi}, {ora}” |
| „Stare” \| „Status” | insignă: „Trimisă” \| „Sent” (galben), „Acceptată” \| „Accepted” (verde), „Expirată” \| „Expired” (neutru), „Oprită” \| „Stopped” (roșu); dacă omul a intrat, dedesubt „a intrat {time}” \| „came in {time}” |
| „Link” \| „Link” | doar pentru invitațiile deschise: butonul „Copiază linkul” \| „Copy the link” (devine „Copiat” \| „Copied” după copiere; `data-testid="copy-invite-link"`, atribut `data-path` cu calea `/intra/<jeton>`; dacă browserul refuză clipboardul, apare un câmp doar de citire cu adresa întreagă, selectat la focalizare), linkul „Deschide linkul” \| „Open the link” (`data-testid="open-invite-link"`, se deschide în filă nouă, `rel="noreferrer"`) și, pentru primele 12 invitații deschise din pagină, o secțiune pliată „Cod QR” \| „QR code” care conține codul QR desenat (eticheta „Cod QR pentru invitația lui {name}” \| „QR code for the invitation of {name}”, lățime cel mult 12 rem, fundal alb) |

6. Rând de butoane: link „Înapoi” \| „Back” spre `?pas=3`, butonul „Mai departe” \| „Next” (`data-testid="to-step-5"`) spre `?pas=5`.

Fără secretul de semnare configurat ([01](01-poarta-roluri-qr.md)), tabelul se desenează dar coloana „Link” rămâne goală.

#### 3.7.1 Motivele refuzului unei invitații (registrul oamenilor, RO \| EN)

Pentru `why` se arată textul codului. Codurile care pot veni de la invitarea în bloc: `no_post`, `already_invited`, `already_active`, `bad_expiry`, `too_many_links`, `limit_invitations`, `person_revoked`, `person_not_found`, `post_out_of_scope`. Textele (din [12](12-oameni.md)):

| Cod | RO | EN |
|---|---|---|
| `no_post` | „Persoana nu are post.” | „The person has no post.” |
| `already_invited` | „Persoana are deja o invitație în curs. Oprește-o înainte de una nouă.” | „The person already has an invitation out. Stop it before making a new one.” |
| `already_active` | „Persoana a intrat deja prin invitație.” | „The person already came in through an invitation.” |
| `bad_expiry` | „Expirarea nu e bună.” | „The expiry is not valid.” |
| `too_many_links` | „Sunt prea multe linkuri active. Oprește câteva și încearcă din nou.” | „Too many links are active. Stop a few and try again.” |
| `limit_invitations` | „Istoricul de invitații e plin.” | „The invitation history is full.” |
| `person_revoked` | „Persoana are accesul retras.” | „The person has no access any more.” |
| `person_not_found` | „Persoana nu există sau nu e în raza ta.” | „The person does not exist or is out of your reach.” |
| `post_out_of_scope` | „Postul e în afara razei tale.” | „The post is outside your reach.” |
| orice alt cod | „Nu s-a putut. Încearcă din nou.” | „That did not work. Try again.” |

### 3.8 Pasul 5: verificarea (`?pas=5`, doar cu șablon)

Card (`data-testid="step-panel-5"`): „Pasul 5 din 5” \| „Step 5 of 5”; titlu „Verificarea finală” \| „The final check”; text „Ce lipsește înainte ca evenimentul să poată lucra. Lista se schimbă pe măsură ce oamenii intră prin invitații.” \| „What is missing before the event can work. The list changes as people come in through their invitations.”

De sus în jos: chenar de erori roșu (dacă sunt coduri în adresă); lista de detalii a evenimentului (3.8.1); panoul „Gata de lucru” (3.10); apoi, dacă pregătirea nu e încheiată, butonul „Termină pregătirea” \| „Finish the preparation” (`data-testid="finish"`, formular cu identificatorul evenimentului), iar dacă e încheiată, un chenar verde (`data-testid="setup-done"`) „Pregătirea a fost încheiată pe {when}. Evenimentul rămâne în pregătire.” \| „The preparation was finished on {when}. The event stays in preparation.” unde `{when}` este „{zi}, {ora}” a lui `setup_done_at`. Succesul duce la `/consola/evenimente/<id>` (pagina de pornire).

#### 3.8.1 Lista de detalii (folosită și pe pagina de pornire)

Listă de definiții cu patru rânduri: „Nume” \| „Name” → numele; „Începe la / Se termină la” \| „Starts on / Ends on” → perioada în cuvinte; „Loc” \| „Place” → locul; „Șablon” \| „Template” → numele șablonului sau „Șablonul nu e ales încă” \| „No template chosen yet”.

### 3.9 Pagina de pornire a evenimentului (fără `pas`)

Card (`data-testid="event-home"`): lista de detalii (3.8.1); apoi, pe un rând:

| Element | Text RO \| EN | Acțiune |
|---|---|---|
| Buton principal (`data-testid="wizard-link"`) | dacă pregătirea e încheiată: „Asistentul” \| „The wizard”; altfel „Continuă asistentul” \| „Continue the wizard” | link spre `?pas=5` (încheiată) sau spre pasul atins (regula EVN-09) |
| Buton secundar | „Schimbă detaliile” \| „Change the details” | link spre `?pas=1` |
| Secțiune pliată (doar cu șablon, `data-testid="home-more"`), titlu „Structură, oameni, acreditări” \| „Structure, people, accreditations” | | conține trei acțiuni |
| Link „Structura evenimentului” \| „Event structure” (`data-testid="home-structure"`) | | duce la `/consola/evenimente/<id>/structura` ([06](06-structura-decizii.md)) |
| Buton secundar „Deschide Oameni pentru acest eveniment” \| „Open People for this event” (`data-testid="home-people"`) | | formular de comutare, apoi `/consola/oameni` |
| Buton secundar „Deschide Acreditările” \| „Open the accreditations” | | formular de comutare, apoi `/consola/acreditari` |

Sub card, secțiunea „Gata de lucru” \| „Ready to work” (titlu de secțiune, `aria-labelledby` pe identificatorul `gata`) cu panoul din 3.10.

### 3.10 Panoul „Gata de lucru” (pe pasul 5 și pe pagina de pornire)

Fără șablon (nu se întâmplă pe pasul 5, dar da pe pagina de pornire): doar un chenar de avertizare „Alege un șablon, ca să existe posturi de verificat.” \| „Choose a template, so there are posts to check.”

Cu șablon, un bloc (`data-testid="readiness"`, `data-ready="true"` sau `"false"`, `data-complete="true"` sau `"false"`):

1. **Verdictul** (`data-testid="readiness-verdict"`, `role="status"`): chenar verde dacă evenimentul e „gata de lucru”, galben altfel. Text: gata: „Gata de lucru: fiecare departament are șef, nimeni nu mai așteaptă să intre.” \| „Ready to work: every department has a head, nobody is still waiting to come in.”; negata: „Încă nu e gata de lucru.” \| „Not ready to work yet.” Dacă e și „complet”, după un spațiu: „Complet: nicio funcție nu mai e goală.” \| „Complete: no post is left empty.”
2. **Patru cifre** (rând de cifre; eticheta, valoarea mare, explicația la trecerea cu mouse-ul sau la focalizare):

| Etichetă RO \| EN | Valoare | Explicație RO \| EN |
|---|---|---|
| „Posturi” \| „Posts” | numărul total de posturi ale structurii | „{n} goale” \| „{n} empty” |
| „Oameni” \| „People” | numărul de oameni nerevocați | „{n} au intrat” \| „{n} have entered” |
| „N-au intrat” \| „Not in yet” | numărul celor care n-au intrat | „încă așteaptă” \| „still waiting” |
| „Fără șef” \| „No head” | numărul departamentelor fără șef | „departamente” \| „departments” |

3. **Trei secțiuni în file** (bară de file cu eticheta „Gata de lucru” \| „Ready to work”; fiecare filă arată, dacă numărul ei nu e zero, numărul alături; o singură filă e vizibilă; prima este deschisă; o adresă cu `#gata-sefi`, `#gata-intrat` sau `#gata-goale` deschide fila respectivă; toate panourile rămân montate). Ordinea filelor: „Departamente fără șef” \| „Departments without a head” (`data-testid="tab-gata-sefi"`), „Cine nu a intrat încă” \| „Who has not entered yet” (`tab-gata-intrat`), „Posturi goale” \| „Empty posts” (`tab-gata-goale`).

**Fila „Departamente fără șef”** (`data-testid="ready-heads"`): titlu cu o insignă cu numărul (verde la 0, galben altfel). La zero: „Fiecare departament are șef.” \| „Every department has a head.” Altfel un tabel cu primele 12 departamente (în ordinea codului): „{cod} · {nume}” și, alături, „postul de șef e gol ({codul postului})” \| „the head post is empty ({post code})” sau, dacă departamentul n-are deloc post de șef, „nu are post de șef” \| „has no head post”. Peste 12: o secțiune pliată (`data-testid="ready-heads-rest"`) cu titlul „Încă {n} departamente fără șef” \| „{n} more departments without a head”, care conține restul rândurilor la fel.

**Fila „Cine nu a intrat încă”** (`data-testid="ready-waiting"`, insignă cu număr): la zero „Nimeni nu așteaptă.” \| „Nobody is waiting.” Altfel un tabel cu coloanele „Nume” \| „Name”, „Post” \| „Post”, „Stare” \| „Status”; rândul poartă `data-state` cu `fara_post`, `pe_post` sau `invitat`; celula postului arată titlul și dedesubt codul postului, sau „fără” \| „none” dacă omul n-are post; starea în cuvinte: `fara_post` „fără post” \| „no post”, `pe_post` „pe post, fără invitație în curs” \| „on a post, no invitation in course”, `invitat` „invitat, încă nu a intrat” \| „invited, not in yet”. Se arată cel mult 200 de rânduri.

**Fila „Posturi goale”** (`data-testid="ready-empty"`, insignă cu număr): la zero „Niciun post gol.” \| „No empty post.” Altfel: textul „Cele mai goale departamente” \| „The emptiest departments”, un tabel cu primele 12 departamente cu cel puțin un post gol („{cod} · {nume}” și „{empty} din {total}” \| „{empty} of {total}”), apoi o secțiune pliată „Vezi posturile goale” \| „See the empty posts” cu un tabel (`data-testid="empty-posts"`) de posturi goale (titlul postului, codul dedesubt, departamentul sau „fără”). Pagina arată cel mult 200 de posturi goale; dacă sunt mai multe, dedesubt: „Se văd primele {shown}; fișierul le are pe toate {n}.” \| „The first {shown} are shown; the file has all {n}.”

4. **Legătura de export** (`data-testid="readiness-csv"`): „Descarcă lista (CSV)” \| „Download the list (CSV)”, cu textul la trecerea mouse-ului „Fișierul are toate rândurile, nu doar ce se vede aici.” \| „The file has every row, not only what shows here.” Duce la `/consola/export/evenimente/gata?eveniment=<id>` și se descarcă (5.7).

### 3.11 `/eu/eveniment` (pagina celui invitat, pe telefon)

Titlul filei: „Postul meu în eveniment” \| „My post in the event”. Sesiunea care o deschide este una de post, intrată printr-un link de eveniment (sau organizatorul care testează un link: pagina citește rolul cu care a intrat linkul, chiar dacă browserul e conectat și cu parola).

Starea „link mort” (`data-testid="eu-event-none"`): pagină pe fundal întreg, cu un card care conține titlul „Linkul nu mai deschide nimic” \| „The link no longer opens anything”, textul „Invitația a fost oprită sau a expirat. Cere organizatorului un link nou.” \| „The invitation was stopped or has run out. Ask the organiser for a new link.” și comutatorul de limbă. Apare când nu există sesiune de post, când linkul nu e al unui eveniment, când evenimentul nu mai există, când linkul e oprit sau expirat, sau când postul nu e al evenimentului.

Starea normală (`data-testid="eu-event"`), un card cu text aliniat la stânga, de sus în jos:

| Element | Text RO \| EN |
|---|---|
| Titlu (nivel 1) | „Ai intrat în „{name}”” \| „You are in "{name}"” |
| Rând | „{perioada} · {locul}” (RO și EN la fel ca text, cu perioada localizată) |
| Listă de definiții | „Postul tău” \| „Your post” → „{titlu} ({cod post})”; „Departament” \| „Department” → numele departamentului sau „fără” \| „none”; „Loc de lucru” \| „Work place” → numele locului sau „fără” \| „none”; „Răspunzi în fața” \| „You answer to” → titlul șefului (sau textul „raportează la” al postului, dacă n-are șef în structură); „Ce ai de făcut” \| „What you are in charge of” → responsabilitatea postului |
| Rând mic | „Linkul tău deschide ușa până la {when}.” \| „Your link opens the door until {when}.” (doar dacă se știe când expiră invitația; `{when}` = „{zi}, {ora}”) |
| Notă (chenar neutru) | „Evenimentul e în pregătire. Aici vezi doar locul tău în el; harta și telemetria sunt ale evenimentului de demo.” \| „The event is in preparation. Here you only see your own place in it; the map and the telemetry belong to the demo event.” |
| Link (doar dacă departamentul postului e pornit, `data-testid="eu-event-home"`) | „Casa departamentului meu” \| „My department's home” → casa departamentului ([13](13-departamente-echipa.md)) |
| Comutator de limbă | RO / EN |

Fără sesiune sau fără drept: pagina de link mort (nu 403). Telefon: nu depășește lățimea (criteriu la 390 px).

### 3.12 Bara evenimentului și pagina „doar demo” (apar pe alte pagini ale consolei)

**Bara evenimentului** (`data-testid="event-bar"`, `aria-label` „Evenimentul în care lucrezi” \| „The event you are working in”). Se desenează numai pentru proprietar și organizator și numai dacă există cel puțin un eveniment pregătit.

- Eveniment pregătit activ, în partea de sus a paginii, chenar de ton „brand”, `role="status"`, `data-event="<id>"`: text „Lucrezi în evenimentul „{name}”, în pregătire. Harta, telemetria și încasările sunt ale evenimentului de demo.” \| „You are working in the event "{name}", in preparation. The map, the telemetry and the revenue belong to the demo event.”; în dreapta, link „Evenimente” \| „Events” spre `/consola/evenimente` și butonul secundar „Înapoi la evenimentul de demo” \| „Back to the demo event” (`data-testid="event-back"`, formular care comută la demo și duce la pagina curentă, dacă adresa ei e sigură, altfel la lista de evenimente).
- Demo activ, în partea de jos a paginii: o linie liniștită (`data-event="demo"`, deasupra ei o linie fină): „Evenimentul activ: demo. Mai ai {n} în pregătire.” \| „The active event: demo. You have {n} in preparation.” urmată de link „Evenimente” \| „Events”. Nu apare pe Event Control (zona „control”, care se desenează pe toată lățimea), nici pe paginile de evenimente (lista le arată deja).

**Pagina „doar demo”** (`data-testid="demo-only"`). Cât timp un eveniment pregătit este activ, orice pagină a consolei care nu citește evenimentul activ este înlocuită cu un card centrat (cel mult 42 rem) cu: titlu „Pagina asta arată doar evenimentul de demo” \| „This page shows the demo event only”; text „Harta, telemetria, încasările și restul consolei se calculează din evenimentul de demo. Evenimentul „{name}” e în pregătire și nu are încă date pentru ele, așa că nu le arătăm sub numele lui.” \| „The map, the telemetry, the revenue and the rest of the console are worked out from the demo event. The event "{name}" is in preparation and has no data for them yet, so we do not show them under its name.”; chenar neutru „Ce poți face aici pentru „{name}”: pregăti structura, adăuga oameni, trimite invitații, vedea acreditările și lista „Gata de lucru”.” \| „What you can do here for "{name}": prepare the structure, add people, send invitations, see the accreditations and the "Ready to work" list.”; butonul „Înapoi la evenimentul de demo” \| „Back to the demo event” (`data-testid="demo-only-back"`, comută la demo și duce la aceeași pagină, dacă adresa e sigură, altfel la lista de evenimente) și butonul secundar „Deschide evenimentul „{name}”” \| „Open the event "{name}"” (comută la eveniment și duce la `/consola/evenimente/<id>`).

Paginile care se desenează normal când un eveniment pregătit e activ („paginile care știu de evenimente”): `/consola/oameni` (și tot ce e sub el), `/consola/acreditari` (și sub el), `/consola/evenimente` (și sub el) și `/consola/departament` (și sub el). Pe `/consola/oameni` apare nota „Lucrezi în evenimentul „{name}”. Oamenii, invitațiile și acreditările de aici sunt ale lui; evenimentul de demo nu se schimbă.” \| „You are working in the event "{name}". The people, invitations and accreditations here are its own; the demo event does not change.”; pe `/consola/acreditari` nota „Acreditările evenimentului „{name}”, în pregătire. Citirea la poartă nu există încă pentru el.” \| „The accreditations of the event "{name}", in preparation. Reading at the gate does not exist for it yet.”; sub panoul de import (la pasul 3 și pe pagina „Oameni” a evenimentului), când i se dă un exemplu, apare nota „Exemplul de aici are șefii departamentelor evenimentului, după codul postului, și un rând greșit pe care previzualizarea îl arată refuzat.” \| „The example here has the head of every department of the event, by post code, and one wrong row that the preview shows as refused.” Notele sunt desenate de modulele 12 și 14 (și de panoul de import); textele sunt ale acestui modul. Casa departamentului are notele proprii „dep.event” din [13](13-departamente-echipa.md).

### 3.13 `/consola/evenimente/[id]/structura`

Nu se specifică aici. Pagina este în [06](06-structura-decizii.md). Acest modul îi dă doar linkul din 3.9 și, pentru ea, fabrica vederii evenimentului (5.3) și lista schimbărilor (`edits`) din 4.1. Titlul ei și toate mesajele „ev.se.*” (de exemplu „Structura evenimentului” \| „Event structure”) sunt în [06](06-structura-decizii.md).

## 4. Date

Entitățile partajate (oameni, invitații, acreditări, linkuri de teren, jurnal) sunt în [../04-date.md](../04-date.md) și în modulele [12](12-oameni.md), [14](14-acreditari-poarta-teren.md) și [02](02-magazie-date.md). Aici, doar înregistrarea de eveniment și ce depinde de ea.

### 4.1 Înregistrarea evenimentului (colecția „evenimente” a magaziei reale)

O colecție de înregistrări, cheia fiind identificatorul. Sortarea la citire: după `created_at` crescător, apoi după `id`.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text `ev` urmat de un număr (1 până la 4 cifre la citire din cookie sau adresă) | da | Identificatorul. Este și prefixul linkurilor de telefon ale evenimentului. | `ev1` |
| `name` | text, o linie, 3 până la 80 de caractere | da | Numele evenimentului | „Festivalul de Toamnă” |
| `starts_on` | zi calendaristică `AAAA-LL-ZZ` | da | Prima zi | `2026-12-10` |
| `ends_on` | zi calendaristică | da | Ultima zi (egală cu prima pentru un eveniment de o zi) | `2026-12-12` |
| `venue` | text, o linie, 1 până la 80 de caractere | da | Locul | „Parcul Central, Cluj” |
| `status` | text, singura valoare este `pregatire` | da | Starea evenimentului | `pregatire` |
| `template` | identificator de șablon sau gol | da (poate fi gol) | Șablonul de organigramă; gol până la pasul 2 | `conferinta` |
| `edits` | listă de operații ale constructorului ([06](06-structura-decizii.md)) | nu | Ce a schimbat organizatorul peste șablon; repetate în ordine peste șablon. Lipsește sau e goală când n-a schimbat nimic. Se golește când se schimbă șablonul. | lista goală |
| `created_at` | moment ISO 8601 | da | Când a fost făcut | `2026-11-27T10:00:00.000Z` |
| `created_by` | text: `proprietar` sau `organizator` | da | Cine l-a făcut | `organizator` |
| `updated_at` | moment ISO 8601 | da | Ultima schimbare a unui detaliu sau a șablonului sau încheierea | `2026-11-27T10:00:00.000Z` |
| `setup_done_at` | moment ISO 8601 sau gol | da (poate fi gol) | Când s-au parcurs cei cinci pași („Termină pregătirea”) | gol |
| `people` | starea oamenilor: listele `people` și `invitations` (și, odată cu prima invitație, `accreditations`) | da | Oamenii evenimentului și invitațiile lor ([12](12-oameni.md)) | liste goale |
| `teren` | starea terenului: `requests`, `presence`, `reports`, `announcements`, `links`, `revoked` | da | Linkurile de telefon ale invitațiilor (în `links`) și ce mai ține de teren ([14](14-acreditari-poarta-teren.md)) | toate goale |
| `counters` | dicționar de numere | da | Doar secvențele proprii: `oameni_seq` și `teren_seq` | `{}` |

Limite ale înregistrărilor pe care le folosește evenimentul (din module partajate): cel mult 1500 de oameni, 2500 de invitații, 2500 de acreditări și 1000 de linkuri în lista de linkuri a unui eveniment (în lista evenimentului de demo, 200). Un eveniment plin (959 de oameni) cântărește, cu rândurile lui de jurnal, sub 2,5 MB (aproximativ 1,9 MB măsurat).

În magazie mai există un contor al evenimentelor, `evenimente_seq`, care crește cu 1 doar la o creare reușită.

### 4.2 Evenimentul activ (în browser, nu în magazie)

Cookie-ul `scena_eveniment`: valoare = identificatorul unui eveniment, cu atribute „httpOnly”, „sameSite=lax”, „secure” doar în producție, cale `/`, valabil 30 de zile (2 592 000 secunde). Lipsa lui înseamnă evenimentul de demo. Comutarea la demo șterge cookie-ul.

### 4.3 Ce citește un eveniment din magazia reală și ce nu scrie niciodată

Evenimentul citește din magazia reală doar jurnalul (propriile rânduri), contoarele care nu sunt ale lui (de exemplu secvența jurnalului și epoca codurilor QR), secretul de semnare și datele neschimbate ale aplicației. Nu scrie niciodată în colecțiile evenimentului de demo (oameni, teren, directii, departamente, posturi, puncte de lucru). Vezi 5.3.

### 4.4 Cele cinci șabloane (date folosite de pasul 2 și de teste)

Structurile se construiesc după regulile constructorului din [06](06-structura-decizii.md); aici sunt numele, descrierile și cifrele rezultate, cu toate posturile goale.

| Identificator | Nume RO \| EN | Descriere RO \| EN | Departamente | Posturi | Locuri de lucru |
|---|---|---|---|---|---|
| `festival-100k` | „Festival 100k+” \| „Festival 100k+” | „Organigrama întreagă: 12 direcții, toate departamentele, șase scene.” \| „The whole org chart: 12 directions, every department, six stages.” | 84 | 959 | 48 |
| `festival-20k` | „Festival mediu 20k” \| „Mid-size festival 20k” | „Trei scene, două sectoare, o treime din baruri și standuri; fără departamentele care există doar la scară mare.” \| „Three stages, two sectors, a third of the bars and stands; without the departments that only exist at large scale.” | 71 | 663 | 26 |
| `concert-arena` | „Concert în arenă” \| „Arena concert” | „O scenă, două sectoare, două porți; fără camping, construcții temporare, apă și iluminat de amplasament.” \| „One stage, two sectors, two gates; no camping, temporary structures, water or site lighting.” | 67 | 529 | 17 |
| `clasica-amfiteatru` | „Seară de muzică clasică în amfiteatru” \| „Classical music evening in an amphitheatre” | „O scenă, un sector, o poartă; echipe mai mici și fără food court, merch și parteneriate comerciale mari.” \| „One stage, one sector, one gate; smaller teams and no food court, merch or large commercial partnerships.” | 56 | 291 | 8 |
| `conferinta` | „Conferință” \| „Conference” | „O sală principală, o poartă, două puncte de informare; fără partea artistică, baruri, scenografie și camping.” \| „One main hall, one gate, two information points; no artistic side, bars, scenography or camping.” | 42 | 225 | 10 |

În fiecare șablon, numărul de departamente pornite (cu câte un șef de departament) este egal cu numărul de departamente din tabel. Structura evenimentului de demo are 959 de posturi (la fel ca `festival-100k`), dar cu titulari inventați; structura unui eveniment pregătit are toate posturile goale (fără titular, fără înlocuitor, fără angajator).

### 4.5 Datele demo exacte (valori de care depind testele)

| Dată | Valoare |
|---|---|
| Magazia de pornire | magazia demo întreagă (oamenii: nimeni; evenimente: niciunul; 959 de posturi), făcută la 26 noiembrie 2026, ora 12:00 UTC |
| „Acum” al testelor | 27 noiembrie 2026, 10:00:00 UTC (ziua de azi, în sensul pasului 1, este 2026-11-27) |
| Detaliile de probă ale unui eveniment | nume „Festivalul de Toamnă”; început `2026-12-10`; sfârșit `2026-12-12`; loc „Parcul Central, Cluj” |
| Identificatorul primului eveniment făcut | `ev1`; al treilea `ev3` |
| Sesiunea de organizator | rolul „organizator”, subiect „-” |
| Sesiunea de proprietar | proprietarul (parola de proprietar) |
| Șablonul implicit al testelor | `conferinta` (225 de posturi, 42 de departamente) |
| Evenimentul „Festival E2E Test” din scenariul 06 | nume „Festival E2E Test”; început `2027-08-05`; sfârșit `2027-08-07`; loc „Cluj-Napoca”; șablon „Concert în arenă” |
| Evenimentul din testele de intrare prin link | detalii ca mai sus, dar început `2099-01-10`, sfârșit `2099-01-11` (ca să nu fie niciodată în trecut); șablon `conferinta`; un om „Ana Test”, e-mail „ana@test.ro”, pe primul post de execuție al structurii; invitație de 24 de ore |
| Secretul de semnare în testele de intrare | un text de cel puțin 16 caractere, setat prin variabilele de mediu `SCENA_SESSION_SECRET` și `SCENA_PASSWORD` (valorile nu se scriu aici); modul de producție, fără persistență pe disc |

CSV-ul de exemplu al pasului 3, pe șabloane (rânduri bune + 1 greșit): `festival-100k` 84 + 1; `festival-20k` 71 + 1; `concert-arena` 67 + 1; `clasica-amfiteatru` 56 + 1; `conferinta` 42 + 1. Conținutul este în 5.6.

### 4.6 Forma înregistrărilor scrise în jurnal

Fiecare scriere de eveniment adaugă un rând în jurnalul magaziei reale (jurnalul din [02](02-magazie-date.md)), cu `actor` gol, `synthetic` adevărat și `subject` egal cu identificatorul evenimentului.

| Tip | Când | Câmpuri din `data` | Exemplu |
|---|---|---|---|
| `evenimente.created` | la crearea evenimentului | `event_id`, `by` | `{event_id: ev1, by: organizator}` |
| `evenimente.details_changed` | la schimbarea detaliilor unui eveniment existent | `event_id`, `by` | `{event_id: ev1, by: proprietar}` |
| `evenimente.template_chosen` | la alegerea unui șablon nou (nu și când același șablon e ales a doua oară) | `event_id`, `template`, `by` | `{event_id: ev1, template: conferinta, by: organizator}` |
| `evenimente.setup_done` | la prima încheiere a pregătirii (nu și la a doua) | `event_id`, `by` | `{event_id: ev1, by: organizator}` |

`by` este `proprietar` pentru sesiunea de proprietar și `organizator` pentru rolul de organizator.

Rândurile scrise de funcțiile oamenilor, invitațiilor și linkurilor în vederea unui eveniment (de exemplu o invitație făcută sau un link emis) au `subject` prefixat: identificatorul evenimentului, două puncte, apoi subiectul obișnuit (de exemplu `ev1:person:<id>`, `ev1:link:ev1-link-0001`). Vederea evenimentului vede doar rândurile cu prefixul ei.

### 4.7 Rândurile exportului „Gata de lucru”

Coloanele, în ordine: „Ce lipsește”, „Departament”, „Cod post”, „Post”, „Persoană”, „Stare”. Rândurile, în ordinea: toate departamentele fără șef, apoi toți cei care n-au intrat, apoi toate posturile goale.

| Tip de rând | „Ce lipsește” | „Departament” | „Cod post” | „Post” | „Persoană” | „Stare” |
|---|---|---|---|---|---|---|
| Departament fără șef | „departament fără șef” | „{cod} · {nume}” | codul postului de șef sau gol | titlul postului de șef sau gol | gol | „postul de șef e gol” dacă are post de șef, altfel „nu are post de șef” |
| Om care n-a intrat | „nu a intrat încă” | departamentul postului (sau al omului) | codul postului sau gol | titlul postului sau gol | numele | „fără post”, „pe post, fără invitație în curs” sau „invitat, încă nu a intrat” |
| Post gol | „post gol” | departamentul postului | codul postului | titlul postului | gol | „fără om pus pe el” |

Fișierul: UTF-8 cu marcaj de ordine a octeților, câmpuri separate prin „;”, linii terminate cu retur de car și linie nouă, un câmp care conține „;”, ghilimele sau spații la margini este pus între ghilimele, un text care începe cu `=`, `+`, `@`, tab sau cu o liniuță urmată de non-cifră primește în față un apostrof. Numele fișierului: `scena-gata-de-lucru.csv`. Textele din fișier sunt în română indiferent de limba interfeței.

## 5. Reguli

### 5.1 Reguli numerotate

**EVN-01.** **Cine pregătește evenimente.** Doar proprietarul și organizatorul (rolul „organizator”) pregătesc evenimente, le schimbă, le aleg ca evenimente active și descarcă exportul „Gata de lucru”. Orice alt rol sau lipsa sesiunii: nicio scriere; domeniul răspunde `not_allowed` („Doar organizatorul și proprietarul pregătesc evenimente.”); paginile răspund 404; exportul răspunde 403.

**EVN-02.** **Cel mult trei evenimente pregătite.** Un al patrulea nu se creează (`limit_events`: „Ai deja trei evenimente în pregătire.”). Verificarea se face după verificarea detaliilor și înaintea verificării numelui duplicat. Identificatorii sunt `ev1`, `ev2`, `ev3`, în ordinea creării; contorul crește doar la o creare reușită, deci un refuz nu consumă un număr.

**EVN-03.** **Numele.** Numele se normalizează înainte de verificare: caracterele de control devin spații, spațiile repetate se contopesc, marginile se taie. Gol: `name_missing`. Mai scurt de 3 caractere: `name_short`. Mai lung de 80: `name_long`. Unic între evenimentele pregătite, comparat fără diacritice, fără deosebire de litere mari și mici și cu spațiile contopite (de exemplu „festivalul de toamna” este același nume cu „Festivalul de Toamnă”): altfel `name_taken`. La schimbarea detaliilor, evenimentul însuși nu se compară cu el.

**EVN-04.** **Locul.** Se normalizează la fel ca numele. Gol: `venue_missing`. Peste 80 de caractere: `venue_long`.

**EVN-05.** **Zilele.** Fiecare dată trebuie să fie o zi reală a calendarului în forma `AAAA-LL-ZZ` (de exemplu `2026-02-30` și `10.12.2026` nu sunt bune): altfel `date_bad`. Ziua de sfârșit lipsă sau goală înseamnă o zi (egală cu începutul). Începutul înaintea zilei de azi (în UTC, fără oră) este `start_past`; ziua de azi este bună. Sfârșitul înaintea începutului este `end_before_start`. Numărul de zile, ambele capete numărate, mai mare de 14, este `too_long` (de la 1 la 14 zile sunt bune). Verificările de zile (`start_past`, `end_before_start`, `too_long`) se fac doar dacă ambele date sunt bune.

**EVN-06.** **Toate motivele deodată.** Verificarea detaliilor adună toate motivele și le întoarce împreună, în ordinea: nume, loc, date (și apoi `start_past`, `end_before_start` sau `too_long`). Ecranul le arată pe toate, în ordinea aceasta. Un refuz nu scrie nimic (nici eveniment, nici număr consumat, nici rând de jurnal).

**EVN-07.** **Șablonul.** Un identificator necunoscut este `unknown_template`. Alegerea aceluiași șablon a doua oară reușește fără nicio schimbare (fără rând de jurnal, fără golirea schimbărilor). Dacă evenimentul are cel puțin un om nerevocat pe un post sau cel puțin o invitație (oricare, și oprită), schimbarea la alt șablon este refuzată cu `template_locked`. La o schimbare reușită, `template` devine noul șablon, `edits` devine lista goală (schimbările se făcuseră pe vechiul șablon) și se scrie `evenimente.template_chosen`.

**EVN-08.** **Încheierea pregătirii.** Fără șablon: `no_template`. Altfel `setup_done_at` primește momentul cererii; a doua cerere nu schimbă nimic (momentul rămâne cel dintâi, fără rând nou de jurnal). Evenimentul rămâne `pregatire`: nu există altă stare.

**EVN-09.** **Pasul atins.** Evenimentul „a ajuns” la: pasul 2 dacă n-are șablon; pasul 3 dacă are șablon și niciun om; pasul 4 dacă are oameni și nicio invitație; pasul 5 în rest. Butonul „Continuă asistentul” duce acolo; dacă pregătirea e încheiată duce mereu la pasul 5.

**EVN-10.** **Ordinea pașilor în adresă.** Pașii 3, 4 și 5 fără șablon nu se deschid: se arată pasul 2 cu `no_template`. Un `pas` care nu e un număr întreg de la 1 la 5 duce la pagina de pornire.

**EVN-11.** **Evenimentul activ.** Cookie-ul `scena_eveniment` este citit doar dacă are forma `ev` plus 1 până la 4 cifre, evenimentul există și sesiunea este proprietar sau organizator; altfel evenimentul activ este demo (de exemplu `ev9` inexistent, `EV1`, `ev1;x`, `../ev1`, `demo`, un număr, gol). Citirea nu scrie nimic. Alegerea (comutarea) nu schimbă nimic în magazie.

**EVN-12.** **Comutarea.** Doar proprietarul și organizatorul comută; oricare altul este trimis la `/` fără efect. Cererea poartă `event` (identificatorul sau cuvântul `demo`) și `to` (unde să meargă după). `demo` șterge cookie-ul. Un identificator invalid sau inexistent întoarce pe `/consola/evenimente?e=event_not_found` fără cookie. La succes, cookie-ul se pune și browserul merge la `to`.

**EVN-13.** **Destinația sigură.** `to` și întoarcerea de pe bara evenimentului trebuie să fie o cale din acest site: începe cu `/`, conține doar litere, cifre și `/`, `-`, `_`, `.`, nu conține `//` și nu conține `..`. Orice altceva (adresă întreagă, `//evil.example`, `/a/../b`, cu `?`, cu spațiu, `/\evil`, gol, număr) se înlocuiește cu destinația de rezervă (lista de evenimente).

**EVN-14.** **Paginile care știu de evenimente.** Când un eveniment pregătit e activ, doar `/consola/oameni`, `/consola/acreditari`, `/consola/evenimente` și `/consola/departament` (fiecare, plus tot ce stă sub el, cu sau fără bară finală) se desenează normal; orice altă pagină a consolei arată „doar demo” (3.12). Calea se decodează înainte de comparație; o cale care nu se poate decoda este „doar demo”. `/consola/oameni-altceva` și `/consola/evenimente-x` nu sunt sub bazele de mai sus. Fără cookie sau cu demo activ, cadrul nu face nimic.

**EVN-15.** **Evenimentul vine din link, nu din cookie.** O sesiune de post intrată prin linkul unei invitații la un eveniment pregătit citește evenimentul numit de link (prefixul identificatorului de link, de forma `ev<n>-link-<4 cifre>`); niciodată cookie-ul. Proprietarul, organizatorul, orice alt rol și orice sesiune de post intrată prin alt fel de link (fără prefix, sau cu prefixul unui eveniment inexistent) nu au „vedere de invitat”.

**EVN-16.** **Izolarea evenimentului de demo.** Un parcurs întreg al asistentului (creare, detalii, șablon, import, invitații, intrări, încheiere, verificare, acreditări) nu schimbă nimic în evenimentul de demo: aceleași colecții, aceleași contoare (în afară de contorul evenimentelor și de secvența jurnalului), aceleași rânduri de jurnal de până atunci, aceiași titulari ai primelor 25 de posturi, 959 de posturi, zero oameni și zero invitații în demo. Jurnalul doar crește, și doar cu rânduri marcate de eveniment.

**EVN-17.** **Linkurile unui eveniment.** Linkul unei invitații are identificatorul `ev<n>-link-<număr cu 4 cifre>` (numărul din secvența proprie a evenimentului) și stă în lista de linkuri a evenimentului, nu în a demo-ului. Valabilitate de la 1 până la 48 de ore de la emitere (invitația în bloc o ia din listă: 24 sau 48); un link nu ține mai mult de 48 de ore. Lista unui eveniment ține până la 1000 de linkuri vii, a demo-ului 200. O invitație peste plafon este refuzată cu `too_many_links`; lista nu scoate niciodată un link viu ca să facă loc. Linkurile care au expirat de peste o zi dispar din listă la următoarea emitere.

**EVN-18.** **Prima intrare face omul „activ”.** La prima intrare prin linkul invitației (cu jeton bun, epoca QR bună și link viu în lista evenimentului) invitația primește `accepted_at` și omul devine „activ” în eveniment. A doua intrare nu schimbă `accepted_at`. O invitație oprită, un link expirat sau un eveniment șters: refuz 403 cu textul „Linkul nu mai e valabil” și fără cookie de sesiune; omul rămâne „pe post”. Dacă scrierea acceptării eșuează, omul intră oricum și acceptarea se face la următoarea intrare.

**EVN-19.** **Unde aterizează cel invitat.** După intrare, sesiunea de post a unui eveniment aterizează în casa departamentului postului, citită în structura evenimentului ([13](13-departamente-echipa.md)); dacă evenimentul nu există (sau postul nu are departament), aterizează pe `/eu/eveniment`. Pagina `/eu/eveniment` rămâne mereu la îndemână pentru o sesiune de post de eveniment.

**EVN-20.** **O sesiune de eveniment nu deschide evenimentul de demo.** Sesiunea unui post intrat printr-un link de eveniment nu deschide `/eu`, `/control` sau `/consola/oameni` în evenimentul de demo; în structura evenimentului ei deschide doar departamentul propriului post (nu altul) și vede acolo oamenii lui, în modul „eveniment”. În evenimentul de demo, linkul ei nu e pe lista de linkuri și nu deschide nimic.

**EVN-21.** **Starea unui om în „Gata de lucru”.** Un om nerevocat cu post și cu invitație acceptată este „activ”; cu post și invitație deschisă neacceptată este „invitat”; cu post și fără invitație deschisă (sau cu invitație expirată) este „pe post”; fără post este „fără post”; revocat nu se numără deloc. „N-au intrat” sunt cei „invitat”, „pe post” și „fără post”.

**EVN-22.** **„Gata de lucru”.** `ready` este adevărat dacă evenimentul are cel puțin un post, cel puțin un om nerevocat, nimeni nu așteaptă să intre și fiecare departament pornit are un șef care ține postul de șef. `complete` este adevărat dacă `ready` e adevărat și, în plus, niciun post nu e gol. Posturile goale rămase nu blochează `ready` (cel mai mic șablon are 225): se listează, nu blochează. Un eveniment fără structură: nimic de numărat, `ready` fals.

**EVN-23.** **Șeful unui departament.** Șeful este postul de nivel „șef de departament”; dacă departamentul n-are unul, este primul post de nivel mai înalt sau egal găsit (cum e directorul general în departamentul direcției generale). Un departament este „fără șef” dacă n-are un astfel de post sau postul e gol. Departamentele se parcurg în ordinea codului.

**EVN-24.** **Ordinea listelor din „Gata de lucru”.** „Departamente cu posturi goale”: cele mai goale întâi (după numărul de posturi goale, descrescător), apoi după cod. Posturi goale: în ordinea documentului (a structurii). Plafonul paginii este de 200 de posturi goale și de 200 de oameni care n-au intrat; numărul întreg rămâne mereu corect (`{n}`), iar fișierul are toate rândurile.

**EVN-25.** **Invitarea în bloc.** „Invită pe toți” parcurge oamenii nerevocați din raza sesiunii care au post și starea „pe post” și face invitația fiecăruia prin aceleași verificări și limite ca invitația unuia (modulul 12), cu tipul de acreditare „staff”. Cei deja invitați, activi sau fără post rămân neatinși. A doua apăsare după o primă reușită nu trimite nimic (zero trimise, zero refuzate). Raportul: câte au reușit, câte au fost refuzate și, pentru fiecare cod de refuz, câți oameni (raportul de pe pagină arată doar primul cod, în ordinea în care au apărut). Un refuz al unui om nu oprește pe ceilalți.

**EVN-26.** **Cel mai mare șablon încape.** Toți cei 959 de oameni ai șablonului `festival-100k` primesc invitație, fiecare cu linkul lui viu (niciun link nu e scos din listă ca să facă loc). Peste plafonul de 1000 de linkuri vii, invitațiile în plus sunt refuzate cu `too_many_links`, nu pierdute pe tăcute, iar lista rămâne la 1000. Evenimentul de demo păstrează plafonul de 200.

**EVN-27.** **Exemplul CSV.** Vezi 5.6.

**EVN-28.** **Exportul.** Vezi 5.7.

**EVN-29.** **Durabilitate.** După o reîncărcare a magaziei dintr-un instantaneu, evenimentul își păstrează oamenii și linkurile (toate linkurile evenimentului poartă prefixul lui `ev<n>-link-`). Evenimentele sunt o colecție a magaziei și intră în instantaneu ([02](02-magazie-date.md)).

**EVN-30.** **Reset.** „Pornește de la zero” ([04](04-start-reset.md)) șterge toate evenimentele pregătite împreună cu contoarele lor; după el lista de evenimente nu mai conține evenimentele făcute înainte (scenariul 13).

**EVN-31.** **Limba.** Fiecare cod de refuz, fiecare pas și fiecare șablon au text în română și în engleză; un cod necunoscut primește mesajul general („Nu s-a putut face. Încearcă din nou.” \| „It could not be done. Try again.”). Textele în română au diacriticele corecte (ș și ț cu virgulă).

### 5.2 Fluxuri pas cu pas (acțiunile serverului)

Toate acțiunile sunt acțiuni de formular pe server (nu rute API publice). La fiecare, ordinea verificărilor este cea de mai jos; la refuz, browserul este trimis înapoi cu `?e=<coduri separate prin virgulă>` și (doar la pasul 1) cu ce s-a scris. Cele patru câmpuri de text se taie la 300 de caractere (numele, locul) și 20 (datele) înainte de verificări; peste limita de 80, refuzul este `name_long` sau `venue_long`.

**A. Crearea (pasul 1, de pe `/consola/evenimente/nou`).** Intrare: `name`, `starts_on`, `ends_on`, `venue`. Ordine: (1) sesiunea poate pregăti evenimente, altfel `not_allowed`; (2) detaliile se verifică (EVN-03 până la EVN-06, toate motivele deodată); (3) există mai puțin de trei evenimente, altfel `limit_events`; (4) numele nu e luat, altfel `name_taken`; (5) contorul `evenimente_seq` crește cu 1; evenimentul se scrie cu `status` „pregatire”, `template` gol, `edits` absent, `created_at` și `updated_at` egale cu momentul cererii, `created_by` din 4.6, `setup_done_at` gol, oameni și teren goale, contoare goale; (6) se scrie `evenimente.created`. Apoi: cookie-ul de eveniment activ se pune pe noul id și browserul merge la `/consola/evenimente/<id>?pas=2`. La refuz: înapoi la `/consola/evenimente/nou?e=...&name=...&starts_on=...&ends_on=...&venue=...`.

**B. Salvarea detaliilor (pasul 1 pe un eveniment existent).** Intrare: `id` (câmp ascuns), cele patru câmpuri. Ordine: (1) drept, altfel `not_allowed`; (2) evenimentul există, altfel `event_not_found`; (3) detaliile se verifică; (4) numele nu e luat de un ALT eveniment, altfel `name_taken`; (5) evenimentul se rescrie cu noile detalii și `updated_at` nou; restul (șablon, oameni, linkuri) rămâne; (6) se scrie `evenimente.details_changed`. Succes: `?pas=2`. Refuz: `?pas=1&e=...` plus câmpurile scrise.

**C. Alegerea șablonului (pasul 2).** Intrare: `id`, `template` (cel mult 60 de caractere). Ordine: drept; eveniment; șablon cunoscut; același șablon (succes fără schimbare); oameni pe post sau invitații (`template_locked`); rescriere. Succes: `?pas=3`. Refuz: `?pas=2&e=...`.

**D. Invitarea în bloc (pasul 4).** Intrare: `id`, `hours` (cel mult 4 caractere, citit ca număr). Ordine: (1) sesiunea poate pregăti evenimente; (2) evenimentul există, iar vederea lui se poate face; (3) sesiunea are rază asupra oamenilor evenimentului (proprietarul și organizatorul au rază întreagă); (4) pentru fiecare om ales (EVN-25) se face invitația. Dacă (1) sau (2) sau (3) eșuează: înapoi la `?pas=4&e=<cod>` cu `event_not_found` dacă sesiunea are dreptul, altfel `not_allowed`. Succes: `?pas=4&sent=<n>&refused=<m>` plus `&why=<cod>` (codul primului refuz, dacă există). Valoarea `hours` care nu e un număr de la 1 la 48 face ca fiecare invitație să fie refuzată cu `bad_expiry`; lista de alegere a paginii oferă doar 24 și 48. Rezultatul călătorește în adresă, așa că o reîncărcare îl arată din nou.

**E. Încheierea pregătirii (pasul 5).** Intrare: `id`. Ordine: drept; eveniment; șablon (`no_template`); rescriere (dacă încă nu e încheiată). Succes: `/consola/evenimente/<id>`. Refuz: `?pas=5&e=...`.

**F. Comutarea.** Intrare: `event` (cel mult 20 de caractere), `to`. Vezi EVN-12 și EVN-13.

**G. Intrarea prin linkul unei invitații (`/intra/<jeton>`, poarta din [01](01-poarta-roluri-qr.md)).** Verificările generale sunt în modulul 01; partea acestui modul: (1) linkul se caută în lista de linkuri a evenimentului numit de prefix, nu în a demo-ului; un eveniment inexistent sau un link care nu e viu în lista lui dă 403, titlul „Linkul nu mai e valabil”, textul „Linkul a fost oprit sau a expirat. Cere șefului tău un cod nou.”, fără cookie; (2) dacă invitația nu a fost acceptată, se acceptă în magazia evenimentului (eșecul scrierii nu oprește intrarea); (3) se pune cookie-ul de sesiune de rol (12 ore) și se redirecționează cu 303 la aterizare (EVN-19).

### 5.3 Vederea unui eveniment (cum e izolat, ca să se reimplementeze la fel)

Funcțiile modulelor de oameni, de invitații, de acreditări și de link lucrează pe o magazie. Pentru un eveniment pregătit li se dă o „vedere” a magaziei reale, cu aceste diferențe, și nimic altceva:

| Parte a magaziei | Cum o vede evenimentul |
|---|---|
| Direcții, departamente, sub-departamente, posturi, puncte de lucru | structura șablonului evenimentului cu schimbările din `edits` aplicate în ordine (o schimbare care nu se mai aplică se sare), cu toate posturile goale (fără titular, fără înlocuitor, fără angajator); doar pentru citire: orice scriere în ele este o eroare. Înainte de șablon: colecții goale. Aceeași structură nu se reface la fiecare citire: se ține în memorie după șablon și schimbări (cel mult 24 de combinații cu schimbări; peste, cele cu schimbări se aruncă), nu se modifică după ce a fost făcută. |
| Oamenii | o colecție cu o singură înregistrare, `state`, care stă în `people` al evenimentului; o scriere o pune înapoi acolo |
| Terenul | la fel, în `teren` al evenimentului |
| Contoare | `oameni_seq` și `teren_seq` sunt ale evenimentului (în `counters`); orice alt contor (secvența jurnalului, epoca QR) este cel al magaziei reale, comun. Ștergerea unui contor propriu este o eroare |
| Jurnalul | scrierea merge în jurnalul real cu `subject` prefixat „{id}:”; citirea întoarce doar rândurile cu acest prefix; golirea este o eroare |
| Orice altceva | magazia reală, neatinsă |
| Identificatorul | vederea poartă `eventId` (identificatorul evenimentului), ceea ce schimbă plafonul de linkuri de la 200 la 1000 |

Vederea este nulă dacă evenimentul nu există. Magazia unui link: pentru un link cu prefix `ev<n>-link-...` este vederea evenimentului respectiv (nulă dacă evenimentul nu există); pentru orice alt link sau pentru lipsa linkului este magazia reală. Vederea unui invitat (`inviteeView`): numai pentru o sesiune de rol „post”, cu link de eveniment, evenimentul există; întoarce vederea și înregistrarea evenimentului, altfel nimic.

### 5.4 Pagina evenimentului și pagina invitatului: ce citesc

- Lista citește toate evenimentele și, pentru fiecare, „Gata de lucru” din vederea lui (cu lista de posturi goale tăiată la zero: doar numerele).
- Pagina evenimentului citește evenimentul, vederea lui, rază de oameni a sesiunii, „Gata de lucru” cu plafonul de 200, starea oamenilor. Pasul 4 citește rândurile de invitații (sortate ca în 3.7), linkurile (jetonul semnat al fiecărei invitații deschise, pentru momentul paginii) și originea adresei (antetul de gazdă și de protocol trimise de proxy sau, în lipsă, `localhost:3000`, cu `http` pentru `localhost`, altfel `https`).
- Pagina invitatului (aterizare): vezi 5.8.

### 5.5 „Gata de lucru”: cum se calculează cifrele

Intrare: vederea unui eveniment și momentul „acum”.

1. `posts_total`: numărul de posturi ale structurii. `posts_empty`: posturile fără titular.
2. `people_total`: oamenii nerevocați. `people_active`: dintre ei, cei cu starea „activ”.
3. `by_department`: pentru fiecare departament cu cel puțin un post, `{total, empty}`; se păstrează doar cele cu `empty` > 0, sortate cum e în EVN-24.
4. `empty_posts`: primele `cap` posturi goale, în ordinea structurii (plafonul implicit al paginii: 200; lista de pe pagina de pornire și din panou folosește același plafon; lista cardurilor folosește 0).
5. `not_entered`: oamenii nerevocați a căror stare nu e „activ”, fiecare cu `state` (`fara_post`, `pe_post`, `invitat`), titlul postului (sau gol), codul postului, departamentul (al postului, sau al omului dacă n-are post).
6. `departments_without_head`: EVN-23.
7. `ready` și `complete`: EVN-22.

Fiecare cifră vine din structura șablonului evenimentului și din oamenii lui; nimic din evenimentul de demo.

### 5.6 Exemplul CSV al pasului 3 (algoritm complet)

Intrare: vederea evenimentului și limba interfeței (RO sau EN).

1. Se iau departamentele structurii, sortate crescător după cod, și pentru fiecare se ia postul de șef (EVN-23); departamentele fără șef se sar; se păstrează cel mult 90.
2. Dacă nu a rămas niciunul (evenimentul n-are structură), rezultatul este textul gol.
3. Prenumele se aleg din lista de douăsprezece, în ordine ciclică, indexată de poziția rândului începând de la zero: Ana, Bogdan, Carmen, Dan, Elena, Florin, Gabriela, Horia, Irina, Radu, Sorina, Tudor.
4. Rândul cu numărul `i` (de la 1) are, în română: „{Prenume} Exemplu {i}”, e-mail `{prenume cu litere mici}{i}@exemplu.test`, firma „Firma Demo SRL”, codul postului. În engleză: „{Prenume} Example {i}”, `{prenume mic}{i}@example.test`, „Demo Company Ltd”, codul postului.
5. Se adaugă un ultim rând greșit intenționat: în română „Rând greșit”, „nu-e-o-adresa”, „Firma Demo SRL”, „cod-care-nu-exista”; în engleză „Wrong row”, „not-an-address”, „Demo Company Ltd”, „no-such-post”.
6. Antetul: în română „nume,e-mail,firmă,cod post”; în engleză „name,e-mail,company,post code”. Separator virgulă, linii separate prin linie nouă simplă, fără linie goală la sfârșit.

Efect verificat: importul exemplului într-un eveniment cu șablon bagă toți șefii (câte un rând bun pe departament) și sare exact un rând (cel greșit). La `concert-arena` previzualizarea spune „67 de adăugat, 1 de sărit. Nimic nu e scris încă.” iar după confirmare pagina spune „67 oameni adăugați, 67 pe un post.” La `conferinta` sunt 42 de rânduri bune; la `festival-20k` mai mult de 3.

### 5.7 Ruta de export `GET /consola/export/evenimente/gata?eveniment=<id>`

Parte din ruta de exporturi a consolei (în care mai sunt și alte pagini; aici doar ramura evenimentelor).

| Pas | Verificare | Răspuns |
|---|---|---|
| 1 | Parametrul `eveniment` lipsește sau nu are forma unui identificator | 403 cu textul „Neautorizat.” (parametrul lipsă merge la tabelele evenimentului de demo, care pentru `evenimente` nu există: 404 „Tabelul nu există.”) |
| 2 | Sesiunea nu poate pregăti evenimente (sau evenimentul nu există) | 403 „Neautorizat.” |
| 3 | Pagina este `evenimente` și tabelul cerut nu este `gata`, sau nu s-a dat `eveniment` | 404 „Tabelul nu există.” |
| 4 | Succes | 200, tip `text/csv; charset=utf-8`, `content-disposition: attachment; filename="scena-gata-de-lucru.csv"`, corpul din 4.7 |

Antetele de răspuns includ interzicerea indexării și „fără păstrare în cache”. Citirea nu scrie nimic. Fișierul are toate rândurile, nu doar cele afișate de pagină: numărul de linii de date este `posts_empty` + departamentele fără șef + oamenii care n-au intrat.

### 5.8 Pagina invitatului: ce se calculează

Intrare: identificatorul evenimentului (din linkul sesiunii), sesiunea (rol „post” și identificator de link), momentul „acum”. Rezultat: o aterizare sau nimic (pagina de link mort).

1. Vederea evenimentului și înregistrarea lui trebuie să existe, altfel nimic.
2. Din sesiune se citește codul postului; postul trebuie să existe în structura evenimentului și linkul sesiunii trebuie să fie viu în lista evenimentului (există, nu e oprit, nu a expirat, e al aceluiași post), altfel nimic.
3. Titularul postului este omul de pe el (dacă e); invitația lui este cea neoprită pentru acest post; `expires_at` este expirarea ei (gol dacă nu se găsește).
4. Aterizarea conține: evenimentul (`id`, `name`, `starts_on`, `ends_on`, `venue`); postul (`id`, `title`, `level` și eticheta nivelului, `responsibility`, locul de lucru, departamentul sau gol, identificatorul departamentului doar dacă departamentul e pornit, șeful: titlul postului-șef sau, dacă lipsește, textul „raportează la” al postului); numele omului sau gol; `expires_at`.

### 5.9 Intrările pe care le primesc acțiunile (parsare)

- Câmpurile de text vin ca text; orice altceva se tratează ca gol.
- `name` și `venue`: se taie la 300 de caractere, apoi se normalizează (EVN-03) și se verifică.
- `starts_on` și `ends_on`: se taie la 20 de caractere, apoi se normalizează ca textul; apoi trebuie să fie zile reale (EVN-05).
- `id` ascuns: trebuie să aibă forma `ev` plus 1 până la 4 cifre; altfel este tratat ca gol și acțiunea refuză cu `event_not_found`.
- `template`: cel mult 60 de caractere.
- `hours`: cel mult 4 caractere, citit ca număr; un text care nu e număr este refuzat de domeniu cu `bad_expiry` la fiecare invitație.
- `event` la comutare: cel mult 20 de caractere; `demo` sau un identificator.
- `to`: EVN-13.

## 6. Integrări și cazuri limită

### 6.1 Servicii externe și API-uri ale browserului

| Ce | Folosire | Rezervă |
|---|---|---|
| Secretul de semnare ([01](01-poarta-roluri-qr.md); variabilele de mediu `SCENA_SESSION_SECRET` și `SCENA_PASSWORD`, fără valori aici) | Semnează jetonul fiecărui link de invitație (același fel de jeton ca la coduri QR ale posturilor) | Fără secret (site neconfigurat), coloana „Link” a tabelului rămâne goală; poarta răspunde 503 la `/intra/<jeton>` |
| Desenarea codului QR (bibliotecă pe server, de declarat în [../02-stack-si-conventii.md](../02-stack-si-conventii.md)) | Cod QR pentru primele 12 invitații deschise din pagină | Dacă desenarea eșuează pentru un link, acel link rămâne doar cu butoanele „Copiază linkul” și „Deschide linkul” |
| API-ul de clipboard al browserului (copiere) | Butonul „Copiază linkul” | Dacă browserul refuză, apare un câmp doar de citire cu adresa întreagă, selectat la focalizare, ca să o copieze omul de mână |
| Cookie-uri | Evenimentul activ (`scena_eveniment`) și sesiunea de rol (de la poartă) | Fără cookie: demo |
| Magazia de date ([02](02-magazie-date.md)) | Evenimentele, jurnalul și contoarele stau în rândul magaziei; scrierea se face prin mecanismul de scriere cu blocare al modulului 02 | La eșecul scrierii acceptării la intrare, omul intră oricum |

Nu există apeluri către servicii externe (nicio invitație nu pleacă prin e-mail, SMS sau apel) și nu există cheie de API în acest modul.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Trei evenimente existente și se cere un al patrulea | `limit_events`; pe pagina „Eveniment nou” chenarul de erori conține oricum și acest mesaj; butonul „Eveniment nou” din listă nu apare |
| Același nume cu alte litere sau fără diacritice | `name_taken` |
| Început în trecut | `start_past`; ziua de azi e bună |
| Sfârșit gol | evenimentul ține o zi |
| Mai mult de 14 zile (de exemplu 1 decembrie până la 20 decembrie) | `too_long` |
| Mai multe greșeli deodată (nume gol, loc gol, dată prostă) | toate cele trei mesaje, odată |
| Se cere pasul 3, 4 sau 5 al unui eveniment fără șablon | pasul 2 cu mesajul „Alege mai întâi șablonul de organigramă.” |
| `pas` necunoscut (0, 6, text) | pagina de pornire |
| Identificator de eveniment necunoscut în adresă | 404 |
| Șablon schimbat după ce există oameni pe posturi sau invitații | `template_locked`; butoanele radio ale celorlalte șabloane sunt dezactivate |
| Același șablon ales din nou | trece fără schimbare |
| Nimeni nu e pe post și se alege alt șablon | trece; `edits` se golește |
| „Termină pregătirea” de două ori | a doua nu schimbă momentul |
| „Termină pregătirea” fără șablon | `no_template` |
| Cookie de eveniment spre un eveniment inexistent sau scris greșit | evenimentul activ este demo |
| Cookie de eveniment la o sesiune care nu e proprietar sau organizator | evenimentul activ este demo |
| Comutare la `demo` | cookie șters; merge la `to` (sau la listă) |
| Comutare la un identificator care nu există | înapoi la `/consola/evenimente?e=event_not_found`, fără cookie, fără mesaj vizibil (întrebare deschisă) |
| `to` cu `//`, `..`, `?`, adresă întreagă | se folosește lista de evenimente |
| Pagina de consolă fără suport de eveniment cât un eveniment pregătit e activ | cardul „Pagina asta arată doar evenimentul de demo” |
| Invitare în bloc fără nimeni pe post | zero trimise, zero refuzate; mesajul „Invitații făcute: 0. Refuzate: 0.” |
| Invitare în bloc a doua oară | zero trimise, zero refuzate |
| Invitare în bloc cu lista de linkuri plină | omul rămas este refuzat cu `too_many_links`, nimic nu se pierde pe tăcute |
| Un om fără post | nu e invitat; apare la „N-au intrat” cu starea „fără post” |
| Invitația expiră înainte de intrare | omul trece din „invitat” în „pe post” în „Gata de lucru” |
| Omul e revocat | dispare din „N-au intrat” și din totalul de oameni |
| Linkul invitației oprit | `/intra/<jeton>` răspunde 403, fără cookie; omul rămâne „pe post”; aterizarea `/eu/eveniment` arată pagina de link mort |
| Evenimentul e șters (reset) după emiterea linkului | `/intra/<jeton>` răspunde 403 |
| Sesiune de eveniment cere paginile evenimentului de demo | nu le deschide |
| `/eu/eveniment` fără sesiune de post sau cu link de demo | pagina „Linkul nu mai deschide nimic” |
| Pagina de pornire pentru un eveniment fără șablon | lipsesc „Structura evenimentului”, „Deschide Oameni…” și „Deschide Acreditările”; „Gata de lucru” spune „Alege un șablon, ca să existe posturi de verificat.” |
| Pagina are peste 12 departamente fără șef | primele 12, restul într-o secțiune pliată „Încă {n} departamente fără șef” |
| Peste 200 de posturi goale | pagina arată primele 200 și „Se văd primele {shown}; fișierul le are pe toate {n}.”; fișierul le are pe toate |
| Importul exemplului CSV într-un eveniment fără structură | exemplul este textul gol |

### 6.3 Precizări (câștigă asupra secțiunilor anterioare)

1. **Textele din domeniu și textele de pe ecran.** Fraza scurtă a domeniului (de exemplu „Numele e prea scurt.”) nu apare niciodată pe ecran; pe ecran se arată textul din tabelul 3.4.1.
2. **Un refuz nu schimbă nimic.** Niciun refuz nu scrie în magazie, nici măcar un contor sau un rând de jurnal.
3. **Valabilitatea invitației în bloc.** Interfața oferă doar 24 și 48 de ore; serverul acceptă orice număr între 1 și 48 (verificarea este a modulului 12), deci un client care trimite 36 funcționează, iar 0, 49 sau un text dă `bad_expiry` pentru fiecare invitație.
4. **Pagina trimite, nu cere scripturi.** Toate acțiunile merg ca formulare pe server; singurul cod de browser al modulului este copierea linkului, comutarea filelor din „Gata de lucru” și desenarea paginilor. Dacă o echipă preferă un client cu apeluri de rețea, trebuie să păstreze aceleași coduri și aceleași mesaje.
5. **Șabloanele vin din modulul 06.** Catalogul de șabloane și regulile de reducere sunt în [06](06-structura-decizii.md); acest modul le citește. În nivelul „Minim” (secțiunea 9) poate folosi un singur șablon (cel mai mic) până când 06 este gata, cu cifrele din 4.4 pentru acel șablon.
6. **Textele barei evenimentului, ale paginii „doar demo” și notele de la Oameni și Acreditări** sunt toate scrise în secțiunea 3.12 și aparțin acestui modul, deși apar în alte pagini. Textele paginii de structură a evenimentului sunt în [06](06-structura-decizii.md).
7. **Descrierile șabloanelor din meniul acestui modul** sunt cele din 4.4 (în română „Organigrama întreagă: 12 direcții, toate departamentele, șase scene.” etc.); diferă ca formulare de descrierile din constructor ([06](06-structura-decizii.md)), iar aici câștigă cele din 4.4.
8. **Numărul de departamente pornite este egal cu numărul de departamente** din 4.4: toate departamentele unui șablon sunt pornite.
9. **Sortarea cardurilor.** Cardul de demo este mereu primul; apoi evenimentele pregătite după `created_at`, cu `id` la egalitate.
10. **„Evenimente” în meniu nu poartă stare de activ.** Blocul de eveniment din meniul lateral arată doar numele și starea evenimentului activ.
11. **Un `id` ascuns invalid** la „Salvează”, „Folosește șablonul”, „Invită” sau „Termină” este tratat ca gol și acțiunea refuză cu `event_not_found`; destinația de întoarcere a refuzului este pagina evenimentului cerut dacă `id` e valid și lista de evenimente dacă nu.
12. **Linkul se poate deschide și de proprietar ori organizator** (ca să testeze): pagina `/eu/eveniment` citește rolul cu care a intrat linkul, chiar dacă browserul e conectat și cu parola. Un link de eveniment nu schimbă evenimentul activ.

## 7. Criterii de acceptare

### 7.1 Grupul de teste „detaliile evenimentului (pasul 1)”

- Dacă numele este „  Festivalul   de Toamnă ”, locul „ Cluj” cu linie nouă la sfârșit și zilele `2026-12-10` și `2026-12-12`, atunci verificarea trece, iar numele devine „Festivalul de Toamnă” și locul „Cluj”.
- Dacă lipsește ziua de sfârșit, atunci evenimentul ține o zi (sfârșit egal cu început).
- Dacă numele este gol, atunci apare `name_missing`.
- Dacă numele are 2 caractere („Ab”), atunci apare `name_short`.
- Dacă numele are 81 de caractere, atunci apare `name_long`.
- Dacă locul este doar spații, atunci apare `venue_missing`.
- Dacă locul are 81 de caractere, atunci apare `venue_long`.
- Dacă începutul este gol, atunci apare `date_bad`.
- Dacă începutul este `2026-02-30` (zi inexistentă), atunci apare `date_bad`.
- Dacă începutul este scris `10.12.2026`, atunci apare `date_bad`.
- Dacă începutul este `2026-11-01` și acum este 27 noiembrie 2026, atunci apare `start_past`.
- Dacă sfârșitul `2026-12-10` e înaintea începutului `2026-12-12`, atunci apare `end_before_start`.
- Dacă evenimentul ține de la `2026-12-01` la `2026-12-20`, atunci apare `too_long`.
- Dacă numele este gol, locul e gol și începutul e „nu”, atunci apar exact `date_bad`, `name_missing` și `venue_missing`, toate odată.
- Dacă începutul și sfârșitul sunt `2026-11-27` (ziua de azi), atunci verificarea trece.

### 7.2 Grupul de teste „crearea evenimentului”

- Dacă organizatorul creează un eveniment cu detalii bune, atunci există `ev1`, în stare `pregatire`, fără șablon, cu `setup_done_at` gol, `created_by` „organizator”, fără oameni, lista de evenimente are un element și jurnalul crește cu un rând `evenimente.created` cu `subject` `ev1`.
- Dacă proprietarul creează trei evenimente cu nume diferite, atunci ele sunt `ev1`, `ev2`, `ev3`, iar al patrulea este refuzat cu `limit_events`.
- Dacă se creează un al doilea eveniment cu numele „festivalul de toamna”, atunci este refuzat cu `name_taken`.
- Dacă o creare este refuzată (de exemplu nume gol), atunci nu se scrie niciun eveniment, iar următoarea creare reușită primește tot `ev1`.

### 7.3 Grupul de teste „accesul: doar organizatorul și proprietarul”

- Dacă sesiunea este organizator sau proprietar, atunci poate pregăti evenimente (crearea reușește).
- Dacă sesiunea este un șef de departament (post), un client, un artist, echipa sau lipsește, atunci nu poate; crearea este refuzată și nu se scrie niciun eveniment.
- Dacă un șef de departament încearcă să schimbe detaliile, să aleagă un șablon sau să încheie pregătirea, atunci fiecare pas este refuzat cu `not_allowed`.

### 7.4 Grupul de teste „pașii 1 și 2: detalii și șablon”

- Dacă se schimbă locul unui eveniment, atunci restul (șablonul) rămâne, iar numele luat de alt eveniment este refuzat cu `name_taken`, iar un identificator inexistent (`ev99`) cu `event_not_found`.
- Dacă se alege șablonul `conferinta`, atunci structura evenimentului are peste 20 de posturi, mai puțin de 959, și toate posturile sunt fără titular și fără angajator.
- Dacă se alege un șablon necunoscut, atunci apare `unknown_template`; dacă se alege din nou același șablon, atunci reușește.
- Dacă nimeni nu stă pe un post, atunci șablonul se poate schimba (de la `conferinta` la `concert-arena`); dacă apoi un om („Ana Test”) e pus pe un post de execuție, atunci revenirea la `conferinta` este refuzată cu `template_locked`.
- Dacă se încearcă încheierea unui eveniment fără șablon, atunci apare `no_template`; după alegerea șablonului încheierea reușește și `setup_done_at` este momentul cererii; a doua încheiere (la o secundă după) nu schimbă momentul.
- Dacă evenimentul n-are șablon, atunci pasul atins este 2; după alegerea șablonului, pasul atins este 3.

### 7.5 Grupul de teste „evenimentul în care lucrezi (cookie)”

- Dacă nu există cookie sau este gol, atunci evenimentul activ este demo, pentru organizator și proprietar.
- Dacă organizatorul sau proprietarul au cookie cu `ev1` și evenimentul există, atunci evenimentul activ este `ev1`; fără cookie revin la demo.
- Dacă cookie-ul este `ev9` (inexistent), `EV1`, `ev1;x`, `../ev1`, `demo`, 42, gol sau un obiect, atunci evenimentul activ este demo.
- Dacă sesiunea este un șef de departament, un client, un artist, echipa sau lipsește, atunci evenimentul activ este demo chiar cu cookie-ul `ev1`.
- Dacă se citesc identificatorii, atunci `ev1` și `ev12` sunt identificatori, iar `ev`, lipsa valorii nu sunt; numele cookie-ului este `scena_eveniment`.
- Dacă o pagină este `/consola/oameni`, `/consola/oameni/`, `/consola/acreditari`, `/consola/evenimente`, `/consola/evenimente/ev1` sau `/consola/evenimente/nou`, atunci se arată cu evenimentul activ.
- Dacă o pagină este `/control`, `/consola`, `/consola/venituri`, `/consola/structura`, `/consola/oameni-altceva`, `/consola/evenimente-x`, `/regie`, `/qr`, `/consola/poarta` sau o cale care nu se poate decoda, atunci arată doar evenimentul de demo.
- Dacă destinația unei întoarceri este `/control`, `/consola/oameni`, `/consola/evenimente/ev1` sau `/consola/venituri`, atunci se păstrează.
- Dacă destinația este `//evil.example`, `https://evil.example`, `/a/../b`, `/a?x=1`, `/a b`, `consola`, gol, `undefined`, un număr sau `/\evil`, atunci se folosește destinația de rezervă.

### 7.6 Grupul de teste „textele evenimentelor, în ambele limbi”

- Dacă există un cod de refuz al evenimentelor, atunci are text în română și în engleză, iar cheia lui este stabilă; un cod necunoscut dă mesajul general.
- Dacă există un pas (1 până la 5) sau un șablon, atunci are nume în ambele limbi, iar șablonul are și descriere.
- Dacă există o stare de așteptare din „Gata de lucru” (`fara_post`, `pe_post`, `invitat`), atunci are etichetă în ambele limbi.
- Dacă se cere meniul, atunci intrarea este „Evenimente” în română și „Events” în engleză.
- Dacă se verifică româna, atunci „Termină pregătirea”, „șef” în mesajul „Gata de lucru”, „caractere” în mesajul numelui scurt și „doar” în titlul paginii doar-demo sunt scrise cu diacriticele corecte.
- Dacă se citește mesajul paginii doar-demo, atunci conține locul `{name}` în ambele limbi, iar „Înapoi la evenimentul de demo” există în ambele limbi.

### 7.7 Grupul de teste „intrarea prin linkul unei invitații la un eveniment nou”

- Dacă un om invitat intră prima oară prin link, atunci răspunsul este 303 spre casa departamentului postului lui, vine un cookie de sesiune de rol, omul trece de „invitat” la „activ”, evenimentul de demo nu se schimbă (aceeași stare a oamenilor, octet cu octet), iar a doua intrare tot 303 și `accepted_at` rămâne cel dintâi.
- Dacă invitația a fost oprită, atunci intrarea răspunde 403, nu vine cookie, iar omul rămâne „pe post”.
- Dacă evenimentul a fost șters după emiterea linkului, atunci intrarea răspunde 403.
- Dacă se citește aterizarea unui om invitat, atunci conține evenimentul (identificator și nume), postul (identificator și titlu) și numele „Ana Test”; casa lui este `/eu/eveniment`; același link cerut pentru un eveniment inexistent (`ev9`) dă nimic; după oprirea invitației aterizarea dă nimic.
- Dacă o sesiune de post de eveniment cere `eu`, `control` sau `oameni` în magazia demo, atunci nu are voie la niciuna.
- Dacă un om invitat într-un eveniment intră, atunci aterizarea este casa departamentului postului lui, calea este permisă pentru sesiunea lui, `/eu/eveniment` este tot permisă, iar un link cu prefix de eveniment inexistent (`ev9-link-0001`) aterizează pe `/eu/eveniment`, niciodată într-un departament din demo.
- Dacă se cere vederea de invitat, atunci pentru sesiunea de post cu link de eveniment întoarce evenimentul și vederea lui; pentru organizator, proprietar, un post fără link de eveniment sau un post cu link spre un eveniment inexistent întoarce nimic.
- Dacă o sesiune de eveniment cere casa propriului departament în vederea evenimentului, atunci o poate vedea, nu poate vedea altul, iar casa are modul „eveniment” și arată titularul „Ana Test” pe postul lui; în magazia demo aceeași sesiune nu vede nimic.

### 7.8 Grupul de teste „izolarea evenimentului de demo”

- Dacă se parcurge asistentul întreg (creare, schimbare de loc, șablon `concert-arena`, import al exemplului, invitare în bloc, acceptarea tuturor invitațiilor, încheiere), atunci colecțiile evenimentului de demo (în afară de evenimente), contoarele (în afară de cele ale evenimentelor și ale secvenței jurnalului), rândurile de jurnal de dinainte, lista oamenilor din demo, titularii primelor 25 de posturi sunt aceiași, cu octet; demo are 959 de posturi, zero oameni, zero invitații.
- Dacă același parcurs s-a făcut, atunci importul a adăugat mai mult de 40 de oameni, invitarea a trimis mai mult de 40 de invitații, evenimentul e „gata de lucru” și acreditările evenimentului au mai mult de 40 de rânduri.
- Dacă se citește jurnalul după parcurs, atunci a crescut cu mai mult de 10 rânduri și fiecare rând nou are `subject` egal cu `ev1` sau început cu `ev1:`.
- Dacă magazia este reîncărcată dintr-un instantaneu, atunci evenimentul își păstrează numărul de oameni, are mai mult de 10 invitații și toate linkurile lui încep cu `ev1-link-`.

### 7.9 Grupul de teste „Gata de lucru: lista a ceea ce lipsește”

- Dacă evenimentul nu are șablon, atunci posturile sunt 0, oamenii 0 și `ready` este fals.
- Dacă evenimentul are șablon `conferinta` și nimeni, atunci numărul de posturi și cel de posturi goale sunt egale cu numărul posturilor structurii, oamenii sunt 0, nu e nimeni la „N-au intrat”, fiecare departament pornit e fără șef (și are post de șef), `ready` este fals.
- Dacă plafonul listei este 10, atunci lista de posturi goale are 10 elemente, dar `posts_empty` rămâne numărul întreg (pentru `festival-20k`).
- Dacă un om este pus pe postul de șef al unui departament, atunci departamentul iese din lista „fără șef”, numărul de departamente fără șef scade cu 1, iar posturile goale scad cu 1.
- Dacă sunt patru oameni (fără post, pe post, invitat, activ prin invitație acceptată), atunci „N-au intrat” are exact: „Fără Post” = `fara_post`, „Pe Post” = `pe_post`, „Invitat” = `invitat`, iar cel cu invitația făcută dar neacceptată e tot `invitat`; după acceptarea invitației „Activ” numărul de activi este 1 și cel din listă dispare.
- Dacă o invitație de o oră expiră (după două ore), atunci omul trece înapoi „pe post”; dacă omul este revocat, atunci nu mai e în listă și totalul de oameni e 0.
- Dacă toți șefii departamentelor (exemplul CSV al lui `conferinta`) sunt importați (cu un rând sărit) și li se face invitație (zero refuzate, atâtea trimise cât oameni) și toți acceptă, atunci nu mai e nimeni la „N-au intrat”, nu mai e niciun departament fără șef, `ready` este adevărat, `complete` este fals, iar posturile goale rămân peste zero; înainte de intrare `ready` e fals chiar dacă șefii sunt pe posturi.
- Dacă toate posturile structurii au câte un om cu invitație acceptată, atunci rezultatul are 0 posturi goale, `ready` adevărat și `complete` adevărat.
- Dacă se încarcă `festival-100k` cu toate cele 959 de posturi ocupate (importuri de câte 400) și se face invitare în bloc, atunci sunt trimise 959, refuzate 0 și 0 motive; toate linkurile (959) sunt vii; fiecare link deschide (e viu pentru post); iar înregistrarea evenimentului împreună cu rândurile lui de jurnal are sub 2 500 000 de caractere.
- Dacă lista de linkuri a evenimentului este umplută până la plafon (1000) și se mai invită un om, atunci invitarea e refuzată cu `too_many_links` (zero trimise, un refuz), lista rămâne la 1000, plafonul evenimentului este 1000, iar plafonul demo-ului este 200.
- Dacă se cere exportul pentru `festival-20k`, atunci numărul de linii de date este egal cu posturile goale plus departamentele fără șef plus oamenii care n-au intrat, iar numele fișierului este `scena-gata-de-lucru.csv`.

### 7.10 Grupul de teste „invitațiile în bloc”

- Dacă sunt doi oameni pe post și unul fără post, atunci prima invitare în bloc trimite 2 și refuză 0, a doua trimite 0 și refuză 0, și sunt exact 2 invitații în eveniment.

### 7.11 Grupul de teste „exemplul pentru pasul cu oamenii”

- Dacă se cere exemplul pentru `festival-20k`, atunci are mai mult de 5 linii; importat, sare exact 1 rând și adaugă mai mult de 3.
- Dacă evenimentul n-are structură, atunci exemplul este textul gol.

### 7.12 Grupul de teste „evenimentul văzut ca magazie”

- Dacă se cere vederea unui identificator necunoscut, atunci rezultatul este nul.
- Dacă se citește structura vederii, atunci este cea a șablonului, cu posturi goale (numele titularului gol, neprezent), iar orice scriere în posturi sau departamente dă eroare.
- Dacă evenimentul n-are șablon, atunci posturile și departamentele sunt 0.
- Dacă se adaugă un om în vedere, atunci apare în înregistrarea evenimentului (un om), nu în oamenii demo-ului (neschimbați), iar titularul postului este „Ana Test”, real.
- Dacă se importă un CSV cu un rând bun și unul greșit, atunci se adaugă 1 și se sare 1 în eveniment, iar în demo rămân 0.
- Dacă se pune un om pe un post care există doar în demo (nu în șablon), atunci este refuzat.
- Dacă un om se adaugă în vedere, atunci `oameni_seq` din magazia reală nu se schimbă, în vedere devine 1, secvența jurnalului e comună, ultimul rând din jurnalul real are `subject` începând cu `ev1:`, iar jurnalul vederii are rânduri și toate încep cu `ev1:`.

### 7.13 Grupul de teste „invitația unui eveniment nou”

- Dacă un om e invitat, atunci identificatorul linkului are forma `ev1-link-` plus 4 cifre, prefixul identifică evenimentul, linkul nu e în lista de linkuri a demo-ului și e în lista evenimentului.
- Dacă se verifică linkul, atunci este viu în vederea evenimentului și nu e viu în magazia reală.
- Dacă omul intră prima oară (la un minut după invitare), atunci starea trece de „invitat” la „activ”, invitația primește `accepted_at` egal cu acel moment, a doua intrare (încă un minut) nu mai acceptă nimic și nu schimbă momentul, iar invitațiile demo-ului rămân goale.
- Dacă postul e ocupat, atunci titularul este omul invitat; mutarea lui pe alt post de execuție reușește, iar punerea lui din nou pe postul pe care e deja e refuzată.
- Dacă un link are prefix de eveniment inexistent (`ev7-link-0001`), atunci nu are magazie; un link fără prefix sau lipsa linkului au magazia reală.

### 7.14 Scenariul de browser 06 „Eveniment nou, în cinci pași”

- Dacă organizatorul deschide `/consola/evenimente/nou`, atunci vede „Pasul 1 din 5”; completează numele „Festival E2E Test”, începutul `2027-08-05`, sfârșitul `2027-08-07`, locul „Cluj-Napoca” și apasă „Creează evenimentul și continuă”.
- Dacă evenimentul s-a creat, atunci se vede „Pasul 2 din 5”, iar bara evenimentului (rol „status”, numit „Evenimentul în care lucrezi”) conține „Festival E2E Test”.
- Dacă se bifează „Concert în arenă” și se apasă butonul de continuare, atunci se vede „Pasul 3 din 5”.
- Dacă la pasul 3 se apasă „Pune un exemplu” și „Previzualizează”, atunci apare „67 de adăugat, 1 de sărit. Nimic nu e scris încă.”; după „Confirmă importul” apare „67 oameni adăugați, 67 pe un post.”
- Dacă se apasă „Mai departe”, atunci se vede „Pasul 4 din 5”; apăsarea pe „Invită pe toți cei de pe post fără invitație” duce la o adresă cu `sent=67&refused=0`.
- Dacă se ia primul link „Deschide linkul”, atunci adresa lui începe cu `/intra/post.`.
- Dacă un telefon (390 x 844, atingere) deschide linkul, atunci ajunge la `/consola/departament/dep-<număr>` (șeful intră în casa departamentului), pagina conține „Ești în evenimentul pregătit „Festival E2E Test””, iar `/eu/eveniment` are titlul de nivel 1 „Ai intrat în „Festival E2E Test”” și nu depășește lățimea ecranului.
- Dacă organizatorul apasă „Mai departe”, atunci se vede „Pasul 5 din 5”, verdictul „Încă nu e gata de lucru.” (rol „status”) și în pagină apare numărul 529 (posturile șablonului).
- Dacă deschide `/consola/evenimente`, atunci pagina conține „Evenimentul de demo” și „Festival E2E Test”.
- Dacă deschide `/consola/oameni` cât evenimentul nou e activ, atunci cifrele din pagină conțin 67 și diferă de cele ale evenimentului de demo.
- Dacă apasă „Înapoi la evenimentul de demo” pe `/consola/evenimente/ev1?pas=5`, atunci bara „Evenimentul în care lucrezi” dispare, iar cifrele din `/consola/oameni` sunt exact cele de dinainte de parcurs.

### 7.15 Alte scenarii de browser care ating modulul

- Dacă se face „Pornește de la zero” (scenariul 13), atunci `/consola/evenimente` nu mai conține „Festival E2E Test”.
- Dacă un post (Director general) cere `/consola/evenimente` (scenariul 14, accesul), atunci poarta îl refuză; organizatorul vede `/consola/oameni` și nu vede `/eu`.

### 7.16 Ce nu se testează aici

Pagina de structură a evenimentului, cu redenumirea, ștergerea și adăugarea de post, previzualizarea, anularea și limitele ei (de exemplu cel mult 120 de schimbări) se testează în [06](06-structura-decizii.md). Importul CSV și formularul de adăugare a unui om se testează în [12](12-oameni.md).

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește modulul „Evenimente și linkuri de invitație” al aplicației Cue Drop, exact după fișierul „Modulul 05: Evenimente și linkuri de invitație”. Aplicația are deja poarta cu roluri și jetoane de intrare (modulul 01), magazia de date cu jurnal, contoare și instantaneu (modulul 02) și cadrul aplicației cu meniul consolei și RO/EN (modulul 03). Folosește stack-ul și convențiile din „02-stack-si-conventii”, aspectul din „03-design”, entitățile din „04-date” și regulile de acces din „05-roluri-si-acces”. Șabloanele de organigramă vin din modulul 06 (dacă nu există încă, folosește un singur șablon, cel mai mic, `conferinta`, cu cifrele din secțiunea 4.4), iar importul CSV, formularul de adăugare, invitația unui om, linkul copiat și starea unui om vin din modulul 12 (dacă nu există încă, scrie-le cât ai nevoie pentru testele din secțiunea 7, după regulile din EVN-21 și EVN-25).
>
> Lucrează în ordinea aceasta și oprește-te după fiecare pas ca să rulezi testele:
>
> 1. **Înregistrarea și regulile pașilor 1 și 2** (secțiunile 4.1, 5.1 EVN-02 până la EVN-08, 4.6): colecția de evenimente a magaziei, contorul, verificarea detaliilor cu toate motivele deodată, creare, schimbare de detalii, alegerea șablonului cu blocarea, încheierea, pasul atins, rândurile de jurnal. Testele din 7.1 până la 7.4.
> 2. **Vederea unui eveniment** (secțiunea 5.3, EVN-16, EVN-17, EVN-26): magazia așa cum o vede un eveniment (structura șablonului cu posturi goale, oamenii și terenul în înregistrarea evenimentului, contoare proprii, jurnal cu prefix), vederea unui link și vederea unui invitat, plafonul de linkuri de 1000. Testele din 7.8, 7.12 și 7.13.
> 3. **Evenimentul activ** (EVN-11 până la EVN-14, secțiunile 4.2 și 3.12): cookie-ul, citirea doar pentru proprietar și organizator, calea sigură, paginile care știu de evenimente, bara evenimentului și pagina „doar demo”. Testele din 7.5.
> 4. **„Gata de lucru”, invitarea în bloc, exemplul CSV și exportul** (EVN-21 până la EVN-25, secțiunile 5.5, 5.6, 5.7, 4.7). Testele din 7.9, 7.10 și 7.11.
> 5. **Ecranele** (secțiunea 3): lista, „Eveniment nou”, pagina evenimentului cu bara de pași și cei cinci pași, pagina de pornire, panoul „Gata de lucru” cu file, aterizarea `/eu/eveniment`, toate cu textele exacte în română și engleză, `data-testid` din secțiunea 3 și acțiunile din secțiunea 5.2 (A până la F). Acțiunile merg ca formulare pe server, fără să ceară scripturi.
> 6. **Intrarea prin link** (secțiunile 5.2 G, 5.8, EVN-15, EVN-18 până la EVN-20): partea de eveniment a rutei `/intra/<jeton>` și aterizarea. Testele din 7.7.
> 7. **Textele în ambele limbi** (secțiunile 3.4.1, 3.7.1, 4.4 și toate textele din 3): testele din 7.6.
> 8. **Parcursul întreg în browser** (7.14 și 7.15), cu un telefon de 390 px lățime pentru `/eu/eveniment`.
>
> Reguli ferme: (a) doar proprietarul și organizatorul pregătesc evenimente (EVN-01); (b) evenimentul de demo nu se schimbă niciodată din asistent (EVN-16); (c) nicio invitație nu pleacă prin e-mail, SMS sau apel; (d) un refuz nu scrie nimic (5.1, EVN-06); (e) evenimentul unei sesiuni de invitat vine din link, niciodată din cookie (EVN-15); (f) textele de interfață se copiază literă cu literă din secțiunea 3, cu diacritice corecte (ș și ț cu virgulă) și fără linie lungă (em dash) în nicio frază de interfață; (g) nu adăuga în acest modul pagina de structură a evenimentului și nici lansarea de bilete (module 06 și 23); (h) nu inventa cifre: cifrele de pe ecran vin din structura și oamenii evenimentului.
>
> Scrie teste pentru fiecare linie din secțiunea 7, cu datele din 4.5 (magazia demo, „acum” = 27 noiembrie 2026, ora 10:00 UTC, detaliile „Festivalul de Toamnă”). Gata înseamnă că toate testele trec, scenariul de browser din 7.14 trece cap-coadă și evenimentul de demo e identic înainte și după.

## 9. Prioritate la demo

**Important.** Evenimentele nu sunt nucleul demonstrației (nu apar pe hartă și nu cer vânzare), dar fac două lucruri care convin juriului: arată că aplicația nu e legată de un singur festival („un eveniment nou în cinci pași, cu invitații în QR”) și dau un eveniment activ de care are nevoie Event Control ([08](08-event-control.md)) ca să arate cum se pregătește terenul, plus un moment de demonstrație bun: organizatorul face un eveniment, arată un cod QR, un telefon îl scanează și omul intră în casa departamentului lui. Fără modulul acesta, restul demonstrației stă în picioare cu evenimentul de demo.

| Nivel | Ce intră | Timp estimat cu AI |
|---|---|---|
| Minim (important) | Înregistrarea evenimentului cu verificările pașilor 1 și 2 (EVN-02 până la EVN-08), un singur șablon, vederea unui eveniment (5.3), lista evenimentelor, „Eveniment nou” și pașii 1 și 2, comutarea evenimentului activ cu bara evenimentului (fără pagina „doar demo”), invitarea unui om (de la modulul 12) cu link în pagină, intrarea prin link și `/eu/eveniment`. Testele din 7.1 până la 7.5 și 7.12 până la 7.13. | 3 ore |
| Bun | Toți cei cinci șabloane, pașii 3, 4, 5 cu invitare în bloc, „Gata de lucru” cu cele trei liste și cifre, exemplul CSV, codurile QR, pagina „doar demo”, cardurile cu linia de stare, textele în ambele limbi. Testele din 7.6 până la 7.11. | plus 3 ore |
| Complet | Exportul CSV al listei „Gata de lucru”, plafonul de 1000 de linkuri cu testele pentru `festival-100k`, durabilitatea la reîncărcare, izolarea cu octet, scenariul de browser cu telefon (7.14), notele de pe paginile Oameni și Acreditări, finisarea cadrelor Figma. | plus 2 ore |

### Întrebări deschise (lăsate nedecise de cod)

1. Când o comutare cere un eveniment inexistent, acțiunea întoarce `?e=event_not_found` pe lista de evenimente, dar pagina listei nu citește parametrul `e`, deci nu se vede niciun mesaj. Codul nu decide dacă lista trebuie să arate mesajul.
2. Lista de alegere a valabilității invitației oferă doar 24 și 48 de ore, dar serverul acceptă orice număr de la 1 la 48. Codul nu spune dacă interfața trebuie să ofere și alte durate.
3. Un identificator de eveniment invalid într-un formular ascuns face ca refuzul să întoarcă pe o adresă fără identificator (`/consola/evenimente/?pas=...`); precizarea 11 fixează întoarcerea la listă, dar codul nu o face.
