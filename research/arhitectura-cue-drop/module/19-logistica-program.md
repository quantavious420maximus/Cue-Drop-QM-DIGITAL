# Modulul 19: Logistică și program

Prioritate la demo: **important**. Depinde de: [06 Structura și deciziile](06-structura-decizii.md), [08 Event Control](08-event-control.md). Folosește și: [02 Magazia de date](02-magazie-date.md) (colecțiile, jurnalul, bara live, gemenul digital), [03 Cadrul aplicației](03-cadru-limba-tur.md) (componentele de pagină, filele, tabelul, RO/EN), [04 Start, ghid și „Pornește de la zero”](04-start-reset.md) (semănarea „Program de test”), [18 Juridic](18-juridic.md) (regulile confirmate din contracte), [21 Siguranța publicului](21-siguranta-publicului.md) (anulări și înlocuiri care schimbă un slot), [24 Magazin, coș, plată](24-magazin-cos-plata.md) (biletul de o zi), [25 Biletul meu](25-bilet-locatie.md) (unde apar anunțurile), [32 Campanii de clipuri](32-campanii-clipuri.md) (materialele legate de un concert), [20 Recomandări și suport](20-recomandari-suport.md) (consola Suport citește anunțurile trimise).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md).
Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact, cu varianta engleză alături acolo unde dicționarul are una. `<...>` într-un șablon este un loc rezervat, descris în cuvinte. Numele cu litere mici și liniuță jos (de exemplu `starts_at`) sunt chei de date pe care le alegem noi, nu cod. „Slot” este un concert al unui act pe o scenă, într-un interval. „Mutare” este schimbarea orei de început a unui slot. Orele sunt locale, `AAAA-LL-ZZTHH:MM`, fără fus orar. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. Unde un text mai vechi și codul nu se potrivesc, codul și testele sunt adevărul.

## 1. Scop

Modulul are două fețe pe același set de date, „Programul de test” (trei zile inventate, 7 până la 9 iulie 2027, patru scene, acte inventate):

1. **Consola `/consola/logistica`** (organizator și proprietar): o pagină cu patru cifre și trei file. Fila „Sarcini” arată sarcinile logistice și le bifează. Fila „Transporturi și furnizori” arată autocarele și furnizorii. Fila „Programul” arată concertele pe zile și scene, cu butonul „Mută” la fiecare.
2. **Programul public `/program`** (client, organizator, proprietar): aceleași concerte, doar de citit, pe zile și scene. Un concert mutat sau înlocuit este marcat „Modificat”, unul anulat este tăiat și marcat „Anulat”. Pagina se actualizează singură, prin bara live.
3. **Mutarea unui concert, cu previzualizare**: „Vezi impactul” spune în cuvinte ce atinge mutarea (transporturi, sarcini, bilete de o zi, materiale de campanie) fără să scrie nimic. „Aplică” mută concertul, mută cu aceleași minute transporturile și sarcinile legate de el și trimite un anunț fiecărui bilet de o zi valabil în ziua aceea.
4. **Anunțurile pe bilet**: textul anunțului, starea „necitit” și „Am înțeles” (cardul apare pe pagina „Biletul meu”, modulul 25).
5. **Sarcini din contracte**: fiecare regulă de termen confirmată din Juridic, dintr-un document al cărui nume începe cu „Contract”, devine o sarcină cu responsabil și termen calculat, o singură dată.
6. **Legăturile cu restul aplicației**: evenimentul de jurnal care face bara live să anunțe schimbarea, rândul „fani anunțați” din Suport, semnalele din „Ce arde azi”, legătura dintre slot și locul de lucru din structură, „slug”-ul actului folosit de paginile de artist, operațiile de gemen digital (`scena_programme`, `scena_tasks`, `scena_previewMove`, `scena_applyMove`, `scena_setTaskStatus`, `scena_notifications`).

### Non-scopuri

- Nu este programul real al ediției 2026 (134 de seturi, 5 zile, 3 scene). Acela trăiește în Event Control ([08 Event Control](08-event-control.md), secțiunea 4.6) și este doar reluat acolo. Pe `/program` nu trebuie să apară niciun act real din 2026.
- Nu are formular de creat, editat sau șters un concert, un furnizor sau un transport. Programul, furnizorii și transporturile vin numai din semănare ([04 Start](04-start-reset.md), secțiunea 4.10). Doar mutarea unui concert și bifarea unei sarcini scriu din interfață.
- Nu are „acum și urmează” (concertul care cântă acum, cel care urmează). Programul public arată toate concertele zilei, în ordinea scenei; „acum” și „urmează” apar numai în Event Control ([08 Event Control](08-event-control.md), secțiunea 3.4.1).
- Nu rambursează, nu compensează și nu promite bani. Anunțul spune ce s-a mutat și când, nimic despre bani. Alegerile fanului (altă zi, beneficiu, rambursare) aparțin modulului [21 Siguranța publicului](21-siguranta-publicului.md).
- Nu anulează și nu înlocuiește concerte. Aceasta este decizia organizatorului din modulul 21; modulul de față doar desenează rezultatul (marcajul „Modificat” sau „Anulat”) și își poate mișca slotul când i se cere.
- Nu trimite e-mail, SMS sau notificări push. „Anunțat” înseamnă o înregistrare în colecția de notificări a biletului, citită pe pagina „Biletul meu”.
- Nu are conturi de furnizor, contracte editabile sau plăți. Contractele se citesc în Juridic ([18 Juridic](18-juridic.md)).
- Nu cere autentificare proprie: nu există login aici. Poarta aplicației ([01 Poarta](01-poarta-roluri-qr.md)) hotărăște cine intră; cine face mutarea este mereu actorul demo „organizator:demo”.

## 2. Cine îl folosește

Matricea completă este în [../05-roluri-si-acces.md](../05-roluri-si-acces.md); cine este proprietar și cine are un rol hotărăște [01 Poarta, rolurile, codurile QR](01-poarta-roluri-qr.md).

| Rol | `/consola/logistica` | `/program` | Operații de gemen digital | Ce vede sau face | Limite |
|---|---|---|---|---|---|
| Proprietar (sesiunea parolei) | da | da | toate cele de mai jos | tot: bifează sarcini, mută concerte | niciuna |
| Organizator (rol) | da | da | toate cele de mai jos | tot: bifează sarcini, mută concerte, citește programul | nu are voie la operațiile de locație ale participantului |
| Client (fan cu bilet) | nu (403) | da | `scena_programme` și `scena_notifications` doar pentru biletul lui | citește programul, primește anunțurile pe bilet | niciun drept de scriere aici |
| Artist | nu (403) | nu (403) | `scena_programme` | vede programul prin pagina lui `/artist/<slug>`; află de mutare prin bara live (modulul 29) | doar actul lui |
| Echipă | nu (403) | nu (403) | nimic | nimic | nimic |
| Post (rol legat de un post) | nu (403) | nu (403) | nimic din acest modul | nimic | nimic |
| Marketing | nu (403) | nu (403) | nimic | nimic | doar Studio |
| Fără sesiune | redirecționare la `/parola` | redirecționare la `/parola` | 401 | nimic | nimic |

- Pe pagini, un rol fără drept primește 403 de la poartă; fără sesiune, redirecționare la `/parola?inapoi=<calea>` ([01 Poarta](01-poarta-roluri-qr.md)). Pe rutele API, fără drept este 401.
- Acțiunile de server ale paginii (previzualizare, aplicare, bifare) nu mai verifică rolul: stau în spatele porții de pe `/consola/logistica`. O cerere care nu trece de poartă nu ajunge la ele.
- Meniul: „Logistică” este ultimul element din grupul „Bani” al consolei (după „Financiar”, „Venituri”, „Parteneri”, „Raport”). „Program” este ultimul dintre cele cinci legături de lângă consolă („Start”, „Regie”, „Coduri QR”, „Echipa”, „Program”) și apare și în meniul de unelte al antetului de site, alături de „Start” și „Echipa”.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (4), capturate din aplicația de referință:

- [/program · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=72-2) · 1440x1077 · pagina 06 Instrumente
- [/consola/logistica · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=31-2) · 1440x1124 · pagina 03 Bani
- [/consola/logistica [Programul] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=180-2) · 1440x1883 · pagina 03 Bani
- [/consola/logistica [Transporturi] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=179-2) · 1440x900 · pagina 03 Bani
<!-- figma-end -->

Titlurile filei de browser: consola „Logistică · Cue Drop” / „Logistics · Cue Drop”; programul public „Program · Cue Drop” / „Programme · Cue Drop”.

### 3.1 Consola `/consola/logistica`

Scop: planificatorul vede dintr-o privire ce are de făcut (sarcini), ce transporturi sunt legate de concerte și cum arată programul, și mută un concert știind ce atinge.

Pagina se citește din nou la fiecare vizită (nu se ține în memorie): programul și sarcinile se schimbă în timpul rulării. La fiecare vizită, contractele confirmate în Juridic de la ultima vizită devin sarcini (regula LOG-18).

De sus în jos:

**3.1.1 Antetul**

| Element | Text RO | Text EN | Poziție | Acțiune |
|---|---|---|---|---|
| Titlul paginii (h1) | „Logistică” | „Logistics” | sus, stânga | nimic |
| Prima propoziție a subtitlului (vizibilă) | „Programul demo al ediției 2027 (acte inventate, nu artiști reali), pe zile și scene, transporturile și sarcinile din contracte.” | „The demo programme of the 2027 edition (made-up acts, not real artists), by day and stage, the transports and the tasks that come from contracts.” | sub titlu | nimic |
| Partea strânsă „Despre această pagină” | rezumatul „Despre această pagină” | „About this page” | sub propoziția de mai sus | un clic o deschide (element „details”) |
| În partea strânsă, rândul 1 | „Programul real al ediției 2026 e în Event Control.” | „The real programme of the 2026 edition is in Event Control.” | în interior | nimic |
| În partea strânsă, rândul 2 | „Când mutăm un concert, vedem în lanț ce atinge și anunțăm fanii care au bilet doar pentru ziua aceea. Programul din demo e inventat, cu nume de acte inventate. „Mută” arată mai întâi ce atinge schimbarea și abia apoi o aplică.” | „When we move a concert, we see in a chain what it touches and tell the fans who hold a ticket only for that day. The programme in the demo is made up, with made-up act names. "Move" first shows what the change touches and only then applies it.” | în interior | nimic |

Textul complet al subtitlului este „Programul demo al ediției 2027 (acte inventate, nu artiști reali), pe zile și scene, transporturile și sarcinile din contracte. Programul real al ediției 2026 e în Event Control.”; componenta de deschidere ține prima propoziție (până la primul „. ”) în vedere și restul sub „Despre această pagină”.

**3.1.2 Rândul de cifre** (patru plăci, `data-kpi`, în ordinea de mai jos; explicația fiecăreia apare la trecerea cursorului sau la focusul de tastatură, dar este în pagină și pentru cititoarele de ecran)

| # | Etichetă RO / EN | Valoare | Explicație RO / EN | Clic |
|---|---|---|---|---|
| 1 | „Concerte” / „Concerts” | numărul de sloturi (9 în datele demo) | „în program” / „in the programme” | ancoră `#program`: deschide fila „Programul” |
| 2 | „Transporturi” / „Transports” | numărul de transporturi (6) | „planificate” / „planned” | ancoră `#transport`: deschide fila „Transporturi și furnizori” |
| 3 | „Sarcini deschise” / „Open tasks” | sarcinile cu starea „de făcut” (9 la pornire) | „de {n} în total” / „of {n} in all”, unde {n} este numărul tuturor sarcinilor (9 la pornire) | ancoră `#sarcini`: deschide fila „Sarcini” |
| 4 | „Furnizori” / „Suppliers” | numărul de furnizori (4) | „pentru transport, tehnic, catering, securitate” / „for transport, tech, catering, security” | niciunul (placă simplă, focusabilă) |

Dacă o valoare este goală (nedefinită) placa arată semnul de valoare lipsă al sistemului de design; nu se întâmplă aici, numerele sunt mereu definite (0 este afișat ca 0).

**3.1.3 Filele** (bara de file cu eticheta ARIA „Logistica, pe secțiuni” / „Logistics, by section”; fiecare filă are `data-testid` = `tab-sarcini`, `tab-transport`, `tab-program`)

| Ordine | Etichetă RO / EN | Număr lângă etichetă | `data-testid` | Filă deschisă la încărcare |
|---|---|---|---|---|
| 1 | „Sarcini” / „Tasks” | numărul sarcinilor deschise, doar când nu este zero | `tab-sarcini` | da (prima) |
| 2 | „Transporturi și furnizori” / „Transports and suppliers” | niciunul | `tab-transport` | nu |
| 3 | „Programul” / „The programme” | niciunul | `tab-program` | nu |

Comportament: toate cele trei panouri rămân montate; doar cel ales este vizibil (cele ascunse au atributul „hidden”), așa că ce s-a scris într-un formular „Mută” rămâne când schimbi fila. O adresă cu ancora `#sarcini`, `#transport` sau `#program` (sau cu ancora unui element din interiorul unui panou) deschide fila respectivă la încărcare și la orice schimbare de ancoră, apoi derulează la element. O adresă fără ancoră deschide „Sarcini”.

**3.1.4 Fila „Sarcini”** (panou cu titlul „Sarcini” / „Tasks” urmat de insigna de avertizare „{n} de făcut” / „{n} to do”, unde {n} este numărul sarcinilor deschise)

- Stare goală (nicio sarcină): „Nicio sarcină. Sarcinile apar din regulile de termen confirmate ale documentelor „Contract…” din Juridic.” / „No task. Tasks appear from the confirmed deadline rules of the "Contract…" documents in Legal.”
- Altfel, un tabel cu antetul „Sarcină” / „Task”, „Responsabil” / „Owner”, „Termen” / „Due”, „Stare” / „Status”. Rândurile sunt în ordinea termenului, apoi a id-ului.

| Celulă | Conținut | Detalii |
|---|---|---|
| Sarcină (celula principală) | titlul sarcinii (tradus în engleză din glosarul programului când sarcina e de șablon: regula LOG-32); dacă sarcina e făcută, textul e tăiat și atenuat | sub titlu, pe o linie mică (ascunsă pe telefon): numele documentului sursă și/sau „Legată de „{act}”” / „Linked to "{act}"”, despărțite prin „ · ”; linia lipsește când sarcina nu are nici document, nici slot |
| Atributul `title` al liniei mici | „„<propoziția regulii>”” | doar când sarcina vine dintr-o regulă și propoziția regulii diferă de titlu după ce se taie punctele și spațiile de la capăt și se ignoră majusculele |
| Responsabil | numele responsabilului | text discret |
| Termen | termenul scris cu ora doar când nu e miezul nopții: „2027-06-15T00:00” apare „15 iunie 2027”, „2027-07-08T17:00” apare „8 iulie 2027, 17:00” (în engleză „8 July 2027, 17:00”) | nu se rupe pe rânduri; pe telefon poartă numele coloanei în față |
| Stare (acțiune) | buton discret cu un cerc și un text | vezi mai jos |

Butonul din celula „Stare”:
- Dacă sarcina este deschisă: cerc gol și textul „De făcut” / „To do”; `aria-pressed` este fals; eticheta ARIA „Bifează: <titlu>” / „Tick off: <title>”. Un clic o marchează „facut”.
- Dacă sarcina este făcută: cerc plin cu semnul ✓ și textul „Făcută” / „Done”; `aria-pressed` este adevărat; eticheta ARIA „Redeschide: <titlu>” / „Reopen: <title>”. Un clic o marchează „de_facut”.
- Butonul trimite un formular cu id-ul sarcinii și starea nouă (cealaltă decât cea de acum). Nu există mesaj de reușită; pagina se reîncarcă și rândul arată noua stare. Un id necunoscut sau o stare greșită se ignoră în tăcere în interfață (domeniul întoarce eroare, pagina nu o arată).

**3.1.5 Fila „Transporturi și furnizori”** (panou cu titlul „Transporturi și furnizori” / „Transports and suppliers”)

- Un rând de insigne, câte una pe furnizor: „<nume furnizor> · <fel>”, unde felul este „transport”, „tehnic”, „catering” sau „securitate” (în engleză „transport”, „technical”, „catering”, „security”). Un fel necunoscut se scrie așa cum e. Ordinea este cea în care sunt păstrați furnizorii.
- Tabel cu antetul „Transport” / „Transport”, „Plecare” / „Departure”, „Din” / „From”, „Pentru” / „For”, „Furnizor” / „Supplier”. Rândurile sunt în ordinea orei de plecare.

| Celulă | Conținut |
|---|---|
| Transport (principală) | eticheta transportului (tradusă în engleză din glosar: „Autocar spre X” devine „Coach to X”, „Autocar de întoarcere, seara de 8 iulie” devine „Return coach, evening of 8 July”) |
| Plecare | ora ca „8 iulie, 20:30” / „8 July, 20:30” |
| Din | locul de plecare scris cum e în date („Gara de test”, „Scenă 1”) |
| Pentru | numele actului slotului servit, sau „-” când transportul nu servește niciun slot sau slotul nu mai există |
| Furnizor | numele furnizorului, sau „-” când nu există |

În engleză, numele actelor, ale scenelor și ale furnizorilor rămân ca în date.

**3.1.6 Fila „Programul”** (panou cu titlul „Programul” / „The programme” urmat de o insignă de avertizare cu numele evenimentului din primul slot, în datele demo „Program de test” / în engleză, când nu există niciun slot, „Test programme”; în dreapta titlului legătura „Magazinul biletelor de o zi” / „The one-day ticket shop” către `/magazin?magazin=program-test`)

- Stare goală (niciun slot): „Programul este gol.” / „The programme is empty.”
- Altfel: câte un bloc pe zi, în ordine crescătoare. Fiecare bloc are un titlu de al treilea nivel cu ziua scrisă „8 iulie 2027” / „8 July 2027” (în fusul Europe/Bucharest), apoi o grilă pe două coloane de la 768 px în sus și pe o coloană sub 768 px. Pentru fiecare scenă din tot programul (în ordine alfabetică a numelui, nu doar cele care au concerte în ziua aceea) există o celulă cu numele scenei ca supratitlu mic, apoi lista concertelor zilei pe scena aceea, în ordinea orei de început.
- O celulă fără concerte arată „Nimic programat.” / „Nothing scheduled.”
- Un concert este un card cu: numele actului (titlu), apoi linia „{a} până la {b}” / „{a} to {b}” cu orele de început și sfârșit ca „21:30” (de exemplu „21:30 până la 23:00”), apoi butonul „Mută” (3.1.7). Un concert anulat sau mutat nu este marcat pe consolă; marcajele sunt doar pe programul public.

**3.1.7 „Mută” la un concert** (componentă pe fiecare card de concert)

Stări:

1. **Închisă**: butonul discret „Mută” / „Move”, cu eticheta ARIA „Mută <act>” / „Move <act>”. Sub el, dacă o mutare tocmai s-a făcut, un paragraf cu rol „status”, mic, în ton „reușită”: „Mutat. {n} fani anunțați.” / „Moved. {n} fans told.” sau, când n este zero, „Mutat. Nu era niciun fan de anunțat.” / „Moved. There was no fan to tell.” Un clic pe „Mută” deschide formularul și șterge mesajul de reușită.
2. **Deschisă, fără previzualizare**: un câmp de tip dată și oră locală (`datetime-local`) cu eticheta „Noua oră de început” / „The new start time”, completat inițial cu ora de început a concertului; sub el butoanele „Vezi impactul” / „See the impact” (primar, dezactivat cât timp se lucrează sau când câmpul e gol) și „Renunță” / „Cancel” (discret).
3. **Deschisă, cu previzualizare reușită**: sub câmp un paragraf cu rol „status”: propoziția impactului (regula LOG-16), urmată, doar când există fani de anunțat (adresa de e-mail distinctă a deținătorilor de bilete de o zi, mai mult de zero), de un spațiu și „{n} fani vor fi anunțați.” / „{n} fans will be told.” Butonul „Vezi impactul” este înlocuit de „Aplică” / „Apply” (primar, dezactivat cât timp se lucrează). „Renunță” rămâne.
4. **Deschisă, cu previzualizare refuzată**: sub câmp mesajul de eroare al domeniului în ton „primejdie” (textele exacte în 5.2). „Vezi impactul” rămâne.
5. **Aplicare refuzată**: același tip de mesaj de eroare sub câmp; formularul rămâne deschis.
6. **Aplicare reușită**: formularul se închide, previzualizarea se șterge, apare mesajul de reușită din starea 1.

Reguli de interfață: orice schimbare a valorii din câmp șterge previzualizarea și eroarea, deci „Aplică” dispare și „Vezi impactul” revine; „Renunță” închide formularul și șterge previzualizarea și eroarea. Când formularul se redeschide după o mutare, câmpul păstrează ultima valoare scrisă, nu ora nouă a concertului (vezi 6.3).

Mesajele care rămân după aplicare: după o aplicare reușită, serverul reîmprospătează `/consola/logistica` și `/consola/suport`, deci cardul concertului arată noua oră și Suport arată noul rând „fani anunțați”.

**3.1.8 „Vezi și”** (la capătul paginii, un rând discret de legături, `data-testid="tb-context"`, eticheta ARIA „Vezi și” / „See also”)

Trei legături, în această ordine, fiecare vizibilă doar dacă sesiunea poate deschide pagina: „Financiar” / „Finance” (`/consola/firme`, titlul din detaliu „Firme, contracte, facturi, bugete, stoc și salarizare.” / „Firms, contracts, invoices, budgets, stock and payroll.”), „Venituri” / „Revenue” (`/consola/venituri`, „Încasările zilei, pe ore și pe locuri.” / „The takings of the day, by hour and by place.”), „Structura” / „Structure” (`/consola/structura`, „Direcții, departamente și posturi.” / „Divisions, departments and posts.”). Detaliul este atributul `title` al legăturii.

**3.1.9 Stări ale paginii**

| Stare | Ce se vede |
|---|---|
| Încărcare | antetul apare primul (titlu și subtitlu); corpul arată scheletul de pagină al sistemului de design până se citește magazia |
| Gol | cifrele sunt 0; fila „Sarcini” arată textul de stare goală; fila „Programul” arată „Programul este gol.”; tabelul de transporturi are doar antetul și nicio insignă de furnizor |
| Eroare | pagina nu are ecran de eroare propriu; o eroare la citirea magaziei ajunge la ecranul general de eroare al aplicației ([03 Cadrul](03-cadru-limba-tur.md)) |
| Telefon (sub 768 px) | cifrele se așază pe două coloane sau una, conform sistemului de design; barul de file derulează pe orizontală; tabelele devin liste cu rânduri de două linii: celula principală, apoi celelalte celule cu numele coloanei în față (cele marcate „cu etichetă”), butonul de stare ca acțiune; linia mică de sub titlul sarcinii (document, „Legată de”) este ascunsă; grila zilei are o coloană; câmpul „Noua oră de început” umple lățimea cardului |
| Fără drept | un rol fără drept primește 403 de la poartă, înainte de pagină (secțiunea 2) |
| Rol cu meniul consolei | pagina stă în învelișul consolei, cu meniul lateral, și are „Logistică” evidențiat |

### 3.2 Programul public `/program`

Scop: orice client (și organizatorul) vede ce se cântă, când și unde, și își dă seama imediat ce s-a schimbat. Pagina este în învelișul „program”: o sesiune care are meniul consolei îl păstrează în jurul paginii, oricine altcineva vede pagina sub antetul site-ului ([03 Cadrul](03-cadru-limba-tur.md)).

De sus în jos:

| Element | Text RO | Text EN | Poziție | Acțiune / `data-testid` |
|---|---|---|---|---|
| Titlul (h1) | „Programul” | „The programme” | sus | nimic |
| Prima propoziție a subtitlului | „Program demo pentru ediția 2027 (7 până la 11 iulie 2027), cea din magazin.” | „Demo programme for the 2027 edition (7 to 11 July 2027), the one in the shop.” | sub titlu | nimic |
| Partea strânsă „Despre această pagină” | restul subtitlului | „About this page” | sub propoziție | se deschide la clic |
| Restul subtitlului | „Actele sunt inventate: niciun artist real nu e pe listă. Programul real, publicat pentru ediția 2026, se vede doar în Event Control, ca reluare. Ce se schimbă apare aici imediat. Cele marcate „Modificat” au o oră sau un act nou, cele tăiate nu mai au loc.” | „The acts are made up: no real artist is on the list. The real programme, published for the 2026 edition, is only in Event Control, as a replay. What changes shows up here at once. Those marked "Changed" have a new time or act, those struck through are no longer on.” | în interior | nimic |
| Bannerul de anunțuri (opțional) | titlul și textul anunțului organizatorului | | deasupra programului | componentă din modulul 21; apare doar când există un anunț valid pentru participant (`data-testid="announcements"`, `announcement-banner`) |
| Bara live | pastila „actualizat acum X s” și notificările fixe | | pastila lângă titlu, notificările în partea de sus | componentă din modulul 02; `data-testid="live-dot"`, `live-toasts` |

Cum sunt făcute blocurile (câte unul pe zi, în ordine crescătoare):
- Un panou cu titlul zilei scris „7 iulie 2027” / „7 July 2027” (al doilea nivel de titlu; se termină mereu cu anul) și, în dreapta titlului, insigna „Acte demo, inventate” / „Demo acts, made up”.
- În panou, o grilă de scene. Intră doar scenele care au cel puțin un concert în ziua aceea, în ordine alfabetică a numelui. Fiecare scenă are numele ca titlu mic și sub el lista concertelor ei, în ordinea orei de început (apoi a scenei, la egalitate).
- Un concert este un element de listă cu `data-testid="slot-<id slot>"` (id-ul slotului începe el însuși cu „slot:”, deci valoarea este de forma `slot-slot:2027-07-08-mare-nisip`) și atributul `data-status` cu valoarea `normal`, `modificat` sau `anulat`.
  - Prima linie: intervalul „19:00 - 20:15” (ora de început, spațiu, cratimă, spațiu, ora de sfârșit), cu eticheta ARIA „19:00 până la 20:15” / „19:00 to 20:15”.
  - A doua linie: numele actului; imediat după el, un text doar pentru cititoare de ecran („sr-only”), cu `data-testid="slot-demo"`: „Act demo, inventat” / „Demo act, made up”, precedat de un spațiu; apoi, dacă e cazul, insigna „Modificat” / „Changed” (ton de avertizare) pentru starea `modificat` sau insigna „Anulat” / „Cancelled” (ton de eroare) pentru starea `anulat`.
  - La starea `anulat`, numele actului este tăiat cu o linie și atenuat.
  - A treia linie, doar când există notă: nota mică în ton de avertizare (textele în LOG-27).
- Culoarea de fundal a cardului ține de poziția scenei în rând (a patra culoare se repetă la a cincea scenă); este decor, nu semnificație.

Stări:

| Stare | Ce se vede |
|---|---|
| Gol (niciun slot) | „Programul e gol.” / „The programme is empty.” sub antet; nu apare niciun panou |
| Încărcare | antetul apare primul; corpul arată scheletul de pagină |
| Eroare | ca la consolă: ecranul general de eroare |
| Telefon (sub 768 px) | panourile ocupă lățimea; scenele se așază una sub alta; intervalul, actul și insigna rămân pe linii separate; bara live și notificările rămân în partea de sus |
| Fără drept | rolurile artist, echipă, post și marketing primesc 403; fără sesiune, redirecționare la `/parola?inapoi=%2Fprogram` |
| Concert modificat | `data-status="modificat"`, insigna „Modificat”, nota din LOG-27 |
| Concert anulat | `data-status="anulat"`, insigna „Anulat”, numele tăiat, nota „Concertul nu mai are loc.” |

Notificările bării live (rol client): la o mutare apare o notificare „Programul s-a schimbat” cu textul „<act>: de la <ora veche> la <ora nouă>.” și legătura spre `/program` (regula LOG-29); notificarea și pastila sunt ale modulului 02.

### 3.3 Cardul de anunț din „Biletul meu”

Componenta aparține acestui modul; pagina `/bilet/<cod>` care o folosește aparține modulului [25 Biletul meu](25-bilet-locatie.md).

- Apare în partea de sus a paginii biletului, ca o secțiune cu eticheta ARIA „Anunțuri” / „Notices”. Când nu există niciun anunț necitit, nu se afișează nimic (nici măcar o secțiune goală).
- Fiecare anunț necitit este un card cu rol „status” și chenar de avertizare, cu: eticheta mică, cu majuscule, „Anunț” / „Notice”; textul anunțului (tradus în engleză din glosarul programului când limba e engleza); un formular cu un câmp ascuns cu id-ul anunțului și butonul discret „Am înțeles” / „Got it”.
- Un clic pe „Am înțeles” marchează anunțul citit (5.5); pagina biletului se reîncarcă și cardul dispare.
- Pagina biletului dă componentei doar anunțurile necitite ale biletului care nu sunt de incident (cele cu alegere pentru fan, modulul 21, au propriul ecran). Ordinea: necitite întâi, apoi cele mai noi întâi.

## 4. Date

Entitățile partajate (bilet, produs, comandă, regulă, document, campanie, beneficiu, fan) sunt în [../04-date.md](../04-date.md) și în [02 Magazia de date](02-magazie-date.md), secțiunea 4.2 (lista colecțiilor); numele de colecții sunt cele din modulul 02: `slots`, `suppliers`, `transports`, `tasks`, `notifications` (cele cinci ale acestui modul), plus citirile din `rules`, `documents`, `tickets`, `products`, `orders`, `campaigns`, `clips`, `benefits`, `work_points` și jurnalul de evenimente.

### 4.1 Ce citește și ce scrie modulul

| Colecție | Citește | Scrie |
|---|---|---|
| `slots` | da | da (mutare: ora, ziua, `change`; semănare; modulul 21 schimbă actul și `change`) |
| `suppliers` | da | doar la semănare |
| `transports` | da | mutare (`departs_at`); semănare; legătura cu locul de lucru (modulul 06) |
| `tasks` | da | creare din contracte, bifare, mutare (`due_at`), semănare; legătura cu locul de lucru (modulul 06) |
| `notifications` | da | creare la mutare, marcare ca citită; modulul 21 adaugă anunțuri de incident |
| `rules`, `documents` | da | nu (le scrie modulul 18) |
| `tickets`, `products`, `orders` | da (biletele de o zi) | nu |
| `campaigns` (materiale) | da | semănare: un material legat de slotul mutabil |
| `clips` | da | semănare: câteva clipuri legate de acel material |
| `benefits` | nu | semănare: două beneficii de compensație |
| `work_points` | da (prin modulul 06) | nu |
| jurnal | da | scrie evenimentele din 4.4 |

### 4.2 Slotul (colecția `slots`)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | începe cu „slot:”, apoi ziua și o etichetă | `slot:2027-07-08-mare-nisip` |
| `event` | text | da | numele programului | „Program de test” |
| `day` | dată `AAAA-LL-ZZ` | da | ziua lui `starts_at`; se recalculează la fiecare mutare | `2027-07-08` |
| `stage` | text | da | numele scenei; după legarea de structură este numele afișat al locului de lucru | „Beach, Please! Stage” |
| `act` | text | da | numele actului (inventat) | „Trupa Nisipul Cântă” |
| `starts_at` | oră locală `AAAA-LL-ZZTHH:MM` | da | începutul | `2027-07-08T21:30` |
| `ends_at` | oră locală | da | sfârșitul, strict după început | `2027-07-08T23:00` |
| `work_point_id` | text | nu | locul de lucru pe care îl este scena; pus de structură, deci o redenumire a locului nu rupe legătura | `scena-1` |
| `change` | obiect | nu | pus când un incident sau o mutare a schimbat slotul | vezi mai jos |

Obiectul `change`: `kind` (`mutat`, `inlocuit` sau `anulat`), `at` (momentul schimbării, text ISO UTC), `from_starts_at` (ora de dinainte, doar la `mutat`), `from_act` (actul de dinainte, doar la `inlocuit`). Exemplu după o mutare: `kind` mutat, `at` „2026-11-26T12:00:00.000Z”, `from_starts_at` `2027-07-08T21:30`.

### 4.3 Furnizorul, transportul, sarcina

**Furnizor** (`suppliers`): `id` (`supplier:autocare`), `name` („Autocare Fictive SRL”), `kind` (`transport`, `tehnic`, `catering` sau `securitate`).

**Transport** (`transports`):

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | începe cu „transport:” | `transport:08-tur` |
| `label` | text | da | eticheta afișată | „Autocar spre Trupa Nisipul Cântă” |
| `from` | text | da | locul de plecare | „Gara de test” |
| `departs_at` | oră locală | da | plecarea | `2027-07-08T20:30` |
| `serves_slot_id` | text sau nul | da | slotul servit | `slot:2027-07-08-mare-nisip` |
| `supplier_id` | text | da | furnizorul | `supplier:autocare` |
| `work_point_id` | text | nu | locul de lucru servit, când e clar | `scena-1` |

**Sarcină** (`tasks`):

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | pentru o sarcină din contract: „task:” urmat de id-ul regulii; pentru una de slot: „task:” urmat de id-ul slotului, două puncte și un număr | `task:slot:2027-07-08-mare-nisip:1` |
| `title` | text | da | ce trebuie făcut; la o sarcină din contract este propoziția regulii (tăiată la 137 de caractere plus „…” când are peste 140) | „Probă de sunet pentru Trupa Nisipul Cântă” |
| `owner` | text | da | responsabilul | „Sonor Fictiv SRL” |
| `due_at` | oră locală | da | termenul | `2027-07-08T17:00` |
| `source` | obiect | da | de unde vine; poate avea `rule_id`, `document`, `slot_id` | vezi 4.7 |
| `status` | text | da | `de_facut` sau `facut` | `de_facut` |
| `work_point_id` | text | nu | locul de lucru al sarcinii, când e clar (sarcina unui slot e despre locul slotului) | `scena-1` |
| `sim_run` | text | nu | seara grea pregătită care a creat sarcina; dispare când rularea se oprește (modulul 37) | nul în acest modul |

### 4.4 Notificarea (colecția `notifications`) și evenimentele de jurnal

**Notificare**:

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | „notification:” urmat de un identificator unic generat | `notification:3f2a…` |
| `fan_id` | text | da | id-ul fanului găsit după adresa de e-mail a biletului; dacă nu există fan, adresa de e-mail | `fan:cezar-albu` |
| `barcode` | text | da | codul de bare al biletului căruia îi e adresat | `3F9A1C0B7D2E4A68` (16 caractere hexazecimale) |
| `text` | text | da | mesajul (5.4) | „Programul s-a schimbat: …” |
| `created_at` | text ISO UTC | da | momentul creării | `2026-11-26T12:00:00.000Z` |
| `read` | adevărat/fals | da | citit sau nu | fals |
| `incident` | obiect | nu | pus de modulul 21 când anunțul oferă și o alegere: `report_id` și `choices` (listă din `alta_zi`, `beneficiu`, `rambursare`) | nu se pune aici |

**Evenimentele de jurnal scrise de acest modul** (forma generală a unei intrări este în [02 Magazia de date](02-magazie-date.md), secțiunea 4.5; toate au `synthetic` adevărat, cu excepția `task.created` unde `synthetic` este adevărat când documentul are `dataset` „inventat”):

| `type` | `actor` | `subject` | `data` |
|---|---|---|---|
| `slot.moved` | cine a mutat („organizator:demo”) | „slot:” urmat de id-ul slotului (deci „slot:slot:2027-07-08-mare-nisip”) | `act`, `from` (ora veche), `to` (ora nouă), `shift_minutes` (întreg cu semn), `transports` (câte transporturi s-au mutat), `tasks` (câte sarcini deschise s-au mutat), `tickets` (câte bilete de o zi are ziua veche), `materials` (câte materiale de campanie) |
| `support.notice` | cine a mutat | „slot:” urmat de id-ul slotului | `act`, `from`, `to`, `fans` (fani distincți anunțați), `tickets` (notificări create) |
| `notification.read` | `fan_id` al anunțului | „ticket:” urmat de codul de bare | `id` (al notificării) |
| `task.created` | nul | id-ul sarcinii | `rule_id`, `due_at` |
| `task.status` | cine a schimbat | id-ul sarcinii | `from`, `to` |

Exemplu `slot.moved`: actor „organizator:demo”, subiect „slot:slot:2027-07-08-mare-nisip”, data: act „Trupa Nisipul Cântă”, from `2027-07-08T21:30`, to `2027-07-08T22:30`, shift_minutes 60, transports 2, tasks 3, tickets 5, materials 1.

### 4.5 Datele demo exacte

Semănarea completă („Program de test”, faza 4) este descrisă în [04 Start, ghid și „Pornește de la zero”](04-start-reset.md), secțiunea 4.10; ea este autoritară pentru id-uri, ore, furnizori și transporturi. Ce urmează sunt valorile de care depind testele acestui modul, așa cum le produce semănarea înainte ca structura (modulul 06) să redenumească scenele.

**Sloturile** (toate cu `event` „Program de test”):

| id | zi | scenă la semănare | act | început | sfârșit |
|---|---|---|---|---|---|
| `slot:2027-07-07-mare-ceas` | 2027-07-07 | Scenă 1 | Formația Ceasul Verde | 2027-07-07T19:00 | 2027-07-07T20:15 |
| `slot:2027-07-07-mica-umbrela` | 2027-07-07 | Scenă 2 | Duo Umbrela Roșie | 2027-07-07T20:00 | 2027-07-07T21:00 |
| `slot:2027-07-07-mare-orchestra` | 2027-07-07 | Scenă 1 | Orchestra Pietrelor Vii | 2027-07-07T21:00 | 2027-07-07T22:30 |
| `slot:2027-07-08-mare-ceata` | 2027-07-08 | Scenă 1 | Colectivul Dealul cu Ceață | 2027-07-08T19:00 | 2027-07-08T20:15 |
| `slot:2027-07-08-mica-valuri` | 2027-07-08 | Scenă 3 | Valurile de Hârtie | 2027-07-08T20:30 | 2027-07-08T21:45 |
| `slot:2027-07-08-mare-nisip` | 2027-07-08 | Scenă 1 | Trupa Nisipul Cântă | 2027-07-08T21:30 | 2027-07-08T23:00 |
| `slot:2027-07-09-mare-fanfara` | 2027-07-09 | Scenă 1 | Fanfara Lunii Plate | 2027-07-09T19:30 | 2027-07-09T20:45 |
| `slot:2027-07-09-mica-patratel` | 2027-07-09 | Scenă 4 | Selectorul Pătrățel | 2027-07-09T21:00 | 2027-07-09T22:15 |
| `slot:2027-07-09-mare-vulpea` | 2027-07-09 | Scenă 1 | Cvartetul Vulpea Albastră | 2027-07-09T22:00 | 2027-07-09T23:30 |

Cele patru scene ale semănării sunt „Scenă 1” (scena principală), „Scenă 2”, „Scenă 3” și „Scenă 4”. După legarea de structură ([06 Structura și deciziile](06-structura-decizii.md)), în aplicația completă numele afișat devine: Scenă 1 = „Beach, Please! Stage” (`scena-1`), Scenă 2 = „Essence Stage” (`scena-2`), Scenă 3 = „Nibiru Arena” (`scena-3`), Scenă 4 = „The Fool Stand-up Comedy” (`scena-4`), iar fiecare slot primește `work_point_id`. Testele unitare ale modulului rulează fără structură, deci cu numele „Scenă n”; testul de browser 19 rulează pe aplicația completă.

Slotul mutabil: `slot:2027-07-08-mare-nisip`. Ordinea alfabetică a scenelor în aplicația completă: „Beach, Please! Stage”, „Essence Stage”, „Nibiru Arena”, „The Fool Stand-up Comedy”.

**Furnizorii**: `supplier:autocare` „Autocare Fictive SRL” (transport), `supplier:sonor` „Sonor Fictiv SRL” (tehnic), `supplier:gustari` „Gustări Inventate SRL” (catering), `supplier:paza` „Pază Imaginară SRL” (securitate).

**Transporturile** (toate cu furnizorul `supplier:autocare`):

| id | etichetă | din | pleacă | servește |
|---|---|---|---|---|
| `transport:07-tur` | Autocar spre Orchestra Pietrelor Vii | Gara de test | 2027-07-07T20:15 | `slot:2027-07-07-mare-orchestra` |
| `transport:07-retur` | Autocar de întoarcere, seara de 7 iulie | Scenă 1 | 2027-07-07T22:45 | `slot:2027-07-07-mare-orchestra` |
| `transport:08-tur` | Autocar spre Trupa Nisipul Cântă | Gara de test | 2027-07-08T20:30 | `slot:2027-07-08-mare-nisip` |
| `transport:08-retur` | Autocar de întoarcere, seara de 8 iulie | Scenă 1 | 2027-07-08T23:15 | `slot:2027-07-08-mare-nisip` |
| `transport:09-tur` | Autocar spre Cvartetul Vulpea Albastră | Gara de test | 2027-07-09T21:00 | `slot:2027-07-09-mare-vulpea` |
| `transport:09-retur` | Autocar de întoarcere, seara de 9 iulie | Scenă 1 | 2027-07-09T23:45 | `slot:2027-07-09-mare-vulpea` |

Câmpul „din” al transporturilor de întoarcere rămâne „Scenă 1” și după legarea de structură (nu se redenumește), chiar dacă scena se numește acum „Beach, Please! Stage”.

**Sarcinile de slot** (3, legate de slotul mutabil, starea `de_facut`, `source` cu doar `slot_id` `slot:2027-07-08-mare-nisip`; termenul este ora de început minus minutele din tabel):

| id | titlu | responsabil | minute înainte | termen |
|---|---|---|---|---|
| `task:slot:2027-07-08-mare-nisip:1` | Probă de sunet pentru Trupa Nisipul Cântă | Sonor Fictiv SRL | 270 | 2027-07-08T17:00 |
| `task:slot:2027-07-08-mare-nisip:2` | Primirea și cazarea trupei Trupa Nisipul Cântă | Artist liaison și backstage | 600 | 2027-07-08T11:30 |
| `task:slot:2027-07-08-mare-nisip:3` | Pregătirea camerei de backstage și a cinei pentru Trupa Nisipul Cântă | Gustări Inventate SRL | 120 | 2027-07-08T19:30 |

**Contractul inventat** (document cu `dataset` „inventat”, numele „Contract furnizare tehnică · Sonor Fictiv SRL (inventat)”, începe cu „Contract”): are un titlu și un rând de avertizare „Document inventat pentru demo. Furnizorul, organizatorul și festivalul sunt fictive și nimic de aici nu este un contract real.”, apoi șapte articole, câte o propoziție: lista tehnică „până la 15 iunie 2027”; livrarea sistemului de sunet „cu 5 zile înainte de începutul festivalului”; extensia de scenă pentru Orchestra Pietrelor Vii „cu 3 zile înainte de începutul festivalului”; planul de montaj „cu 14 zile înainte de începutul festivalului”; avansul „în termen de 10 zile de la semnarea contractului”; echipa tehnică „până la 1 iunie 2027”; penalitatea „200 lei” pe zi de întârziere (aceasta din urmă este o regulă de taxă, nu de termen, deci nu dă sarcină). Toate cele 7 reguli sunt confirmate de „seed”. Textul exact al documentului este în [04 Start](04-start-reset.md), secțiunea 4.7.1. Documentul nu trebuie să conțină nicio liniuță lungă sau mijlocie.

**Sarcinile din contract** (6; starea `de_facut`; responsabil „Sonor Fictiv SRL”, fiindcă numele documentului conține numele furnizorului; „începutul evenimentului” este ziua primului slot, 2027-07-07; documentul s-a încărcat în ziua semănării, în teste 2026-11-26):

| Regulă (propoziția) | Valoare extrasă | Termen calculat | Legat de slot |
|---|---|---|---|
| lista tehnică până la 15 iunie 2027 | `2027-06-15` | 2027-06-15T00:00 | nu |
| livrarea cu 5 zile înainte | `5 zile` | 2027-07-02T00:00 | nu |
| extensia de scenă cu 3 zile înainte | `3 zile` | 2027-07-04T00:00 | `slot:2027-07-07-mare-orchestra` (numele actului apare în propoziție) |
| planul de montaj cu 14 zile înainte | `14 zile` | 2027-06-23T00:00 | nu |
| avansul în termen de 10 zile | `10 zile` | ziua documentului plus 10 zile (în teste, de la 2026-11-26: 2026-12-06T00:00) | nu |
| echipa tehnică până la 1 iunie 2027 | `2027-06-01` | 2027-06-01T00:00 | nu |

Titlul fiecărei sarcini este propoziția regulii. În total după semănare: 9 sarcini, toate deschise.

**Biletul de o zi** (produs, colecția `products`): `sku` `PROGRAM_TEST_BILET_ZI_0708`, `product_id` 9001, nume „Bilet de o zi · 8 iulie · demo”, `ticket_group` `tickets`, preț 12000 de bani (120 lei), `nr_of_days` 1, `access_right_date_start` și `access_right_date_end` `2027-07-08`, stoc 100 (`stock_synthetic` adevărat), `store_code` `program-test`, `source` „Program de test (inventat)”, `read_at` `2026-11-10T10:00:00.000Z`, fără taxă de rezervare, fără rate.

**Cumpărătorii de o zi** (cinci, câte un bilet; comenzile plasate la `2026-11-10T10:00:00Z`): Cezar Albu `cezar.albu@example.test`, Dana Preda `dana.preda@example.test`, Emil Rusu `emil.rusu@example.test`, Flavia Nistor `flavia.nistor@example.test`, Gabi Tudose `gabi.tudose@example.test`. Fiecare devine fan cu numele afișat de mai sus. Un cumpărător existent (după e-mail) nu se mai creează.

**Beneficiile de compensație** (2, `example` adevărat, `store_code` `program-test`, stoc 60, condiții „Exemplu: nu este oferit de organizatori. Stoc și valoare inventate.”): `benefit:program:upgrade` „Upgrade de bilet (compensație pentru schimbarea programului)”, fel `upgrade`, valoare 5000; `benefit:program:credit` „Credit pe brățară (compensație pentru schimbarea programului)”, fel `credit`, valoare 3000.

**Materialul de campanie**: în campania demo se adaugă materialul „Interviu cu Trupa Nisipul Cântă (exemplu)”, URL `https://example.test/materiale/interviu-nisip`, fel `interviu`, legat de `slot:2027-07-08-mare-nisip`; apoi fiecare al cincilea clip al campaniei (în ordinea id-urilor, începând cu primul) primește id-ul acestui material. Materialul nu se adaugă a doua oară.

**Programul de test al testelor unitare** (mic, fără structură, pentru mutare, sarcini și anunțuri): furnizorii `sup:sunet` „Sonor Fictiv SRL” (tehnic) și `sup:bus` „Autocare Fictive SRL” (transport); sloturile (event „Program de test”):

| id | scenă | act | început | sfârșit |
|---|---|---|---|---|
| `slot:a1` | Scenă 1 | Formația Ceasul Verde | 2027-07-07T20:00 | 2027-07-07T21:30 |
| `slot:a2` | Scenă 1 | Trupa Nisipul Cântă | 2027-07-08T20:00 | 2027-07-08T21:30 |
| `slot:a3` | Scenă 1 | Duo Fictiv Valurile | 2027-07-08T22:00 | 2027-07-08T23:30 |
| `slot:b1` | Scenă 2 | Colectivul Umbrela Roșie | 2027-07-08T21:00 | 2027-07-08T22:30 |
| `slot:a4` | Scenă 1 | Orchestra Pietrelor Vii | 2027-07-09T20:00 | 2027-07-09T21:30 |

transporturile `tr:1` („Autocar spre Scena Mare, seara 8 iulie”, Gara de test, 2027-07-08T18:30, `slot:a2`), `tr:2` („Autocar de întoarcere, 8 iulie”, Scenă 1, 2027-07-08T23:45, `slot:a2`), `tr:3` („Autocar spre scena din 9 iulie”, Gara de test, 2027-07-09T18:30, `slot:a4`), toate cu `sup:bus`; produsul de o zi `TEST_DAY_8` (nume „Bilet de o zi · 8 iulie · test”, 15000 de bani, 1 zi, 2027-07-08, stoc 50); cinci cumpărători `a1.zi@example.test` până la `a5.zi@example.test` cu câte un bilet de o zi și un cumpărător `abonat.cinci@example.test` cu un bilet pe cinci zile (`BEACHPLEASE_2027_GA`); sarcinile `task:s1` („Verificare sunet”, Sonor Fictiv SRL, 2027-07-08T18:00, slotul `slot:a2`), `task:s2` („Cazare trupă”, Producție, 2027-07-07T12:00, `slot:a2`), `task:s3` („Alt slot”, Producție, 2027-07-09T12:00, `slot:a4`), toate `de_facut`; o campanie cu materialul „Interviu cu Trupa Nisipul Cântă” legat de `slot:a2` și un al doilea material fără slot („Culise”). Contractul de test: numele „Contract furnizor sunet (invenție de test)”, textul pe patru rânduri: „Furnizorul livrează sistemul de sunet cu 10 zile înainte de începutul festivalului.”, „Avansul se plătește în termen de 5 zile de la semnare.”, „Raportul de montaj se predă până la 1 iulie 2027.”, „Taxa de anulare este de 500 lei.”; ora fixă a testelor: `2026-11-26T12:00:00Z`; încărcat ca „inventat” și confirmat de „test”.

### 4.6 Forma răspunsurilor operațiilor de gemen digital

Operațiile (apelabile prin `/api/graphql`; rolurile în secțiunea 2 și în tabelul operațiilor din [02 Magazia de date](02-magazie-date.md)):

| Operație | Intrare | Ieșire |
|---|---|---|
| `scena_programme` | nimic | `days` (lista zilelor distincte, în ordine; goală dacă nu există niciun slot), `slots` (`id`, `event`, `day`, `stage`, `act`, `starts_at`, `ends_at`), `suppliers` (`id`, `name`, `kind`), `transports` (`id`, `label`, `from`, `departs_at`, `serves_slot_id`, `supplier_id`) |
| `scena_tasks` | `status` opțional (`de_facut` sau `facut`) | lista sarcinilor (`id`, `title`, `owner`, `due_at`, `status`, `source` cu `rule_id`, `document`, `slot_id`, `source_sentence`); `source_sentence` este propoziția regulii când sarcina vine dintr-o regulă, altfel nul; câmpurile lipsă sunt nule |
| `scena_notifications` | `barcode` | notificările biletului (`id`, `fan_id`, `barcode`, `text`, `created_at`, `read`); un cod necunoscut dă listă goală |
| `scena_previewMove` | `slotId`, `newStartsAt` | `impact` (`slot`, `shift_minutes`, `transports`, `tasks`, `day_tickets`, `fans`, `materials`, `sentence`) sau nul, plus `user_errors` (listă de `code` și `message`) |
| `scena_applyMove` | `slotId`, `newStartsAt` | `slot` (cel mutat), `impact`, `notified` (numărul de notificări create), `fans_notified` (fani distincți), `user_errors`; la eroare `slot` și `impact` sunt nule iar numerele zero |
| `scena_setTaskStatus` | `id`, `status` | `task` sau nul, plus `user_errors` |

Erorile de utilizator nu sunt excepții: `errors` din răspunsul GraphQL rămâne gol. Notă: tabelul din modulul 02 numește ieșirea mutării „{move, user_errors}”; forma de mai sus (`slot`, `impact`, `notified`, `fans_notified`, `user_errors`) este cea reală și are prioritate.

## 5. Reguli

### 5.1 Reguli numerotate

**LOG-01.** **Date inventate, spuse pe față.** Tot ce este în programul de test (acte, furnizori, transporturi, contract, cumpărători, beneficii, stoc) este inventat și trebuie să se spună în interfață: pe `/program` fiecare slot poartă textul „Act demo, inventat” (pentru cititoare de ecran), fiecare zi poartă insigna „Acte demo, inventate”, iar subtitlul spune „Actele sunt inventate: niciun artist real nu e pe listă.”. Nu trebuie să existe nicio scriere de ofertă, rambursare sau compensație automată.

**LOG-02.** **Ora locală.** Orele sunt text `AAAA-LL-ZZTHH:MM` fără fus orar. Aplicația le citește ca oră de perete (ca și cum ar fi UTC) și face aritmetica în minute, deci nu există salt de oră de vară. Un text cu secunde (`:SS`) este acceptat la citire, dar la scriere secundele nu se păstrează.

**LOG-03.** **Ce este o oră validă.** Ora se taie de spații la capete. Trebuie să aibă exact forma: patru cifre, liniuță, două cifre, liniuță, două cifre, litera T, două cifre, două puncte, două cifre (opțional încă două puncte și două cifre). Trebuie să fie și o dată reală: o lună 13, o zi 31 în aprilie, ora 24 sau minutul 60 nu sunt valide. Orice altceva este „oră greșită”.

**LOG-04.** **Ordinea listelor.** Sloturile se ordonează după `starts_at` (comparare de text), la egalitate după `stage`. Transporturile după `departs_at`. Sarcinile după `due_at`, la egalitate după `id`. Zilele programului: unice, crescătoare. Scenele: unice, în ordine alfabetică după numele text (comparare simplă de caractere, nu după reguli de limbă).

**LOG-05.** **Suprapunerea.** Două sloturi se suprapun dacă sunt pe aceeași scenă (același text `stage`) și încep înainte să se termine celălalt: începutul unuia este strict înainte de sfârșitul celuilalt și invers. Capetele care se ating (unul se termină la 21:00, celălalt începe la 21:00) nu sunt suprapunere. Un slot anulat (`change.kind` `anulat`) nu se suprapune cu nimic: locul lui e liber.

**LOG-06.** **Zilele evenimentului.** Prima zi este cea mai mică zi dintre sloturi, ultima este cea mai mare. O mutare nu poate duce concertul înainte de ora 00:00 a primei zile și nu poate duce nici începutul, nici sfârșitul într-o zi de după ultima (cu alte cuvinte, ziua noului început și ziua noului sfârșit trebuie să fie cel mult ultima zi). Un concert care trece de miezul nopții spre o zi care este încă în program este permis.

**LOG-07.** **Ordinea verificărilor la mutare.** Previzualizarea și aplicarea verifică în ordine și se opresc la prima eroare: 1) slotul există, 2) ora nouă și ora veche a slotului sunt valide, 3) ora nouă diferă de cea veche, 4) concertul rămâne în zilele evenimentului, 5) nu se suprapune cu alt slot de pe aceeași scenă. Mesajele exacte sunt în 5.2.

**LOG-08.** **Previzualizarea nu scrie nimic.** `scena_previewMove` și butonul „Vezi impactul” nu schimbă slotul, transporturile, sarcinile, notificările sau jurnalul. Testul numără intrările din jurnal înainte și după.

**LOG-09.** **Ce atinge o mutare.** Pentru slotul ales: (a) transporturile cu `serves_slot_id` egal cu id-ul slotului; (b) sarcinile cu `source.slot_id` egal cu id-ul slotului și starea `de_facut` (cele făcute nu se ating); (c) numărul biletelor de o zi valabile în ziua veche a slotului (LOG-10); (d) adresele de e-mail distincte ale acelor bilete, sortate alfabetic; (e) titlurile materialelor de campanie al căror `slot_id` este id-ul slotului, în ordinea campaniilor și a materialelor. Un bilet valabil mai multe zile nu intră niciodată în (c) și (d).

**LOG-10.** **Biletul de o zi.** Un bilet este „de o zi” când produsul lui (după `mapping_name`) are `nr_of_days` 1. Ziua lui este `valid_day` al biletului când e setat (fanul a ales altă zi, modulul 21), altfel `access_right_date_start` al produsului. Un bilet fără produs sau cu produs de mai multe zile nu are zi. Biletele unei zile se ordonează după `entity_id`.

**LOG-11.** **Aplicarea mută aceleași minute.** Diferența dintre ora nouă și cea veche (în minute, cu semn) se adaugă: la începutul și sfârșitul slotului (durata rămâne aceeași), la `departs_at` al fiecărui transport legat și la `due_at` al fiecărei sarcini deschise legate. Ziua slotului (`day`) se recalculează din noul început. Un transport sau o sarcină a altui slot nu se atinge.

**LOG-12.** **Marcajul „mutat”.** Slotul mutat primește `change` cu `kind` `mutat`, `at` momentul mutării (ISO UTC) și `from_starts_at` egal cu ora de început dinainte de prima mutare: dacă slotul avea deja un `change` cu `from_starts_at`, se păstrează valoarea veche (nota spune mereu ora originală, nu cea dinainte de ultima mutare).

**LOG-13.** **Anunțul pe bilet.** La aplicare, pentru fiecare bilet de o zi valabil în ziua veche a slotului se creează câte o notificare cu textul din 5.4, necitită. Când mutarea se face cu anunțurile oprite (parametrul „nu anunța”, folosit de modulul 21 care are propriul anunț), nu se creează nicio notificare și nu se scrie `support.notice`. Textul nu trebuie să conțină cuvintele „rambursare”, „despăgubire”, „compensa”, „bani înapoi”, „returnare” sau „garant” (testul le caută cu litere mici).

**LOG-14.** **Fani anunțați.** `fans_notified` este numărul de valori `fan_id` distincte dintre notificările create; `notified` este numărul notificărilor (cel al biletelor). Doi bilete ale aceluiași fan dau o notificare fiecare și un singur fan anunțat. Fanul se caută după adresa de e-mail a biletului; fără fan, `fan_id` este adresa.

**LOG-15.** **Jurnalul unei mutări.** O mutare reușită scrie întotdeauna `slot.moved` (forma în 4.4). Dacă s-a creat cel puțin o notificare, scrie și `support.notice`; altfel nu. O mutare refuzată nu scrie nimic și nu schimbă nimic.

**LOG-16.** **Propoziția impactului.** Are forma „Atinge <A>, <B> și <C>.” cu A, B, C în ordinea: transporturi, sarcini, bilete de o zi; cu materiale de campanie în plus, forma este „Atinge <A>, <B>, <C> și <D>.” unde D este materialele. Fiecare parte este „<n> <cuvânt>” cu singularul pentru n egal cu 1 și pluralul pentru orice altă valoare, inclusiv 0: „transport”/„transporturi”, „sarcină”/„sarcini”, „bilet de o zi”/„bilete de o zi”, „material de campanie”/„materiale de campanie”. Propoziția nu spune nimic despre minute sau despre bani.

**LOG-17.** **Cifrele slotului mutabil.** Pentru slotul mutabil din datele demo, mutarea atinge 2 transporturi, 3 sarcini, 5 bilete de o zi și 1 material de campanie; propoziția completă este „Atinge 2 transporturi, 3 sarcini, 5 bilete de o zi și 1 material de campanie.”. Materialul apare doar când campania demo a fost semănată înainte de „Program de test” (în aplicație așa este); pe un magazin fără campanie sau fără materialul legat, propoziția este „Atinge 2 transporturi, 3 sarcini și 5 bilete de o zi.”, iar testul de gemen digital verifică exact această variantă.

**LOG-18.** **Sarcini din contracte.** Se creează câte o sarcină pentru fiecare regulă care îndeplinește toate condițiile: documentul regulii există după nume; numele documentului începe cu „Contract” (cu majusculă); regula este confirmată (`confirmed_by` nenul); cheia regulii se termină cu „.deadline”; termenul se poate calcula (LOG-19). O regulă neconfirmată, un document al cărui nume nu începe cu „Contract” sau o regulă de altă natură (taxă, vârstă, oră) nu dă sarcină. Sarcinile se creează la fiecare vizită pe `/consola/logistica`, la fiecare citire `scena_tasks` și la semănare.

**LOG-19.** **Calculul termenului.** Valoarea regulii se citește astfel: (1) „<n> zile”: dacă propoziția sursă conține cuvântul „înainte” (fără diferență de majuscule), termenul este ziua începutului evenimentului (ziua primului slot) minus n zile, ora 00:00; dacă nu există niciun slot, sarcina nu se creează; altfel (de exemplu „în termen de n zile”) termenul este ziua documentului (primele 10 caractere ale `uploaded_at`) plus n zile, ora 00:00; (2) o dată completă `AAAA-LL-ZZ`: aceeași zi, ora 00:00; (3) „ZZ.LL” fără an: ziua și luna din valoare, cu anul primului slot, ora 00:00, doar dacă există slot; (4) orice altceva: sarcina nu se creează. Exemplele din teste: „cu 10 zile înainte” cu evenimentul pe 7 iulie 2027 dă 2027-06-27T00:00; „în termen de 5 zile” cu documentul din 2026-11-26 dă 2026-12-01T00:00; „până la 1 iulie 2027” dă 2027-07-01T00:00.

**LOG-20.** **Titlul, responsabilul, slotul unei sarcini de contract.** Titlul este propoziția regulii (`statement`); dacă are peste 140 de caractere se tăie la primele 137 și se adaugă „…”. Responsabilul este numele primului furnizor (în ordinea păstrării) al cărui nume apare în numele sau în textul documentului; dacă niciunul, „Producție”. Slotul legat este primul slot (în ordinea orei) al cărui nume de act apare în propoziția sursă a regulii; dacă niciunul, sarcina nu are `slot_id`. `source` poartă `rule_id`, `document` și, dacă există, `slot_id`. Starea este `de_facut`. Id-ul este „task:” urmat de id-ul regulii.

**LOG-21.** **Idempotență.** O sarcină care există deja (același id) se întoarce așa cum este: o stare sau o dată schimbată între timp rămâne schimbată, nu se rescrie și nu se scrie al doilea `task.created`. Rularea semănării a doua oară nu schimbă niciun număr (sloturi, furnizori, transporturi, sarcini, documente, reguli, comenzi, bilete, produse, jurnal, materiale).

**LOG-22.** **Evenimentul de creare.** Fiecare sarcină nouă dintr-un contract scrie `task.created` cu actor nul, subiect id-ul sarcinii și date `rule_id` și `due_at`; `synthetic` este adevărat când documentul este „inventat”.

**LOG-23.** **Bifarea.** `facut` și `de_facut` sunt singurele stări. Aceeași stare ca cea de acum întoarce sarcina fără să scrie. O stare diferită scrie sarcina cu starea nouă și un `task.status` cu `from` și `to`. Bifarea nu mută termenul și nu creează sarcini.

**LOG-24.** **Citirea unui anunț.** Marcarea ca citit schimbă `read` în adevărat și scrie `notification.read` cu actorul `fan_id` al anunțului și subiectul „ticket:<cod de bare>”. Un anunț deja citit se întoarce fără scriere. Un id necunoscut dă eroare `NOTIFICATION_NOT_FOUND`.

**LOG-25.** **Ordinea anunțurilor unui bilet.** Necitite întâi, apoi cele mai noi întâi (după `created_at`, text), la egalitate după `id`.

**LOG-26.** **Programul public.** Zilele sunt cele ale sloturilor (crescător). Pentru fiecare zi, scenele sunt cele din tot programul (alfabetic), dar rămân doar cele cu cel puțin un slot în ziua aceea. Sloturile unei scene într-o zi sunt în ordinea listei de sloturi (LOG-04). Ora de început și cea de sfârșit sunt ultimele cinci caractere ale orelor locale („HH:MM”). Un slot anulat rămâne în listă.

**LOG-27.** **Starea unui slot pe programul public.** `anulat` când `change.kind` este `anulat`; `modificat` pentru orice alt `change` (`mutat` sau `inlocuit`); `normal` când nu există `change`. Nota: pentru `mutat`, „Înainte începea pe <ora veche>.” (ora veche scrisă ca „8 iulie, 21:30”, în română); pentru `inlocuit`, „În locul lui <actul de dinainte>.” (sau „În locul lui actului anterior.” când actul de dinainte nu e cunoscut); pentru `anulat`, „Concertul nu mai are loc.”; altfel nicio notă. Nota nu se traduce în engleză (vezi 6.3).

**LOG-28.** **Actorul demo.** Nu există autentificare în acțiunile paginii: mutările se scriu cu actorul „organizator:demo”, bifările la fel, iar în gemenul digital actorul este tot „organizator:demo”. Momentul scris este ceasul real al serverului la apel, nu ceasul simulat.

**LOG-29.** **Evenimentul care face bara live să sune.** `slot.moved` este citit de fluxul live ([02 Magazia de date](02-magazie-date.md), secțiunea 4.5 și tabelul tipurilor live): pentru clienți titlul „Programul s-a schimbat”, detaliul „<act>: de la <ora veche> la <ora nouă>.” și legătura `/program`; pentru organizator „Program mutat” cu același detaliu și legătura `/consola/logistica`; pentru artistul al cărui „slug” este al actului „Ora ta s-a schimbat” cu „Acum începi pe <ora nouă>.” și legătura `/artist/<slug>`; pentru alte roluri nimic. Orele din detaliu se scriu ca „8 iulie, 21:30”. Orice client primește notificarea (nu se verifică dacă are bilet pentru ziua aceea).

**LOG-30.** **Efecte în consola „Ce arde azi”.** O mutare din ultimele 24 de ore produce semnalul „Program mutat: <act>” cu detaliul „De la <ora veche> la <ora nouă>. <n> fani anunțați.” (gravitate 1, legătura `/consola/suport`; „fan anunțat” la unul, „fani anunțați” altfel, zero se scrie „0 fani anunțați”); după 25 de ore semnalul dispare. O sarcină deschisă cu termenul trecut este semnal de gravitate 3 („Sarcină întârziată: <titlu>”), una cu termenul în următoarele 3 zile gravitate 2 („Sarcină în următoarele 3 zile: <titlu>”), una mai îndepărtată sau făcută nimic; legătura este `/consola/logistica`. Semnalele sunt ale modulului [09 Consola](09-consola-semnale-creier.md); modulul de față trebuie doar să scrie datele așa cum sunt în 4.

**LOG-31.** **Textele nu au liniuță lungă sau mijlocie.** Niciun text de interfață, nicio frază de domeniu (anunț, propoziția impactului, mesaje de eroare) și nici documentul contractului inventat nu conțin caractere de liniuță lungă sau mijlocie; testul citește fișierele și le caută. Intervalul „19:00 - 20:15” folosește o cratimă obișnuită.

**LOG-32.** **Engleza etichetelor stocate.** Etichetele pe care le construiește codul și le păstrează în română (autocarele programului de test, cele trei sarcini ale unui slot, anunțurile de pe bilet) se traduc la afișare cu un glosar de șabloane, nu la scriere: „Autocar spre <X>” devine „Coach to <X>”; „Autocar de întoarcere, seara de <zi> <lună>” devine „Return coach, evening of <zi> <lună engleză>”; „Probă de sunet pentru <X>” devine „Sound check for <X>”; „Primirea și cazarea trupei <X>” devine „Welcoming and lodging the band <X>”; „Pregătirea camerei de backstage și a cinei pentru <X>” devine „Preparing the backstage room and the dinner for <X>”. Anunțul de mutare devine „The programme has changed: “<act>”, on stage <scenă>, no longer starts on <ziua veche engleză>, but on <ziua nouă engleză>. For questions about the ticket, write to Support.” (lunile în engleză, de exemplu „8 July, 21:30”). Numele actelor, scenelor și furnizorilor nu se traduc. O propoziție de contract folosită ca titlu nu este șablon și rămâne în română. Textele traduse nu conțin cuvinte românești de șablon și nici liniuțe lungi sau mijlocii.

**LOG-33.** **Legătura cu structura.** Un slot, un transport și o sarcină pot purta `work_point_id`. Legătura se face de modulul 06 (după semănare): scena unui slot devine numele afișat al locului de lucru, iar `work_point_id` se pune pe slot; un transport și o sarcină primesc locul slotului pe care îl servesc sau de care atârnă. Acest modul nu trebuie să calculeze locuri de lucru; el doar nu le șterge când rescrie un slot, un transport sau o sarcină: rescrierea păstrează toate celelalte câmpuri neschimbate.

**LOG-34.** **„Slug”-ul unui act.** Pentru legături (`/artist/<slug>`) numele actului se transformă astfel: se descompun literele cu diacritice și se scot semnele combinate (ș devine s, ă devine a, î devine i, â devine a, ț devine t), se trece la litere mici, orice grup de caractere care nu sunt litere de la a la z sau cifre devine o singură liniuță, liniuțele de la capete se scot. „Trupa Nisipul Cântă” devine „trupa-nisipul-canta”, „Valurile de Hârtie” devine „valurile-de-hartie”, „Duo Umbrela Roșie” devine „duo-umbrela-rosie”. Lista actelor programului este: actele distincte (după slug), în ordinea primului lor slot, fiecare cu slug și nume (numele primului slot). Sloturile unui act: toate sloturile al căror act are acel slug, în ordinea orei, inclusiv cele anulate.

**LOG-35.** **Mutarea unui slot anulat.** Previzualizarea și aplicarea nu refuză un slot anulat: fiindcă un slot anulat nu se suprapune cu nimic, mutarea reușește, iar slotul primește `change` `mutat` (adică este „reînviat” ca modificat). Acest comportament nu trebuie schimbat în demo.

**LOG-36.** **Impactul se citește în ziua veche, dar mesajul arată ambele zile.** Biletele care primesc anunț sunt cele ale zilei de dinainte de mutare, chiar dacă noua oră cade în altă zi; mesajul spune ora veche și pe cea nouă, fiecare cu data ei.

### 5.2 Mutarea, pas cu pas

Intrare: `id` al slotului și noua oră de început (text `AAAA-LL-ZZTHH:MM`; câmpul `datetime-local` o dă așa).

Verificările, în ordine; la prima eșuată se întoarce eroarea (un singur element) și nu se scrie nimic:

| # | Verificare | Cod | Mesaj exact |
|---|---|---|---|
| 1 | slotul nu există | `SLOT_NOT_FOUND` | „Slotul <id> nu există.” |
| 2 | ora nouă sau ora veche a slotului nu este validă | `BAD_TIME` | „Scrie noua oră ca zi și oră reale, de exemplu 2027-07-08T22:30.” |
| 3 | ora nouă este aceeași cu cea veche (diferența este zero) | `NO_CHANGE` | „Noua oră este aceeași cu cea de acum.” |
| 4 | noul început este înainte de ora 00:00 a primei zile, sau ziua noului sfârșit sau a noului început este după ultima zi (LOG-06) | `OUTSIDE_EVENT_DAYS` | „Concertul ar ieși din zilele evenimentului, care sunt de la <prima zi> la <ultima zi>.” (zilele ca `AAAA-LL-ZZ`) |
| 5 | un alt slot de pe aceeași scenă se suprapune cu noul interval (primul găsit în ordinea orei) | `SLOT_OVERLAP` | „Noua oră se suprapune pe scena <scenă> cu „<act al celuilalt>” (<început al celuilalt> până la <sfârșit al celuilalt>).” cu orele scrise „8 iulie, 21:00” |

Previzualizarea (după verificări) întoarce impactul din LOG-09: slotul (neschimbat), `shift_minutes` (noua oră minus cea veche, în minute, cu semn), transporturile, sarcinile, `day_tickets`, `fans`, `materials`. Interfața afișează propoziția din LOG-16 și, doar când există fani, „{n} fani vor fi anunțați.”, unde n este numărul adreselor distincte.

Aplicarea face verificările de mai sus (aceleași coduri și mesaje), apoi, în ordine: (1) mută slotul (LOG-11, LOG-12); (2) mută transporturile legate; (3) mută sarcinile deschise legate; (4) creează notificările, câte una pe bilet, cu textul din 5.4, necitite, `created_at` momentul curent; (5) scrie `slot.moved`; (6) dacă există notificări, scrie `support.notice`. Întoarce slotul nou, impactul calculat înainte de mutare, notificările și `fans_notified`.

Acțiunea de server „Aplică”: apelează aplicarea cu actorul „organizator:demo” și ceasul real; la eroare întoarce primul mesaj; la reușită reîmprospătează `/consola/logistica` și `/consola/suport` și întoarce `fans_notified`. Acțiunea „Vezi impactul” întoarce propoziția, numărul adreselor distincte și minutele mutării, sau primul mesaj de eroare. Interfața folosește la „Aplică” numărul `fans_notified` ca să aleagă între „Mutat. {n} fani anunțați.” și „Mutat. Nu era niciun fan de anunțat.” (când este zero).

### 5.3 Adăugarea unui slot (doar la semănare și în teste)

Domeniul are o funcție de adăugare a unui slot (folosită de semănare și de testele cu programe mici); nu există formular. Ea verifică: ora de început și cea de sfârșit trebuie să fie valide și sfârșitul strict după început, altfel `BAD_TIME` cu mesajul „Ora de început și cea de sfârșit trebuie să fie ore reale, în această ordine.”; apoi nicio suprapunere cu alt slot de pe aceeași scenă (LOG-05), altfel `SLOT_OVERLAP` cu mesajul „„<act>” se suprapune pe scena <scenă> cu „<act al celuilalt>”.”. Ziua slotului se recalculează din `starts_at`. Furnizorii și transporturile se adaugă fără verificări.

### 5.4 Textul anunțului

Anunțul de mutare este exact: „Programul s-a schimbat: „<act>”, de pe scena <scenă>, nu mai începe pe <ora veche>, ci pe <ora nouă>. Pentru întrebări despre bilet, scrie-ne la Suport.” cu orele scrise „8 iulie, 21:30” (zi fără zero în față, luna cu litere mici în română, ora și minutul cu două cifre). Exemplu: „Programul s-a schimbat: „Trupa Nisipul Cântă”, de pe scena Scenă 1, nu mai începe pe 8 iulie, 21:30, ci pe 8 iulie, 22:00. Pentru întrebări despre bilet, scrie-ne la Suport.” (în aplicația completă scena apare cu numele afișat, de exemplu „Beach, Please! Stage”). Anunțul se scrie o dată, în română; engleza se obține la afișare (LOG-32).

Scrierea orelor: „8 iulie, 21:30” este ziua, luna în română, virgulă, spațiu, ora. În engleză, aceeași formă cu luna în engleză: „8 July, 21:30”. Termenele sarcinilor: „8 iulie 2027” când ora este 00:00, altfel „8 iulie 2027, 17:00”.

Lunile în română: ianuarie, februarie, martie, aprilie, mai, iunie, iulie, august, septembrie, octombrie, noiembrie, decembrie. Un text care nu este oră validă se afișează neschimbat.

### 5.5 Citirea unui anunț (acțiunea „Am înțeles”)

Formularul trimite id-ul anunțului. Serverul marchează anunțul citit (LOG-24) cu ceasul real; dacă reușește, reîmprospătează pagina biletului căruia îi aparține anunțul. O eroare (id necunoscut) nu se arată; pagina rămâne la fel.

### 5.6 Programul public: forma datelor

Pentru fiecare zi: `day`, apoi o listă de scene `{ stage, slots }`; fiecare slot are `id`, `act`, `start` (HH:MM), `end` (HH:MM), `status` (`normal`, `modificat`, `anulat`) și `note` (text sau nul), conform LOG-26 și LOG-27. Pe ecran, ora zilei din titlul panoului este ziua scrisă cu luna în limba paginii și anul (de exemplu „8 iulie 2027” / „8 July 2027”).

### 5.7 Rutele

Modulul nu are rute API proprii. Scrie prin trei acțiuni de server ale paginii `/consola/logistica` (previzualizare, aplicare, bifare; 5.2 și 3.1.4), una a paginii biletului (citirea anunțului; 5.5) și prin operațiile de gemen digital din 4.6. Pagina `/program` nu scrie nimic.

## 6. Integrări și cazuri limită

### 6.1 Servicii externe și API-uri de browser

- Niciun serviciu extern. Nicio variabilă de mediu proprie.
- Bara live de pe `/program` (modulul 02) sondează periodic fluxul de evenimente; o notificare apare când se scrie `slot.moved`. Fără flux, pagina funcționează, dar nu se actualizează singură până la reîncărcare.
- Bannerul de anunțuri ale organizatorului de pe `/program` (modulul 21) citește la 10 secunde; un eșec nu schimbă programul.
- Câmpul „Noua oră de început” folosește câmpul nativ de tip `datetime-local` al browserului: valoarea este `AAAA-LL-ZZTHH:MM`. În browserele care nu îl afișează ca selector, utilizatorul scrie textul în această formă.
- Fusul pentru titlul zilelor din consolă este Europe/Bucharest (data se formează la ora 12:00 a zilei, ca să nu iasă în altă zi).

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Se mută un slot cu 0 minute | `NO_CHANGE`, „Noua oră este aceeași cu cea de acum.”, nimic scris |
| Textul nu este oră („mâine seara”, 2027-13-01T10:00, 2027-07-08T24:00) | `BAD_TIME` |
| Mutare spre ziua dinaintea primei zile sau spre una după ultima | `OUTSIDE_EVENT_DAYS` |
| Mutare care ar lăsa începutul în ultima zi dar sfârșitul după miezul nopții (ex. 2027-07-09T23:00 pentru un slot de 90 de minute) | `OUTSIDE_EVENT_DAYS` (sfârșitul cade pe 10 iulie) |
| Mutare în care capătul unui concert atinge începutul altuia pe aceeași scenă | permisă (capete care se ating) |
| Mutare în același interval cu un concert al altei scene | permisă |
| Mutare peste un concert anulat | permisă; anulatul lasă locul liber |
| Mutare a unui slot anulat | permisă; slotul devine „mutat” (LOG-35) |
| Slot fără bilete de o zi (ziua lui nu are niciun cumpărător) | mutarea reușește; nu se creează notificări; nu se scrie `support.notice`; „Mutat. Nu era niciun fan de anunțat.” |
| Detinătorii biletelor pe cinci zile | nu primesc anunț și nu apar în `fans` |
| Un fan cu două bilete de o zi pentru aceeași zi | două notificări, un fan anunțat; la previzualizare adresa lui se numără o dată |
| Mutarea unui concert în altă zi | se anunță biletele zilei vechi; mesajul are ambele date |
| Slot cu sarcini făcute | sarcinile făcute nu se mută și nu se numără în impact |
| Sarcină cu termen trecut | rămâne în listă; „Termen” arată data; semnalul din „Ce arde azi” o numește întârziată (LOG-30) |
| Regulă confirmată după ce pagina a fost deschisă | sarcina apare la următoarea vizită sau reîncărcare (LOG-18) |
| Regulă confirmată dintr-un document cu nume diferit de „Contract…” | nu devine sarcină |
| Regulă cu valoare „ZZ.LL” fără niciun slot în program | nu devine sarcină |
| Regulă cu valoare de forma necunoscută | nu devine sarcină |
| Două documente cu același nume | pentru reguli se folosește ultimul document cu numele acela |
| Document al cărui nume conține numele a doi furnizori | responsabil este primul furnizor în ordinea păstrării |
| Bifare cu id necunoscut sau stare greșită prin interfață | ignorată; prin gemen digital dă `TASK_NOT_FOUND` („Sarcina <id> nu există.”) sau `BAD_STATUS` („Starea trebuie să fie „de_facut” sau „facut”.”) |
| Bifare cu aceeași stare | fără scriere, fără eveniment |
| Citirea unui anunț inexistent | `NOTIFICATION_NOT_FOUND`, „Anunțul <id> nu există.” |
| Un cod de bare fără anunțuri | listă goală |
| Programul gol | consola: „Programul este gol.”; programul public: „Programul e gol.”; cifrele sunt 0 |
| Un transport fără slot servit | coloana „Pentru” arată „-” |
| Un transport al cărui slot a fost șters | „Pentru” arată „-” |
| Un furnizor fără transporturi | apare totuși în insigne |
| Engleza pe un text care nu este șablon | rămâne în română (propoziție de contract, nume) |
| Un slot înlocuit (modulul 21) | numele actului este cel nou; `data-status` `modificat`; nota „În locul lui <actul vechi>.” |
| Reîncărcarea paginii după o mutare | arată noua oră și insigna „Modificat” pe `/program` |
| Două mutări succesive ale aceluiași concert | nota arată ora de la început (LOG-12) |

### 6.3 Precizări

Precizările de aici au prioritate peste orice text anterior.

1. **Subtitlul spune „7 până la 11 iulie 2027”, datele au trei zile (7 până la 9 iulie).** Textul subtitlului din dicționar se copiază exact; programul din date rămâne cel din 4.5. Nu se adaugă zile ca să se potrivească textul.
2. **Notele „Înainte începea pe …”, „În locul lui …”, „Concertul nu mai are loc.” de pe `/program` sunt scrise în română și nu se traduc în engleză.** Insignele „Modificat” / „Changed” și „Anulat” / „Cancelled” se traduc.
3. **Câmpul „Noua oră de început” reia ultima valoare scrisă** când formularul se redeschide după o mutare, nu ora nouă a concertului. Dacă pagina se reîncarcă, câmpul începe iar cu ora curentă a concertului.
4. **Consola nu marchează concertele modificate sau anulate**: pe `/consola/logistica` un concert mutat doar își schimbă ora, iar marcajele „Modificat” și „Anulat” există numai pe `/program`. Pe `/program`, titlul fiecărui panou de zi (titlu de al doilea nivel) se termină mereu cu anul, iar testul de browser se bazează pe asta.
5. **Consola arată toate scenele în fiecare zi** (cu „Nimic programat.” unde nu cântă nimeni); programul public arată doar scenele care au concerte în ziua respectivă.
6. **Nicio ordine implicită între sarcinile cu același termen în afară de id.** Id-urile se compară ca text.
7. **Orele de pe consolă nu depind de limba paginii**, doar numele lunilor (română sau engleză).
8. **Modulul 02 descrie ieșirea mutării drept „{move, user_errors}”; forma reală este în 4.6.**
9. **Stocul biletului de o zi (100) și cel al beneficiilor (60) este inventat și nu scade la mutări.**
10. **Sarcinile unui slot nu se creează din contracte**: cele trei sarcini ale slotului mutabil sunt semănate direct, cu id-ul „task:<id slot>:<n>”.
11. **Nicio funcție de trimitere reală de mesaje**: „anunțat” înseamnă o înregistrare, nu o livrare.
12. **Momentul `at` al unui `change` și `created_at` al notificărilor sunt text ISO UTC**; orele programului sunt oră locală fără fus. Nu se amestecă.
13. **Id-urile de slot din jurnal au prefix dublu** (`slot:slot:...` în `subject`); cititorii care vor id-ul slotului taie un singur prefix „slot:”.

## 7. Criterii de acceptare

Datele de test sunt cele din 4.5. Orele fixe ale testelor: `2026-11-26T12:00:00Z`.

### 7.1 Grupul de teste „impactul în cuvinte”
- Dacă impactul are 2 transporturi, 3 sarcini, 5 bilete și niciun material, atunci propoziția este „Atinge 2 transporturi, 3 sarcini și 5 bilete de o zi.”
- Dacă impactul are 1 transport, 1 sarcină și 1 bilet, atunci propoziția este „Atinge 1 transport, 1 sarcină și 1 bilet de o zi.”
- Dacă totul este zero, atunci propoziția este „Atinge 0 transporturi, 0 sarcini și 0 bilete de o zi.”
- Dacă există un material de campanie, atunci propoziția devine „Atinge 2 transporturi, 3 sarcini, 5 bilete de o zi și 1 material de campanie.”

### 7.2 Grupul de teste „previzualizarea mutării”
- Dacă `slot:a2` se mută la 2027-07-08T20:30, atunci `shift_minutes` este 30, transporturile sunt `tr:1` și `tr:2`, sarcinile `task:s1` și `task:s2`, `day_tickets` este 5, `fans` sunt cele cinci adrese `a1.zi@example.test` până la `a5.zi@example.test` în ordine alfabetică, iar materialele sunt „Interviu cu Trupa Nisipul Cântă”.
- Dacă se cere previzualizarea, atunci slotul rămâne la 2027-07-08T20:00 și numărul intrărilor de jurnal nu se schimbă.
- Dacă `slot:a2` se mută la 2027-07-08T21:00, atunci previzualizarea este refuzată cu `SLOT_OVERLAP`, fiindcă noul interval (21:00 până la 22:30) se suprapune pe Scenă 1 cu `slot:a3` (22:00 până la 23:30); concertul `slot:b1` de pe Scenă 2 (21:00 până la 22:30) nu contează.
- Dacă `slot:a1` se mută la 2027-07-07T21:00, atunci previzualizarea reușește (nu mai există alt concert pe Scenă 1 în ziua aceea, iar capetele care se ating sunt permise).
- Dacă ora este în afara zilelor (`slot:a4` la 2027-07-10T20:00; `slot:a1` la 2027-07-06T20:00; `slot:a4` la 2027-07-09T23:00), atunci codul este `OUTSIDE_EVENT_DAYS`.
- Dacă ora este „mâine seara”, atunci `BAD_TIME`; dacă este aceeași ca cea veche, `NO_CHANGE`; dacă slotul nu există, `SLOT_NOT_FOUND`.

### 7.3 Grupul de teste „aplicarea mutării”
- Dacă `slot:a2` se mută la 2027-07-08T20:30, atunci slotul are începutul 2027-07-08T20:30, sfârșitul 2027-07-08T22:00 și ziua 2027-07-08; `tr:1` pleacă la 2027-07-08T19:00; `tr:2` la 2027-07-09T00:15; `tr:3` rămâne 2027-07-09T18:30; `task:s1` are termenul 2027-07-08T18:30; `task:s3` rămâne 2027-07-09T12:00; jurnalul are un singur `slot.moved`.
- Dacă se aplică aceeași mutare cu cinci cumpărători de o zi și un abonat pe cinci zile, atunci există 5 notificări, `fans_notified` este 5, abonatul nu are nicio notificare, iar notificarea unui cumpărător de o zi este necitită și are codul lui de bare.
- Dacă se aplică mutarea, atunci textul anunțului conține „Trupa Nisipul Cântă”, „8 iulie, 20:00” și „8 iulie, 20:30” și niciunul dintre cuvintele „rambursare”, „despăgubire”, „compensa”, „bani înapoi”, „returnare”, „garant”.
- Dacă se aplică mutarea, atunci lista anunțurilor trimise (citită din `support.notice`) este un singur rând cu `slot_id` `slot:a2`, act „Trupa Nisipul Cântă”, from `2027-07-08T20:00`, to `2027-07-08T20:30`, fans 5, tickets 5 și `at` egal cu momentul aplicării.
- Dacă mutarea este refuzată (`slot:a2` la 2027-07-08T21:00), atunci slotul rămâne neschimbat și nu există nicio notificare.
- Dacă se mută `slot:a4` (fără bilete de o zi în ziua 9) la 2027-07-09T20:30, atunci nu se creează nicio notificare și nu există niciun rând de anunțuri trimise.

### 7.4 Grupul de teste „sarcini din contracte”
- Dacă contractul de test este încărcat și confirmat, atunci există 3 sarcini, toate `de_facut`, cu documentul „Contract furnizor sunet (invenție de test)” și cu `rule_id`.
- Dacă evenimentul începe pe 7 iulie 2027, atunci termenele sunt `2027-06-27T00:00` („cu 10 zile înainte”), `2027-07-01T00:00` („până la 1 iulie 2027”) și `2026-12-01T00:00` („în termen de 5 zile” de la documentul din 2026-11-26).
- Dacă există o regulă confirmată dintr-un document „Regulament intern” și un document „Contract netrecut” cu regulă neconfirmată, atunci tot sunt doar 3 sarcini; regula de taxă „Taxa de anulare este de 500 lei.” nu dă sarcină.
- Dacă funcția rulează a doua oară, atunci rămân 3 sarcini, o sarcină bifată între timp rămâne `facut`, iar numărul intrărilor de jurnal nu crește.

### 7.5 Grupul de teste „Program de test” (semănarea)
- Dacă se rulează semănarea, atunci există 9 sloturi pe trei zile (2027-07-07, 2027-07-08, 2027-07-09), patru scene („Scenă 1” până la „Scenă 4”), 4 furnizori, 6 transporturi, iar toate sloturile au `event` „Program de test”.
- Dacă se rulează semănarea, atunci contractul inventat există cu numele „Contract furnizare tehnică · Sonor Fictiv SRL (inventat)”, `dataset` „inventat”, cu mai mult de 5 reguli, toate confirmate de „seed”, și cel puțin 5 sarcini din contract.
- Dacă se rulează semănarea, atunci produsul de o zi are numele „Bilet de o zi · 8 iulie · demo”, `nr_of_days` 1, stoc sintetic, `store_code` `program-test`, stoc pozitiv, și există exact 5 bilete ale lui, sintetice, cu adrese care se termină în „@example.test”.
- Dacă se cere previzualizarea mutării `slot:2027-07-08-mare-nisip` la 2027-07-08T22:00, atunci impactul are 2 transporturi, 3 sarcini, 5 bilete de o zi și 1 material de campanie.
- Dacă se rulează detecția contradicțiilor pe datele „inventat”, atunci se găsesc exact 4 (nicio contradicție falsă adăugată de contract).
- Dacă semănarea rulează a doua oară (la altă dată), atunci numărul sloturilor, furnizorilor, transporturilor, sarcinilor, documentelor, regulilor, comenzilor, biletelor, produselor, intrărilor de jurnal și al materialelor campaniei rămâne același.

### 7.6 Grupul de teste „anunțurile din Biletul meu și textele ecranelor”
- Dacă se randează cardurile cu două anunțuri necitite, atunci apare textul fiecăruia, de exemplu „nu mai începe pe 8 iulie, 21:30, ci pe 8 iulie, 22:00”, textul „Am înțeles” apare de două ori și există un câmp ascuns cu valoarea `n1`.
- Dacă nu există anunțuri, atunci randarea este goală (șirul vid).
- Dacă se citesc fișierele ecranelor Logistică și ale domeniului mutării și propoziției impactului, atunci niciunul nu conține liniuță lungă sau mijlocie.
- Dacă se citește documentul contractului inventat, atunci nu conține liniuță lungă sau mijlocie.

### 7.7 Grupul de teste „legătura 3: mutarea anunță fanii și se vede în Suport”
- Dacă aplicația completă are 5 deținători ai biletului de o zi și alte bilete, iar nu s-a mutat nimic, atunci nu există niciun semnal „Program mutat” și nicio intrare în anunțurile trimise.
- Dacă se mută `slot:2027-07-08-mare-nisip` la 2027-07-08T22:30, atunci fiecare deținător al biletului de o zi are exact un anunț, un bilet de alt fel nu are niciunul, iar anunțul primului conține „Trupa Nisipul Cântă”.
- Dacă se citește lista anunțurilor trimise, atunci este un rând cu `slot_id` `slot:2027-07-08-mare-nisip`, act „Trupa Nisipul Cântă”, from `2027-07-08T21:30`, to `2027-07-08T22:30`, fans 5, tickets 5.
- Dacă se citesc semnalele consolei, atunci există un semnal cu sursa „logistica”, gravitate 1, legătura `/consola/suport` și detaliul care conține „5 fani anunțați”.
- Dacă trec 25 de ore, atunci semnalul „Program mutat” nu mai apare.

### 7.8 Grupul de teste „gemenul digital: logistică”
- Dacă se cere `scena_programme`, atunci `days` este `2027-07-07`, `2027-07-08`, `2027-07-09`, există 9 sloturi, 4 furnizori și 6 transporturi.
- Dacă se cere `scena_tasks`, atunci cel puțin 5 sarcini vin dintr-o regulă și fiecare are `source_sentence` de peste 10 caractere; cu `status` „facut” lista este goală.
- Dacă se cere `scena_previewMove` pentru slotul mutabil la 2027-07-08T22:00 pe un magazin fără material legat, atunci `user_errors` este gol, propoziția este „Atinge 2 transporturi, 3 sarcini și 5 bilete de o zi.”; `scena_applyMove` întoarce slotul cu `starts_at` `2027-07-08T22:00`, `notified` 5, `fans_notified` 5; apoi `scena_notifications` pentru un cod de bare al unui anunț dă un singur anunț necitit.
- Dacă se cere `scena_setTaskStatus` cu „facut” pentru prima sarcină, atunci răspunsul este `task` cu starea `facut` și `user_errors` gol, iar sarcina din magazie este `facut`.
- Dacă id-ul slotului sau al sarcinii e necunoscut, ora este „mâine” sau starea este „poate”, atunci apar `user_errors` cu codurile `SLOT_NOT_FOUND`, `BAD_TIME`, `TASK_NOT_FOUND`, `BAD_STATUS`, `errors` din răspuns rămâne nedefinit, iar `scena_notifications` pentru un cod fără anunțuri dă listă goală.

### 7.9 Grupul de teste „programul public”
- Dacă programul este cel semănat, atunci sunt trei zile (2027-07-07, 2027-07-08, 2027-07-09), în prima zi scenele sunt „Scenă 1” și „Scenă 2”, în total apar cele patru scene, iar niciun slot nu are stare diferită de `normal` și nicio notă.
- Dacă slotul mutabil se mută la 2027-07-08T22:00, atunci el apare cu starea `modificat`, începutul „22:00” și nota „Înainte începea pe 8 iulie, 21:30.”; dacă o hotărâre a organizatorului anulează concertul „Valurile de Hârtie”, atunci acel slot apare cu starea `anulat` și nota „Concertul nu mai are loc.”.
- Dacă un act este înlocuit, atunci slotul rămâne în același loc, cu numele nou („Duo Umbrela Roșie”), starea `modificat` și ziua neschimbată.

### 7.10 Grupul de teste „matricea de acces”
- Dacă rolul este client, atunci `/program` este permis și `/consola/logistica` este refuzat.
- Dacă rolul este organizator, atunci `/program` și `/consola` (inclusiv `/consola/logistica`) sunt permise.
- Dacă rolul este artist, echipă, post sau marketing, atunci `/program` și `/consola/logistica` sunt refuzate.
- Dacă se verifică antetul de protecție contra încadrării, atunci `/program` îl are ca orice pagină.

### 7.11 Grupul de teste „structura paginilor și meniul”
- Dacă se citește meniul consolei, atunci grupul „Bani” are, în ordine, „Financiar”, „Venituri”, „Parteneri”, „Raport”, „Logistică”; legăturile de lângă consolă sunt „Start”, „Regie”, „Coduri QR”, „Echipa”, „Program”.
- Dacă se citește pagina Logistică, atunci are un rând de cifre cu cel mult patru plăci și explicația în atributele de ajutor, un rând „Vezi și”, un subtitlu din propoziție plus partea strânsă, trei file (cu ancora `#sarcini`, `#transport`, `#program` pentru plăcile 3, 2, 1).
- Dacă o placă duce la o ancoră a aceleiași pagini, atunci este o ancoră simplă (pentru a deschide fila).
- Dacă se citește pagina `/program`, atunci subtitlul folosește partea strânsă „Despre această pagină”.

### 7.12 Grupul de teste „engleza etichetelor programului”
- Dacă limba este engleza, atunci toate etichetele transporturilor au traducere fără cuvinte de șablon românești; „Autocar spre Trupa Nisipul Cântă” devine „Coach to Trupa Nisipul Cântă”; „Autocar de întoarcere, seara de 8 iulie” devine „Return coach, evening of 8 July”.
- Dacă limba este engleza, atunci cele trei sarcini de slot au traducere, iar „Primirea și cazarea trupei Trupa Nisipul Cântă” devine „Welcoming and lodging the band Trupa Nisipul Cântă”.
- Dacă o sarcină este o propoziție de contract (de exemplu „Furnizorul predă planul de scenă cu 7 zile înainte.”), atunci traducerea nu se aplică și textul rămâne.
- Dacă anunțul de mutare se traduce, atunci conține „The programme has changed:” și „For questions about the ticket, write to Support.” și nu conține liniuțe lungi sau mijlocii.

### 7.13 Grupul de teste „semnale și flux live ale mutării”
- Dacă o sarcină deschisă are termenul trecut, o alta în următoarele 3 zile, una peste 3 zile și una este făcută, atunci semnalele sunt: gravitate 3 „Sarcină întârziată: Sarcina t1”, gravitate 2 „Sarcină în următoarele 3 zile: Sarcina t2” și gravitate 2 pentru a doua din fereastra de 3 zile; legătura este `/consola/logistica`; cele îndepărtate sau făcute nu apar.
- Dacă se mută `slot:a2` la 2027-07-08T20:30 cu doi cumpărători de o zi, atunci semnalul este „Program mutat: Trupa Nisipul Cântă” cu detaliul „De la 8 iulie, 20:00 la 8 iulie, 20:30. 2 fani anunțați.” și legătura `/consola/suport`; la 25 de ore după, nu mai apare.
- Dacă un client are un bilet, iar altcineva cumpără, iar slotul se mută, atunci clientul vede în flux doar `launch.started` și `slot.moved` (nu comenzile altora).

### 7.14 Scenariul de browser 19 „Programul, într-o singură poveste”
- Dacă se deschide `/program`, atunci subtitlul conține începutul textului „Program demo pentru ediția 2027…”, anul „2027” și cuvântul „inventate”.
- Dacă se numără sloturile paginii (elementele cu `data-testid` care începe cu „slot-slot:”), atunci există cel puțin unul și numărul elementelor `slot-demo` este egal cu numărul sloturilor.
- Dacă se citesc titlurile de nivelul al doilea ale paginii, atunci fiecare se termină cu „2027”.
- Dacă se deschide pagina unui artist (`/artist/duo-umbrela-rosie`), atunci rândul ediției menționează 2027, 2026 și „inventat”; dacă se deschide `/control`, harta apare și textul spune „program reluat, ediția 2026”.
- Dacă se revine pe `/program`, atunci niciun nume de act real al programului din 2026 („Alex Velea”, „Playboi Carti”, „Erika Isac”) nu apare, iar consola browserului nu are erori în afara avertismentelor WebGL.

### 7.15 Scenariul de browser 14 „Matricea de acces”
- Dacă rolul este client, atunci `/program` trece iar `/consola` este refuzat (403 pe pagină).
- Dacă rolul este organizator, atunci `/program`, `/consola/juridic`, `/consola/oameni` trec iar `/magazin` este refuzat.
- Dacă rolul este artist, echipă sau post, atunci `/program` nu trece.

### 7.16 Verificări de integrare cu alte module (se scriu în modulele lor, dar datele sunt ale acestuia)
- Dacă modulul 21 anulează concertul „Valurile de Hârtie”, atunci `/program` arată slotul cu `data-status="anulat"`, numele tăiat și „Anulat”.
- Dacă modulul 21 înlocuiește „Trupa Nisipul Cântă” cu „Duo Umbrela Roșie”, atunci slotul rămâne la 21:30 pe aceeași scenă și arată „Duo Umbrela Roșie”, cu insigna „Modificat” și nota „În locul lui Trupa Nisipul Cântă.”.
- Dacă o hotărâre a organizatorului mută un concert fără să trimită anunțuri de program (modulul 21 își trimite propriul anunț), atunci slotul, transporturile și sarcinile se mută, nu apare niciun anunț de program, iar `slot.moved` se scrie totuși.

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește modulul „Logistică și program” al aplicației Cue Drop, exact după fișierul „Modulul 19: Logistică și program”. Aplicația are deja poarta cu roluri (modulul 01), magazia de date cu jurnal de evenimente, bara live și gemenul digital (modulul 02), cadrul cu meniu, file, tabel și RO/EN (modulul 03), semănarea datelor demo (modulul 04), structura cu locurile de lucru (modulul 06) și Event Control (modulul 08). Folosește stack-ul și convențiile din „02-stack-si-conventii”, aspectul din „03-design”, entitățile din „04-date” și regulile de acces din „05-roluri-si-acces”.
>
> Lucrează în ordinea aceasta și oprește-te după fiecare pas ca să rulezi testele:
>
> 1. **Ora locală și textele de timp** (LOG-02, LOG-03, secțiunea 5.4): citirea unei ore `AAAA-LL-ZZTHH:MM`, aritmetica în minute, scrierea „8 iulie, 21:30” și „8 iulie 2027, 17:00” în română și engleză, adunarea de zile la o dată.
> 2. **Datele și colecțiile** (secțiunile 4.2 până la 4.4): `slots`, `suppliers`, `transports`, `tasks`, `notifications` cu câmpurile și evenimentele de jurnal din tabele; listele ordonate (LOG-04); suprapunerea (LOG-05); zilele evenimentului (LOG-06); adăugarea unui slot (5.3).
> 3. **Mutarea** (LOG-07 până la LOG-17, LOG-35, LOG-36, secțiunea 5.2): previzualizare fără scriere, aplicare cu mutarea slotului, a transporturilor și a sarcinilor, anunțul pe bilet (textul din 5.4), jurnalul `slot.moved` și `support.notice`, propoziția impactului (LOG-16). Verificările în ordinea din tabelul 5.2, cu mesajele exacte.
> 4. **Sarcinile din contracte** (LOG-18 până la LOG-23): condițiile, calculul termenului, titlul, responsabilul, slotul legat, idempotența, bifarea.
> 5. **Anunțurile** (LOG-24, LOG-25) și cardul „Anunț” cu „Am înțeles” (secțiunea 3.3).
> 6. **Semănarea „Program de test”** (secțiunea 4.5, urmând [04 Start](04-start-reset.md), secțiunea 4.10): sloturi, furnizori, transporturi, sarcini de slot, contractul inventat și sarcinile lui, produsul de o zi și cei cinci cumpărători, beneficiile, materialul de campanie și clipurile legate; idempotentă (LOG-21).
> 7. **Operațiile de gemen digital** (secțiunea 4.6): `scena_programme`, `scena_tasks`, `scena_notifications`, `scena_previewMove`, `scena_applyMove`, `scena_setTaskStatus`, cu erori de utilizator, nu excepții, și cu rolurile din secțiunea 2.
> 8. **Programul public `/program`** (secțiunea 3.2, LOG-26, LOG-27, secțiunea 5.6) cu bara live și bannerul de anunțuri din modulele 02 și 21.
> 9. **Consola `/consola/logistica`** (secțiunea 3.1): antetul, cele patru cifre, cele trei file cu ancore, tabelul de sarcini cu butonul de stare, transporturile și furnizorii, programul pe zile și scene cu „Mută” în toate stările (3.1.7), rândul „Vezi și”, starea de pe telefon.
> 10. **Legăturile** (LOG-29, LOG-30, LOG-33, LOG-34, secțiunea 6.2): evenimentul care face bara live să sune, datele pe care le citesc semnalele și Suport, „slug”-ul actului, păstrarea câmpului `work_point_id`.
>
> Când o regulă pare neclară, caută întâi în secțiunea 6.3 („Precizări”): acolo sunt răspunsurile verificate, iar ele au prioritate.
>
> Reguli care nu se negociază: toate datele programului sunt inventate și spun asta în interfață (LOG-01); previzualizarea nu scrie nimic (LOG-08); anunțul nu promite bani (LOG-13); orele sunt oră locală fără fus (LOG-02); nicio liniuță lungă sau mijlocie în texte (LOG-31); nu inventa texte de interfață, folosește-le pe cele din fișier, în română și engleză; nu pune act real din 2026 pe `/program`; nu adăuga formulare de creat sau șters concerte.
>
> Scrie teste automate pentru fiecare propoziție „Dacă …, atunci …” din secțiunea 7, folosind exact datele demo din secțiunea 4.5 și formele de înregistrări din 4.4. Modulul e gata când toate trec, iar scenariul de browser 19 (7.14) merge în browser.

## 9. Prioritate la demo

**Important.** Programul public este singura parte a modulului pe care o vede și clientul, iar pasul 7 al ghidului de testare („Mută un concert”, [04 Start](04-start-reset.md), secțiunea 3.1) trece prin consolă și arată în cuvinte ce atinge o schimbare și câți fani au fost anunțați. Nu este obligatoriu pentru restul aplicației (nu depinde nimic obligatoriu de el), dar fără el demonstrația pierde lanțul „schimbare de program, anunț, Suport”.

Dacă timpul e scurt, ordinea de tăiere (de la ce se păstrează sigur la ce se lasă):

| Nivel | Ce intră | Timp estimat cu AI |
|---|---|---|
| Minim | semănarea „Program de test” (sloturi, furnizori, transporturi, sarcini de slot, produs de o zi și cumpărători); programul public cu zile, scene, ore și marcajele „Modificat” și „Anulat”; mutarea cu previzualizare și aplicare care mută slotul, transporturile și sarcinile și creează anunțurile; consola cu fila „Programul” și „Mută” | 3 ore |
| Bun | consola completă (cifrele, fila „Sarcini” cu bifare, fila „Transporturi și furnizori”); sarcinile din contracte confirmate în Juridic; cardul „Anunț” cu „Am înțeles”; evenimentele de jurnal `slot.moved` și `support.notice` cu rândul din Suport; operațiile de gemen digital; legătura cu bara live | plus 2 ore |
| Complet | engleza etichetelor stocate (glosarul), rândul „Vezi și”, ancorele care deschid filele, legătura cu locurile de lucru ale structurii, „slug”-ul actului pentru paginile de artist, semnalele din „Ce arde azi”, testul de browser 19 și matricea de acces | plus 1 oră |
