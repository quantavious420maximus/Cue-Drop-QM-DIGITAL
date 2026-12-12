# Modulul 09: Consola: „Ce arde azi”, Creierul, privire generală

Prioritate la demo: **important**. Depinde de: [08 Event Control](08-event-control.md). Folosește și: [02 Magazia de date](02-magazie-date.md) (magazia și jurnalul din care se calculează tot), [06 Structura și deciziile](06-structura-decizii.md) (registrul deciziilor, locurile de pe hartă), [12 Oameni](12-oameni.md) (posturile și catalogul de câmpuri al dosarului), [15 Firme și contracte](15-firme-contracte.md) și [16 Facturi, bugete, stoc și salarizare](16-facturi-bugete-stoc-salarizare.md) (firme, contracte, facturi, bugete, stoc, plată), [18 Juridic](18-juridic.md) (contradicții și reguli de confirmat), [19 Logistică și program](19-logistica-program.md) (sarcini, program mutat), [20 Recomandări și suport](20-recomandari-suport.md) (cazuri de suport, stoc fără oferte, întrebări), [21 Siguranța publicului](21-siguranta-publicului.md) (anunțurile artiștilor), [23 Lansare cu coadă și anti-fraudă](23-lansare-anti-frauda.md) (lansări, încercări oprite, rețele), [32 Campanii de clipuri](32-campanii-clipuri.md) (moderarea clipurilor), [10 QM](10-qm.md) (QM folosește același index ca Creierul pentru dirijarea comenzilor), [22 Integrare și ingestie](22-integrare-ingestie.md) (pagina „Surse de date”, care nu face parte din acest modul).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).

Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; varianta engleză, acolo unde dicționarul are una, e dată după „EN”. `<...>` într-un șablon este un loc rezervat, descris în cuvinte. „Rând” este un rând din lista de pe „Ce arde azi”; „semnal” este un lucru calculat care cere un om azi; „nod” este o entitate din indexul „Creierul”. Numele cu litere mici și liniuță jos (de exemplu `work_point_id`, `due_at`) sunt denumiri de câmpuri sau de chei de date pe care le alegem noi; nu sunt cod. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. Modulul nu are cod de copiat: orice regulă e descrisă în cuvinte, iar exemplele numerice vin din datele demo din secțiunea 4.

## 1. Scop

Modulul adună trei lucruri care răspund la întrebarea „ce trebuie să știu acum despre tot festivalul”, fără să scrie nimic în date:

1. **Punctul de intrare al consolei, `/consola`.** Nu mai e o pagină: trimite la `/control` (Event Control, [08 Event Control](08-event-control.md)), păstrând locul sau departamentul cerut în adresă.
2. **„Ce arde azi”, `/consola/semnale`.** O listă de semnale calculate pe loc din celelalte funcții ale aplicației (Juridic, Suport, Clipuri, Recomandări, Anti-fraudă, Logistică, Lansare), ordonate de la cel mai grav la cel mai puțin grav, fiecare cu un buton „Rezolvă în …” spre pagina care îl rezolvă. În plus: patru cifre de sus (probleme, urgente, importante, sarcini de oameni), un rezumat al zilei în trei propoziții (rescris de Claude doar dacă există cheie, dar fără numere noi) și patru numărători ale zilei din jurnal (bilete vândute, întrebări primite, oferte acceptate, clipuri citite). Sarcinile pe care o singură hotărâre din Event Control le-a dat mai multor oameni stau într-un singur rând, cu oamenii dedesubt.
3. **„Creierul”, `/consola/creierul`.** Un index legat al tuturor lucrurilor pe care le știe aplicația (oameni, posturi, departamente, direcții, echipe, ture, locuri, zone, firme, contracte, facturi, bugete, documente, cazuri, stoc, furnizori, transporturi, acte), cu o căutare, cu legături în ambele sensuri, cu fiecare câmp din catalogul dosarului numit în română sau engleză, și un export zip pentru Obsidian (`/consola/creierul/export`) în care fiecare entitate e o notă Markdown cu legături `[[...]]`. Datele personale și plata oamenilor se văd doar în sesiunea proprietarului și în exportul lui.
4. **Dirijarea comenzilor după subiect** (ce departament se ocupă de „lumini”, „curățenie” etc., cu numele șefului lui). E o funcție a indexului, folosită de QM ([10 QM](10-qm.md)); aici se descrie doar regula.

### Non-scopuri

- Pagina „Surse de date” (`/consola/surse`) NU face parte din acest modul; e în [22 Integrare și ingestie](22-integrare-ingestie.md).
- Semnalele NU se stochează, NU se marchează „citite”, NU se amână și NU se închid de pe această pagină: un semnal dispare doar când cauza lui dispare în pagina care îl rezolvă.
- Pagina NU decide nimic și NU schimbă nimic în magazie; nu scrie în jurnal.
- Creierul NU decide cine are voie să vadă ce: apelanții decid (pagina și ruta de export verifică rolul).
- Creierul NU ține CNP, adresă de acasă, date de sănătate sau de familie (aplicația nu le are deloc; vezi [12 Oameni](12-oameni.md)).
- Nu există editare de înregistrări din Creierul, nici ștergere, nici export în alt format decât zip Obsidian.
- Nu există notificări push, e-mail sau SMS pentru semnale.
- Nu există căutare în Creierul după datele personale ale oamenilor (căutarea nu se uită în partea „personală”).
- Nu există filtre pe sursă sau pe gravitate, paginare sau sortare aleasă de utilizator pe „Ce arde azi”.

## 2. Cine îl folosește

Matricea completă este în [../05-roluri-si-acces.md](../05-roluri-si-acces.md). Pentru acest modul:

| Sesiune | Acces | Ce vede / face | Limite |
|---|---|---|---|
| Fără sesiune | redirecționare spre poarta cu parolă ([01 Poarta](01-poarta-roluri-qr.md)); pe rutele de date, 401 | nimic | nu se aplică |
| Proprietar (sesiunea parolei) | complet | `/consola` (redirecționare), „Ce arde azi”, Creierul cu datele personale ale oamenilor și exportul cu plata și datele personale | niciuna |
| Rolul „organizator” | complet, dar fără datele personale | „Ce arde azi” întreg; Creierul fără partea „personală” (nașterea, contractul de muncă, telefonul și e-mailul de serviciu, baza de plată, linia de salarizare, fondul de salarii al departamentului, e-mailul și telefonul firmei); exportul fără plată și fără aceleași date | nu vede insigna „date personale, demo” |
| Rolul „post” (șefi, posturi de teren) | 403 din poartă, text simplu „Rolul tău nu are acces la această pagină.” | nimic din acest modul (are `/control` pentru partea lui) | `/consola/creierul` e interzis explicit rolului „post” |
| Rolurile „client”, „artist”, „echipa”, „marketing” | 403, același text | nimic | nu se aplică |

Reguli de acces, în ordine:

1. Poarta (proxy-ul, [01 Poarta](01-poarta-roluri-qr.md)) decide întâi: orice cale care începe cu `/consola` e permisă proprietarului și rolului „organizator”; pentru orice alt rol răspunsul e 403 cu textul de mai sus.
2. Apoi pagina cere singură sesiunea: dacă sesiunea nu poate vedea pagina de tip „harta” (proprietar sau organizator), pagina răspunde cu „nu există” (404), nu cu 403.
3. Ruta de export face propria verificare: fără drept, răspunde 403 cu textul „Neautorizat.” (text simplu).

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (2), capturate din aplicația de referință:

- [/consola/creierul · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=65-2) · 1440x900 · pagina 05 Platformă
- [/consola/semnale · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=5-2) · 1440x1029 · pagina 01 Event Control (Acum)
<!-- figma-end -->

Cadrul comun (meniul lateral cu cinci grupuri, antetul, tab-bar-ul de telefon, cardul „Pagina asta arată doar evenimentul de demo”) vine din [03 Cadru, limbă, tur](03-cadru-limba-tur.md) și [05 Evenimente](05-evenimente.md). Aici se descrie doar ce pune acest modul.

### 3.0 Unde apar și cum se ajunge

| Element | Valoare |
|---|---|
| Meniul consolei, grupul „Acum” (primul grup, mereu deschis), a doua intrare | „Ce arde azi” (EN în meniu „Hot right now”; titlul paginii în engleză e „What is burning today”), duce la `/consola/semnale` |
| Meniul consolei, grupul „Platformă”, a cincea intrare | „Creierul” (EN „The brain”), duce la `/consola/creierul`; are o pictogramă proprie cu trei noduri legate |
| Bara de jos pe telefon (< 768 px) | patru file: „Event Control”, „Ce arde azi”, „Mesaje”, „Mai mult” (EN „More”; în engleză a doua filă are eticheta din meniu, „Hot right now”). „Ce arde azi” are `aria-current="page"` când ești pe `/consola/semnale`; „Creierul” nu e filă, e doar în foaia „Mai mult” |
| Titlul filei de browser | „Ce arde azi · Cue Drop” (EN „What is burning today · Cue Drop”); „Creierul · Cue Drop” (EN „The brain · Cue Drop”) |
| Când un eveniment pregătit (nu cel de demo) e activ | ambele pagini arată în loc de conținut cardul „Pagina asta arată doar evenimentul de demo” (`data-testid="demo-only"`), vezi [05 Evenimente](05-evenimente.md); nu se calculează nimic sub numele evenimentului pregătit |

### 3.1 `/consola`: redirecționare

Scop: vechea pagină de start a consolei; acum e doar o trecere.

| Element | Descriere |
|---|---|
| Ce se vede | nimic (fallback gol cât se rezolvă); apoi pagina `/control` |
| Acțiune | orice cerere către `/consola` se redirecționează către `/control` |
| Parametri păstrați | numai `punct` (un loc sau un punct de lucru) și `dep` (un departament), și numai dacă sunt un singur text nevid; se copiază la fel în adresa de destinație (`/control?punct=…&dep=…`); orice alt parametru se pierde |
| Fără parametri | destinația e exact `/control` |
| Stări | gol/încărcare/eroare: nu există; telefon: la fel; fără drept: poarta (secțiunea 2) răspunde înainte |

### 3.2 `/consola/semnale`: „Ce arde azi”

Scop: lista de lucruri de care trebuie să se ocupe un om azi, cu cifrele și rezumatul zilei. Pagina se calculează la fiecare cerere (nu se ține în cache, fiindcă semnalele se schimbă din mers). Titlul antetului și paragraful „Despre această pagină” apar imediat; restul (cifre, listă, panou lateral) apare după calcul; până atunci se vede un schelet de pagină.

De sus în jos:

| # | Element | RO | EN | Poziție | Acțiune | data-testid |
|---|---|---|---|---|---|---|
| 1 | Antet, titlu `h1` | „Ce arde azi” | „What is burning today” | sus | nu | nu |
| 2 | Antet, subtitlu | „Ce cere un om azi, cele mai grave primele.” | „What needs a person today, the most serious first.” | sub titlu | nu | nu |
| 3 | Antet, buton secundar | „Event Control” | „Event Control” | dreapta antetului | duce la `/control` | nu |
| 4 | Rând pliat „Despre această pagină” | „Despre această pagină” | „About this page” | sub antet, ușor mai sus (margine superioară negativă) | se deschide/se închide; textul din interior e dat mai jos | `sem-about` |
| 4a | Textul din interior | „Semnalele din toate funcțiile, cele mai grave primele. Se calculează pe loc, nu se salvează. Sarcinile pe care o singură hotărâre le-a dat mai multor oameni stau într-un rând, cu fiecare om sub el.” | „The signals from every function, the most serious first. They are computed on the spot and not saved. Tasks that one decision gave to several people stand in one row, with each person under it.” | în rândul pliat | nu | nu |
| 5 | Rândul de patru cifre | vezi tabelul 3.2.1 | | sub „Despre…”, deasupra celor două coloane | trecerea mouse-ului arată indiciul (atributul `title`) | `sem-kpis` |
| 6 | Coloana principală: panoul „Semnale” | vezi 3.2.2 | | stânga (lat ≥ 85 rem); pe ecran mai îngust, deasupra panoului lateral | | nu |
| 7 | Panoul lateral „Inteligență operațională” | vezi 3.2.4 | | dreapta, lățime între 17 și 20,5 rem (≥ 85 rem); sub listă pe ecran îngust | | nu |

#### 3.2.1 Cele patru cifre (rândul `sem-kpis`)

Patru carduri egale, în ordinea de mai jos. Pe ecran ≥ 64 rem sunt 4 coloane; mai îngust, 2 coloane (un card ultim singur pe rând ar ocupa tot rândul). Cardul are înălțime minimă 6,25 rem; eticheta mică deasupra, valoarea mare dedesubt (număr întreg, cifre de aceeași lățime).

| # | Etichetă RO | Etichetă EN | Valoarea | Indiciu RO | Indiciu EN | data-testid |
|---|---|---|---|---|---|---|
| 1 | „Probleme” | „Issues” | numărul de rânduri ale listei (un grup de sarcini = 1) | „Rândurile listei: o hotărâre care a trimis mai mulți oameni e un singur rând.” | „The rows of the list: a decision that sent several people is one row.” | `sem-kpi-probleme` |
| 2 | „Urgent” | „Urgent” | numărul de rânduri cu gravitatea 3 | „De rezolvat primele” | „To resolve first” | `sem-kpi-urgent` |
| 3 | „Important” | „Important” | numărul de rânduri cu gravitatea 2 | „După cele urgente” | „After the urgent ones” | `sem-kpi-important` |
| 4 | „Sarcini de oameni” | „Tasks of people” | numărul de sarcini de oameni (fiecare copil al unui grup, plus fiecare rând de sarcină neînsoțit) | „Câte sarcini au oamenii, fiecare cu termenul ei.” | „How many tasks people have, each with its own deadline.” | `sem-kpi-sarcini` |

Gravitatea 1 („De urmărit” / „To watch”) nu are card; apare doar în șirul de insigne de deasupra listei.

#### 3.2.2 Panoul „Semnale” (coloana principală)

| Element | RO | EN | Note | data-testid |
|---|---|---|---|---|
| Titlu de secțiune `h2` | „Semnale” + insignă de atenție cu numărul de rânduri, doar dacă sunt rânduri | „Signals” + insignă | | nu |
| Subtitlu | „Sortate după gravitate, cele mai grave primele.” | „Sorted by severity, the most serious first.” | | nu |
| Stare goală (când nu există niciun semnal) | „Azi nu arde nimic.” | „Nothing is burning today.” | text liniștit sub antetul panoului; nu se mai desenează insignele și lista | nu |
| Insigne de gravitate (listă cu `aria-label` „Gravitate” / EN „Severity”) | pentru fiecare nivel care are cel puțin un rând, în ordinea 3, 2, 1: „Urgent 4”, „Important 1”, „De urmărit 1” | „Urgent 4”, „Important 1”, „To watch 1” | numărul = rânduri de acel nivel; nivelul fără rânduri nu apare | nu |
| Lista de rânduri | vezi 3.2.3 | | | nu |

Etichetele de gravitate: 3 „Urgent” / „Urgent”; 2 „Important” / „Important”; 1 „De urmărit” / „To watch”.

#### 3.2.3 Un rând al listei

Pe ecran ≥ 48 rem rândul are trei coloane: stânga (6,25 rem) tipul, mijloc textul, dreapta butonul. Sub 48 rem coloanele se așază una sub alta (tip, text, buton). În stânga rândului, pe toată înălțimea, o bară verticală de 3 px: roșie pentru gravitatea 3, de avertizare (galben-portocaliu) pentru 2, neutră pentru 1. Rândurile sunt separate de o linie subțire deasupra.

**Rând simplu** (`data-testid="sem-row"`, atributul `data-sev` = gravitatea 1, 2 sau 3):

| Zonă | Conținut |
|---|---|
| Tip (două linii mici) | linia 1: eticheta gravității cu litere mari (de exemplu „URGENT”); linia 2: sursa („Juridic”, „Suport”, „Clipuri”, „Recomandări”, „Anti-fraudă”, „Logistică”, „Lansare”; EN „Legal”, „Support”, „Clips”, „Recommendations”, „Anti-fraud”, „Logistics”, „Launch”) |
| Titlu (semibold) | dacă semnalul are `rule_key` (o contradicție): „Contradicție · <numele regulii>” (EN „Contradiction · <rule name>”), unde numele regulii e cel din tabelul 5.5 (de exemplu „Taxă: check-in”); altfel titlul semnalului, tradus în engleză după glosarul din 5.6 când limba e engleza |
| Detaliu (text mic, gri) | detaliul semnalului, tradus la fel; dacă semnalul are `work_point_id`, după detaliu urmează linkul „Vezi locul pe hartă” (EN „See the place on the map”), `data-testid="sem-place"`, către `/control?zona=<id>` când identificatorul e o zonă, altfel `/control?loc=<id>` (id codificat pentru adresă) |
| Buton (secundar, mic, cu un `›` după text) | „Rezolvă în <sursa>” (EN „Resolve in <source>”), de exemplu „Rezolvă în Juridic”; duce la `href` al semnalului |

**Rând de grup** (`data-testid="sem-group"`, `data-sev` = gravitatea grupului, `data-decision` = id-ul hotărârii):

| Zonă | Conținut |
|---|---|
| Tip | gravitatea grupului + sursa „Logistică” (mereu) |
| Titlu | titlul comun al sarcinilor (cel din sarcina însăși, fără prefixul „Sarcină întârziată:”), urmat de „· <numărătoare>” în `data-testid="sem-group-count"`; numărătoarea e „<n> sarcină/sarcini/de sarcini”, urmată, dacă există întârziate, de „, 1 întârziată” sau „, <n> întârziate” (EN „1 task”, „5 tasks”, „1 overdue”, „3 overdue”). Exemplu RO: „· 5 sarcini, 2 întârziate”. Regula formei: 1 → „1 sarcină”; n cu ultimele două cifre 0 sau ≥ 20 → „<n> de sarcini”; altfel „<n> sarcini” (EN folosește „task”/„tasks”, fără „de”) |
| Detaliu | dacă există textul „ce a răspuns hotărârea”: „Hotărâre din Event Control: <ce>” (EN „Decision from Event Control: <what>”, cu <ce> tradus după glosar); apoi linkul „Vezi locul pe hartă” (`sem-place`) către locul hotărârii; |
| Rând pliat sub detaliu | „Arată oamenii” (EN „Show the people”), un element `details` cu săgeată `›` care se rotește la deschidere; conține lista copiilor |
| Buton | „Vezi hotărârea” (EN „See the decision”) către `/consola/decizii?punct=<loc>` urmat de `#<id-hotărâre>` (id codificat); registrul deciziilor ([06 Structura și deciziile](06-structura-decizii.md)) deschide acea hotărâre |

**Copil de grup** (`data-testid="sem-child"`, `data-task` = id-ul sarcinii, `data-sev`): pe un rând, de la stânga la dreapta: numele responsabilului (extras din detaliul „Responsabil: <nume>. Termen: …”, gol dacă detaliul nu are forma aceasta), starea cu litere mari („Întârziată” / EN „Overdue” când gravitatea e 3, altfel „În termen” / EN „Due soon”; roșie pentru 3, de avertizare pentru 2), termenul „Termen: <data>” (EN „Due: <date>”; data e scrisă mereu cu luna în română, de exemplu „9 iulie 2026, 17:00”; ora lipsește dacă e miezul nopții), linkul „Rezolvă în Logistică” (EN „Resolve in Logistics”) către pagina sarcinii (`/consola/logistica`).

#### 3.2.4 Panoul lateral

| Element | RO | EN | data-testid |
|---|---|---|---|
| Titlu | „Inteligență operațională” (`aria-label` la fel) | „Operational intelligence” | nu |
| Subtitlu | „Pe scurt” | „In short” | nu |
| Textul rezumatului (3 propoziții, vezi 5.7) | text calculat sau rescris | tradus după glosar | `rezumat` |
| Nota de rezervă (doar când modelul a fost cerut și nu a putut fi folosit; `role="note"`) | una din cele patru note din 6.1 | cele patru variante EN | `rezumat-note` |
| Titlu `h2` | „Azi, în cifre” | „Today, in numbers” | nu |
| Patru cărți mici, în ordine | „Bilete vândute” (`cifra-bilete`), „Întrebări primite” (`cifra-intrebari`), „Oferte acceptate” (`cifra-oferte`), „Clipuri citite” (`cifra-clipuri`) | „Tickets sold”, „Questions received”, „Offers accepted”, „Clips read” | valoarea e în elementul cu testid-ul din paranteză |
| Notă de subsol | „Numărate din jurnalul de azi, nu estimate. Datele sunt de test.” | „Counted from the log of today, not estimated. The data is test data.” | nu |

#### 3.2.5 Stări

| Stare | Ce se vede |
|---|---|
| Încărcare | schelet de pagină sub antet (`PageSkeleton`: blocuri gri în locul cifrelor și al listei) |
| Gol | cele patru cifre arată 0; panoul „Semnale” arată „Azi nu arde nimic.”; rezumatul e „Azi nu arde nimic. Nicio contradicție, niciun caz deschis și nicio sarcină întârziată. Poți lucra la ce ai planificat.” (EN „Nothing is burning today. No contradiction, no open case and no overdue task. You can work on what you planned.”); cele patru cărți mici arată numărătorile zilei (pot fi 0) |
| Eroare | nu există ecran propriu: o eroare la citirea magaziei ajunge la pagina de eroare a cadrului ([03 Cadru, limbă, tur](03-cadru-limba-tur.md)); o eroare a modelului NU e o eroare de pagină (vezi nota de rezervă) |
| Telefon (< 768 px) | meniul lateral se reduce la rândul cu sigla; apare bara de jos cu patru file („Ce arde azi” marcată); cifrele pe 2 coloane; rândurile se așază vertical (tip, text, buton); panoul lateral stă sub listă; pagina nu are scroll orizontal |
| Fără drept | 403 text simplu din poartă pentru alte roluri; 404 dacă sesiunea ajunge la pagină fără drept de „harta” |
| Eveniment pregătit activ | cardul „Pagina asta arată doar evenimentul de demo” (vezi 3.0) |
| Limba engleză | titlurile și detaliile semnalelor, rezumatul, etichetele și notele sunt traduse; numele proprii (artiști, documente, campanii, oameni, chei de regulă) rămân neschimbate |

### 3.3 `/consola/creierul`: „Creierul”

Scop: căutare într-un index legat al lucrurilor pe care le știe aplicația și drum spre exportul Obsidian. Toată pagina (inclusiv antetul) se desenează după calcul; până atunci se vede schelet. `data-testid="creierul"` e containerul întregii pagini.

| # | Element | RO | EN | Poziție | Acțiune | data-testid |
|---|---|---|---|---|---|---|
| 1 | Antet, titlu `h1` | „Creierul” | „The brain” | sus | nu | nu |
| 2 | Antet, prima frază (din subtitlu) | „Tot ce știe aplicația, legat într-un singur loc: oameni, posturi, locuri, firme, contracte, stoc.” | „Everything the app knows, linked in one place: people, posts, places, firms, contracts, stock.” | sub titlu | nu | nu |
| 3 | Rând pliat sub prima frază | „Despre această pagină” (EN „About this page”) cu două paragrafe: „Caută un nume, un loc, o firmă sau un contract și vezi cu ce e legat.” (EN „Search for a name, a place, a firm or a contract and see what it is linked to.”) și „Date de demo, inventate. Același index îl folosește QM ca să știe cui să trimită fiecare comandă. Datele personale ale oamenilor (nașterea, contractul de muncă, telefonul, e-mailul) și plata se văd doar în sesiunea proprietarului, la fel în exportul pentru Obsidian.” (EN „Demo data, invented. QM uses the same index to know whom to send each order to. The personal data of people (birth, employment contract, phone, e-mail) and pay show only in the session of the owner, and the same goes for the Obsidian export.”) | sub prima frază | se deschide/se închide | nu |
| 4 | Buton fantomă în dreapta antetului | „Descarcă pentru Obsidian (zip)” | „Download for Obsidian (zip)” | dreapta antetului | deschide `/consola/creierul/export` (descărcare) | nu |
| 5 | Rândul de patru cifre | cele patru tipuri cu cei mai mulți membri, în ordinea descrescătoare a numărului (la egalitate, ordinea din 5.9); eticheta e numele tipului la plural, cu litere mici (de exemplu „oameni”, „posturi”, „echipe”, „facturi”), valoarea e numărul formatat după limbă | „people”, „posts”, „teams”, „invoices” | sub antet | nu | nu |
| 6 | Panoul de căutare, formular `GET` către `/consola/creierul` | câmp de căutare (`type=search`, `name=q`, valoarea curentă a lui `q`), substituent „Caută: nume, loc, firmă, contract” (EN „Search: name, place, firm, contract”), `aria-label` „Caută în creier” (EN „Search the brain”), lățime flexibilă (minim 14 rem); buton „Caută” (EN „Search”, trimite formularul) | | primul panou | Enter sau butonul trimite; `q` apare în adresă | `creierul-q` pe câmp |
| 7 | Linia de numărători în panou | insigna de avertizare „Date de demo” (EN „Demo data”), apoi „În index:” (EN „In the index:”) și, pentru fiecare tip cu cel puțin un nod, „<tip plural> <număr>” despărțite prin „ · ”, în ordinea din 5.9 | | în panou | nu | `creierul-counts` |
| 8 | Indiciu (doar când `q` lipsește sau e gol) | „Scrie un nume mai sus ca să vezi legăturile lui. De exemplu: un bar, o firmă de pază sau numărul unui contract.” | „Type a name above to see its links. For example: a bar, a security firm or the number of a contract.” | în panou | nu | nu |
| 9 | Fără rezultate (doar când `q` e nevid și nu s-a găsit nimic) | „Nu găsesc nimic pentru „<q>”.” | „Nothing found for "<q>".” | în panou | nu | nu |
| 10 | Un panou de rezultat pe nod găsit (cel mult 12) | vezi 3.3.1 | | sub panoul de căutare, în ordinea relevanței | | `creierul-hit` |

Numele plural al tipurilor (RO / EN): oameni / people, posturi / posts, departamente / departments, direcții / divisions, echipe / teams, ture / shifts, locuri / places, zone / zones, firme / firms, contracte / contracts, facturi / invoices, bugete / budgets, documente / documents, cazuri / cases, stocuri / stock items, transporturi / transports, furnizori / suppliers, artiști / acts. Numele singular (insigna din titlul unui rezultat), RO / EN: om / person, post / post, departament / department, direcție / division, echipă / team, tură / shift, loc / place, zonă / zone, firmă / firm, contract / contract, factură / invoice, buget / budget, document / document, caz / case, stoc / stock, transport / transport, furnizor / supplier, artist / act.

#### 3.3.1 Panoul unui rezultat

| Zonă | Conținut |
|---|---|
| Titlu | numele nodului, urmat de o insignă neutră cu numele singular al tipului (de exemplu „Lumini” + „departament”) |
| Subtitlu | faptele nodului, fiecare ca „<eticheta câmpului>: <valoarea>”, despărțite prin „ · ”; regulile de etichetă și de valoare sunt în 5.10. Faptele-geamăn cu sufixul `_dosar` a căror valoare e identică cu a faptului simplu nu se mai repetă |
| Paragraf „personal” (doar pentru proprietar și doar dacă nodul are parte personală; `data-testid="creierul-personal"`) | insigna de avertizare „date personale, demo” (EN „personal data, demo”), apoi „<etichetă>: <valoare>” despărțite prin „ · ” pentru fiecare câmp al părții personale |
| Tabel fără chenar, antet „Legătură” / „Cu” (EN „Link” / „With”) | mai întâi cel mult 12 legături ieșite: coloana 1 numele relației (text mic), coloana 2 numele nodului țintă; apoi cel mult 12 legături intrate: coloana 1 numele nodului care arată spre acesta, coloana 2 „<relația> (spre <numele acestui nod>)” (EN „<relation> (towards <name>)”). Relațiile se traduc în engleză după glosarul din 5.10 |

#### 3.3.2 Stări

| Stare | Ce se vede |
|---|---|
| Încărcare | schelet de pagină |
| Gol (fără `q`) | panoul de căutare cu indiciul; rândul de cifre și linia de numărători |
| `q` de un singur caracter | tratat ca „fără rezultate”: apare „Nu găsesc nimic pentru „x”.” (căutarea cere cel puțin 2 caractere după tăiere) |
| Fără rezultate | rândul 9 din tabelul 3.3 |
| Eroare | nu există ecran propriu; eroarea ajunge la pagina de eroare a cadrului |
| Telefon (< 768 px) | cele patru carduri se așază pe mai multe rânduri; tabelele de legături se citesc ca liste de rânduri pe două linii; câmpul de căutare și butonul pot trece pe linii separate dacă nu încap |
| Fără drept | 403 din poartă pentru alt rol decât proprietar și organizator (inclusiv „post”); 404 dacă sesiunea ajunge la pagină fără drept |
| Eveniment pregătit activ | cardul „Pagina asta arată doar evenimentul de demo” |
| Limba engleză | etichetele câmpurilor, numele tipurilor, relațiile și valorile din catalog apar în engleză; numele proprii și indexul propriu-zis rămân în română (vezi 5.10) |

### 3.4 `/consola/creierul/export`: descărcarea zip

Nu e ecran: o rută `GET` care întoarce un fișier. Se deschide din butonul „Descarcă pentru Obsidian (zip)”. Răspuns de succes: 200, `content-type: application/zip`, `content-disposition: attachment; filename="scena-creierul-demo.zip"`, `cache-control: no-store`. Fără drept: 403, text simplu „Neautorizat.”. Detaliile conținutului sunt în 5.11 și 5.12.

## 4. Date

Modulul nu are colecții proprii și nu scrie nimic. Citește colecții din [../04-date.md](../04-date.md) (magazia, [02 Magazia de date](02-magazie-date.md)).

### 4.1 Ce citește „Ce arde azi”

| Colecție / sursă | Folosită de | Câmpuri contează |
|---|---|---|
| documente și reguli juridice (`documents`, `rules`) | semnalele „Contradicție…” și „Reguli de confirmat…” | pentru reguli: cheia (`key`), valoarea, documentul, valabilitatea (de la/până la), `confirmed_by` (gol = neconfirmată); pentru documente: numele și `dataset` („inventat”, „real”, „lansare”) |
| cazuri de suport (`cases`) | „Caz de suport deschis…” | `status` (doar „open”), `reason` („conflict”, „no_rule”, altul), `question` |
| clipuri și campanii (`clips`, `campaigns`) | „<n> clip(uri) așteaptă moderarea” | clip: `moderation` (doar „flagged”), `campaign_id`; campanie: `title` |
| încercări anti-fraudă (`attempts`) și starea lansării (`launch`) | „Lansare în desfășurare…” și „Rețea de …” | încercare: `decision` („trece” sau altceva), `cleared`, `scored_at`, e-mail, dispozitiv, card; lansare: `active`, `started_at` |
| sarcini (`tasks`) | „Sarcină întârziată / în următoarele 3 zile” și grupuri | `status` („de_facut”), `due_at`, `title`, `owner`, `work_point_id`, `source.slot_id` |
| intervale de program (`slots`), jurnal (`journal`), anunțuri trimise | „Program mutat: …” | evenimente de tip `slot.moved` (date: `act`, `from`, `to`) și `support.notice` (date: `fans`) |
| rapoarte ale artiștilor (`reports`) și sarcini de echipă (`team_tasks`) | „<artist> nu mai poate ajunge / întârzie …” și „Incident în lucru: …” | raport: `status` („nou”, „in_lucru”, „rezolvat”), `kind` („anulare”, „intarziere”), `minutes`, `act_name`, `slot_id`; sarcină de echipă: `report_id`, `status` („gata”) |
| pregătiri de lansare (`drafts`) | „Lansarea „<eveniment>” nu e pregătită” | `status` („pregatit”), `event`, `id` (cu prefixul „launch:”) și lista de verificare a lansării |
| produse, oferte, fani | „<n> articole au stoc și nicio ofertă acceptată” | articole cu stoc > 0 și nicio ofertă acceptată pentru același gol/beneficiu/sku |
| starea Event Control (`control`, cheia `state`, câmpul `handled`) și registrul deciziilor (`decisions`) | gruparea sarcinilor | fiecare intrare `handled`: `decision_id`, `work_point_id`, `task_ids`; decizie: `what` |
| jurnal | numărătorile zilei | evenimente `ticket.issued`, `support.asked`, `offer.accepted`, `clip.snapshot` (cu `at` și `subject`) |

Dacă o colecție e goală, sursa corespunzătoare nu produce niciun semnal (un magazin complet gol nu produce niciunul).

### 4.2 Forma unui semnal (calculat, niciodată păstrat)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | stabil pentru aceeași cauză; unic în listă | „juridic:conflict:age:<id regulă 1>+<id regulă 2>” |
| `source` | una din 7 valori: juridic, suport, clipuri, recomandari, antifrauda, logistica, lansare | da | de unde vine | „juridic” |
| `severity` | număr 1, 2 sau 3 | da | 3 = cel mai urgent | 3 |
| `title` | text | da | ce se vede ca titlu | „Contradicție la „age”” |
| `detail` | text | da | ce se vede ca detaliu | „16 în Regulamentul Festivalului Marea Albastră 2027 și 18 în Regulamentul campaniei Valul de Vară” |
| `due_at` | zi (`AAAA-LL-ZZ`) sau oră locală (`AAAA-LL-ZZTHH:MM`) sau gol | da (poate fi gol) | termenul, dacă are unul | „2026-11-25T10:00” |
| `href` | cale din aplicație | da | pagina care rezolvă | „/consola/juridic” |
| `pinned` | adevărat sau lipsă | nu | vine înaintea oricărui alt semnal de aceeași gravitate (un artist așteaptă un răspuns) | adevărat |
| `work_point_id` | text | nu | locul de pe hartă la care se referă | „sector-1” |
| `rule_key` | text | nu | cheia regulii contrazise, ca pagina să o numească pe înțelesul omului | „checkin.fee” |

### 4.3 Forma unui rând de grup (calculat)

| Câmp | Sens | Exemplu |
|---|---|---|
| `kind` | „group” | „group” |
| `id` | „decizie:<id hotărâre>” | „decizie:decision:7” |
| `decision_id` | hotărârea care a creat sarcinile | „decision:7” |
| `what` | ce a răspuns hotărârea (titlul problemei, în română; gol dacă înregistrarea lipsește) | „Zona Beach, Please! Stage: incident raportat din teren” |
| `title` | titlul comun al sarcinilor (din sarcina primului copil; dacă sarcina lipsește, titlul semnalului) | „Mergi la Zona Beach, Please! Stage și ajută la degajarea fluxului” |
| `severity` | cea mai mare gravitate dintre copii | 3 |
| `late` | câți copii au gravitatea 3 (adică sunt peste termen) | 2 |
| `href` | „/consola/decizii?punct=<loc>” (loc codificat pentru adresă) | „/consola/decizii?punct=sector-1” |
| `work_point_id` | locul hotărârii | „sector-1” |
| `children` | semnalele-sarcină, în ordinea listei | 5 semnale |

Rândul simplu are `kind` „single” și un singur `signal`.

### 4.4 Numărătorile zilei

| Câmp | Sens |
|---|---|
| `tickets_sold` | bilete emise azi |
| `questions` | întrebări puse în „Biletul meu” azi |
| `offers_accepted` | oferte acceptate de un fan azi |
| `clips_read` | clipuri diferite citite azi (un clip citit de două ori se numără o dată) |

### 4.5 Indexul „Creierul” (calculat la cerere)

Nod:

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text „<tip>:<identificator>” | da | cheia nodului | „department:dep-32” |
| `type` | una din 18 valori (5.9) | da | | „department” |
| `name` | text | da | numele afișat și căutat | „Lumini” |
| `aliases` | listă de texte | da (poate fi goală) | alte cuvinte pentru același lucru (un cod, un număr, un titlu) | „32”, „departamentul 32” |
| `facts` | dicționar nume → text sau număr | da | faptele scurte ale nodului, plus câmpurile din catalogul dosarului | „code”: „32” |
| `links` | listă de (relație, id țintă) | da | legăturile ieșite; rămân doar cele a căror țintă există | „în direcția” → „direction:dir-3” |
| `pay` | (tarif pe oră, total) ca text | nu | doar pentru persoane care au linie de salarizare; nu se arată pe pagină, doar în exportul proprietarului | „120,00 lei”, „5.400,00 lei” |
| `personal` | dicționar nume → text | nu | partea personală (5.8) | „date_of_birth”: „18 octombrie 1971” |

Indexul are și: harta legăturilor intrate (pentru fiecare nod, cine arată spre el, cu relația) și numărul de noduri pe tip.

### 4.6 Datele demo exacte

Ceasul de referință al testelor: `2026-11-26T12:00:00Z` (în rest „NOW”). Magazinul „de demo” (cel care pornește aplicația) și magazinul „de control” al testelor au aceleași numere pentru Creierul.

#### 4.6.1 Ziua de demo, ora 2026-11-26 12:00 UTC: cele 6 semnale ale magaziei de demo, în ordinea listei

| # | Gravitate | Sursă | Titlu | Detaliu | `href` |
|---|---|---|---|---|---|
| 1 | 3 | juridic | Contradicție la „age” | „16 în Regulamentul Festivalului Marea Albastră 2027 și 18 în Regulamentul campaniei Valul de Vară” | /consola/juridic |
| 2 | 3 | juridic | Contradicție la „checkin.fee” | „75 RON în Regulamentul Festivalului Marea Albastră 2027 și 50 RON în Regulamentul campaniei Valul de Vară” | /consola/juridic |
| 3 | 3 | juridic | Contradicție la „personalize.deadline” | „2027-06-12 în Regulamentul Festivalului Marea Albastră 2027 și 2027-05-28 în Regulamentul campaniei Valul de Vară” | /consola/juridic |
| 4 | 3 | juridic | Contradicție la „refund.deadline” | „14 zile în Regulamentul Festivalului Marea Albastră 2027 și 30 zile în Regulamentul campaniei Valul de Vară” | /consola/juridic |
| 5 | 2 | clipuri | 1 clip așteaptă moderarea | „Campania „Beach, Please! 2027 · Clipuri”: clipurile marcate nu intră în clasament până nu le verifică un om.” | /consola/clipuri?c=campaign%3Abeach-please-2027-clipuri |
| 6 | 1 | recomandari | 9 articole au stoc și nicio ofertă acceptată | „Autocar din Cluj, Autocar din Iași, Autocar din Timișoara și altele.” | /consola/recomandari |

Ordinea celor patru contradicții e alfabetică după titlu (regula de ordonare e în CON-08). Toate au `due_at` gol. Contradicțiile au `rule_key` egal cu cheia („age”, „checkin.fee”, „personalize.deadline”, „refund.deadline”).

Cifrele derivate pentru această zi: total 6; urgente 4; pe sursă: juridic 4, suport 0, clipuri 1, recomandări 1, anti-fraudă 0, logistică 0, lansare 0; prima sursă juridic; sursa cu cele mai multe juridic, 4. Rânduri: 6 (probleme), 0 sarcini de oameni, 0 grupuri; pe gravități: 3 → 4, 2 → 1, 1 → 1. Rezumatul: „Azi sunt 6 semnale, iar 4 sunt urgente. Cele mai multe vin de la Juridic: 4 semnale. Începe cu Juridic, fiindcă acolo e cel mai grav.” Numărătorile zilei în magazia de demo: bilete 0, întrebări 0, oferte 0, clipuri citite 74 (toate clipurile din demo au fost citite o dată în ziua aceea).

#### 4.6.2 Magazine mici folosite de teste (date exacte)

**Magazin gol:** niciun semnal; numărători 0, 0, 0, 0.

**Document nou ingerit** (nume „Document nou”, set „inventat”, textul: „Taxa de check-in este de 20 RON.” și „Cererea de rambursare se depune în termen de 14 zile.”): două reguli neconfirmate; semnalul „Reguli de confirmat în „Document nou”” (gravitate 1) cu detaliul care conține „2 reguli”.

**Suport:** două întrebări puse pe biletul cumpărătorului ioana.vasilescu@example.test: „Pot transfera biletul altcuiva?” (caz cu motivul „no_rule”) și „Ce fac dacă rambursarea durează mai mult?” (caz cu motivul „conflict”). Semnale: unul de gravitate 2 și unul de gravitate 3; cel de 3 are detaliul „Regulile se contrazic, deci răspunsul nu poate fi dat din regulament. Îl hotărăște un om.”; toate duc la /consola/suport. După închiderea cazurilor, niciun semnal de suport.

**Clipuri:** campania „Beach, Please! 2027 · Clipuri” (id „campaign:beach-please-2027-clipuri”) are 1 clip marcat; după marcarea încă unui clip: titlul „2 clipuri așteaptă moderarea” și `href` „/consola/clipuri?c=campaign%3Abeach-please-2027-clipuri”; după ce toate clipurile primesc `moderation` „cleared”, niciun semnal.

**Anti-fraudă, încercări oprite:** o încercare cu e-mail oprit@example.test, dispozitiv „x”, card „fp-12345678”, cantitate 6, `decision` „verificare”, scor 55, `scored_at` = NOW, nedeblocată. Fără lansare activă: niciun semnal. Lansarea pornită cu un minut înainte de NOW: semnalul „Lansare în desfășurare: 1 încercare oprită”, gravitate 2, `href` /consola/anti-frauda. După ce încercarea devine `cleared`, niciun semnal.

**Anti-fraudă, rețele:** trei încercări cu e-mailurile a@example.test, b@example.test, c@example.test, același dispozitiv „dev-comun-123456”: semnalul „Rețea de 3 conturi legate între ele”, gravitate 2, `href` /consola/anti-frauda.

**Logistică, sarcini** (NOW 2026-11-26T12:00): t1 termen 2026-11-25T10:00 („Sarcina t1”, „de_facut”); t2 2026-11-28T12:00; t3 2026-11-29T12:00; t4 2026-12-30T00:00; t5 2026-11-20T00:00 cu `status` „facut”. Semnale de logistică, în ordine: (3, 2026-11-25T10:00) „Sarcină întârziată: Sarcina t1”; (2, 2026-11-28T12:00) „Sarcină în următoarele 3 zile: Sarcina t2”; (2, 2026-11-29T12:00) pentru t3. t4 (prea departe) și t5 (făcută) nu apar. Detaliul unei sarcini are forma „Responsabil: <responsabil>. Termen: <data>.”; `href` /consola/logistica.

**Logistică, ordinea:** sarcinile b (2026-11-20T00:00) și a (2026-11-24T00:00), ambele întârziate, plus cele 4 contradicții: gravitatea 3 în ordinea termenelor: 2026-11-20T00:00, 2026-11-24T00:00, apoi patru fără termen, ordonate după titlu în ordine alfabetică românească.

**Logistică, program mutat:** programul de test are intervalele (id, început, sfârșit, scenă, act): slot:a1 2027-07-07T20:00 la 21:30 Scenă 1 „Formația Ceasul Verde”; slot:a2 2027-07-08T20:00 la 21:30 Scenă 1 „Trupa Nisipul Cântă”; slot:a3 2027-07-08T22:00 la 23:30 Scenă 1 „Duo Fictiv Valurile”; slot:b1 2027-07-08T21:00 la 22:30 Scenă 2 „Colectivul Umbrela Roșie”; slot:a4 2027-07-09T20:00 la 21:30 Scenă 1 „Orchestra Pietrelor Vii”. Doi cumpărători au bilet de o zi pentru 8 iulie. Mutarea slot:a2 la 2027-07-08T20:30 (în NOW) produce semnalul de gravitate 1 „Program mutat: Trupa Nisipul Cântă”, detaliu „De la 8 iulie, 20:00 la 8 iulie, 20:30. 2 fani anunțați.”, `href` /consola/suport. La NOW plus 25 de ore semnalul nu mai există.

**Lansare:** o pregătire pentru „Festivalul de Test 2027” cu reguli neconfirmate: semnalul „Lansarea „Festivalul de Test 2027” nu e pregătită”, gravitate 1, `href` `/consola/lansare?cod=<id fără prefixul „launch:”>`, detaliul conține „reguli de confirmat”; regulile acelei lansări NU se mai numără și ca „Reguli de confirmat” la Juridic.

**Recomandări:** în magazia de demo: un singur semnal „9 articole au stoc și nicio ofertă acceptată”, gravitate 1, `href` /consola/recomandari.

**Anunț de artist:** raportul „anulare” al actului „Trupa Nisipul Cântă” (motiv „transport”) la NOW: semnalul din vârful listei, `id` „incident:<id raport>”, gravitate 3, sursă logistică, titlu „Trupa Nisipul Cântă nu mai poate ajunge”, `href` „/consola/incident/<id raport>”, `pinned`.

**Grupul de sarcini ale unei hotărâri** (NOW 2026-07-09T18:00:00Z): cinci sarcini „task:control-sarcina-1” … „task:control-sarcina-5”, toate cu titlul „Mergi la Zona Beach, Please! Stage și ajută la degajarea fluxului”, responsabili „Agent securitate, Persoana 1” … „Persoana 5”, `work_point_id` „sector-1”, `status` „de_facut”; primele două (în varianta cu 2 întârziate) au termenul 2026-07-09T17:00, celelalte 2026-07-09T19:00; o sarcină separată „task:alone” („Verifică gardurile”, „Producție”, 2026-07-10T09:00); hotărârea „decision:7” cu `what` „Zona Beach, Please! Stage: incident raportat din teren”; în starea Event Control o intrare tratată cu cheia „raport_incident:sector-1”, `kind` „raport_incident”, `work_point_id` „sector-1”, acțiunea „trimite_echipa”, `decision_id` „decision:7”, `by_post_id` „post:x”, `at` = NOW, `resolved_at` gol, `task_ids` cele cinci. Rezultat: 2 rânduri (un grup cu 5 copii, gravitatea 3, 2 întârziate; plus „task:alone” rând simplu); copiii au gravitățile 2, 2, 2, 3, 3; `href` al grupului „/consola/decizii?punct=sector-1”; cifrele: probleme 2, sarcini 6, grupuri 1, pe gravități 1 → 0, 2 → 1, 3 → 1; rezumatul începe cu „Azi sunt 2 semnale”. Varianta cu o singură sarcină în decizie: toate rândurile sunt simple, în ordinea semnalelor.

**Numărători pe zile** (magazinul complet de integrare): în ziua semnalelor, `clips_read` = numărul tuturor clipurilor, `questions` = 0. În 2026-11-27 12:00 UTC: doi cumpărători noi (nou.cumparator@example.test, alt.cumparator@example.test) cumpără, ioana.vasilescu@example.test întreabă „Pot face upgrade la bilet?”, o ofertă de beneficiu e acceptată, trei clipuri sunt citite: `{bilete 2, întrebări 1, oferte 1, clipuri 3}`; pentru ziua dinainte rezultatul rămâne cel inițial; pentru 2026-11-27 00:00 UTC (înainte de acțiuni) toate sunt 0.

#### 4.6.3 Indexul Creierului în magazia de demo

Numărul de noduri pe tip: oameni 959, posturi 959, departamente 84, direcții 12, echipe 168, ture 4, locuri 48, zone 13, firme 15, contracte 51, facturi 150, bugete 26, documente 3, cazuri 0, stoc 133, transporturi 6, furnizori 4, artiști (acte) 134; total 2769 de noduri. Numărul de persoane e egal cu numărul de posturi. Cele patru cifre de sus ale paginii: oameni 959, posturi 959, echipe 168, facturi 150.

Exemple de căutare (primele rezultate, în ordine):
- „Lumini”: departament „Lumini” (id `department:dep-32`, potrivire exactă a numelui), firma „Lumini Demo Alfa SRL” (nume care începe cu textul), „Buget Lumini”, apoi posturi „Designer lumini” (6) și „Operator lumini”.
- „Paula”: persoane, ordonate alfabetic: Paula Bălăbănel (`person:31a.3`), Paula Ciripescu, Paula Clopoțelu, Paula Dumbrăvescu, Paula Fâlfâitoru, Paula Fulgerean, Paula Ghiocelu, Paula Gogoșaru, Paula Harnicescu, Paula Ițișoru, Paula Licuricescu, Paula Mărgeleanu (12 rezultate, limita paginii).
- „Beach”: locul „Beach, Please! Stage” (`place:scena-1`), „Zona Beach, Please! Stage” (`place:sector-1`), apoi persoane și posturi ale căror fapte conțin textul.
- „contract”: contractele `contract:ctr-001` … `contract:ctr-012` (nume „Contract ctr-001” etc.).

Exemplu de nod persoană (cu partea personală): `person:DG`, nume „Ilinca Pufulescu”, fapte: post „Director general”, post_id „DG”, post_title „Director general”, department_id „Direcție generală”, direction_id „Conducere și coordonare”, work_point_id „Comandă”, shift „Birou, 09:00 până la 18:00”, employer „Organizator”; legătură „ocupă postul” → `post:DG`; plată: tarif „120,00 lei”, total „5.400,00 lei”; parte personală: manager „nu are, e postul de la vârf”, date_of_birth „18 octombrie 1971”, employment_type „normă întreagă”, hire_date „22 noiembrie 2019”, contract_number „CIM-2019-00546”, contract_signed_at „19 noiembrie 2019”, contract_start „22 noiembrie 2019”, contract_end „fără dată de sfârșit, pe durată nedeterminată”, pay_basis „120,00 lei pe oră, tariful de demo al nivelului Direcție generală, 9 ore pe zi”, work_phone „tel. demo 0976”, work_email „ilinca.pufulescu@scena-demo.example.test”, firm_contract_number „nu lucrează prin firmă”, firm_contract_signed_at „nu lucrează prin firmă”, plus câmpurile din linia de salarizare (post_id „DG”, title, level „Direcție generală”, department, employer, shift, days „5 zile”, hours „45 ore”, rate „120,00 lei”, total „5.400,00 lei”).

Exemplu de contract: `contract:ctr-001`, nume „Contract ctr-001”, aliasuri „ctr-001” și „Stewarzi și crowd control în sectoare”, fapte: subject „Stewarzi și crowd control în sectoare”, status „În derulare”, start „2026-05-01”, end „2026-12-20”, value „880.000,00 lei”, kind „prestari”, firm_id „Paza Demo Unu SRL”, kind_dosar „prestări”, number „CTR-2026-001”, signed_at „2 aprilie 2026”, org_signatory_name „Corina Gogoșaru”, org_signatory_role „Director siguranță operațională”, firm_signatory_name „Sânziana Hățișanu”, firm_signatory_role „Coordonator contract” (și celelalte câmpuri din 4.6.5). Legături: „cu firma” → `firm:firma-01`, „pentru departamentul” → `department:dep-47`, „la locul” → `place:sector-1`, „răspunde” → `post:47a.1`, „semnat pentru organizator de” → o persoană. Contractul `contract:ctr-033` are `number` „CTR-2026-033” și `signed_at` care conține „aprilie 2026”.

Etichete de nivel (`LEVEL`) și ture, folosite în fapte: niveluri „Direcție generală”, „Director de direcție”, „Șef de departament”, „Șef de echipă”, „Execuție”; ture „A” („Tura A, 07:00 până la 15:00”), „B” („Tura B, 15:00 până la 23:00”), „C” („Tura C, 23:00 până la 07:00”), „birou” („Birou, 09:00 până la 18:00”). Tipuri de firmă: „Pază”, „Curățenie și sanitar”, „Catering”, „Tehnic”, „Medical”, „Transport”. Stări de contract: „Ciornă”, „Semnat”, „În derulare”, „Încheiat”. Tarife demo pe oră: Direcție generală 120,00 lei, Director de direcție 95,00 lei, Șef de departament 70,00 lei, Șef de echipă 45,00 lei, Execuție 30,00 lei; tura C primește un spor de noapte de 25%; plata e „ciornă de demo, nu este stat de plată”; banii se scriu „1.350,00 lei” (punct la mii, virgulă la zecimale, două zecimale, sufixul „ lei”).

#### 4.6.4 Directoare ale exportului (nume exacte)

| Tip | Dosar în zip |
|---|---|
| person | Oameni |
| post | Posturi |
| department | Departamente |
| direction | Directii (fără diacritice) |
| team | Echipe |
| shift | Ture |
| place | Locuri |
| zone | Zone |
| firm | Firme |
| contract | Contracte |
| invoice | Facturi |
| budget | Bugete |
| document | Documente |
| case | Cazuri |
| stock | Stoc |
| transport | Transporturi |
| supplier | Furnizori |
| act | Acte |

Exemple de nume de fișier: `Posturi/director-general-post-dg.md`, `Oameni/ilinca-pufulescu-person-dg.md`, `Directii/conducere-si-coordonare-ection-dir-1.md`, `Departamente/directie-generala-tment-dep-01.md`, `Locuri/comanda-lace-central.md`, `Ture/tura-birou-shift-birou.md`, plus `LEGENDA.md` în rădăcină. Numărul de fișiere pentru demo: 2769 de note plus legenda = 2770. Dimensiunea zip-ului: aproximativ 3,3 MB pentru organizator și 4,7 MB pentru proprietar (ordinul de mărime, nu o cerință).

#### 4.6.5 Catalogul de câmpuri al Creierului (RO / EN, clasa, exemplu)

Fiecare nod de tip persoană, post, departament, echipă, direcție, firmă, contract, factură, buget, document, caz sau transport primește, pe lângă faptele lui scurte, câmpurile din catalogul dosarului ([12 Oameni](12-oameni.md), [10 QM](10-qm.md): QM răspunde din același catalog). Eticheta unui câmp e cea de mai jos, în română sau engleză după limba aleasă. Clasa spune cine are voie să vadă câmpul în QM; în Creierul contează doar dacă câmpul merge în partea „personală” (coloana „Merge în”).

**Persoană** (substantiv „persoana” / „person”): 

| Cheie | RO | EN | Clasă | Merge în | Exemplu |
|---|---|---|---|---|---|
| post_id | codul postului | post code | publică | fapte | 1a.1.1.1 |
| post_title | postul | post | publică | fapte | Consilier executiv |
| department_id | departamentul | department | publică | fapte | Direcție generală |
| direction_id | direcția | direction | publică | fapte | Conducere și coordonare |
| work_point_id | locul de muncă | workplace | publică | fapte | Comandă |
| shift | tura | shift | publică | fapte | Birou, 09:00 până la 18:00 |
| employer | angajatorul | employer | publică | fapte | Organizator |
| manager | șeful direct | direct manager | muncă | personal | Teodora Fulgerean, Șef de cabinet |
| date_of_birth | data nașterii | date of birth | personală | personal | 17 aprilie 2000 |
| employment_type | tipul de angajare | employment type | muncă | personal | sezonier |
| hire_date | data angajării | hire date | muncă | personal | 29 octombrie 2026 |
| contract_number | numărul contractului de muncă | employment contract number | contract | personal | CIM-2026-00002 |
| contract_signed_at | data semnării contractului de muncă | employment contract signing date | contract | personal | 23 octombrie 2026 |
| contract_start | începutul contractului | contract start | contract | personal | 29 octombrie 2026 |
| contract_end | sfârșitul contractului | contract end | contract | personal | 8 decembrie 2026 |
| pay_basis | baza de plată | pay basis | plată | personal | 30,00 lei pe oră, tariful de demo al nivelului Execuție, 9 ore pe zi |
| work_phone | telefonul de serviciu | work phone | muncă | personal | tel. demo 0102 |
| work_email | e-mailul de serviciu | work e-mail | muncă | personal | bogdan.mamaligescu@scena-demo.example.test |
| firm_contract_number | numărul contractului firmei | firm contract number | contract | personal | nu lucrează prin firmă |
| firm_contract_signed_at | data semnării contractului firmei | firm contract signing date | contract | personal | nu lucrează prin firmă |

**Linia de salarizare** (substantiv „linia de salarizare” / „payroll line”; se pune pe nodul persoanei, toate câmpurile merg în „personal”): post_id „codul postului din salarizare” / „payroll post code”; title „postul din salarizare” / „payroll post”; level „nivelul din salarizare” / „payroll level”; department „departamentul din salarizare” / „payroll department”; employer „angajatorul din salarizare” / „payroll employer”; shift „tura din salarizare” / „payroll shift”; days „zilele plătite” / „paid days” (exemplu „5 zile”); hours „orele plătite” / „paid hours” („45 ore”); rate „tariful pe oră” / „hourly rate” („30,00 lei”); total „totalul de plată” / „total pay” („1.350,00 lei”).

**Post** („postul” / „post”), toate publice, merg în fapte: id „codul postului” / „post code”; title „denumirea postului” / „post title”; boss_id „postul superior” / „boss post”; reports_to „raportează către” / „reports to”; direction_id „direcția postului” / „direction of the post”; department_id „departamentul postului” / „department of the post”; subdepartment_id „echipa postului” / „team of the post”; level „nivelul postului” / „post level”; work_point_id „punctul de lucru al postului” / „work point of the post”; responsibility „responsabilitatea postului” / „responsibility of the post”; reports_when „când raportează postul” / „when the post reports”; escalate_situation „situația de escaladat” / „situation to escalate”; escalate_to „cui escaladează postul” / „who the post escalates to”; holder „titularul postului” / „holder of the post”; substitute „înlocuitorul” / „substitute”; employer „angajatorul postului” / „employer of the post”; shift „tura postului” / „shift of the post”.

**Departament** („departamentul” / „department”): direction_id „direcția” / „direction”; code „codul departamentului” / „department code”; head_title „titlul șefului” / „title of the head”; reports_to „cui raportează departamentul” / „who the department reports to”; enabled „dacă e pornit” / „whether it is switched on”; head „șeful departamentului” / „head of the department”; headcount „numărul de angajați” / „headcount” (exemplu „7 posturi”); teams „numărul de echipe” / „number of teams” („2 echipe”); payroll_fund „fondul de salarii” / „payroll fund” (clasă plată; merge în personal; „12.600,00 lei pe 5 zile, ciornă de demo”).

**Echipă** („echipa” / „team”): department_id „departamentul echipei” / „department of the team”; lead_title „titlul șefului de echipă” / „title of the team lead”; post_a „primul post al echipei” / „first post of the team”; post_b „al doilea post al echipei” / „second post of the team”; deployment „unde e postată echipa” / „where the team is posted”; units „numărul de oameni din echipă” / „team size” („1 unitate”); escalates_when „când escaladează echipa” / „when the team escalates”; escalation_target „cui escaladează echipa” / „who the team escalates to”.

**Direcție** („direcția” / „direction”): nr „numărul direcției” / „direction number”; head_title „titlul directorului” / „title of the director”; mandate „mandatul direcției” / „mandate of the direction”; departments „numărul de departamente” / „number of departments”; headcount „numărul de angajați din direcție” / „headcount of the direction”.

**Firmă** („firma” / „firm”; clasă conturi): kind „tipul firmei” / „kind of firm”; cui „CUI-ul” / „tax number”; contact_name „persoana de contact” / „contact person”; contact_role „funcția persoanei de contact” / „role of the contact person”; contact_email „e-mailul firmei” / „firm e-mail” (merge în personal); contact_phone „telefonul firmei” / „firm phone” (merge în personal); department_id „departamentul care o administrează” / „managing department”; work_point_ids „locurile unde lucrează” / „places where it works”; contracts „numărul de contracte” / „number of contracts”; people „numărul de oameni” / „number of people”.

**Contract** („contractul” / „contract”; clasă conturi): firm_id „firma contractului” / „firm of the contract”; kind „felul contractului” / „kind of contract”; department_id „departamentul contractului” / „department of the contract”; subject „obiectul contractului” / „subject of the contract”; value „valoarea contractului” / „contract value”; start „începutul contractului comercial” / „start of the commercial contract”; end „sfârșitul contractului comercial” / „end of the commercial contract”; status „starea contractului” / „contract status”; owner_post_id „responsabilul contractului” / „contract owner”; work_point_id „locul contractului” / „place of the contract”; terms „termenele contractului” / „contract terms”; number „numărul contractului” / „contract number”; signed_at „data semnării” / „signing date”; org_signatory_name „cine a semnat pentru organizator” / „who signed for the organiser”; org_signatory_role „funcția semnatarului organizatorului” / „role of the organiser signatory”; firm_signatory_name „cine a semnat pentru firmă” / „who signed for the firm”; firm_signatory_role „funcția semnatarului firmei” / „role of the firm signatory”.

**Factură** („factura” / „invoice”; clasă conturi): contract_id „contractul facturii” / „contract of the invoice”; issued „data emiterii” / „issue date”; due „scadența” / „due date”; amount „suma facturii” / „invoice amount”; status „starea facturii” / „invoice status”; approval_department „aprobarea șefului de departament” / „department head approval”; approval_finance „aprobarea Financiar” / „finance approval”; paid_at „data plății” / „payment date”; number „numărul facturii” / „invoice number”; contract_number „numărul contractului facturii” / „contract number of the invoice”; department_id „departamentul facturii” / „department of the invoice”.

**Buget** („bugetul” / „budget”; clasă conturi): allocated „suma alocată” / „allocated amount”; committed „suma angajată” / „committed amount”; paid „suma plătită” / „paid amount”; left „suma rămasă” / „amount left”; over „dacă e depășit” / „whether it is over”.

**Document juridic** („documentul” / „document”; publice): text „textul documentului” / „text of the document” (în Creierul, primele caractere urmate de „…”); dataset „tipul de date al documentului” / „dataset of the document”; uploaded_at „data încărcării documentului” / „upload date of the document”.

**Caz de suport** („cazul de suport” / „support case”; publice): barcode „biletul cazului” / „ticket of the case”; question „întrebarea cazului” / „question of the case”; intent „subiectul cazului” / „topic of the case”; facts „faptele cazului” / „facts of the case”; status „starea cazului” / „status of the case”; reason „motivul escaladării” / „reason for escalation”; created_at „data deschiderii cazului” / „case opened”; closed_at „data închiderii cazului” / „case closed”. În demo nu există cazuri (0 noduri).

**Transport** („transportul” / „transport”; publice): from „de unde pleacă” / „where it leaves from”; departs_at „ora plecării” / „departure time” („7 iulie 2027, 22:45”); serves_slot_id „intervalul servit” / „slot served”; supplier_id „furnizorul transportului” / „transport supplier”; work_point_id „locul servit de transport” / „place served by the transport”.

Faptele scurte proprii ale indexului (cele care există înainte de catalog), cu numele lor RO / EN: nr „nr.” / „no.”; head „șef” / „head”; code „cod” / „code”; enabled „activ” / „enabled”; units „unități” / „units”; deployment „desfășurare” / „deployment”; lead „șef de echipă” / „team lead”; program „program” / „hours”; kind „fel” / „kind”; number „număr” / „number”; type „tip” / „type”; level „nivel” / „level”; shift „tură” / „shift”; employer „angajator” / „employer”; post „post” / „post”; cui „CUI (demo)” / „tax ID (demo)”; subject „obiect” / „subject”; status „stare” / „status”; start „început” / „start”; end „sfârșit” / „end”; value „valoare” / „value”; due „scadență” / „due”; amount „sumă” / „amount”; capacity „capacitate” / „capacity”; unit „unitate” / „unit”; departs „pleacă” / „departs”; from „de la” / „from”; day „zi” / „day”; stage „scenă” / „stage”; rate „tarif” / „rate”; total „total” / „total”.

#### 4.6.6 Rutele de subiect (dirijarea comenzilor)

| Ordine | Cuvinte care potrivesc subiectul | Departament (id) | Etichetă |
|---|---|---|---|
| 1 | cuvinte care încep cu „lumin”; „light”, „lights”, „lighting” | dep-32 | Lumini |
| 2 | cuvinte care încep cu „sunet”; „audio”, „sound”, „boxe” | dep-31 | Audio |
| 3 | „video”, „led”; cuvinte care încep cu „ecran”; „screen”, „screens” | dep-33 | Video |
| 4 | cuvinte care încep cu „aprovizion”, „stoc”, „restock”, „resupply”, „livr”; „marfa”, „supplies”, „supply” | dep-42 | Logistică |
| 5 | „paza”; cuvinte care încep cu „securit”; „security”, „guard”, „guards” | dep-46 | Securitate |
| 6 | „crowd”; cuvinte care încep cu „steward”; „fluxuri”, „coada”, „queue” | dep-47 | Crowd management |
| 7 | cuvinte care încep cu „medic”, „paramedic”, „ambulan”; „medical” | dep-49 | Medical |
| 8 | cuvinte care încep cu „curat” sau „clean” | dep-63 | Curățenie |
| 9 | cuvinte care încep cu „toalet”; „toilet”, „toilets”, „dusuri” | dep-64 | Toalete |
| 10 | „gunoi”, „deseuri”, „waste” | dep-65 | Deșeuri |
| 11 | cuvinte care încep cu „bar”, „bartend”; „barmani” | dep-60 | Baruri |

## 5. Reguli

### 5.1 Reguli numerotate

**CON-01. Redirecționarea de start.** O cerere către `/consola` trebuie să ducă la `/control`. Din adresă se păstrează numai `punct` și `dep`, și numai când valoarea e un singur text nevid; altfel se pierd. Nu trebuie să rămână nicio pagină proprie la `/consola`.

**CON-02. Cine poate deschide.** „Ce arde azi”, Creierul și exportul trebuie să fie deschise doar proprietarului și rolului „organizator”. Rolul „post” nu trebuie să poată deschide `/consola/creierul` (nici alte rute `/consola`). Pagina trebuie să-și verifice singură sesiunea (404 fără drept), iar ruta de export singură (403 „Neautorizat.”).

**CON-03. Nimic nu se stochează.** Semnalele, grupurile, numărătorile și rezumatul trebuie calculate la fiecare cerere din datele curente. Pagina „Ce arde azi” nu trebuie să scrie în magazie sau în jurnal; două calcule la același moment pe aceleași date trebuie să dea aceleași semnale, în aceeași ordine și cu aceleași id-uri. Singura excepție de memorie e păstrarea de 60 de secunde a rezumatului scris de model (CON-33).

**CON-04. Pagini dinamice.** Ambele pagini trebuie desenate la cerere (nu prerenderate), fiindcă datele se schimbă; încărcarea trebuie să arate un schelet.

**CON-05. Eveniment pregătit.** Cât timp un eveniment pregătit (nu cel de demo) e activ în sesiune, „Ce arde azi” și Creierul trebuie să arate cardul „Pagina asta arată doar evenimentul de demo” în loc de date ([05 Evenimente](05-evenimente.md)); nu trebuie să afișeze cifre de demo sub numele evenimentului pregătit.

**CON-06. Cele șapte surse.** Sursele sunt exact: juridic („Juridic”), suport („Suport”), clipuri („Clipuri”), recomandari („Recomandări”), antifrauda („Anti-fraudă”), logistica („Logistică”), lansare („Lansare”). Fiecare trebuie să aibă etichetă română și engleză (EN „Legal”, „Support”, „Clips”, „Recommendations”, „Anti-fraud”, „Logistics”, „Launch”). Un anunț al unui artist și o sarcină au sursa „logistica”.

**CON-07. Gravitatea.** Gravitatea e 1, 2 sau 3 (3 cel mai urgent); etichete: 3 „Urgent”, 2 „Important”, 1 „De urmărit” (EN „To watch”).

**CON-08. Ordinea listei.** Semnalele trebuie ordonate astfel: (1) gravitatea descrescător; (2) la aceeași gravitate, cele cu `pinned` primele; (3) apoi termenul cel mai apropiat (comparare de text pe forma `AAAA-LL-ZZ…`; cele fără termen la sfârșit); (4) apoi titlul în ordine alfabetică românească; (5) apoi `id`. Semnalele se adună în ordinea surselor din CON-10 și se sortează cu o sortare stabilă.

**CON-09. Ceasul semnalelor.** „Acum” al semnalelor de sarcini e ora serverului luată ca oră de perete UTC, fără fus orar, în forma `AAAA-LL-ZZTHH:MM` (primele 16 caractere ale momentului în ISO). „Peste 24 de ore” se măsoară în milisecunde reale.

**CON-10. Ordinea de adunare.** Se adună, în această ordine: contradicții, reguli de confirmat, cazuri de suport deschise, clipuri de moderat, încercări oprite la lansare, rețele de conturi, sarcini, pregătiri de lansare nepregătite, stoc fără oferte, program mutat, anunțuri ale artiștilor; apoi se sortează (CON-08).

**CON-11. Contradicții (juridic, gravitate 3).** Pentru fiecare conflict între reguli ale documentelor din setul „inventat” (documentele din setul „real” nu intră, fiindcă sunt un test de extragere, nu ceva de arătat pe scenă): `id` „juridic:conflict:<id conflict>”, titlu „Contradicție la „<cheie>””, detaliu = pentru fiecare regulă „<valoare> în <document>” unite prin „ și ”, `due_at` gol, `href` /consola/juridic, `rule_key` = cheia. Un conflict = două sau mai multe reguli cu aceeași cheie, valori diferite și valabilități care se suprapun; cheile care încep cu „other” nu intră niciodată ([18 Juridic](18-juridic.md)). `id` al conflictului = cheia, „:”, id-urile regulilor sortate, unite cu „+”.

**CON-12. Reguli de confirmat (juridic, gravitate 1).** Se numără regulile fără `confirmed_by`, pe document, exceptând documentele din setul „lansare” (regulile unei lansări se numără în lista ei de verificare). Pentru fiecare document cu cel puțin una: `id` „juridic:pending:<document>”, titlu „Reguli de confirmat în „<document>””, detaliu „<n> regulă așteaptă / reguli așteaptă confirmarea unui om. Până atunci nu se aplică.” (1 → „1 regulă așteaptă”; altfel „<n> reguli așteaptă”), `href` /consola/juridic.

**CON-13. Cazuri de suport (suport).** Pentru fiecare caz cu `status` „open”: `id` „suport:case:<id caz>”; gravitate 3 dacă motivul e „conflict”, altfel 2; titlu „Caz de suport deschis: „<întrebarea tăiată>”” (întrebarea tăiată la 70 de caractere, CON-24); detaliu: motiv „conflict” → „Regulile se contrazic, deci răspunsul nu poate fi dat din regulament. Îl hotărăște un om.”; „no_rule” → „Nu există o regulă confirmată pentru această întrebare.”; orice alt motiv → „Întrebarea cere un om.”; `href` /consola/suport.

**CON-14. Clipuri de moderat (clipuri, gravitate 2).** Pentru fiecare campanie cu cel puțin un clip cu `moderation` „flagged”: `id` „clipuri:moderare:<id campanie>”, titlu „<n> clip așteaptă / clipuri așteaptă moderarea” (1 → „1 clip așteaptă moderarea”), detaliu „Campania „<titlul campaniei, sau id-ul dacă lipsește>”: clipurile marcate nu intră în clasament până nu le verifică un om.”, `href` „/consola/clipuri?c=<id campanie codificat>”.

**CON-15. Încercări oprite la lansare (anti-fraudă, gravitate 2).** Doar cât timp lansarea e activă. Se numără încercările cu `decision` diferit de „trece”, nedeblocate (`cleared` fals) și cu `scored_at` mai mare sau egal cu `started_at` al lansării. Dacă numărul e 0, nu se produce nimic. Altfel un singur semnal: `id` „antifrauda:lansare-oprite”, titlu „Lansare în desfășurare: <n> încercare oprită / încercări oprite”, detaliu „Încercările au primit un pas în plus sau au mers în coada lentă. Un om poate debloca un cont.”, `href` /consola/anti-frauda.

**CON-16. Rețele de conturi (anti-fraudă, gravitate 2).** Pentru fiecare rețea de cel puțin 3 cumpărători legați (dispozitiv, card sau familie de e-mail comune) ([23 Lansare cu coadă și anti-fraudă](23-lansare-anti-frauda.md)): `id` „antifrauda:retea:<id rețea>”, titlu „Rețea de <n> conturi legate între ele”, detaliu = propoziția explicativă a rețelei, `href` /consola/anti-frauda.

**CON-17. Sarcini (logistică, gravitate 3 sau 2).** Pentru fiecare sarcină cu `status` „de_facut” al cărei `due_at` e cel mult „acum plus 3 zile” (aceeași oră, zi + 3): dacă `due_at` e strict înainte de „acum” → gravitate 3, titlu „Sarcină întârziată: <titlul tăiat la 80>”; altfel gravitate 2, titlu „Sarcină în următoarele 3 zile: <titlul tăiat la 80>”. `id` „logistica:sarcina:<id sarcină>”, detaliu „Responsabil: <responsabil>. Termen: <termen scris>.” (termen scris: „<zi> <lună în română> <an>”, plus „, HH:MM” dacă ora nu e 00:00), `due_at` = termenul, `href` /consola/logistica, `work_point_id` = locul sarcinii (al ei, altfel al intervalului de care atârnă), dacă există. O sarcină „facut” sau cu termen mai departe de 3 zile nu produce nimic. Comparația cu „acum plus 3 zile” include limita (un termen egal cu limita intră).

**CON-18. Pregătiri de lansare (lansare, gravitate 1).** Pentru fiecare pregătire cu `status` „pregatit” a cărei listă de verificare are puncte nerezolvate: `id` „lansare:pregatire:<id pregătire>”, titlu „Lansarea „<eveniment>” nu e pregătită”, detaliu „De rezolvat: <etichetele punctelor deschise, cu litere mici, despărțite prin „, ”>.”, `href` „/consola/lansare?cod=<id fără prefixul „launch:”, codificat>”. Linkul trebuie să deschidă pregătirea respectivă, nu cea mai nouă. O pregătire gata nu produce nimic.

**CON-19. Stoc fără oferte (recomandări, gravitate 1).** Dacă există articole cu stoc mai mare ca 0 și nicio ofertă acceptată pentru același gol, beneficiu și sku: un singur semnal, `id` „recomandari:stoc-fara-oferte”, titlu „<n> articol are / articole au stoc și nicio ofertă acceptată”, detaliu = primele 3 titluri despărțite prin „, ”, plus „ și altele” dacă sunt mai mult de 3, apoi „.”, `href` /consola/recomandari ([20 Recomandări și suport](20-recomandari-suport.md)).

**CON-20. Program mutat (logistică, gravitate 1).** Pentru fiecare eveniment de jurnal `slot.moved` cu momentul strict după „acum minus 24 de ore” și cel mult „acum”: `id` „logistica:mutat:<id eveniment>”, titlu „Program mutat: <actul>”, detaliu „De la <început vechi> la <început nou>. <n> fan anunțat / fani anunțați.” (momentele ca „8 iulie, 20:00”, fără an; n = fanii din ultimul anunț trimis pentru același interval și același moment, 0 dacă nu există), `href` /consola/suport, `work_point_id` = locul intervalului, dacă există. Semnalul trebuie să dispară la 24 de ore după mutare.

**CON-21. Anunțurile artiștilor (logistică).** Pentru fiecare raport al unui artist care nu e „rezolvat”: `id` „incident:<id raport>”, `href` „/consola/incident/<id raport>”, `work_point_id` = locul intervalului, dacă există. Raport „nou”: gravitate 3, `pinned`, titlu „<artist> nu mai poate ajunge” (anulare) sau „<artist> întârzie <minute scrise>” (întârziere; minutele scrise: 1 → „1 minut”; n cu ultimele două cifre 0 sau ≥ 20 → „<n> de minute”; altfel „<n> minute”), detaliu „Artistul a anunțat organizatorul și așteaptă un răspuns. Hotărăște ce se întâmplă mai departe.”. Raport „în lucru”: gravitate 2, titlu „Incident în lucru: <artist>”, detaliu „<g> din <t> sarcină / sarcini sunt gata.” (g = sarcinile de echipă „gata” ale raportului, t = toate; t = 1 → „1 sarcină”). Un anunț nou trebuie să fie primul din listă ([21 Siguranța publicului](21-siguranta-publicului.md)).

**CON-22. Id unic și stabil.** Fiecare semnal are un `id` unic în listă, stabil cât timp cauza rămâne. Două calcule la rând trebuie să dea aceleași id-uri în aceeași ordine.

**CON-23. Trunchiere.** Un text mai lung decât limita se taie la limita minus 1 caractere, urmate de „…”; unul cel mult egal cu limita rămâne întreg. Limitele: 70 (întrebarea unui caz), 80 (titlul unei sarcini).

**CON-24. Pluralul.** În textele semnalelor, pentru un număr n, 1 folosește forma de singular și orice altă valoare (inclusiv 0) forma de plural, scrise „<n> <cuvânt>” fără „de”. Excepțiile cu „de” sunt doar „<n> de minute” (CON-21) și „<n> de sarcini” (3.2.3, CON-40).

**CON-25. Gruparea.** Un grup se formează din sarcinile-semnal pe care Event Control le-a creat dintr-o singură hotărâre: starea Event Control păstrează, pentru fiecare problemă tratată, `decision_id`, `work_point_id` și `task_ids`. O sarcină-semnal (id „logistica:sarcina:<id>”) aparține unei hotărâri dacă id-ul sarcinii e în `task_ids` al unei intrări tratate. Nimic nu se ghicește din titluri. O hotărâre cu cel puțin două sarcini deschise în listă devine un singur rând de grup, așezat unde stătea prima dintre sarcinile ei; o hotărâre cu o singură sarcină deschisă rămâne rând simplu; o sarcină pe care nicio hotărâre nu o revendică rămâne rând simplu. Ordinea rândurilor rămâne cea a semnalelor.

**CON-26. Câmpurile unui grup.** `severity` = cea mai mare gravitate dintre copii; `late` = câți copii au gravitatea 3; `title` = titlul sarcinii primului copil (dacă sarcina lipsește din magazie, titlul semnalului); `what` = `what` al hotărârii (gol dacă nu mai există); `href` „/consola/decizii?punct=<loc codificat>”; `children` în ordinea listei.

**CON-27. Cifrele listei.** „Probleme” = numărul de rânduri; pe gravitate = rândurile de acel nivel (un grup contează cu gravitatea lui); „Sarcini de oameni” = suma copiilor din grupuri plus rândurile simple care sunt sarcini; „grupuri” = numărul de grupuri.

**CON-28. Semnale pentru numărători.** Pentru rezumat, fiecare rând contează o dată: un grup se reprezintă prin primul lui copil, cu gravitatea grupului.

**CON-29. Numărătorile zilei.** Zi = data calendaristică UTC a lui „acum” (primele 10 caractere ale momentului ISO). Se numără din jurnal doar evenimentele din acea zi cu momentul cel mult „acum”: `ticket.issued` → bilete; `support.asked` → întrebări; `offer.accepted` → oferte; `clip.snapshot` → clipuri diferite după `subject` (un set). Nimic nu se estimează. Un magazin gol dă patru zerouri.

**CON-30. Cifrele rezumatului.** Din rândurile reprezentate (CON-28): `total` = numărul lor; `urgent` = câte au gravitatea 3; `by_source` = numărul pe fiecare din cele 7 surse (zero pentru cele absente); `first_source` = sursa primului (sau nimic); `busiest_source` = sursa cu cele mai multe, iar la egalitate câștigă cea care apare prima în lista ordonată; `busiest_count` = cât are.

**CON-31. Textul rezumatului.** Fără semnale: „Azi nu arde nimic. Nicio contradicție, niciun caz deschis și nicio sarcină întârziată. Poți lucra la ce ai planificat.” Altfel trei propoziții separate prin spațiu: (1) „Azi este un semnal, iar <u>.” când total e 1, altfel „Azi sunt <total> semnale, iar <u>.”; <u> = „niciunul nu e urgent” (0), „unul e urgent” (1), „<n> sunt urgente” (peste 1); (2) „Cele mai multe vin de la <sursa cea mai încărcată>: <n> semnal / semnale.”; (3) „Începe cu <prima sursă>, fiindcă acolo e cel mai grav.” Sursele se scriu cu etichetele românești din CON-06.

**CON-32. Rescrierea de către Claude.** Dacă există cheie și comutatorul care oprește modelul nu e pornit, textul calculat (ciorna) se trimite lui Claude ca să-l rescrie. Textul rescris se păstrează doar dacă nu e gol (după tăiere de spații) și dacă fiecare număr din el (fiecare șir de cifre) e unul din: `total`, `urgent`, `busiest_count` sau una din cele 7 cifre `by_source`. Altfel se păstrează ciorna. Un model care aruncă o eroare sau întoarce gol nu trebuie să schimbe nimic și nu trebuie să rupă pagina. Un refuz sau o oprire pentru lungime (`max_tokens`) se tratează ca text gol.

**CON-33. Păstrarea de 60 de secunde.** Cu un scriitor (Claude), răspunsul pentru aceeași ciornă (aceleași cifre) se ține 60 de secunde, inclusiv rezerva când modelul a căzut: pentru aceeași ciornă modelul nu trebuie cerut a doua oară în 60 de secunde, nici dacă a căzut. După 60 de secunde (limita e exclusă) trebuie cerut din nou. Memoria ține cel mult 50 de ciorne: peste 50, se șterg toate în afară de cea curentă. Fără scriitor nu se ține nimic.

**CON-34. Nota de rezervă.** Dacă modelul a fost cerut și n-a putut fi folosit, sub rezumat apare o notă calmă (`role="note"`). Motivul „timeout” (modelul nu a răspuns la timp), „switched_off” (apelurile sunt oprite), „rate_limit” (aglomerat), altfel „other”; textele sunt în 6.1. Dacă textul final a rămas ciorna fiindcă scriitorul a întors gol, motivul e „other”. Dacă nu s-a cerut nimic (fără cheie și fără oprire) nu apare nicio notă.

**CON-35. Cifrele de sus ale paginii.** Ordinea și etichetele sunt cele din 3.2.1; „Urgent” și „Important” numără rânduri (nu semnale).

**CON-36. Insigne de gravitate.** Se arată doar nivelurile cu cel puțin un rând, în ordinea 3, 2, 1, ca „<etichetă> <număr>”.

**CON-37. Titlul unui rând simplu.** Un semnal cu `rule_key` se scrie „Contradicție · <numele regulii>” (EN „Contradiction · <rule name>”), nu cheia brută. Orice alt titlu trece prin glosarul de engleză (5.6) când limba e engleza; în română rămâne cum e.

**CON-38. Linkul spre hartă.** Pentru un semnal sau un grup cu loc: „Vezi locul pe hartă” duce la `/control?zona=<id>` când id-ul e al unei zone (perimetrul nu e zonă pentru acest scop), altfel la `/control?loc=<id>`. Un semnal fără loc nu are link.

**CON-39. Copilul unui grup.** Numele responsabilului se citește din detaliul copilului („Responsabil: <nume>. Termen: …”); dacă detaliul nu are forma, numele e gol. Termenul se scrie o singură dată, în `sem-child`; la rândurile simple termenul e doar în detaliu (nu se mai scrie și separat).

**CON-40. Numărătoarea unui grup.** Forma cuvântului „sarcină” e cea din 3.2.3 (1; n cu ultimele două cifre 0 sau ≥ 20 → „de sarcini”; altfel „sarcini”); „întârziate”: 1 → „1 întârziată”, n > 1 → „<n> întârziate”, 0 → nimic.

**CON-41. Index la cerere.** Indexul Creierului trebuie construit din magazia curentă, la cerere, niciodată ca a doua copie care se învechește. Poate fi reținut cât timp datele din care e făcut nu s-au schimbat (mărimile colecțiilor de posturi, puncte de lucru, firme, contracte, facturi, departamente, program, transporturi, numărătorul jurnalului, decalajul ceasului din Event Control și lungimea textului cu titularii posturilor); la schimbare se reface. Același magazin neschimbat trebuie să întoarcă același index.

**CON-42. Tipurile de noduri.** Exact 18, în această ordine (ordinea numărătorilor): person, post, department, direction, team, shift, place, zone, firm, contract, invoice, budget, document, case, stock, transport, supplier, act.

**CON-43. Legăturile.** Se păstrează doar legăturile a căror țintă există; fiecare legătură se vede și de la capătul opus (la „Legat de aici” în export, la a doua parte a tabelului pe pagină).

**CON-44. Câmpurile catalogului.** Fiecare câmp al fiecărei înregistrări din catalogul dosarului trebuie să fie în indexul fiecărui nod căruia îi aparține, în română: în `facts` sau, pentru datele personale și plată, în `personal`. Același catalog îl folosește QM, deci indexul și QM nu pot diverge. Dacă faptul scurt propriu al nodului are aceeași cheie, câmpul din catalog se pune sub cheia cu sufixul `_dosar`.

**CON-45. Ce e privat.** Pentru persoană: clasele „muncă”, „contract”, „personală” și „plată” merg în `personal`; toate câmpurile liniei de salarizare merg în `personal`; pentru firmă: doar `contact_email` și `contact_phone`; pentru orice altă entitate: câmpurile din clasa „plată” (de exemplu fondul de salarii al unui departament). Restul merg în `facts`.

**CON-46. Căutarea.** Textul căutat se aduce la formă comparabilă: fără diacritice și cu litere mici, apoi se taie spațiile de la capete; sub 2 caractere nu întoarce nimic. Scor pe nod: nume egal 3; numele începe cu textul 2,5; numele conține textul 2; un alias conține textul 1,5; o valoare din `facts` conține textul 1; altfel nodul nu intră. Ordine: scor descrescător, apoi nume în ordine alfabetică românească. Pagina cere cel mult 12. Căutarea nu citește partea `personal`.

**CON-47. Ce arată pagina.** Pentru fiecare rezultat: cel mult 12 legături ieșite, apoi cel mult 12 intrate. Un nod `personal` se arată doar proprietarului.

**CON-48. Etichete fără chei brute.** Fiecare fapt are un nume pentru cititor în ambele limbi: întâi numele scurt propriu (4.6.5), apoi eticheta câmpului din catalogul tipului (cheia fără sufixul `_dosar`), altfel cheia însăși. În nicio limbă o etichetă nu trebuie să conțină liniuță jos; eticheta engleză nu trebuie să conțină diacritice.

**CON-49. Valorile în engleză.** În engleză, un câmp din catalog apare cu textul lui englezesc (același text pe care îl dă QM în engleză); faptele proprii ale indexului și numele relațiilor trec prin glosar (5.10). Dacă faptul simplu și geamănul lui `_dosar` spun lucruri diferite, faptul simplu rămâne al indexului (tradus din glosar), iar geamănul e al catalogului.

**CON-50. Exportul Obsidian.** O notă Markdown pe nod, plus `LEGENDA.md`. Formatul exact e în 5.11. Fiecare notă trebuie să spună că datele sunt de demo.

**CON-51. Plata în export.** Plata (tarif și total) și partea `personal` apar în export doar când sesiunea e a proprietarului; exportul organizatorului nu trebuie să conțină niciuna dintre cheile care încep cu „personal_”, nici „tarif_pe_ora_demo”, nici „total_5_zile_demo”, nici e-mailurile de serviciu („@scena-demo.example.test”).

**CON-52. Zip fără compresie.** Exportul e un zip cu fișiere „stored” (fără compresie), numele fișierelor în UTF-8 (5.12).

**CON-53. Dirijarea după subiect.** Un subiect scris liber se aduce la forma fără diacritice și cu litere mici și se potrivește cu tabelul 4.6.6, în ordinea lui; primul rând care potrivește câștigă. Rezultat: id și nume de departament și șeful lui (primul post, în ordinea posturilor, care e din acel departament și are nivelul „șef de departament”: id, titular, titlu), sau fără șef. Dacă nimic nu potrivește sau departamentul nu există, rezultatul e „nimic”. Exemplu: „lumini la scena” → dep-32 Lumini, cu șef; „ceva fără sens” → nimic.

**CON-54. Marcajul de demo.** Pagina Creierului trebuie să poarte insigna „Date de demo” lângă numărători, iar fiecare notă din export trebuie să spună că datele sunt de demo și inventate.

**CON-55. Limba.** Pagina „Ce arde azi” și Creierul trebuie să funcționeze în română și în engleză (comutatorul de limbă din [03 Cadru, limbă, tur](03-cadru-limba-tur.md)); textele fără traducere în glosar rămân cum sunt.

### 5.2 Fluxul „Ce arde azi”, pas cu pas

1. Cererea ajunge la pagină; antetul și paragraful „Despre această pagină” se trimit imediat; conținutul se calculează în fundal (schelet între timp).
2. Se verifică sesiunea (CON-02); fără drept: 404.
3. Se citește magazia ([02 Magazia de date](02-magazie-date.md)).
4. Se calculează semnalele (CON-10, CON-11 … CON-21) și se sortează (CON-08).
5. Se cere rezumatul zilei (5.7), cu un scriitor Claude doar dacă există cheie; se notează motivul dacă modelul n-a putut fi folosit.
6. Se calculează numărătorile zilei (CON-29).
7. Se grupează rândurile (CON-25) și se calculează cifrele (CON-27).
8. Se desenează: cele patru cifre, panoul „Semnale” (sau „Azi nu arde nimic.” dacă lista de semnale e goală), panoul lateral.
9. Nicio acțiune a paginii nu scrie nimic; „Rezolvă în …” este un simplu link.

### 5.3 Fluxul Creierului, pas cu pas

1. Pagina verifică sesiunea (CON-02) și citește `q` din adresă (text sau lipsă).
2. Construiește sau reia indexul (CON-41) și, dacă `q` e prezent, căută (CON-46) cel mult 12 rezultate.
3. Află dacă sesiunea e a proprietarului: numai atunci se arată partea personală.
4. Desenează antetul, cele patru cifre (cele mai mari 4 tipuri), panoul de căutare cu numărători și indiciul sau mesajul „Nu găsesc nimic…”, apoi câte un panou pe rezultat.
5. Exportul: ruta verifică dreptul, construiește indexul, face notele (5.11) și zip-ul (5.12), răspunde 200 cu antetele din 3.4.

### 5.4 API: rute

| Rută | Metodă | Intrare | Ieșire | Coduri |
|---|---|---|---|---|
| `/consola` | GET | parametrii de adresă `punct`, `dep` (opționali) | redirecționare către `/control` (cu aceiași doi parametri, dacă sunt nevizi) | redirecționare |
| `/consola/semnale` | GET | niciuna | pagină HTML | 200; 404 fără drept de pagină; 403 text simplu din poartă pentru alt rol |
| `/consola/creierul` | GET | `q` (text, opțional) | pagină HTML | 200; 404; 403 din poartă |
| `/consola/creierul/export` | GET | niciuna | fișier zip `scena-creierul-demo.zip` | 200; 403 „Neautorizat.” fără drept; poarta răspunde 401/redirecționare fără sesiune |

Modulul nu are rute care scriu.

### 5.5 Numele unei reguli (pentru titlul unei contradicții)

Cheia are forma `<subiect>.<fel>` sau doar `<fel>`. Se citește ultimul segment ca „fel” și restul ca „subiect”. Dacă felul nu are nume, se arată cheia brută. Cheia `age` (singură) se numește „Vârsta minimă” (EN „Minimum age”); orice altă cheie dintr-un singur segment rămâne brută. Pentru cheie cu subiect: dacă subiectul are nume, se scrie felul cu subiectul; altfel cheia brută.

| Fel | RO | EN |
|---|---|---|
| fee | „Taxă: <subiect>” | „Fee: <topic>” |
| deadline | „Termen: <subiect>” | „Deadline: <topic>” |
| time | „Oră: <subiect>” | „Time: <topic>” |
| limit | „Limită: <subiect>” | „Limit: <topic>” |
| age | „Vârsta minimă” | „Minimum age” |

| Subiect | RO | EN |
|---|---|---|
| checkin | check-in | check-in |
| refund | rambursare | refund |
| personalize | personalizare | personalisation |
| wristband | brățară | wristband |
| installments | plata în rate | instalments |
| tickets | bilete | tickets |
| fee | taxe | fees |
| other | altele | other |

Exemple: `checkin.fee` → „Taxă: check-in”; `refund.deadline` → „Termen: rambursare”; `personalize.deadline` → „Termen: personalizare”; `age` → „Vârsta minimă”. Titlul rândului: „Contradicție · Taxă: check-in” (EN „Contradiction · Fee: check-in”).

### 5.6 Glosarul de engleză al semnalelor

În engleză, titlul și detaliul fiecărui semnal, titlul grupului, „ce a răspuns hotărârea” și rezumatul trec printr-un glosar: întâi o potrivire exactă a întregii propoziții, apoi șabloane, în ordinea de mai jos; primul șablon care potrivește și produce un text diferit câștigă; un text necunoscut rămâne neschimbat (și în română totul rămâne neschimbat). Numele (artiști, documente, campanii, titluri de întrebări, chei) se păstrează.

Propoziții întregi (RO → EN):

| RO | EN |
|---|---|
| Observat | Noticed |
| Decizie | Decision |
| Trimis | Sent |
| Confirmat | Confirmed |
| Refuzat sau fără răspuns | Refused or no answer |
| Ajuns la loc | Arrived |
| Anunț | Announcement |
| Încheiat | Closed |
| Informare | Information |
| Cifrele au coborât sub prag: zona s-a degajat. | The figures dropped below the threshold: the area has cleared. |
| Problema s-a încheiat. | The problem is over. |
| A primit și pleacă. | Received, leaving now. |
| Fără răspuns în fereastra de timp. | No answer within the time window. |
| Anulează concertul | Cancel the concert |
| Azi nu arde nimic. Nicio contradicție, niciun caz deschis și nicio sarcină întârziată. Poți lucra la ce ai planificat. | Nothing is burning today. No contradiction, no open case and no overdue task. You can work on what you planned. |
| Regulile se contrazic, deci răspunsul nu poate fi dat din regulament. Îl hotărăște un om. | The rules contradict each other, so the answer cannot be given from the regulations. A person decides it. |
| Nu există o regulă confirmată pentru această întrebare. | There is no confirmed rule for this question. |
| Încercările au primit un pas în plus sau au mers în coada lentă. Un om poate debloca un cont. | The attempts got an extra step or went to the slow queue. A person can unblock an account. |
| Artistul a anunțat organizatorul și așteaptă un răspuns. Hotărăște ce se întâmplă mai departe. | The artist told the organiser and is waiting for an answer. Decide what happens next. |

Șabloane, în ordine (între paranteze unghiulare, o parte variabilă păstrată ca atare):

| RO | EN |
|---|---|
| Evacuare: <x> (cu prefix opțional „EXERCIȚIU · ”) | Evacuation: <x> (prefix „EXERCISE · ”) |
| Problema apare la <loc>. (opțional „ Decide: <cine>.”) | The problem appears at <loc>. (opțional „ Decides: <who>.”) |
| Problema e preluată: <x> | The problem is taken: <x> |
| Cerere către <cine>: mergi la <loc> (de la <de unde>). | Request to <who>: go to <place> (from <from>). |
| Nu poate: <x>. | Cannot: <x>. |
| A ajuns la <loc>. | Arrived at <place>. |
| Anunț către participanți: „<text>”. | Announcement to attendees: "<text>". |
| Mută cu <n> minute (sau „<n> de minute”, „1 minut”) | Move by <n> minutes (sau „1 minute” → „1 minute”) |
| Mută în alt interval liber: <x> | Move to another free slot: <x> |
| Înlocuiește cu <x> | Replace with <x> |
| Atinge <a> transport(uri), <b> sarcină/sarcini și <c> bilet(e) de o zi. | It touches <a> transport(s), <b> task(s) and <c> one-day ticket(s). |
| Rezumatul zilei, cele trei propoziții din CON-31 | „Today there are 7 signals, and 5 are urgent. Most come from Legal: 4 signals. Start with Logistics, because that is where it is most serious.” (cu „there is one signal”, „one is urgent”, „none is urgent” după caz; sursele traduse) |
| Contradicție la „<cheie>” | Contradiction on "<key>" |
| Reguli de confirmat în „<doc>” | Rules to confirm in "<doc>" |
| <n> regulă așteaptă / reguli așteaptă confirmarea unui om. Până atunci nu se aplică. | <n> rule is / rules are waiting for a person to confirm. Until then it does / they do not apply. |
| Caz de suport deschis: „<întrebare>” | Open support case: "<question>" |
| <n> clip(uri) așteaptă moderarea | <n> clip is / clips are waiting for moderation |
| Campania „<c>”: clipurile marcate nu intră în clasament până nu le verifică un om. | The campaign "<c>": flagged clips do not enter the ranking until a person checks them. |
| Lansare în desfășurare: <n> încercare oprită / încercări oprite | Launch under way: <n> attempt stopped / attempts stopped |
| Rețea de <n> conturi legate între ele | A network of <n> linked accounts |
| Sarcină întârziată: <titlu> | Overdue task: <titlu tradus> |
| Sarcină în următoarele 3 zile: <titlu> | Task due in the next 3 days: <titlu tradus> |
| Mergi la <loc> și ajută la degajarea fluxului | Go to <loc> and help clear the flow |
| Du marfă la <loc> | Take stock to <loc> |
| Verifică <loc> și pune blocul din nou în funcțiune | Check <loc> and put the block back in service |
| Responsabil: <nume>. Termen: <data>. | Owner: <name>. Due: <date>. |
| Lansarea „<e>” nu e pregătită | The launch "<e>" is not ready |
| De rezolvat: <x>. | To resolve: <x>. |
| <n> articol are / articole au stoc și nicio ofertă acceptată | <n> item has / items have stock and no accepted offer |
| Program mutat: <act> | Programme moved: <act> |
| De la <a> la <b>. <n> fan anunțat / fani anunțați. | From <a> to <b>. <n> fan notified / fans notified. |
| <artist> nu mai poate ajunge | <artist> can no longer make it |
| <artist> întârzie <n> minute | <artist> is <n> minutes late (1 → „1 minute late”) |
| Incident în lucru: <artist> | Incident in progress: <artist> |
| <g> din <t> sarcină / sarcini sunt gata. | <g> of <t> task(s) done. |
| <valoare> în <doc> și <valoare> în <doc> (detaliul unei contradicții) | <valoare> in <doc> and <valoare> in <doc> |
| <loc>: <fel de problemă> (de exemplu „Bar 3: stoc scăzut”) | <loc>: <fel tradus> |

Felurile de problemă ale jurnalului de incident și traducerile lor: sector aglomerat → crowded sector; coadă la poartă → queue at the gate; stoc scăzut → low stock; bloc sanitar indisponibil → toilet block unavailable; artist întârziat → artist late; coadă înainte de scenă → queue before the stage; sector la final de noapte → sector at the end of the night; fluxuri încrucișate → crossing flows; factură restantă → overdue invoice; buget depășit → budget exceeded; coadă raportată din teren → queue reported from the field; lipsă de stoc raportată din teren → stock shortage reported from the field; incident raportat din teren → incident reported from the field; cerere de ajutor din teren → request for help from the field. Un titlu cu două puncte al cărui fel nu e în listă rămâne neschimbat.

Exemple verificate: „Mergi la Zona Beach, Please! Stage și ajută la degajarea fluxului” → „Go to Zona Beach, Please! Stage and help clear the flow”; „Sarcină întârziată: Mergi la Zona Beach, Please! Stage și ajută la degajarea fluxului” → „Overdue task: Go to Zona Beach, Please! Stage and help clear the flow”; „Duo Umbrela Roșie întârzie 20 de minute” → „Duo Umbrela Roșie is 20 minutes late”; „… întârzie 1 minut” → „… is 1 minute late”; „Sarcină întârziată: Avansul se plătește” → „Overdue task: Avansul se plătește”; „Mută cu 20 de minute” → „Move by 20 minutes”; „Atinge 0 transporturi, 0 sarcini și 0 bilete de o zi.” → „It touches 0 transports, 0 tasks and 0 one-day tickets.”; „Ceva: altceva” rămâne neschimbat.

### 5.7 Rezumatul zilei: algoritmul complet

1. Se calculează semnalele și se reduc la câte unul pe rând (CON-28).
2. Se calculează cifrele (CON-30) și ciorna (CON-31).
3. Fără scriitor: textul final e ciorna, fără nicio notă.
4. Cu scriitor: dacă pentru aceeași ciornă există un răspuns păstrat mai nou de 60 de secunde, se folosește (inclusiv rezerva). Altfel se cere modelul `claude-sonnet-5-5`, cu cel mult 300 de jetoane de ieșire, mesajul de sistem de mai jos și mesajul utilizatorului „Ciorna:” urmat de un rând nou și ciorna. Textul întors e unirea blocurilor de tip text, tăiat de spații; un refuz sau o oprire pentru lungime dă text gol; o eroare dă text gol.
5. Se păstrează textul rescris doar dacă e nevid și toate numerele din el sunt permise (CON-32); altfel ciorna.
6. Motivul de rezervă (pentru nota de sub rezumat) = motivul modelului din urma cererii, altfel „other” dacă textul a rămas ciorna fiindcă scriitorul a dat gol, altfel nimic.
7. Se păstrează (cheia = ciorna) `{moment, text, motiv}` pentru 60 de secunde (CON-33).
8. Pagina arată textul; în engleză, textul trece prin glosarul 5.6 (o ciornă se traduce; un text rescris de model, necunoscut glosarului, rămâne neschimbat).

Mesajul de sistem dat modelului (text de produs, se copiază): „Rescrii pentru un organizator de festival rezumatul zilei, în română, calm, în cel mult trei propoziții. Păstrezi exact numerele din ciornă. Nu adaugi niciun număr, nicio dată și nicio sumă care nu apare în ciornă. Nu folosești liniuțe lungi. Răspunzi doar cu textul final.”

### 5.8 Partea „personală” a unui nod

Câmpurile din 4.6.5 marcate „personal” se păstrează în `personal` sub aceeași cheie (fără prefix). Pagina le arată doar proprietarului; exportul le scrie doar în varianta proprietarului, cu prefixul „personal_” (5.11). Persoana primește și linia de salarizare în `personal`. Fondul de salarii al unui departament e tot în `personal`.

### 5.9 Construcția indexului (nod cu nod)

Ordinea de construcție: direcții, departamente, echipe, ture, locuri, zone, posturi cu persoanele lor, firme, contracte, facturi, stoc, furnizori, transporturi, acte, apoi câmpurile din catalog (CON-44), apoi filtrarea legăturilor (CON-43) și numărătoarea pe tip.

| Tip | `id` | `name` | Aliasuri | Fapte scurte | Legături ieșite |
|---|---|---|---|---|---|
| direction | `direction:<id>` | numele direcției | „direcția <nr>” | nr, head (titlul directorului) | niciuna |
| department | `department:<id>` | numele | codul; „departamentul <cod>” | code, head (titlul șefului), enabled („da”/„nu”) | „în direcția” → direcția |
| team | `team:<id>` | numele echipei | niciunul | units, deployment, lead (titlul șefului de echipă) | „în departamentul” → departamentul |
| shift | `shift:<tură>` pentru A, B, C, birou | „Tura <tură>” | litera/cuvântul turei | program (eticheta turei) | niciuna |
| place | `place:<id punct>` | numele afișat al punctului | id-ul punctului; numele din document; „<fel> <ultimul segment al id-ului>” | kind (felul), number (numărul din id sau 0) | niciuna |
| zone | `zone:<id zonă>`, doar pentru zone al căror id nu e al unui punct de lucru | numele zonei | tipul zonei | type | niciuna |
| post | `post:<id>` | titlul postului | id-ul postului | level (eticheta nivelului), shift (litera turei), employer | „în departamentul” → departament (sau „în direcția” → direcție dacă nu are departament); „în echipa” → echipă (dacă are); „lucrează la” → loc; „în tura” → tură; „răspunde în fața” → postul superior (dacă are); „ocupat de” → persoana; „angajat de” → firma cu același nume ca angajatorul (dacă există) |
| person | `person:<id post>` | titularul postului | niciunul | post (titlul postului) | „ocupă postul” → postul; `pay` din salarizare, dacă există |
| firm | `firm:<id>` | numele | CUI | kind (eticheta felului), cui | „administrată de” → departament; „lucrează la” → fiecare loc |
| contract | `contract:<id>` | „Contract <id>” | id-ul; obiectul | subject, status (etichetă), start, end, value, kind | „cu firma”, „pentru departamentul”, „la locul”, „răspunde” (postul responsabil); „semnat pentru organizator de” → persoana semnatară (adăugată din catalog, dacă există) |
| invoice | `invoice:<id>` | „Factura <id cu „fct-” înlocuit prin „DEMO-”>” | id-ul | status, due, amount | „pentru contractul” → contract |
| budget | `budget:<id departament>`, creat din catalog | „Buget <numele departamentului>” | niciunul | doar din catalog | „al departamentului” → departament |
| document | `document:<id>`, creat din catalog | numele documentului | niciunul | doar din catalog | niciuna |
| case | `case:<id>`, creat din catalog | „Caz <id>” | niciunul | doar din catalog | niciuna |
| stock | `stock:<id punct>:<sku>`, pentru punctele de fel „bar” sau „stand” și produsele lor ([16 Facturi, bugete, stoc și salarizare](16-facturi-bugete-stoc-salarizare.md)) | „<produs> la <numele punctului>” | sku | capacity, unit | „ținut la” → loc |
| supplier | `supplier:<id>` | numele | niciunul | kind | niciuna |
| transport | `transport:<id>` | eticheta | niciunul | departs (momentul brut), from | „furnizor” → furnizor; „duce la” → loc (dacă are) |
| act | `act:<id>` | artistul | niciunul | day, start, stage (eticheta scenei) | „cântă la” → scena |

Ordinea la egalitate (cele patru cifre de sus): ordinea din CON-42.

### 5.10 Cum se spune un fapt pe pagină

1. Eticheta: numele scurt propriu al cheii (4.6.5, în limba aleasă); altfel eticheta câmpului din catalogul tipului (cheia fără `_dosar`), în limba aleasă; altfel cheia.
2. Valoarea: în română, textul indexului, trecut prin glosarul paginii (în română nu schimbă nimic). În engleză: dacă cheia (fără `_dosar`) e un câmp din catalog și nodul are un text englezesc pentru el, se arată acel text, cu excepția cazului în care faptul simplu al indexului diferă de geamănul lui `_dosar` (atunci textul indexului trece prin glosar); altfel textul indexului trece prin glosar. Valorile care nu sunt text (numere) rămân ca atare.
3. Faptele-geamăn `_dosar` identice cu faptul simplu se sar.
4. Partea „personală” se spune la fel, doar proprietarului; în engleză se arată textul englezesc din catalog când există.
5. Relațiile (în română, ca în 5.9) se traduc în engleză: administrată de → managed by; al departamentului → of the department; angajat de → employed by; cu firma → with the firm; cântă la → plays at; duce la → goes to; furnizor → supplier; la locul → at the place; lucrează la → works at; ocupat de → held by; ocupă postul → holds the post; pentru contractul → for the contract; pentru departamentul → for the department; răspunde în fața → answers to; răspunde → answers; semnat pentru organizator de → signed for the organiser by; în departamentul → in the department; în direcția → in the division; în echipa → in the team; în tura → on shift; ținut la → kept at. „da” și „nu” din fapte se traduc „yes” și „no”.
6. Numărul de pe cele patru cifre și din linia de numărători se scrie după limba aleasă (română „959”, engleză „959”; cu grupare de mii după regula limbii).

### 5.11 Nota Markdown a unui nod (formatul exact)

Fișier: `<Dosar>/<nume simplificat>-<sfârșit de id>.md`, unde numele simplificat = numele nodului fără diacritice, cu litere mici, orice șir de caractere care nu sunt litere sau cifre devenind o liniuță, fără liniuțe la capete (dacă nu rămâne nimic: „fara-nume”); sfârșitul de id = ultimele 12 caractere ale id-ului simplificat la fel.

Conținutul, rând cu rând:

1. `---`
2. `id: "<id>"` (text între ghilimele duble, caracterele speciale scăpate ca în JSON)
3. `tip: <tip>`
4. `nume: "<nume>"` (ca la id)
5. `demo: true`
6. câte un rând `<cheie>: "<valoare>"` pentru fiecare fapt (inclusiv cheile cu `_dosar`), valoarea transformată în text
7. doar în exportul proprietarului: câte un rând `personal_<cheie>: "<valoare>"` pentru fiecare câmp personal; apoi, dacă nodul are plată, `tarif_pe_ora_demo: "<tarif>"` și `total_5_zile_demo: "<total>"`
8. `---`
9. `# <nume>`
10. rând gol
11. `> Date de demo, inventate pentru demonstrație. Nu sunt date reale.`
12. rând gol
13. dacă are legături ieșite: `## Legături`, apoi câte un rând `- <relație>: [[<cale fără .md>|<nume>]]`, apoi un rând gol
14. dacă are legături intrate (primele 60): `## Legat de aici`, apoi câte un rând `- [[<cale fără .md>|<nume>]] (<relație>)`, apoi un rând gol
15. doar în exportul proprietarului, pentru nod cu plată: `## Plată (ciornă de demo)`, apoi paragraful „Tarif pe oră: <tarif>. Total pe 5 zile: <total>. ciornă de demo, nu este stat de plată. Tarifele pe nivel: Direcție generală 120,00 lei, Director de direcție 95,00 lei, Șef de departament 70,00 lei, Șef de echipă 45,00 lei, Execuție 30,00 lei; tura de noapte plus 25%.”, apoi un rând gol

În numele din legături, caracterele `|`, `[` și `]` se înlocuiesc cu spațiu. Dacă ținta unei legături nu există, se scrie în loc id-ul ei simplu.

`LEGENDA.md` (în rădăcină): front matter cu `tip: legenda` și `demo: true`; titlul „# Creierul Cue Drop (demo)”; paragraful „Deschide acest folder ca seif în Obsidian și alege Graph view. Fiecare fișier e o entitate (Oameni: <n>, Posturi: <n>, Departamente: <n>, Directii: <n>, Echipe: <n>, Ture: <n>, Locuri: <n>, Zone: <n>, Firme: <n>, Contracte: <n>, Facturi: <n>, Bugete: <n>, Documente: <n>, Cazuri: <n>, Stoc: <n>, Transporturi: <n>, Furnizori: <n>, Acte: <n>). Toate datele sunt de demo.” urmat de, pentru proprietar, „ Exportul conține tarife de demo și datele personale de demo ale oamenilor (nașterea, contractul de muncă, telefonul, e-mailul).”, iar pentru organizator „ Exportul nu conține salarii și nici datele personale ale oamenilor.” Numărătorile sunt cele din index, în ordinea tipurilor din CON-42.

Numărul de fișiere din zip = numărul de noduri plus 1 (legenda).

### 5.12 Formatul zip

Un zip simplu, fără compresie, fără criptare, fără fișiere gigantice: pentru fiecare fișier, în ordinea notelor (ordinea indexului), se scrie un antet local (semnătura standard de antet local, versiune 20, indicatorul de nume UTF-8, metoda 0 = „stored”, ora 0, data fixă 1 ianuarie 1980, suma de control CRC-32, dimensiune comprimată egală cu cea necomprimată, lungimea numelui, fără câmp extra), apoi numele, apoi datele. Apoi directorul central (o intrare pe fișier: versiunea făcută de 20, versiunea necesară 20, indicatorul UTF-8, metoda 0, ora 0, data 1980-01-01, CRC-32, dimensiuni, lungimea numelui, câmpuri extra, comentariu, disc și atribute zero, poziția antetului local, numele) și înregistrarea de sfârșit (număr de fișiere, mărimea și poziția directorului, fără comentariu). Fișierul trebuie să se deschidă în orice program de arhive și în Obsidian; începe cu octeții „PK”.

## 6. Integrări și cazuri limită

### 6.1 Servicii externe și API-uri de browser

| Serviciu | Folosit pentru | Variabilă de mediu | Timp și reîncercări | Rezervă |
|---|---|---|---|---|
| Claude (Anthropic), modelul `claude-sonnet-5-5` | doar rescrierea rezumatului zilei | `ANTHROPIC_API_KEY` | timp limită 20 de secunde, o reîncercare (valorile implicite ale clienților interactivi, [06 Integrări](../06-integrari.md)); răspuns la cel mult 300 de jetoane | rezumatul calculat (CON-31), cu nota de rezervă de mai jos |
| Comutatorul de operare „apelurile către model oprite” (`ai_off`, [04 Start, ghid, reset](04-start-reset.md) și [37 Regie](37-regie-scenarii.md)) | oprește orice apel către model | nu e variabilă de mediu; e o stare a aplicației | | rezumatul calculat, cu nota „switched_off” |

Notele de rezervă (RO / EN), după motiv:

| Motiv | RO | EN |
|---|---|---|
| timeout | „Modelul nu a răspuns la timp, așa că răspunsul vine din reguli, fără model.” | „The model did not answer in time, so this answer comes from the rules, without the model.” |
| switched_off | „Apelurile către model sunt oprite de organizator, așa că răspunsul vine din reguli, fără model.” | „Model calls are switched off by the organiser, so this answer comes from the rules, without the model.” |
| rate_limit | „Modelul e aglomerat acum, așa că răspunsul vine din reguli, fără model.” | „The model is busy right now, so this answer comes from the rules, without the model.” |
| other | „Modelul nu a putut răspunde, așa că răspunsul vine din reguli, fără model.” | „The model could not answer, so this answer comes from the rules, without the model.” |

Dacă nu există cheie și comutatorul nu e pornit, modelul nu se cere deloc și nu apare nicio notă. Dacă comutatorul e pornit, nota „switched_off” apare chiar și când există cheie. Apelul către model nu trebuie făcut în timp ce o lucrare de scriere în magazie e în curs (ar fi o greșeală de program, nu un caz normal).

Browserul: pagina nu folosește API-uri de browser speciale. Descărcarea zip se face prin linkul obișnuit al butonului.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Magazin gol | niciun semnal; „Azi nu arde nimic.”; cifrele 0; rezumat „Azi nu arde nimic. …” |
| Două sarcini ale aceleiași hotărâri, una deja făcută | doar sarcina deschisă mai produce semnal; dacă rămâne una singură, e rând simplu |
| Hotărâre ștearsă sau inexistentă pentru un grup | `what` e gol; paragraful „Hotărâre din Event Control: …” nu apare |
| Sarcina unui grup nu mai există în magazie | titlul grupului cade pe titlul semnalului primului copil |
| Un semnal cu `work_point_id` necunoscut de hartă | linkul tot apare (cu `?loc=`); pagina de destinație se ocupă |
| Un titlu de sarcină foarte lung | tăiat la 80 de caractere cu „…” în titlul semnalului |
| Un termen exact la limita de 3 zile | sarcina intră (gravitate 2) |
| Un termen exact egal cu „acum” | nu e întârziat (comparația cu „acum” e strictă), deci gravitate 2 |
| Mutare de program exact acum 24 de ore | nu mai intră (limita de jos e exclusă) |
| Mutare de program în viitor față de „acum” | nu intră (limita de sus e „cel mult acum”) |
| Rezumat păstrat și apoi datele se schimbă | ciorna se schimbă (alte cifre), deci cheia de păstrare e alta: se cere din nou modelul |
| Modelul pune un număr nou în text | textul rescris se aruncă; rămâne ciorna |
| Modelul rescrie fără nicio cifră | acceptat dacă nu e gol |
| Mulți utilizatori deschid pagina în același minut | modelul e cerut cel mult o dată pe minut pentru aceleași cifre |
| `q` cu diacritice sau majuscule | căutarea le ignoră („paula”, „PAULA”, „bălăbănel” potrivesc) |
| `q` cu un singur caracter | „Nu găsesc nimic pentru „x”.” |
| `q` lung sau cu caractere speciale | se afișează escapat; nu rupe pagina |
| Nod fără nume | numele fișierului din export e „fara-nume-<sfârșit de id>” |
| Două noduri cu același nume simplificat și aceleași ultime 12 caractere de id | s-ar scrie peste același fișier (ultimul câștigă); în datele de demo nu se întâmplă |
| Tip fără niciun nod (de exemplu cazuri) | nu apare în linia de numărători de pe pagină; apare cu 0 în `LEGENDA.md` |
| Organizator care cere exportul | primește zip fără plată și fără date personale |
| Rol „post” care cere `/consola/creierul` | 403 „Rolul tău nu are acces la această pagină.” |
| Sesiune expirată (rol cu link revocat) | pagina o consideră fără drept: 404; exportul 403 „Neautorizat.” |
| Eveniment pregătit activ | cardul „Pagina asta arată doar evenimentul de demo” |

### 6.3 Precizări

Precizările câștigă în fața secțiunilor de mai sus dacă se contrazic.

1. **Data în limba engleză.** Datele scrise de semnale (termenul unei sarcini, „De la 8 iulie, 20:00 la …”) folosesc mereu numele de lună românești, și în engleză; doar cuvintele din jurul lor se traduc. Așa e în aplicația actuală și testele nu cer altfel.
2. **Cifra „urgent”.** Cardul „Urgent” numără rânduri cu gravitatea 3, nu semnale; un grup cu 5 sarcini peste termen e 1.
3. **Titlul unei contradicții.** Pe pagină titlul vine din numele regulii („Contradicție · Taxă: check-in”), nu din titlul semnalului („Contradicție la „checkin.fee””). Titlul semnalului rămâne în date (și în rezumatul în engleză din glosar) pentru consumatori care nu au numele regulii.
4. **Un semnal fără sursă tradusă.** Nu există: cele 7 surse au etichetă în ambele limbi.
5. **Documente „real”.** Contradicțiile se caută doar în documentele din setul „inventat”; documentele „real” sunt un test de extragere, nu ceva de arătat pe scenă.
6. **Numele zip-ului.** Fișierul se numește `scena-creierul-demo.zip` (numele vechi al produsului); se păstrează exact.
7. **Insigna „date personale, demo”.** Se arată doar când nodul are parte personală și sesiunea e a proprietarului; organizatorul nu o vede și nu vede datele.
8. **Comparația de text a termenelor.** `due_at` poate fi o zi („2027-07-07”) sau o oră locală („2027-07-07T10:00”); pentru ordonare se compară ca text, așa că o zi fără oră se sortează înaintea orei aceleiași zile.
9. **`/consola` nu mai are pagină.** Dacă un builder vrea o pagină de start a consolei, ea este `/control` (modulul 08). Nu trebuie creată o a doua.
10. **Ordine stabilă.** Două semnale cu aceeași gravitate, același `pinned`, același termen și același titlu se ordonează după `id`.
11. **Numele paginii în filă.** Titlurile „Ce arde azi” și „Creierul” se traduc în filă (EN „What is burning today”, „The brain”) conform listei de titluri a aplicației ([03 Cadru, limbă, tur](03-cadru-limba-tur.md)).
12. **Dimensiunea exportului.** Cifrele de megaocteți din 4.6.4 sunt orientative, nu criterii de acceptare.

## 7. Criterii de acceptare

Datele de test sunt cele din 4.6.

### 7.1 Grupul de teste „semnalele «Ce arde azi»”

- Dacă magazinul e gol, atunci lista de semnale e goală.
- Dacă magazia are documentele inventate de demo, atunci există exact 4 semnale „juridic”, toate cu gravitatea 3, `href` /consola/juridic și `due_at` gol.
- Dacă se citesc cheile regulilor din cele 4 semnale, atunci ele sunt „age”, „checkin.fee”, „personalize.deadline”, „refund.deadline”.
- Dacă se citesc titlurile, atunci sunt „Contradicție la „age””, „Contradicție la „checkin.fee””, „Contradicție la „personalize.deadline””, „Contradicție la „refund.deadline””.
- Dacă se citește detaliul contradicției „age”, atunci e „16 în Regulamentul Festivalului Marea Albastră 2027 și 18 în Regulamentul campaniei Valul de Vară”.
- Dacă se ingerează „Document nou” cu două reguli neconfirmate, atunci apare un semnal de gravitate 1 „Reguli de confirmat în „Document nou”” cu `href` /consola/juridic și detaliul care conține „2 reguli”.
- Dacă se pun două întrebări care nu au răspuns (una „no_rule”, una „conflict”), atunci apar două semnale de suport cu gravitățile 2 și 3, toate cu `href` /consola/suport, iar cel de 3 are detaliul care conține „se contrazic”.
- Dacă toate cazurile de suport se închid, atunci niciun semnal de suport nu mai rămâne.
- Dacă magazia de demo are un clip marcat, atunci apare „1 clip așteaptă moderarea” (gravitate 2); dacă se marchează încă unul, atunci titlul devine „2 clipuri așteaptă moderarea” și `href` e „/consola/clipuri?c=<campania codificată>”; dacă toate clipurile devin „cleared”, atunci niciun semnal de clipuri.
- Dacă există o încercare oprită și nicio lansare activă, atunci niciun semnal anti-fraudă; dacă lansarea pornește cu un minut înainte, atunci apare „Lansare în desfășurare: 1 încercare oprită” (gravitate 2, `href` /consola/anti-frauda); dacă încercarea e deblocată, atunci semnalul dispare.
- Dacă trei încercări au trei e-mailuri și același dispozitiv, atunci apare „Rețea de 3 conturi legate între ele” (gravitate 2, `href` /consola/anti-frauda).
- Dacă sarcinile au termenele 2026-11-25T10:00, 2026-11-28T12:00, 2026-11-29T12:00, 2026-12-30T00:00 și una făcută, la 2026-11-26T12:00, atunci apar exact trei semnale de logistică: (3, 2026-11-25T10:00), (2, 2026-11-28T12:00), (2, 2026-11-29T12:00), cu titlurile „Sarcină întârziată: Sarcina t1” și „Sarcină în următoarele 3 zile: Sarcina t2” și `href` /consola/logistica.
- Dacă un concert e mutat în ultimele 24 de ore și doi fani au bilet pentru ziua aceea, atunci apare „Program mutat: Trupa Nisipul Cântă”, gravitate 1, detaliul „De la 8 iulie, 20:00 la 8 iulie, 20:30. 2 fani anunțați.” și `href` /consola/suport; dacă se trec 25 de ore, atunci semnalul dispare.
- Dacă o lansare pregătită are puncte nerezolvate, atunci apare „Lansarea „Festivalul de Test 2027” nu e pregătită” (gravitate 1) cu `href` care începe cu /consola/lansare?cod= și are un singur parametru, iar id-ul din `href` reface id-ul semnalului; detaliul conține „reguli de confirmat”.
- Dacă o lansare are reguli neconfirmate, atunci regulile ei nu apar și ca „Reguli de confirmat” la Juridic.
- Dacă magazia are stoc fără oferte, atunci apare un singur semnal „9 articole au stoc și nicio ofertă acceptată”, gravitate 1, `href` /consola/recomandari.
- Dacă se compară semnalele două câte două, atunci gravitatea nu crește niciodată; în gravitatea 3, termenele sunt 2026-11-20T00:00, 2026-11-24T00:00 și apoi patru fără termen, iar cele fără termen sunt în ordine alfabetică românească după titlu.
- Dacă semnalele se calculează de două ori pe aceeași magazie, atunci jurnalul nu primește nicio intrare și id-urile sunt aceleași și unice.
- Dacă se citește eticheta fiecărei surse, atunci toate cele 7 au o etichetă în română.

### 7.2 Grupul de teste „sarcinile unei hotărâri stau într-un rând”

- Dacă o hotărâre a trimis 5 oameni (2 peste termen) și mai există o sarcină fără hotărâre, atunci lista are un grup cu 5 copii și un rând simplu pentru sarcina rămasă.
- Dacă se citește grupul, atunci are `decision_id` „decision:7”, titlul comun, gravitatea 3, 2 întârziate, `href` „/consola/decizii?punct=sector-1” și `what` „Zona Beach, Please! Stage: incident raportat din teren”.
- Dacă se citesc gravitățile copiilor, atunci sunt 2, 2, 2, 3, 3.
- Dacă se numără rândurile, atunci sunt 2 probleme, 6 sarcini, 1 grup, iar pe gravități 1 → 0, 2 → 1, 3 → 1.
- Dacă se cere rezumatul zilei, atunci numără 2 rânduri și începe cu „Azi sunt 2 semnale”.
- Dacă hotărârea are o singură sarcină deschisă, atunci toate rândurile sunt simple și ordinea e cea a semnalelor.
- Dacă limba e engleza, atunci „Mergi la Zona Beach, Please! Stage și ajută la degajarea fluxului” devine „Go to Zona Beach, Please! Stage and help clear the flow”, iar „Sarcină întârziată: …” devine „Overdue task: …”.
- Dacă se citește textul paginii, atunci titlul unei contradicții folosește numele regulii („Contradicție · Taxă: check-in”), iar termenul unui copil de grup se scrie o singură dată.
- Dacă limba e engleza, atunci „Hotărâre din Event Control: x” devine „Decision from Event Control: x”.

### 7.3 Grupul de teste „rezumatul zilei”

- Dacă nu există semnale, atunci rezumatul e „Azi nu arde nimic. Nicio contradicție, niciun caz deschis și nicio sarcină întârziată. Poți lucra la ce ai planificat.”.
- Dacă există semnale, atunci rezumatul are trei propoziții, conține „sunt <total> semnale” și „<urgente> sunt urgente”, e identic cu textul calculat și toate numerele lui sunt cele calculate.
- Dacă se adună numărătorile pe sursă, atunci suma lor e totalul, iar sursa cea mai încărcată există.
- Dacă scriitorul folosește doar numerele calculate, atunci textul lui e păstrat.
- Dacă scriitorul inventează un număr, atunci rămâne textul calculat.
- Dacă scriitorul întoarce gol sau aruncă o eroare, atunci rămâne textul calculat.

### 7.4 Grupul de teste „rezumatul se ține 60 de secunde”

- Dacă pagina se încarcă de două ori în 30 de secunde, atunci modelul e cerut o dată și textul e același.
- Dacă trece mai mult de un minut, atunci modelul e cerut din nou.
- Dacă modelul cade, atunci nu e cerut din nou la fiecare încărcare în minutul următor; textul e totuși nevid, iar motivul de rezervă e „other”.
- Dacă nu există scriitor, atunci nu există motiv de rezervă.

### 7.5 Grupul de teste „numărătorile de azi”

- Dacă magazinul e gol, atunci numărătorile sunt 0, 0, 0, 0.
- Dacă în ziua de 2026-11-27 se cumpără 2 bilete, se pune o întrebare, se acceptă o ofertă și se citesc 3 clipuri, atunci numărătorile zilei sunt bilete 2, întrebări 1, oferte 1, clipuri 3.
- Dacă se cer numărătorile pentru ziua dinainte, atunci rămân cele inițiale (clipurile citite = numărul de clipuri, întrebări 0).
- Dacă se cer pentru 2026-11-27 00:00, înainte de acțiuni, atunci toate sunt 0 (numărătoarea nu se uită după „acum”).

### 7.6 Grupul de teste „engleza pentru «Ce arde azi»”

- Dacă rezumatul are 0, 1 sau mai multe semnale, atunci toate cele trei forme sunt cunoscute de glosar.
- Dacă rezumatul are 7 semnale, 5 urgente, 4 de la Juridic, prima sursă Logistică, atunci în engleză e „Today there are 7 signals, and 5 are urgent. Most come from Legal: 4 signals. Start with Logistics, because that is where it is most serious.”.
- Dacă rezumatul are 1 semnal, atunci în engleză începe cu „Today there is one signal, and one is urgent.”.
- Dacă titlul e „Contradicție la „age””, atunci în engleză e „Contradiction on "age"”.
- Dacă titlul e „Duo Umbrela Roșie întârzie 20 de minute”, atunci în engleză e „Duo Umbrela Roșie is 20 minutes late”; cu „1 minut” devine „is 1 minute late”.
- Dacă limba e româna, atunci textul rămâne neschimbat; dacă propoziția nu e în glosar, atunci rămâne neschimbată.
- Dacă textul e „Bar 3: stoc scăzut”, atunci în engleză e „Bar 3: low stock”; „Problema apare la Comandă. Decide: Director financiar, Larisa Scânteieru.” devine „The problem appears at Comandă. Decides: Director financiar, Larisa Scânteieru.”; „Mută cu 20 de minute” devine „Move by 20 minutes”; „Ceva: altceva” rămâne neschimbat și nu e „cunoscut”.

### 7.7 Grupul de teste „un anunț de artist în vârful listei”

- Dacă un artist anunță că anulează, atunci primul semnal al listei are `id` „incident:<id raport>”, gravitate 3, sursă logistică, `href` „/consola/incident/<id raport>” și titlul „Trupa Nisipul Cântă nu mai poate ajunge”, deși contradicția de vârstă de gravitate 3 exista deja.

### 7.8 Grupul de teste „creierul: un index legat”

- Dacă se construiește indexul magaziei de control, atunci există noduri de tip persoană, post, departament, loc, firmă, contract, stoc și act, și numărul de persoane e egal cu numărul de posturi.
- Dacă se construiește indexul de două ori pe același magazin neschimbat, atunci se întoarce același index.
- Dacă se caută numele titularului unui post, atunci primul rezultat e persoana lui și are o legătură ieșită spre postul ei; locul postului are o legătură intrată dinspre post.
- Dacă subiectul e „lumini la scena”, atunci rezultatul e dep-32 cu un șef; dacă subiectul e „ceva fără sens”, atunci nu există rezultat.
- Dacă se face exportul fără plată, atunci numărul de fișiere e numărul de noduri plus 1, o notă de persoană începe cu `---`, conține o legătură `[[...|...]]` și `demo: true`, și niciun fișier nu conține „tarif_pe_ora_demo”; cu plată, cel puțin un fișier îl conține; începutul zip-ului e „PK”.

### 7.9 Grupul de teste „creierul ține fiecare câmp din catalog”

- Dacă se ia a doua înregistrare din fiecare entitate (persoană, post, departament, echipă, direcție, firmă, contract, factură, buget, transport), atunci fiecare câmp întrebabil e în faptele nodului sau în partea personală (cu sau fără sufixul `_dosar`).
- Dacă se compară partea personală a unui executant, atunci conține nașterea, telefonul de serviciu, e-mailul de serviciu, numărul contractului și baza de plată, iar faptele nu conțin nașterea; exportul organizatorului nu conține niciun „personal_…” și niciun „@scena-demo.example.test”; exportul proprietarului conține „personal_date_of_birth” și e-mailurile.
- Dacă se citește contractul `contract:ctr-033`, atunci are `number` „CTR-2026-033”, `signed_at` care conține „aprilie 2026” și o legătură „semnat pentru organizator de” spre o persoană.
- Dacă se iau toate cheile din fapte și din partea personală a tuturor nodurilor, atunci pentru româna și engleză fiecare are un nume fără liniuță jos, iar numele englezesc nu are diacritice.

### 7.10 Grupul de teste „paznicii și meniul”

- Dacă se citește pagina „Ce arde azi”, atunci cere singură dreptul de „harta”.
- Dacă se cere calea `/consola`, `/consola/semnale`, `/consola/punct/scena-1`, `/consola/departament/dep-63`, `/consola/post/30a.1`, `/consola/decizii`, `/consola/structura`, atunci organizatorul o deschide și niciun alt rol nu o deschide.
- Dacă un rol „post” cere `/consola/creierul`, atunci e refuzat.
- Dacă se citește meniul, atunci „Ce arde azi” duce la `/consola/semnale` și este a doua intrare din „Acum”; „Creierul” e a cincea din „Platformă”; meniul are 29 de intrări, iar căile nu s-au schimbat.
- Dacă se citește pagina Creierului, atunci conține rândul pliat „Despre această pagină”.

### 7.11 Scenariul de browser 23 (QM, partea „Ce arde azi” și Creierul)

- Dacă se trimit oameni în teren cu o comandă a lui QM și se deschide „Ce arde azi”, atunci primul link `sem-place` are `href` care începe cu `/control?loc=` sau `/control?zona=`.
- Dacă se deschide `/consola/creierul?q=Lumini`, atunci pagina `creierul` e vizibilă și există cel puțin un `creierul-hit`.
- Dacă se cere `/consola/creierul/export`, atunci răspunsul e 200 cu `content-type` care conține `application/zip`.

### 7.12 Scenariul de browser 26 (dosar și QM)

- Dacă proprietarul deschide `/consola/creierul?q=Paula`, atunci există un `creierul-hit` și un `creierul-personal` vizibil; exportul răspunde 200.

### 7.13 Scenariul de browser 27 (integrare, meniu, telefon)

- Dacă se deschide consola pe ecran lat, atunci bara laterală are cele 29 de legături din cele cinci grupuri, între ele `/consola/semnale`.
- Dacă ecranul e de telefon, atunci bara de jos are exact legăturile „Event Control”, „Ce arde azi”, „Mesaje” și butonul „Mai mult”; pe o pagină din alt grup „Mai mult” e marcat.
- Dacă se apasă „Ce arde azi” în foaia „Mai mult”, atunci URL-ul devine `/consola/semnale`, foaia se închide, fila „Ce arde azi” are `aria-current="page"` și „Mai mult” nu mai e marcat; pagina nu are scroll orizontal.

## 8. Prompt de construcție

> Construiește modulul 09 al aplicației Cue Drop: „Ce arde azi” (`/consola/semnale`), „Creierul” (`/consola/creierul`, plus exportul zip `/consola/creierul/export`) și redirecționarea `/consola`. Modulele deja construite: 01 (poarta și rolurile), 02 (magazia de date și jurnalul), 03 (cadrul: meniu cu cinci grupuri, tab-bar de telefon, RO/EN), 05 (evenimente, cardul „Pagina asta arată doar evenimentul de demo”), 06 (structura, registrul deciziilor, locurile), 08 (Event Control: pagina `/control`, starea cu problemele tratate), 12 (oamenii și catalogul de câmpuri al dosarului), 15 și 16 (firme, contracte, facturi, bugete, stoc, salarizare), 18, 19, 20, 21, 23 și 32 (sursele semnalelor). Urmează [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).
>
> Pași, în ordine:
> 1. Redirecționarea `/consola` către `/control` cu `punct` și `dep` păstrate (secțiunea 3.1, CON-01).
> 2. Calculul semnalelor: cele 11 generatoare din CON-11 … CON-21, adunarea în ordinea CON-10, sortarea CON-08, ceasul CON-09, trunchierea CON-23, pluralul CON-24, ID-uri stabile CON-22. Doar citire din magazie (CON-03).
> 3. Gruparea sarcinilor unei hotărâri și cifrele listei (CON-25 … CON-28, 4.3).
> 4. Numărătorile zilei din jurnal (CON-29, 4.4).
> 5. Rezumatul zilei: textul calculat (CON-30, CON-31), rescrierea opțională cu Claude cu validarea numerelor, păstrarea de 60 de secunde și nota de rezervă (CON-32 … CON-34, 5.7, 6.1). Fără cheie totul funcționează din reguli.
> 6. Pagina „Ce arde azi”: antet, rând pliat, patru cifre, panou „Semnale” cu rânduri simple și rânduri de grup, panou lateral (secțiunea 3.2, testid-urile din tabele); română și engleză cu glosarul 5.6 și numele regulilor 5.5.
> 7. Indexul Creierului: cele 18 tipuri, ID-urile, legăturile, câmpurile din catalog, partea personală (CON-41 … CON-45, 5.8, 5.9, 4.6.5).
> 8. Căutarea (CON-46), dirijarea după subiect (CON-53, 4.6.6) și pagina Creierului: cifre, căutare, rezultate cu legături, partea personală doar pentru proprietar, română și engleză (secțiunea 3.3, 5.10).
> 9. Exportul Obsidian: notele (5.11), legenda, zip-ul stored (5.12), antetele din 3.4; organizatorul nu primește plata și datele personale (CON-51).
> 10. Acces: poarta, verificarea în pagină (404) și în rută (403 „Neautorizat.”), cardul „doar evenimentul de demo” (secțiunea 2, CON-02, CON-05).
> 11. Telefon (< 768 px): rânduri verticale, cifre pe 2 coloane, tabele ca liste; fără scroll orizontal.
>
> Reguli care nu se negociază: nimic nu se stochează și pagina nu scrie în magazie sau în jurnal; nu inventa cifre și nu pune numere necalculate în rezumat; nu pune date personale sau plată în vederea organizatorului sau în exportul lui; nu folosi liniuțe lungi; diacriticele ș și ț cu virgulă; textele de interfață exact ca în secțiunea 3; `data-testid` exact ca în tabele; fiecare număr din secțiunea 5 se respectă la unitate.
>
> Scrie teste pentru fiecare linie din secțiunea 7, folosind datele din 4.6; ai terminat când toate trec.

## 9. Prioritate la demo

**Important.** „Ce arde azi” arată într-o singură privire că aplicația e un sistem viu, nu un set de pagini, și reia în câteva secunde ce s-a întâmplat în Event Control și în mesajele artiștilor; Creierul arată legăturile dintre tot și exportul în Obsidian e un moment de demo. Nu e obligatoriu, fiindcă Event Control și QM duc povestea principală, dar un eveniment fără „Ce arde azi” pierde coerența.

| Nivel | Ce intră | Ore cu AI |
|---|---|---|
| Minim | `/consola` redirecționat; „Ce arde azi” cu semnalele din juridic (contradicții), logistică (sarcini) și anunțurile artiștilor; ordonare după CON-08; cele patru cifre; rezumatul calculat (fără Claude); numărătorile zilei; română | 4 |
| Bun | toate cele 11 semnale; gruparea sarcinilor unei hotărâri; engleză cu glosarul; Creierul cu index pe tipurile principale (persoane, posturi, departamente, locuri, firme, contracte), căutare și legături; accesul corect (404, 403) | 8 |
| Complet | rescrierea rezumatului cu Claude (validare de numere, păstrare 60 s, note de rezervă); Creierul cu toate cele 18 tipuri, catalogul complet de câmpuri în română și engleză, partea personală doar pentru proprietar; exportul Obsidian cu zip, legenda și plata; dirijarea după subiect pentru QM; telefon; testele din secțiunea 7 | 12 |
