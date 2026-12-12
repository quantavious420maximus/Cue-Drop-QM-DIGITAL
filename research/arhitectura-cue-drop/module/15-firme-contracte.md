# Modulul 15: Firme și contracte

Prioritate la demo: **important**. Depinde de: [12 Oameni](12-oameni.md). Folosește și: [02 Magazia de date](02-magazie-date.md) (colecțiile `firms`, `contracts`, `invoices`, jurnalul de evenimente, ceasul demo), [06 Structura și deciziile](06-structura-decizii.md) (departamentele, posturile cu câmpul „Angajator”, locurile de pe hartă, blocajul de ștergere), [08 Event Control](08-event-control.md) (panoul unui loc și al unei zone, ceasul simulat), [09 Consola: „Ce arde azi”](09-consola-semnale-creier.md) (problemele financiare), [10 QM](10-qm.md) (uneltele de firme și contracte), [16 Facturi, bugete, stoc și salarizare](16-facturi-bugete-stoc-salarizare.md) (facturile, bugetele, stocul, salarizarea; filele surori din antet), [18 Juridic](18-juridic.md) (clauze extrase din contracte).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md).
Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; unde dicționarul are și varianta engleză, ea este dată după bară, cu marcajul „EN”. Numele cu litere mici și liniuță jos (de exemplu `work_point_ids`, `in_derulare`) sunt denumiri de câmpuri sau de valori de date, adică nume pe care le alegem noi; nu sunt cod. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. „Conturile” sunt paginile de bani ale consolei (firme, contracte, facturi, bugete, stoc, salarizare); acest modul construiește primele două. „Ziua de referință” este 26 noiembrie 2026, ziua în jurul căreia sunt construite datele demo. Sumele sunt păstrate în bani întregi (1 leu = 100 de bani) și afișate în lei.

## 1. Scop

Modulul este partea „bani” a consolei care răspunde la întrebarea „cu cine lucrăm și pe ce hârtie”. Face șase lucruri:

1. **Registrul firmelor contractoare** la `/consola/firme`: cele 15 firme inventate (pază, curățenie și sanitar, catering, tehnic, medical, transport), cu codul fiscal fals `DEMO-0001`, persoana de contact, departamentul care o administrează, locurile unde lucrează, câte contracte au și câți oameni din organigramă îi are drept „Angajator”.
2. **Oamenii unei firme**: din lista de firme se deschide, sub tabel, lista posturilor al căror „Angajator” este firma aleasă, fiecare cu legătură spre pagina postului.
3. **Lista contractelor** la `/consola/contracte`: cele 51 de contracte (prestări sau concesiune) cu număr, părți, obiect, valoare demo, perioadă, stare și data semnării, filtrate după stare și după departament, cu căutare în tabel și cu o singură acțiune pe rând (mută contractul cu o treaptă).
4. **Pagina unui contract** la `/consola/contracte/<id>`: toate câmpurile contractului (număr, firmă, fel, departament, obiect, valoare, perioadă, stare, responsabil, loc, termene), partea „Semnarea” (data semnării, cine a semnat pentru organizator și pentru firmă, cu funcția) și facturile contractului.
5. **Ceasul conturilor**: momentul la care se citesc conturile este același moment simulat ca în Event Control, dus pe calendarul propriu al datelor de conturi; din cauza lui demo-ul arată la fel peste o săptămână ca azi.
6. **Datele de pornire ale conturilor**: firme, contracte și facturi construite determinist, o singură dată pe versiune, deasupra structurii (modulul 06), plus regula care leagă oamenii din organigramă de firmele lor.

Aceleași date sunt citite de alte module: QM (uneltele „firms_info” și „contracts_info”, dosarul cu câmp cu câmp), Event Control (panoul unui loc), Creierul (indexul de căutare), constructorul de organigramă (blocajul de ștergere).

### Non-scopuri

- Nu se creează, nu se șterg și nu se editează firme sau contracte din interfață. Singura schimbare scrisă de acest modul este starea unui contract (cu o treaptă înainte).
- Nu există stare „expirat” și nimic nu mută automat un contract când trece data de sfârșit. Starea „încheiat” se pune doar de mână.
- Nu se trimit e-mailuri, nu se generează PDF și nu se încarcă documente contractuale. Nu există semnătură electronică: „semnarea” este o dată de demo și două nume.
- Nu se mișcă bani. Facturile, aprobările lor, plata, bugetele, stocul și salarizarea sunt în [16 Facturi, bugete, stoc și salarizare](16-facturi-bugete-stoc-salarizare.md); acest modul doar arată facturile unui contract, în pagina contractului.
- Nu există date reale: nicio firmă reală, niciun cod fiscal real, nicio sumă reală. Tot ce se vede este marcat „Date de demo”.
- Nu se extrag clauze din text (aceea este [18 Juridic](18-juridic.md)); „clauzele” acestui modul sunt cele trei termene fixe de plată ale fiecărui contract.
- Nu se desenează grafice și nu se exportă CSV din aceste pagini.
- Nu se construiește filtrul „Operațional / Financiar” din „Ce cere atenție” (acela e în [09 Consola: „Ce arde azi”](09-consola-semnale-creier.md)); aici se descrie doar ce date din acest modul îl alimentează, la 5.9.

## 2. Cine îl folosește

Matricea completă este în [../05-roluri-si-acces.md](../05-roluri-si-acces.md). Pentru acest modul:

| Sesiune | Paginile de listă (`/consola/firme`, `/consola/contracte`) | Pagina unui contract | Schimbarea stării unui contract | Ce vede în plus / limite |
|---|---|---|---|---|
| Proprietar (parola) | da | da, orice contract | da | vede tot |
| Organizator (rol) | da | da, orice contract | da | vede tot |
| Post, șef de departament (nivel „șef departament”) | nu: pagina „Pagina nu există” (404) | da, doar contractele departamentului lui | nu | câmpurile pe care pagina le arată sunt toate din clasa „conturi”; nu vede alt departament |
| Post, director de direcție | nu (404) | da, contractele departamentelor direcției lui | nu | idem |
| Post, șef al unui departament financiar (departamentele 13, 14, 15, 16) sau directorul direcției lor | nu (404) | da, orice contract | nu | vede toate conturile prin QM și prin GraphQL |
| Post, șef de echipă sau executant | nu (404) | nu (404) | nu | nu are nimic din conturi; panoul unui loc îi arată doar stocul |
| Client, artist, echipă, marketing | blocat la poartă ([01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md)) | blocat la poartă | nu | niciun acces |

Reguli de reținut: paginile de listă cer dreptul „harta” (doar organizatorul și proprietarul). Pagina unui contract cere dreptul „oameni” (organizator, proprietar, șef de departament, director de direcție) și apoi verifică domeniul fiecărui contract; ce nu e în domeniu dă tot „Pagina nu există”, ca să nu confirme că există un contract al altcuiva. Acțiunea de schimbare a stării este a organizatorului și a proprietarului, executată în numele șefului departamentului contractului (5.6).

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (3), capturate din aplicația de referință:

- [/consola/contracte · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=23-2) · 1440x4386 · pagina 03 Bani
- [/consola/contracte/[id] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=24-2) · 1440x1139 · pagina 03 Bani
- [/consola/firme · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=21-2) · 1440x1686 · pagina 03 Bani
<!-- figma-end -->

### 3.1 Antetul comun al paginilor de conturi (firme și contracte; aceleași elemente și pe facturi, bugete, stoc, salarizare)

De sus în jos:

| Element | Text RO | Text EN | Poziție | Acțiune | `data-testid` |
|---|---|---|---|---|---|
| Titlul paginii (h1) | pe firme „Firme contractoare”; pe contracte „Contracte” | „Contractor firms”; „Contracts” | stânga sus | nimic | nu are |
| Eticheta de demo (insignă galbenă, lângă titlu) | „Date de demo” | „Demo data” | sub titlu | nimic | nu are |
| Navigația cu șase file | etichetă de navigație „Financiar”; file: „Firme”, „Contracte”, „Facturi”, „Bugete”, „Stoc”, „Salarizare” | etichetă „Finance”; file: „Firms”, „Contracts”, „Invoices”, „Budgets”, „Stock”, „Payroll” | sub titlu, stânga; pe telefon un singur rând care se derulează lateral, fila curentă adusă în vedere | fiecare filă e o legătură spre `/consola/<firme\|contracte\|facturi\|bugete\|stoc\|salarizare>`; fila curentă are atributul de pagină curentă; dacă un departament e ales, legătura păstrează `?dep=<id>` | nu are |
| Alegerea departamentului | etichetă (pentru cititor de ecran) „Departament”; prima opțiune „Financiar: toate departamentele”; apoi câte o opțiune „<cod> · <nume departament>” pentru fiecare departament care are buget sau contract, în ordinea numerică a numelui (de exemplu „13 · Finanțe și controlling”, „47 · Crowd management”) | „Department”; prima opțiune „Finance: all departments” | dreapta, pe același rând cu filele; pe telefon pe rând propriu, pe toată lățimea | la schimbarea alegerii se trimite imediat formularul (cerere GET cu `dep=<id>`, gol pentru toate); fără scripturi apare butonul „Arată” / „Show” | nu are |
| „Cum se citește” | „Cum se citește” (rezumat pliat) | „How to read this” | sub filele | se deschide/închide; conținutul: pe firme „Firmele și numerele lor de înregistrare sunt inventate (DEMO-0001 și așa mai departe), la fel ca sumele.” / EN „The firms and their registration numbers are invented (DEMO-0001 and so on), like the amounts.”; pe contracte întâi „Toate sumele, tarifele și stocurile de pe aceste pagini sunt valori de demo, inventate.” / EN „Every amount, rate and stock level on these pages is a demo value, invented.”, apoi „„Prestări”: firma lucrează pentru organizator, el plătește. „Concesiune”: firma plătește organizatorul pentru un loc.” / EN „"Services": the firm works for the organiser, who pays. "Concession": the firm pays the organiser for a place.” | nu are |

Alegerea departamentului nu este o ierarhie: un departament ales taie lista la contractele lui (5.4). Alegerea unui id care nu e departament al magaziei se ignoră (rămân toate).

### 3.2 `/consola/firme`

Scop: registrul firmelor și oamenii fiecăreia. Titlul filei din browser: „Firme · Cue Drop” / EN „Companies · Cue Drop”. Pagina este dinamică (nu se pune în cache) și se afișează în interiorul cadrului consolei.

De sus în jos:

1. Antetul comun (3.1).
2. **Rândul de cifre** (trei cartonașe, în această ordine; sub cartonaș apare o explicație doar la trecerea cursorului sau la focus, iar cartonașele cu explicație pot primi focus de la tastatură):
   - „Firme” / EN „Firms”: numărul de rânduri din tabel.
   - „Contracte” / EN „Contracts”: suma numerelor de contracte din rânduri; explicație: suma valorilor lor (valorile rândurilor, fără ciorne), în lei.
   - „Oameni (Angajator)” / EN „People (Employer)”: suma numerelor de oameni din rânduri.
   Numerele se scriu cu separatorul limbii (RO: 1.234; EN: 1,234). Cu toate firmele: 15, 51 (explicație „21.360.000 lei” RO / „RON 21,360,000” EN), 330.
3. **Tabelul firmelor**, un rând pe firmă, cu coloanele (antet RO / EN):

| Coloană | RO | EN | Conținut |
|---|---|---|---|
| 1 (rol principal) | „Firmă” | „Firm” | numele firmei, text îngroșat mediu |
| 2 | „Tip” | „Type” | tipul în limba curentă (RO: „Pază”, „Curățenie și sanitar”, „Catering”, „Tehnic”, „Medical”, „Transport”; EN: „Security”, „Cleaning and sanitation”, „Catering”, „Technical”, „Medical”, „Transport”) |
| 3 | „CUI (demo)” | „Tax number (demo)” | codul fiscal fals, de exemplu „DEMO-0001”; pe telefon se scrie cu eticheta coloanei în față |
| 4 | „Contact” | „Contact” | numele persoanei de contact; dedesubt, text mic și estompat: „<funcție>, <telefon>” (de exemplu „Coordonator contract, tel. demo 001”) |
| 5 | „Departament” | „Department” | numele departamentului care administrează firma (fără cod) |
| 6 | „Locuri” | „Places” | numele de afișare ale primelor trei locuri, separate prin virgulă; dacă firma are mai mult de trei, urmează o insignă „+<n>” (n = câte au rămas) |
| 7 (numeric) | „Contracte” | „Contracts” | numărul de contracte ale firmei (toate stările) vizibile în vederea curentă; dedesubt, pe ecran lat, valoarea contractelor care nu sunt ciorne, în lei; pe telefon se scrie cu eticheta coloanei |
| 8 | „Oameni (Angajator)” | „People (Employer)” | dacă firma are cel puțin un post: legătură „<n> posturi” / EN „<n> posts” spre `/consola/firme?firma=<id firmă>` (cu `&dep=<id>` dacă un departament e ales); dacă nu are niciunul: text estompat „fără personal în organigramă” / EN „no staff in the org chart” |

   Rândurile sunt în ordinea id-ului firmei (firma-01 până la firma-15). Nu are căutare și nu are limită de rânduri pe telefon.
4. **Panoul „Oamenii <firmă> în structură (<n>)”** (apare doar când adresa are `firma=<id>` și id-ul e al unui rând vizibil din tabel): titlul „Oamenii <nume firmă> în structură (<n>)” / EN „The people of <firm name> in the structure (<n>)”; sub titlu: „Posturile al căror „Angajator” e firma. Titularii sunt inventați.” / EN „The posts whose "Employer" is this firm. The holders are invented.” Conținut: listă pe două coloane (pe ecran lat; una pe telefon), câte un element pe post, în ordinea id-ului postului (comparare numerică în engleză): numele titularului ca legătură spre `/consola/post/<id post>` (id-ul codificat pentru adresă), apoi text estompat „, <titlul postului>, <numele locului postului>”. Maxim 80 de elemente; dacă sunt mai multe, dedesubt: „Primele 80 din <total>.” / EN „The first 80 of <total>.”. Un id de firmă fără oameni sau necunoscut: panoul apare doar dacă id-ul e al unui rând vizibil; pentru o firmă fără oameni (adresă scrisă de mână) panoul apare cu „(0)” și listă goală.
5. **Rândul „Vezi și”** (la capătul paginii, `data-testid` `tb-context`; etichetă „Vezi și” / „See also”): legături către pagini pe care sesiunea le poate deschide, în ordinea: „Venituri” (`tb-go-venituri`), „Raport” (`tb-go-raport`), „Logistică” (`tb-go-logistica`) / EN „Revenue”, „Report”, „Logistics”; titlul legăturii (atributul de explicație) este „Încasările zilei, pe ore și pe locuri.” / „The takings of the day, by hour and by place.”, „Rezumatul evenimentului, gata de tipărit.” / „The summary of the event, ready to print.”, „Sarcini, transporturi și programul scenelor.” / „Tasks, transports and the stage programme.”. O pagină pe care sesiunea nu o vede se omite.

Stări:

| Stare | Ce se vede |
|---|---|
| Gol | un departament ales fără nicio firmă și fără contracte: tabelul are doar antetul, cifrele sunt 0, 0 și 0 (fără text special de „gol”) |
| Încărcare | scheletul paginii (aceeași formă de pagină, fără date) cât timp serverul citește magazia |
| Eroare | nu are tratament propriu; o eroare de server se arată prin pagina de eroare a aplicației ([03 Cadrul aplicației: aspect, meniu, RO/EN, turul ghidat](03-cadru-limba-tur.md)) |
| Telefon (sub 40 rem, adică 640 px; cadrul aplicației trece la aspectul de telefon la 768 px, dar tabelele trec la rânduri pe două linii la 640 px) | fiecare rând devine o grupare pe două linii: numele firmei (îngroșat), apoi tip, „CUI (demo): …”, departament, „Contracte: <n>”, legătura de oameni; coloanele „Contact” și „Locuri” și valoarea în lei nu se văd; antetul tabelului dispare; filele sunt pe un rând derulabil |
| Fără drept | „Pagina nu există” (404, 3.6), pentru orice sesiune fără dreptul „harta” |

### 3.3 `/consola/contracte`

Scop: lista contractelor, filtrul după stare și mutarea stării cu o treaptă. Titlul filei: „Contracte · Cue Drop” / EN „Contracts · Cue Drop”.

De sus în jos:

1. Antetul comun (3.1).
2. **Panoul listei**, cu:
   - **Filtrul după stare**: navigație cu eticheta „Contracte după stare” / EN „Contracts by state”, cu cinci file care sunt legături: „Toate <n>” / EN „All <n>” (n = numărul tuturor contractelor din vederea curentă, adică după departament, înainte de filtrul de stare), apoi „Ciornă <n>”, „Semnat <n>”, „În derulare <n>”, „Încheiat <n>” / EN „Draft <n>”, „Signed <n>”, „In progress <n>”, „Closed <n>” (n = câte contracte din vederea curentă au acea stare). Legăturile sunt `/consola/contracte?stare=<ciorna|semnat|in_derulare|incheiat>` (cu `&dep=<id>` dacă e ales); „Toate” nu are `stare`. Fila curentă are atributul de pagină curentă. O valoare necunoscută a lui `stare` înseamnă „Toate”.
   - **Rezumat** (dreapta filtrului, text estompat): „<n> contracte” / EN „<n> contracts”, cu n = numărul rândurilor afișate (după filtru).
   - **Câmpul de căutare** „Caută în tabel” / EN „Search the table” (`data-testid` `table-search`; apare deasupra tabelului când tabelul are peste 20 de rânduri): ascunde în pagină, fără cerere, rândurile al căror text (inclusiv coloanele ascunse pe telefon) nu conține, fără deosebire de litere mari și mici, textul scris (tăiat la margini); cât timp se scrie ceva, rândurile ținute în rezervă pe telefon se arată toate. Dedesubt, pentru cititor de ecran (`data-testid` `table-search-status`): „Rânduri găsite: <n>” / EN „Rows found: <n>” cât timp e text în câmp, gol când câmpul e gol.
   - **Tabelul**, șase coloane, rânduri în ordinea id-ului contractului (ctr-001 …); fiecare rând are atributul `data-status` cu starea (`ciorna`, `semnat`, `in_derulare`, `incheiat`):

| Coloană | RO | EN | Conținut |
|---|---|---|---|
| 1 (rol principal) | „Contract” | „Contract” | numărul contractului ca legătură (`CTR-2026-033`) spre `/consola/contracte/<id>`, cu explicația „Deschide contractul: responsabil, termene și facturi” / EN „Open the contract: owner, terms and invoices”; dedesubt, pe ecran lat, text mic: „semnat <data>” / EN „signed <date>” sau, la ciornă, „nesemnat” / EN „not signed”; data în formă scurtă (3.3.1) |
| 2 (meta) | „Părți” | „Parties” | numele firmei; dedesubt, pe ecran lat, numele departamentului; explicația (la trecerea cursorului) „<responsabil (titlul postului)> · <numele locului>” |
| 3 | „Obiect” | „Subject” | obiectul contractului (textul în română în ambele limbi: nume de demo) |
| 4 (numeric, valoare) | „Valoare” | „Value” | valoarea în lei (3.3.1); explicația la cursor: „Facturat / plătit: <suma facturată>, plătit <suma plătită>” / EN „Invoiced / paid: <sum invoiced>, paid <sum paid>” |
| 5 | „Perioadă și termene” | „Period and terms” | „<început> până la <sfârșit>” / EN „<start> to <end>” în formă scurtă; explicația la cursor: termenele contractului separate prin „ · ”, fiecare „<nume termen> <dată>” (numele termenului în limba curentă: „Avans” / „Advance”, „Livrare și montaj” / „Delivery and set-up”, „Recepție și închidere” / „Acceptance and closing”) |
| 6 (acțiune) | „Stare” | „Status” | insigna cu starea; sub ea, dacă starea nu e „încheiat”, formularul acțiunii (3.3.2) |

   Culorile insignelor: ciornă neutră, semnat accent, în derulare verde, încheiat neutră. Etichetele: RO „Ciornă”, „Semnat”, „În derulare”, „Încheiat”; EN „Draft”, „Signed”, „In progress”, „Closed”.
   - Pe telefon se arată întâi 15 rânduri; sub tabel un buton „Arată încă <n>” / EN „Show <n> more” (n = rândurile rămase; `data-testid` `table-more`) care le arată pe toate.

#### 3.3.1 Formele de scriere ale sumelor și ale datelor pe aceste pagini

| Ce | RO | EN |
|---|---|---|
| Sumă | lei întregi fără „,00”, cu punct la mii: „880.000 lei”; cu bani nenuli: „1.234,50 lei” | formatul valutar britanic pentru RON: „RON 880,000”; cu bani nenuli două zecimale: „RON 1,234.50” |
| Dată scurtă (liste) | zi, lună abreviată, an, în fusul orar București: „2 apr. 2026”, „20 dec. 2026” | „2 Apr 2026”, „20 Dec 2026”; abrevierea exactă a lunii (de exemplu „sept.” sau „Sept”) vine din biblioteca de formatare a platformei și testele nu trebuie să depindă de ea |
| Dată în pagina contractului | luna în întregime: „4 aprilie 2026” | „4 April 2026” |
| Număr în rândul de cifre | „1.234” | „1,234” |

Pagina contractului scrie întotdeauna valoarea contractului ca „<număr cu punct la mii> lei” (în ambele limbi, fără „RON”), de exemplu „710.000 lei”; doar tabelul de facturi din aceeași pagină folosește forma din prima linie a tabelului de mai sus.

#### 3.3.2 Acțiunea de pe rând („mută cu o treaptă”)

Formular mic pe rândul contractului (hidden: `id` = id-ul contractului), cu un singur buton și, lângă el, răspunsul serverului (element cu rolul „status”, text mic: roșu pentru eroare, verde pentru reușită):

| Starea curentă | Textul butonului RO | EN | La apăsare |
|---|---|---|---|
| ciornă | „Marchează semnat” | „Mark as signed” | trimite direct; starea devine „semnat” |
| semnat | „Pune în derulare” | „Start” | trimite direct; starea devine „în derulare” |
| în derulare | „Încheie” | „Close” | deschide dialogul de confirmare (3.4); doar „Încheie contractul” trimite |
| încheiat | nu există buton | nu există buton | nimic |

Butonul „Marchează semnat” și „Pune în derulare” sunt ghost (secundare, mici); „Încheie” este secundar, mic. Cât timp cererea e în curs butonul e dezactivat. Mesaje: reușită „Starea e schimbată.” / EN „The status is changed.”; eroare „Contractul sau șeful departamentului nu există.” / EN „The contract or the head of the department does not exist.”, sau textul erorii domeniului (5.6). După reușită lista se reîncarcă: insigna și butonul se schimbă, cifrele din file se schimbă, iar un rând care nu mai corespunde filtrului activ dispare (mesajul de reușită dispare odată cu rândul).

Stări ale paginii:

| Stare | Ce se vede |
|---|---|
| Gol | filtru sau departament fără contracte: tabelul are doar antetul, rezumatul „0 contracte”, filele cu 0 (fără text special de „gol”) |
| Încărcare | scheletul paginii |
| Eroare | pagina de eroare a aplicației; erorile acțiunii sunt mesajul de lângă buton (mai sus) |
| Telefon (sub 640 px) | fiecare rând: numărul contractului (îngroșat, toată zona rândului e legătură), valoarea la dreapta, firma, apoi insigna de stare și butonul, aliniate la dreapta; coloanele „Obiect” și „Perioadă și termene”, textul „semnat …” și numele departamentului nu se văd; 15 rânduri, apoi „Arată încă <n>” |
| Fără drept | „Pagina nu există” (3.6) pentru orice sesiune fără dreptul „harta”; acțiunea cere rolul organizator sau proprietar: altfel răspunde „Rolul tău nu are voie să facă asta.” |

### 3.4 Dialogul „Închei contractul?”

Se deschide la „Încheie” (doar). Dialog modal de alertă, cu fundal întunecat (`data-testid` `scrim`), centrat pe ecran, cu lățimea maximă de 26 rem (pe telefon ocupă lățimea disponibilă minus 1 rem de margine):

| Element | RO | EN |
|---|---|---|
| Titlu | „Închei contractul <număr>?” (de exemplu „Închei contractul CTR-2026-033?”) | „Close contract <number>?” |
| Text | „Contractul cu <firma> trece în „Încheiat”. Nu mai poate fi pus înapoi în derulare.” | „The contract with <firm> becomes “Closed”. It cannot be put back in progress.” |
| Buton de închidere (iconiță X, colț; `data-testid` `dialog-close`) | etichetă „Închide” | „Close” |
| Buton secundar | „Renunț” | „Cancel” |
| Buton principal (distructiv) | „Încheie contractul” | „Close the contract” |

Comportament: focusul intră pe „Renunț”; Escape, clic pe fundal, iconița X și „Renunț” închid dialogul fără să trimită nimic și dau focusul înapoi butonului „Încheie”; Tab și Shift+Tab rămân în dialog; „Încheie contractul” trimite exact același formular, cu aceleași câmpuri ascunse. Fără scripturi, butonul trimite formularul direct, fără întrebare.

### 3.5 `/consola/contracte/<id>`

Scop: contractul întreg, semnarea și facturile lui. Titlul filei: „Contract · Cue Drop” (EN la fel). Id-ul din adresă se decodifică din adresă. Elementul exterior are `data-testid` `dosar-contract`.

De sus în jos:

1. **Legătura de întoarcere** (în afara părții care se încarcă): text „Contracte” / EN „Contracts”, spre `/consola/contracte`.
2. **Antet de pagină**: titlul (h1) „Contract <număr>” / EN „Contract <number>” (de exemplu „Contract CTR-2026-033”); sub el, trei elemente pe un rând: insigna de accent cu numele firmei; insigna neutră „Date de demo, inventate” / EN „Demo data, invented”; id-ul contractului ca text („ctr-033”).
3. **Cardul „Contractul”** (`data-testid` `dosar-sectiune-contract`; titlu „Contractul” / EN „The contract”): listă de definiții, câte un rând pe câmp, în ordinea de mai jos; fiecare rând are eticheta (cu prima literă mare) și valoarea (element cu `data-testid` `dosar-<cheia câmpului>`); pe ecran lat eticheta ocupă 15 rem, pe ecran îngust (sub 640 px) rândurile sunt una sub alta. Valorile care sunt o singură dată scurtă (sub 24 de caractere, fără virgulă) sunt puse într-un element de timp cu atributul datetime egal cu data ISO:

| Cheie (`data-testid` = „dosar-” + cheie) | Eticheta RO | Eticheta EN | Valoarea (exemplu pentru ctr-033) |
|---|---|---|---|
| `firm_id` | „Firma contractului” | „Firm of the contract” | numele firmei: „Sanitar Demo Șase SRL” |
| `kind` | „Felul contractului” | „Kind of contract” | RO „prestări” / „concesiune”; EN „services” / „concession” |
| `department_id` | „Departamentul contractului” | „Department of the contract” | numele departamentului: „Toalete și dușuri” |
| `subject` | „Obiectul contractului” | „Subject of the contract” | „Blocuri sanitare, închiriere și service” |
| `value` | „Valoarea contractului” | „Contract value” | „710.000 lei” |
| `start` | „Începutul contractului comercial” | „Start of the commercial contract” | RO „1 mai 2026”; EN „1 May 2026” |
| `end` | „Sfârșitul contractului comercial” | „End of the commercial contract” | RO „31 decembrie 2026”; EN „31 December 2026” |
| `status` | „Starea contractului” | „Contract status” | RO „Ciornă”, „Semnat”, „În derulare”, „Încheiat”; EN „Draft”, „Signed”, „In progress”, „Finished” (atenție: în listă EN scrie „Closed”, aici „Finished”) |
| `owner_post_id` | „Responsabilul contractului” | „Contract owner” | „<titular>, <titlul postului>”: „Nicoleta Zburdalnic, Șef bloc sanitar” |
| `work_point_id` | „Locul contractului” | „Place of the contract” | numele locului: „Bloc sanitar 1” |
| `terms` | „Termenele contractului” | „Contract terms” | RO „Avans 1 mai 2026, Livrare și montaj 31 mai 2026, Recepție și închidere 30 iulie 2026”; EN „Advance 1 May 2026, Delivery and set-up 31 May 2026, Acceptance and closing 30 July 2026”; dacă nu are termene: „nu este ținut” / EN „not held” |
| `number` | „Numărul contractului” | „Contract number” | „CTR-2026-033” |

4. **Cardul „Semnarea”** (`data-testid` `dosar-sectiune-semnare`; titlu „Semnarea” / EN „The signing”), aceeași formă de listă:

| Cheie | Eticheta RO | Eticheta EN | Valoarea (ctr-033) |
|---|---|---|---|
| `signed_at` | „Data semnării” | „Signing date” | RO „4 aprilie 2026”, EN „4 April 2026”; la ciornă RO „nesemnat încă, e ciornă”, EN „not signed yet, it is a draft” |
| `org_signatory_name` | „Cine a semnat pentru organizator” | „Who signed for the organiser” | „Maria Gâlgâitoru” |
| `org_signatory_role` | „Funcția semnatarului organizatorului” | „Role of the organiser signatory” | „Director servicii de amplasament” |
| `firm_signatory_name` | „Cine a semnat pentru firmă” | „Who signed for the firm” | „Cosmin Cătrănescu” |
| `firm_signatory_role` | „Funcția semnatarului firmei” | „Role of the firm signatory” | „Coordonator sanitar” |

5. **Cardul „Facturi (<n>)”** / EN „Invoices (<n>)” (n = numărul facturilor contractului): dacă n = 0, textul „Contractul nu are încă facturi.” / EN „The contract has no invoices yet.”; altfel un tabel cu coloanele „Număr”, „Emisă”, „Scadentă”, „Sumă” (numerică), „Stare” / EN „Number”, „Issued”, „Due”, „Amount”, „Status”; rânduri în ordinea id-ului facturii; numărul facturii este „DEMO-<id fără prefixul fct->” (de exemplu „DEMO-0007”); datele sunt în forma scurtă (3.3.1) în elemente de timp; suma în forma de la 3.3.1; starea este starea scrisă a facturii: RO „emisă”, „aprobată”, „plătită”; EN „issued”, „approved”, „paid” (o factură întârziată rămâne „emisă” aici: întârzierea se calculează doar pe pagina de facturi, [16 Facturi, bugete, stoc și salarizare](16-facturi-bugete-stoc-salarizare.md)).

Stări:

| Stare | Ce se vede |
|---|---|
| Gol | contract fără facturi (ciornă sau semnat): textul „Contractul nu are încă facturi.” |
| Încărcare | scheletul paginii, sub legătura „Contracte” |
| Ciornă | „Data semnării” spune „nesemnat încă, e ciornă”; semnatarii se arată oricum |
| Telefon | cardurile una sub alta; tabelul de facturi cu rânduri pe două linii |
| Fără drept sau contract din afara domeniului sau id necunoscut | „Pagina nu există” (3.6); legătura „Contracte” de sus rămâne vizibilă |
| Eroare | pagina de eroare a aplicației |

### 3.6 „Pagina nu există” (404)

Pagina comună a aplicației ([03 Cadrul aplicației: aspect, meniu, RO/EN, turul ghidat](03-cadru-limba-tur.md)), cu `data-testid` `not-found`: mică etichetă „Eroare 404” / EN „Error 404”, titlul „Pagina nu există” / EN „Page not found”, textul „Adresa nu există sau nu e deschisă pentru rolul tău.” / EN „This address does not exist, or it is not open to your role.”, butonul (`data-testid` `not-found-home`) „Înapoi la pagina ta” / EN „Back to your page” pentru o sesiune de rol, sau spre Event Control pentru proprietar. Același text pentru „nu există” și „nu e al tău”.

### 3.7 Locul acestor pagini în meniu

În meniul lateral, grupul „Bani” are intrarea „Financiar” / EN „Finance” care duce la `/consola/firme`; ea este ascunsă sesiunilor fără dreptul „harta”. Celelalte pagini de conturi se ajung prin cele șase file din antet. Pe pagina unui contract nu există file de conturi.

## 4. Date

Entitățile partajate sunt descrise în [../04-date.md](../04-date.md); aici sunt câmpurile pe care modulul le citește sau le scrie. Colecțiile `firms`, `contracts`, `invoices`, `budgets` sunt în magazie ([02 Magazia de date](02-magazie-date.md)).

### 4.1 Firma (`firms`, citită; scrisă doar de pornirea datelor)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text, `firma-` și două cifre | da | cheia | `firma-06` |
| `name` | text | da | numele; conține mereu cuvântul „Demo”; unic | „Sanitar Demo Șase SRL” |
| `kind` | una din `paza`, `curatenie`, `catering`, `tehnic`, `medical`, `transport` | da | ce face firma | `curatenie` |
| `cui` | text, `DEMO-` și patru cifre | da | cod fiscal fals, niciodată un CUI real | `DEMO-0006` |
| `contact` | obiect cu `name`, `role`, `email`, `phone` | da | persoana de contact; e-mailul se termină în `.example.test`; telefonul e „tel. demo” și trei cifre | „Cosmin Cătrănescu”, „Coordonator sanitar” |
| `department_id` | id de departament | da | departamentul care administrează firma | `dep-64` |
| `work_point_ids` | listă de id-uri de loc | da | locurile unde lucrează (doar cele care există în structură) | `bloc-sanitar-1` … `bloc-sanitar-8` |
| `synthetic` | adevărat | da | marcaj de date inventate | adevărat |

### 4.2 Contractul (`contracts`, citit; „stare” scrisă de acțiune)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text, `ctr-` și trei cifre | da | cheia; numărul rândului din tabelul de pornire, de la 1 | `ctr-033` |
| `firm_id` | id de firmă | da | firma cu care e contractul | `firma-06` |
| `kind` | `prestari` sau `concesiune` | da | `prestari`: firma lucrează, organizatorul plătește; `concesiune`: firma plătește organizatorului un loc (un stand) | `prestari` |
| `department_id` | id de departament | da | partea de conturi a căreia aparține | `dep-64` |
| `subject` | text | da | obiectul | „Blocuri sanitare, închiriere și service” |
| `value` | număr întreg, bani | da | valoarea de demo; mai mare ca 0 | 71000000 (710.000 lei) |
| `start`, `end` | dată `AAAA-LL-ZZ` | da | perioada; `start` nu e după `end` | `2026-05-01`, `2026-12-31` |
| `status` | `ciorna`, `semnat`, `in_derulare`, `incheiat` | da | starea scrisă | `in_derulare` |
| `owner_post_id` | id de post | da | postul care răspunde de contract | `64a.1` |
| `work_point_id` | id de loc | da | locul contractului; dacă locul din datele de pornire nu există, `central` | `bloc-sanitar-1` |
| `terms` | listă de `{label, due}` | da | termenele (clauzele) contractului | vezi 5.2 |

Magazia nu păstrează niciodată număr de contract, dată de semnare sau semnatari pe contract (regula FIR-09 și FIR-42): acestea se calculează la citire.

### 4.3 Înregistrarea contractului la citire (calculată, nu scrisă)

Câmpurile contractului din 4.2, plus:

| Câmp | Tip | Sens | Exemplu |
|---|---|---|---|
| `number` | text | `CTR-<anul începutului>-<trei cifre>` | `CTR-2026-033` |
| `signed_at` | dată sau nimic | ziua semnării; nimic la ciornă | `2026-04-04` |
| `org_signatory_post_id` | id de post | postul semnatarului organizatorului | `D9` |
| `org_signatory_name`, `org_signatory_role` | text | titularul și titlul postului | „Maria Gâlgâitoru”, „Director servicii de amplasament” |
| `firm_signatory_name`, `firm_signatory_role` | text | persoana de contact a firmei, cu funcția | „Cosmin Cătrănescu”, „Coordonator sanitar” |

### 4.4 Rândurile de citire ale listelor (calculate)

| Rând | Câmpuri |
|---|---|
| Rând de firmă | `firm` (firma întreagă), `department` (numele), `contracts` (câte contracte ale firmei sunt în vederea curentă), `value` (suma valorilor celor care nu sunt ciorne, în bani), `people` (câte posturi au „Angajator” egal cu numele firmei) |
| Rând de contract | `contract`, `firm` (nume), `department` (nume), `owner` (titlul postului responsabil), `place` (numele de afișare al locului), `invoiced` (suma facturilor contractului, bani), `paid` (suma celor plătite, bani) |

### 4.5 Alte entități citite

| Entitate | Ce se citește | Unde e definită |
|---|---|---|
| Post | `id`, `holder` (titularul), `title`, `level` (`directie_generala`, `director_directie`, `sef_departament`, `sef_echipa`, `executie`), `department_id`, `direction_id`, `work_point_id`, `employer` | [06 Structura și deciziile](06-structura-decizii.md) |
| Departament | `id`, `code` (două cifre), `name`, `direction_id` | [06 Structura și deciziile](06-structura-decizii.md) |
| Loc | `id`, `display_name` | [06 Structura și deciziile](06-structura-decizii.md) |
| Factură | `id`, `contract_id`, `issued`, `due`, `amount`, `status` (`emisa`, `aprobata`, `platita`) | [16 Facturi, bugete, stoc și salarizare](16-facturi-bugete-stoc-salarizare.md) |
| Ceasul demo | decalajul în minute și comutatorul „ceas oprit” al Event Control | [08 Event Control](08-event-control.md) |
| Contor de versiune | `financiar_seed_version` | [02 Magazia de date](02-magazie-date.md) |

### 4.6 Forma înregistrării scrise de acțiune (jurnal)

La fiecare schimbare reușită de stare se adaugă un eveniment în jurnalul de evenimente ([02 Magazia de date](02-magazie-date.md)):

| Câmp | Valoare |
|---|---|
| `type` | `financiar.contract_status` |
| `actor` | id-ul postului șefului de departament în numele căruia s-a făcut schimbarea (de exemplu `F64`) |
| `subject` | `contract:<id contract>` (de exemplu `contract:ctr-033`) |
| `data` | `contract_id`, `from` (starea veche), `to` (starea nouă), `work_point_id` (locul contractului), `department_id` |
| `synthetic` | adevărat |
| `at` | momentul real al serverului (nu momentul conturilor) |
| `id`, `seq` | puse de jurnal (id unic, număr crescător) |

Nu se scrie nicio decizie în registrul deciziilor pentru schimbarea stării unui contract (spre deosebire de aprobările facturilor din modulul 16).

### 4.7 Datele demo exacte

Toate cele de mai jos sunt valorile construite de pornirea determinist la o magazie nouă (structura din modulul 06 trebuie să existe întâi). Sumele sunt în lei în tabele (în magazie sunt bani: înmulțiți cu 100).

**Totaluri.** 15 firme, 51 de contracte, 150 de facturi, 26 de bugete. Contracte după stare: 3 ciorne, 4 semnate, 30 în derulare, 14 încheiate. După fel: 48 de prestări, 3 concesiuni (ctr-022, ctr-023, ctr-027). Valoarea tuturor contractelor: 21.720.000 lei; fără ciorne (ctr-008, ctr-015, ctr-042, adică 150.000 + 120.000 + 90.000 lei): 21.360.000 lei. Oamenii legați de firme în organigramă: 330 din cele 959 de posturi; ceilalți 629 au „Angajator” „Organizator”.

#### 4.7.1 Cele 15 firme

| id | nume | tip | CUI | departament (id, nume) | contracte | valoare fără ciorne (lei) | oameni (Angajator) |
|---|---|---|---|---|---|---|---|
| firma-01 | Paza Demo Unu SRL | Pază (paza) | DEMO-0001 | dep-47, Crowd management | 6 | 2.710.000 | 34 |
| firma-02 | Medic Demo Doi SRL | Medical (medical) | DEMO-0002 | dep-49, Medical | 4 | 890.000 | 0 |
| firma-03 | Scena Demo Trei SRL | Tehnic (tehnic) | DEMO-0003 | dep-29, Producție de scenă | 6 | 4.760.000 | 126 |
| firma-04 | Gustări Demo Patru SRL | Catering (catering) | DEMO-0004 | dep-61, Food Court | 3 | 1.090.000 | 15 |
| firma-05 | Curat Demo Cinci SRL | Curățenie și sanitar (curatenie) | DEMO-0005 | dep-63, Curățenie | 3 | 745.000 | 20 |
| firma-06 | Sanitar Demo Șase SRL | Curățenie și sanitar (curatenie) | DEMO-0006 | dep-64, Toalete și dușuri | 3 | 1.090.000 | 24 |
| firma-07 | Paza Demo Nord SRL | Pază (paza) | DEMO-0007 | dep-54, Operațiuni porți | 4 | 1.065.000 | 20 |
| firma-08 | Lumini Demo Alfa SRL | Tehnic (tehnic) | DEMO-0008 | dep-32, Lumini | 4 | 1.230.000 | 36 |
| firma-09 | Structuri Demo Beta SRL | Tehnic (tehnic) | DEMO-0009 | dep-34, Rigging și structuri | 3 | 1.510.000 | 0 |
| firma-10 | Energie Demo Gamma SRL | Tehnic (tehnic) | DEMO-0010 | dep-39, Energie și combustibil | 3 | 1.500.000 | 0 |
| firma-11 | Catering Demo Delta SRL | Catering (catering) | DEMO-0011 | dep-61, Food Court | 2 | 630.000 | 15 |
| firma-12 | Băuturi Demo Eta SRL | Catering (catering) | DEMO-0012 | dep-60, Baruri și băuturi | 4 | 2.620.000 | 40 |
| firma-13 | Deșeuri Demo Epsilon SRL | Curățenie și sanitar (curatenie) | DEMO-0013 | dep-65, Deșeuri și mediu | 2 | 470.000 | 0 |
| firma-14 | Transport Demo Șapte SRL | Transport (transport) | DEMO-0014 | dep-55, Mobilitate public și parcări | 2 | 720.000 | 0 |
| firma-15 | Navetă Demo Opt SRL | Transport (transport) | DEMO-0015 | dep-25, Transport artiști | 2 | 330.000 | 0 |

Contactul, e-mailul, telefonul și locurile fiecărei firme (e-mailul este „contact@” și numele firmei fără „SRL”, cu litere mici, fără diacritice, cu liniuță între cuvinte, și „.example.test”; telefonul este „tel. demo” și numărul firmei pe trei cifre; numele de contact sunt cele inventate cu numărul 1500 plus indicele firmei, de la 0, după regula numelor din [06 Structura și deciziile](06-structura-decizii.md)):

| id | persoana de contact | funcția contactului | e-mail | telefon | locurile (id-uri de loc, în ordinea afișată) |
|---|---|---|---|---|---|
| firma-01 | Sânziana Hățișanu | Coordonator contract | contact@paza-demo-unu.example.test | tel. demo 001 | sector-1, sector-2, sector-3, sector-4, central |
| firma-02 | Horia Perișor | Medic coordonator | contact@medic-demo-doi.example.test | tel. demo 002 | sector-2, sector-3, punct-info-1, central |
| firma-03 | Irina Bălăbănel | Șef producție | contact@scena-demo-trei.example.test | tel. demo 003 | scena-1, scena-2, scena-3, scena-4, scena-5, scena-6 |
| firma-04 | Adrian Licuricescu | Manager food | contact@gustari-demo-patru.example.test | tel. demo 004 | stand-1, stand-2, stand-3, stand-4, stand-5, stand-6, stand-7, stand-8, stand-9, stand-10 |
| firma-05 | Larisa Ciripescu | Șef echipă curățenie | contact@curat-demo-cinci.example.test | tel. demo 005 | sector-1, sector-2, sector-3, sector-4 |
| firma-06 | Cosmin Cătrănescu | Coordonator sanitar | contact@sanitar-demo-sase.example.test | tel. demo 006 | bloc-sanitar-1, bloc-sanitar-2, bloc-sanitar-3, bloc-sanitar-4, bloc-sanitar-5, bloc-sanitar-6, bloc-sanitar-7, bloc-sanitar-8 |
| firma-07 | Nicoleta Jucăușescu | Șef de tură porți | contact@paza-demo-nord.example.test | tel. demo 007 | poarta-1, poarta-2, poarta-3, poarta-4 |
| firma-08 | Răzvan Șoptescu | Designer lumini | contact@lumini-demo-alfa.example.test | tel. demo 008 | scena-1, scena-2, scena-3 |
| firma-09 | Elena Dumbrăvescu | Șef montaj | contact@structuri-demo-beta.example.test | tel. demo 009 | scena-1, scena-2, scena-3, scena-4 |
| firma-10 | Dorian Pufulescu | Inginer de energie | contact@energie-demo-gamma.example.test | tel. demo 010 | central, scena-1, scena-2 |
| firma-11 | Georgiana Nostimescu | Manager de cont | contact@catering-demo-delta.example.test | tel. demo 011 | stand-6, stand-7, stand-8, stand-9, stand-10 |
| firma-12 | Silviu Dăngănel | Manager de cont | contact@bauturi-demo-eta.example.test | tel. demo 012 | bar-1, bar-2, bar-3, bar-4, bar-5, bar-6, bar-7, bar-8 |
| firma-13 | Paula Moțăitoru | Coordonator deșeuri | contact@deseuri-demo-epsilon.example.test | tel. demo 013 | sector-3, sector-4, poarta-2 |
| firma-14 | Nelu Umbrelaru | Dispecer | contact@transport-demo-sapte.example.test | tel. demo 014 | poarta-2, poarta-3 |
| firma-15 | Cristina Ghiocelu | Dispecer | contact@naveta-demo-opt.example.test | tel. demo 015 | central |

Numele de afișare ale locurilor (din structură): `central` „Comandă”; `sector-1` „Zona Beach, Please! Stage”, `sector-2` „Zona Nibiru Arena”, `sector-3` „Centru și Food Corner”, `sector-4` „Zona Essence și est”; `scena-1` „Beach, Please! Stage”, `scena-2` „Essence Stage”, `scena-3` „Nibiru Arena”, `scena-4` „The Fool Stand-up Comedy”, `scena-5` „Eclipse Music Spot”, `scena-6` „The Bus”; `poarta-1` „Intrarea de nord-vest”, `poarta-2` „Fast Lane nord-vest”, `poarta-3` „Intrarea de sud-est”, `poarta-4` „Fast Lane sud-est”; `punct-info-1` „Info”; `bar-1` „Bar VIP”, `bar-2` până la `bar-7` „Bar 2” până la „Bar 7”, `bar-8` „Coffee / Bar”; `stand-1` până la `stand-10` „Food Corner 1” până la „Food Corner 10”; `bloc-sanitar-1` până la `bloc-sanitar-8` „Bloc sanitar 1” până la „Bloc sanitar 8”.

În rândul de firmă din listă, coloana „Locuri” arată primele trei nume din lista firmei: de exemplu pentru Paza Demo Unu „Zona Beach, Please! Stage, Zona Nibiru Arena, Centru și Food Corner” și insigna „+2”.

#### 4.7.2 Cele 51 de contracte

| id | număr | firma | fel | dep. | obiect | valoare (lei) | început | sfârșit | stare | loc (id) |
|---|---|---|---|---|---|---|---|---|---|---|
| ctr-001 | CTR-2026-001 | firma-01 | prestări | dep-47 | Stewarzi și crowd control în sectoare | 880.000 | 2026-05-01 | 2026-12-20 | în derulare | sector-1 |
| ctr-002 | CTR-2026-002 | firma-01 | prestări | dep-47 | Pază fronturi de scenă | 540.000 | 2026-05-01 | 2026-12-20 | în derulare | scena-1 |
| ctr-003 | CTR-2026-003 | firma-01 | prestări | dep-46 | Pază perimetru și patrulare | 640.000 | 2026-04-15 | 2026-10-15 | încheiat | central |
| ctr-004 | CTR-2026-004 | firma-01 | prestări | dep-46 | Pază depozite și marfă | 210.000 | 2026-04-15 | 2026-12-31 | în derulare | central |
| ctr-005 | CTR-2026-005 | firma-01 | prestări | dep-47 | Echipă de intervenție rapidă | 180.000 | 2026-12-01 | 2027-01-15 | semnat | sector-3 |
| ctr-006 | CTR-2026-006 | firma-02 | prestări | dep-49 | Puncte medicale în sectoare | 520.000 | 2026-05-10 | 2026-12-31 | în derulare | sector-2 |
| ctr-007 | CTR-2026-007 | firma-02 | prestări | dep-49 | Ambulanță de gardă, 5 zile | 260.000 | 2026-06-01 | 2026-10-20 | încheiat | central |
| ctr-008 | CTR-2026-008 | firma-02 | prestări | dep-49 | Cabinet medical mobil | 150.000 | 2026-12-05 | 2027-01-10 | ciornă | punct-info-1 |
| ctr-009 | CTR-2026-009 | firma-03 | prestări | dep-29 | Scenă principală, structură și pardoseală | 1.450.000 | 2026-04-01 | 2026-11-30 | în derulare | scena-1 |
| ctr-010 | CTR-2026-010 | firma-03 | prestări | dep-29 | Scene secundare 2 și 3 | 980.000 | 2026-04-01 | 2026-11-30 | în derulare | scena-2 |
| ctr-011 | CTR-2026-011 | firma-03 | prestări | dep-29 | Scene mici 4, 5 și 6 | 460.000 | 2026-04-01 | 2026-10-31 | încheiat | scena-4 |
| ctr-012 | CTR-2026-012 | firma-03 | prestări | dep-29 | Sistem de acoperire pentru scena 3 | 220.000 | 2026-12-01 | 2027-01-31 | semnat | scena-3 |
| ctr-013 | CTR-2026-013 | firma-08 | prestări | dep-32 | Lumini scenă principală | 690.000 | 2026-05-15 | 2026-12-15 | în derulare | scena-1 |
| ctr-014 | CTR-2026-014 | firma-08 | prestări | dep-32 | Lumini scene 2 și 3 | 410.000 | 2026-05-15 | 2026-10-31 | încheiat | scena-2 |
| ctr-015 | CTR-2026-015 | firma-08 | prestări | dep-32 | Efecte speciale de seară | 120.000 | 2026-12-10 | 2027-01-20 | ciornă | scena-1 |
| ctr-016 | CTR-2026-016 | firma-09 | prestări | dep-34 | Rigging și structuri suspendate | 760.000 | 2026-05-01 | 2026-12-31 | în derulare | scena-1 |
| ctr-017 | CTR-2026-017 | firma-09 | prestări | dep-34 | Turn de comandă și platforme de public | 340.000 | 2026-05-01 | 2026-10-15 | încheiat | central |
| ctr-018 | CTR-2026-018 | firma-10 | prestări | dep-39 | Generatoare și distribuție de energie | 820.000 | 2026-04-20 | 2026-12-20 | în derulare | central |
| ctr-019 | CTR-2026-019 | firma-10 | prestări | dep-39 | Combustibil pentru generatoare | 390.000 | 2026-04-20 | 2026-12-20 | în derulare | central |
| ctr-020 | CTR-2026-020 | firma-04 | prestări | dep-61 | Aprovizionare standuri food, marfă de bază | 560.000 | 2026-05-20 | 2026-12-31 | în derulare | stand-3 |
| ctr-021 | CTR-2026-021 | firma-04 | prestări | dep-61 | Echipamente de gătit și frigidere | 230.000 | 2026-05-20 | 2026-10-31 | încheiat | stand-1 |
| ctr-022 | CTR-2026-022 | firma-04 | concesiune | dep-61 | Concesiune standuri 1 până la 5, taxă fixă | 300.000 | 2026-06-01 | 2026-12-31 | în derulare | stand-2 |
| ctr-023 | CTR-2026-023 | firma-11 | concesiune | dep-61 | Concesiune standuri 6 până la 10, taxă fixă | 360.000 | 2026-06-01 | 2026-12-31 | în derulare | stand-8 |
| ctr-024 | CTR-2026-024 | firma-11 | prestări | dep-61 | Livrări de produse proaspete | 270.000 | 2026-06-10 | 2026-12-20 | în derulare | stand-7 |
| ctr-025 | CTR-2026-025 | firma-12 | prestări | dep-60 | Aprovizionare băuturi pentru 8 baruri | 1.250.000 | 2026-05-25 | 2026-12-31 | în derulare | bar-3 |
| ctr-026 | CTR-2026-026 | firma-12 | prestări | dep-60 | Dozatoare, frigidere și gheață | 310.000 | 2026-05-25 | 2026-10-20 | încheiat | bar-1 |
| ctr-027 | CTR-2026-027 | firma-12 | concesiune | dep-60 | Drept de vânzare băuturi, taxă de locație | 420.000 | 2026-06-01 | 2026-12-31 | în derulare | bar-5 |
| ctr-028 | CTR-2026-028 | firma-12 | prestări | dep-60 | Barmani și personal de servire | 640.000 | 2026-06-15 | 2026-12-31 | în derulare | bar-2 |
| ctr-029 | CTR-2026-029 | firma-05 | prestări | dep-63 | Curățenie sectoare, ture de zi și noapte | 470.000 | 2026-05-01 | 2026-12-31 | în derulare | sector-2 |
| ctr-030 | CTR-2026-030 | firma-05 | prestări | dep-63 | Curățenie după eveniment și predare teren | 180.000 | 2026-12-14 | 2027-01-15 | semnat | sector-1 |
| ctr-031 | CTR-2026-031 | firma-13 | prestări | dep-65 | Colectare și sortare deșeuri | 330.000 | 2026-05-01 | 2026-12-20 | în derulare | sector-4 |
| ctr-032 | CTR-2026-032 | firma-13 | prestări | dep-65 | Containere și recipiente de reciclare | 140.000 | 2026-04-25 | 2026-10-31 | încheiat | sector-3 |
| ctr-033 | CTR-2026-033 | firma-06 | prestări | dep-64 | Blocuri sanitare, închiriere și service | 710.000 | 2026-05-01 | 2026-12-31 | în derulare | bloc-sanitar-1 |
| ctr-034 | CTR-2026-034 | firma-06 | prestări | dep-64 | Dușuri și toalete pentru camping | 230.000 | 2026-06-01 | 2026-10-31 | încheiat | bloc-sanitar-5 |
| ctr-035 | CTR-2026-035 | firma-06 | prestări | dep-64 | Golire și igienizare cu cisterne | 150.000 | 2026-05-01 | 2026-12-31 | în derulare | bloc-sanitar-3 |
| ctr-036 | CTR-2026-036 | firma-07 | prestări | dep-54 | Control acces la porți | 590.000 | 2026-05-01 | 2026-12-20 | în derulare | poarta-1 |
| ctr-037 | CTR-2026-037 | firma-07 | prestări | dep-54 | Percheziții și detecție la intrare | 270.000 | 2026-05-01 | 2026-10-15 | încheiat | poarta-2 |
| ctr-038 | CTR-2026-038 | firma-07 | prestări | dep-54 | Gestionarea cozilor și culoare dedicate | 120.000 | 2026-12-01 | 2027-01-10 | semnat | poarta-3 |
| ctr-039 | CTR-2026-039 | firma-14 | prestări | dep-55 | Autobuze de legătură, parcări și drop-off | 480.000 | 2026-06-01 | 2026-12-20 | în derulare | poarta-2 |
| ctr-040 | CTR-2026-040 | firma-14 | prestări | dep-55 | Dirijare trafic și parcare păzită | 240.000 | 2026-06-01 | 2026-10-31 | încheiat | poarta-3 |
| ctr-041 | CTR-2026-041 | firma-15 | prestări | dep-25 | Transport artiști, aeroport și hotel | 330.000 | 2026-06-01 | 2026-12-20 | în derulare | central |
| ctr-042 | CTR-2026-042 | firma-15 | prestări | dep-25 | Vehicule de rezervă pentru backstage | 90.000 | 2026-12-01 | 2027-01-15 | ciornă | central |
| ctr-043 | CTR-2026-043 | firma-02 | prestări | dep-49 | Stoc de medicamente și consumabile | 110.000 | 2026-05-10 | 2026-12-31 | în derulare | punct-info-1 |
| ctr-044 | CTR-2026-044 | firma-03 | prestări | dep-31 | Sisteme audio pentru scena principală | 880.000 | 2026-04-10 | 2026-12-10 | în derulare | scena-1 |
| ctr-045 | CTR-2026-045 | firma-03 | prestări | dep-33 | Ecrane LED și proiecție | 770.000 | 2026-04-10 | 2026-12-10 | în derulare | scena-1 |
| ctr-046 | CTR-2026-046 | firma-08 | prestări | dep-33 | Cabluri video și comandă de imagine | 130.000 | 2026-04-10 | 2026-10-25 | încheiat | scena-2 |
| ctr-047 | CTR-2026-047 | firma-09 | prestări | dep-38 | Garduri, porți și împrejmuiri temporare | 410.000 | 2026-04-25 | 2026-12-31 | în derulare | poarta-1 |
| ctr-048 | CTR-2026-048 | firma-10 | prestări | dep-41 | Iluminat de amplasament și turnuri | 290.000 | 2026-05-05 | 2026-12-31 | în derulare | sector-3 |
| ctr-049 | CTR-2026-049 | firma-05 | prestări | dep-63 | Consumabile și echipament de curățenie | 95.000 | 2026-05-01 | 2026-10-31 | încheiat | sector-4 |
| ctr-050 | CTR-2026-050 | firma-01 | prestări | dep-46 | Sisteme de supraveghere video | 260.000 | 2026-04-15 | 2026-12-31 | în derulare | central |
| ctr-051 | CTR-2026-051 | firma-07 | prestări | dep-54 | Detectoare și echipament de verificare | 85.000 | 2026-04-20 | 2026-09-30 | încheiat | poarta-4 |

Numărul, data semnării, responsabilul, semnatarul organizatorului și facturile fiecărui contract (semnatarul firmei este mereu persoana de contact a firmei din 4.7.1; „nesemnat” înseamnă ciornă):

| id | data semnării | responsabil (post, nume, funcție) | semnatar organizator (post, nume, funcție) | facturi (număr) | facturat (lei) | plătit (lei) |
|---|---|---|---|---|---|---|
| ctr-001 | 2026-04-02 | 47a.1, Rareș Fâlfâitoru, Șef sector public | D7, Corina Gogoșaru, Director siguranță operațională | 2 | 586.600 | 586.600 |
| ctr-002 | 2026-04-04 | 47a.1, Rareș Fâlfâitoru, Șef sector public | F47, Ecaterina Țârâitoru, Crowd Safety Manager | 3 | 405.000 | 405.000 |
| ctr-003 | 2026-03-09 | 46a.1, Viorica Perișor, Șef dispozitiv pază | F46, Emanuel Hățișanu, Manager securitate | 4 | 640.000 | 640.000 |
| ctr-004 | 2026-03-16 | 46a.1, Viorica Perișor, Șef dispozitiv pază | F46, Emanuel Hățișanu, Manager securitate | 5 | 175.000 | 175.000 |
| ctr-005 | 2026-11-04 | 47a.1, Rareș Fâlfâitoru, Șef sector public | F47, Ecaterina Țârâitoru, Crowd Safety Manager | 0 | 0 | 0 |
| ctr-006 | 2026-04-02 | 49a.1, Tudor Bâzâitoru, Medic coordonator de tură | F49, Anamaria Gogoșaru, Director medical | 3 | 390.000 | 390.000 |
| ctr-007 | 2026-05-06 | 49a.1, Tudor Bâzâitoru, Medic coordonator de tură | F49, Anamaria Gogoșaru, Director medical | 4 | 260.000 | 260.000 |
| ctr-008 | nesemnat | 49a.1, Tudor Bâzâitoru, Medic coordonator de tură | F49, Anamaria Gogoșaru, Director medical | 0 | 0 | 0 |
| ctr-009 | 2026-02-27 | 29a.1, Paula Vântureanu, Stage Production Manager | D5, Anamaria Umbrelaru, Director producție tehnică | 2 | 966.600 | 966.600 |
| ctr-010 | 2026-03-13 | 29a.1, Paula Vântureanu, Stage Production Manager | D5, Anamaria Umbrelaru, Director producție tehnică | 3 | 735.000 | 490.000 |
| ctr-011 | 2026-03-09 | 29a.1, Paula Vântureanu, Stage Production Manager | F29, Silviu Nălucescu, Manager producție scene | 4 | 460.000 | 345.000 |
| ctr-012 | 2026-10-24 | 29a.1, Paula Vântureanu, Stage Production Manager | F29, Silviu Nălucescu, Manager producție scene | 0 | 0 | 0 |
| ctr-013 | 2026-04-12 | 32a.1, Maria Perișor, Lighting Director | F32, Vlad Hățișanu, Head of Lighting | 2 | 460.000 | 460.000 |
| ctr-014 | 2026-04-22 | 32a.1, Maria Perișor, Lighting Director | F32, Vlad Hățișanu, Head of Lighting | 3 | 410.000 | 273.200 |
| ctr-015 | nesemnat | 32a.1, Maria Perișor, Lighting Director | F32, Vlad Hățișanu, Head of Lighting | 0 | 0 | 0 |
| ctr-016 | 2026-04-16 | 34a.1, Ecaterina Perișor, Inginer coordonator structuri | D5, Anamaria Umbrelaru, Director producție tehnică | 5 | 633.000 | 506.400 |
| ctr-017 | 2026-04-11 | 34a.1, Ecaterina Perișor, Inginer coordonator structuri | F34, Matei Hățișanu, Manager structuri | 2 | 340.000 | 340.000 |
| ctr-018 | 2026-03-28 | 39a.1, Răzvan Pufulescu, Electrician-șef | D6, Tudor Ghiocelu, Director infrastructură și logistică | 3 | 615.000 | 615.000 |
| ctr-019 | 2026-03-25 | 39a.1, Răzvan Pufulescu, Electrician-șef | F39, Nicoleta Dumbrăvescu, Manager energie | 4 | 312.000 | 312.000 |
| ctr-020 | 2026-04-25 | 61a.1, Matei Răcnitu, Coordonator comercianți food | F61, Ilinca Izvoraș, Food Court Manager | 5 | 466.500 | 373.200 |
| ctr-021 | 2026-04-12 | 61a.1, Matei Răcnitu, Coordonator comercianți food | F61, Ilinca Izvoraș, Food Court Manager | 2 | 230.000 | 115.000 |
| ctr-022 | 2026-05-12 | 61a.1, Matei Răcnitu, Coordonator comercianți food | F61, Ilinca Izvoraș, Food Court Manager | 3 | 225.000 | 225.000 |
| ctr-023 | 2026-05-01 | 61a.1, Matei Răcnitu, Coordonator comercianți food | F61, Ilinca Izvoraș, Food Court Manager | 3 | 270.000 | 180.000 |
| ctr-024 | 2026-05-14 | 61a.1, Matei Răcnitu, Coordonator comercianți food | F61, Ilinca Izvoraș, Food Court Manager | 5 | 225.000 | 180.000 |
| ctr-025 | 2026-04-16 | 60a.1, Costin Ghiocelu, Șef de bar | D9, Maria Gâlgâitoru, Director servicii de amplasament | 2 | 833.200 | 416.600 |
| ctr-026 | 2026-05-02 | 60a.1, Costin Ghiocelu, Șef de bar | F60, Viorica Umbrelaru, Bar Operations Director | 3 | 310.000 | 310.000 |
| ctr-027 | 2026-05-05 | 60a.1, Costin Ghiocelu, Șef de bar | F60, Viorica Umbrelaru, Bar Operations Director | 3 | 315.000 | 315.000 |
| ctr-028 | 2026-05-26 | 60a.1, Costin Ghiocelu, Șef de bar | F60, Viorica Umbrelaru, Bar Operations Director | 5 | 533.000 | 426.400 |
| ctr-029 | 2026-04-10 | 63a.1, Ecaterina Dumbrăvescu, Șef echipă curățenie public | F63, Matei Șoptescu, Manager curățenie | 2 | 313.200 | 313.200 |
| ctr-030 | 2026-11-20 | 63a.1, Ecaterina Dumbrăvescu, Șef echipă curățenie public | F63, Matei Șoptescu, Manager curățenie | 0 | 0 | 0 |
| ctr-031 | 2026-04-01 | 65a.1, Raluca Licuricescu, Șef salubritate | F65, Bogdan Bălăbănel, Manager sustenabilitate | 4 | 264.000 | 264.000 |
| ctr-032 | 2026-04-08 | 65a.1, Raluca Licuricescu, Șef salubritate | F65, Bogdan Bălăbănel, Manager sustenabilitate | 5 | 140.000 | 112.000 |
| ctr-033 | 2026-04-04 | 64a.1, Nicoleta Zburdalnic, Șef bloc sanitar | D9, Maria Gâlgâitoru, Director servicii de amplasament | 2 | 473.200 | 473.200 |
| ctr-034 | 2026-05-12 | 64a.1, Nicoleta Zburdalnic, Șef bloc sanitar | F64, Cosmin Fâlfâitoru, Manager facilități sanitare | 3 | 230.000 | 153.200 |
| ctr-035 | 2026-03-28 | 64a.1, Nicoleta Zburdalnic, Șef bloc sanitar | F64, Cosmin Fâlfâitoru, Manager facilități sanitare | 4 | 120.000 | 120.000 |
| ctr-036 | 2026-03-26 | 54a.1, Ilinca Fluturescu, Șef poartă | F54, Petru Nostimescu, Gate Operations Manager | 5 | 491.500 | 393.200 |
| ctr-037 | 2026-04-11 | 54a.1, Ilinca Fluturescu, Șef poartă | F54, Petru Nostimescu, Gate Operations Manager | 2 | 270.000 | 270.000 |
| ctr-038 | 2026-11-05 | 54a.1, Ilinca Fluturescu, Șef poartă | F54, Petru Nostimescu, Gate Operations Manager | 0 | 0 | 0 |
| ctr-039 | 2026-05-15 | 55a.1, Nelu Pătrunjel, Coordonator shuttle | F55, Paula Mărgeleanu, Director mobilitate | 4 | 384.000 | 384.000 |
| ctr-040 | 2026-05-15 | 55a.1, Nelu Pătrunjel, Coordonator shuttle | F55, Paula Mărgeleanu, Director mobilitate | 5 | 240.000 | 192.000 |
| ctr-041 | 2026-05-01 | 25a.1, Anamaria Dumbrăvescu, Șef dispecerat artiști | F25, Rareș Șoptescu, Artist Transport Manager | 2 | 220.000 | 220.000 |
| ctr-042 | nesemnat | 25a.1, Anamaria Dumbrăvescu, Șef dispecerat artiști | F25, Rareș Șoptescu, Artist Transport Manager | 0 | 0 | 0 |
| ctr-043 | 2026-04-03 | 49a.1, Tudor Bâzâitoru, Medic coordonator de tură | F49, Anamaria Gogoșaru, Director medical | 4 | 88.000 | 88.000 |
| ctr-044 | 2026-03-27 | 31a.1, Nicoleta Vântureanu, Audio Crew Chief | D5, Anamaria Umbrelaru, Director producție tehnică | 5 | 733.000 | 733.000 |
| ctr-045 | 2026-03-08 | 33a.1, Tudor Fulgerean, Video Crew Chief | D5, Anamaria Umbrelaru, Director producție tehnică | 2 | 513.200 | 513.200 |
| ctr-046 | 2026-03-09 | 33a.1, Tudor Fulgerean, Video Crew Chief | F33, Anamaria Ițișoru, Head of Video | 3 | 130.000 | 86.600 |
| ctr-047 | 2026-03-19 | 38a.1, Sânziana Bălăbănel, Șef șantier | F38, Florin Perișor, Manager construcții | 4 | 328.000 | 246.000 |
| ctr-048 | 2026-04-02 | 41a.1, Matei Jucăușescu, Șef iluminat perimetral | F41, Ilinca Cătrănescu, Facilities Manager | 5 | 241.500 | 193.200 |
| ctr-049 | 2026-04-07 | 63a.1, Ecaterina Dumbrăvescu, Șef echipă curățenie public | F63, Matei Șoptescu, Manager curățenie | 2 | 95.000 | 47.500 |
| ctr-050 | 2026-03-10 | 46a.1, Viorica Perișor, Șef dispozitiv pază | F46, Emanuel Hățișanu, Manager securitate | 3 | 195.000 | 195.000 |
| ctr-051 | 2026-03-18 | 54a.1, Ilinca Fluturescu, Șef poartă | F54, Petru Nostimescu, Gate Operations Manager | 4 | 85.000 | 85.000 |

**Termenele (clauzele) fiecărui contract.** Trei termene fixe, în această ordine: „Avans” la data de început; „Livrare și montaj” la 30 de zile după început; „Recepție și închidere” la 90 de zile după început. Un termen a cărui dată e după `end` nu se pune: de aceea contractele scurte au doar două sau un termen (de exemplu ctr-005, început 2026-12-01 și sfârșit 2027-01-15, are „Avans 2026-12-01” și „Livrare și montaj 2026-12-31”; ctr-008, început 2026-12-05, sfârșit 2027-01-10, are „Avans 2026-12-05” și „Livrare și montaj 2027-01-04”; ctr-033, început 2026-05-01, are „Avans 2026-05-01”, „Livrare și montaj 2026-05-31”, „Recepție și închidere 2026-07-30”).

**Departamentele cu conturi (opțiunile alegerii de departament, 26).** 13 Finanțe și controlling; 14 Trezorerie și plăți; 15 Facturare și încasări; 16 Contabilitate și fiscalitate; 17 Achiziții; 18 Administrare furnizori; 19 Reconciliere și decontări; 25 Transport artiști; 29 Producție de scenă; 31 Audio și RF; 32 Lumini; 33 Video și LED; 34 Rigging și structuri; 38 Construcții temporare; 39 Energie și combustibil; 41 Iluminat amplasament și mentenanță; 46 Securitate și pază; 47 Crowd management; 49 Medical; 54 Operațiuni porți; 55 Mobilitate public și parcări; 60 Baruri și băuturi; 61 Food Court; 63 Curățenie; 64 Toalete și dușuri; 65 Deșeuri și mediu. Etichetele opțiunilor sunt „<cod> · <nume>”, de exemplu „47 · Crowd management”. Departamentele 13 până la 19 au buget (modulul 16) dar niciun contract.

**Cifre de verificare pe vederi.**

| Vedere | Rezultat |
|---|---|
| Toate (fără `dep`) pe `/consola/contracte` | rezumat „51 contracte”; file: „Toate 51”, „Ciornă 3”, „Semnat 4”, „În derulare 30”, „Încheiat 14” |
| `?dep=dep-47` | 3 contracte (ctr-001, ctr-002, ctr-005) |
| `?dep=dep-64` | 3 contracte (ctr-033, ctr-034, ctr-035) |
| `?stare=ciorna` | ctr-008, ctr-015, ctr-042 |
| `?stare=semnat` | ctr-005, ctr-012, ctr-030, ctr-038 |
| `/consola/firme` fără `dep` | cifre 15, 51 (explicație „21.360.000 lei”) și 330 |
| `/consola/firme?dep=dep-31` | un singur rând: firma-03 cu 1 contract, 880.000 lei, 126 de oameni (departamentul ei de administrare e 29, dar are contractul ctr-044 în departamentul 31) |
| `/consola/firme?dep=dep-60` | un singur rând: firma-12 cu 4 contracte, 2.620.000 lei, 40 de oameni |
| `/consola/firme?dep=dep-61` | două rânduri: firma-04 (3 contracte, 1.090.000 lei, 15 oameni) și firma-11 (2 contracte, 630.000 lei, 15 oameni) |
| `/consola/firme?dep=dep-47` | un singur rând: firma-01 cu 3 contracte (ctr-001, ctr-002, ctr-005), 1.600.000 lei fără ciorne (880.000 + 540.000 + 180.000), 34 de oameni |
| `/consola/firme?dep=dep-13` | niciun rând (departamentul are buget, dar niciun contract și nicio firmă) |

Regula exactă a vederilor de departament este FIR-23: o firmă apare într-o vedere de departament dacă departamentul ei de administrare e în vedere sau dacă are cel puțin un contract în vedere.

#### 4.7.3 Momente de ceas ale conturilor (verificate de teste)

| Momentul real (sau ceasul demo) | Starea ceasului demo | Momentul conturilor |
|---|---|---|
| 2026-11-26 14:30 (UTC, adică ora afișată) | fără decalaj, în afara zilelor festivalului | 2026-11-26 14:30 |
| 2026-12-03 14:30 | idem | 2026-11-26 14:30 (identic cu cel de mai sus) |
| 2027-01-11 14:30 | idem | 2026-11-26 14:30 |
| 2026-11-26 03:00 | idem | 2026-11-27 03:00 (noaptea de după ziua de referință) |
| 2026-11-26 23:30 | idem | 2026-11-26 23:30 |
| 2026-11-26 12:00 real, ceas demo pus pe ziua festivalului 2026-07-10, minutul 20:00 | ceas demo setat | 2026-11-28 20:00 |
| 2026-11-26 12:00 real, ceas demo pus pe ziua 2026-07-12, minutul 25:30 (adică 01:30 din noaptea următoare) | ceas demo setat | 2026-12-01 01:30 |
| 2026-11-26 12:00 real, ceas demo scos | fără ceas demo | 2026-11-26 12:00 |

#### 4.7.4 Cifre din testele de dosar și QM care atârnă de aceste date

`ctr-033` este contractul din probele de dosar: număr „CTR-2026-033”, firma „Sanitar Demo Șase SRL”, semnat „4 aprilie 2026” („4 April 2026” în engleză), semnatarul organizatorului „Maria Gâlgâitoru” (director al direcției, fiindcă valoarea 710.000 lei trece de 700.000), semnatarul firmei „Cosmin Cătrănescu”. `ctr-034` (CTR-2026-034) este al aceleiași firme. Contractul cu „Curat Demo Cinci SRL” are numărul „CTR-2026-029” (și „CTR-2026-030”, „CTR-2026-049” ale aceleiași firme). Primul contract semnat din listă, `ctr-001`, este „CTR-2026-001”, semnat „2 aprilie 2026”, valoare 880.000 lei (88.000.000 de bani). Un șef de departament cu postul `F64` deschide `ctr-033` și primește „Pagina nu există” la `ctr-001`.

#### 4.7.5 Cum se potrivește „Angajator” (oamenii firmei)

Valorile câmpului „Angajator” al posturilor (modulul 06) sunt: „Organizator” pentru orice post din clădirea de comandă (`central`), și, pentru posturile de teren, prima potrivire din lista de mai jos (ordinea contează: regulile speciale sunt înaintea celor generale):

| Ordine | Firma | Departamente (cod) | Condiție în plus |
|---|---|---|---|
| 1 | Paza Demo Unu SRL | 46, 47 | niciuna |
| 2 | Paza Demo Nord SRL | 54 | titlul postului conține „scanner”, „șef poartă” sau „redirectare” (fără deosebire de litere mari și mici); nu și biroul de brățări |
| 3 | Medic Demo Doi SRL | 49 | niciuna (posturile departamentului sunt toate în clădirea de comandă: firma rămâne cu 0 oameni) |
| 4 | Lumini Demo Alfa SRL | 32 | niciuna |
| 5 | Scena Demo Trei SRL | 29, 31, 33, 34, 35, 36 | niciuna |
| 6 | Băuturi Demo Eta SRL | 60 | niciuna |
| 7 | Catering Demo Delta SRL | 61 | locul postului e `stand-6` până la `stand-10` |
| 8 | Gustări Demo Patru SRL | 61 | niciuna (deci standurile 1 până la 5) |
| 9 | Curat Demo Cinci SRL | 63 | niciuna |
| 10 | Sanitar Demo Șase SRL | 64 | niciuna |

Firmele fără nicio regulă (Structuri Demo Beta, Energie Demo Gamma, Deșeuri Demo Epsilon, Transport Demo Șapte, Navetă Demo Opt) rămân cu 0 oameni, ca și Medic Demo Doi: șase firme fără personal. Rezultatele cerute de teste: Scena Demo Trei 126 de oameni; Paza Demo Nord 20 de oameni, toți din departamentul 54, toți cu titlul care se potrivește; Lumini Demo Alfa doar din departamentul 32; Băuturi Demo Eta doar din departamentul 60; Catering Demo Delta doar la `stand-6` până la `stand-10`; Gustări Demo Patru doar la `stand-1` până la `stand-5`.

## 5. Reguli

### 5.1 Reguli numerotate

**FIR-01.** **Totul este demo și se vede.** Numele de firmă conțin „Demo”, codurile fiscale sunt `DEMO-` și patru cifre, e-mailurile se termină în `.example.test`, telefoanele încep cu „tel. demo”. Fiecare pagină de conturi poartă insigna „Date de demo” / „Demo data”, iar pagina contractului și insigna „Date de demo, inventate” / „Demo data, invented”. Nu trebuie să apară niciun nume sau cod real.

**FIR-02.** **Mărimea datelor.** Datele de pornire au 15 firme, 51 de contracte, 150 de facturi și 26 de bugete. Testele cer intervalele 12 până la 18 firme, 40 până la 60 de contracte, 120 până la 200 de facturi; valorile exacte de mai sus sunt cele din demo. Cele patru stări de contract trebuie să apară toate.

**FIR-03.** **Pornire o singură dată pe versiune.** Datele de conturi se pun o singură dată, la versiunea 1 (contorul `financiar_seed_version`). O magazie la această versiune sau mai nouă nu se atinge: ce a aprobat, plătit sau mutat cineva rămâne. O magazie mai veche sau goală primește tot setul, după ce colecțiile `firms`, `contracts`, `invoices`, `budgets` au fost golite.

**FIR-04.** **Fără structură nu există conturi.** Dacă magazia nu are posturi, pornirea nu face nimic și nu pune contorul de versiune (firmele, contractele, facturile rămân goale). Conturile se construiesc deasupra structurii, nu înaintea ei.

**FIR-05.** **Bani întregi.** Valorile, sumele facturilor și bugetele sunt numere întregi de bani (nu zecimale). Valoarea unui contract e mai mare ca zero; `start` nu e după `end`. Afișarea face conversia în lei (3.3.1).

**FIR-06.** **Fiecare contract are legături reale.** Firma, departamentul, postul responsabil și locul fiecărui contract trebuie să existe. Dacă pentru un departament nu există niciun post, contractul lui nu se creează (indicele lui din numerotare se consumă totuși). Dacă locul din tabelul de pornire nu există, se pune `central`.

**FIR-07.** **Tipuri de firmă.** Șase: `paza` „Pază”, `curatenie` „Curățenie și sanitar”, `catering` „Catering”, `tehnic` „Tehnic”, `medical` „Medical”, `transport` „Transport” (engleză: „Security”, „Cleaning and sanitation”, „Catering”, „Technical”, „Medical”, „Transport”).

**FIR-08.** **Felul contractului și direcția banilor.** `prestari`: firma lucrează pentru organizator, el plătește. `concesiune`: firma plătește organizatorului pentru un loc. Doar contractele de prestări se numără în „angajat” la bugete (modulul 16); concesiunile dau facturi de încasat.

**FIR-09.** **Numărul, data semnării și semnatarii sunt calculate, nu scrise.** Un contract din magazie nu are niciodată câmpuri de semnare (niciun nume de câmp care conține „sign” sau „semn”). Numărul, data și semnatarii se calculează la fiecare citire din contract, la fel de fiecare dată (inclusiv după „Pornește de la zero” și după repornire).

**FIR-10.** **Numărul contractului.** „CTR-”, anul din data de început, liniuță, apoi cifrele din id-ul contractului ca număr, completat cu zerouri la trei cifre: ctr-033 cu început în 2026 dă „CTR-2026-033”. Numărul există și la ciornă.

**FIR-11.** **Data semnării.** Ciorna nu are dată de semnare. Pentru orice altă stare: ziua de început minus un număr de zile între 14 și 40 inclusiv (numărul vine din cheia „signed:<id contract>” prin amestecul de la 5.3); dacă ziua astfel obținută e după ziua de referință, data este ziua de referință minus un număr între 1 și 6 zile (cheia „signed-late:<id contract>”). În datele demo regula a doua nu se declanșează niciodată. Consecințe: pentru un contract care nu e ciornă data semnării este mereu înaintea începutului; trecerea unei ciorne la „semnat” îi face să apară, la următoarea citire, data semnării calculată din id și început (nu din ziua în care s-a apăsat butonul).

**FIR-12.** **Semnatarul organizatorului.** Un contract cu valoarea egală sau mai mare de 70.000.000 de bani (700.000 de lei) este semnat de directorul direcției departamentului contractului (primul post cu nivelul „director de direcție” din direcția departamentului). Un contract sub prag (sau când nu există director) este semnat de șeful departamentului contractului (primul post cu nivelul „șef departament” din acel departament). Dacă nici acesta nu există, semnează postul responsabil al contractului. Postul semnatarului dă numele (titularul) și funcția (titlul postului). Fără niciun post: „-” în ambele.

**FIR-13.** **Semnatarul firmei.** Persoana de contact a firmei (nume și funcție). Dacă firma lipsește: „-”.

**FIR-14.** **Postul responsabil.** Pentru un departament: primul post cu nivelul „șef echipă” în ordinea numerică a id-urilor de post (comparare numerică, în engleză); dacă departamentul nu are echipe, șeful departamentului. Toate contractele aceluiași departament au același responsabil.

**FIR-15.** **Termenele contractului.** Trei termene fixe (5.2); un termen cu data după sfârșitul contractului nu se pune. Numele lor se traduc în engleză: „Avans” este „Advance”, „Livrare și montaj” este „Delivery and set-up”, „Recepție și închidere” este „Acceptance and closing”; un nume care nu e în această listă rămâne cum a fost scris.

**FIR-16.** **Stările și ordinea lor.** Patru stări, într-o singură ordine: ciornă, semnat, în derulare, încheiat. Un contract avansează doar o treaptă înainte. Nu există înapoi și nu există salt. Un contract încheiat nu mai poate fi mutat.

**FIR-17.** **Cine poate muta starea.** Doar șeful departamentului contractului, directorul direcției departamentului sau un șef al Financiarului pot schimba starea (regulă a domeniului). Prin interfață, acțiunea e a organizatorului și a proprietarului și se execută în numele șefului departamentului contractului (5.6): niciun alt rol nu o poate apela; rolurile nepermise primesc „Rolul tău nu are voie să facă asta.”.

**FIR-18.** **„Încheie” întreabă întâi.** Trecerea din „în derulare” în „încheiat” cere confirmarea din 3.4. Celelalte două treceri nu cer confirmare. Dialogul nu schimbă nimic dacă e închis.

**FIR-19.** **Schimbarea de stare se scrie în jurnal.** Fiecare schimbare reușită adaugă exact un eveniment `financiar.contract_status` (4.6). O schimbare refuzată nu scrie nimic.

**FIR-20.** **Cine vede listele.** Paginile `/consola/firme` și `/consola/contracte` cer dreptul „harta”; altfel răspund „Pagina nu există”. Ele nu se taie pe domeniul sesiunii (cine le vede, vede toate conturile), ci doar pe alegerea de departament.

**FIR-21.** **Cine vede pagina unui contract.** Pagina cere dreptul „oameni”, apoi: contractul trebuie să existe și să fie în domeniul sesiunii (organizatorul și proprietarul: toate; șeful unui departament: contractele lui; directorul unei direcții: contractele departamentelor direcției; Financiarul: toate). Altfel „Pagina nu există”. Câmpurile arătate sunt toate din clasa „conturi”, deci la fel pentru oricine are voie să deschidă pagina.

**FIR-22.** **Alegerea departamentului.** Parametrul `dep` taie vederea la contractele unui departament dacă id-ul e al unui departament existent în magazie; altfel (gol, necunoscut) sunt toate. Se păstrează în legăturile filelor, ale filtrului de stare și ale legăturii „posturi”.

**FIR-23.** **Ce firme apar într-o vedere.** O firmă apare dacă departamentul ei de administrare e în vedere sau dacă are cel puțin un contract în vedere. În vederea „toate”, apar toate cele 15. Numărul de contracte și valoarea unui rând se calculează doar din contractele din vedere.

**FIR-24.** **Cifrele unui rând de firmă.** „Contracte” numără toate contractele firmei din vedere, de orice stare; valoarea însumează numai contractele care nu sunt ciorne; „oameni” numără posturile al căror „Angajator” e exact numele firmei (egalitate de text). Cifrele de sus ale paginii (firme, contracte, oameni) sunt sumele rândurilor afișate.

**FIR-25.** **Ordini.** Firmele: după id. Contractele (și în lista de pagină și în rezolvatorul GraphQL): după id. Oamenii unei firme: după id-ul postului, comparare numerică în engleză. Facturile unui contract (pe pagina contractului): după id. Opțiunile alegerii de departament: după text, comparare numerică în engleză (deci „13 · …” înainte de „25 · …”).

**FIR-26.** **Filtrul de stare.** Valorile `ciorna`, `semnat`, `in_derulare`, `incheiat` taie lista la acea stare; orice altă valoare sau lipsa înseamnă „toate”. Numerele din file se calculează pe vederea de departament, înainte de filtrul de stare.

**FIR-27.** **Sume.** Pe paginile de listă și în facturile din pagina contractului: RO lei întregi fără „,00” (punct la mii), EN formatul valutar britanic RON, cu două zecimale numai dacă suma nu e în lei întregi. În câmpul „Valoarea contractului” din pagina contractului: întotdeauna lei rotunjiți, cu punct la mii și „ lei”, în ambele limbi. Nicio sumă nu trece prin număr zecimal înainte de conversie: partea întreagă se taie din întreg.

**FIR-28.** **Date.** În liste și în facturi: formă scurtă după limbă, în fusul orar București. În câmpurile contractului: „<zi> <lună în întregime> <an>” (RO: ianuarie, februarie, martie, aprilie, mai, iunie, iulie, august, septembrie, octombrie, noiembrie, decembrie; EN: January … December), fără zero în față la zi.

**FIR-29.** **Ceasul conturilor este ceasul simulat al Event Control, mutat pe calendarul conturilor.** Algoritmul la 5.5. Toate calculele de întârziere, de „azi” și de „luna asta” din conturi, din QM și din panourile de loc trec prin el; niciunul nu citește data reală a serverului.

**FIR-30.** **Ceasul conturilor nu îmbătrânește cu data reală.** În afara celor cinci zile ale festivalului, pe ceasul real, programul reia pe rând una din cele cinci zile, dar conturile rămân pe prima: peste o zi, peste o săptămână sau peste o lună, aceeași oră dă aceleași facturi întârziate și aceleași cifre. O zi aleasă cu ceasul demo mută conturile, fiindcă e o alegere făcută de cineva.

**FIR-31.** **„Expiră luna asta” (QM).** Un contract expiră „în următoarea lună” dacă ziua lui de sfârșit este egală sau mai mare decât ziua conturilor de azi și egală sau mai mică decât ziua conturilor de azi plus 31 de zile (ambele capete incluse). „Azi” este ziua momentului conturilor (5.5), nu data reală. Starea contractului nu intră în calcul: un contract încheiat cu sfârșit în fereastră se numără și el. Nu se schimbă nimic automat când data trece.

**FIR-32.** **Oamenii unei firme.** Legătura dintre un om și o firmă este câmpul „Angajator” al postului (modulul 06), potrivit după tabelul de la 4.7.5 (prima potrivire câștigă; departament, apoi rol sau loc). Postul din clădirea de comandă este mereu al organizatorului, chiar într-un departament externalizat. Regula nu inventează oameni: o firmă fără posturi pe teren rămâne fără personal și pagina spune „fără personal în organigramă”. Numărul total de posturi nu se schimbă (959); id-urile și titularii nu se schimbă când regula se recalculează.

**FIR-33.** **Recalcularea angajatorilor e idempotentă și o singură dată.** O magazie veche (versiune de angajatori mai mică decât 2, contorul `structura_employers_version`) primește recalcularea pe loc, o singură dată, scriind doar posturile care se schimbă. A doua rulare nu scrie nimic.

**FIR-34.** **Ștergeri blocate.** Constructorul de organigramă ([06 Structura și deciziile](06-structura-decizii.md)) nu șterge un departament cu contracte sau cu firme administrate de el, un post care răspunde de un contract neîncheiat și un loc unde lucrează firme sau sunt contracte neîncheiate, cu mesajele: „<n> contract aparține departamentului.” / „<n> contracte aparțin departamentului.”; „<n> firmă e administrată de departament.” / „<n> firme sunt administrate de departament.”; „Răspunde de <n> contract activ.” / „Răspunde de <n> contracte active.”; „<n> firmă lucrează acolo.” / „<n> firme lucrează acolo.”; „<n> contract activ e legat de loc.” / „<n> contracte active sunt legate de loc.”. „Activ” înseamnă orice stare diferită de „încheiat” (ciorna se numără).

**FIR-35.** **Panoul unui loc.** Panoul unui loc sau al unei zone din Event Control ([08 Event Control](08-event-control.md)) citește firmele și contractele locului după 5.8; o sesiune fără conturi (șef de echipă, executant) nu primește nicio firmă, niciun contract și nicio factură, doar stocul.

**FIR-36.** **Paginile citesc, nu scriu.** Deschiderea unei pagini a modulului nu scrie nimic în magazie și nu adaugă evenimente de jurnal. Singura scriere este acțiunea de la 5.6.

**FIR-37.** **Limbă.** Toate textele paginilor se iau din dicționar în ambele limbi (RO, EN), inclusiv numele termenelor și titlurile paginilor („Firme” devine „Companies” în titlul filei; „Contracte” devine „Contracts”). Textele nu conțin liniuțe lungi sau medii ca pauză. Numele de firme, obiectele contractelor, titlurile de post și numele de persoane rămân în română în ambele limbi, fiind nume de demo.

**FIR-38.** **Mesajele de eroare ale domeniului în engleză.** Mesajele erorilor de domeniu se afișează în limba sesiunii dacă există traducere în glosar; altfel rămân în română (5.6, tabelul de erori).

**FIR-39.** **Facturile unui contract pe pagina lui.** Se arată toate facturile contractului în ordinea id-ului, cu starea scrisă, nu cu starea calculată după scadență.

**FIR-40.** **Textul „posturi”.** Legătura de oameni scrie „<n> posturi” / „<n> posts” pentru orice n, inclusiv 1 („1 posturi” / „1 posts”); nu se face acord gramatical.

**FIR-41.** **Limita listei de oameni.** Panoul de oameni arată cel mult 80 de posturi; dacă sunt mai multe, dedesubt „Primele 80 din <total>.” / „The first 80 of <total>.”.

**FIR-42.** **Magazia nu ține câmpuri de semnare.** Un test cere ca niciun contract din magazie să nu aibă o cheie care conține „sign” sau „semn” (fără deosebire de litere): data semnării și semnatarii se calculează (FIR-09).

**FIR-43.** **Identificatori stabili.** `firma-NN` (de la 01), `ctr-NNN` (de la 001, numărul rândului din tabelul de pornire), `fct-NNNN` (de la 0001, în ordinea contractelor). Identificatorii nu se reutilizează și nu se renumerotează la o nouă citire.

**FIR-44.** **Poarta paginilor.** Pentru o sesiune de post, poarta aplicației lasă să treacă doar pagina unui contract (`/consola/contracte/<id>`, un singur segment după `contracte`) și niciodată lista (`/consola/contracte`) sau altceva de sub contract; pentru client, artist și echipă nici pagina contractului. Organizatorul trece prin tot `/consola`.

### 5.2 Algoritmul datelor de pornire (firme, contracte, facturi, bugete)

Pornirea este pură: aceeași structură dă mereu aceleași date.

1. **Condiții** (FIR-03, FIR-04). Necesită posturi în magazie și contorul `financiar_seed_version` sub 1. Golește cele patru colecții. Construiește. Pune contorul pe 1.
2. **Firmele.** Pentru fiecare dintre cele 15 rânduri din 4.7.1, în ordine, de la indicele 0: `id` = „firma-” și indicele plus 1 pe două cifre; `cui` = „DEMO-” și indicele plus 1 pe patru cifre; contactul: numele este numele inventat cu numărul 1500 plus indicele, funcția din tabel, e-mailul „contact@<slug>.example.test”, telefonul „tel. demo ” și indicele plus 1 pe trei cifre; `department_id` = „dep-” și codul de departament din tabel; `work_point_ids` = locurile din tabel care există în structură; `synthetic` adevărat. „Slug” se face din nume: litere mici, diacritice scoase, orice grup de caractere care nu e literă sau cifră devine o liniuță, se scoate „-srl” de la sfârșit și liniuțele de la capete.
3. **Contractele.** Cele 51 de rânduri ale tabelului 4.7.2, în ordine, de la 1. Pentru fiecare: postul responsabil ca la FIR-14 (dacă nu există, se sare peste contract, dar numerotarea merge mai departe); `id` = „ctr-” și numărul rândului pe trei cifre; `value` = lei înmulțit cu 100; `terms` după FIR-15; starea din codul rândului (c ciornă, s semnat, d în derulare, i încheiat); locul, dacă nu există, `central`.
4. **Facturile** (5.4). Citite de [16 Facturi, bugete, stoc și salarizare](16-facturi-bugete-stoc-salarizare.md), construite aici pentru că depind de contracte.
5. **Bugetele.** Pentru fiecare departament cu contracte de prestări care nu sunt ciorne: suma valorilor acestor contracte înmulțită cu un procent (departamentele 47: 0,90; 63: 0,94; 61: 0,97; 29: 1,18; 60: 1,15; 49: 1,25; 64: 1,30; 54: 1,20; 46: 1,35; oricare altul: 1,20), rotunjită la multiplu de 10.000 de bani. Plus departamentele 13 până la 19, fiecare cu 12.000.000 de bani (120.000 de lei). Total 26 de bugete. Citite de modulul 16.

### 5.3 Amestecul determinist (data semnării)

Pentru o cheie text, „unitatea” se calculează așa: pornește de la valoarea 2166136261 (în hexazecimal 811C9DC5), pe 32 de biți fără semn. Pentru fiecare cod de caracter al cheii (în ordine): se face SAU EXCLUSIV cu codul, apoi se înmulțește cu 16777619 (01000193 hexazecimal) păstrând doar cei 32 de biți de jos. După ultimul caracter, amestecul final: SAU EXCLUSIV cu valoarea deplasată la dreapta cu 15 biți; înmulțire cu 740441965 (2C1B3C6D hexazecimal), 32 de biți; SAU EXCLUSIV cu valoarea deplasată la dreapta cu 12 biți; înmulțire cu 696332601 (297A2D39 hexazecimal), 32 de biți; SAU EXCLUSIV cu valoarea deplasată la dreapta cu 15 biți. Rezultatul, ca număr fără semn pe 32 de biți, împărțit la 4294967296, dă unitatea (de la 0 inclusiv până la 1 exclusiv). Un „întreg între a și b, ambele incluse” este a plus partea întreagă din (unitatea înmulțită cu b minus a plus 1).

Verificări: cheia „signed:ctr-001” cu limitele 14 și 40 dă 29 (deci semnat cu 29 de zile înaintea începutului 2026-05-01, adică 2026-04-02); „signed:ctr-033” dă 27 (2026-04-04); „signed:ctr-005” dă 27 (începutul 2026-12-01 dă 2026-11-04); „signed-late:ctr-005” cu limitele 1 și 6 dă 1 (nefolosit, fiindcă data nu depășește ziua de referință).

### 5.4 Facturile de pornire (necesare pentru pagina contractului)

Un contract în ciornă sau „semnat” nu are facturi (deci ctr-005, ctr-008, ctr-012, ctr-015, ctr-030, ctr-038, ctr-042 au 0). Pentru celelalte, cu indicele `i` al contractului (de la 0, în ordinea listei):

1. Numărul de părți `p`: 3 pentru concesiune; pentru prestări 2 plus restul împărțirii lui `i` la 4.
2. Ultima zi `u`: sfârșitul contractului sau ziua de referință, care e mai devreme. Durata `d` în zile de la început la `u`, cel puțin 1.
3. Suma unei părți: valoarea contractului împărțită la `p` (pentru încheiat) sau la `p` plus 1 (pentru în derulare), apoi rotunjită în jos la multiplu de 10.000 de bani. Ultima parte a unui contract încheiat este valoarea minus (p minus 1) părți egale (deci un contract încheiat se facturează întreg).
4. Pentru k de la 0 la p minus 1: emisă la începutul contractului plus partea întreagă din (d înmulțit cu k plus 1, împărțit la p pentru încheiat sau la p plus 1 pentru în derulare) zile; scadentă la 30 de zile după emitere; id „fct-” și un contor global (de la 1, crescând peste toate contractele) pe patru cifre.
5. „Blocată” (rămâne deschisă și devine restantă): `(i înmulțit cu 7 plus k)` divizibil cu 13, cu scadența între ziua de referință minus 60 de zile (inclusiv) și ziua de referință minus 5 zile (exclusiv).
6. Starea: dacă scadența e înaintea zilei de referință minus 5 zile și nu e blocată: „plătită”, cu data plății la 3 zile înaintea scadenței, ora 09:00:00.000 UTC, fără decizie. Altfel, dacă nu e blocată, scadența e în ziua de referință sau după și `(i plus k)` e divizibil cu 3: „aprobată”, cu aprobarea șefului departamentului (emitere, ora 10:00) și a Financiarului (ziua de după emitere, ora 10:00), fără decizie. Altfel, dacă scadența e în ziua de referință sau după și restul lui `(i plus k)` la 3 este 1 și departamentul are șef: „emisă” cu aprobarea șefului (ziua de după emitere, 10:00). Altfel „emisă” fără aprobări. Șeful Financiarului pentru a doua aprobare este șeful departamentului 14.

Totalul rezultat este 150 de facturi. Aceste reguli sunt ale modulului 16; ele sunt date aici fiindcă pagina contractului le citește.

### 5.5 Ceasul conturilor (algoritm)

Intrare: magazia și momentul real. Ieșire: momentul conturilor.

1. Calculează **ceasul de control**: dacă comutatorul „ceas oprit” e pornit, momentul la care a fost oprit; altfel momentul real plus decalajul ceasului demo, în minute (implicit 0).
2. **Ziua de festival** a unui moment este data (UTC) a momentului minus 6 ore: zilele festivalului durează de la 06:00 la 06:00. Cele cinci zile ale festivalului sunt 2026-07-08, 2026-07-09, 2026-07-10, 2026-07-11, 2026-07-12. **Minutul de festival** este numărul de minute (cu fracție) de la miezul nopții începutului zilei de festival până la moment: poate depăși 1440 (după miezul nopții).
3. Dacă ziua de festival a ceasului de control e una din cele cinci, `indice` e poziția ei în listă (0 până la 4). Altfel (ceas real, în afara festivalului) `indice` este 0 (programul rotește cele cinci zile, dar conturile nu).
4. Momentul conturilor este ziua de referință plus `indice` zile, de la ora 00:00 UTC, plus minutul de festival.

Consecințe verificate: 14:30 real pe 2026-11-26 dă 2026-11-26 14:30; ora 03:00 pe 2026-11-26 aparține zilei de festival 2026-11-25, minutul 1620, deci dă 2026-11-27 03:00; ceasul demo pe ziua 2026-07-10 (indice 2), minutul 1200, dă 2026-11-28 20:00; ziua 2026-07-12 (indice 4), minutul 1530, dă 2026-12-01 01:30. Funcția nu citește data calendaristică reală.

### 5.6 Fluxul acțiunii „mută contractul cu o treaptă”

Intrare: câmpul `id` al formularului. Verificările, în ordine:

| Pas | Verificare | Dacă pică |
|---|---|---|
| 1 | sesiunea este proprietarul sau organizatorul | răspuns de eroare „Rolul tău nu are voie să facă asta.” (nu se citește nimic) |
| 2 | contractul cu acest id există și departamentul lui are un șef de departament (primul post cu nivelul „șef departament” din departament) | „Contractul sau șeful departamentului nu există.” / EN „The contract or the head of the department does not exist.” |
| 3 | regula domeniului: contractul există („Contractul nu există.”), postul șefului există („Postul <id> nu există.”), postul este șeful departamentului contractului, directorul direcției sau un șef al Financiarului („Starea unui contract o schimbă șeful departamentului lui sau Financiar.”; aici nu poate pica, fiindcă postul e chiar șeful), starea nu e „încheiat” („Contractul e încheiat.”) | mesajul domeniului, în limba sesiunii dacă există traducere; altfel în română |
| 4 | scrie contractul cu starea următoare (ciornă la semnat, semnat la în derulare, în derulare la încheiat), adaugă evenimentul din 4.6 | nu pică |

După reușită: răspuns „Starea e schimbată.” / „The status is changed.”, iar lista `/consola/contracte` se reîncarcă. Momentul din eveniment este momentul real al serverului.

### 5.7 Fluxul paginilor

Pentru `/consola/firme` și `/consola/contracte`: (1) pagina se redă dinamic, fără cache; (2) se citește magazia; (3) se verifică dreptul „harta” (altfel „Pagina nu există”); (4) se citesc parametrii (`dep`, `stare` sau `firma`); (5) se calculează rândurile (4.4); (6) se redă. Pentru `/consola/contracte/<id>`: (1) se citește magazia; (2) se cere sesiunea de dosar cu dreptul „oameni” (altfel nimic: „Pagina nu există”); (3) se caută contractul după id decodificat (altfel „Pagina nu există”); (4) se calculează înregistrarea (4.3); (5) se verifică domeniul (FIR-21); (6) se citesc facturile contractului; (7) se redă cu cele două liste de câmpuri filtrate pe clasa fiecărui câmp pentru sesiune.

### 5.8 Panoul unui loc și al unei zone (conturile din Event Control)

Intrare: un id de loc sau de zonă, nivelul (`place` implicit sau `zone`), momentul real, domeniul sesiunii. Reguli: fără domeniu, nimic; un loc din afara domeniului sau o zonă neîngăduită, nimic; un id necunoscut, nimic. Locurile panoului sunt locul sau locurile zonei. **Contractele**: cele al căror loc e în aceste locuri și al căror departament e în partea de conturi a sesiunii, în ordinea id-ului; fiecare cu firma (nume), obiectul, starea (în română: „Ciornă”, „Semnat”, „În derulare”, „Încheiat”), valoarea în bani, sfârșitul, departamentul (nume), locul (nume). **Firmele**: cele ale contractelor de mai sus plus firmele cu departament în partea de conturi și cu cel puțin un loc de lucru în aceste locuri; fiecare cu id, nume, tip (în română), câte dintre contractele de mai sus îi aparțin, contactul „<nume>, <funcție>”; în ordinea id-ului. **Total contracte**: suma valorilor contractelor care nu sunt ciorne. Câmpul `accounts` e adevărat dacă sesiunea vede toate conturile sau cel puțin un departament. Restanțele și stocul sunt ale modulului 16. Momentul real e trecut mai departe stocului ca atare; doar facturile se citesc pe calendarul conturilor (FIR-29).

### 5.9 Cum se leagă de „Ce cere atenție”

Problemele financiare (factură restantă, buget depășit) sunt calculate în modulul 16 și arătate în [09 Consola: „Ce arde azi”](09-consola-semnale-creier.md) pe filele „Operațional” și „Financiar”; ele folosesc ceasul conturilor (5.5) și vederea de conturi a sesiunii. Acest modul nu are probleme proprii.

### 5.10 API

Un singur punct, GraphQL ([02 Magazia de date](02-magazie-date.md)):

| Operație | Intrare | Ieșire | Cine |
|---|---|---|---|
| `scena_finance` | `kind`: `firms`, `contracts`, `invoices` sau `budgets` | pentru `firms`, lista rândurilor de firmă (4.4); pentru `contracts`, lista rândurilor de contract (4.4), toate în vederea sesiunii (toate pentru proprietar, organizator și Financiar; contractele departamentului pentru un șef de departament; goală pentru un șef de echipă sau un executant); `null` pentru un `kind` necunoscut, pentru o sesiune fără domeniu (client, artist, echipă) și pentru un post inexistent | proprietar, organizator, post |
| `scena_finPanel` | `id`, `level` (`place` implicit sau `zone`) | panoul de la 5.8 | proprietar, organizator, post (un loc din afara domeniului e refuzat deja la poartă) |

Clientul, artistul și echipa nu pot apela niciuna (refuz la poartă).

## 6. Integrări și cazuri limită

### 6.1 Integrări

- Nu există servicii externe, nicio variabilă de mediu și niciun cont terț pentru acest modul. Datele sunt în magazia aplicației ([02 Magazia de date](02-magazie-date.md)); persistența (Supabase) este a magaziei.
- Browserul: formatarea numerelor, a sumelor și a datelor folosește API-ul de internaționalizare al browserului și al serverului (limbile ro-RO și en-GB, fusul Europe/Bucharest). Formularul de filtru folosește o cerere GET obișnuită, deci merge și fără scripturi (cu butonul „Arată”).
- QM ([10 QM](10-qm.md)) citește aceleași rânduri prin uneltele „firms_info” și „contracts_info” (cu aceleași reguli de domeniu); Creierul le indexează; panoul unui loc le arată (5.8).

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| `?dep=` cu un id necunoscut sau gol | vederea „toate”; alegerea rămâne pe „Financiar: toate departamentele” |
| `?dep=` cu un id de departament existent care nu are conturi | tabel gol, cifre 0; alegerea nu are opțiune pentru el și arată prima opțiune |
| `?stare=` cu valoare necunoscută | „Toate” |
| `?firma=` cu un id care nu e într-un rând vizibil (inclusiv firmă din alt departament) | panoul de oameni nu apare |
| `?firma=` pentru o firmă vizibilă fără oameni (adresă scrisă de mână) | panoul apare cu titlul „Oamenii <firmă> în structură (0)” și listă goală |
| Firma are mai mult de 3 locuri | primele trei nume și insigna „+<n>” |
| Firma are peste 80 de oameni (Scena Demo Trei: 126) | primii 80, apoi „Primele 80 din 126.” |
| Contract în ciornă | număr da, dată de semnare nu („nesemnat” în listă, „nesemnat încă, e ciornă” în pagină), semnatari da, facturi 0 |
| Ciornă marcată „semnat” | data semnării apare la următoarea citire, calculată din id și început |
| Contract încheiat | fără buton pe rând; evenimentul nu mai poate fi repetat; răspuns „Contractul e încheiat.” dacă cineva trimite formularul cu mâna |
| Contract în derulare cu data de sfârșit trecută | rămâne „în derulare”; nu există stare „expirat” (FIR-31) |
| Două apăsări rapide pe același buton | butonul e dezactivat cât durează cererea; a doua cerere ar muta cu încă o treaptă dacă ar ajunge; nu există idempotență (nespecificat în cod) |
| Departament fără șef | acțiunea răspunde „Contractul sau șeful departamentului nu există.” (nu se întâmplă în datele demo) |
| Sesiune fără drept la listă încercând pagina | „Pagina nu există” cu butonul de întoarcere al rolului |
| Șef de departament deschide contractul altui departament | „Pagina nu există” (nu „interzis”) |
| Id de contract necunoscut | „Pagina nu există” |
| Magazie fără structură | nicio firmă, niciun contract; paginile arată tabele goale |
| Tabelul de 51 de rânduri pe telefon | 15 rânduri, apoi „Arată încă 36” |
| Căutare în tabel fără rezultat (de exemplu „zzzz-nimic”) | toate rândurile se ascund; starea citibilă „Rânduri găsite: 0”; câmp golit: starea devine goală și rândurile revin |
| Limba engleză | etichetele, sumele („RON 880,000”), datele și numele termenelor trec în engleză; numele firmelor, obiectele și titlurile de post rămân în română |

### 6.3 Precizări

Această secțiune răspunde la întrebările pe care le-ar avea un constructor. **Unde o precizare de aici contrazice o secțiune anterioară, are prioritate precizarea.**

1. **Adevărul e codul, nu textele vechi.** Documentele vechi spun că pagina contractului o deschid „Organizatorul, Proprietarul, Financiar și șeful departamentului”; codul adaugă directorul de direcție (pentru departamentele direcției) și cere dreptul „oameni”. Urmează codul (FIR-21).
2. **Paginile de listă nu sunt ale șefilor.** Șeful unui departament nu are `/consola/firme` sau `/consola/contracte` (404, FIR-20 și FIR-44). Își vede contractele prin pagina unui contract (linkul vine din QM sau din casa departamentului), prin QM și prin GraphQL.
3. **Starea în engleză diferă între listă și pagină.** Lista: „Closed” pentru încheiat. Pagina contractului: „Finished”. Se păstrează diferența (două dicționare diferite).
4. **Chei de dicționar nefolosite.** Dicționarul are textele „Responsabil, loc” / „Owner, place” (nefolosit nicăieri), „Organizator și <firmă>” / „Organiser and <firm>” (nefolosit) și „concesiune” / „prestări” (nefolosite pe pagina listei). „Facturat / plătit” / „Invoiced / paid” apare doar ca început al explicației valorii dintr-un rând. Nu trebuie făcute coloane sau elemente din ele; le puteți lăsa în dicționar ca să aibă ambele limbi.
5. **Felul contractului nu apare în listă.** Lista nu are o coloană pentru „prestări” sau „concesiune”; felul se vede în pagina contractului (câmpul „Felul contractului”) și se explică în textul „Cum se citește” de pe pagina listei.
6. **Rândul de cifre are cel mult patru cartonașe.** Aici sunt trei. Cartonașele cu explicație primesc focus de la tastatură; explicația apare la cursor sau la focus și este citită de cititoarele de ecran.
7. **Câmpul de căutare apare doar peste 20 de rânduri.** Pe `/consola/contracte` cu toate cele 51 de contracte e vizibil; când filtrul de stare sau de departament lasă cel mult 20 de rânduri în tabel, câmpul nu se arată (decide stilul paginii: apare când tabelul are al 21-lea rând sau cât timp s-a scris ceva în el). Căutarea lucrează doar pe rândurile deja afișate de filtru.
8. **Pragul de telefon.** Aspectul de telefon al tabelelor începe la 640 px; cadrul aplicației (meniu, bară) trece la telefon la 768 px. Intervalul 640 până la 768 px arată tabelele largi cu bara de telefon.
9. **Pagina contractului nu se reîncarcă după acțiune.** Acțiunea reîncarcă doar `/consola/contracte`. Pagina `/consola/contracte/<id>` deschisă în altă filă arată starea nouă la următoarea deschidere.
10. **Locul contractului pentru firmele cu un singur contract.** Nu există nicio regulă care să lege `work_point_id` al contractului de lista de locuri a firmei: ele sunt independente (de exemplu contractul ctr-001 e la „Zona Beach, Please! Stage”, iar lista firmei începe tot cu sector-1, dar ctr-003 e la `central`).
11. **Numele de persoane sunt inventate și stabile.** Titularii posturilor (Nicoleta Zburdalnic, Maria Gâlgâitoru și restul din 4.7.2) vin din structura din modulul 06; dacă acel modul produce alți titulari, testele cu nume din 4.7.2 trebuie să citească numele din structură, nu din acest tabel. Regula semnatarilor (FIR-12) rămâne.
12. **Numărul de oameni al firmelor depinde de structură.** Cifrele 34, 126, 15, 20, 24, 20, 36, 15 și 40 din 4.7.1 sunt cele ale structurii cu 959 de posturi din modulul 06; testele cer explicit doar 126 (Scena Demo Trei), 20 (Paza Demo Nord) și faptul că patru firme au oameni și șase nu.
13. **Interpretarea „Angajator”.** Potrivirea e exactă pe numele firmei: un post cu „Angajator” scris altfel nu e numărat.
14. **Dialogul de confirmare nu are cheie de test proprie în afară de `scrim` și `dialog-close`.** Butoanele lui se găsesc după text.

## 7. Criterii de acceptare

### 7.1 Grupul de teste „datele de pornire ale conturilor”

- Dacă se citește magazia de pornire, atunci are între 12 și 18 firme, între 40 și 60 de contracte și între 120 și 200 de facturi (în demo: 15, 51, 150).
- Dacă se verifică fiecare firmă, atunci numele conține „Demo”, codul fiscal este „DEMO-” cu patru cifre, e-mailul se termină în „.example.test”, `synthetic` e adevărat și numele sunt toate diferite.
- Dacă se verifică angajatorii posturilor, atunci firmele Paza Demo Unu SRL, Scena Demo Trei SRL, Gustări Demo Patru SRL, Curat Demo Cinci SRL și Sanitar Demo Șase SRL au oameni, iar rândul de firmă Scena Demo Trei SRL arată 126 de oameni.
- Dacă se verifică fiecare contract, atunci valoarea e număr întreg mai mare ca 0, firma, departamentul, postul responsabil și locul există, iar `start` nu e după `end`; fiecare factură are sumă întreagă, contract existent și emitere înaintea scadenței.
- Dacă se însumează facturile fiecărui contract, atunci un contract încheiat se facturează întreg, o ciornă sau un contract abia semnat are suma 0, iar suma nu depășește niciodată valoarea.
- Dacă se strâng stările contractelor, atunci apar toate cele patru (ciornă, semnat, în derulare, încheiat).
- Dacă pornirea rulează pe o magazie deja pornită în care cineva a aprobat o factură, atunci aprobarea rămâne și contorul de versiune e 1.
- Dacă pornirea rulează pe o magazie fără structură, atunci nu apare nicio firmă și contorul de versiune nu e pus.
- Dacă datele de conturi trec printr-un instantaneu de magazie și înapoi, atunci cele patru colecții împreună au sub 70 KB, iar instantaneul întreg sub 700 KB.

### 7.2 Grupul de teste „F2: firmele contractoare își au oamenii în organigramă”

- Dacă se numără posturile, atunci sunt 959, iar Paza Demo Nord, Lumini Demo Alfa, Băuturi Demo Eta și Catering Demo Delta au fiecare cel puțin un om.
- Dacă se citesc oamenii Paza Demo Nord, atunci sunt exact 20, toți în departamentul 54, toți cu titlul „scanner”, „șef poartă” sau „redirectare”, iar posturile de „brățări” de la porți rămân ale organizatorului.
- Dacă se citesc oamenii firmelor de lumini, de băuturi și de catering, atunci Lumini Demo Alfa are doar departamentul 32, Băuturi Demo Eta doar 60, Catering Demo Delta doar `stand-6` până la `stand-10`, Gustări Demo Patru doar `stand-1` până la `stand-5`.
- Dacă se citesc firmele Medic Demo Doi, Structuri Demo Beta, Energie Demo Gamma, Deșeuri Demo Epsilon, Transport Demo Șapte și Navetă Demo Opt, atunci fiecare are 0 oameni și rândul ei de firmă are 0 oameni; toate posturile de la `central` rămân ale organizatorului.
- Dacă o magazie veche are angajatorii vechi și contorul de angajatori e șters, atunci recalcularea îi pune pe loc la versiunea 2, nu schimbă id-urile și titularii, dă 20 de oameni pentru Paza Demo Nord, iar o a doua rulare nu schimbă niciun post.

### 7.3 Grupul de teste „partea de contabilitate a fiecărui departament”

- Dacă se cere vederea departamentului 47, atunci contractele, facturile și bugetul sunt numai ale lui, iar lista e mai scurtă decât cea completă.
- Dacă se cer firmele din vederea departamentului 60, atunci fiecare rând numără doar contractele firmei din acea vedere.
- Dacă se calculează vederea pentru sesiuni, atunci șeful departamentului 47 primește vederea acestui departament, șefii Financiarului (F14, F13) și directorul general primesc toate conturile, un executant primește nimic, un șef de echipă primește nimic, o sesiune lipsă primește nimic.
- Dacă se ia directorul direcției 7, atunci vederea lui conține departamentul 47 și nu conține departamentul 60.

### 7.4 Grupul de teste „matricea de acces pentru conturi”

- Dacă clientul, artistul sau echipa cer conturile sau panoul unui loc, atunci sunt refuzați; organizatorul și proprietarul sunt primiți; fără sesiune se refuză.
- Dacă un șef de bar (F60) cere contractele, atunci cererea e primită; panoul pentru `bar-3` este primit, iar panoul pentru `scena-1` este refuzat; un executant (47a.1.1.1) este primit la `sector-1` și refuzat la `sector-2`.
- Dacă o zonă se cere cu `level` „zone”, atunci cererea e primită și răspunsul e tăiat la domeniu.
- Dacă șeful departamentului 47 cere contractele, atunci primește doar contractele departamentului 47; Financiarul (F14), organizatorul și proprietarul primesc toate cele 51; un executant sau un șef de echipă primește liste goale pentru firme, contracte, facturi și bugete.
- Dacă șeful departamentului 47 cere bugetele, atunci primește doar bugetul lui; un `kind` necunoscut dă nimic; clientul sau un post inexistent dau nimic.

### 7.5 Grupul de teste „panoul unui loc și al unei zone”

- Dacă șeful de la baruri (F60) deschide `bar-3`, atunci panoul arată conturi, stocul lui `bar-3` și doar contractele departamentului lui.
- Dacă un executant la `sector-1` deschide panoul, atunci nu are conturi: firmele, contractele și restanțele sunt goale, iar `bar-3` e refuzat.
- Dacă directorul general deschide `scena-1`, atunci vede firme și contracte; dacă șeful Financiarului (F14) deschide `scena-1`, care nu e în domeniul lui, atunci panoul e refuzat (nimic); la zona `sector-1` primește fie nimic, fie un panou cu `accounts` adevărat.
- Dacă o zonă se deschide ca organizator, atunci panoul are tipul „zone”, are mai multe locuri, iar stocul e doar al locurilor zonei; un id necunoscut sau o sesiune fără domeniu dau nimic.
- Dacă se citesc restanțele panoului, atunci sunt doar ale contractelor locului, de la cea mai întârziată, iar totalul restanțelor e suma lor.

### 7.6 Grupul de teste „conturile se citesc la momentul simulat”

- Dacă ceasul e cel real, în afara festivalului, atunci momentul conturilor al lui 2026-11-26 14:30 este 2026-11-26 14:30, iar al lui 2026-12-03 14:30 și al lui 2027-01-11 14:30 este același; problemele de factură restantă și rândurile de facturi sunt aceleași.
- Dacă ora reală e 03:00 pe 2026-11-26, atunci momentul conturilor este 2026-11-27 03:00; la 23:30 este 2026-11-26 23:30.
- Dacă ceasul demo se pune pe ziua festivalului 2026-07-10, minutul 20:00, atunci momentul conturilor este 2026-11-28 20:00; pe ziua 2026-07-12, minutul 25:30, este 2026-12-01 01:30; scos din nou, este 2026-11-26 12:00.
- Dacă ceasul demo trece peste scadența unei facturi, atunci factura devine restantă și în vederea de control, și în paginile de facturi, cu același număr de întârzieri.

### 7.7 Grupul de teste „starea unui contract”

- Dacă un executant din departamentul contractului încearcă să mute o ciornă, atunci e refuzat; dacă șeful departamentului o mută, atunci starea devine „semnat” și magazia o păstrează.
- Dacă Financiarul încearcă să mute un contract încheiat, atunci e refuzat.

### 7.8 Grupul de teste „paginile de dosar: poarta”

- Dacă un post (șeful F64) cere `/consola/contracte/ctr-033`, atunci poarta îl lasă; `/consola/contracte` (lista), `/consola/salarizare` și `/consola/creierul` nu le lasă; `/consola/oameni/64a.3/altceva` nu îl lasă.
- Dacă un client, un artist sau echipa cer pagina unui contract sau un dosar de persoană, atunci poarta îi refuză; organizatorul e lăsat.

### 7.9 Grupul de teste „porțile paginilor și ale acțiunii” (securitate)

- Dacă se citesc paginile `/consola/firme` și `/consola/contracte`, atunci amândouă cer dreptul „harta”.
- Dacă se citește fișierul acțiunii de contract, atunci cere rolul organizator (proprietarul trece oricum).

### 7.10 Grupul de teste „tiparul calm pe paginile Bani” (parte)

- Dacă se citește pagina contractelor, atunci are șase coloane, un filtru de stare în adresă cu valorile „toate”, „ciorna”, „semnat”, „in_derulare”, „incheiat”, o singură acțiune pe rând, iar câmpurile „responsabil”, „loc” și „termene” sunt în catalogul de câmpuri al dosarului.
- Dacă se citește pagina firmelor, atunci are rând de cifre cu cel mult patru cartonașe, cu explicația ascunsă până la cursor sau focus, și are rândul „Vezi și”.
- Dacă se citesc cuvintele „calm”, atunci există în ambele limbi și nu au liniuțe lungi sau medii.

### 7.11 Grupul de teste „tabelele pe telefon”

- Dacă un tabel primește limita de telefon 10 și căutarea, atunci are atributul de limită și starea „restrâns”; un rând care vine din propria componentă rămâne neatins; celulele primesc eticheta coloanei lor.

### 7.12 Grupul de teste „înregistrările QM, dosar: contracte”

- Dacă se citesc înregistrările de contract în două magazii pornite separat, atunci sunt identice octet cu octet.
- Dacă se citește lista, atunci primele trei id-uri sunt `ctr-001`, `ctr-002`, `ctr-003`, valoarea primului e 88.000.000 de bani, ciornele nu au dată de semnare, iar celelalte au data semnării înaintea începutului.
- Dacă cineva întreabă „cine a semnat contractul cu firma Sanitar Demo Șase și la ce dată”, atunci răspunsul conține semnatarul organizatorului, semnatarul firmei, data semnării și numărul „CTR-2026-033”; la „numărul contractului cu Sanitar Demo Șase” conține „CTR-2026-033” și „CTR-2026-034”.
- Dacă se întreabă „ce contracte expiră luna asta”, atunci răspunsul are numere „CTR-2026-…” și „signed <zi> <lună> 2026”, fără textul „signing date is not kept”.
- Dacă se întreabă „ce contracte avem semnate”, atunci răspunsul conține „CTR-2026-001” și „semnat 2 aprilie 2026”, iar magazia nu are nicio cheie de semnare pe contracte.
- Dacă se cer contractele firmei „Paza Demo Unu”, atunci numele firmei apare o singură dată, se citesc primele două, oferta spune câte au rămas și cere numărul sau obiectul unuia (în ambele limbi).

### 7.13 Grupul de teste „blocajele de ștergere ale constructorului” (parte)

- Dacă se încearcă ștergerea unui departament care are contracte, atunci ștergerea e refuzată și departamentul rămâne.
- Dacă un șablon scoate un departament, atunci comparația arată contractele și firmele lui ca afectate (numere și nume pentru primele trei firme); fără schimbare, afectatele sunt 0.

### 7.14 Grupul de teste „Creierul”

- Dacă se construiește indexul Creierului, atunci conține oameni, posturi, departamente, locuri, firme, contracte, stoc și acte, cu legături.

### 7.15 Scenariul de browser 26 („26. QM știe tot despre oameni și contracte”; partea de contract)

- Dacă proprietarul deschide `/consola/contracte/ctr-033`, atunci elementul `dosar-contract` e vizibil, iar `dosar-signed_at`, `dosar-org_signatory_name`, `dosar-firm_signatory_name` și `dosar-number` au valorile paginii, numărul fiind „CTR-2026-033”.
- Dacă proprietarul întreabă QM în română „Cine a semnat contractul cu firma Sanitar Demo Șase și la ce dată?”, atunci răspunsul, în engleză, conține numărul, semnatarul organizatorului, semnatarul firmei și data în engleză, și are forma „signed on … for the organiser”; la „Numărul contractului cu firma Curat Demo Cinci?” conține „CTR-2026-029”.
- Dacă șeful F64 deschide `/consola/contracte/ctr-001`, atunci vede „Pagina nu există”; la `/consola/contracte/ctr-033` (departamentul lui) e primit.

### 7.16 Scenariul de browser 38 („38. Salt rapid”; partea de tabel)

- Dacă se deschide `/consola/contracte` și se scrie „zzzz-nimic” în căutarea tabelului, atunci starea citibilă spune „Rânduri găsite: 0”; golit câmpul, starea devine goală.

### 7.17 Scenariul de browser 27 („27. Integrare”; partea de meniu)

- Dacă se deschide meniul lateral al unui rol cu dreptul „harta”, atunci există legătura „Financiar” spre `/consola/firme`; pentru un rol fără acest drept legătura nu se vede.

### 7.18 Scenariul de browser 23 („23. QM”; partea de firme și contracte)

- Dacă se întreabă QM în română „Ce firme avem?” și „Ce contracte sunt semnate?”, atunci răspunsurile conțin cuvintele „firme” și, respectiv, „contracte”.

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește modulul „Firme și contracte” al aplicației Cue Drop, exact după fișierul „Modulul 15: Firme și contracte”. Aplicația are deja poarta cu roluri (modulul 01), magazia de date cu jurnal de evenimente (modulul 02), cadrul cu meniu și limbă (modulul 03), structura cu departamente, posturi, locuri și câmpul „Angajator” (modulul 06), ceasul simulat al Event Control (modulul 08) și oamenii cu posturi (modulul 12). Folosește stack-ul și convențiile din „02-stack-si-conventii”, aspectul din „03-design”, entitățile din „04-date” și regulile de acces din „05-roluri-si-acces”. Facturile, bugetele, stocul și salarizarea sunt ale modulului 16: aici construiești doar firmele, contractele, ceasul conturilor și pagina contractului cu lista ei de facturi.
>
> Lucrează în ordinea aceasta și oprește-te după fiecare pas ca să rulezi testele:
>
> 1. **Datele de pornire** (secțiunea 5.2 cu tabelele din 4.7.1 și 4.7.2): cele 15 firme, cele 51 de contracte, termenele fixe, facturile de la 5.4 și bugetele, versionate și puse o singură dată (FIR-03, FIR-04), deasupra structurii. Verifică totalurile de la începutul lui 4.7.
> 2. **Regula oamenilor firmei** (tabelul 4.7.5, FIR-32 și FIR-33): câmpul „Angajator” al posturilor, cu recalcularea unică pentru o magazie veche. Verifică 126, 20 și cele șase firme fără personal.
> 3. **Înregistrarea contractului la citire** (FIR-09 până la FIR-14, algoritmul de la 5.3): număr, dată de semnare, semnatari, calculate, nescrise. Verifică ctr-001, ctr-033, o ciornă.
> 4. **Ceasul conturilor** (5.5, FIR-29 până la FIR-31): verifică toate rândurile din 4.7.3.
> 5. **Vederile și rândurile de citire** (4.4, FIR-20 până la FIR-26) și rezolvatorii GraphQL (5.10) cu domeniul sesiunii (FIR-21).
> 6. **Acțiunea de schimbare a stării** (5.6, FIR-16 până la FIR-19), cu evenimentul din 4.6.
> 7. **Paginile** (secțiunea 3, în ordinea 3.1, 3.2, 3.3 cu 3.4, 3.5 și 3.6): textele RO și EN exact cum sunt date, aspectul de telefon, căutarea, filtrul, dialogul, erorile.
> 8. **Panoul unui loc** (5.8) și blocajele de ștergere (FIR-34), dacă modulele 06 și 08 sunt gata.
>
> Când o regulă pare neclară, caută întâi în secțiunea 6.3 („Precizări”): acolo sunt răspunsurile verificate, iar ele au prioritate.
>
> Reguli care nu se negociază: toate datele sunt marcate demo și nu apare nicio firmă sau sumă reală (FIR-01); sumele sunt bani întregi (FIR-05); numărul, data semnării și semnatarii se calculează la citire și nu se scriu în magazie (FIR-09, FIR-42); un contract merge doar înainte, o treaptă o dată, iar „Încheie” întreabă întâi (FIR-16, FIR-18); paginile de listă sunt doar ale organizatorului și proprietarului, pagina unui contract e tăiată pe domeniul sesiunii și iese „Pagina nu există” pentru ce nu e al sesiunii (FIR-20, FIR-21); ceasul conturilor nu citește data reală (FIR-29, FIR-30); fără liniuțe lungi sau medii în texte; sufixul „Demo” rămâne în numele firmelor.
>
> Scrie teste automate pentru fiecare propoziție „Dacă …, atunci …” din secțiunea 7, folosind exact datele demo din secțiunea 4.7 și forma înregistrării din 4.6. Modulul e gata când toate trec, iar scenariile de browser din 7.15 și 7.16 merg în browser.

## 9. Prioritate la demo

**Important.** Firmele și contractele dau „povestea banilor” a platformei: o firmă inventată, un contract cu număr, semnatari și facturi, o schimbare de stare scrisă în jurnal. Nu sunt diferențiatorul demo-ului (acela e QM), dar QM, Creierul și panoul unui loc le citesc, așa că întrebările despre contracte și firme au nevoie de ele. Un demo scurt poate trece fără paginile de bani, dar cu datele de pornire prezente, ca QM să poată răspunde.

Dacă timpul e scurt, ordinea de tăiere (de la ce se păstrează sigur la ce se lasă):

| Nivel | Ce intră | Timp estimat cu AI |
|---|---|---|
| Minim | datele de pornire (firme, contracte, termene; facturile pot fi goale), numărul, data semnării și semnatarii calculați, lista de contracte cu filtrul de stare, pagina contractului fără tabelul de facturi, ceasul conturilor | 3 ore |
| Bun | lista de firme cu oamenii unei firme și regula „Angajator”, facturile de pornire și tabelul lor în pagina contractului, acțiunea „mută cu o treaptă” cu dialogul „Închei contractul?” și evenimentul de jurnal, alegerea departamentului, RO și EN complet | plus 2 ore |
| Complet | căutarea în tabel, aspectul de telefon cu limita de 15 rânduri, panoul unui loc, rezolvatorii GraphQL cu domeniul sesiunii, blocajele de ștergere ale constructorului, tot setul de teste de la 7 | plus 2 ore |
