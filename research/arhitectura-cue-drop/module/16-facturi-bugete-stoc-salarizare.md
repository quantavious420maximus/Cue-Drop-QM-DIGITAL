# Modulul 16: Facturi, bugete, stoc și salarizare

Prioritate la demo: **bonus**. Depinde de: [15 Firme și contracte](15-firme-contracte.md) (firmele, contractele și paginile lor; facturile, bugetele și problemele de aici se leagă de ele). Folosește și: [02 Magazia de date](02-magazie-date.md) (colecțiile, jurnalul, contoarele), [06 Structura și deciziile](06-structura-decizii.md) (posturile, departamentele, locurile, registrul deciziilor), [08 Event Control](08-event-control.md) (ceasul simulat, telemetria, panourile unui loc, fila „Financiar” a problemelor), [10 QM](10-qm.md) (întrebări și cereri de marfă despre stoc și conturi), [12 Oameni](12-oameni.md) (titularii posturilor și tariful din dosarul persoanei), [13 Departamente și arborele echipei](13-departamente-echipa.md) (legături către facturile și bugetul unui departament), [17 Venituri, parteneri și raport](17-venituri-parteneri-raport.md) (sfaturi de reaprovizionare care scriu aceleași cereri de marfă).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md).
Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; după ele, între paranteze, stă varianta englezească din dicționar (cheia de limbă RO/EN). Sumele sunt păstrate în **bani întregi** (1 leu = 100 bani); în text, „bani” înseamnă unitatea internă și „lei” înseamnă ce vede omul. `<...>` într-un șablon este un loc rezervat, descris în cuvinte. Numele cu litere mici și liniuță jos (de exemplu `work_point_id`) sunt denumiri de câmpuri sau de chei de date alese de noi; nu sunt cod. Ziua „de referință” (26 noiembrie 2026) este ziua în jurul căreia sunt construite toate datele demo ale conturilor. „Financiar” înseamnă cele patru departamente financiare (13, 14, 15, 16), nu pagina cu același nume din meniu. Atributele `data-testid` care apar sunt cele pe care aplicația de referință le are; unde nu există unul, textul spune așa.

## 1. Scop

Modulul adaugă consolei patru pagini de „conturi”, toate numai pentru organizator și proprietar, cu sume inventate (demo) și calcule reale:

1. **Facturi** (`/consola/facturi`): lista facturilor contractelor, cu starea fiecăreia (emisă, aprobată, plătită, restantă), cu filtru după stare și după departament, și cu **două aprobări în lanț** (șeful departamentului contractului, apoi Financiar) urmate de **plată** (sau de încasare, pentru contractele de concesiune). Fiecare treaptă scrie o decizie în registrul deciziilor și o linie în jurnal. În demo nu se mișcă niciun ban.
2. **Bugete** (`/consola/bugete`): pentru fiecare departament, cât i s-a alocat, cât au angajat contractele lui care nu sunt ciorne, cât s-a plătit și cât a rămas; departamentele care au angajat mai mult decât li s-a alocat sunt marcate.
3. **Stoc** (`/consola/stoc`): stocul de la baruri și standuri, produs cu produs (cât e pe raft, pragul, ritmul pe oră, cât ajunge), calculat din mulțimea din jurul locului și din programul zilei; cereri de reaprovizionare care sunt propuneri în registrul deciziilor, aprobate de postul de deasupra, cu livrare după 30 de minute.
4. **Salarizare** (`/consola/salarizare`, plus fișierul `/consola/salarizare/export`): o **ciornă** de calcul al plății pe cele 5 zile ale festivalului, din turele pe care posturile le au deja, cu totaluri pe firmă (angajatorul postului) și pe departament și un export CSV. Nu este stat de plată.
5. **Problemele de conturi**: o factură restantă (pe departament) și un buget depășit (pe departament) apar în Event Control, în fila „Financiar”, prin același model de „probleme” ca cele de pe teren. Se calculează la fiecare citire, nu se stochează.
6. **Panoul unui loc**: pentru un loc sau o zonă, un bloc compact cu firmele și contractele de acolo, restanțele și stocul de la barurile și standurile din acel loc, tăiat pe ce are voie să vadă sesiunea.
7. **Datele de pornire ale conturilor** (facturile și bugetele, peste firmele și contractele din modulul 15), construite determinist din structura evenimentului, versionate, fără să strice ce au aprobat sau plătit oamenii.
8. **Un singur număr pentru stoc**: nivelul unui bar sau stand din Event Control este media ponderată a produselor lui, aceeași cifră peste tot, la același moment.

### Non-scopuri

- Nu mută bani: plata și încasarea sunt înregistrări (o decizie, o linie de jurnal, o dată), nimic mai mult. Nu există bancă, card, factură fiscală reală, e-Factura sau cod fiscal real.
- Nu emite facturi noi, nu editează sume și nu șterge facturi din interfață. Facturile vin din datele de pornire.
- Nu editează bugetele (alocarea nu se schimbă din interfață) și nu creează departamente.
- Nu este un stat de plată, nu calculează contribuții, impozite sau concedii și nu dă sfat juridic sau contabil. Tarifele sunt inventate.
- Nu are formular de „pierdere” sau „corecție” de stoc: regula există în domeniu (secțiunea 5.4), dar nicio pagină și nicio rută nu o apelează.
- Nu gestionează firmele și contractele (modulul 15), nici veniturile (modulul 17), nici coada de probleme din Event Control (modulul 08); aici sunt doar datele și regulile lor din partea conturilor.
- Nu are teste de browser proprii: aplicația de referință nu are scenariu de browser pentru aceste pagini; criteriile din secțiunea 7 vin din testele unitare și din testele de structură ale paginilor.
- Nu folosește servicii externe (secțiunea 6.1).

## 2. Cine îl folosește

Matricea completă de acces este în [../05-roluri-si-acces.md](../05-roluri-si-acces.md). Aici, ce contează pentru acest modul:

| Rol | Acces | Ce vede / face | Limite |
|---|---|---|---|
| Proprietar (sesiunea cu parolă) | Toate cele patru pagini, exportul CSV, toate acțiunile | Vede toate conturile; aprobă, plătește, cere și decide marfă „în numele” postului pe care îl numește regula (secțiunea 5.2, 5.3) | Nicio limită de rol; fiecare acțiune se scrie în registru sub numele postului, nu sub „proprietar” |
| Organizator (rol cu cod QR) | Aceleași pagini, același export, aceleași acțiuni | La fel ca proprietarul | Fiecare formular verifică rolul din nou pe server (răspuns „Rolul tău nu are voie să facă asta.” dacă nu e organizator sau proprietar) |
| Post, șef de departament financiar (de exemplu Trezorier-șef) | **Nu** deschide paginile (poarta răspunde 403) | Prin API (secțiunea 5.12) vede **toate** conturile (firme, contracte, facturi, bugete) și panourile locurilor din domeniul lui; vede problemele de conturi în Event Control; QM îi răspunde | Nu poate aproba și nu poate plăti din interfață (paginile nu sunt ale lui) |
| Post, șef de departament sau director de direcție | Nu deschide paginile (403) | Prin API vede conturile **departamentelor pe care le deține întregi** (propriul departament; directorul, toate departamentele direcției lui); vede problemele de conturi ale departamentului lui | Un șef de alt departament nu vede nici linia estompată a problemelor altuia |
| Post, șef de echipă sau executant | Nu deschide paginile (403) | Prin API: nicio linie de conturi (liste goale); panoul locului lui arată doar stocul locului | Nu vede firme, contracte, facturi, restanțe |
| Client, artist, echipă, marketing | Nu deschide paginile (403 sau 404) | Nimic | Acțiunile răspund „Rolul tău nu are voie să facă asta.” |
| Fără sesiune | Redirecționare la `/parola` (poarta, modulul 01) | Nimic | |

Pagina `/consola/facturi` și celelalte trei verifică pe server dreptul „harta” (organizator sau proprietar); un rol fără drept primește pagina „nu există” (404) dacă ajunge până la pagină. Fișierul CSV răspunde 403 cu textul „Neautorizat.”.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (5), capturate din aplicația de referință:

- [/consola/bugete · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=22-2) · 1440x1829 · pagina 03 Bani
- [/consola/facturi · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=25-2) · 1440x1896 · pagina 03 Bani
- [/consola/salarizare · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=27-2) · 1440x947 · pagina 03 Bani
- [/consola/stoc · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=32-2) · 1440x1235 · pagina 03 Bani
- [/consola/salarizare [Total pe departament] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=176-2) · 1440x4514 · pagina 03 Bani
<!-- figma-end -->

Aspectul (culori, fonturi, tabele, insigne, panouri) este în [../03-design.md](../03-design.md). Aici sunt textele, ordinea și comportamentul.

### 3.0 Elemente comune ale celor patru pagini

**Titlul filei de browser:** „Facturi · Cue Drop” („Invoices · Cue Drop”), „Bugete · Cue Drop” („Budgets · Cue Drop”), „Stoc · Cue Drop” („Stock · Cue Drop”), „Salarizare · Cue Drop” („Payroll · Cue Drop”).

**Încărcare:** cât timp pagina se calculează, se vede scheletul de pagină al aplicației (același schelet ca la celelalte pagini ale consolei). Paginile sunt calculate la fiecare cerere (nu se păstrează în cache), fiindcă stocul urmează ceasul simulat.

**Antetul comun (de sus în jos):**

1. Titlul paginii (titlu de nivel 1) și, lângă el, o insignă galbenă („warn”): „Date de demo” („Demo data”). Pe salarizare insigna spune „Ciornă, neaprobată” („Draft, not approved”). În dreapta antetului poate sta o singură acțiune a paginii (doar salarizare: butonul de export).
2. Un rând cu: (a) **filele** conturilor, o navigație cu eticheta „Financiar” („Finance”), în ordinea „Firme” („Firms”), „Contracte” („Contracts”), „Facturi” („Invoices”), „Bugete” („Budgets”), „Stoc” („Stock”), „Salarizare” („Payroll”); fila paginii curente are marcajul „pagina curentă”; pe telefon filele stau pe un singur rând care se derulează lateral, cu fila curentă adusă în vedere; (b) doar pe „Facturi” și „Bugete” (și pe paginile din modulul 15), un formular de căutare (GET) cu o listă „Departament” („Department”): prima opțiune „Financiar: toate departamentele” („Finance: all departments”), apoi fiecare departament care are un buget sau un contract, scris „<cod> · <nume>” (de exemplu „47 · Crowd management”), sortate după acest text cu ordine numerică. Alegerea unei opțiuni **trimite formularul singură**; fără scripturi apare un buton „Arată” („Show”).
3. Sub rând, o secțiune pliată „Cum se citește” („How to read this”) care conține nota paginii (implicit „Toate sumele, tarifele și stocurile de pe aceste pagini sunt valori de demo, inventate.” / „Every amount, rate and stock level on these pages is a demo value, invented.”) și, dacă pagina are, o explicație proprie.

Filele păstrează alegerea de departament: dacă adresa are `?dep=<id>`, linkul fiecărei file devine `/consola/<pagină>?dep=<id>`. Formularul de departament trimite **doar** `dep`, deci resetează filtrul de stare al facturilor.

**Tabelele** (toate): un tabel cu antet lipit, rânduri subțiri, rând evidențiat la trecerea mouse-ului. Pe telefon (sub 768 px) fiecare rând devine două linii (nume, număr, o linie de rest, acțiunea); coloanele „de detaliu” se ascund. Unele tabele au limită de rânduri pe telefon (copiii arată „Arată încă N” după primele N rânduri; butonul are `data-testid` `table-more`, textul „Arată încă {n}” / „Show {n} more”) și o căutare („Caută în tabel” / „Search the table”, `data-testid` `table-search`, rezultat anunțat „Rânduri găsite: {n}” / „Rows found: {n}”, `data-testid` `table-search-status`) care apare doar când tabelul are peste 20 de rânduri și ascunde în pagină rândurile care nu conțin textul scris (fără cerere către server; o căutare activă desface și limita de pe telefon).

**Sume în liste:** în română, formatul „1.234,56 lei” (punct la mii, virgulă la zecimale, două zecimale), iar când suma e întreagă în lei se taie „,00” („416.600 lei”); în engleză, formatul monedei RON din localul en-GB („RON 416,600”, cu două zecimale doar dacă suma nu e întreagă). **Date în liste:** zi scurtă, de exemplu „25 oct. 2026” (ro-RO) și „25 Oct 2026” (en-GB), în fusul Europe/Bucharest. Limba vine din cookie-ul `scena_lang` (modulul 03).

**Fără drept:** pagina nu există (404) pentru o sesiune fără dreptul „harta”; formularele răspund „Rolul tău nu are voie să facă asta.” (și în engleză textul rămâne în română, vezi 6.3).

**Elemente cu `data-testid`:** în aplicația de referință, aceste pagini nu au identificatori proprii; singurii sunt cei ai componentelor comune de mai sus (`table-more`, `table-search`, `table-search-status`) și, pe salarizare, `tab-pe-firma` și `tab-pe-departament`. Un constructor poate adăuga identificatori proprii (de exemplu `inv-row-<id>`), dar testele din secțiunea 7 nu îi cer.

### 3.1 `/consola/facturi`

**Scop:** lista facturilor, cu aprobările în lanț și plata. Adresa acceptă `?stare=<deschise|restante|toate>` și `?dep=<id de departament>`. O valoare necunoscută la `stare` înseamnă „deschise”; un `dep` care nu e un departament existent înseamnă „toate departamentele”.

**De sus în jos:**

1. Antetul comun cu titlul „Facturi” („Invoices”), insigna „Date de demo”, filele, lista de departamente. În „Cum se citește”: nota implicită, apoi „{pay} de plătit, {collect} de încasat. Aprobare în două trepte: șeful departamentului, apoi Financiar; fiecare e o decizie în registru. Plata e o înregistrare de demo, nu mută bani.” („{pay} to pay, {collect} to collect. Approval takes two steps: the head of the department, then Finance; each is a decision in the register. The payment is a demo record and moves no money.”), cu {pay} și {collect} numărând **toate** facturile vizibile în vederea de departament (nu doar pe cele filtrate): în datele demo, 141 de plătit și 9 de încasat.
2. Panoul paginii: pe un rând, **filtrul** (o navigație cu eticheta „Filtru” / „Filter”, trei legături: „Neplătite” / „Unpaid” (valoarea `deschise`), „Restante” / „Overdue” (`restante`), „Toate” / „All” (`toate`); cea curentă are marcajul „pagina curentă”; legăturile sunt `/consola/facturi?stare=<f>` și, dacă e ales un departament, `&dep=<id>`) și, în dreapta, rezumatul „{n} facturi · {late} restante · {suma}” („{n} invoices · {late} overdue · {suma}”), calculat pe **toate** facturile vizibile, nu pe cele filtrate. În datele demo la ziua de referință: „150 facturi · 9 restante · 1.243.500 lei”.
3. Tabelul, cu coloanele (în ordine): „Factură” / „Invoice”, „Firmă și contract” / „Firm and contract”, „Sumă” / „Amount” (aliniată la dreapta), „Scadență” / „Due”, „Stare” / „Status”, „Aprobare” / „Approval”. Tabelul are căutare și, pe telefon, limită de 15 rânduri.
4. Sub tabel, dacă sunt mai mult de 150 de rânduri după filtru: „Primele {n} din {total}.” („The first {n} of {total}.”) cu n = 150. Se afișează cel mult 150 de rânduri.

**Rândul unei facturi (celulele):**

- „Factură”: numărul `DEMO-<nnnn>` (id-ul facturii fără prefixul `fct-`, de exemplu fct-0069 se scrie „DEMO-0069”); pe ecran lat, dedesubt, linia mică „de plătit, emisă {data}” („to pay, issued {date}”) sau „de încasat, emisă {data}” („to collect, issued {date}”), în funcție de tipul contractului (prestări = de plătit, concesiune = de încasat).
- „Firmă și contract”: numele firmei; pe ecran lat, dedesubt „<obiectul contractului>, <numele departamentului>”.
- „Sumă”: suma facturii în formatul de listă.
- „Scadență”: data scadenței (cu eticheta coloanei în față pe telefon).
- „Stare”: o insignă. Dacă factura are zile de întârziere: „restantă de 1 zi” („1 day overdue”) sau „restantă de {n} zile” („{n} days overdue”), roșie. Altfel numele stării: „Emisă” („Issued”, neutră), „Aprobată” („Approved”, accent), „Plătită” („Paid”, verde).
- „Aprobare”: sub forma unui text mic cu pasul (FAC-10), apoi **cel mult un buton**, mic, în aceeași culoare secundară (niciun buton nu are varianta „principal”): 
  - factura nu e plătită și **nu** are prima aprobare: „Aprobă (șef departament)” („Approve (head of department)”);
  - nu e plătită, are prima aprobare și nu are a doua: „Aprobă (Financiar)” („Approve (Finance)”);
  - nu e plătită și are ambele aprobări: „Marchează plătită” („Mark as paid”), iar pentru factura de încasat „Marchează încasată” („Mark as collected”).
  Textele pasului: „plătită” / „paid”; „aprobată de Financiar” / „approved by Finance”; „aprobată de șeful departamentului, urmează Financiar” / „approved by the head of the department, Finance is next”; „așteaptă șeful departamentului” / „waiting for the head of the department”.

**Acțiunea unui buton:** formular mic cu un singur buton; la apăsare butonul se dezactivează cât durează cererea; răspunsul serverului apare lângă buton, într-un text cu rolul „status”: verde, „Aprobat de {titlul postului}.” („Approved by {title}.”) sau „Înregistrat (demo, nu s-a mișcat niciun ban).” („Recorded (demo, no money moved).”); roșu, mesajul erorii (secțiunea 5.2). Pagina se reîmprospătează: rândul își schimbă starea, iar o factură plătită iese din filtrul „Neplătite”.

**Stări:**

- Gol: „Nicio factură cu filtrul ales.” („No invoice matches this filter.”), într-un bloc de stare goală sub tabel.
- Încărcare: scheletul de pagină.
- Eroare: mesajul serverului lângă buton; erorile de domeniu rămân în română și în varianta engleză (secțiunea 6.3).
- Telefon (sub 768 px): fiecare rând are două linii: numărul facturii, suma, un rând de rest (firma, scadența cu eticheta ei, starea) și acțiunea (pasul de aprobare cu butonul); liniile mici de sub „Factură” și „Firmă și contract” se văd doar pe ecran lat; cel mult 15 rânduri vizibile, apoi „Arată încă {n}”.
- Fără drept: 404.

**Ordinea rândurilor:** descrescător după zile de întârziere (restanțele cele mai vechi întâi), apoi crescător după scadență, apoi crescător după id.

### 3.2 `/consola/bugete`

**Scop:** bugetul fiecărui departament față de ce au angajat contractele lui. Adresa acceptă `?dep=<id>` (un singur rând).

**De sus în jos:**

1. Antetul comun, titlul „Bugete pe departament” („Budgets by department”). În „Cum se citește”: nota implicită, apoi „Alocat este ce i s-a dat departamentului; angajat, ce e prins în contractele lui care nu sunt ciorne; plătit, facturile plătite; rămas, alocat minus angajat.” („Allocated is what the department was given; committed, what its contracts that are not drafts hold; paid, the invoices paid; left, allocated minus committed.”)
2. Un panou cu rândul-sub-titlu: „Niciun departament nu a depășit bugetul.” („No department is over budget.”) dacă nu există depășiri; „1 departament a depășit bugetul și apare în Event Control, la Financiar.” („1 department is over budget and shows in Event Control, under Finance.”) pentru unul; „{n} departamente au depășit bugetul și apar în Event Control, la Financiar.” („{n} departments are over budget and show in Event Control, under Finance.”) pentru mai multe. Cu datele demo: n = 3.
3. Tabelul cu coloanele „Departament” / „Department”, „Alocat” / „Allocated”, „Angajat” / „Committed”, „Plătit” / „Paid”, „Rămas” / „Left”, „Stare” / „Status” (cele cu sume, aliniate la dreapta).

**Rândul unui departament:**

- „Departament”: numele departamentului ca legătură spre `/consola/departament/<id>` (modulul 13); dedesubt, pe ecran lat (ascunsă pe telefon), o bară de progres lată de cel mult 14 rem: umplerea = angajat împărțit la alocat, plafonat la 1 (0 dacă alocatul e 0), cu un minim vizibil de 1,5%; culoarea roșie dacă departamentul e depășit; eticheta pentru cititoarele de ecran „Angajat {pct}% din alocat” („{pct}% of the allocation committed”), cu pct = rotunjit la întreg al lui angajat/alocat × 100 (0 dacă alocatul e 0; poate depăși 100).
- „Alocat”, „Angajat”: sume (pe telefon cu eticheta coloanei în față). „Plătit”: sumă, doar pe ecran lat. „Rămas”: suma „alocat minus angajat”; **roșie** dacă e negativă; sumele negative se scriu cu semnul minus („-160.000 lei”).
- „Stare”: dacă e depășit, o insignă roșie „depășit cu {suma}” („over by {sum}”) cu suma = angajat minus alocat; altfel, text doar pentru cititoare de ecran: „în limită” („within budget”).

**Ordinea rândurilor:** după codul departamentului, cu ordine numerică („dep-13” înaintea lui „dep-25”). **Stări:** gol (un `dep` cu departament fără buget): tabel fără rânduri, fără mesaj propriu; încărcare: schelet; telefon: bara de progres se ascunde, „Plătit” se ascunde; fără drept: 404.

### 3.3 `/consola/stoc`

**Scop:** nivelul stocului la fiecare bar și stand, produs cu produs, și cererile de reaprovizionare. Adresa acceptă `?loc=<id de loc>` (de exemplu `bar-6`); un `loc` necunoscut sau lipsă înseamnă: primul loc care are cel puțin un produs sub prag, iar dacă nu e niciunul, primul loc din listă. Ancora `#detaliu` duce la panoul de detaliu.

**Aranjare:** pe ecran lat, două coloane (lista locurilor la stânga, 22 rem; detaliul la dreapta); pe ecran îngust, o coloană, cu **detaliul înaintea listei**.

**De sus în jos, antetul comun:** titlul „Stoc la baruri și standuri” („Stock at bars and stands”), insigna „Date de demo”, filele; **fără** listă de departamente. În „Cum se citește”: „Stocurile sunt simulate din mulțimea din jurul fiecărui loc și din programul zilei; nivelul unui loc din Event Control este calculat din produsele lui, nu e un al doilea număr.” („Stock is simulated from the crowd around each place and from the programme of the day; the level of a place in Event Control is computed from its products, it is not a second number.”)

**Panoul „Toate locurile” („All places”)** (titlul are id-ul `stoc-locuri`): tabel cu coloanele „Loc” / „Place”, „Nivel” / „Level” (dreapta), „Sub prag” / „Below threshold”. Rândurile sunt barurile și standurile, ordonate după id cu ordine numerică (bar-1 până la bar-8, apoi stand-1 până la stand-10). Fiecare rând: numele locului ca legătură `/consola/stoc?loc=<id>#detaliu` (cea aleasă are marcajul „curent”, iar rândul ei e evidențiat); nivelul rotunjit la procent întreg („90%”); dacă locul are produse sub prag, o insignă galbenă „{n} produse” („{n} products”), fără formă de singular (la 1: „1 produse”). Tabelul are limită de 15 rânduri pe telefon.

**Panoul de detaliu al locului ales** (două panouri, unul sub altul):

1. Titlul: „<nume loc>: <nivel>%” urmat, mic, de „(simulat)” („(simulated)”); sub titlu: „Unități: 3 × casă de marcat, 3 × dozator de bere, 2 × frigider.” („Units: 3 × till, 3 × beer tap, 2 × fridge.”) (numele unităților cu litere mici, traduse). Apoi **formularul de cerere**:
   - tabel cu coloanele „Produs” / „Product”, „Pe raft” / „On the shelf”, „Prag” / „Threshold”, „Pe oră” / „Per hour”, „Ajunge” / „Lasts”, „Cer” / „Ask for”;
   - rândul unui produs: numele (tradus în engleză din glosar: „Apă plată 0,5 L” = „Still water 0.5 L” etc., secțiunea 4.4); „Pe raft”: „<cantitate> / <capacitate> <unitate>” (de exemplu „61 / 1780 buc”; unitățile `buc` = „pcs”, `L`, `kg`), cu cantitatea în culoare de avertizare dacă produsul e sub prag; „Prag”: pragul în unități; „Pe oră”: ritmul în unități pe oră; „Ajunge”: „-” dacă nu se consumă nimic, „peste 16 h” („over 16 h”) dacă numărul de minute e 999 sau mai mult, altfel „<N> min”; „Cer”: un câmp numeric (întreg, minim 0, maxim capacitatea produsului, pas 1, text indicator „0”, aliniat la dreapta, cu eticheta pentru cititoare de ecran „Cantitate cerută, <nume produs>” / „Quantity asked for, <name>”), urmat de unitate; câmpul are numele `qty:<sku>`; **valoarea implicită** este „capacitate minus cantitate pe raft” (cel puțin 0) pentru produsele sub prag și gol pentru celelalte;
   - sub tabel: butonul „Cere reaprovizionare” („Request a restock”, dezactivat cât se trimite), nota „Cererea e o propunere în registrul deciziilor: marfa pleacă numai după ce o aprobă postul de deasupra.” („The request is a proposal in the decision register: the goods leave only after the post above approves it.”) și, când există, răspunsul serverului (verde: „Cererea {id} e scrisă, așteaptă decizia.” / „Request {id} is written and waiting for a decision.”; roșu: eroarea).
2. Panoul „Cereri de reaprovizionare la <loc>” („Restock requests at <place>”): dacă nu există cereri: „Nicio cerere încă.” („No request yet.”). Altfel, o listă, cea mai nouă cerere întâi (după `requested_at`), cu pe fiecare rând: „<id cerere>: <cantitate> <cod produs>, ...” (de exemplu „cerere-0001: 300 apa-plata”; se scriu **codurile** produselor, nu numele); o insignă: „așteaptă decizia” / „waiting for a decision” (galbenă), „aprobată” / „approved” (verde), „refuzată” / „refused” (roșie); un text mic „decizia <id decizie>” („decision <id>”) urmat, la cererile aprobate, de „, sosește <HH:MM>” („, arrives <HH:MM>”) cu ora livrării în ceasul simulat (câmpurile de oră UTC sunt ora de pe perete); la o cerere aflată în așteptare, două butoane: „Aprobă” („Approve”, varianta principală) și „Refuză” („Refuse”). Sub listă, dacă există cereri în așteptare **în toate locurile**: „{n} cereri așteaptă decizia, în toate locurile.” („{n} requests are waiting for a decision, across all places.”), fără formă de singular.

Răspunsul unui buton de decizie: verde „Aprobată, marfa e pe drum.” („Approved, the goods are on their way.”) sau „Refuzată.” („Refused.”); roșu, eroarea.

**Stări:** gol (nicio cerere): „Nicio cerere încă.”; încărcare: schelet; eroare: lângă buton; telefon: detaliul vine înaintea listei, tabelul formularului se derulează lateral; fără drept: 404. Dacă nu există niciun bar sau stand (magazie fără locuri), panoul de detaliu nu apare.

### 3.4 `/consola/salarizare`

**Scop:** ciorna plății pe cele 5 zile. Fără parametri de adresă.

**De sus în jos:**

1. Antetul comun: titlul „Salarizare” („Payroll”), insigna „Ciornă, neaprobată” („Draft, not approved”), în dreapta butonul-legătură „Descarcă CSV (ciornă)” („Download CSV (draft)”, varianta discretă) către `/consola/salarizare/export`; filele; **fără** listă de departamente. În „Cum se citește”: nota „Stare: ciornă de demo, nu este stat de plată. Tarifele pe rol sunt valori de demo, nu o grilă de salarii și nu sfat juridic sau contabil.” („Status: demo draft, this is not a payroll sheet. The rates by role are demo values, not a pay scale and not legal or accounting advice.”), apoi „Orele vin din turele pe care le au deja posturile (A: 8 h pe zi, B: 8 h pe zi, C: 8 h pe zi, birou: 9 h pe zi), înmulțite cu cele 5 zile ale festivalului. Tariful pe oră e al rolului (demo): direcție generală 120 lei, director de direcție 95 lei, șef de departament 70 lei, șef de echipă 45 lei, execuție 30 lei; tura C (noaptea) cu 25% mai mult.” În engleză: „The hours come from the shifts the posts already have (A: 8 h a day, B: 8 h a day, C: 8 h a day, birou: 9 h a day), multiplied by the 5 days of the festival. The hourly rate belongs to the role (demo): general management RON 120, division director RON 95, head of department RON 70, team lead RON 45, staff RON 30; shift C (the night) pays 25% more.”
2. O linie liniștită: „{n} posturi, {total} în total pentru cele 5 zile.” („{n} posts, {total} in all for the 5 days.”). Cu datele demo: „959 posturi, 1.633.500 lei în total pentru cele 5 zile.”
3. Două file (componenta de file calme, eticheta „Statul de plată, pe firmă sau pe departament” / „The payroll, by firm or by department”), una vizibilă pe rând, ambele montate; prima e implicită; o adresă cu ancora numelui unei file sau a unui element din ea o deschide:
   - „Total pe firmă (angajatorul postului)” („Total by firm (the employer of the post)”), `data-testid` `tab-pe-firma`: tabel cu „Angajator” / „Employer”, „Oameni” / „People”, „Ore” / „Hours”, „Total” (ultimele trei la dreapta); limită de 10 rânduri pe telefon.
   - „Total pe departament” („Total by department”), `data-testid` `tab-pe-departament`: tabel cu „Departament” / „Department”, „Oameni”, „Ore”, „Total”; cu căutare și limită de 10 rânduri pe telefon.
   Ambele sortate descrescător după total, apoi alfabetic (colație românească) după nume.

**Stări:** gol (nu există niciun post): tabele fără rânduri și „0 posturi, 0 lei în total pentru cele 5 zile.”; încărcare: schelet; telefon: filele se derulează lateral, tabele pe două linii; fără drept: 404. Nu există butoane de aprobare: ciorna nu se aprobă niciodată.

### 3.5 `/consola/salarizare/export` (fișier CSV)

Răspunsul la `GET`, doar pentru organizator și proprietar (altfel 403 cu corpul „Neautorizat.”). Formatul exact este în secțiunea 5.9. Nu are ecran.

### 3.6 Unde mai apar datele acestui modul

- **Event Control, fila „Financiar” a problemelor** (modulul 08): cartea unei probleme de tip „factură restantă” are legătura „către registru” `/consola/facturi?dep=<id departament>&stare=restante`; cartea unei probleme de „buget depășit” duce la `/consola/bugete?dep=<id departament>`. Titlul și textul problemelor sunt în secțiunea 5.10.
- **Panoul unui loc sau al unei zone** din Event Control (modulul 08) afișează blocul din secțiunea 4.7 (firme și contracte de acolo, restanțe, stoc).
- **Pagina unui departament** (modulul 13) leagă către `/consola/facturi?dep=<id>` și `/consola/bugete?dep=<id>`.
- **Meniul „Bani” al consolei** are intrarea „Financiar” spre `/consola/firme`; fila „Facturi”, „Bugete”, „Stoc”, „Salarizare” se ajunge prin filele din antet și prin cardurile de context ale altor pagini ale consolei („Facturile și starea lor.”, „Bugetul fiecărui departament.”, „Ce e pe stoc și ce trebuie comandat.”, „Orele și sumele pe luna în curs.”; în engleză „The invoices and their state.”, „The budget of every department.”, „What is in stock and what must be ordered.”, „The hours and the amounts of the current month.”).

## 4. Date

Entitățile comune (post, departament, loc de lucru, decizie, jurnal) sunt în [../04-date.md](../04-date.md) și în [06 Structura și deciziile](06-structura-decizii.md); firma și contractul sunt în [15 Firme și contracte](15-firme-contracte.md). Mai jos sunt câmpurile pe care acest modul le citește sau le scrie.

### 4.1 Factura (colecția „invoices”, cheia este `id`)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text `fct-` și patru cifre | da | Identificatorul facturii; numărul afișat este `DEMO-` și cele patru cifre | `fct-0069` (se afișează „DEMO-0069”) |
| `contract_id` | text, id de contract | da | Contractul căruia îi aparține; din el vin firma, departamentul, tipul (de plătit sau de încasat), locul | `ctr-025` |
| `issued` | zi `AAAA-LL-ZZ` | da | Data emiterii | `2026-09-25` |
| `due` | zi `AAAA-LL-ZZ` | da | Scadența; întotdeauna după `issued` | `2026-10-25` |
| `amount` | număr întreg, bani | da | Suma facturii | `41660000` (416.600 lei) |
| `status` | una dintre `emisa`, `aprobata`, `platita` | da | Starea **scrisă**. Valoarea `restanta` **nu se scrie niciodată** (FAC-05) | `emisa` |
| `approval_department` | obiect „aprobare” | nu | Prima aprobare (șeful departamentului contractului) | vezi mai jos |
| `approval_finance` | obiect „aprobare” | nu | A doua aprobare (Financiar); nu există fără prima | vezi mai jos |
| `paid_at` | moment ISO | nu | Momentul în care s-a înregistrat plata (ceasul real al cererii) | `2026-11-26T12:00:00.000Z` |
| `paid_decision_id` | text id de decizie sau nul | nu | Decizia care a înregistrat plata; nul la facturile din datele de pornire | `decizie-0003` |

**Aprobarea** (obiect încorporat în factură): `by_post_id` (postul care a aprobat), `at` (moment ISO al cererii), `decision_id` (id de decizie sau nul la cele din datele de pornire).

Starea derivată a unei facturi („emisă”, „aprobată”, „plătită” sau „restantă”) și zilele de întârziere se calculează la citire din `status`, `due` și ceasul conturilor (secțiunea 5.8).

### 4.2 Bugetul (colecția „budgets”, cheia este `department_id`)

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `department_id` | text, id de departament | da | Departamentul | `dep-47` |
| `allocated` | număr întreg, bani | da | Ce i s-a dat departamentului | `144000000` (1.440.000 lei) |

Restul (angajat, plătit, rămas) **nu se stochează**: se calculează din contracte și facturi (secțiunea 5.8).

### 4.3 Mișcarea de stoc și cererea de reaprovizionare

**Mișcarea de stoc** (colecția mișcărilor de stoc, cheia `id`, de forma `miscare-NNNN`, contor `stock_move_seq`):

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | `miscare-` și patru cifre | `miscare-0001` |
| `work_point_id` | text, id de bar sau stand | da | Locul | `bar-6` |
| `sku` | text | da | Codul produsului din lista locului | `apa-plata` |
| `at` | moment ISO | da | Momentul de la care se aplică; o livrare are `at` în viitor până sosește | `2026-07-09T22:30:00.000Z` |
| `qty` | număr întreg, unități | da | Pozitiv la livrare și corecție în plus; negativ la pierdere | `300` |
| `kind` | `livrare`, `corectie` sau `pierdere` | da | Felul mișcării | `livrare` |
| `request_id` | text sau nul | da | Cererea care a produs livrarea; nul la corecție și pierdere | `cerere-0001` |
| `by_post_id` | text sau nul | da | Postul care a decis livrarea sau a notat mișcarea | `F60` |

**Cererea de reaprovizionare** (colecția cererilor de stoc, cheia `id`, de forma `cerere-NNNN`, contor `stock_request_seq`):

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | `cerere-` și patru cifre | `cerere-0001` |
| `work_point_id` | text | da | Locul (bar sau stand) | `bar-6` |
| `lines` | listă de `{ sku, qty }` | da | Cel puțin o linie; fiecare `qty` este întreg, mai mare ca 0 și cel mult capacitatea produsului | `[{ "sku": "apa-plata", "qty": 300 }]` |
| `requested_by_post_id` | text | da | Postul care cere (regula, secțiunea 5.3) | `60b.1` |
| `requested_at` | moment ISO | da | Momentul cererii | `2026-07-09T22:00:00.000Z` |
| `status` | `ceruta`, `aprobata` sau `refuzata` | da | Starea | `ceruta` |
| `decision_id` | text, id de decizie | da | Propunerea din registrul deciziilor creată odată cu cererea | `decizie-0002` |
| `decided_by_post_id` | text sau nul | da | Cine a decis | `F60` |
| `decided_at` | moment ISO sau nul | da | Când s-a decis | `2026-07-09T22:00:00.000Z` |
| `delivery_at` | moment ISO sau nul | da | Când sosește marfa, la o cerere aprobată (decizie plus 30 de minute) | `2026-07-09T22:30:00.000Z` |

Mișcările și cererile **nu fac parte din datele de pornire** (sunt ce au făcut oamenii); datele de pornire le lasă goale.

### 4.4 Produsul unui loc și unitățile locului

Un produs al unui bar sau stand (nu se stochează; se calculează deterministic, secțiunea 5.5):

| Câmp | Tip | Sens | Exemplu |
|---|---|---|---|
| `sku` | text | Cod stabil al produsului | `bere-draft` |
| `name` | text | Numele afișat (în română; în engleză din glosarul de mai jos) | „Bere draft” |
| `unit` | `buc`, `L` sau `kg` | Unitatea; `buc` se afișează „pcs” în engleză, `L` și `kg` rămân | `L` |
| `capacity` | număr întreg, unități | Cât ține locul cel mult; multiplu de 10, cel puțin 10 | `1390` |
| `threshold` | număr întreg | **O cincime** din capacitate, rotunjită la întreg (jumătățile în sus) | `278` |
| `unit_cost` | bani | Ce costă o unitate organizatorul (valoare demo; nu se afișează în aceste pagini) | `520` |
| `pace` | număr zecimal | Cât de repede se vinde față de media locului (1 = media); media ponderată cu capacitatea a produselor unui loc este exact 1 | `1,305` |

**Tabelul de bază al unui bar** (zece produse; fiecare bar păstrează 7 până la 10 dintre ele):

| sku | nume | unitate | capacitate de bază | cost (bani) | ritm de bază |
|---|---|---|---|---|---|
| `apa-plata` | Apă plată 0,5 L | buc | 1800 | 90 | 1,35 |
| `limonada` | Limonadă 0,4 L | buc | 900 | 260 | 1,1 |
| `cola` | Cola 0,33 L | buc | 1500 | 190 | 1,2 |
| `bere-draft` | Bere draft | L | 1400 | 520 | 1,45 |
| `bere-sticla` | Bere la sticlă 0,5 L | buc | 1200 | 380 | 0,9 |
| `cidru` | Cidru 0,33 L | buc | 700 | 340 | 0,8 |
| `vin-spritz` | Vin spritz | L | 500 | 900 | 0,7 |
| `cocktail-mix` | Mix pentru cocktailuri | L | 400 | 1100 | 0,6 |
| `energizant` | Energizant 0,25 L | buc | 800 | 420 | 0,75 |
| `gheata` | Gheață | kg | 600 | 70 | 1,0 |

**Tabelul de bază al unui stand** (opt produse; fiecare stand păstrează 6 până la 8 dintre ele):

| sku | nume | unitate | capacitate de bază | cost (bani) | ritm de bază |
|---|---|---|---|---|---|
| `hotdog` | Hotdog | buc | 900 | 450 | 1,3 |
| `burger` | Burger | buc | 800 | 850 | 1,2 |
| `cartofi` | Cartofi prăjiți | kg | 400 | 600 | 1,35 |
| `paste` | Porție de paste | buc | 450 | 800 | 0,8 |
| `vegan-bowl` | Bol vegan | buc | 350 | 900 | 0,7 |
| `inghetata` | Înghețată | buc | 600 | 350 | 0,85 |
| `apa-stand` | Apă plată 0,5 L | buc | 1000 | 90 | 1,1 |
| `sosuri` | Sosuri și condimente | kg | 120 | 700 | 0,5 |

**Glosarul englezesc al produselor și unităților** (afișat când limba e engleza): „Apă plată 0,5 L” = „Still water 0.5 L”; „Limonadă 0,4 L” = „Lemonade 0.4 L”; „Cola 0,33 L” = „Cola 0.33 L”; „Bere draft” = „Draught beer”; „Bere la sticlă 0,5 L” = „Bottled beer 0.5 L”; „Cidru 0,33 L” = „Cider 0.33 L”; „Vin spritz” = „Wine spritz”; „Mix pentru cocktailuri” = „Cocktail mix”; „Energizant 0,25 L” = „Energy drink 0.25 L”; „Gheață” = „Ice”; „Hotdog” = „Hot dog”; „Burger” = „Burger”; „Cartofi prăjiți” = „Fries”; „Porție de paste” = „Pasta portion”; „Bol vegan” = „Vegan bowl”; „Înghețată” = „Ice cream”; „Sosuri și condimente” = „Sauces and condiments”; unitatea „buc” = „pcs”. **Unitățile unui loc** (echipamente): „Casă de marcat” = „Till”, „Dozator de bere” = „Beer tap”, „Plită sau gril” = „Hob or grill”, „Frigider” = „Fridge” (în liste, cu litere mici: „casă de marcat”, „dozator de bere”, „plită sau gril”, „frigider”).

### 4.5 Rândurile calculate (ce citesc paginile și API-ul)

**Rând de factură** (`InvoiceRow` în aplicația de referință): `invoice` (factura întreagă), `number` (`DEMO-nnnn`), `status` (starea derivată: `emisa`, `aprobata`, `platita` sau `restanta`), `direction` (`de_platit` sau `de_incasat`), `firm` (numele firmei), `department_id`, `department` (numele), `contract_subject`, `work_point_id`, `days_late` (întreg, 0 dacă nu e restantă), `step` (textul pasului de aprobare).

**Rând de buget** (`BudgetRow`): `department_id`, `department`, `allocated`, `committed`, `paid`, `left` (alocat minus angajat; negativ dacă s-a angajat mai mult), `over` (adevărat dacă angajat este strict mai mare ca alocat).

**Rând de firmă și rând de contract** (pentru API; paginile lor sunt în modulul 15): rândul de firmă are `firm` (firma), `department` (numele), `contracts` (câte contracte vizibile are), `value` (suma valorilor contractelor care nu sunt ciorne), `people` (câte posturi au câmpul „Angajator” egal cu numele firmei); rândul de contract are `contract`, `firm`, `department`, `owner` (titlul postului responsabil), `place` (numele locului), `invoiced` (suma facturilor contractului), `paid` (suma celor plătite).

**Stocul unui loc** (`PlaceStock`): `work_point_id`, `name`, `kind` (`bar` sau `stand`), `level` (0 până la 1, nivelul locului ca întreg), `rows` (lista produselor, mai jos), `units` (lista echipamentelor `{ name, count }`), `low` (câte produse sunt sub prag), `requests` (cererile locului, cea mai nouă întâi după `requested_at`).

**Rând de produs din stoc** (`StockRow`): `sku`, `name`, `unit`, `qty` (cantitate pe raft, întreg), `capacity`, `threshold`, `level` (0 până la 1), `low` (adevărat dacă `qty` ≤ `threshold`), `per_hour` (unități pe oră la ritmul de acum, întreg), `minutes_left` (minute până se termină, la ritmul de acum, sau nul).

**Rând de salarizare** (`PayrollRow`): `post_id`, `title`, `holder` (titularul, inventat), `level`, `department_id` (nul pentru directorii de direcție), `department` (numele departamentului sau, la cei fără departament, numele direcției), `employer`, `shift` (`A`, `B`, `C` sau `birou`), `days` (5), `hours`, `rate` (tarif pe oră, bani), `total` (bani). **Total pe grup** (`PayrollTotal`): `key`, `name`, `people`, `hours`, `total`.

### 4.6 Vederea asupra conturilor (cine vede ce)

Un obiect cu `all` (adevărat sau fals) și `departments` (mulțime de id-uri de departament). Două constante: „toate conturile” (`all` adevărat) și „niciun cont” (`all` fals, mulțime goală). Se construiește din **sfera** sesiunii (aceeași sferă ca în restul consolei, modulul 08): fără sferă înseamnă „niciun cont”; sfera de tip „toată organizația” (proprietar, organizator, directorul general) înseamnă „toate”; o sferă care deține întreg vreunul dintre departamentele 13, 14, 15, 16 înseamnă „toate”; altfel, departamentele pe care sfera le deține întregi. Un departament e **permis** dacă `all` e adevărat sau mulțimea îl conține. Paginile construiesc și vederea „conturile unui singur departament” (`?dep=`).

### 4.7 Panoul financiar al unui loc sau al unei zone

Obiectul pe care îl întoarce `scena_finPanel` (secțiunea 5.12), tăiat pe sesiune:

| Câmp | Tip | Sens |
|---|---|---|
| `id` | text | Id-ul cerut (loc sau zonă) |
| `name` | text | Numele afișat al locului sau al zonei |
| `kind` | `place` sau `zone` | Ce este `id` |
| `places` | listă de id-uri de loc | Locul însuși, sau locurile din zonă |
| `firms` | listă `{ id, name, kind, contracts, contact }` | Firmele de acolo (cele cu contract în loc și cele care lucrează în loc), `kind` este numele tipului firmei („Pază”, „Curățenie și sanitar”, „Catering”, „Tehnic”, „Medical”, „Transport”), `contracts` câte contracte vizibile are în loc, `contact` este „<nume>, <rol>” |
| `contracts` | listă `{ id, firm, subject, status, value, end, department, place }` | Contractele locului, `status` fiind numele („Ciornă”, „Semnat”, „În derulare”, „Încheiat”) |
| `overdue` | listă `{ id, number, firm, amount, due, days_late, department, place, incoming }` | Facturile restante ale acestor contracte, cele mai vechi întâi (apoi după id); `incoming` adevărat la facturile de încasat |
| `stock` | listă `{ work_point_id, name, level, low, products, low_products, units, open_requests }` | Fiecare bar și stand din loc care e al sesiunii; `products` = câte produse are, `low_products` = lista `{ name, qty, unit, threshold }` a produselor sub prag, `units` = textul „3 × casă de marcat, 3 × dozator de bere, 2 × frigider”, `open_requests` = câte cereri așteaptă decizia |
| `accounts` | adevărat sau fals | Adevărat dacă sesiunea vede cel puțin un departament cu conturi; fals pentru șef de echipă și executant (aceștia văd doar stocul) |
| `totals` | `{ contracts_value, overdue_amount }` | Suma valorilor contractelor care nu sunt ciorne și suma restanțelor din listă, în bani |

### 4.8 Problemele pe care le ridică conturile

Două tipuri, în același model ca problemele de teren din modulul 08 (câmpurile `key`, `kind`, `work_point_id`, `severity`, `since`, `headline`, `chain`, `suggested_actions`, `procedure_id`, plus `finance`): `factura_restanta` (ro: „factură restantă”, en: „overdue invoice”) și `buget_depasit`. Câmpul `finance` are `department_id`, `department` (numele), `amount` (bani) și `count` (câte facturi sau bugete stau în spate). Cheia este „factura_restanta:<id departament>” sau „buget_depasit:<id departament>”. Ambele sunt la locul `central`. `suggested_actions` este mereu gol și `procedure_id` este mereu nul. Regulile sunt în secțiunea 5.10.

### 4.9 Datele demo exacte

Tot ce urmează este valoarea din magazia de pornire a aplicației de referință (31 de teste o verifică direct sau indirect). Magazia de pornire are structura din [06](06-structura-decizii.md) (959 de posturi, 84 de departamente, 12 direcții), programul și starea de control din [08](08-event-control.md) (sămânța zilei este `20261212`) și firmele și contractele din [15](15-firme-contracte.md). Magazia de pornire are **zero decizii** și zero cereri de stoc și mișcări de stoc: prima decizie scrisă de modul este `decizie-0001`.

#### 4.9.1 Ziua de referință și ceasul conturilor

Ziua de referință este **2026-11-26**. Ceasul conturilor („acum” pentru facturi) pornește de la ceasul simulat al Event Control (momentul real plus decalajul ceasului demo, modulul 08) și îl mută pe calendarul conturilor: ziua de festival 1 (8 iulie 2026) devine 26 noiembrie 2026, a 2-a (9 iulie) 27 noiembrie, a 3-a (10 iulie) 28 noiembrie, a 4-a (11 iulie) 29 noiembrie, a 5-a (12 iulie) 30 noiembrie; ora e ora simulată. În afara celor cinci zile de festival, pe ceasul real, programul reia pe rând una din cele cinci zile, dar conturile **rămân pe prima zi** (26 noiembrie), ca să arate la fel și peste o săptămână. Ziua de festival se schimbă la ora 06:00; orele 00:00 până la 05:59 țin de ziua de dinainte și se scriu ca 24:00 până la 29:59 (adică în ziua calendaristică următoare a conturilor).

| Moment real (UTC = ora de pe perete) | Ceasul demo | Ceasul conturilor |
|---|---|---|
| 2026-11-26 14:30 | oprit | 2026-11-26 14:30 |
| 2026-12-03 14:30 | oprit | 2026-11-26 14:30 |
| 2027-01-11 14:30 | oprit | 2026-11-26 14:30 |
| 2026-11-26 03:00 | oprit | 2026-11-27 03:00 |
| 2026-11-26 23:30 | oprit | 2026-11-26 23:30 |
| 2026-11-26 12:00 | ziua 2026-07-10, minutul 1200 (20:00) | 2026-11-28 20:00 |
| 2026-11-26 12:00 | ziua 2026-07-12, minutul 1530 (25:30) | 2026-12-01 01:30 |
| 2026-11-26 12:00 | oprit după ce a fost pus | 2026-11-26 12:00 |

Momentul de referință al testelor este **2026-11-26 12:00 (UTC)**. La acest moment: 150 de facturi; stări derivate: 132 plătite, 9 restante, 3 aprobate, 6 emise; 141 de plătit și 9 de încasat; pașii de aprobare: 132 „plătită”, 3 „aprobată de Financiar”, 4 „aprobată de șeful departamentului, urmează Financiar”, 11 „așteaptă șeful departamentului”; restanțele însumează 1.243.500 lei.

#### 4.9.2 Posturile de care depind regulile

| Post (id) | Titlu | Titular (inventat) | Nivel | Departament | Rol în acest modul |
|---|---|---|---|---|---|
| `DG` | Director general | Ilinca Pufulescu | direcție generală | dep-01 | vede toate conturile |
| `F13` | Director financiar | Larisa Scânteieru | șef de departament | dep-13 | a doua aprobare, decide la bugete depășite; vede toate conturile |
| `F14` | Trezorier-șef | Silviu Jucăușescu | șef de departament | dep-14 | a doua aprobare și plata; decide la facturi restante |
| `14a.1.1.1` | Analist trezorerie | Nelu Dumbrăvescu | execuție | dep-14 | observă facturile restante |
| `14a.1` | Coordonator cash-flow | Paula Șoptescu | șef de echipă | dep-14 | primul care răspunde la facturi restante |
| `F18` | Manager contractori | Florin Gâlgâitoru | șef de departament | dep-18 | coordonează la facturi restante |
| `13a.1.1.1` | Analist buget | Nicoleta Perișor | execuție | dep-13 | observă bugetele depășite |
| `13a.1` | Controller principal | Cosmin Hățișanu | șef de echipă | dep-13 | primul care răspunde la bugete depășite |
| `F5` | Manager Event Control | Maria Hățișanu | șef de departament | dep-05 | informat la bugete depășite |
| `F47` | Crowd Safety Manager | Ecaterina Țârâitoru | șef de departament | dep-47 | prima aprobare pentru dep-47 |
| `F60` | Bar Operations Director | Viorica Umbrelaru | șef de departament | dep-60 | prima aprobare pentru dep-60; decide cererile de marfă la baruri |
| `F61` | Food Court Manager | Ilinca Izvoraș | șef de departament | dep-61 | prima aprobare pentru dep-61; decide cererile de marfă la standuri |
| `60b.1` | Coordonator aprovizionare baruri | Costin Harnicescu | șef de echipă | dep-60 | cere marfă pentru baruri |
| `61a.1` | Coordonator comercianți food | Matei Răcnitu | șef de echipă | dep-61 | cere marfă pentru standuri |
| `47a.1.1.1` | Steward | Anamaria Zburdalnic | execuție | dep-47 | exemplu de post fără conturi (la `sector-1`) |
| `47a.1` | Șef sector public | Rareș Fâlfâitoru | șef de echipă | dep-47 | exemplu de post fără conturi; responsabil de contractele lui dep-47 |
| `29a.1` | Stage Production Manager | Paula Vântureanu | șef de echipă | dep-29 | responsabil de contractele lui dep-29 (propune la aprobări) |
| `F29` | Manager producție scene | Silviu Nălucescu | șef de departament | dep-29 | prima aprobare pentru dep-29 |
| `D3` | Director economic | (din structură) | director de direcție | dir-3 | directorul direcției financiare: poate da a doua aprobare și plata |

Responsabilul unui contract (câmpul `owner_post_id`) este primul post de șef de echipă al departamentului (după ordinea numerică a id-urilor), iar dacă nu există, șeful departamentului; în datele demo este „<cod departament>a.1” (de exemplu `47a.1`, `29a.1`).

#### 4.9.3 Firmele (id și nume; restul câmpurilor sunt în modulul 15)

| id | nume | | id | nume |
|---|---|---|---|---|
| `firma-01` | Paza Demo Unu SRL | | `firma-09` | Structuri Demo Beta SRL |
| `firma-02` | Medic Demo Doi SRL | | `firma-10` | Energie Demo Gamma SRL |
| `firma-03` | Scena Demo Trei SRL | | `firma-11` | Catering Demo Delta SRL |
| `firma-04` | Gustări Demo Patru SRL | | `firma-12` | Băuturi Demo Eta SRL |
| `firma-05` | Curat Demo Cinci SRL | | `firma-13` | Deșeuri Demo Epsilon SRL |
| `firma-06` | Sanitar Demo Șase SRL | | `firma-14` | Transport Demo Șapte SRL |
| `firma-07` | Paza Demo Nord SRL | | `firma-15` | Navetă Demo Opt SRL |
| `firma-08` | Lumini Demo Alfa SRL | | | |

#### 4.9.4 Contractele și facturile lor (51 de contracte, 150 de facturi)

Coloana „facturi” spune câte facturi are contractul și starea fiecăreia în ordinea emiterii: P = plătită, A = aprobată (ambele aprobări), D = emisă cu prima aprobare, E = emisă fără aprobare (poate fi restantă la ziua de referință). Contractele sunt ale modulului 15 (aici sunt cele de care depind facturile); valorile sunt în lei, **în baza internă ×100** (de exemplu 880.000 lei = 88000000 bani). Locul este `work_point_id`.

| id | firmă | dep. | tip | obiect | valoare (lei) | început | sfârșit | stare | loc | responsabil | facturi (stări) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| ctr-001 | firma-01 | dep-47 | prestări | Stewarzi și crowd control în sectoare | 880.000 | 2026-05-01 | 2026-12-20 | în derulare | sector-1 | 47a.1 | 2 · PP |
| ctr-002 | firma-01 | dep-47 | prestări | Pază fronturi de scenă | 540.000 | 2026-05-01 | 2026-12-20 | în derulare | scena-1 | 47a.1 | 3 · PPP |
| ctr-003 | firma-01 | dep-46 | prestări | Pază perimetru și patrulare | 640.000 | 2026-04-15 | 2026-10-15 | încheiat | central | 46a.1 | 4 · PPPP |
| ctr-004 | firma-01 | dep-46 | prestări | Pază depozite și marfă | 210.000 | 2026-04-15 | 2026-12-31 | în derulare | central | 46a.1 | 5 · PPPPP |
| ctr-005 | firma-01 | dep-47 | prestări | Echipă de intervenție rapidă | 180.000 | 2026-12-01 | 2027-01-15 | semnat | sector-3 | 47a.1 | 0 |
| ctr-006 | firma-02 | dep-49 | prestări | Puncte medicale în sectoare | 520.000 | 2026-05-10 | 2026-12-31 | în derulare | sector-2 | 49a.1 | 3 · PPP |
| ctr-007 | firma-02 | dep-49 | prestări | Ambulanță de gardă, 5 zile | 260.000 | 2026-06-01 | 2026-10-20 | încheiat | central | 49a.1 | 4 · PPPP |
| ctr-008 | firma-02 | dep-49 | prestări | Cabinet medical mobil | 150.000 | 2026-12-05 | 2027-01-10 | ciornă | punct-info-1 | 49a.1 | 0 |
| ctr-009 | firma-03 | dep-29 | prestări | Scenă principală, structură și pardoseală | 1.450.000 | 2026-04-01 | 2026-11-30 | în derulare | scena-1 | 29a.1 | 2 · PP |
| ctr-010 | firma-03 | dep-29 | prestări | Scene secundare 2 și 3 | 980.000 | 2026-04-01 | 2026-11-30 | în derulare | scena-2 | 29a.1 | 3 · PPE |
| ctr-011 | firma-03 | dep-29 | prestări | Scene mici 4, 5 și 6 | 460.000 | 2026-04-01 | 2026-10-31 | încheiat | scena-4 | 29a.1 | 4 · PPPD |
| ctr-012 | firma-03 | dep-29 | prestări | Sistem de acoperire pentru scena 3 | 220.000 | 2026-12-01 | 2027-01-31 | semnat | scena-3 | 29a.1 | 0 |
| ctr-013 | firma-08 | dep-32 | prestări | Lumini scenă principală | 690.000 | 2026-05-15 | 2026-12-15 | în derulare | scena-1 | 32a.1 | 2 · PP |
| ctr-014 | firma-08 | dep-32 | prestări | Lumini scene 2 și 3 | 410.000 | 2026-05-15 | 2026-10-31 | încheiat | scena-2 | 32a.1 | 3 · PPA |
| ctr-015 | firma-08 | dep-32 | prestări | Efecte speciale de seară | 120.000 | 2026-12-10 | 2027-01-20 | ciornă | scena-1 | 32a.1 | 0 |
| ctr-016 | firma-09 | dep-34 | prestări | Rigging și structuri suspendate | 760.000 | 2026-05-01 | 2026-12-31 | în derulare | scena-1 | 34a.1 | 5 · PPPPE |
| ctr-017 | firma-09 | dep-34 | prestări | Turn de comandă și platforme de public | 340.000 | 2026-05-01 | 2026-10-15 | încheiat | central | 34a.1 | 2 · PP |
| ctr-018 | firma-10 | dep-39 | prestări | Generatoare și distribuție de energie | 820.000 | 2026-04-20 | 2026-12-20 | în derulare | central | 39a.1 | 3 · PPP |
| ctr-019 | firma-10 | dep-39 | prestări | Combustibil pentru generatoare | 390.000 | 2026-04-20 | 2026-12-20 | în derulare | central | 39a.1 | 4 · PPPP |
| ctr-020 | firma-04 | dep-61 | prestări | Aprovizionare standuri food, marfă de bază | 560.000 | 2026-05-20 | 2026-12-31 | în derulare | stand-3 | 61a.1 | 5 · PPPPE |
| ctr-021 | firma-04 | dep-61 | prestări | Echipamente de gătit și frigidere | 230.000 | 2026-05-20 | 2026-10-31 | încheiat | stand-1 | 61a.1 | 2 · PA |
| ctr-022 | firma-04 | dep-61 | concesiune | Concesiune standuri 1 până la 5, taxă fixă | 300.000 | 2026-06-01 | 2026-12-31 | în derulare | stand-2 | 61a.1 | 3 · PPP |
| ctr-023 | firma-11 | dep-61 | concesiune | Concesiune standuri 6 până la 10, taxă fixă | 360.000 | 2026-06-01 | 2026-12-31 | în derulare | stand-8 | 61a.1 | 3 · PPE |
| ctr-024 | firma-11 | dep-61 | prestări | Livrări de produse proaspete | 270.000 | 2026-06-10 | 2026-12-20 | în derulare | stand-7 | 61a.1 | 5 · PPPPA |
| ctr-025 | firma-12 | dep-60 | prestări | Aprovizionare băuturi pentru 8 baruri | 1.250.000 | 2026-05-25 | 2026-12-31 | în derulare | bar-3 | 60a.1 | 2 · PE |
| ctr-026 | firma-12 | dep-60 | prestări | Dozatoare, frigidere și gheață | 310.000 | 2026-05-25 | 2026-10-20 | încheiat | bar-1 | 60a.1 | 3 · PPP |
| ctr-027 | firma-12 | dep-60 | concesiune | Drept de vânzare băuturi, taxă de locație | 420.000 | 2026-06-01 | 2026-12-31 | în derulare | bar-5 | 60a.1 | 3 · PPP |
| ctr-028 | firma-12 | dep-60 | prestări | Barmani și personal de servire | 640.000 | 2026-06-15 | 2026-12-31 | în derulare | bar-2 | 60a.1 | 5 · PPPPD |
| ctr-029 | firma-05 | dep-63 | prestări | Curățenie sectoare, ture de zi și noapte | 470.000 | 2026-05-01 | 2026-12-31 | în derulare | sector-2 | 63a.1 | 2 · PP |
| ctr-030 | firma-05 | dep-63 | prestări | Curățenie după eveniment și predare teren | 180.000 | 2026-12-14 | 2027-01-15 | semnat | sector-1 | 63a.1 | 0 |
| ctr-031 | firma-13 | dep-65 | prestări | Colectare și sortare deșeuri | 330.000 | 2026-05-01 | 2026-12-20 | în derulare | sector-4 | 65a.1 | 4 · PPPP |
| ctr-032 | firma-13 | dep-65 | prestări | Containere și recipiente de reciclare | 140.000 | 2026-04-25 | 2026-10-31 | încheiat | sector-3 | 65a.1 | 5 · PPPPE |
| ctr-033 | firma-06 | dep-64 | prestări | Blocuri sanitare, închiriere și service | 710.000 | 2026-05-01 | 2026-12-31 | în derulare | bloc-sanitar-1 | 64a.1 | 2 · PP |
| ctr-034 | firma-06 | dep-64 | prestări | Dușuri și toalete pentru camping | 230.000 | 2026-06-01 | 2026-10-31 | încheiat | bloc-sanitar-5 | 64a.1 | 3 · PPE |
| ctr-035 | firma-06 | dep-64 | prestări | Golire și igienizare cu cisterne | 150.000 | 2026-05-01 | 2026-12-31 | în derulare | bloc-sanitar-3 | 64a.1 | 4 · PPPP |
| ctr-036 | firma-07 | dep-54 | prestări | Control acces la porți | 590.000 | 2026-05-01 | 2026-12-20 | în derulare | poarta-1 | 54a.1 | 5 · PPPPE |
| ctr-037 | firma-07 | dep-54 | prestări | Percheziții și detecție la intrare | 270.000 | 2026-05-01 | 2026-10-15 | încheiat | poarta-2 | 54a.1 | 2 · PP |
| ctr-038 | firma-07 | dep-54 | prestări | Gestionarea cozilor și culoare dedicate | 120.000 | 2026-12-01 | 2027-01-10 | semnat | poarta-3 | 54a.1 | 0 |
| ctr-039 | firma-14 | dep-55 | prestări | Autobuze de legătură, parcări și drop-off | 480.000 | 2026-06-01 | 2026-12-20 | în derulare | poarta-2 | 55a.1 | 4 · PPPP |
| ctr-040 | firma-14 | dep-55 | prestări | Dirijare trafic și parcare păzită | 240.000 | 2026-06-01 | 2026-10-31 | încheiat | poarta-3 | 55a.1 | 5 · PPPPD |
| ctr-041 | firma-15 | dep-25 | prestări | Transport artiști, aeroport și hotel | 330.000 | 2026-06-01 | 2026-12-20 | în derulare | central | 25a.1 | 2 · PP |
| ctr-042 | firma-15 | dep-25 | prestări | Vehicule de rezervă pentru backstage | 90.000 | 2026-12-01 | 2027-01-15 | ciornă | central | 25a.1 | 0 |
| ctr-043 | firma-02 | dep-49 | prestări | Stoc de medicamente și consumabile | 110.000 | 2026-05-10 | 2026-12-31 | în derulare | punct-info-1 | 49a.1 | 4 · PPPP |
| ctr-044 | firma-03 | dep-31 | prestări | Sisteme audio pentru scena principală | 880.000 | 2026-04-10 | 2026-12-10 | în derulare | scena-1 | 31a.1 | 5 · PPPPP |
| ctr-045 | firma-03 | dep-33 | prestări | Ecrane LED și proiecție | 770.000 | 2026-04-10 | 2026-12-10 | în derulare | scena-1 | 33a.1 | 2 · PP |
| ctr-046 | firma-08 | dep-33 | prestări | Cabluri video și comandă de imagine | 130.000 | 2026-04-10 | 2026-10-25 | încheiat | scena-2 | 33a.1 | 3 · PPE |
| ctr-047 | firma-09 | dep-38 | prestări | Garduri, porți și împrejmuiri temporare | 410.000 | 2026-04-25 | 2026-12-31 | în derulare | poarta-1 | 38a.1 | 4 · PPPE |
| ctr-048 | firma-10 | dep-41 | prestări | Iluminat de amplasament și turnuri | 290.000 | 2026-05-05 | 2026-12-31 | în derulare | sector-3 | 41a.1 | 5 · PPPPE |
| ctr-049 | firma-05 | dep-63 | prestări | Consumabile și echipament de curățenie | 95.000 | 2026-05-01 | 2026-10-31 | încheiat | sector-4 | 63a.1 | 2 · PD |
| ctr-050 | firma-01 | dep-46 | prestări | Sisteme de supraveghere video | 260.000 | 2026-04-15 | 2026-12-31 | în derulare | central | 46a.1 | 3 · PPP |
| ctr-051 | firma-07 | dep-54 | prestări | Detectoare și echipament de verificare | 85.000 | 2026-04-20 | 2026-09-30 | încheiat | poarta-4 | 54a.1 | 4 · PPPP |
Numerotarea facturilor: în ordinea contractelor de mai sus și, în cadrul unui contract, în ordinea emiterii, de la `fct-0001` la `fct-0150`.

#### 4.9.5 Facturile neplătite la ziua de referință (cele 18)

Celelalte 132 sunt plătite (`platita`, fără aprobări în înregistrare, cu `paid_at` = cu trei zile înaintea scadenței la ora 09:00:00.000 UTC și `paid_decision_id` nul; de exemplu `fct-0123` are scadența 2026-06-17 și `paid_at` 2026-06-14T09:00:00.000Z). Tabelul este în ordinea afișării paginii „Facturi” cu filtrul „Neplătite”. Sumele sunt în lei.

| factură | contract | firmă | dep. | sumă (lei) | emisă | scadentă | scrisă | la ziua de referință | zile | tip | prima aprobare | a doua aprobare |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| DEMO-0069 | ctr-025 | firma-12 | dep-60 | 416.600 | 2026-09-25 | 2026-10-25 | emisa | restanta | 32 | de plătit | - | - |
| DEMO-0026 | ctr-010 | firma-03 | dep-29 | 245.000 | 2026-09-27 | 2026-10-27 | emisa | restanta | 30 | de plătit | - | - |
| DEMO-0062 | ctr-023 | firma-11 | dep-61 | 90.000 | 2026-10-12 | 2026-11-11 | emisa | restanta | 15 | de încasat | - | - |
| DEMO-0136 | ctr-047 | firma-09 | dep-38 | 82.000 | 2026-10-14 | 2026-11-13 | emisa | restanta | 13 | de plătit | - | - |
| DEMO-0040 | ctr-016 | firma-09 | dep-34 | 126.600 | 2026-10-22 | 2026-11-21 | emisa | restanta | 5 | de plătit | - | - |
| DEMO-0105 | ctr-036 | firma-07 | dep-54 | 98.300 | 2026-10-22 | 2026-11-21 | emisa | restanta | 5 | de plătit | - | - |
| DEMO-0141 | ctr-048 | firma-10 | dep-41 | 48.300 | 2026-10-22 | 2026-11-21 | emisa | restanta | 5 | de plătit | - | - |
| DEMO-0054 | ctr-020 | firma-04 | dep-61 | 93.300 | 2026-10-25 | 2026-11-24 | emisa | restanta | 2 | de plătit | - | - |
| DEMO-0132 | ctr-046 | firma-08 | dep-33 | 43.400 | 2026-10-25 | 2026-11-24 | emisa | restanta | 2 | de plătit | - | - |
| DEMO-0067 | ctr-024 | firma-11 | dep-61 | 45.000 | 2026-10-28 | 2026-11-27 | aprobata | aprobata | 0 | de plătit | F61 | F14 |
| DEMO-0080 | ctr-028 | firma-12 | dep-60 | 106.600 | 2026-10-29 | 2026-11-28 | emisa | emisa | 0 | de plătit | F60 | - |
| DEMO-0030 | ctr-011 | firma-03 | dep-29 | 115.000 | 2026-10-31 | 2026-11-30 | emisa | emisa | 0 | de plătit | F29 | - |
| DEMO-0035 | ctr-014 | firma-08 | dep-32 | 136.800 | 2026-10-31 | 2026-11-30 | aprobata | aprobata | 0 | de plătit | F32 | F14 |
| DEMO-0056 | ctr-021 | firma-04 | dep-61 | 115.000 | 2026-10-31 | 2026-11-30 | aprobata | aprobata | 0 | de plătit | F61 | F14 |
| DEMO-0091 | ctr-032 | firma-13 | dep-65 | 28.000 | 2026-10-31 | 2026-11-30 | emisa | emisa | 0 | de plătit | - | - |
| DEMO-0096 | ctr-034 | firma-06 | dep-64 | 76.800 | 2026-10-31 | 2026-11-30 | emisa | emisa | 0 | de plătit | - | - |
| DEMO-0116 | ctr-040 | firma-14 | dep-55 | 48.000 | 2026-10-31 | 2026-11-30 | emisa | emisa | 0 | de plătit | F55 | - |
| DEMO-0143 | ctr-049 | firma-05 | dep-63 | 47.500 | 2026-10-31 | 2026-11-30 | emisa | emisa | 0 | de plătit | F63 | - |
#### 4.9.6 Bugetele (26 de departamente)

Cele 19 departamente cu contracte „prestări” care nu sunt ciorne au alocatul calculat (secțiunea 5.7); cele 7 departamente administrative (13 până la 19) au câte 120.000 lei, fără angajat. Sumele sunt în lei. Cu datele demo, trei departamente sunt depășite: 47, 61 și 63.

| departament | nume | alocat (lei) | angajat (lei) | plătit (lei) | rămas (lei) | depășit |
|---|---|---|---|---|---|---|
| dep-13 | Finanțe și controlling | 120.000 | 0 | 0 | 120.000 | nu |
| dep-14 | Trezorerie și plăți | 120.000 | 0 | 0 | 120.000 | nu |
| dep-15 | Facturare și încasări | 120.000 | 0 | 0 | 120.000 | nu |
| dep-16 | Contabilitate și fiscalitate | 120.000 | 0 | 0 | 120.000 | nu |
| dep-17 | Achiziții | 120.000 | 0 | 0 | 120.000 | nu |
| dep-18 | Administrare furnizori | 120.000 | 0 | 0 | 120.000 | nu |
| dep-19 | Reconciliere și decontări | 120.000 | 0 | 0 | 120.000 | nu |
| dep-25 | Transport artiști | 396.000 | 330.000 | 220.000 | 66.000 | nu |
| dep-29 | Producție de scenă | 3.669.800 | 3.110.000 | 1.801.600 | 559.800 | nu |
| dep-31 | Audio și RF | 1.056.000 | 880.000 | 733.000 | 176.000 | nu |
| dep-32 | Lumini | 1.320.000 | 1.100.000 | 733.200 | 220.000 | nu |
| dep-33 | Video și LED | 1.080.000 | 900.000 | 599.800 | 180.000 | nu |
| dep-34 | Rigging și structuri | 1.320.000 | 1.100.000 | 846.400 | 220.000 | nu |
| dep-38 | Construcții temporare | 492.000 | 410.000 | 246.000 | 82.000 | nu |
| dep-39 | Energie și combustibil | 1.452.000 | 1.210.000 | 927.000 | 242.000 | nu |
| dep-41 | Iluminat amplasament și mentenanță | 348.000 | 290.000 | 193.200 | 58.000 | nu |
| dep-46 | Securitate și pază | 1.498.500 | 1.110.000 | 1.010.000 | 388.500 | nu |
| dep-47 | Crowd management | 1.440.000 | 1.600.000 | 991.600 | -160.000 | da |
| dep-49 | Medical | 1.112.500 | 890.000 | 738.000 | 222.500 | nu |
| dep-54 | Operațiuni porți | 1.278.000 | 1.065.000 | 748.200 | 213.000 | nu |
| dep-55 | Mobilitate public și parcări | 864.000 | 720.000 | 576.000 | 144.000 | nu |
| dep-60 | Baruri și băuturi | 2.530.000 | 2.200.000 | 1.153.000 | 330.000 | nu |
| dep-61 | Food Court | 1.028.200 | 1.060.000 | 668.200 | -31.800 | da |
| dep-63 | Curățenie | 700.300 | 745.000 | 360.700 | -44.700 | da |
| dep-64 | Toalete și dușuri | 1.417.000 | 1.090.000 | 746.400 | 327.000 | nu |
| dep-65 | Deșeuri și mediu | 564.000 | 470.000 | 376.000 | 94.000 | nu |
#### 4.9.7 Problemele de conturi la ziua de referință (11 probleme)

Ordinea de mai jos este ordinea în care le produce regula (mai întâi restanțele, în ordinea în care un departament apare prima dată în lista de rânduri sortată; apoi bugetele). Textele sunt cele afișate.

| Cheie | Gravitate | Din ziua (`since`) | Titlu |
|---|---|---|---|
| `factura_restanta:dep-60` | 3 | 2026-10-26 | „Baruri și băuturi: 1 factură restantă, 416.600,00 lei, cea mai veche de 32 zile (demo)” |
| `factura_restanta:dep-29` | 3 | 2026-10-28 | „Producție de scenă: 1 factură restantă, 245.000,00 lei, cea mai veche de 30 zile (demo)” |
| `factura_restanta:dep-61` | 2 | 2026-11-12 | „Food Court: 2 facturi restante, 183.300,00 lei, cea mai veche de 15 zile (demo)” |
| `factura_restanta:dep-38` | 2 | 2026-11-14 | „Construcții temporare: 1 factură restantă, 82.000,00 lei, cea mai veche de 13 zile (demo)” |
| `factura_restanta:dep-34` | 1 | 2026-11-22 | „Rigging și structuri: 1 factură restantă, 126.600,00 lei, cea mai veche de 5 zile (demo)” |
| `factura_restanta:dep-54` | 1 | 2026-11-22 | „Operațiuni porți: 1 factură restantă, 98.300,00 lei, cea mai veche de 5 zile (demo)” |
| `factura_restanta:dep-41` | 1 | 2026-11-22 | „Iluminat amplasament și mentenanță: 1 factură restantă, 48.300,00 lei, cea mai veche de 5 zile (demo)” |
| `factura_restanta:dep-33` | 1 | 2026-11-25 | „Video și LED: 1 factură restantă, 43.400,00 lei, cea mai veche de 2 zile (demo)” |
| `buget_depasit:dep-47` | 2 | 2026-12-01 | „Crowd management: bugetul e depășit cu 160.000,00 lei (angajat 1.600.000,00 lei din 1.440.000,00 lei, demo)” |
| `buget_depasit:dep-61` | 2 | 2026-06-10 | „Food Court: bugetul e depășit cu 31.800,00 lei (angajat 1.060.000,00 lei din 1.028.200,00 lei, demo)” |
| `buget_depasit:dep-63` | 2 | 2026-12-14 | „Curățenie: bugetul e depășit cu 44.700,00 lei (angajat 745.000,00 lei din 700.300,00 lei, demo)” |

(Textul scrie „factură restantă” și „zi” la 1, „facturi restante” și „zile” la restul. „Ziua” unui buget depășit este cea mai recentă dată de început a contractelor „prestări” care nu sunt ciorne ale departamentului; la dep-47 aceasta este 2026-12-01 fiindcă ctr-005, „semnat”, începe atunci.)

#### 4.9.8 Locurile cu stoc și produsele lor

Cele 18 locuri sunt `bar-1` până la `bar-8` și `stand-1` până la `stand-10`. Pentru sămânța `20261212`, lista de produse a fiecărui loc (cu capacitatea; pragul este 20% din ea, rotunjit) și echipamentele sunt:

| Loc | Nume afișat | Nivel de start | Echipamente | Produse (sku: capacitate) |
|---|---|---|---|---|
| bar-1 | Bar VIP | 92,35% | 3, 4, 3 | apa-plata 1630, limonada 810, cola 1360, bere-draft 1270, cidru 630, vin-spritz 450, cocktail-mix 360 |
| bar-2 | Bar 2 | 90,35% | 2, 3, 3 | apa-plata 2140, limonada 1070, cola 1790, bere-draft 1670, bere-sticla 1430, cidru 830, vin-spritz 600, cocktail-mix 480, energizant 950, gheata 710 |
| bar-3 | Bar 3 | 90,42% | 3, 3, 2 | apa-plata 2090, limonada 1040, cola 1740, bere-draft 1620, bere-sticla 1390, cidru 810, vin-spritz 580, energizant 930 |
| bar-4 | Bar 4 | 93,16% | 2, 4, 1 | limonada 1160, cola 1930, bere-sticla 1550, cidru 900, vin-spritz 640, cocktail-mix 520, energizant 1030 |
| bar-5 | Bar 5 | 94,94% | 2, 3, 2 | apa-plata 2290, cola 1910, bere-draft 1780, bere-sticla 1530, cidru 890, vin-spritz 640, cocktail-mix 510 |
| bar-6 | Bar 6 | 91,62% | 3, 3, 2 | apa-plata 1780, limonada 890, cola 1490, bere-draft 1390, bere-sticla 1190, cidru 690, vin-spritz 500, energizant 790, gheata 590 |
| bar-7 | Bar 7 | 96,37% | 2, 4, 2 | apa-plata 2020, limonada 1010, cola 1680, cidru 780, vin-spritz 560, energizant 900, gheata 670 |
| bar-8 | Coffee / Bar | 94,96% | 3, 4, 2 | apa-plata 1820, limonada 910, cola 1510, bere-sticla 1210, cidru 710, vin-spritz 500, cocktail-mix 400, energizant 810, gheata 610 |
| stand-1 | Food Corner 1 | 92,29% | 1, 1, 2 | hotdog 980, burger 870, cartofi 440, paste 490, vegan-bowl 380, apa-stand 1090, sosuri 130 |
| stand-2 | Food Corner 2 | 92,91% | 1, 3, 2 | hotdog 1010, burger 900, cartofi 450, paste 500, inghetata 670, apa-stand 1120 |
| stand-3 | Food Corner 3 | 95,07% | 2, 1, 2 | hotdog 1100, burger 980, cartofi 490, paste 550, inghetata 740, sosuri 150 |
| stand-4 | Food Corner 4 | 98,59% | 1, 3, 2 | hotdog 850, burger 750, cartofi 380, paste 420, vegan-bowl 330, inghetata 560, apa-stand 940, sosuri 110 |
| stand-5 | Food Corner 5 | 98,24% | 1, 3, 1 | hotdog 1090, burger 970, cartofi 480, paste 540, vegan-bowl 420, inghetata 730, apa-stand 1210, sosuri 150 |
| stand-6 | Food Corner 6 | 98,60% | 2, 1, 2 | burger 930, cartofi 460, paste 520, vegan-bowl 410, inghetata 690, apa-stand 1160 |
| stand-7 | Food Corner 7 | 99,18% | 1, 2, 1 | hotdog 760, burger 680, cartofi 340, paste 380, vegan-bowl 300, inghetata 510, apa-stand 850 |
| stand-8 | Food Corner 8 | 90,32% | 2, 1, 1 | hotdog 1150, burger 1020, cartofi 510, paste 570, vegan-bowl 450, inghetata 760, apa-stand 1270, sosuri 150 |
| stand-9 | Food Corner 9 | 96,05% | 2, 2, 2 | hotdog 870, burger 770, cartofi 380, paste 430, vegan-bowl 340, inghetata 580, apa-stand 960 |
| stand-10 | Food Corner 10 | 97,55% | 2, 1, 2 | hotdog 1150, burger 1020, vegan-bowl 450, inghetata 770, apa-stand 1280, sosuri 150 |

În coloana „Echipamente” numerele sunt numărul de unități, în ordinea: la bare „Casă de marcat”, „Dozator de bere”, „Frigider”; la standuri „Casă de marcat”, „Plită sau gril”, „Frigider”. „Nivelul de start” este nivelul tuturor produselor unui loc la deschiderea porților (14:00), înainte de orice consum. Aceste valori trebuie reproduse de algoritmul din secțiunea 5.5; dacă o implementare nu reproduce exact funcția de amestec, trebuie cel puțin să respecte intervalele (7 până la 10 produse la bar, 6 până la 8 la stand, nivel de start între 90% și 100%) și să folosească tabelele de mai sus ca date fixe pentru teste.

Pentru `bar-6` valorile normalizate ale ritmului (`pace`) sunt: apa-plata 1,215, limonada 0,990, cola 1,080, bere-draft 1,305, bere-sticla 0,810, cidru 0,720, vin-spritz 0,630, energizant 0,675, gheata 0,900.

#### 4.9.9 Valori de referință ale nivelurilor de stoc

Nivelul locului (procent întreg) și, în paranteză, câte produse sunt sub prag, în ziua de 9 iulie 2026 (ziua a 2-a a festivalului), în ceasul simulat, cu sămânța `20261212`. Valorile vin din telemetria modulului 08; ele sunt **valori de referință**, nu cerințe exacte: testele din secțiunea 7 cer relații (scade în timp, produsele rapide ajung primele sub prag), nu aceste procente. Înainte de 14:00 (porțile închise), de exemplu la ceasul real de referință, nivelul fiecărui loc este nivelul lui de start (de exemplu 92% la `bar-1`).

| loc | 14:30 | 17:00 | 22:00 | 23:30 | 02:00 (26:00) |
|---|---|---|---|---|---|
| bar-1 | 92% (0) | 89% (0) | 54% (0) | 42% (0) | 21% (3) |
| bar-2 | 90% (0) | 88% (0) | 69% (0) | 62% (0) | 52% (0) |
| bar-3 | 90% (0) | 87% (0) | 47% (0) | 33% (1) | 13% (4) |
| bar-4 | 93% (0) | 91% (0) | 62% (0) | 51% (0) | 34% (1) |
| bar-5 | 95% (0) | 93% (0) | 78% (0) | 73% (0) | 66% (0) |
| bar-6 | 92% (0) | 87% (0) | 35% (1) | 20% (4) | 7% (6) |
| bar-7 | 96% (0) | 94% (0) | 70% (0) | 62% (0) | 49% (0) |
| bar-8 | 95% (0) | 92% (0) | 59% (0) | 48% (0) | 30% (2) |
| stand-1 | 90% (0) | 89% (0) | 73% (0) | 68% (0) | 59% (0) |
| stand-2 | 96% (0) | 94% (0) | 82% (0) | 78% (0) | 71% (0) |
| stand-3 | 98% (0) | 96% (0) | 77% (0) | 70% (0) | 59% (0) |
| stand-4 | 90% (0) | 88% (0) | 66% (0) | 59% (0) | 46% (0) |
| stand-5 | 95% (0) | 93% (0) | 65% (0) | 56% (0) | 41% (0) |
| stand-6 | 91% (0) | 89% (0) | 73% (0) | 67% (0) | 58% (0) |
| stand-7 | 99% (0) | 98% (0) | 77% (0) | 69% (0) | 58% (0) |
| stand-8 | 98% (0) | 96% (0) | 80% (0) | 75% (0) | 66% (0) |
| stand-9 | 93% (0) | 91% (0) | 72% (0) | 65% (0) | 55% (0) |
| stand-10 | 95% (0) | 93% (0) | 67% (0) | 58% (0) | 43% (0) |
Detaliu `bar-6` la 22:00 (nume: pe raft / capacitate, prag, jos?, pe oră, ajunge în minute): apa-plata 413/1780, 356, nu, 239, 103 · limonada 319/890, 178, nu, 98, 196 · cola 459/1490, 298, nu, 178, 155 · bere-draft 252/1390, 278, **da**, 201, 75 · bere-sticla 547/1190, 238, nu, 107, 308 · cidru 352/690, 138, nu, 55, 384 · vin-spritz 281/500, 100, nu, 35, 483 · energizant 424/790, 158, nu, 59, 430 · gheata 242/590, 118, nu, 59, 246. La 23:30: apa-plata 61 (sub prag, 230 pe oră, 16 min) · limonada 176 (sub prag, 94, 113) · cola 197 (sub prag, 171, 69) · bere-draft **0** (sub prag, 193, 0 min) · bere-sticla 390 (nu, 102, 229) · cidru 272 (nu, 53, 309) · vin-spritz 229 (nu, 33, 411) · energizant 337 (nu, 57, 356) · gheata 155 (nu, 56, 165).

Cererea standard din teste: la `bar-6`, la 22:00, prima linie din lista de produse (`apa-plata`) cu 300 de unități; cere postul `60b.1`, decide `F60`; la aprobare, mișcarea `miscare-0001` are `at` 22:30 și nivelul crește între 22:20 și 22:50.

#### 4.9.10 Salarizarea

959 de rânduri (câte unul pe post; toate departamentele sunt pornite în datele de pornire); 41.010 ore; total 163.350.000 bani (1.633.500 lei). Combinații nivel și tură în datele demo: șef de echipă birou 145, execuție birou 290, șef de echipă A 123, execuție B 143, execuție C 131, execuție A 24, șef de echipă C 4, șef de echipă B 4, director de direcție birou 11, direcție generală birou 1, șef de departament birou 83. Tariful pe oră, în lei: direcție generală 120, director de direcție 95, șef de departament 70, șef de echipă 45, execuție 30; tura C: +25% (execuție C: 37,50 lei).

Totaluri pe angajator (ordine de afișare):

| angajator | posturi | ore | total (lei) |
|---|---|---|---|
| Organizator | 629 | 27810 | 1.148.100 |
| Scena Demo Trei SRL | 126 | 5040 | 189.000 |
| Băuturi Demo Eta SRL | 40 | 1600 | 55.200 |
| Lumini Demo Alfa SRL | 36 | 1440 | 54.000 |
| Paza Demo Unu SRL | 34 | 1360 | 49.800 |
| Sanitar Demo Șase SRL | 24 | 960 | 36.000 |
| Curat Demo Cinci SRL | 20 | 800 | 28.800 |
| Paza Demo Nord SRL | 20 | 800 | 27.600 |
| Catering Demo Delta SRL | 15 | 600 | 22.500 |
| Gustări Demo Patru SRL | 15 | 600 | 22.500 |
Totaluri pe departament: 95 de rânduri (84 de departamente și 11 directori de direcție fără departament, grupați sub numele direcției, fiecare cu 1 om, 45 de ore, 4.275 lei). Primele rânduri: `dep-60` „Baruri și băuturi”, 44 de oameni, 1.780 de ore, 63.075 lei; apoi, cu 37 de oameni, 1.485 de ore și 57.150 lei, `dep-35` „Backline și changeovers”, `dep-32` „Lumini”, `dep-29` „Producție de scenă”, `dep-30` „Stage Management” (la total egal, în ordine alfabetică). Sumele pe departamente și pe firme însumează același total (1.633.500 lei), iar numărul de oameni pe departamente însumează 959.

Primele rânduri ale fișierului CSV (cele de după antet): `1a.1;Șef de cabinet;Teodora Fulgerean;Șef de echipă;Direcție generală;Organizator;birou;5;45;45,00;2.025,00`, apoi `1a.1.1.1;Consilier executiv;Bogdan Mămăligescu;Execuție;Direcție generală;Organizator;birou;5;45;30,00;1.350,00` și `1a.1.2.1;Secretar de cabinet;Raluca Izvoraș;Execuție;Direcție generală;Organizator;birou;5;45;30,00;1.350,00`.

### 4.10 Forma înregistrărilor scrise

**Decizia scrisă la o aprobare de factură** (în registrul deciziilor, modulul 06; scrisă ca „decizie deja luată”, fără verificarea lanțului, fiindcă pagina a verificat deja). Exemplu real, prima aprobare a facturii `fct-0026` (contract `ctr-010`) la momentul de referință:

| Câmp | Valoare |
|---|---|
| `id` | `decizie-0001` |
| `what` | „Aprobarea facturii DEMO-0026 a Scena Demo Trei SRL, 245.000,00 lei, pasul 1 din 2, șeful departamentului” |
| `where_work_point_id` | `scena-2` (locul contractului, sau `central` dacă locul nu există) |
| `proposed_by_post_id` | `29a.1` (responsabilul contractului; la a doua aprobare, postul care a dat prima aprobare) |
| `based_on` | „Contractul ctr-010, „Scene secundare 2 și 3”, scadența 2026-10-27 (valori de demo).” |
| `options` | „Aprobă, pasul 1 din 2” cu consecința „Factura merge la Financiar.”; „Nu aprobă” cu consecința „Factura rămâne cum e.” (la pasul 2: „Aprobă, pasul 2 din 2” cu „Factura poate fi plătită.”) |
| `decided_by_post_id` | `F29` |
| `chosen` | „Aprobă, pasul 1 din 2” (la pasul 2: „Aprobă, pasul 2 din 2”) |
| `why` | „Prestația e confirmată de departament.” (la pasul 2: „Verificată de Financiar, se poate plăti.”) |
| `changed` | „prima aprobare dată” (la pasul 2: „a doua aprobare dată”) |
| `created_at`, `decided_at` | momentul cererii |
| `origin` | `factura` |
| `data_source` | `simulator` (sau `live`, după sursa datelor din Event Control) |

La pasul 2, `what` se termină cu „, pasul 2 din 2, Financiar”. **Decizia plății**: `what` „Plata facturii DEMO-nnnn a <firmă>, <sumă cu ,00 și lei>” sau „Încasarea facturii ...” pentru o factură de încasat, cu sufixul „, restantă de <N> de zile” când factura e restantă (N zile pe calendarul conturilor; textul e scris așa chiar și pentru N = 1, vezi 6.3); `based_on` „Contractul <id>, ambele aprobări date. Înregistrare de demo: nu se mișcă bani.”; `options`: „Marchează plătită” (sau „Marchează încasată”) cu consecința „Factura trece în „plătită”.” și „Nu acum” cu „Factura rămâne aprobată.”; `proposed_by_post_id` = postul care a dat prima aprobare; `decided_by_post_id` = postul Financiar; `why` „Cele două aprobări sunt date.”; `changed` „factura e plătită”; `origin` `factura`.

**Propunerea unei cereri de marfă** (registrul deciziilor; exemplu `decizie-0002`): `what` „Reaprovizionare la Bar 6: 300 buc Apă plată 0,5 L” (liniile se despart prin „, ”, fiecare „<cantitate> <unitate> <nume produs>”); `where_work_point_id` locul; `proposed_by_post_id` postul care cere; `based_on` „Stocul locului, produs cu produs (date simulate).” (sau „(date live)”); `options`: „Aprobă livrarea” cu „Marfa ajunge în aproximativ 30 de minute.” și „Refuză cererea” cu „Stocul rămâne cum e.”; neluată încă (`decided_by_post_id`, `chosen`, `why`, `decided_at` nuli). La decizie: `chosen` „Aprobă livrarea” sau „Refuză cererea”; `why` motivul dat sau, implicit, „Stocul trebuie refăcut.” (aprobare) / „Nu e nevoie acum.” (refuz); `changed` „o livrare e pe drum” (aprobare) / „nimic” (refuz).

**Linii de jurnal** (jurnalul din modulul 02; fiecare are `type`, `actor`, `subject`, `data`, `synthetic` adevărat, plus `id`, `seq`, `at` puse de jurnal):

| `type` | `actor` | `subject` | `data` |
|---|---|---|---|
| `financiar.invoice_approved` | postul care a aprobat | `invoice:<id factură>` | `invoice_id`, `step` (`departament` sau `financiar`), `decision_id`, `work_point_id`, `department_id` |
| `financiar.invoice_paid` | postul Financiar | `invoice:<id factură>` | `invoice_id`, `decision_id`, `work_point_id`, `department_id` |
| `financiar.contract_status` | postul care a mutat starea | `contract:<id contract>` | `contract_id`, `from`, `to`, `work_point_id`, `department_id` (scrisă de modulul 15) |
| `financiar.restock_requested` | postul care cere | `request:<id cerere>` | `request_id`, `decision_id`, `work_point_id`, `work_point_ids` (listă cu locul) |
| `financiar.restock_decided` | postul care decide | `request:<id cerere>` | `request_id`, `decision_id`, `approved` (adevărat sau fals), `work_point_id`, `work_point_ids` |
| `financiar.stock_move` | postul care a notat | `move:<id mișcare>` | `move_id`, `work_point_id`, `work_point_ids`, `kind` |

Plus liniile pe care le scrie registrul deciziilor (`decision.taken` cu `source` `factura` la aprobări și plăți; `decision.proposed` și `decision.taken` la cererile de marfă). Doar liniile care încep cu `financiar.restock` primesc marca rulării de simulare (o cerere de marfă făcută în timpul serii grele pregătite dispare din vederile operaționale când seara se termină); liniile de factură nu o primesc.

**Contoare** (în magazie): `financiar_seed_version` (1 după seminare), `stock_request_seq`, `stock_move_seq` (cresc la fiecare cerere și mișcare), `decision_seq` (al registrului deciziilor).

## 5. Reguli

### 5.1 Reguli numerotate

**FAC-01.** **Bani întregi.** Toate sumele (valoare de contract, factură, buget, tarif, total) sunt numere întregi de bani. Nicio sumă nu trece printr-un număr zecimal pe drum. Singurul loc unde apare o împărțire este calculul alocatului unui buget (FAC-30) și al tarifului cu spor de noapte (FAC-52), ambele rotunjite în sus de la jumătate și apoi din nou întregi.

**FAC-02.** **Format de sumă în română.** O sumă în bani se scrie cu partea întreagă în lei grupată pe mii cu punct, o virgulă și exact două cifre de bani, urmate (în mod implicit) de „ lei”: 0 → „0,00 lei”; 5 → „0,05 lei”; 123456 → „1.234,56 lei”; 100000000 → „1.000.000,00 lei”; -250 → „-2,50 lei”; fără unitate: 1200 → „12,00”. Semnul minus stă în fața întregii sume. Partea întreagă se taie din numărul întreg, nu dintr-un număr zecimal. În listele paginilor (nu în deciziile și problemele scrise), un „,00” de dinaintea lui „ lei” se taie: „416.600 lei”, „-16.000 lei”, dar „1.234,56 lei” rămâne.

**FAC-03.** **Sumă scrisă de un om.** Un text de lei (de exemplu „1.234,50”, „1234,5 lei”, „12”) se citește în bani: spațiile și „lei” (indiferent de litere mari sau mici) se scot; sunt acceptate doar „cifre cu puncte la mii și cel mult două zecimale după virgulă” sau „cifre simple cu cel mult două zecimale după virgulă”; „1.234,50” → 123450, „1234,5 lei” → 123450, „12” → 1200; „abc” și „1,234,5” → fără valoare (nul). O sumă formatată și citită înapoi dă aceeași valoare (1, 99, 100, 101, 99999, 123456789 trec). Regula este folosită doar de domeniu și de teste; nicio pagină din acest modul nu are câmp de sumă.

**FAC-04.** **Ceasul conturilor.** „Acum”, pentru facturi, este ceasul simulat al Event Control mutat pe calendarul conturilor (secțiunea 4.9.1): ziua de festival i (de la 0) devine ziua de referință plus i zile, ora rămâne ora simulată, iar în afara zilelor de festival, pe ceasul real, conturile rămân pe ziua 0. Funcția este pură: nu citește niciodată data calendaristică reală. Alegerea unei zile de festival cu ceasul demo mută conturile; oprirea ceasului demo le readuce.

**FAC-05.** **„Restantă” nu se scrie.** Starea scrisă a unei facturi este `emisa`, `aprobata` sau `platita`. Starea afișată „restantă” este starea unei facturi **neplătite** a cărei scadență este **strict înaintea zilei** ceasului conturilor (zi calendaristică, fără oră). O factură cu scadența chiar în ziua de azi nu e restantă. O factură plătită nu e niciodată restantă. Nicio operație nu scrie `restanta` în magazie.

**FAC-06.** **Zile de întârziere.** Pentru o factură neplătită cu scadența înaintea zilei de azi, numărul de zile calendaristice întregi dintre scadență și azi (o zi după scadență = 1); în rest 0. O factură aprobată de ambii dar neplătită și după scadență este restantă și are zile de întârziere; o plată o scoate din restanță.

**FAC-07.** **Numărul facturii.** `DEMO-` urmat de cele patru cifre din id (id-ul fără `fct-`).

**FAC-08.** **Direcția.** O factură a unui contract „prestări” este „de plătit” (organizatorul plătește); a unui contract „concesiune” este „de încasat” (firma plătește organizatorul). Pentru de încasat, butonul final și decizia spun „încasată” / „Încasarea”.

**FAC-09.** **Ordinea facturilor.** Descrescător după zile de întârziere, apoi crescător după scadență (text de zi, ordine lexicografică), apoi crescător după id.

**FAC-10.** **Pasul de aprobare, în cuvinte.** „plătită” dacă e plătită; altfel „aprobată de Financiar” dacă are a doua aprobare; altfel „aprobată de șeful departamentului, urmează Financiar” dacă are prima; altfel „așteaptă șeful departamentului”.

**FAC-11.** **Prima aprobare.** O dă șeful departamentului căruia îi aparține contractul sau directorul direcției acelui departament. Oricine altcineva, inclusiv șeful altui departament și un executant al aceluiași departament, primește `NOT_ENTITLED` (secțiunea 5.2). Se poate da o singură dată.

**FAC-12.** **A doua aprobare.** O dă Financiar: șeful unui departament financiar (13, 14, 15 sau 16) sau directorul direcției din care face parte departamentul 13. Vine **doar după** prima (altfel `STEP_ORDER`) și se dă o singură dată. După ea, `status` devine `aprobata`.

**FAC-13.** **Nu aceeași persoană.** Cele două aprobări sunt ale a doi oameni diferiți (`SELF_APPROVAL`), iar cine **propune** nu poate și **hotărî**: la prima aprobare, propunătorul este responsabilul contractului; la a doua, postul care a dat prima aprobare. Dacă propunătorul și cel care hotărăște sunt același post, operația e refuzată cu `SELF_APPROVAL`.

**FAC-14.** **Fiecare treaptă e o decizie.** Prima aprobare, a doua aprobare și plata scriu fiecare o decizie în registrul deciziilor (secțiunea 4.10) și o linie de jurnal de modul. Factura păstrează în `approval_department.decision_id`, `approval_finance.decision_id` și `paid_decision_id` id-ul deciziei. Nicio treaptă nu se desface.

**FAC-15.** **Plata.** Se poate înregistra doar pentru o factură cu ambele aprobări, doar de Financiar (șef de departament financiar sau directorul direcției financiare), o singură dată (o factură plătită nu se mai plătește: `ALREADY_PAID`; una neaprobată dă `NOT_APPROVED`). Înregistrarea scrie `status` `platita`, `paid_at` momentul real al cererii și `paid_decision_id`. Nu se mișcă niciun ban: nu există nicio integrare de plată.

**FAC-16.** **Aprobările din interfață se fac „în numele postului pe care îl numește regula”.** Organizatorul (sau proprietarul) apasă butonul; serverul alege postul: pentru prima aprobare, șeful departamentului contractului (primul post de nivel „șef de departament” din departament); pentru a doua aprobare și pentru plată, „Trezorier-șef”, iar dacă nu există, „Director financiar”. Decizia se scrie sub numele acelui post. Răspunsul de succes spune titlul postului.

**FAC-17.** **O factură plătită nu se mai schimbă.** Nu se aprobă (`ALREADY_PAID`, „Factura e plătită: nu se mai aprobă.”) și nu se plătește a doua oară („Factura e deja plătită.”).

**FAC-18.** **Contractul.** Starea unui contract înaintează cu o treaptă (ciornă, semnat, în derulare, încheiat), doar de șeful departamentului lui (sau directorul direcției) ori de Financiar; un contract încheiat nu mai avansează. Regula aparține modulului 15 (pagina de contracte o apelează); aici este doar fiindcă ține de aceleași drepturi și linii de jurnal (`financiar.contract_status`).

**FAC-19.** **Bugetul: ce înseamnă coloanele.** Pentru un departament cu buget: `allocated` = ce i s-a dat; `committed` = suma valorilor contractelor lui de tip „prestări” care **nu** sunt ciorne (concesiunile nu intră: sunt bani încasați, nu cheltuiți); `paid` = suma facturilor **plătite** ale contractelor lui „prestări” (inclusiv ale ciornelor, dacă ar exista); `left` = `allocated` minus `committed`, negativ dacă s-a angajat mai mult; `over` = `committed` strict mai mare ca `allocated`. Un buget egal cu angajatul nu e depășit.

**FAC-20.** **Bugete: ordine.** După id de departament, cu ordine numerică („dep-13” înaintea lui „dep-25”). Departamentele fără buget nu apar.

**FAC-21.** **Bara de progres a bugetului.** Valoarea barei este angajat împărțit la alocat, plafonată la 1 (0 dacă alocatul e 0); pragul vizual minim al barei este 1,5%; culoarea e roșie la depășire. Procentul din etichetă este rotunjit și poate depăși 100.

**FAC-22.** **Filtrul pe departament.** Cu `?dep=<id>` valid, paginile arată doar contractele, facturile și bugetul acelui departament; un id care nu e departament înseamnă toate. Lista de departamente cuprinde departamentele care au un buget sau un contract, scrise „<cod> · <nume>”, sortate după acest text cu ordine numerică.

**FAC-23.** **Filtrul de stare al facturilor.** „Neplătite” (implicit): toate cu starea derivată diferită de „plătită” (deci emise, aprobate și restante). „Restante”: doar starea derivată „restantă”. „Toate”: toate. Rezumatul de lângă filtru („{n} facturi · {late} restante · {sumă}”) se calculează pe toate facturile vizibile, nu pe cele filtrate. Se afișează cel mult 150 de rânduri; dacă sunt mai multe, apare „Primele 150 din {total}.”.

**FAC-24.** **Un singur buton principal pe pagina de facturi.** Butoanele de pe rândurile de facturi sunt toate de varianta discretă (secundară); niciunul nu e „principal”. Plata nu trebuie să fie a doua culoare tare a ecranului.

**FAC-25.** **Vederea asupra conturilor este aceeași peste tot.** Aceeași regulă (secțiunea 4.6) decide ce vede o sesiune în API, în panoul locului și în probleme; nimic nu se decide de două ori. Un șef de echipă sau un executant nu deține niciun departament întreg, deci nu vede nicio linie de conturi.

**FAC-26.** **Stocul se ține doar la baruri și la standuri.** Orice alt loc dă `NOT_A_STOCK_PLACE` („Stocul se ține doar la baruri și la standuri.”).

**FAC-27.** **Lista de produse a unui loc este deterministă.** Depinde doar de id-ul locului, de felul lui (bar sau stand) și de sămânța zilei; aceeași în telemetrie, pe pagina de stoc și în panouri (secțiunea 5.5): 7 până la 10 produse la un bar, 6 până la 8 la un stand; capacitatea e multiplu de 10, cel puțin 10; pragul e o cincime din capacitate, rotunjit.

**FAC-28.** **Un produs e „sub prag” când cantitatea pe raft e cel mult pragul.** Cantitatea pe raft este nivelul (0 până la 1) înmulțit cu capacitatea, rotunjit la întreg. `low` = cantitate ≤ prag (egalitatea contează ca sub prag).

**FAC-29.** **Nivelul locului este o singură cifră.** Nivelul unui bar sau stand în Event Control este media nivelurilor produselor lui, ponderată cu capacitatea (rezultat 0 dacă locul n-are capacitate). Pagina de stoc, panoul locului și vederea compactă din Event Control arată aceeași valoare la același moment real, fie cu ceasul real, fie cu ceasul demo pus pe o seară de festival. Cantitățile de pe raft, adunate și împărțite la capacitatea totală, dau același nivel până la rotunjirea la unități.

**FAC-30.** **Alocatul din datele demo.** Pentru un departament cu angajat A și coeficient K (secțiunea 5.7): alocat = rotunjit(A × K / 10.000) × 10.000 (în bani, deci multiplu de 100 de lei), K implicit 1,2; plus bugetul administrativ fix de 12.000.000 bani pentru departamentele 13 până la 19.

**FAC-31.** **Stocul se citește la momentul real.** Pagina de stoc, panoul locului și vederea compactă primesc **momentul real** al cererii; telemetria adaugă ea însăși decalajul ceasului demo. Nu se trece niciodată prin stoc un moment al calendarului conturilor (decalajul s-ar aduna de două ori și un bar ar arăta două niveluri). Doar facturile se citesc pe calendarul conturilor.

**FAC-32.** **Ritmul pe oră și minutele rămase.** Pentru un produs, `per_hour` = ritmul (fracțiune din capacitate pe minut) × 60 × capacitate, rotunjit la întreg. `minutes_left` = dacă ritmul e peste 1e-9 și nivelul peste 0: nivelul împărțit la ritm, rotunjit, plafonat la 999; dacă ritmul e sub acest prag și nivelul peste 0: nul (nu se consumă); dacă nivelul e 0: 0. Pe ecran: nul → „-”; 999 → „peste 16 h” („over 16 h”); altfel „<N> min” (inclusiv „0 min”).

**FAC-33.** **Cine cere și cine decide marfa.** Cere postul care aprovizionează locul: „Coordonator aprovizionare baruri” pentru un bar, „Coordonator comercianți food” pentru un stand (primul post cu acel titlu, cel de la clădirea de comandă dacă sunt mai multe). Decide primul post de nivel „șef de departament” din lanțul de comandă de deasupra celui care cere (dacă nu există, nimeni, și acțiunea e refuzată cu „Cererea sau postul care hotărăște nu există.”). În datele demo: bar → `60b.1` cere, `F60` decide; stand → `61a.1` cere, `F61` decide.

**FAC-34.** **Cererea e o propunere.** O cerere creează propunerea în registrul deciziilor și un id de cerere; nu mișcă nimic. Înainte de decizie, cantitățile din stoc sunt aceleași cu cele ale unui magazin fără cerere, iar colecția mișcărilor rămâne goală.

**FAC-35.** **Validarea unei cereri.** În ordine: locul este bar sau stand; postul care cere există; după ce se aruncă liniile cu cantitate nulă sau negativă, rămâne cel puțin o linie; fiecare produs este din lista locului; fiecare cantitate este întreagă și cel mult capacitatea produsului. Primul eșec oprește cererea; nimic nu se scrie la eșec.

**FAC-36.** **Livrarea.** O aprobare scrie, pentru fiecare linie, o mișcare `livrare` cu `at` = momentul deciziei plus **30 de minute** (și `delivery_at` pe cerere). Telemetria adaugă livrarea abia când momentul trece: înainte de `at` cantitatea e neschimbată, după `at` e mai mare cu `qty` (plafonat la capacitate).

**FAC-37.** **Refuzul nu mișcă nimic.** Refuzul schimbă starea cererii în `refuzata`, scrie decizia și linia de jurnal, nicio mișcare, `delivery_at` nul.

**FAC-38.** **O cerere se decide o singură dată.** O cerere care nu e „ceruta” dă `ALREADY_DECIDED` („Cererea are deja o decizie.”). Cine a cerut nu poate hotărî (`SELF_APPROVAL`), iar un post din afara lanțului dă `NOT_ENTITLED`.

**FAC-39.** **Pierdere și corecție.** Regula există în domeniu (secțiunea 5.4); nu are ecran. O pierdere scade stocul din momentul ei, o corecție îl ridică (sau îl scade, dacă cantitatea e negativă).

**FAC-40.** **Citirea nu scrie.** Calcularea stocului, a vederilor de conturi, a panourilor, a problemelor și a salarizării nu schimbă nimic în magazie; o interogare repetată lasă numărul de modificări la zero.

**FAC-41.** **Problemele de conturi se calculează, nu se stochează.** O problemă de factură restantă apare când un departament are cel puțin o factură restantă și dispare când ultima e plătită; una de buget depășit apare când angajatul depășește alocatul și dispare când alocatul crește sau contractele scad. Dacă nu există nicio factură în magazie, nu există nicio problemă de conturi (nici de buget).

**FAC-42.** **O problemă de conturi aparține lui Financiar.** Se află la locul `central`; lanțul ei pornește din departamentele financiare (secțiunea 5.10); nu are acțiune de teren (`suggested_actions` gol): o încercare de a acționa asupra ei dă `ACTION_NOT_AVAILABLE`. Se vede doar de o sesiune care are un post în lanț (sau toată organizația); o sesiune din afara lanțului nu vede nici linia estompată „Există o problemă aici. Se ocupă: …” a problemelor de la locurile ei.

**FAC-43.** **Gravitatea facturilor restante.** Din vechimea celei mai vechi restanțe a departamentului: 30 de zile sau mai mult → 3; 7 sau mai mult → 2; sub 7 → 1.

**FAC-44.** **Gravitatea bugetelor depășite.** 3 dacă depășirea (angajat minus alocat), înmulțită cu 100, este cel puțin alocat înmulțit cu 15 (adică depășirea e cel puțin 15% din alocat); altfel 2.

**FAC-45.** **Salarizarea e o ciornă.** Fiecare ecran, fișier și text al ei spune „ciornă de demo, nu este stat de plată” sau „Ciornă, neaprobată”. Ciorna nu are stare „aprobată”, nu are buton de aprobare și nu se trimite nicăieri.

**FAC-46.** **Un rând pe post activ.** Un post intră în ciornă dacă nu are departament (director de direcție, director general) sau dacă departamentul lui este pornit. Un departament oprit își scoate posturile din ciornă. Numărul de rânduri este numărul de posturi ale departamentelor pornite.

**FAC-47.** **Orele.** Ore pe zi după tură: A 8, B 8, C 8, „birou” 9. Orele unui post = ore pe zi × numărul zilelor de festival (5).

**FAC-48.** **Tariful pe oră (demo).** În bani: direcție generală 12.000, director de direcție 9.500, șef de departament 7.000, șef de echipă 4.500, execuție 3.000. Tura C (noaptea) are un spor de 25%: tariful = rotunjit(tarif × 125 / 100). Rotunjirea e în sus de la jumătate (4.500 × 1,25 = 5.625; 3.000 × 1,25 = 3.750).

**FAC-49.** **Totalul unui om.** Ore × tarif, în bani întregi. Totalurile pe firmă și pe departament sunt sumele totalurilor oamenilor, iar suma lor este egală cu totalul general; numărul de oameni pe departamente însumează numărul de rânduri. Aceeași structură dă mereu aceeași ciornă.

**FAC-50.** **Gruparea.** Pe firmă: după câmpul „Angajator” al postului („Organizator” sau numele unei firme inventate). Pe departament: după `department_id`; un post fără departament se grupează sub „dir:<numele direcției>” și se numește cu numele direcției (sau „-” dacă direcția lipsește). Ordinea: descrescător după total, apoi alfabetic după nume, cu colația românească.

**FAC-51.** **Tariful din dosarul persoanei este același număr.** „Baza de plată” din dosarul unei persoane (modulul 12) este tariful pe oră al ciornei, cu sporul de noapte unde e cazul; nu există o a doua sursă de adevăr pentru plată.

**FAC-52.** **Exportul CSV.** Separator punct și virgulă, sfârșit de rând CRLF, sumele în lei cu virgulă zecimală (secțiunea 5.9); fișierul se descarcă ca „salarizare-ciorna-demo.csv”, cu marca de ordine a octeților (BOM) la început, `no-store`. Accesul e al organizatorului și al proprietarului.

**FAC-53.** **Accesul paginilor.** Cele patru pagini și cele două familii de formulare (facturi, stoc) sunt numai ale organizatorului și proprietarului. Un post (indiferent de nivel, nici măcar Trezorier-șef) nu le deschide; poarta (modulul 01) răspunde 403 la `/consola/facturi`, `/consola/bugete`, `/consola/stoc` și `/consola/salarizare` pentru o sesiune de post.

**FAC-54.** **Datele demo sunt vădit inventate.** Firmele au „Demo” în nume, numerele de înregistrare sunt `DEMO-nnnn`, e-mailurile se termină în `.example.test`, titularii sunt inventați, facturile se numesc `DEMO-nnnn`, iar fiecare pagină are insigna „Date de demo” (sau „Ciornă, neaprobată”). Nicio sumă nu pretinde să fie reală.

**FAC-55.** **Datele de pornire sunt versionate.** Un magazin la versiunea 1 nu se atinge (ce a aprobat sau a plătit cineva rămâne); un magazin gol sau mai vechi primește tot setul (firme, contracte, facturi, bugete) și este marcat cu versiunea 1. Un magazin fără structură (zero posturi) nu primește conturi și nu se marchează. Datele de pornire nu includ cereri sau mișcări de stoc.

**FAC-56.** **Mărimea datelor de pornire.** 15 firme, 51 de contracte, 150 de facturi, 26 de bugete; partea nouă din instantaneu este sub 70 KB, iar instantaneul întreg sub 700 KB.

**FAC-57.** **Limba.** Paginile se pot citi în română și în engleză (cookie `scena_lang`). Numele produselor și ale echipamentelor se traduc din glosar (secțiunea 4.4); numele firmelor, ale departamentelor, ale obiectelor de contract și ale titlurilor postelor rămân cum sunt; mesajele de eroare ale regulilor din domeniu (secțiunile 5.2 și 5.3) rămân în română și în varianta engleză, cu excepția celor din glosarul aplicației (secțiunea 6.3); titlurile problemelor de conturi se traduc cu tiparele din glosar („Food Court: 2 overdue invoices, RON 183,300, oldest 16 days late (demo)”).

**FAC-58.** **Fără em dash.** Niciun text de interfață al acestui modul nu conține linie de pauză lungă sau scurtă. Un test verifică regula pentru cheile `calm.*` din dicționar (inclusiv `calm.pay.tabs`); toate celelalte chei `fin.*` o respectă la fel.

**FAC-59.** **Panoul locului este tăiat pe sesiune.** O sesiune fără sferă primește nul; un id care nu e loc sau zonă dă nul; un loc din afara sferei dă nul; o zonă pe care sfera n-are voie să o deschidă dă nul. Stocul panoului cuprinde doar barurile și standurile din locurile care sunt ale sesiunii. Firmele și contractele urmează vederea asupra conturilor; restanțele panoului sunt doar ale contractelor de acolo, cele mai vechi întâi, iar `totals.overdue_amount` este suma lor.

**FAC-60.** **Un loc ales fără stoc.** Pe pagina de stoc, locul ales este cel din `?loc=` dacă există; altfel primul loc cu cel puțin un produs sub prag; altfel primul din listă.

### 5.2 Fluxul aprobării și plății unei facturi

**Acțiunea „Aprobă (șef departament)” / „Aprobă (Financiar)”** (formular al paginii de facturi, câmpurile ascunse `id` și `step` cu valoarea `departament` sau `financiar`; orice altă valoare a lui `step` înseamnă `departament`):

1. Serverul verifică rolul: organizator sau proprietar; altfel răspunde cu eroarea „Rolul tău nu are voie să facă asta.” și nu face nimic.
2. Caută factura după `id`, contractul ei, apoi postul care aprobă: pentru `departament`, șeful departamentului contractului (primul post de nivel „șef de departament” din departament); pentru `financiar`, „Trezorier-șef” (altfel „Director financiar”). Dacă factura sau postul lipsesc: eroare „Factura sau postul care aprobă nu există.” („The invoice or the approving post does not exist.”).
3. Apelează regula de aprobare (pașii de mai jos). La refuz: eroarea domeniului (primul mesaj), tradusă din glosar când există.
4. La succes: reîmprospătează pagina și răspunde „Aprobat de {titlul postului}.” („Approved by {title}.”).

**Regula de aprobare, verificări în ordine** (primul eșec oprește operația; nu se scrie nimic):

| Pas | Condiție de refuz | Cod | Mesaj |
|---|---|---|---|
| 1 | factura nu există | `INVOICE_NOT_FOUND` | „Factura nu există.” |
| 2 | contractul sau firma facturii lipsesc | `CONTRACT_NOT_FOUND` | „Factura nu are un contract valid.” |
| 3 | postul care aprobă nu există | `POST_NOT_FOUND` | „Postul <id> nu există.” |
| 4 | factura e plătită | `ALREADY_PAID` | „Factura e plătită: nu se mai aprobă.” |
| 5a | (treapta departament) prima aprobare e deja dată | `ALREADY_APPROVED` | „Șeful departamentului a aprobat deja factura.” |
| 5b | (treapta departament) postul nu e șeful departamentului contractului sau directorul direcției lui | `NOT_ENTITLED` | „Prima aprobare e a șefului departamentului căruia îi aparține contractul.” |
| 6a | (treapta financiar) nu există prima aprobare | `STEP_ORDER` | „Financiar aprobă abia după șeful departamentului.” |
| 6b | (treapta financiar) a doua aprobare e deja dată | `ALREADY_APPROVED` | „Financiar a aprobat deja factura.” |
| 6c | (treapta financiar) postul nu e șef de departament financiar sau directorul direcției financiare | `NOT_ENTITLED` | „A doua aprobare e a Financiarului: șeful unui departament financiar sau directorul direcției.” |
| 6d | (treapta financiar) același post a dat prima aprobare | `SELF_APPROVAL` | „Cele două aprobări sunt ale a doi oameni diferiți.” |
| 7 | propunătorul nu există sau e același cu cel care hotărăște | `SELF_APPROVAL` | „Cine propune nu poate și hotărî.” |

Propunătorul: la treapta departament, responsabilul contractului; la treapta financiar, postul care a dat prima aprobare.

Apoi: se scrie decizia (secțiunea 4.10), se construiește aprobarea `{ by_post_id, at = momentul cererii, decision_id }`, factura se rescrie cu aprobarea (la treapta financiar și cu `status` `aprobata`), se adaugă linia de jurnal `financiar.invoice_approved`. Rezultatul este factura nouă.

**Acțiunea „Marchează plătită” / „Marchează încasată”** (câmp ascuns `id`): rolul organizator sau proprietar; postul care plătește este „Trezorier-șef” (altfel „Director financiar”); dacă nu există: „Nu există postul care înregistrează plata.” („The post that records the payment does not exist.”). Regula de plată verifică în ordine: factura (`INVOICE_NOT_FOUND`), contractul (`CONTRACT_NOT_FOUND`), postul (`POST_NOT_FOUND`), „Factura e deja plătită.” (`ALREADY_PAID`), „Factura nu are cele două aprobări.” (`NOT_APPROVED`), „Plata o înregistrează Financiar.” (`NOT_ENTITLED`: cine plătește trebuie să fie șef de departament financiar sau directorul direcției financiare), „Cine propune nu poate și hotărî.” (`SELF_APPROVAL`, dacă postul care a dat prima aprobare e același cu cel care plătește). La succes: decizia plății, factura rescrisă cu `status` `platita`, `paid_at` și `paid_decision_id`, linia `financiar.invoice_paid`; răspuns „Înregistrat (demo, nu s-a mișcat niciun ban).” („Recorded (demo, no money moved).”).

Cazuri de verificat: după ambele aprobări, șeful departamentului nu poate plăti (`NOT_ENTITLED`); Financiar nu poate plăti înainte de aprobări (`NOT_APPROVED`).

### 5.3 Fluxul cererii de reaprovizionare

**Cererea** (formularul din detaliul unui loc; câmpurile `place` (ascuns) și `qty:<sku>` pentru fiecare produs):

1. Rol organizator sau proprietar; altfel eroarea de rol.
2. Postul care cere, din regula FAC-33; dacă nu există: „Nu există postul care aprovizionează locul.” („The post that supplies this place does not exist.”).
3. Liniile: fiecare câmp `qty:<sku>` cu valoare numerică finită **mai mare ca 0** devine o linie `{ sku, qty }`; celelalte se ignoră (câmpurile goale sau 0 nu fac parte din cerere).
4. Regula de cerere validează (FAC-35) cu aceste mesaje: „Stocul se ține doar la baruri și la standuri.” (`NOT_A_STOCK_PLACE`); „Postul <id> nu există.” (`POST_NOT_FOUND`); „Alege cel puțin un produs și o cantitate.” (`NO_LINES`); „„<sku>” nu se vinde la <numele locului>.” (`UNKNOWN_PRODUCT`); „Cantitatea pentru <nume produs> trebuie să fie un număr întreg până la <capacitate>.” (`BAD_QUANTITY`).
5. Scrie propunerea în registru (secțiunea 4.10), creează cererea `cerere-NNNN` (contor `stock_request_seq`), o scrie în magazie cu `status` `ceruta`, `decided_by_post_id`, `decided_at`, `delivery_at` nule, adaugă linia `financiar.restock_requested`.
6. Răspuns: „Cererea {id} e scrisă, așteaptă decizia.”

**Decizia** (butoanele „Aprobă” și „Refuză”, câmpurile ascunse `id` și `approve` cu `da` sau `nu`; orice altceva decât `da` înseamnă refuz):

1. Rol organizator sau proprietar.
2. Cererea și postul care decide (FAC-33, pe baza locului cererii); dacă lipsesc: „Cererea sau postul care hotărăște nu există.” („The request or the deciding post does not exist.”).
3. Regula de decizie: „Cererea nu există.” (`REQUEST_NOT_FOUND`); „Cererea are deja o decizie.” (`ALREADY_DECIDED`); apoi regulile registrului deciziilor, în ordinea lor: „Decizia <id> nu există.”, „Decizia a fost luată: nu se mai schimbă. O poți înlocui cu una nouă.”, „Postul <id> nu există.” (`POST_NOT_FOUND`), „Cine propune nu poate și hotărî. Hotărăște un post de deasupra lui în lanțul de comandă sau cel numit de procedură.” (`SELF_APPROVAL`), „„<titlu>” nu e în lanțul de comandă al celui care a propus și nu e numit de procedură, deci nu poate hotărî aici.” (`NOT_ENTITLED`). (Cele din registru vin din modulul 06.)
4. La aprobare: pentru fiecare linie o mișcare `livrare` (id `miscare-NNNN`, contor `stock_move_seq`) cu `at` = decizia + 30 de minute, `request_id`, `by_post_id` = cel care decide; cererea devine `aprobata`, cu `decided_by_post_id`, `decided_at`, `delivery_at`. La refuz: cererea devine `refuzata`, `delivery_at` nul, nicio mișcare. În ambele cazuri se scrie linia `financiar.restock_decided` (`approved` adevărat sau fals).
5. Răspuns: „Aprobată, marfa e pe drum.” sau „Refuzată.”; eroare: mesajul regulii.

**Alte căi care scriu aceleași cereri** (nu fac parte din acest modul, dar folosesc aceeași regulă): QM, la cererea proprietarului („trimite marfă la barul 6”), și recomandările de venit din modulul 17 („se termină un produs”) apelează regula de cerere cu postul care cere din FAC-33 și lasă decizia la postul de deasupra; o cerere scrisă de acolo apare în lista de cereri a paginii de stoc.

### 5.4 Pierdere și corecție de stoc (regulă de domeniu, fără ecran)

Intrare: loc, produs, cantitate întreagă diferită de zero, felul (`corectie` sau `pierdere`), postul care notează. Verificări în ordine: loc cu stoc (`NOT_A_STOCK_PLACE`), post existent (`POST_NOT_FOUND`), produs din lista locului (`UNKNOWN_PRODUCT`, „„<sku>” nu se vinde la <loc>.”), cantitate (`BAD_QUANTITY`, „Cantitatea trebuie să fie un număr întreg diferit de zero.”). Scrie o mișcare cu `at` = momentul cererii; la `pierdere` cantitatea se scrie **negativă** (valoarea absolută, cu semn minus); la `corectie` cum e dată. Linia de jurnal `financiar.stock_move`. Un test cere: o pierdere de 100 de unități la 21:59 scade cantitatea de la 22:00; o corecție cu cantitatea 0 e refuzată.

### 5.5 Algoritmi: numărul pseudo-aleator și lista de produse a unui loc

**Amestecul.** `h(text, sămânță)`: se pornește de la numărul 2166136261, combinat cu sămânța printr-un SAU EXCLUSIV pe 32 de biți și tratat ca număr fără semn pe 32 de biți. Pentru fiecare unitate de cod UTF-16 a textului, în ordine: SAU EXCLUSIV între valoare și unitatea de cod, apoi înmulțire cu 16777619 păstrând doar cei mai mici 32 de biți (fără semn). La sfârșit: valoare SAU EXCLUSIV (valoare deplasată la dreapta cu 15 biți); înmulțire cu 2246822519 păstrând 32 de biți; valoare SAU EXCLUSIV (valoare deplasată la dreapta cu 13 biți); rezultatul fără semn pe 32 de biți. **`u(text, sămânță)`** = `h` împărțit la 4294967296, deci un număr în [0, 1) care depinde doar de argumente. Sămânța zilei în datele demo este `20261212`; mai jos „s” este sămânța zilei.

**Lista de produse a unui loc `p` de felul `f` (bar sau stand), cu sămânța `s`:**

1. Tabelul de bază este cel al felului (secțiunea 4.4), în ordinea lui; indicii încep de la 0.
2. Numărul de produse păstrate: la bar, 7 + partea întreagă a lui (`u(p, s+21)` × 4), adică 7 până la 10; la stand, 6 + partea întreagă a lui (`u(p, s+22)` × 3), adică 6 până la 8.
3. Fiecare rând de bază cu indicele `i` primește rangul `u(p + ":" + sku, s + 23 + i)`; rândurile se ordonează crescător după rang și se păstrează primele atâtea cât s-a calculat la pasul 2. (Ordinea rangurilor nu contează mai departe, doar mulțimea păstrată.)
4. Produsele păstrate rămân în **ordinea tabelului de bază**.
5. Factorul de mărime al locului: `m = 0,8 + 0,5 × u(p, s+17)`. Capacitatea fiecărui produs păstrat este maximul dintre 10 și (rotunjirea la întreg, jumătățile în sus, a lui capacitatea de bază × `m` / 10) × 10.
6. Ritmul normalizat: media ponderată cu capacitatea a ritmurilor de bază ale produselor păstrate, `M` = Σ(capacitate × ritm) / Σ(capacitate); ritmul fiecărui produs = ritmul de bază / `M`. Astfel media ponderată a ritmurilor unui loc este exact 1.
7. Pragul = rotunjirea (jumătățile în sus) lui 0,2 × capacitate. Unitatea și costul rămân cele din tabelul de bază.

**Nivelul de start al unui loc:** la bar, 0,9 + 0,1 × `u(p, s)`; la stand, 0,9 + 0,1 × `u(p, s+3)`; același nivel pentru toate produsele locului.

**Echipamentele unui loc:** pentru `n(sare, jos, sus)` = jos + partea întreagă a lui (`u(p, 900 + sare)` × (sus − jos + 1)): la bar, case de marcat `n(1, 2, 4)`, dozatoare de bere `n(2, 2, 4)`, frigidere `n(3, 1, 3)`; la stand, case de marcat `n(4, 1, 2)`, plite sau grile `n(5, 1, 3)`, frigidere `n(6, 1, 2)`. Același rezultat la fiecare citire.

**Consumul unui bar sau stand (modelul din telemetrie; modulul 08 îl găzduiește):** ritmul de bază al locului este `u0` × (0,8 + 0,5 × `u(p, s+11)`) la bar (`u0` = 0,00000015) și `u0` × (0,8 + 0,5 × `u(p, s+13)`) la stand (`u0` = 0,00000011), înmulțit cu numărul de oameni „serviți”: suma, peste sectoare, a oamenilor din sector înmulțiți cu ponderea dintre sector și loc din modelul de mulțime (modulul 08). Rezultatul este fracțiunea din capacitate pe minut pentru un produs cu ritm 1; un produs cu ritm `r` se consumă cu `r` ori acest ritm.

### 5.6 Algoritm: stocul unui loc la un moment

Intrare: magazia, momentul real `t`, opțional o mulțime de id-uri de loc. Ieșire: o listă de `PlaceStock`, sortată după id cu ordine numerică.

1. Citește telemetria la `t` (modulul 08): pentru fiecare bar și stand, nivelul locului și, pe produs (în ordinea listei de produse), nivelul și ritmul. Telemetria construiește ziua în pași de 2 minute de la deschiderea porților (14:00) până la „acum”: la fiecare pas, nivelul fiecărui produs devine nivelul vechi minus ritmul locului × ritmul produsului × durata pasului (minute), plus reumplerile din Event Control din pas (fracție adăugată la fiecare produs), plus livrările și corecțiile din pas (cantitatea mișcării împărțită la capacitatea produsului), limitat între 0 și 1; o numărătoare de stoc din scenariul serii grele pune toate produsele locului la nivelul numărat de la momentul ei. Înainte de 14:00 nivelurile sunt cele de start și ritmul e 0. Mișcările cu `at` după momentul curent nu se aplică încă.
2. Pentru fiecare loc din telemetrie care are în magazie felul `bar` sau `stand` (și, dacă s-a dat mulțimea, e în ea), listează produsele cu aceeași funcție ca telemetria (secțiunea 5.5) și construiește rândurile: `qty` = rotunjire(nivel × capacitate); `low` = `qty` ≤ prag; `per_hour` și `minutes_left` după FAC-32.
3. `level` al locului = valoarea din telemetrie (media ponderată a produselor); `units` = echipamentele locului; `low` = numărul de rânduri cu `low`; `requests` = cererile locului, cea mai nouă întâi (după `requested_at`).
4. Sortează locurile după id cu ordine numerică.

### 5.7 Algoritm: datele de pornire ale conturilor

Se construiesc firmele, contractele, facturile și bugetele **doar** când magazia are posturi și versiunea marcată e sub 1 (FAC-55); se șterg colecțiile vechi și se scriu cele noi. Construirea e pură (aceeași structură dă aceleași date).

1. **Firmele și contractele** sunt cele din modulul 15 (secțiunea 4.9.3 și 4.9.4). Un contract fără post responsabil (departament fără posturi) nu se creează.
2. **Facturile** se construiesc pentru fiecare contract, în ordinea contractelor; fie `index` poziția contractului în listă (de la 0):
   - un contract „ciornă” sau „semnat” nu are facturi;
   - numărul de facturi `parts`: 3 pentru o concesiune; 2 + (`index` modulo 4) pentru prestări;
   - `last` = cea mai mică dintre sfârșitul contractului și ziua de referință; `span` = zilele dintre început și `last`, cel puțin 1;
   - `each` = partea întreagă a lui (valoare / `parts` pentru un contract încheiat, valoare / (`parts` + 1) altfel) / 10.000, înmulțită cu 10.000 (în bani, multiplu de 100 de lei);
   - pentru fiecare `k` de la 0 la `parts` − 1: `issued` = început + partea întreagă a lui (`span` × (`k` + 1) / (`parts` pentru încheiat, `parts` + 1 altfel)) zile; `due` = `issued` + 30 de zile; id-ul = `fct-` și un contor global de patru cifre care crește în ordinea generării; suma = `each`, iar la ultima factură a unui contract încheiat, valoarea contractului minus (`parts` − 1) × `each`, ca suma să fie egală cu valoarea;
   - `stuck` (rămâne neplătită, deci restantă) dacă (`index` × 7 + `k`) modulo 13 = 0 și `due` este în ultimele 60 de zile dinaintea zilei de referință, dar cu cel puțin 5 zile înaintea ei (`due` ≥ ref − 60 și `due` < ref − 5);
   - `paid` dacă `due` < ref − 5 și nu e `stuck`. O factură plătită are `status` `platita`, `paid_at` = `due` − 3 zile la 09:00:00.000 UTC, `paid_decision_id` nul și nicio aprobare;
   - altfel, dacă nu e `stuck`, `due` ≥ ref, (`index` + `k`) modulo 3 = 0 și există șeful departamentului contractului și postul Financiar (șeful dep-14): `aprobata`, cu prima aprobare (șeful departamentului, la `issued`, ora 10:00:00.000 UTC) și a doua (șeful dep-14, la `issued` + 1 zi, ora 10:00:00.000 UTC), ambele cu `decision_id` nul;
   - altfel, dacă `due` ≥ ref, (`index` + `k`) modulo 3 = 1 și există șeful departamentului: `emisa` cu prima aprobare (șeful departamentului, la `issued` + 1 zi, 10:00:00.000 UTC);
   - altfel: `emisa` fără aprobări.
3. **Bugetele:** pentru fiecare departament cu contracte „prestări” care nu sunt ciorne, suma valorilor = `A`; alocat = rotunjire(`A` × `K` / 10.000) × 10.000, cu `K` după codul departamentului: 47 → 0,90; 63 → 0,94; 61 → 0,97; 29 → 1,18; 60 → 1,15; 49 → 1,25; 64 → 1,30; 54 → 1,20; 46 → 1,35; oricare altul → 1,2. Apoi departamentele 13 până la 19 primesc fiecare 12.000.000 bani.

### 5.8 Algoritm: vederile de conturi

- **Contractele vizibile:** cele ale căror departamente sunt permise vederii, sortate după id (ordine lexicografică de text). **Firmele vizibile:** toate firmele care au un contract vizibil sau al căror departament e permis, sortate după id. (Modulul 15.)
- **Rândurile de factură:** pentru fiecare factură al cărei contract există și al cărui departament e permis: starea derivată (FAC-05), direcția (FAC-08), firma (numele, sau id-ul dacă lipsește), departamentul (numele, sau id-ul), obiectul contractului, locul, zilele de întârziere și pasul (FAC-10); ordinea FAC-09.
- **Rândurile de buget:** FAC-19 și FAC-20.
- **Text rămas din versiuni vechi:** cardul de context al salarizării spune „Orele și sumele pe luna în curs.”; ciorna acoperă de fapt cele 5 zile ale festivalului (vezi 6.3).

### 5.9 Algoritm: salarizarea și exportul CSV

1. Pentru fiecare post al magaziei, în ordinea id-urilor cu colație numerică (engleză, „1a.1” înaintea lui „1a.1.1.1”, „F13” după cifre), dacă postul e activ (FAC-46): `hours` = ore pe zi după tură × 5; `rate` după FAC-48; `total` = `hours` × `rate`; `department` = numele departamentului sau, la cei fără departament, numele direcției (sau „-”).
2. Totalurile după FAC-49 și FAC-50.
3. **CSV:** corpul începe cu marca BOM (U+FEFF). Linii, separate prin CR și LF, cu un CR LF și după ultima linie:
   - linia 1: „# ciornă de demo, nu este stat de plată”;
   - linia 2: „# Stare: ciornă, neaprobată. Tarifele și sumele sunt valori de demo.”;
   - linia 3 (antetul, 11 coloane separate prin „;”): „Post;Titlu;Titular (inventat);Nivel;Departament;Angajator;Tură;Zile;Ore;Tarif pe oră (demo, lei);Total (demo, lei)”;
   - câte un rând pe post, cu cele 11 valori: id-ul postului, titlul, titularul, numele nivelului („Direcție generală”, „Director de direcție”, „Șef de departament”, „Șef de echipă”, „Execuție”), departamentul, angajatorul, tura (`A`, `B`, `C` sau `birou`), zilele, orele, tariful în lei cu virgulă (fără „ lei”, de exemplu „30,00”), totalul în lei cu virgulă și puncte la mii (de exemplu „1.350,00”). O valoare care conține ghilimele, punct și virgulă sau un rând nou se pune între ghilimele, cu ghilimelele dinăuntru dublate.
   Deci numărul de linii este 3 plus numărul de posturi.

### 5.10 Algoritm: problemele de conturi

Intrare: magazia și momentul conturilor (ceasul din FAC-04). Dacă nu există nicio factură, rezultatul e lista goală.

**Facturi restante:** se iau rândurile de factură ale tuturor conturilor cu starea „restantă”, grupate pe departament în ordinea în care un departament apare prima dată în lista sortată FAC-09. Pentru fiecare grup: cea mai veche factură (scadența cea mai mică; la scadențe egale, prima din listă); `days` = zilele ei de întârziere; `total` = suma facturilor grupului; `name` = numele departamentului (sau id-ul). O problemă cu `key` „factura_restanta:<departament>”, `kind` `factura_restanta`, `work_point_id` `central`, gravitatea FAC-43, `since` = ziua scadenței celei mai vechi plus o zi, la 00:00:00.000 UTC, titlul „<nume>: <n> factură restantă|facturi restante, <total cu ,00 și lei>, cea mai veche de <days> zi|zile (demo)” (singular la 1), `finance` = { departamentul, numele, `total`, `n` }. **Buget depășit:** pentru fiecare rând de buget cu `over`, în ordinea FAC-20: `over` = angajat − alocat; gravitatea FAC-44; `since` = cea mai recentă dată de început dintre contractele „prestări” care nu sunt ciorne ale departamentului, la 00:00:00.000 UTC (dacă nu există niciunul, ziua dinaintea zilei de azi); titlul „<nume>: bugetul e depășit cu <over> (angajat <angajat> din <alocat>, demo)” (sume cu ,00 și lei); `finance` = { departamentul, numele, `over`, 1 }.

**Lanțul unei probleme** (posturi găsite după titlu exact: cel de la `central`, altfel primul din magazie):

| | Factură restantă | Buget depășit |
|---|---|---|
| observă (`noticed_by`) | „Analist trezorerie” | „Analist buget” |
| primul care răspunde | „Coordonator cash-flow” | „Controller principal” |
| decide | „Trezorier-șef” | „Director financiar” |
| coordonează cu | șeful departamentului vizat (primul post „șef de departament” al lui) și „Manager contractori” | șeful departamentului vizat și „Trezorier-șef” |
| informat | „Director financiar” | „Manager Event Control” |

Din listele „coordonează cu” și „informat” se scot posturile deja folosite ca observator, prim răspunzător sau decident; dublurile se elimină.

### 5.11 Dreptul de a vedea, pe straturi

1. Poarta (modulul 01): o sesiune de post, client, artist sau echipă primește 403 la cele patru adrese; fără sesiune, redirecționare la `/parola`.
2. Pagina: verificarea dreptului „harta” a paginii: doar organizatorul și proprietarul; altfel 404.
3. Acțiunea: rolul organizator sau proprietar; altfel „Rolul tău nu are voie să facă asta.” (cod `NEAUTORIZAT`).
4. API-ul de citire (secțiunea 5.12): sfera sesiunii.
5. Exportul: dreptul „harta”; altfel 403 „Neautorizat.”.

### 5.12 API

**`POST /api/graphql`** (punctul unic de interogare al aplicației, modulul 02), cu două operații ale acestui modul. Ambele cer o sesiune: clientul, artistul și echipa sunt refuzați la matrice; organizatorul și proprietarul au acces; un post are acces cu verificările de mai jos; fără sesiune: refuzat.

| Operație | Argumente | Răspuns | Reguli |
|---|---|---|---|
| `scena_finPanel` | `id` (text, obligatoriu), `level` (text, opțional: `zone` pentru zonă, orice altceva sau lipsă = loc) | Panoul din secțiunea 4.7, sau nul | La matrice, pentru un post și un `level` care nu e `zone`, `id` trebuie să fie un loc al sferei lui (altfel operația e refuzată); `level` `zone` trece la rezolvator, care întoarce nul dacă zona nu e permisă. Rezolvatorul citește stocul la momentul real al cererii și facturile pe calendarul conturilor. |
| `scena_finance` | `kind` (text: `firms`, `contracts`, `invoices` sau `budgets`) | O listă de rânduri (4.5), sau nul | Rândurile sunt tăiate la vederea sesiunii (4.6): organizatorul, proprietarul, directorul general și Financiar primesc toate rândurile; un șef de departament sau un director, pe ale departamentelor lui; un șef de echipă sau un executant, lista goală; un `kind` necunoscut, o sesiune fără sferă (client) sau un post inexistent, nul. `invoices` se citește pe ceasul conturilor. |

Coduri: 401 pentru API fără sesiune, 403 pentru un rol care nu poate (poarta), eroare de operație refuzată din matrice (în formatul comun al API-ului, modulul 02).

**`GET /consola/salarizare/export`**: 200 cu fișierul CSV, 403 „Neautorizat.” altfel (secțiunea 5.9).

Formularele (acțiunile serverului) nu sunt rute publice cu nume; fiecare este apelată din pagina ei și răspunde formularului fie cu o eroare, fie cu un mesaj de reușită (afișate lângă buton).

## 6. Integrări și cazuri limită

### 6.1 Servicii externe, API-uri de browser, variabile de mediu

- **Servicii externe: niciunul.** Modulul nu apelează Claude, GPU, HeyGen, ElevenLabs, o bancă sau un serviciu de facturare. Nu are variabile de mediu proprii și nu are timeout-uri de rețea. Paginile se calculează pe server din magazia de date (fișier local sau rând Supabase, modulul 02); dacă magazia nu poate fi citită, se vede pagina de eroare a aplicației (modulul 03).
- **Poarta și sesiunile** (modulul 01) folosesc variabilele `SCENA_PASSWORD` și `SCENA_SESSION_SECRET` (nume; valorile nu apar niciodată în acest document).
- **Ceasul simulat și telemetria** (modulul 08): modulul citește de acolo ceasul (cu decalajul ceasului demo și cu starea „ceas oprit”) și nivelurile de stoc pe produs. Dacă modulul 08 nu există încă, o implementare poate folosi un model local minimal pe baza secțiunii 5.5 („Consumul unui bar sau stand”) și a secțiunii 5.6, cu o mulțime simulată pe sectoare.
- **Registrul deciziilor și jurnalul** (modulele 06 și 02): fiecare aprobare, plată și cerere de marfă scrie acolo; fără registru, acțiunile nu pot fi construite.
- **API-uri de browser:** `Intl.NumberFormat` (formatul RON în engleză), `Intl.DateTimeFormat` (zile scurte, fusul Europe/Bucharest); descărcarea CSV folosește antetul de răspuns `Content-Disposition`; nu există localStorage, cookie propriu (în afară de `scena_lang`) sau acces la hardware.
- **Căutarea din tabel** este doar JavaScript în pagină: filtrează rândurile după text, fără cerere.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Nu există nicio factură în magazie | Paginile arată tabele goale (la facturi, „Nicio factură cu filtrul ales.”); nu există nicio problemă de conturi, nici de buget |
| Un departament fără buget cu `?dep=` | Pagina de bugete arată un tabel fără rânduri, fără mesaj propriu |
| `?dep=` cu un id necunoscut | Se tratează ca „toate departamentele” și lista de departamente rămâne pe „Financiar: toate departamentele” |
| `?stare=` cu o valoare necunoscută | Filtrul „Neplătite” |
| `?loc=` necunoscut sau lipsă | Primul loc cu un produs sub prag; dacă nu există, primul loc din listă |
| Factura are scadența exact azi | Nu e restantă; devine restantă de mâine (ceasul conturilor) |
| Ceasul demo trece peste scadență | Factura devine restantă, apare în „Restante”, produce o problemă în Event Control și crește sumele din rezumat |
| Între 00:00 și 05:59 (ora de pe perete) | Ceasul conturilor e în ziua calendaristică următoare celei a zilei de festival (ora 03:00 înseamnă 27 noiembrie, nu 26) |
| Două aprobări în același timp pe aceeași factură | Scrierile în magazie se fac pe rând (blocarea din modulul 02); a doua primește `ALREADY_APPROVED` |
| Un contract al unui departament financiar (de exemplu 14): prima aprobare e dată de șeful lui (Trezorier-șef), a doua trebuie dată de alt post financiar | Pagina alege tot „Trezorier-șef” pentru a doua aprobare, deci răspunde `SELF_APPROVAL` „Cele două aprobări sunt ale a doi oameni diferiți.”; datele demo nu au contracte ale departamentelor financiare |
| Lipsește postul „Trezorier-șef” | Se folosește „Director financiar”; dacă lipsesc amândouă, aprobarea a doua dă „Factura sau postul care aprobă nu există.” și plata „Nu există postul care înregistrează plata.” |
| Un departament nu are șef (post de nivel „șef de departament”) | Prima aprobare dă „Factura sau postul care aprobă nu există.” |
| Suma unei facturi nu se împarte exact | Datele de pornire folosesc sume multiple de 100 de lei; la un contract încheiat, ultima factură ia restul, deci suma facturilor este exact valoarea contractului |
| Se cere reaprovizionare cu toate cantitățile 0 sau goale | „Alege cel puțin un produs și o cantitate.” |
| Cantitate peste capacitate sau neîntreagă | „Cantitatea pentru <produs> trebuie să fie un număr întreg până la <capacitate>.”; câmpul din pagină oprește și el valori peste capacitate (maxim) |
| Un `place` care nu e bar sau stand într-un formular trimis de mână | „Stocul se ține doar la baruri și la standuri.” |
| Un produs care nu e al locului | „„<sku>” nu se vinde la <loc>.” |
| Cererea e aprobată dar livrarea depășește capacitatea | Nivelul produsului se plafonează la 100% |
| Se citește stocul înainte de ora de deschidere (14:00) | Fiecare produs e la nivelul de start al locului, ritmul e 0, „Ajunge” arată „-” |
| Un produs a ajuns la 0 | `minutes_left` este 0, „Ajunge” arată „0 min”, produsul e sub prag |
| Cerere decisă de două ori | „Cererea are deja o decizie.” |
| Cine a cerut încearcă să decidă (apel direct) | `SELF_APPROVAL`; din interfață nu se poate, fiindcă pagina alege postul de deasupra |
| Mai mult de 150 de facturi după filtru | Primele 150, plus „Primele 150 din {total}.” |
| Un departament este oprit (modulul 06) | Posturile lui dispar din ciorna de salarizare; facturile și bugetul lui rămân |
| Titlul unui post conține „;” sau ghilimele | În CSV, celula se pune între ghilimele cu ghilimelele dublate |
| Magazie la versiune veche de date de pornire | La următoarea pornire se rescriu firmele, contractele, facturile și bugetele (aprobările făcute pe versiunea veche se pierd); la versiunea curentă nu se atinge nimic |
| Magazie fără structură (zero posturi) | Nu se creează conturi; paginile arată tabele goale |
| Se deschide pagina cu limba engleză | Textele din dicționar și numele produselor sunt în engleză; mesajele de eroare ale regulilor rămân în română (6.3) |
| Un post apasă un link către aceste pagini | Poarta răspunde 403 |
| Magazinul de date nu răspunde | Pagina de eroare a aplicației (modulul 02 hotărăște cum se salvează o cerere); formularul arată eroarea lângă buton |

### 6.3 Precizări

Precizările de mai jos câștigă în fața oricărei secțiuni anterioare, a documentelor mai vechi și a descrierilor din cataloagele de funcții:

1. **Etichetele butoanelor sunt cele din dicționar** („Aprobă (șef departament)”, „Aprobă (Financiar)”, „Marchează plătită”, „Marchează încasată”), nu cele din catalogul de funcții („Plătește”).
2. **Pierderea și corecția de stoc nu au ecran.** Catalogul de funcții spune că se pot nota; în aplicație există doar regula (secțiunea 5.4). Un constructor poate să nu o implementeze în interfață; trebuie să o implementeze în domeniu dacă vrea testul ei.
3. **„{n} produse” și „{n} cereri” nu au singular** („1 produse”, „1 cereri așteaptă decizia”). Un constructor poate corecta singularul; testele nu îl verifică.
4. **Lista cererilor arată codurile produselor** („300 apa-plata”), nu numele. Așa e în aplicația de referință; un constructor poate folosi numele, fără ca vreun test să se schimbe.
5. **Decizia plății scrie „restantă de N de zile”** cu „de” literal și pentru N = 1 („restantă de 1 de zile”). Testele cer doar începutul („Plata facturii” sau „Încasarea facturii”); un constructor trebuie să scrie textul de mai sus, iar o corectură gramaticală este permisă doar dacă începutul rămâne la fel.
6. **Cardul de context al salarizării** („Orele și sumele pe luna în curs.” / „The hours and the amounts of the current month.”) este un rest vechi: ciorna acoperă cele 5 zile ale festivalului, nu o lună. Textul se copiază așa cum e în dicționarul cardurilor, fiindcă aparține modulului 03.
7. **Mesajele de eroare ale domeniului nu sunt traduse în engleză.** Acțiunile trec mesajul prin glosarul aplicației, dar glosarul nu are intrări pentru ele, deci se văd în română și în limba engleză. Același lucru e valabil pentru „Rolul tău nu are voie să facă asta.”: glosarul îl cunoaște, dar aceste acțiuni nu îl trec prin glosar. Așa trebuie să rămână până când un glosar adaugă intrările.
8. **Stocul se compară prin relații, nu prin procente fixe.** Testele cer: nivelul locului este media ponderată; Event Control și pagina arată aceeași cifră; seara se consumă mai mult decât la deschidere; stocul nu crește fără livrare; produsele rapide ajung înaintea celor lente sub prag; o reumplere ridică fiecare produs. Tabelele din 4.9.8 și 4.9.9 sunt date fixe de referință, nu cerințe de procent.
9. **Aprobările din datele de pornire nu au decizie în registru** (`decision_id` nul), fiindcă au fost „date înainte de aplicație”. Registrul deciziilor pornește gol.
10. **Momentele scrise de acțiuni** (`at` la aprobare, `paid_at`, `requested_at`, `decided_at`) sunt momentul **real** al cererii, nu ceasul conturilor; ceasul conturilor se folosește doar pentru a calcula zilele de întârziere scrise în decizia plății.
11. **Postul din spatele unui buton** este mereu cel din regulă (FAC-16, FAC-33); nu se alege din interfață, deci un organizator nu poate alege altă persoană. Acesta este un compromis de demo: nu există sesiuni pe nume de persoană în aceste pagini.
12. **Câmpul „dreptul harta”** este numele intern al dreptului de a deschide aceste pagini (și paginile de structură, decizii, firme, contracte, punct, post, semnale); nu are legătură cu harta 3D.
13. **Problemele de conturi apar în Event Control cu ceasul conturilor**, nu cu cel al nivelurilor de stoc: motorul de probleme al modulului 08 trebuie să apeleze regula din 5.10 cu momentul conturilor.
14. **Nu există paginare**: lista are cel mult 150 de rânduri, iar celelalte tabele cuprind toate rândurile.

## 7. Criterii de acceptare

Datele sunt din 4.9 (magazia de pornire, momentul de referință 2026-11-26 12:00 UTC și, la stoc, ziua de 9 iulie 2026 în ceasul simulat, cu sămânța `20261212`). Fiecare linie corespunde unui test al aplicației de referință.

### 7.1 Grupul de teste «banii în lei»

- Dacă formatez 0 bani, atunci obțin „0,00 lei”; 5 bani dau „0,05 lei”; 123456 dau „1.234,56 lei”; 100000000 dau „1.000.000,00 lei”; -250 dau „-2,50 lei”.
- Dacă formatez 1200 bani fără unitate, atunci obțin „12,00”.
- Dacă citesc „1.234,50”, atunci obțin 123450 bani; „1234,5 lei” dă 123450; „12” dă 1200.
- Dacă citesc „abc” sau „1,234,5”, atunci nu obțin nicio valoare.
- Dacă formatez și apoi citesc înapoi 1, 99, 100, 101, 99999 și 123456789 bani, atunci obțin aceeași valoare.

### 7.2 Grupul de teste «starea unei facturi și vederile»

- Dacă o factură emisă are scadența D, atunci la ziua D (00:00) starea este „emisă” și zilele de întârziere sunt 0, iar la ziua D plus 1 starea este „restantă” și zilele de întârziere sunt 1.
- Dacă o factură e plătită, atunci starea ei este „plătită” chiar la un moment din 2030.
- Dacă citesc facturile la ziua de referință, atunci apar toate cele patru stări (emisă, aprobată, plătită, restantă).
- Dacă parcurg toate facturile din magazie, atunci nicio factură nu are starea scrisă „restantă”; stările scrise sunt doar emisă, aprobată sau plătită.
- Dacă citesc facturile, atunci există și facturi „de încasat” (concesiuni).
- Dacă citesc bugetele, atunci pentru fiecare, „rămas” este alocat minus angajat și „depășit” este adevărat exact când angajatul depășește alocatul; există bugete depășite și bugete în limită.
- Dacă citesc bugetul departamentului 47, atunci „angajat” este suma contractelor „prestări” ale lui care nu sunt ciorne, iar „plătit” este suma facturilor plătite ale acelor contracte.
- Dacă iau vederea „doar departamentul 47”, atunci contractele, facturile și bugetul întoarse sunt numai ale lui 47 (bugetul este un singur rând, `dep-47`) și contractele sunt mai puține decât toate.
- Dacă iau firmele departamentului 60, atunci fiecare firmă arată doar contractele lui 60.
- Dacă iau vederea sesiunii lui `F47`, atunci este „conturile lui dep-47”; la `F14`, `F13` și `DG` este „toate”; la `47a.1.1.1` este mulțime goală și „nu toate”; la `47a.1` și la o sesiune fără sferă este „niciun cont”.
- Dacă iau vederea unui director de direcție din direcția 7, atunci vede departamentul 47 și nu departamentul 60.

### 7.3 Grupul de teste «ceasul conturilor»

- Dacă citesc ceasul conturilor la 2026-11-26 14:30, la 2026-12-03 14:30 și la 2027-01-11 14:30 (ceas demo oprit), atunci în toate trei cazurile este 2026-11-26 14:30; problemele de factură restantă și lista de facturi (id, stare, zile) sunt identice.
- Dacă citesc ceasul la 2026-11-26 03:00, atunci este 2026-11-27 03:00; la 23:30 în aceeași zi este 2026-11-26 23:30.
- Dacă pun ceasul demo pe ziua 2026-07-10, minutul 1200, atunci ceasul conturilor este 2026-11-28 20:00; pe 2026-07-12, minutul 1530, este 2026-12-01 01:30; după oprirea ceasului demo, este din nou 2026-11-26 12:00.
- Dacă o factură neplătită are scadența după ziua de referință și ceasul demo trece peste ea, atunci devine restantă; înainte de asta nu era; numărul problemelor de factură restantă din vederea de control este egal cu al celor din pagini.

### 7.4 Grupul de teste «aprobarea în două trepte, plata și starea contractului»

- Dacă șeful departamentului aprobă prima treaptă și apoi Financiar a doua, atunci ambele reușesc, starea scrisă după prima rămâne „emisă”, după a doua devine „aprobată”, registrul deciziilor crește cu 2 decizii, jurnalul are 2 linii `financiar.invoice_approved`.
- Dacă citesc deciziile scrise, atunci fiecare are cel care a hotărât egal cu postul aprobării, „ce” conține numărul `DEMO-nnnn`, locul egal cu locul contractului, „ales” începe cu „Aprobă, pasul”, iar propunătorul diferă de cel care a hotărât.
- Dacă Financiar încearcă a doua aprobare înaintea celei dintâi, atunci primesc `STEP_ORDER`.
- Dacă un executant al departamentului sau șeful altui departament (nu financiar) încearcă prima aprobare, atunci primesc `NOT_ENTITLED` și factura rămâne fără aprobare.
- Dacă șeful departamentului încearcă a doua aprobare, atunci primește `NOT_ENTITLED`.
- Dacă aceeași treaptă se dă a doua oară, atunci e refuzată; dacă factura e plătită, atunci aprobarea dă `ALREADY_PAID`.
- Dacă factura sau postul nu există, atunci aprobarea e refuzată cu un cod (`POST_NOT_FOUND` pentru post).
- Dacă plătesc înainte de aprobări, atunci primesc `NOT_APPROVED`; după ambele aprobări, șeful departamentului nu poate plăti; Financiar poate; factura devine „plătită”, `paid_at` este momentul cererii, `paid_decision_id` arată o decizie al cărei text începe cu „Plata facturii” sau „Încasarea facturii”; a doua plată e refuzată.
- Dacă mut un contract „ciornă” cu un post din afara departamentului, atunci mutarea e refuzată; cu șeful departamentului, devine „semnat”; un contract încheiat nu mai avansează.

### 7.5 Grupul de teste «problemele de conturi»

- Dacă citesc problemele la ziua de referință, atunci există și probleme de factură restantă, și de buget depășit; fiecare are locul `central`, gravitatea 1, 2 sau 3, nicio acțiune sugerată și titlul conține „lei”.
- Dacă citesc lanțul unei probleme de factură restantă, atunci observatorul este din departamentul 14 și deciderul este „Trezorier-șef”; la o problemă de buget depășit pentru departamentul 47, deciderul este „Director financiar” și observatorul este din departamentul 13.
- Dacă număr problemele de factură restantă, atunci sunt exact atâtea câte departamente au facturi restante.
- Dacă plătesc (după ce le aprob) toate facturile restante ale unui departament, atunci problema lui dispare.
- Dacă încerc o acțiune de teren asupra unei probleme de factură, atunci primesc `ACTION_NOT_AVAILABLE`.
- Dacă citesc problemele cu sfera lui `F14` și a lui `F13`, atunci le văd pe toate cele de conturi.
- Dacă citesc cu sfera lui `F47`, atunci văd problema de buget a lui dep-47 și pe cele ale lui; pe cea a lui dep-60 și pe cele ale altor departamente nu le văd; sfera lui `F60` și sfera unui executant nu văd problema de buget a lui dep-47.
- Dacă un post din afara lanțului, aflat la `central`, citește problemele, atunci nu primește nicio problemă de conturi, nici linie estompată.
- Dacă un șef al departamentului 52 deschide vederea compactă de control, atunci nu conține nicio problemă de factură sau de buget; sfera lui `F47` conține `buget_depasit:dep-47`; sfera completă conține probleme de factură restantă.
- Dacă întreb dacă sfera lui `F60` poate acționa asupra problemei de buget a lui dep-47, atunci nu; sfera lui `F47`, da.
- Dacă sesiunea unui post (de exemplu `F14`, Financiar) cere dreptul de a deschide o pagină „harta”, atunci i se refuză; dar sfera lui permite departamentul propriu (`dep-14`).

### 7.6 Grupul de teste «stocul pe produse»

- Dacă citesc telemetria la 22:00, atunci pentru fiecare bar și stand, numărul de linii este numărul de produse ale locului, iar media ponderată cu capacitatea a nivelurilor produselor este nivelul locului (până la 12 zecimale).
- Dacă citesc vederea compactă din Event Control și stocul la 22:00, atunci nivelul fiecărui loc este același (până la 12 zecimale), iar cantitățile de pe raft adunate și împărțite la capacitatea totală dau nivelul până la 1 zecimală.
- Dacă compar 14:30 cu 22:00, atunci suma ritmurilor pe oră este mai mare la 22:00.
- Dacă compar 17:00 cu 02:00 (26:00), atunci fiecare cantitate de la 02:00 este cel mult cea de la 17:00; cel puțin un loc are produse sub prag la 02:00; la acel loc, produsul cu ritm cel mai mare are nivelul cel mult al celui cu ritm cel mai mic.
- Dacă adaug o reumplere de 0,5 la `bar-6` la 23:00, atunci nivelul de la 23:30 este mai mare ca fără ea și fiecare cantitate este cel puțin cea de dinainte.
- Dacă cer echipamentele lui `bar-3`, atunci sunt în ordinea „Casă de marcat”, „Dozator de bere”, „Frigider”, aceleași la fiecare citire și aceleași cu cele din `PlaceStock`.
- Dacă citesc stocul și vederea de control pe un magazin numărat, atunci numărul de modificări rămâne 0.
- Dacă la `bar-6`, la 22:00, postul care cere (`60b.1`) cere 300 de unități din primul produs, atunci cererea e `ceruta`, propunerea din registru nu e decisă, nu există nicio mișcare, iar cantitatea de la 22:40 este aceeași cu a unui magazin fără cerere.
- Dacă postul de deasupra (`F60`) aprobă, atunci cererea e `aprobata`, `delivery_at` este cu 30 de minute după, decizia are decident `F60` și „ales” = „Aprobă livrarea”, există o mișcare; cantitatea la 22:20 e egală cu a unui magazin fără cerere, iar la 22:50 e mai mare.
- Dacă postul de deasupra refuză, atunci nu există nicio mișcare, iar decizia are „ales” = „Refuză cererea”.
- Dacă cel care a cerut încearcă să decidă, atunci `SELF_APPROVAL`; dacă un șef de alt departament (dep-47) încearcă, `NOT_ENTITLED`; după o decizie, o alta e refuzată.
- Dacă cer reaprovizionare la `sector-1`, cu un produs inexistent, cu cantitate 1,5, cu cantitate peste capacitate, cu zero linii sau cu un post inexistent, atunci fiecare e refuzată și nu se scrie nicio cerere.
- Dacă notez o pierdere de 100 de unități cu un minut înainte de 22:00, atunci cantitatea de la 22:00 scade; o corecție cu cantitatea 0 e refuzată.

### 7.7 Grupul de teste «produsele și datele de pornire»

- Dacă număr datele de pornire, atunci sunt 12 până la 18 firme, 40 până la 60 de contracte, 120 până la 200 de facturi (în datele de referință 15, 51, 150).
- Dacă citesc firmele, atunci fiecare are „Demo” în nume, numărul de înregistrare `DEMO-nnnn`, e-mailul se termină în `.example.test`, marcajul `synthetic` adevărat, iar numele sunt distincte.
- Dacă citesc posturile, atunci firmele care sunt deja angajatori ai posturilor (cele cinci din structură) au oamenii lor legați prin „Angajator”; `Scena Demo Trei SRL` are 126 de oameni.
- Dacă citesc contractele și facturile, atunci sumele sunt numere întregi, fiecare contract are firmă, departament, post și loc reale, începutul e cel mult sfârșitul, iar la fiecare factură emiterea e înainte de scadență.
- Dacă adun facturile unui contract, atunci la un contract încheiat suma este egală cu valoarea contractului; la unul în ciornă sau abia semnat suma este 0; la oricare, cel mult valoarea.
- Dacă citesc stările contractelor, atunci apar toate cele patru.
- Dacă citesc produsele fiecărui bar și stand, atunci sunt 6 până la 10, pragul este rotunjit 20% din capacitate, capacitatea este pozitivă, iar media ponderată a ritmurilor este 1 (la 9 zecimale).
- Dacă rulez din nou seminarea pe un magazin la zi, atunci ce a aprobat cineva rămâne (decizia `decizie-0001` pusă pe o factură rămâne) și versiunea e 1.
- Dacă seminez un magazin fără structură, atunci nu apar firme și versiunea nu se marchează.
- Dacă fac un instantaneu al unui magazin complet, atunci partea nouă (firme, contracte, facturi, bugete) are sub 70 KB, iar instantaneul întreg sub 700 KB.
- Dacă citesc posturile magaziei, atunci sunt 959; patru firme care nu aveau posturi („Paza Demo Nord SRL”, „Lumini Demo Alfa SRL”, „Băuturi Demo Eta SRL”, „Catering Demo Delta SRL”) au acum; potrivirea e de departament și de rol (Paza Demo Nord are 20 de posturi, toate în dep-54, de scanner, șef de poartă sau redirectare; Lumini în dep-32; Băuturi în dep-60; Catering Delta doar la `stand-6` până la `stand-10`; Gustări Patru la `stand-1` până la `stand-5`); șase firme rămân fără personal; posturile de la `central` rămân ale organizatorului. (Acest bloc aparține modulelor 06 și 15; este în același fișier de teste.)

### 7.8 Grupul de teste «ciorna de salarizare»

- Dacă citesc ciorna, atunci are un rând pe post, cu 5 zile și ore egale cu orele turei înmulțite cu 5; la o execuție în tura C tariful este tariful execuției × 125 / 100 (rotunjit), la tura A tariful execuției.
- Dacă citesc fiecare rând, atunci totalul este un întreg egal cu ore × tarif; totalurile pe departamente și pe firme însumează totalul general; numărul de oameni pe departamente însumează numărul de rânduri.
- Dacă citesc totalurile pe firmă, atunci apar „Organizator” și „Scena Demo Trei SRL” (126 de oameni).
- Dacă opresc departamentul 47, atunci ciorna pierde exact rândurile lui.
- Dacă generez CSV-ul, atunci prima linie conține „ciornă de demo, nu este stat de plată”, a doua „neaprobată”, a treia are 11 coloane, numărul de linii este 3 plus numărul de rânduri, iar ultima coloană a primului rând de date arată o sumă cu virgulă (cifre, puncte la mii, virgulă, două cifre).
- Dacă o calculez de două ori, atunci rezultatele sunt identice.

### 7.9 Grupul de teste «acces la conturi și panou»

- Dacă un client, un artist sau echipa încearcă panoul locului sau conturile, atunci sunt refuzați; organizatorul poate panoul, proprietarul poate conturile; fără sesiune, refuz.
- Dacă postul `F60` cere conturile „contracte”, atunci poate; panoul la `bar-3` (loc, cu sau fără `level`) poate; panoul la `scena-1` (loc) e refuzat; postul `47a.1.1.1` poate panoul la `sector-1` și nu la `sector-2`; `F60` poate panoul la `sector-1` ca zonă.
- Dacă citesc conturile cu sesiunea lui `F47`, atunci doar contractele lui dep-47 (mai puține decât toate); cu `F14`, cu organizatorul și cu proprietarul, toate cele 51.
- Dacă citesc cu un executant sau un șef de echipă, atunci listele de firme, contracte, facturi și bugete sunt goale.
- Dacă citesc bugetele cu `F47`, atunci un singur rând, `dep-47`; un `kind` necunoscut dă nul; un client dă nul; un post inexistent dă nul.
- Dacă iau panoul lui `bar-3` cu sfera lui `F60`, atunci `accounts` e adevărat, stocul conține doar `bar-3`, iar contractele sunt toate ale departamentului „Baruri și băuturi”.
- Dacă iau panoul lui `sector-1` cu un executant, atunci `accounts` e fals, firmele, contractele și restanțele sunt goale; panoul lui `bar-3` cu aceeași sferă este nul.
- Dacă iau panoul lui `scena-1` cu sfera totală, atunci are contracte și firme; cu sfera lui `F14` (Financiar), panoul locului e refuzat (nul), iar zona `sector-1` este nulă sau are `accounts` adevărat.
- Dacă iau panoul zonei `sector-1` cu sfera totală, atunci `kind` este `zone`, `places` are mai mult de un loc, iar stocul e numai al locurilor din zonă; un id necunoscut, ca loc sau ca zonă, sau o sesiune fără sferă dau nul.
- Dacă iau panourile mai multor locuri, atunci restanțele fiecăruia sunt ordonate descrescător după zile, iar totalul restanțelor este suma lor.
- Dacă panoul unui loc și coloana din dreapta a Event Control sunt citite la același moment real (cu ceasul real sau cu ceasul demo pe 9 iulie, ora 22:00), atunci stocul `bar-3` este același (6 zecimale); la seara grea pregătită, stocul numărat al `bar-6` este același în panou și în coloană.
- Dacă citesc restanțele panoului pentru un loc al unei restanțe, atunci coincid (id și zile) cu cele din lista paginii de facturi la același moment al conturilor.

### 7.10 Grupul de teste «structura paginilor și a căilor»

- Dacă citesc sursa paginilor `/consola/facturi`, `/consola/bugete`, `/consola/stoc`, `/consola/salarizare`, atunci fiecare conține verificarea dreptului „harta”; acțiunile de factură și de stoc verifică rolul „organizator” înainte de orice schimbare.
- Dacă un post deschide `/consola/salarizare`, atunci poarta îl refuză; la fel un post de Financiar pentru `/consola/facturi`.
- Dacă o pagină a consolei folosește file secundare, atunci salarizarea are două file montate simultan, una vizibilă, și o adresă cu ancoră o deschide; paginile de facturi nu au niciun buton cu varianta „principal”.
- Dacă citesc numele produselor și unitățile unui bar și ale unui stand (altele decât `L` și `kg`), atunci toate au traducere în engleză în glosar.
- Dacă citesc cheile dicționarului `calm.*`, atunci fiecare există în română și engleză și nu conține linii de pauză.

## 8. Prompt de construcție

> **Construiește modulul 16, „Facturi, bugete, stoc și salarizare”, al aplicației Cue Drop.** Există deja modulele 01 (poarta și rolurile), 02 (magazia de date, jurnalul, `POST /api/graphql`), 03 (cadrul, RO/EN, tabele, file, antet), 06 (structura, posturile, locurile, registrul deciziilor), 08 (Event Control: ceasul simulat, telemetria, panourile unui loc, fila „Financiar” a problemelor), 12 (oameni) și 15 (firme și contracte, cu cele 15 firme și 51 de contracte din secțiunea 4.9.3 și 4.9.4). Citește înainte `../02-stack-si-conventii.md`, `../03-design.md`, `../04-date.md`, `../05-roluri-si-acces.md` și fișierul acesta de la capăt la capăt. **Nu scrie și nu copia cod mai vechi; scrie tot în timpul evenimentului.** Textele de interfață se copiază exact din secțiunea 3; regulile din secțiunea 5.1 sunt obligatorii și se numesc FAC-01 până la FAC-60.
>
> Pașii, în ordine:
> 1. **Bani și format** (FAC-01 până la FAC-03): bani întregi, formatul românesc de sumă, citirea unei sume scrise de om, formatul de listă (fără „,00”), formatul englezesc RON.
> 2. **Ceasul conturilor** (FAC-04, secțiunea 4.9.1): ziua de referință 2026-11-26, mutarea zilelor de festival, conturile rămân pe prima zi în afara festivalului; funcție pură.
> 3. **Tipurile și datele de pornire** (secțiunile 4.1 până la 4.4, 5.7 și 4.9.4 până la 4.9.6): facturile și bugetele, versionate (FAC-55), cu algoritmul exact din 5.7; verifică-le pe cele 18 facturi neplătite din 4.9.5 și pe cele 26 de bugete din 4.9.6.
> 4. **Vederile** (FAC-05 până la FAC-10, FAC-19 până la FAC-23, secțiunea 5.8): starea derivată „restantă”, zilele de întârziere, direcția, pasul de aprobare, ordinea, bugetul angajat, plătit, rămas.
> 5. **Aprobarea în două trepte și plata** (FAC-11 până la FAC-17, secțiunea 5.2, forma deciziei din 4.10): fiecare treaptă este o decizie în registru și o linie de jurnal; codurile și mesajele de eroare, în ordinea din 5.2.
> 6. **Vederea asupra conturilor și API-ul** (secțiunile 4.6, 4.7, 5.11, 5.12; FAC-25, FAC-59): `scena_finance` și `scena_finPanel`, tăiate pe sesiune.
> 7. **Problemele de conturi** (FAC-41 până la FAC-44, secțiunea 5.10): calculate, nestocate, cu lanțul din tabel; leagă-le la motorul de probleme al modulului 08 și la fila „Financiar”, cu linkurile din 3.6.
> 8. **Stocul** (FAC-26 până la FAC-40, secțiunile 5.3 până la 5.6): generatorul pseudo-aleator și lista de produse a locului (5.5) pe care o folosește **și** telemetria, citirea stocului, cererea și decizia de reaprovizionare cu livrare după 30 de minute.
> 9. **Salarizarea** (FAC-45 până la FAC-52, secțiunea 5.9): ciorna, totalurile, CSV-ul exact.
> 10. **Paginile** (secțiunea 3): `/consola/facturi`, `/consola/bugete`, `/consola/stoc`, `/consola/salarizare` și `/consola/salarizare/export`, cu antetul comun, tabelele, filtrele, formularele, stările și textele din secțiunea 3; sesiune de organizator sau proprietar (FAC-53), acțiunile care scriu verifică rolul din nou.
> 11. **RO/EN** (FAC-57, 4.4): toate textele din dicționar în ambele limbi; glosarul produselor; fără linie de pauză.
> 12. **Teste:** scrie teste pentru fiecare linie din secțiunea 7, folosind datele din 4.9; **gata când toate trec**.
>
> **Reguli care nu se negociază:** (a) toate sumele sunt bani întregi (FAC-01); (b) „restantă” nu se scrie niciodată în magazie (FAC-05); (c) stocul se citește la momentul real, facturile pe ceasul conturilor (FAC-31); (d) un singur număr pentru nivelul unui loc (FAC-29); (e) aprobarea a doua vine numai după prima, cu doi oameni diferiți, și fiecare treaptă e o decizie (FAC-11 până la FAC-14); (f) plata nu mută bani (FAC-15); (g) cine cere marfă nu o aprobă și marfa sosește la 30 de minute după aprobare (FAC-33 până la FAC-38); (h) salarizarea este o ciornă și se spune asta peste tot (FAC-45); (i) paginile sunt doar pentru organizator și proprietar (FAC-53); (j) datele sunt vădit inventate (FAC-54); (k) nu există servicii externe; (l) citirile nu scriu (FAC-40); (m) niciun cod din versiuni vechi, niciun text cu linie de pauză.

## 9. Prioritate la demo

**Prioritate: bonus.** Modulul lărgește povestea („organizatorul vede și banii, și marfa, și oamenii într-un singur loc”) și arată registrul deciziilor la lucru pe un alt domeniu (aprobare în două trepte, cerere de marfă aprobată de postul de deasupra), dar nu este necesar în demonstrația scurtă: povestea de bază (Event Control, QM, oameni, acreditări) stă fără el. Se adaugă după ce modulele obligatorii și cele importante funcționează; partea cea mai valoroasă pentru povestea demonstrației este stocul legat de Event Control și facturile restante din fila „Financiar”.

| Nivel | Ce intră | Ore estimate, cu AI |
|---|---|---|
| **Minim** | Salarizarea (pagina cu cele două totaluri și exportul CSV, cu datele din structura existentă); bugetele (pagina, bara, depășirile); facturile doar citite (lista, filtrul, starea „restantă” calculată din ceasul conturilor, fără aprobări). Datele de pornire (firme și contracte preluate din modulul 15; facturile și bugetele din 5.7). Fără panou, fără API, fără probleme în Event Control, doar română | 6 până la 9 |
| **Bun** | În plus: aprobarea în două trepte și plata cu decizie în registru și linie de jurnal (5.2); problemele de conturi (factură restantă, buget depășit) în fila „Financiar” din Event Control, cu lanțul din 5.10; pagina de stoc cu produsele pe loc, pragul, ritmul pe oră și minutele rămase, pe un model de consum preluat din telemetria modulului 08; engleza pentru cele patru pagini | 14 până la 20 |
| **Complet** | În plus: cererea de reaprovizionare cu aprobare de postul de deasupra și livrare după 30 de minute; regula de pierdere și corecție; panoul unui loc sau al unei zone și `scena_finance` tăiate pe sesiune (matricea de acces); filtrul pe departament peste tot; toate testele din secțiunea 7; glosarul produselor; datele demo exacte din 4.9 | 28 până la 38 |
