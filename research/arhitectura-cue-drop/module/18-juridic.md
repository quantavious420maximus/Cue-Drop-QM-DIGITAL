# Modulul 18: Juridic (regulamente, contradicții)

Prioritate la demo: **bonus**. Depinde de: [02 Magazia de date](02-magazie-date.md), [15 Firme și contracte](15-firme-contracte.md). Folosește și: [01 Poarta, roluri, coduri QR](01-poarta-roluri-qr.md) (cine intră pe pagină), [06 Structura și deciziile](06-structura-decizii.md) (registrul deciziilor, departamentul 07), [09 Consola, „Ce arde azi”](09-consola-semnale-creier.md) (semnalele de juridic), [11 Mesaje și jurnal](11-mesaje-jurnal.md) (notificarea „Regulă schimbată”), [19 Logistică și program](19-logistica-program.md) (contractul furnizorului și sarcinile din termene), [20 Recomandări și suport](20-recomandari-suport.md) (asistentul de bilet care răspunde din reguli), [23 Lansare și anti-fraudă](23-lansare-anti-frauda.md) (regulamentul unui organizator nou, limita de bilete), [37 Regie și scenarii](37-regie-scenarii.md) (scenariul „Se schimbă o regulă”).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).

Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact, cu varianta în engleză alături („RO” / „EN”). `<...>` într-un șablon este un loc rezervat, descris în cuvinte. „Regulă” este o valoare concretă (o sumă, un termen, o vârstă, o oră, o limită) scoasă dintr-o propoziție a unui document, cu propoziția-sursă păstrată. „Document” este un text încărcat (regulament sau contract). „Cheia” unei reguli identifică despre ce este vorba (de exemplu taxa de check-in). „În așteptare” înseamnă că regula nu are încă un om care a confirmat-o. „Contradicție” înseamnă două reguli cu aceeași cheie, valabile în același timp, cu valori diferite. Numele cu litere mici și liniuță jos (de exemplu `source_sentence`, `confirmed_by`) sunt nume de câmpuri și de colecții, adică denumiri pe care le alegem noi; nu sunt cod. Documentul nu conține cod; algoritmele sunt descrise în cuvinte, la nivel de reimplementare identică.

## 1. Scop

Modulul 18 este pagina „Juridic” din consolă. El răspunde la o singură întrebare a organizatorului: „ce spun, de fapt, documentele noastre și se contrazic între ele?”. Face șase lucruri:

1. **Citește documente.** Organizatorul lipește numele și textul unui regulament sau contract. Un extractor propune reguli. Extractorul este modelul Claude, dacă există cheie și comutatorul „Fără model” nu e pornit, altfel un set fix de tipare (sume, termene, vârste, ore, limită de bilete). Orice propunere se păstrează doar dacă propoziția-sursă chiar apare în textul documentului.
2. **Ține regulile în așteptare până le confirmă un om.** Nicio regulă nouă nu se aplică nicăieri înainte de confirmare. Organizatorul apasă „Confirmă” sau „Respinge”. O regulă respinsă dispare din magazie; jurnalul păstrează urma.
3. **Găsește contradicțiile.** Două reguli cu aceeași cheie, cu perioade de valabilitate care se suprapun și cu valori diferite se arată împreună, cu propozițiile lor. Se compară doar documentele din setul „inventat”.
4. **Arată regulile confirmate** într-un tabel (cheia, valoarea, documentul și propoziția-sursă, cine a confirmat) și permite schimbarea unei valori: întâi „Vezi impactul” (câte bilete și comenzi atinge), apoi „Aplică schimbarea”. Valoarea din document rămâne vizibilă, iar schimbarea intră în registrul deciziilor.
5. **Hrănește alte module.** Regulile confirmate sunt singura sursă pentru răspunsurile din Suport, pentru limita de bilete din Anti-fraudă, pentru ofertele de cazare din Recomandări și pentru sarcinile din termenele contractelor din Logistică. Contradicțiile devin semnale în „Ce arde azi”.
6. **Se poate cere și din afară.** Aceleași operații există în API-ul GraphQL (secțiunea 5.9).

### Non-scopuri

- Modulul nu dă sfat juridic. Documentele din demo sunt inventate (festivalul „Marea Albastră 2027”, organizatorul „Asociația Far din Larg” și furnizorul „Sonor Fictiv SRL” sunt fictive).
- Nu are un asistent propriu care răspunde la întrebări juridice. Asistentul de bilet (modulul 20) răspunde din regulile confirmate; Juridic doar le ține și le păstrează corecte.
- Nu arată textul întreg al unui document. Pagina arată doar propozițiile-sursă ale regulilor. Nu există vizualizare, editare sau ștergere de document.
- Nu are conturi de jurist: toate acțiunile se scriu sub numele fix „jurist:demo” (din pagină și din GraphQL).
- Nu rezolvă singur contradicțiile: arată conflictul, iar omul alege ce valoare rămâne prin „Schimbă valoarea”.
- Nu are perioade de valabilitate introduse de om: extractorul de tipare lasă mereu `valid_from` și `valid_to` goale. Câmpurile există și sunt respectate de detecție, dar nu au ecran.
- Nu compară regulamentele de lansare (setul „lansare”) la contradicții (acelea se arată în Lansare, modulul 23) și nu compară setul „real”.
- Nu traduce documentele: textele documentelor rămân în română, chiar dacă interfața e în engleză.
- Nu are paginare, căutare sau filtre pe liste.

## 2. Cine îl folosește

Detalii complete în [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și în [01 Poarta, roluri, coduri QR](01-poarta-roluri-qr.md).

| Rol | Acces la `/consola/juridic` | Ce vede și face | Limite |
|---|---|---|---|
| proprietar (parolă) | da | tot: încarcă, confirmă, respinge, schimbă valori | nicio limită de rol; limita de citiri cu modelul se aplică și lui (JUR-12) |
| organizator | da | tot ce vede proprietarul | la fel |
| post (de exemplu Director general) | nu: 403 | nimic | `/consola/juridic` apare în lista refuzată a rolului „post” |
| echipă | nu: 403 | nimic | rutele `/consola*` sunt refuzate |
| artist | nu: 403 | nimic | doar pagina propriului act |
| client | nu: 403 | nimic | doar magazinul și paginile lui |
| fără sesiune | nu: 307 la `/parola?inapoi=%2Fconsola%2Fjuridic` | nimic | `?x=1` se păstrează în calea codificată |

Actorul scris în jurnal și în registrul deciziilor pentru acțiunile din pagină și din GraphQL este mereu textul „jurist:demo”, indiferent dacă a apăsat proprietarul sau organizatorul. Scenariul „Se schimbă o regulă” (modulul 37) scrie cu actorul regiei.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (2), capturate din aplicația de referință:

- [/consola/juridic · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=64-2) · 1440x1122 · pagina 05 Platformă
- [/consola/juridic [detalii deschise] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=183-2) · 1440x3643 · pagina 05 Platformă
<!-- figma-end -->

Există o singură pagină, `/consola/juridic`, în cadrul consolei (meniu lateral, antet, temă: modulul 03). Nu există subpagini; o cale mai lungă, de exemplu `/consola/juridic/contradictii`, se potrivește în meniu tot pe „Juridic” (regula „cea mai lungă legătură potrivită”, modulul 03), dar nu are conținut propriu.

### 3.1 Cadrul paginii și meniul

- Titlul filei din browser: „Juridic · Cue Drop” (RO) și „Legal · Cue Drop” (EN).
- Intrarea din meniu: „Juridic” / „Legal”, în grupul „Platformă” (EN în modulul 03), în ordinea: „Integrare”, „Lansare”, „Anti-fraudă”, „Juridic”, „Creierul”, „Jurnal QM”. Calea meniului este `/consola/juridic`. Meniul are 29 de intrări în total; „Juridic” este a patra din grupul „Platformă”.
- Când departamentul cu codul 07 (cel de juridic) este oprit în modulul 06, intrarea „Juridic” dispare din meniu, dar pagina rămâne deschisă pe calea directă (nu există nicio verificare pe pagină).
- Pagina este mereu citită proaspăt la fiecare cerere (nu se păstrează în cache), fiindcă regulile se schimbă în timpul rulării.

### 3.2 Antetul paginii (sus)

1. Titlu: „Juridic” / „Legal”.
2. Subtitlu: „Regulile din documente, fiecare cu propoziția-sursă. Intră în vigoare doar după confirmarea unui om.” / „The rules found in documents, each with its source sentence. They take effect only after a person confirms them.”
3. Sub subtitlu, un rând pliabil (închis) cu eticheta „Despre această pagină” / „About this page”. Deschis arată: „Documentele din demo sunt inventate (Festivalul Marea Albastră 2027, organizator fictiv). Regulile extrase poartă propoziția-sursă și intră în vigoare doar după confirmarea unui om.” / „The documents in the demo are made up (Blue Sea Festival 2027, a fictional organiser). The extracted rules carry their source sentence and take effect only after a person confirms them.”
4. Antetul se încarcă separat de conținut și nu are schelet de încărcare (apare gol până vine).

### 3.3 Rândul de cifre (patru cartonașe)

Patru cartonașe în rând, în ordinea de mai jos. Fiecare are o etichetă mică deasupra, valoarea mare dedesubt și, ca text de ajutor (apare ca indiciu la trecerea cursorului, nu ca rând vizibil), explicația.

| # | Etichetă RO / EN | Valoare | Indiciu RO / EN | Clic |
|---|---|---|---|---|
| 1 | „În așteptare” / „Waiting” | numărul regulilor cu `confirmed_by` gol, din toate documentele | „de confirmat de un om” / „for a person to confirm” | duce la ancora `#pend` (panoul „Reguli în așteptare”) |
| 2 | „Contradicții” / „Contradictions” | numărul contradicțiilor din setul „inventat” | „în setul inventat” / „in the made-up set” | duce la ancora `#conf` (panoul „Contradicții”) |
| 3 | „Confirmate” / „Confirmed” | numărul regulilor cu `confirmed_by` completat | „în vigoare” / „in force” | nu e legătură |
| 4 | „Documente” / „Documents” | numărul tuturor documentelor din magazie (inventat, real și lansare) | „încărcate” / „uploaded” | nu e legătură |

Valoarea 0 se arată ca „0”, nu ca liniuță. Pe telefon cartonașele rămân un rând de patru care se poate așeza pe două rânduri (aspectul „kpi” din modulul 03).

### 3.4 Panoul „Reguli în așteptare”

Panou deschis permanent (nu se pliază), cu ancora `pend` pe titlu.

- Titlu: „Reguli în așteptare” / „Rules waiting”, urmat de un ecuson galben (ton de avertizare) cu numărul regulilor în așteptare.
- Gol: „Nicio regulă nu așteaptă confirmarea. Nimic nu intră în vigoare fără un om.” / „No rule is waiting for confirmation. Nothing takes effect without a person.”
- Cu conținut: o listă de rânduri, în ordinea în care au fost create regulile (ordinea magaziei, adică ordinea extragerii: documentul încărcat cel mai devreme primul, în document de sus în jos). Fiecare rând, ton de avertizare:
  1. Linia de titlu: textul `statement` al regulii (la extractorul de tipare este chiar propoziția), urmat de un ecuson accent cu `value` (de exemplu „75 RON”).
  2. Linia mică de sub titlu, în ordine: numele afișat al cheii (secțiunea 5.10), cu cheia brută ca indiciu la cursor; apoi „· Din: <numele documentului>” / „· From: <numele documentului>”; apoi un ecuson neutru cu setul documentului, scris ca valoare brută: „inventat”, „real” sau „lansare”; dacă documentul regulii nu se mai găsește în magazie: „necunoscut” / „unknown”.
  3. Dedesubt, un citat cu propoziția-sursă între ghilimele românești: „<source_sentence>”.
  4. La dreapta, două formulare cu câte un buton: „Confirmă” / „Confirm” (buton principal) și „Respinge” / „Reject” (buton discret, fără fundal). Fiecare trimite id-ul regulii într-un câmp ascuns.
- Clic pe „Confirmă”: acțiunea de server din secțiunea 5.5; rândul dispare din panou, cifra „În așteptare” scade cu 1, cifra „Confirmate” crește cu 1, iar regula apare în tabelul „Reguli confirmate”. Nu apare niciun mesaj de confirmare.
- Clic pe „Respinge”: rândul dispare, regula dispare din magazie, cifra „În așteptare” scade cu 1. Nu există confirmare în doi pași și nu există anulare.
- Pagina rămâne pe loc (nu se navighează); doar se reîncarcă datele paginii.

### 3.5 Panoul „Contradicții”

Panou deschis permanent, cu ancora `conf` pe titlu.

- Titlu: „Contradicții” / „Contradictions”, urmat de un ecuson: roșu (eroare) dacă numărul este mai mare ca 0, verde (succes) dacă este 0, cu numărul contradicțiilor.
- Subtitlu: „Se compară doar documentele din setul inventat.” / „Only the documents in the made-up set are compared.”
- Gol: „Nu s-a găsit nicio contradicție.” / „No contradiction was found.”
- Cu conținut: listă de rânduri în ton urgent, sortate crescător după cheie (comparare de text după regulile limbii, secțiunea 5.7). Fiecare rând:
  1. Titlu: numele afișat al cheii (indiciu: cheia brută), apoi cu text discret „cu valori diferite” / „with different values”.
  2. Linia mică: pentru fiecare regulă din contradicție, un ecuson accent cu valoarea și textul „în <documentul>” / „in <documentul>”, rânduite pe aceeași linie cu spațiu între ele (se înfășoară pe rânduri noi dacă nu încap).
  3. Dedesubt, un rând pliabil (închis) cu eticheta „Arată propozițiile din documente” / „Show the sentences in the documents”. Deschis, listează pentru fiecare regulă: numele documentului (text estompat) și propoziția-sursă ca citat între „ ”.
- Panoul nu are butoane: contradicția se rezolvă schimbând valoarea unei reguli din tabelul „Reguli confirmate” (secțiunea 3.6). După schimbare rândul dispare dacă valorile s-au egalat.
- Panoul arată contradicții și între reguli neconfirmate (nu filtrează după confirmare; secțiunea 5.7).

### 3.6 Rândul pliabil „Reguli confirmate”

Rând pliabil (închis la început), cu ancora `ok` pe titlu.

- Titlu: „Reguli confirmate” / „Confirmed rules”; la dreapta, numărul regulilor confirmate (fără ecuson).
- Gol (când se deschide): „Încă nicio regulă confirmată.” / „No rule confirmed yet.”
- Cu conținut: un tabel, în ordinea magaziei (o regulă schimbată rămâne pe același loc). Coloane: „Cheie” / „Key”, „Valoare” / „Value”, „Document și propoziția-sursă” / „Document and source sentence”, „Confirmată de” / „Confirmed by”, „Acțiune” / „Action”. Celulele:
  1. Numele afișat al cheii (indiciu: cheia brută).
  2. Valoarea curentă, aldin, fără rupere de rând.
  3. Numele documentului (estompat), rând nou, propoziția-sursă cursiv între „ ”; dacă regula a fost schimbată (`original_value` completat), încă o linie mică: „Valoare schimbată de organizator, documentul spune <valoarea din document>.” / „Value changed by the organiser, the document says <valoarea din document>.”
  4. Cine a confirmat (textul `confirmed_by`, de exemplu „seed” sau „jurist:demo”).
  5. Controlul „Schimbă valoarea” (secțiunea 3.6.1), lățime minimă de 12 rem.
- Pe telefon (sub 768 px) tabelul devine o listă grupată: numele cheii ca titlu al rândului, valoarea la dreapta lui, documentul și propoziția pe linia mică, controlul de schimbare dedesubt, la dreapta; coloana „Confirmată de” nu se mai afișează.

#### 3.6.1 Controlul „Schimbă valoarea”

Stări, în ordine:

1. **Închis (implicit):** un singur buton discret „Schimbă valoarea” / „Change the value”. Clic: se deschide editorul, cu câmpul precompletat cu valoarea curentă.
2. **Deschis, fără previzualizare:** un câmp de text cu eticheta pentru cititoare de ecran „Noua valoare” / „The new value” (nu are etichetă vizibilă), valoarea curentă precompletată; dedesubt două butoane: „Vezi impactul” / „See the impact” (principal) și „Renunță” / „Cancel” (discret).
3. **Deschis, cu previzualizare reușită:** apare un rând de stare: „Atinge <B> bilete din <C> comenzi” / „Touches <B> tickets in <C> orders”, urmat, dacă B este 0, de „ (în demo nu există încă bilete)” / „ (there are no tickets in the demo yet)”, urmat de punct. Butonul „Vezi impactul” este înlocuit cu „Aplică schimbarea” / „Apply the change”; „Renunță” rămâne.
4. **Deschis, cu previzualizare eșuată:** textul de eroare roșu al previzualizării (secțiunea 5.6), iar butonul rămâne „Vezi impactul”.
5. **Deschis, cu eroare la aplicare:** mesajul de eroare roșu deasupra butoanelor; editorul rămâne deschis.
6. **În lucru:** butoanele „Vezi impactul” și „Aplică schimbarea” sunt dezactivate cât timp cererea este în curs.

Reguli ale controlului:

- Orice modificare a textului din câmp șterge previzualizarea (și revine „Vezi impactul”): „Aplică schimbarea” apare doar pentru valoarea exact previzualizată.
- „Aplică schimbarea” reușită: editorul se închide, previzualizarea se șterge, pagina se reîncarcă: tabelul arată noua valoare și linia „Valoare schimbată de organizator, documentul spune …”.
- „Renunță”: închide editorul și șterge previzualizarea; textul tastat rămâne în câmp dacă editorul se redeschide în aceeași vizită.
- Tasta Enter în câmp nu are o acțiune proprie (câmpul nu este într-un formular).

### 3.7 Rândul pliabil „Încarcă un document”

Rând pliabil (închis la început), cu ancora `up` pe titlu, titlu „Încarcă un document” / „Upload a document”, fără număr. Conține un formular:

| Element | RO / EN | Detalii |
|---|---|---|
| Câmp text, obligatoriu | etichetă „Numele documentului” / „Document name”; înlocuitor „Regulament 2027” / „Rulebook 2027” | o linie; nume gol este refuzat și de browser (câmp obligatoriu) |
| Zonă de text, obligatorie, 7 rânduri | etichetă „Textul documentului” / „Document text”; înlocuitor „Lipește aici textul regulamentului sau al contractului.” / „Paste the text of the rulebook or the contract here.” | text liber, pe mai multe rânduri |
| Rând pliabil „Mai multe opțiuni” / „More options” (închis) | conține selectorul „Setul de date” / „Data set” | selectorul are lățime maximă de 20 rem pe ecran lat |
| Selector „Setul de date” | „Inventat (se arată pe scenă)” / „Made up (shown on stage)” cu valoarea inventat (implicit); „Real (doar test intern)” / „Real (internal test only)” cu valoarea real | alt dataset nu se poate alege din pagină |
| Buton de trimitere | „Încarcă și extrage regulile” / „Upload and extract the rules”; cât durează cererea: „Se extrag regulile…” / „Extracting the rules…” și butonul e dezactivat | |
| Rând de stare lângă buton | mesajul rezultatului (secțiunea 5.4), cu rol de stare pentru cititoare de ecran; verde la succes, roșu la eroare | rămâne afișat până la următoarea trimitere |

După o încărcare reușită formularul nu se golește (rămân numele și textul), iar listele de mai sus se reîncarcă: regulile noi apar în panoul „Reguli în așteptare”, cifra „Documente” crește cu 1.

### 3.8 Stări ale paginii

| Stare | Ce se vede |
|---|---|
| Încărcare | Antetul apare gol, iar locul conținutului arată trei dreptunghiuri de schelet (rol de stare, etichetă „Se încarcă” / „Loading”) |
| Gol (magazie fără documente) | Cifrele sunt 0; „Reguli în așteptare”: mesajul gol; „Contradicții”: „Nu s-a găsit nicio contradicție.” cu ecuson verde 0; „Reguli confirmate” închis, cu 0; formularul de încărcare disponibil. În aplicația completă magazia nu e goală (secțiunea 4.8) |
| Eroare de server la citire | Se aplică pagina de eroare comună a aplicației (modulul 03); modulul nu are o pagină de eroare proprie |
| Eroare la încărcare de document | Textul din secțiunea 5.4, roșu, lângă buton |
| Telefon (sub 768 px) | Panourile rămân pe o singură coloană (la fel și pe ecran lat); rândurile cu acțiuni se înfășoară; tabelul devine listă (secțiunea 3.6); ținte de atingere mari pe ecrane tactile |
| Fără drept | 403 (rolul nu are voie) sau redirecționare 307 la `/parola` (fără sesiune), de către poartă, înainte de a se desena pagina |
| Limita de citiri cu modelul depășită | Lângă buton: „Prea multe întrebări într-un timp scurt. Mai așteaptă câteva minute.” (RO) / „Too many questions in a short time. Wait a few minutes.” (EN), roșu |

### 3.9 Taste, accesibilitate și identificatori de test

- Toate butoanele se ating cu Tab și se apasă cu Enter sau Spațiu; rândurile pliabile se deschid cu Enter sau Spațiu pe titlu.
- Câmpul „Noua valoare” are etichetă pentru cititoare de ecran; rândurile de stare au rol de stare.
- Aplicația veche nu are atribute `data-testid` pe această pagină (testele ei verifică textele). Pentru testele noi, pagina trebuie să primească aceste identificatori: `juridic-kpi-pending`, `juridic-kpi-conflicts`, `juridic-kpi-confirmed`, `juridic-kpi-docs`, `juridic-pending-row` (pe fiecare rând în așteptare), `juridic-confirm` și `juridic-reject` (butoanele rândului), `juridic-conflict-row`, `juridic-confirmed-row`, `juridic-change` (butonul „Schimbă valoarea”), `juridic-change-input`, `juridic-impact`, `juridic-apply`, `juridic-cancel`, `juridic-upload-name`, `juridic-upload-text`, `juridic-upload-dataset`, `juridic-upload-submit`, `juridic-upload-status`.

## 4. Date

Colecțiile se numesc exact ca în [02 Magazia de date](02-magazie-date.md), secțiunea 4.2: `rules`, `documents`, `journal` (jurnalul), `decisions`; se citesc și `tickets`, `departments`. Entitățile partajate: [../04-date.md](../04-date.md).

### 4.1 Document (`documents`, cheia: id-ul documentului)

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text | da | „doc:” urmat de un identificator unic aleator | doc:5b1c…(un UUID) |
| name | text | da | numele, fără spații la capete; de cel mult 200 de caractere | Regulamentul campaniei Valul de Vară |
| text | text | da | textul integral, exact cum a fost trimis (nu se normalizează); de cel mult 200.000 de caractere | „Articolul 1. Organizatorul. …” |
| dataset | text | da | unul din „real”, „inventat”, „lansare” | inventat |
| uploaded_at | text, moment ISO | da | momentul încărcării | 2026-11-26T12:00:00.000Z |

Legătura dintre regulă și document se face prin **nume** (câmpul `document` al regulii), nu prin id. Două documente cu același nume se confundă în afișări și în comparații (JUR-31).

### 4.2 Regulă (`rules`, cheia: id-ul regulii)

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text | da | identificator unic aleator (UUID), fără prefix | 3f2a… |
| key | text | da | cheia regulii, de forma `<temă>.<fel>` sau doar `age` (secțiunea 5.2) | checkin.fee |
| statement | text | da | regula pe scurt (la tipare: propoziția întreagă) | Taxa de check-in este de 75 RON pe bilet. |
| value | text | da | valoarea normalizată | 75 RON |
| valid_from | text ISO sau nul | da | început de valabilitate (inclusiv); nul = fără început | nul |
| valid_to | text ISO sau nul | da | sfârșit de valabilitate (inclusiv); nul = fără sfârșit | nul |
| document | text | da | numele documentului sursă | Regulamentul Festivalului Marea Albastră 2027 |
| source_sentence | text | da | propoziția-sursă, cu spațiile albe strânse într-unul singur; nu poate fi goală | Taxa de check-in este de 75 RON pe bilet. |
| confirmed_by | text sau nul | da | cine a confirmat; nul = în așteptare | seed, jurist:demo |
| applies_to_skus | listă de text | nu | SKU-urile la care se aplică; lipsă sau goală = toate biletele | lipsă |
| original_value | text | nu | valoarea din document, păstrată când un om a schimbat `value`; lipsă când valoarea e cea din document | 50 RON |

Nu există colecție separată pentru „contradicții”: ele se calculează la fiecare citire (secțiunea 5.7).

### 4.3 Candidat de regulă (rezultatul extractorului, nu se păstrează)

Șase câmpuri: `key`, `statement`, `value`, `valid_from` (text sau nul), `valid_to` (text sau nul), `source_sentence`. Extractorul de tipare și cel cu Claude întorc aceeași formă. Doar candidații cu propoziția-sursă găsită în text devin reguli (JUR-09).

### 4.4 Contradicția (calculată)

| Câmp | Sens | Exemplu |
|---|---|---|
| id | stabil: cheia, două puncte, apoi id-urile regulilor implicate sortate crescător și unite cu „+” | checkin.fee:3f2a…+9c1d… |
| key | cheia comună | checkin.fee |
| rules | lista regulilor din contradicție, fiecare cu id, value, document, source_sentence, valid_from, valid_to și `confirmed` (adevărat dacă `confirmed_by` e completat) | |

### 4.5 Înregistrări în jurnal (`journal`)

Forma comună a înregistrărilor este în [02 Magazia de date](02-magazie-date.md), secțiunea 4.5. Evenimentele modulului:

| type | actor | subject | data | synthetic | Când |
|---|---|---|---|---|---|
| `document.uploaded` | nul | id-ul documentului | name, dataset | adevărat dacă dataset este „inventat” | la fiecare încărcare reușită |
| `rule.extracted` | nul | „rule:” și id-ul regulii | key, document | la fel ca mai sus | pentru fiecare regulă acceptată |
| `rule.confirmed` | „jurist:demo” (sau „seed” la pornire) | „rule:” și id-ul | key, value | fals | la „Confirmă” |
| `rule.rejected` | „jurist:demo” | „rule:” și id-ul | key, value, document | fals | la „Respinge” (regula a ieșit deja din magazie) |
| `rule.changed` | cel care a schimbat | „rule:” și id-ul | key, from (valoarea de dinainte), to, tickets_affected, orders_affected | fals | la fiecare schimbare reușită |
| `conflict.detected` | nul | „conflict:” și id-ul contradicției | key, values (valorile regulilor, în ordinea din contradicție) | fals | o dată pe contradicție (secțiunea 5.7) |

Notificarea pentru `rule.changed` („Regulă schimbată” / „<cheia>: din <vechi> în <nou>.”, spre `/consola/juridic`) este definită în modulul 02/11.

### 4.6 Decizia scrisă la o schimbare de valoare (`decisions`)

Fiecare schimbare reușită adaugă o decizie **deja luată** în registrul deciziilor (forma și numerotarea: [06 Structura și deciziile](06-structura-decizii.md), regula STR-37). Valorile scrise de Juridic:

| Câmp | Valoare |
|---|---|
| what | „Regula „<cheia>”: din <valoarea veche> în <valoarea nouă>” |
| where_work_point_id | „central” |
| proposed_by_post_id | id-ul postului cu titlul „Director juridic”; dacă nu se găsește după titlu, codul „F7” |
| based_on | „<documentul>: „<propoziția-sursă>”” tăiat la 400 de caractere |
| options | două: „Păstrează <valoarea veche>” cu consecința „Nimic nu se schimbă.”; „Schimbă în <valoarea nouă>” cu consecința „<B> bilete și <C> comenzi sunt atinse.” |
| decided_by_post_id | id-ul postului „Director afaceri juridice și instituționale”; la lipsă, codul „D2” |
| chosen | „Schimbă în <valoarea nouă>” |
| why | „Valoarea a fost confirmată de organizator în pagina Juridic.” |
| informed_post_ids | postul „Guest Services Manager”; la lipsă, „F56” |
| changed | „Regula <cheia>: din <valoarea veche> în <valoarea nouă>.” |
| source | „regula” |
| by | actorul schimbării |

În datele de pornire, după schimbarea valorii regulii `checkin.fee` cu valoarea „15”, registrul are exact o decizie, cu punctul de lucru „central”, propunător „F7”, hotărâtor „D2”, `chosen` „Schimbă în 15” și `changed` care conține „checkin.fee”.

### 4.7 Alte colecții citite

- `tickets` (modul 24): previzualizarea numără biletele și comenzile atinse (secțiunea 5.6).
- `departments` (modul 06): departamentul cu codul 07 ascunde intrarea din meniu.
- `ops` (modul 02): comutatorul `ai_off` („Fără model”) oprește citirea cu Claude.

### 4.8 Datele demo exacte

Sunt semănate la prima pornire și la „Pornește de la zero” (modulul 04). Ordinea în magazie: întâi regulamentul festivalului, apoi cel al campaniei, apoi contractul furnizorului (acesta din urmă îl adaugă modulul 19, la semănarea Logisticii). Semănarea Juridic este idempotentă: se face doar dacă `documents` este goală; o magazie salvată înainte de Juridic primește cele două regulamente la următoarea pornire. Toate regulile semănate au `confirmed_by` = „seed”.

#### 4.8.1 Documentele (texte exacte; fiecare linie este o linie a documentului)

**Document 1.** Nume: „Regulamentul Festivalului Marea Albastră 2027”, set „inventat”.

> Regulamentul Festivalului Marea Albastră 2027
> Document inventat pentru demo. Festivalul și organizatorul sunt fictive.
> Articolul 1. Obiectul regulamentului.
> Prezentul regulament se aplică Festivalului Marea Albastră 2027, organizat de Asociația Far din Larg.
> Articolul 2. Biletul de acces.
> Biletul de acces general permite intrarea în incinta festivalului în toate cele trei zile.
> Articolul 3. Prețul biletului.
> Prețul unui bilet de acces general este de 450 RON.
> Articolul 4. Check-in.
> Fiecare bilet trebuie confirmat prin check-in înainte de intrare.
> Articolul 5. Taxa de check-in.
> Taxa de check-in este de 75 RON pe bilet.
> Articolul 6. Termenul de check-in.
> Check-in-ul se poate face cu 7 zile înainte de începerea festivalului.
> Articolul 7. Programul ghișeelor.
> Ghișeele de check-in sunt deschise între 12:00 și 20:00.
> Articolul 8. Personalizarea biletului.
> Biletul se personalizează cu numele participantului până la 12 iunie 2027.
> Articolul 9. După personalizare.
> După termenul de personalizare, numele de pe bilet nu mai poate fi schimbat.
> Articolul 10. Rambursarea biletului.
> Cererea de rambursare se depune în termen de 14 zile de la achiziția biletului.
> Articolul 11. Modul de returnare.
> Valoarea biletului se returnează în contul din care s-a făcut plata.
> Articolul 12. Costul rambursării.
> Din suma rambursată se reține o taxă de procesare de 15 RON.
> Articolul 13. Brățara de plată.
> Fiecare participant primește o brățară de acces cu plata fără numerar.
> Articolul 14. Soldul brățării.
> Soldul rămas pe brățară se rambursează în termen de 30 zile după încheierea festivalului.
> Articolul 15. Activarea brățării.
> Taxa de activare a brățării este de 10 RON.
> Articolul 16. Vârsta de acces.
> Accesul este permis persoanelor cu vârsta de minimum 16 ani împliniți.
> Articolul 17. Minorii.
> Minorii sub 16 ani pot intra doar însoțiți de un adult.
> Articolul 18. Plata în rate.
> Plata în rate este disponibilă pentru comenzi de peste 300 RON.
> Articolul 19. Numărul de rate.
> Numărul maxim de rate este de 4, fără dobândă.
> Articolul 20. Prima rată.
> Prima rată se achită la momentul comenzii.
> Articolul 21. Ultima rată.
> Ultima rată trebuie plătită până la 1 mai 2027.
> Articolul 22. Upgrade.
> Un bilet poate fi mărit la o categorie superioară, în limita locurilor disponibile.
> Articolul 23. Taxa de upgrade.
> Taxa de upgrade este de 20 RON pe bilet.
> Articolul 24. Cererea de upgrade.
> Cererea de upgrade se depune până la 1 iulie 2027.
> Articolul 25. Porțile festivalului.
> Porțile festivalului se deschid la 16:00.
> Articolul 26. Modificări.
> Organizatorul poate modifica programul din motive de siguranță.

(Între articole documentul are un rând gol; liniile goale nu contează pentru extragere.)

**Document 2.** Nume: „Regulamentul campaniei Valul de Vară”, set „inventat”.

> Regulamentul campaniei Valul de Vară
> Document inventat pentru demo. Campania, festivalul și organizatorul sunt fictive.
> Articolul 1. Organizatorul.
> Campania Valul de Vară se adresează cumpărătorilor Festivalului Marea Albastră 2027 și este organizată de Asociația Far din Larg.
> Articolul 2. Participarea.
> Participarea la campanie este gratuită.
> Articolul 3. Rambursarea.
> Cererea de rambursare se depune în termen de 30 zile de la achiziția biletului.
> Articolul 4. Check-in.
> Taxa de check-in este de 50 RON pe bilet.
> Articolul 5. Vârsta.
> Pot participa persoane cu vârsta de minimum 18 ani împliniți.
> Articolul 6. Personalizarea.
> Personalizarea biletului se face până la 28 mai 2027.
> Articolul 7. Premiile.
> Premiile se acordă prin tragere la sorți, în prezența unui reprezentant al organizatorului.

**Document 3.** Nume: „Contract furnizare tehnică · Sonor Fictiv SRL (inventat)” (cu punct median, ca în nume), set „inventat”.

> Contract de furnizare tehnică · Sonor Fictiv SRL
> Document inventat pentru demo. Furnizorul, organizatorul și festivalul sunt fictive și nimic de aici nu este un contract real.
> Articolul 1. Lista tehnică.
> Furnizorul trimite lista tehnică a echipamentelor până la 15 iunie 2027.
> Articolul 2. Livrarea.
> Sistemul de sunet ajunge pe locul evenimentului cu 5 zile înainte de începutul festivalului.
> Articolul 3. Extensia de scenă.
> Pentru Orchestra Pietrelor Vii, extensia de scenă se montează cu 3 zile înainte de începutul festivalului.
> Articolul 4. Planul de montaj.
> Planul de montaj se predă organizatorului cu 14 zile înainte de începutul festivalului.
> Articolul 5. Avansul.
> Avansul se plătește în termen de 10 zile de la semnarea contractului.
> Articolul 6. Echipa tehnică.
> Furnizorul confirmă numele echipei tehnice până la 1 iunie 2027.
> Articolul 7. Penalități.
> Penalitatea pentru fiecare zi de întârziere este de 200 lei.

Atenție: primul rând al textului („Contract de furnizare tehnică · Sonor Fictiv SRL”) este diferit de numele din magazie; numele de păstrat în câmpul `name` este cel din rândul „Nume” de mai sus.

#### 4.8.2 Cele 26 de reguli rezultate (toate confirmate de „seed”, ordinea magaziei)

Documentul 1 („Festival”): 15 reguli.

| # | Cheie | Valoare | Propoziția-sursă |
|---|---|---|---|
| 1 | other.fee | 450 RON | Prețul unui bilet de acces general este de 450 RON. |
| 2 | checkin.fee | 75 RON | Taxa de check-in este de 75 RON pe bilet. |
| 3 | checkin.deadline | 7 zile | Check-in-ul se poate face cu 7 zile înainte de începerea festivalului. |
| 4 | checkin.time | 12:00 | Ghișeele de check-in sunt deschise între 12:00 și 20:00. |
| 5 | personalize.deadline | 2027-06-12 | Biletul se personalizează cu numele participantului până la 12 iunie 2027. |
| 6 | refund.deadline | 14 zile | Cererea de rambursare se depune în termen de 14 zile de la achiziția biletului. |
| 7 | refund.fee | 15 RON | Din suma rambursată se reține o taxă de procesare de 15 RON. |
| 8 | wristband.deadline | 30 zile | Soldul rămas pe brățară se rambursează în termen de 30 zile după încheierea festivalului. |
| 9 | wristband.fee | 10 RON | Taxa de activare a brățării este de 10 RON. |
| 10 | age | 16 | Accesul este permis persoanelor cu vârsta de minimum 16 ani împliniți. |
| 11 | installments.fee | 300 RON | Plata în rate este disponibilă pentru comenzi de peste 300 RON. |
| 12 | installments.deadline | 2027-05-01 | Ultima rată trebuie plătită până la 1 mai 2027. |
| 13 | fee | 20 RON | Taxa de upgrade este de 20 RON pe bilet. |
| 14 | other.deadline | 2027-07-01 | Cererea de upgrade se depune până la 1 iulie 2027. |
| 15 | other.time | 16:00 | Porțile festivalului se deschid la 16:00. |

Documentul 2 („Campanie”): 4 reguli.

| # | Cheie | Valoare | Propoziția-sursă |
|---|---|---|---|
| 16 | refund.deadline | 30 zile | Cererea de rambursare se depune în termen de 30 zile de la achiziția biletului. |
| 17 | checkin.fee | 50 RON | Taxa de check-in este de 50 RON pe bilet. |
| 18 | age | 18 | Pot participa persoane cu vârsta de minimum 18 ani împliniți. |
| 19 | personalize.deadline | 2027-05-28 | Personalizarea biletului se face până la 28 mai 2027. |

Documentul 3 („Contract”): 7 reguli, toate cu cheie generală.

| # | Cheie | Valoare | Propoziția-sursă |
|---|---|---|---|
| 20 | other.deadline | 2027-06-15 | Furnizorul trimite lista tehnică a echipamentelor până la 15 iunie 2027. |
| 21 | other.deadline | 5 zile | Sistemul de sunet ajunge pe locul evenimentului cu 5 zile înainte de începutul festivalului. |
| 22 | other.deadline | 3 zile | Pentru Orchestra Pietrelor Vii, extensia de scenă se montează cu 3 zile înainte de începutul festivalului. |
| 23 | other.deadline | 14 zile | Planul de montaj se predă organizatorului cu 14 zile înainte de începutul festivalului. |
| 24 | other.deadline | 10 zile | Avansul se plătește în termen de 10 zile de la semnarea contractului. |
| 25 | other.deadline | 2027-06-01 | Furnizorul confirmă numele echipei tehnice până la 1 iunie 2027. |
| 26 | other.fee | 200 RON | Penalitatea pentru fiecare zi de întârziere este de 200 lei. |

Observații: regula 13 are cheia „fee” (fără temă, fiindcă tema „taxe” coincide cu felul „fee”; afișată ca text brut „fee”); regulile 20 la 25 nu intră niciodată în contradicție între ele (JUR-22).

#### 4.8.3 Starea de pornire a paginii

| Element | Valoare |
|---|---|
| „În așteptare” | 0 |
| „Confirmate” | 26 |
| „Documente” | 3 |
| „Contradicții” | 4 (setul „inventat”) |
| Înregistrări de jurnal ale modulului la pornire | 55: 3 `document.uploaded`, 26 `rule.extracted`, 26 `rule.confirmed` (actor „seed”); niciun `conflict.detected` până la prima încărcare sau schimbare |
| Previzualizare pentru orice regulă fără `applies_to_skus` | „Atinge 11 bilete din 8 comenzi” (11 bilete în 8 comenzi în datele de pornire; cifrele vin din modulul 04) |

Cele patru contradicții, sortate după cheie:

| # | Cheie | Valorile (în ordinea magaziei) | Documentele |
|---|---|---|---|
| 1 | age | 16 și 18 | Festival și Campanie |
| 2 | checkin.fee | 75 RON și 50 RON | Festival și Campanie |
| 3 | personalize.deadline | 2027-06-12 și 2027-05-28 | Festival și Campanie |
| 4 | refund.deadline | 14 zile și 30 zile | Festival și Campanie |

Titlul semnalului „Ce arde azi” pentru fiecare: „Contradicție la „<cheia>””, cu detaliul „<valoare> în <document> și <valoare> în <document>” (de exemplu „16 în Regulamentul Festivalului Marea Albastră 2027 și 18 în Regulamentul campaniei Valul de Vară”).

### 4.9 Forma datelor în GraphQL

Sunt definite în schema comună din [02 Magazia de date](02-magazie-date.md) (API). Aici, doar ce ține de Juridic:

- **Document:** `id`, `name`, `dataset`, `uploaded_at`, `rule_count` (numărul regulilor cu `document` egal cu numele).
- **Regulă:** toate câmpurile din 4.2, plus `status` („pending” cât `confirmed_by` e nul, altfel „confirmed”) și `applies_to_skus` mereu listă (goală dacă lipsește).
- **Contradicție:** id, key, listă de reguli cu id, value, document, source_sentence, valid_from, valid_to, confirmed.
- **Încărcare:** document, `accepted` (reguli), `rejected` (key, reason, source_sentence), `user_errors` (cod, mesaj).
- **Previzualizare:** `tickets_affected`, `orders_affected`, `user_errors`.

## 5. Reguli

### 5.1 Reguli numerotate

**JUR-01.** **Nimic nu se aplică fără om.** O regulă nou extrasă trebuie să aibă `confirmed_by` nul și să nu fie citită de niciun alt modul (Suport, Anti-fraudă, Recomandări, Logistică, Lansare) până nu e confirmată. Singurul loc unde regulile neconfirmate se văd este pagina Juridic, semnalul „Reguli de confirmat” și GraphQL.

**JUR-02.** **Fiecare regulă are propoziția-sursă.** Nu trebuie să existe regulă cu `source_sentence` gol: o astfel de adăugare se refuză cu codul `SOURCE_REQUIRED` și mesajul „Regula trebuie să cuprindă propoziția din document pe care se sprijină.”

**JUR-03.** **Trei seturi de date.** `dataset` este „real”, „inventat” sau „lansare”. Din pagină și din GraphQL se pot încărca doar „inventat” (implicit) și „real”; „lansare” îl scrie doar pregătirea unei lansări (modulul 23). Din pagină, orice altă valoare decât exact „real” devine „inventat”.

**JUR-04.** **Limite de document.** Numele nu trebuie să fie gol după eliminarea spațiilor, iar textul nu trebuie să fie gol după eliminarea spațiilor. Dacă oricare e gol, încărcarea se refuză cu codul `DOCUMENT_EMPTY` și mesajul „Documentul are nevoie de un nume și de text.” Numele trebuie să aibă cel mult 200 de caractere (măsurate înainte de eliminarea spațiilor de la capete) și textul cel mult 200.000; la depășire: cod `DOCUMENT_TOO_LARGE`, mesajul „Numele poate avea cel mult 200 de caractere, iar textul cel mult 200.000.” (numărul formatat românește, cu punct pentru mii). Verificarea golului se face înaintea celei de mărime. Nimic nu se scrie la refuz.

**JUR-05.** **Numele se curăță, textul nu.** La păstrare, numele se taie la capete; textul se păstrează exact. Pentru extragere se dă extractorului numele curățat.

**JUR-06.** **O încărcare scrie documentul chiar dacă nicio regulă nu e acceptată.** Documentul se adaugă și se scrie `document.uploaded` înainte de a se evalua candidații; o încărcare fără nicio regulă acceptată este tot reușită (mesajul spune „0 reguli”).

**JUR-07.** **Documentul nu se șterge și nu se editează.** Nu există operație de ștergere sau de înlocuire a unui document. O regulă respinsă nu scoate documentul.

**JUR-08.** **Propoziția-sursă trebuie să existe în text.** Se compară propoziția candidatului și textul documentului după strângerea oricărui șir de spații albe (inclusiv rupturi de rând) într-un singur spațiu și după eliminarea spațiilor de la capete. Dacă propoziția strânsă este goală sau nu este conținută în textul strâns (potrivire exactă, cu litere mari și mici, cu diacritice), candidatul se respinge cu motivul `SOURCE_NOT_FOUND`.

**JUR-09.** **Ce se păstrează dintr-un candidat acceptat.** Regula nouă primește un id aleator, cheia, enunțul, valoarea, valabilitățile exact cum le-a dat extractorul, `document` = numele curățat al documentului, `source_sentence` = propoziția strânsă (nu cea originală), `confirmed_by` = nul. Pentru fiecare regulă acceptată se scrie `rule.extracted`.

**JUR-10.** **Ordinea regulilor.** Regulile se păstrează și se afișează în ordinea în care au fost acceptate: documente în ordinea încărcării, iar în document în ordinea propozițiilor; într-o propoziție, în ordinea: limită de bilete, taxă, termen, vârstă, oră (secțiunea 5.2).

**JUR-11.** **Extractorul se alege la fiecare încărcare.** Dacă există cheie Claude (variabila de mediu ANTHROPIC_API_KEY, necompletă după eliminarea spațiilor) și comutatorul „Fără model” (`ai_off`) nu e pornit, se folosește Claude cu cădere pe tipare (secțiunea 5.3); altfel, doar tiparele. Comutatorul pornit trebuie să facă pagina să spună asta în mesaj (JUR-14).

**JUR-12.** **Limita de citiri.** O sesiune poate încărca cel mult 6 documente în 10 minute. A șaptea încercare în fereastră se refuză cu mesajul „Prea multe întrebări într-un timp scurt. Mai așteaptă câteva minute.” (RO) sau „Too many questions in a short time. Wait a few minutes.” (EN), în limba paginii. Încercarea se numără înainte de orice validare (un document gol consumă și el din limită) și se numără și când nu există cheie Claude. Cheia de numărare este sesiunea (la cerere fără sesiune: „anonim”). Limita este în memoria instanței de server; fiecare instanță o numără separat. Limita se aplică pe pagină, nu și pe GraphQL (secțiunea 5.9).

**JUR-13.** **Modelul nu rulează cât magazia e ținută.** Apelul către Claude trebuie făcut înaintea scrierii în magazie (fără magazie ținută, cu timp maxim de 40 de secunde și o singură reîncercare), iar scrierea trebuie să fie o lucrare scurtă după el; dacă lucrarea se reia după o ciocnire de versiuni, modelul nu se mai întreabă, se refolosește răspunsul deja primit ([02 Magazia de date](02-magazie-date.md), regulile despre lucrări).

**JUR-14.** **Mesajul de după încărcare.** Succes: „Documentul a fost încărcat. <N> reguli așteaptă confirmarea.” (N este numărul regulilor acceptate; se scrie „reguli” și pentru N egal cu 1 sau 0), urmat, dacă s-au respins propuneri, de „ <M> propuneri au fost respinse, fiindcă propoziția-sursă nu apare în document.” (M numărul respinselor, indiferent de motiv), urmat, dacă modelul a eșuat sau e oprit, de un spațiu și nota modelului (secțiunea 6.1). Mesajul de succes are ton verde, cele de eroare ton roșu.

**JUR-15.** **Contradicțiile se caută după încărcare și după schimbare.** După o încărcare reușită și după o schimbare reușită de valoare, pentru setul „inventat” se scriu în jurnal evenimentele `conflict.detected` ale contradicțiilor noi (secțiunea 5.7). După „Confirmă” și „Respinge” nu se scriu.

**JUR-16.** **Confirmarea.** „Confirmă” pune `confirmed_by` = „jurist:demo” și scrie `rule.confirmed` (actor „jurist:demo”, subject „rule:<id>”, data key și value, synthetic fals). Confirmarea unei reguli deja confirmate o reconfirmă (schimbă confirmatorul și scrie din nou evenimentul), fără eroare. Un id necunoscut dă `RULE_NOT_FOUND`, mesaj „Regula <id> nu există.”; pe pagină acțiunea nu arată eroare și nu schimbă nimic.

**JUR-17.** **Respingerea.** „Respinge” șterge regula din magazie și scrie `rule.rejected` cu data key, value și document. Nu există „regulă respinsă” în magazie; nu se poate anula. Un id necunoscut dă `RULE_NOT_FOUND` (pe pagină, fără efect vizibil). O regulă confirmată poate fi respinsă prin GraphQL; pagina oferă „Respinge” doar pe regulile în așteptare.

**JUR-18.** **Schimbarea unei valori.** Valoarea nouă se taie la capete; dacă e goală: cod `VALUE_REQUIRED`, mesaj „Noua valoare nu poate fi goală.” Regula necunoscută: `RULE_NOT_FOUND`. Nu există alt control de conținut al valorii (nici lungime maximă, nici format).

**JUR-19.** **Valoarea din document rămâne.** La o schimbare, `original_value` devine valoarea de dinainte de **prima** schimbare (adică `original_value` existent, altfel valoarea curentă). Dacă noua valoare este egală cu `original_value`, câmpul se șterge (regula e din nou „ca în document”). Altfel `original_value` este setat. Schimbarea pune și `confirmed_by` la actorul schimbării, deci o regulă în așteptare schimbată prin GraphQL devine confirmată.

**JUR-20.** **Efectele unei schimbări reușite.** În ordine: se salvează regula; se calculează impactul; se scrie `rule.changed` (data: key, from, to, tickets_affected, orders_affected); se scrie decizia din secțiunea 4.6; apoi, din pagină și din GraphQL, se caută contradicții noi (JUR-15). O schimbare refuzată nu scrie nimic. O schimbare la aceeași valoare scrie totuși evenimentul și decizia (nu există verificare „nimic de schimbat”).

**JUR-21.** **Impactul.** „Vezi impactul” numără biletele din magazie la care se aplică regula și comenzile lor distincte. Dacă regula nu are `applies_to_skus` sau lista e goală, se numără toate biletele; altfel doar cele al căror `mapping_name` este în listă. Comenzile se numără distinct după `order_increment_id`. Pentru o regulă necunoscută rezultatul intern este 0 și 0. Valoarea nouă nu influențează numărul; ea doar se cere.

**JUR-22.** **Cheia „other” nu intră în contradicție.** Regulile a căror cheie începe cu „other” nu se compară între ele: două reguli neclasificate nu sunt aceeași regulă.

**JUR-23.** **Contradicție înseamnă trei condiții împreună.** Aceeași cheie, valori diferite (comparare exactă de text: „75 RON” diferă de „75.00 RON”) și perioade de valabilitate care se suprapun (secțiunea 5.7).

**JUR-24.** **Pagina compară doar setul „inventat”.** Panoul „Contradicții”, cifra „Contradicții” și semnalele din „Ce arde azi” iau în calcul doar regulile al căror document are setul „inventat”. Setul „real” și „lansare” nu apar acolo. Pentru un nume de document care nu mai există, regula nu intră în niciun set filtrat.

**JUR-25.** **Contradicțiile se calculează, nu se țin.** Nu se păstrează liste de contradicții; la fiecare citire se recalculează din regulile curente, iar o regulă respinsă sau schimbată face contradicția să dispară imediat.

**JUR-26.** **Jurnalul contradicțiilor nu se dublează.** `conflict.detected` se scrie o singură dată pentru același id de contradicție (subject „conflict:<id>”), oricât de des se caută. Dacă o contradicție dispare și reapare cu aceleași reguli, nu se scrie din nou; dacă se schimbă setul regulilor implicate, id-ul e nou și se scrie.

**JUR-27.** **Semnal de gravitate 3 pentru fiecare contradicție.** Modulul 09 trebuie să primească din Juridic câte un semnal pe contradicție din setul „inventat”: sursă „juridic”, gravitate 3, titlu „Contradicție la „<cheia>””, detaliu „<valoare> în <document>” unite cu „ și ”, fără termen, legătură `/consola/juridic`, cu cheia regulii purtată alături.

**JUR-28.** **Semnal de gravitate 1 pe document pentru regulile de confirmat.** Câte un semnal pe document care are reguli în așteptare: titlu „Reguli de confirmat în „<documentul>””, detaliu „<n> reguli așteaptă confirmarea unui om. Până atunci nu se aplică.” (pentru n egal cu 1: „1 regulă așteaptă confirmarea unui om. Până atunci nu se aplică.”), gravitate 1, legătură `/consola/juridic`. Regulile documentelor din setul „lansare” nu se numără în aceste semnale (le numără lista de verificare din Lansare).

**JUR-29.** **Pagina arată însă regulile „lansare” în așteptare.** Panoul „Reguli în așteptare” și cifra „În așteptare” cuprind toate regulile fără confirmare, inclusiv cele ale unui regulament de lansare; ecusonul de set spune „lansare”. Același lucru pentru tabelul „Reguli confirmate” și cifra „Confirmate”. Doar contradicțiile sunt limitate la „inventat”.

**JUR-30.** **Confirmarea nu verifică conflictul.** Se poate confirma o regulă care contrazice alta; contradicția rămâne vizibilă în panou până o rezolvă omul.

**JUR-31.** **Documentele se identifică prin nume în comparații.** Setul unui document se găsește după nume; la două documente cu același nume, contează ultimul din magazie. Nu trebuie să se blocheze încărcarea unui nume deja existent.

**JUR-32.** **Cheia afișată ca nume.** Pagina nu arată cheia brută (decât ca indiciu), ci un nume citibil (secțiunea 5.10).

**JUR-33.** **Consumatorii citesc doar reguli active.** O regulă este „activă azi” dacă are `confirmed_by`, cheia cerută și ziua de azi (UTC, data calendaristică a momentului) se află între `valid_from` și `valid_to`, ambele capete incluse; un capăt nul înseamnă deschis.

**JUR-34.** **Limita de bilete pe persoană.** Modulul 23 citește cea mai mică valoare dintre regulile active cu cheia `tickets.limit` și, în lipsa lor, 6. Juridic produce cheia `tickets.limit` din propoziții de forma „maximum N bilete” (secțiunea 5.2).

**JUR-35.** **Contradicția oprește răspunsul de suport.** Când regulile confirmate ale aceluiași subiect se contrazic, asistentul de bilet nu alege: trimite întrebarea la un om (motiv „conflict”), arătând ambele valori (modulul 20). Când un om aliniază valorile din Juridic, aceeași întrebare primește un singur răspuns, cu nota „valoare schimbată de organizator din <vechi> în <nou>”.

**JUR-36.** **Vârsta contradictorie blochează oferta de cazare.** Cât timp regula `age` are două valori contradictorii, Recomandări nu oferă cazare; după aliniere, ofertele apar și semnalul dispare; o nouă contradicție le retrage (modulul 20).

**JUR-37.** **Sarcinile din contracte.** Regulile confirmate de termen din documentele al căror nume începe cu „Contract” produc sarcini în Logistică: „cu N zile înainte” se numără înapoi din startul evenimentului, „în termen de N zile” înainte din data documentului (modulul 19).

**JUR-38.** **Actorul fix.** Acțiunile din pagină și din GraphQL se scriu cu actorul „jurist:demo”; la pornire, regulile semănate poartă „seed”.

**JUR-39.** **Textele rămân în română.** Documentele și propozițiile-sursă nu se traduc; interfața (etichete, mesaje) are RO și EN. Mesajele de eroare ale domeniului (`DOCUMENT_EMPTY`, `DOCUMENT_TOO_LARGE`, `RULE_NOT_FOUND`, `VALUE_REQUIRED`, `SOURCE_REQUIRED`, mesajul de dataset) sunt doar în română.

**JUR-40.** **Fără em dash.** Niciun text din pagină nu folosește linia lungă; separatorul este punctul median „·”.

### 5.2 Extractorul de tipare, pas cu pas

Este determinist, fără rețea. Trebuie reimplementat identic.

**A. Împărțirea în propoziții.** Textul se împarte la rupturi de rând (orice șir de rupturi); fiecare linie are spațiile albe strânse într-un singur spațiu și se taie la capete; apoi linia se împarte după fiecare semn „.”, „!”, „?” sau „;” care e urmat de spațiu (semnul rămâne la propoziția dinainte); fiecare bucată se taie la capete; bucățile goale se elimină. Titlurile de forma „Articolul 3. Prețul biletului.” se desfac în „Articolul 3.” și „Prețul biletului.”, fără valori, deci nu produc reguli.

**B. Pentru fiecare propoziție, în ordine, se încearcă:**

1. **Limita de bilete.** Dacă propoziția conține („maxim”, „maximum” sau „cel mult”), apoi un număr de 1 până la 3 cifre, apoi (opțional „de”) cuvântul „bilete” (litere mari și mici indiferent): regulă cu cheia `tickets.limit`, valoarea numărului scris fără zerouri din față (de exemplu „04” devine „4”), fără valabilități. Se ia prima potrivire. „maximum de bucurie” nu produce nimic.
2. **Taxă (kind „fee”).** Primul număr (cifre, opțional separator „.” sau „,” și alte cifre) urmat de spațiu și de „lei”, „ron”, „eur” sau „euro”, neurmat de literă, litere mari și mici indiferent. Valoarea: numărul cu virgula înlocuită prin punct, un spațiu, apoi „RON” (pentru lei sau ron) sau „EUR” (pentru eur sau euro). Separatorul de mii nu se tratează (un „1.000 lei” dă „1.000 RON”).
3. **Termen (kind „deadline”).** Se încearcă în ordine, prima care se potrivește câștigă:
   a. „în termen de” urmat opțional de „maximum ”, „cel mult ” sau „minimum ”, apoi număr, opțional „de ”, apoi „zile”: valoarea „<număr> zile”.
   b. dacă a. nu s-a potrivit: „cu” urmat opțional de „cel puțin ” sau „minimum ”, apoi număr, opțional „de ”, „zile”, spațiu, „înainte”: valoarea „<număr> zile”.
   c. „până la” urmat opțional de „data de ”, apoi zi (1 sau 2 cifre), spațiu, numele unei luni românești (ianuarie, februarie, martie, aprilie, mai, iunie, iulie, august, septembrie, octombrie, noiembrie, decembrie) și opțional un an de 4 cifre: cu an, valoarea „<an>-<lună pe 2 cifre>-<zi pe 2 cifre>” (de exemplu 2027-06-12); fără an, „<zi pe 2 cifre>.<lună pe 2 cifre>”.
   d. „până la” urmat opțional de „data de ”, apoi data numerică „zi.lună.an” (zi și lună de 1 sau 2 cifre, an de 4 cifre): valoarea „<an>-<lună pe 2 cifre>-<zi pe 2 cifre>”.
   Numărul de zile se păstrează așa cum e scris. Litere mari și mici indiferent.
4. **Vârstă (kind „age”).** Un cuvânt dintre „minim”, „minimum”, „minimă”, „cel puțin”, „maxim”, „maximum”, „maximă”, „cel mult”, apoi număr de 1 sau 2 cifre, opțional „de ”, „ani”. Valoarea: numărul simplu pentru minim, „max <număr>” când cuvântul începe cu „maxim” sau „cel mult”. Doar prima potrivire. „sub 16 ani” nu produce nimic.
5. **Oră (kind „time”).** Prima oră de forma „H:MM” sau „HH:MM”, cu ora de la 0 la 23 (o cifră sau două) și minutele pe două cifre, fără cifră imediat înainte sau după. Valoarea: ora completată la 2 cifre, două puncte, minutele („9:30” devine „09:30”). Doar prima din propoziție.

Fiecare valoare găsită devine un candidat cu `statement` și `source_sentence` egale cu propoziția și valabilități nule. O propoziție poate da mai multe reguli (în ordinea de mai sus).

**C. Cheia.** Pentru fiecare valoare, cheia se formează din temă și fel: tema se află căutând, în propoziția scrisă cu litere mici, primul tipar din această listă, în ordine (cel mai specific primul): „brăț” (oriunde, tema `wristband`); „check-in” sau „checkin” (`checkin`); „personaliz” (`personalize`); „vârst” (`age`); cuvântul întreg „rate”, „rată”, „rata”, „ratelor” sau „ratei”, delimitat de litere (`installments`); „ramburs” (`refund`); „taxă”, „taxa” sau „taxe” (`fee`). Fără potrivire, tema este `other`. Excepție: felul „age” are mereu tema `age`. Cheia este „<temă>.<fel>”, iar dacă tema și felul sunt identice, doar „<fel>” (deci `age` și `fee`). Felul „time” și „deadline” și „fee” apar în chei așa cum sunt; limita de bilete are cheia fixă `tickets.limit`.

**D. Exemple verificate de teste.** „Taxa de check-in este de 75 lei pe bilet.” dă `checkin.fee`, „75 RON”. „Check-in-ul se poate face cu 7 zile înainte de festival.” dă `checkin.deadline`, „7 zile”. „…vârsta de minimum 16 ani.” dă `age`, „16”. „Porțile se deschid la 16:00.” dă `other.time`, „16:00”. „Muzica va fi excelentă.” nu dă nimic. „Personalizarea biletului se face până la 12 iunie 2027.” dă `personalize.deadline`, „2027-06-12”. „Cererea de rambursare” cu felul deadline dă `refund.deadline`; „Soldul brățării se rambursează” cu deadline dă `wristband.deadline` (brățara are prioritate peste rambursare); „Altceva” cu fee dă `other.fee`. „Un cumpărător poate lua maximum 4 bilete. Alt organizator, cel mult 8 bilete pe persoană.” dă două reguli `tickets.limit` cu valorile „4” și „8”.

### 5.3 Extractorul cu Claude

1. Modelul este `claude-sonnet-5-5`. Cererea are un mesaj de sistem, un mesaj de utilizator și o ieșire structurată cu schemă JSON; plafon de 16.000 de jetoane de ieșire.
2. Mesajul utilizatorului este: „Document: <numele>”, un rând gol, apoi textul documentului.
3. Mesajul de sistem (text de produs, se copiază): „Ești un asistent care extrage reguli dintr-un regulament sau contract în limba română. Pentru fiecare regulă cu o valoare concretă (sumă, termen, vârstă, oră) întoarce un obiect cu: key (de forma tema.tipul, de exemplu checkin.fee, refund.deadline, age, personalize.deadline, wristband.deadline, installments.fee; tema "other" dacă nu se potrivește), statement (regula pe scurt), value (valoarea normalizată: "75 RON", "14 zile", "2027-06-12", "16"), valid_from și valid_to (ISO sau null), source_sentence (propoziția din document, copiată EXACT, cuvânt cu cuvânt). Nu inventa nimic. Dacă nu ești sigur de o regulă, las-o deoparte. Răspunde doar cu JSON de forma {"rules":[...]}.”
4. Schema: un obiect cu lista `rules`; fiecare element are exact șase câmpuri obligatorii (`key`, `statement`, `value` text; `valid_from`, `valid_to` text sau nul; `source_sentence` text), fără câmpuri în plus.
5. Răspunsul: dacă motivul opririi este „refusal” sau „max_tokens”, rezultatul este lista goală. Altfel se lipesc blocurile de text, se scoate un eventual înveliș de cod (un început de forma ```json și un sfârșit ```), se parsează JSON-ul și se validează: `key`, `statement`, `value`, `source_sentence` nevide; `valid_from` și `valid_to` text sau nul. JSON invalid, formă greșită sau orice câmp nepotrivit dau lista goală (nu se păstrează candidații buni dintr-un răspuns parțial invalid).
6. Cădere pe tipare: dacă apelul aruncă o eroare (rețea, API, expirare) sau întoarce lista goală, încărcarea nu se oprește; se rulează extractorul de tipare pe același text. Rezultatul bun al modelului (lista nevidă) se folosește ca atare, apoi trece prin aceeași verificare a propoziției-sursă (JUR-08).
7. Dacă există cheie dar comutatorul „Fără model” e pornit, cheia se tratează ca lipsă și se notează în urma lucrării că modelul a fost oprit.

### 5.4 Fluxul „Încarcă și extrage regulile” (pagina), pas cu pas

Intrare: `name`, `text`, `dataset` (formular).

1. Se citește limba paginii.
2. Dacă `dataset` nu este exact „real”, devine „inventat”.
3. Se numără o cerere în limita „extract” a sesiunii (JUR-12); dacă e depășită: mesajul de limită, tonul roșu, nimic altceva.
4. Se verifică numele și textul (JUR-04); la refuz: mesajul domeniului, ton roșu.
5. Se rulează extractorul (secțiunea 5.2 sau 5.3), cu urmărirea a ceea ce a făcut modelul (întrebat, eșuat, oprit), fără magazie ținută.
6. Într-o lucrare scurtă: se scrie documentul și `document.uploaded` (JUR-06), se verifică fiecare candidat (JUR-08, JUR-09) și se scriu `rule.extracted`.
7. Se caută contradicții noi în setul „inventat” și se scriu `conflict.detected` (JUR-15), într-o a doua lucrare scurtă.
8. Pagina se reîncarcă.
9. Mesajul de succes (JUR-14).

### 5.5 Confirmare și respingere (pagina)

Formularele trimit câmpul `id`; acțiunea rulează în magazie sub actorul „jurist:demo”, cu ora reală a serverului, și reîncarcă pagina. Nu întoarce mesaje; un id necunoscut este ignorat în tăcere (rezultatul domeniului este eroarea `RULE_NOT_FOUND`).

### 5.6 Schimbarea valorii (pagina)

1. **Previzualizare** (acțiune de server cu id și valoare nouă): dacă regula nu există: eroarea „Regula nu mai există.”; dacă valoarea (tăiată) e goală: „Scrie noua valoare.”; altfel întoarce numărul de bilete și de comenzi (JUR-21). Nu scrie nimic.
2. **Aplicare** (id și valoare nouă): rulează JUR-18 la JUR-20 sub actorul „jurist:demo”; în caz de eroare întoarce mesajul domeniului („Regula <id> nu există.” sau „Noua valoare nu poate fi goală.”); la succes caută contradicții noi și reîncarcă pagina.

### 5.7 Detecția contradicțiilor, algoritm

Intrare: magazia și un domeniu opțional: setul de date (de exemplu „inventat”) și/sau o listă de nume de documente.

1. Se iau toate regulile (confirmate sau nu). Dacă s-a cerut un set, rămân regulile al căror document (după nume) are acel set; dacă s-a cerut o listă de documente, rămân cele al căror `document` e în listă. Fără domeniu, toate regulile.
2. Se aruncă regulile cu cheia care începe cu „other” (JUR-22).
3. Regulile rămase se grupează după cheie exactă.
4. În fiecare grup, pentru fiecare pereche (i, j) cu i înaintea lui j în ordinea magaziei: perechea „se ciocnește” dacă valorile sunt diferite (text exact) și perioadele se suprapun. Perioadele se suprapun când: (sfârșitul lui i este nul sau începutul lui j este nul sau începutul lui j nu depășește sfârșitul lui i) și (sfârșitul lui j este nul sau începutul lui i este nul sau începutul lui i nu depășește sfârșitul lui j); datele se compară ca texte ISO, capetele fiind incluse.
5. Regulile care se ciocnesc direct sau prin lanț (A cu B, B cu C) formează o singură contradicție (componentă conexă). O regulă care nu se ciocnește cu nimeni nu apare. Reguli cu aceeași valoare dintr-o componentă apar toate (de exemplu 5, 5 și 7 dau o contradicție cu trei reguli).
6. Fiecare contradicție primește id-ul „<cheia>:<id-urile sortate unite cu +>”; regulile ei păstrează ordinea magaziei; fiecare poartă `confirmed`.
7. Lista se sortează crescător după cheie, prin compararea de text a limbii (două contradicții cu aceeași cheie, într-un grup cu două componente, își păstrează ordinea relativă a descoperirii).
8. Două reguli din **același** document pot intra în contradicție (nu există excepție).
9. Scrierea în jurnal: pentru domeniul dat se scriu `conflict.detected` doar pentru contradicțiile al căror subject „conflict:<id>” nu există deja în jurnal (JUR-26) și se întorc doar cele noi.

Exemple de la teste: setul „inventat” din datele de pornire dă exact cheile age, checkin.fee, personalize.deadline, refund.deadline; fără domeniu tot 4; setul „real” dă 0; cu reguli „other.deadline” de „5 zile” și „14 zile” în „Contract A” și „Contract B” rămân tot 4; două reguli `x.fee` cu valabilități 2027-01-01 până 2027-01-31 și 2027-02-01 fără sfârșit nu se ciocnesc; două reguli `y.fee` cu aceeași valoare „5” nu se ciocnesc; scrierea contradicțiilor în jurnal rulată de două ori produce 4 evenimente în total.

### 5.8 Cum citesc alte module regulile (contract de interfață)

| Modul | Ce citește | Regula |
|---|---|---|
| 20 Suport (asistentul de bilet) | reguli active după cheie, filtrate pe SKU-ul biletului (reguli cu `applies_to_skus` nevid se aplică doar acelor SKU-uri) | subiectele „rambursare” și „vârstă” cer regulă; lipsa ei trimite cazul la un om (motiv „no_rule”); contradicția îl trimite cu motiv „conflict”; răspunsul citează propoziția documentului și, dacă `original_value` există, spune că valoarea a fost schimbată de un organizator din valoarea veche în cea nouă |
| 20 Recomandări | contradicțiile cheii `age` (toate seturile) | cu `age` contradictorie nu se oferă cazare |
| 23 Anti-fraudă | cea mai mică valoare activă `tickets.limit` | altfel 6 |
| 23 Lansare | regulile documentului lansării (setul „lansare”), contradicțiile cu `documents` = documentul lansării | regulile se confirmă sau se resping aici, ca în Juridic |
| 19 Logistică | regulile confirmate de termen din documentele „Contract…” | sarcini |
| 09 Semnale | contradicții (setul „inventat”) și reguli de confirmat | JUR-27, JUR-28 |
| 37 Scenarii | scenariul „Se schimbă o regulă”: regia aliniază valoarea regulii din Campanie la cea din Festival pentru `checkin.fee` | folosește schimbarea de valoare cu actorul regiei |
| 10 QM / dosar | documentele juridice ca înregistrări ale dosarului | doar citire |

### 5.9 Acțiuni de server și API GraphQL

**Acțiuni de server (pagina, nu sunt rute publice):** încărcare (name, text, dataset), confirmare (id), respingere (id), previzualizare (id, valoare), aplicare (id, valoare). Rezultatele sunt cele din 5.4 la 5.6.

**GraphQL** (ruta `/api/graphql`, acces: [01 Poarta, roluri, coduri QR](01-poarta-roluri-qr.md)). Operațiile nu aruncă erori pentru date greșite; răspund în `user_errors` cu cod și mesaj.

| Operație | Intrare | Ieșire | Observații |
|---|---|---|---|
| `scena_documents` (interogare) | nimic | lista documentelor cu `rule_count` | toate seturile |
| `scena_rules` (interogare) | `status` opțional: „pending” sau „confirmed” | regulile, cu `status` | fără `status`: toate; o valoare necunoscută dă listă goală |
| `scena_conflicts` (interogare) | nimic | contradicțiile setului „inventat” | |
| `scena_uploadDocument` | name, text, dataset | document, accepted, rejected, user_errors | dataset trebuie să fie „real” sau „inventat”; altfel `INVALID_DATASET`, „Setul de date trebuie să fie „real” sau „inventat”.”; după reușită se caută contradicții noi; fără limită de citiri |
| `scena_confirmRule` | id | regulă și user_errors | actor „jurist:demo” |
| `scena_rejectRule` | id | regula respinsă (cum era) și user_errors | poate respinge și o regulă confirmată |
| `scena_previewRuleChange` | id, newValue | tickets_affected, orders_affected, user_errors | regulă necunoscută: 0, 0 și `RULE_NOT_FOUND`; nu verifică valoarea goală |
| `scena_changeRule` | id, newValue | regula schimbată și user_errors | JUR-18 la JUR-20 |

`rejected` în încărcare conține pentru fiecare respins: `key`, `reason` (de exemplu `SOURCE_NOT_FOUND`) și `source_sentence`.

### 5.10 Numele afișat al unei chei

Cheia se desparte la puncte. Ultima parte este „felul”, restul (unite cu punct) este „tema”.

- Dacă felul nu este unul din `fee`, `deadline`, `time`, `limit`, `age`, se arată cheia brută.
- Dacă cheia are o singură parte: doar `age` are nume („Vârsta minimă” / „Minimum age”); orice altă cheie dintr-o parte (de exemplu `fee`) se arată brută.
- Altfel, dacă tema este cunoscută, se arată șablonul felului cu tema pusă în el; dacă tema nu e cunoscută, cheia brută.

| Fel | Șablon RO | Șablon EN |
|---|---|---|
| fee | „Taxă: <temă>” | „Fee: <temă>” |
| deadline | „Termen: <temă>” | „Deadline: <temă>” |
| time | „Oră: <temă>” | „Time: <temă>” |
| limit | „Limită: <temă>” | „Limit: <temă>” |
| age | „Vârsta minimă” | „Minimum age” |

| Temă | RO | EN |
|---|---|---|
| checkin | check-in | check-in |
| refund | rambursare | refund |
| personalize | personalizare | personalisation |
| wristband | brățară | wristband |
| installments | plata în rate | instalments |
| tickets | bilete | tickets |
| fee | taxe | fees |
| other | altele | other |

Exemple: `checkin.fee` este „Taxă: check-in”; `refund.deadline` este „Termen: rambursare”; `personalize.deadline` este „Termen: personalizare”; `other.time` este „Oră: altele”; `tickets.limit` este „Limită: bilete”; `age` este „Vârsta minimă”; `fee` și `age.fee` rămân brute.

## 6. Integrări și cazuri limită

### 6.1 Integrări externe

| Serviciu | Rol aici | Variabile | Timp și reîncercări | Dacă lipsește sau eșuează |
|---|---|---|---|---|
| Anthropic (Claude), model `claude-sonnet-5-5` | citirea documentului în reguli | ANTHROPIC_API_KEY; comutatorul de urgență `ai_off` (modulul 02) | 40 de secunde pe cerere, o reîncercare pentru ce așteaptă omul | fără cheie sau cu `ai_off`: tiparele; la eroare sau răspuns gol: tiparele (JUR-11, 5.3); mesajul spune de ce |
| Magazia (fișier, memorie sau Supabase) | toate datele | vezi modulul 02 | lucrări scurte cu versiune; o reluare la ciocnire | la a doua ciocnire cererea primește eroare clară (modulul 02) |

Notele de model adăugate la mesajul de succes (după „ ”), în limba paginii, doar dacă modelul a eșuat sau a fost oprit în timpul încărcării:

| Motiv | RO | EN |
|---|---|---|
| expirare | „Modelul nu a răspuns la timp, așa că răspunsul vine din reguli, fără model.” | „The model did not answer in time, so this answer comes from the rules, without the model.” |
| oprit de organizator | „Apelurile către model sunt oprite de organizator, așa că răspunsul vine din reguli, fără model.” | „Model calls are switched off by the organiser, so this answer comes from the rules, without the model.” |
| aglomerat | „Modelul e aglomerat acum, așa că răspunsul vine din reguli, fără model.” | „The model is busy right now, so this answer comes from the rules, without the model.” |
| altceva | „Modelul nu a putut răspunde, așa că răspunsul vine din reguli, fără model.” | „The model could not answer, so this answer comes from the rules, without the model.” |

(Mesajul de bază al încărcării este în română în ambele limbi; doar nota și mesajul de limită își schimbă limba. Vezi precizarea JUR-39.) Când modelul răspunde cu succes sau nu a fost deloc întrebat (fără cheie), nu se adaugă nicio notă.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Text care conține doar titluri sau propoziții fără valori | Documentul se păstrează, 0 reguli acceptate; mesaj „Documentul a fost încărcat. 0 reguli așteaptă confirmarea.” |
| Claude întoarce propoziție parafrazată | Candidatul se respinge (`SOURCE_NOT_FOUND`); mesajul spune câte propuneri au fost respinse |
| Claude întoarce o cheie neașteptată (de exemplu „Taxa.checkin”) | Se păstrează cum e; nu va intra în contradicție cu `checkin.fee`; numele afișat este cheia brută |
| Text de 200.001 caractere | Refuz `DOCUMENT_TOO_LARGE`; nimic scris |
| Nume gol sau doar spații | Refuz `DOCUMENT_EMPTY` (și browserul blochează câmpul gol) |
| A șaptea încărcare în 10 minute | Mesajul de limită; nimic scris |
| Două încărcări ale aceluiași text, același nume | Se acceptă; regulile se dublează (valori egale, deci fără contradicție); cifra „Documente” crește de două ori |
| Aceeași cheie și valori diferite în același document | Contradicție între cele două reguli |
| Trei reguli A=5, B=5, C=7, aceeași cheie | O singură contradicție cu cele trei reguli |
| Perioade de valabilitate disjuncte | Fără contradicție |
| Regulă respinsă care făcea parte dintr-o contradicție | Contradicția dispare la citirea următoare; `conflict.detected` rămâne în jurnal |
| Schimbarea valorii unei reguli cu valoare identică | Se acceptă; scrie eveniment și decizie; nicio schimbare vizibilă |
| Schimbare spre valoarea din document | `original_value` se șterge; linia „Valoare schimbată…” dispare |
| Previzualizare cu 0 bilete | Textul „Atinge 0 bilete din 0 comenzi (în demo nu există încă bilete).” |
| Regulă ștearsă între previzualizare și aplicare | Aplicarea dă eroarea „Regula <id> nu există.” |
| Document al unei reguli care nu mai există în magazie | Ecusonul de set arată „necunoscut” / „unknown”; regula nu intră în comparații pe set |
| `ai_off` pornit | Tiparele; nota despre oprire în mesaj |
| Două cereri simultane de încărcare | Se pun la coadă, una după alta, pe aceeași instanță (modulul 02) |
| Departamentul 07 oprit | Intrarea din meniu dispare; pagina funcționează pe calea directă |
| Rol fără drept | 403 sau 307 la `/parola` (poarta) |

### 6.3 Precizări

Precizările de mai jos au prioritate față de secțiunile anterioare, dacă par să difere.

1. **Documentele de pornire sunt trei, nu două.** Juridic semănă două (regulamentele); al treilea, contractul furnizorului, îl adaugă Logistica, dar apare în același tabel și în aceeași cifră „Documente” (3) și „Confirmate” (26).
2. **Contradicțiile includ reguli neconfirmate.** Deși textul de ajutor din documentele vechi spune „două reguli confirmate”, calculul nu filtrează după confirmare; câmpul `confirmed` se întoarce doar ca informație.
3. **Pagina nu are mesaje de confirmare pentru Confirmă și Respinge.** Rezultatul se vede doar prin dispariția rândului și prin cifre.
4. **Ora evenimentelor din jurnal este ora reală a serverului**, nu ceasul demo al Event Control, pentru acțiunile din pagină și GraphQL.
5. **Actorul „seed” este doar la semănare.** Orice schimbare de valoare îl înlocuiește cu cel care a schimbat.
6. **Ecusonul de set arată valoarea brută** („inventat”, „real”, „lansare”), nu o traducere; în engleză rămâne la fel.
7. **Nu există ordonare sau filtrare alternativă.** Panourile urmează ordinea magaziei; contradicțiile urmează ordinea cheilor.
8. **Documentul nu se arată.** Pagina nu are vizualizare de text integral; dosarul modulului 10 poate citi documentele (doar citire).
9. **Rata de cerere.** Limita de 6 pe 10 minute este pe sesiune și în memorie, deci se resetează la repornirea serverului.
10. **Identificatorii de test din secțiunea 3.9 sunt cerință nouă**; testele aplicației vechi folosesc texte.
11. **Previzualizarea în GraphQL nu respinge valoarea goală;** doar pagina o face.
12. **Cifra „Documente” este totalul tuturor seturilor,** deci o încărcare cu setul „real” o crește, dar nu schimbă panoul „Contradicții”.
13. **În Lansare, regulile propriului regulament** apar și în panoul „Reguli în așteptare” al acestei pagini cu ecusonul „lansare”, dar nu în semnalele „Ce arde azi”.
14. **Notificarea unei schimbări** (`rule.changed`) ajunge la organizator ca „Regulă schimbată” (modulul 11); nu se trimite nimic fanilor din Juridic.

## 7. Criterii de acceptare

### 7.1 Grupul de teste „extractorul de tipare”

- Dacă textul conține „Taxa de check-in este de 75 lei pe bilet.”, „Check-in-ul se poate face cu 7 zile înainte de festival.”, „…vârsta de minimum 16 ani.”, „Porțile se deschid la 16:00.” și „Muzica va fi excelentă.”, atunci rezultatul are exact 4 reguli: `checkin.fee` cu „75 RON” și propoziția-sursă „Taxa de check-in este de 75 lei pe bilet.”, `checkin.deadline` cu „7 zile”, `age` cu „16”, `other.time` cu „16:00”.
- Dacă textul nu are valori („Muzica va fi excelentă. Vă așteptăm.”), atunci rezultatul este lista goală.
- Dacă o propoziție vorbește despre „Cererea de rambursare” cu un termen, atunci cheia este `refund.deadline`; despre „Soldul brățării se rambursează”, `wristband.deadline`; fără temă cunoscută și cu taxă, `other.fee`.
- Dacă propoziția este „Personalizarea biletului se face până la 12 iunie 2027.”, atunci regula este `personalize.deadline` cu valoarea „2027-06-12”.
- Dacă textul spune „maximum 4 bilete” și „cel mult 8 bilete pe persoană”, atunci apar două reguli `tickets.limit` cu valorile „4” și „8”, fiecare cu propoziție-sursă nevidă.
- Dacă textul spune „Muzica are maximum de bucurie.”, atunci nu apare nicio regulă.

### 7.2 Grupul de teste „extractorul Claude”

- Dacă modelul întoarce un JSON valid cu o regulă, atunci extractorul întoarce exact acea regulă; cererea trimisă numește modelul `claude-sonnet-5-5` și conține textul documentului.
- Dacă JSON-ul vine învelit într-un bloc de cod, atunci se acceptă și se întoarce o regulă.
- Dacă răspunsul nu e JSON, dacă un element are tip greșit, sau dacă motivul opririi este „refusal”, atunci rezultatul este lista goală.
- Dacă nu există cheie (necompletată sau goală), atunci se alege extractorul de tipare; dacă există cheie, se alege cel cu Claude.

### 7.3 Grupul de teste „ingestie”

- Dacă extractorul propune o propoziție inexistentă și una existentă (chiar cu spații și rupturi de rând diferite), atunci prima se respinge cu `SOURCE_NOT_FOUND`, a doua se acceptă, documentul se păstrează și jurnalul are un `document.uploaded` și un `rule.extracted`.
- Dacă se încarcă un text cu extractorul de tipare, atunci regulile sunt neconfirmate, nu apar în regulile active ale cheii și lista „în așteptare” le cuprinde pe toate (2 în exemplu).
- Dacă se confirmă o regulă, atunci `confirmed_by` este „jurist:demo”, regula devine activă pentru cheia ei, lista în așteptare scade cu 1 și se scrie un `rule.confirmed`.
- Dacă se respinge o regulă, atunci dispare din magazie și se scrie un `rule.rejected`.
- Dacă id-ul e necunoscut, atunci confirmarea și respingerea întorc eroarea `RULE_NOT_FOUND` fără să arunce.
- Dacă numele este doar spațiu și textul e gol, atunci încărcarea eșuează.

### 7.4 Grupul de teste „contradicții”

- Dacă se încarcă cele două regulamente de pornire, atunci setul „inventat” are patru contradicții cu cheile age, checkin.fee, personalize.deadline, refund.deadline; la `checkin.fee` valorile sunt „50 RON” și „75 RON” din două documente diferite, fiecare cu document și propoziție-sursă nevide.
- Dacă se cere setul „real”, atunci nu apare nicio contradicție; fără filtru sunt tot 4.
- Dacă două reguli cu cheia `other.deadline` au valori diferite în două contracte, atunci nu intră în contradicție (rămân 4).
- Dacă două reguli au valabilități disjuncte, sau valori egale, atunci nu intră în contradicție.
- Dacă scrierea contradicțiilor în jurnal rulează de două ori, atunci jurnalul are exact 4 înregistrări `conflict.detected`.

### 7.5 Grupul de teste „schimbarea unei reguli”

- Dacă regula nu are `applies_to_skus` și există 4 bilete în 3 comenzi, atunci previzualizarea întoarce 4 bilete și 3 comenzi.
- Dacă regula are lista `["GA"]`, atunci se numără doar biletele GA (3 bilete, 2 comenzi); cu lista goală se numără toate (4).
- Dacă regula nu există, atunci previzualizarea întoarce 0 și 0.
- Dacă se schimbă `checkin.fee` din „75 RON” în „80 RON”, atunci regula are „80 RON” și jurnalul are un `rule.changed` cu from „75 RON” și to „80 RON”.
- Dacă id-ul e necunoscut sau valoarea e doar spații, atunci rezultatele sunt erorile `RULE_NOT_FOUND` respectiv `VALUE_REQUIRED`.

### 7.6 Grupul de teste „registrul deciziilor”

- Dacă se schimbă `checkin.fee` din Festival în „15”, atunci registrul are exact o decizie: punct de lucru „central”, propunător „F7”, hotărâtor „D2”, `chosen` „Schimbă în 15”, `changed` conținând „checkin.fee”; nu apare la filtrarea după punctul de lucru „scena-1”.
- Dacă o schimbare e refuzată (valoare goală), atunci registrul rămâne cu o singură decizie.

### 7.7 Grupul de teste „legătura 1: Juridic și Suport”

- Dacă Festival spune „75 RON” și Campanie „50 RON”, atunci întrebarea „Cât costă taxa de check-in?” se escaladează cu motivul „conflict”, răspunsul conține ambele valori și „Ce arde azi” are un semnal pentru `checkin.fee`.
- Dacă organizatorul aliniază Campanie la „75 RON”, atunci aceeași întrebare nu se mai escaladează, răspunsul conține „Taxa de check-in conform regulamentului: 75 RON” și „valoare schimbată de organizator din 50 RON în 75 RON”, iar semnalul dispare.
- Dacă apoi ambele devin „60 RON”, atunci faptele din documente sunt „60 RON” și „60 RON”, iar răspunsul spune „valoare schimbată de organizator din 75 RON în 60 RON”.
- Dacă Campanie e adusă la valoarea din Festival pentru `refund.deadline`, atunci întrebarea despre rambursare primește un răspuns care conține „14 zile”; dacă apoi devine „45 zile”, atunci apare un semnal de gravitate 3 cu sursa „juridic”, întrebarea se escaladează cu „conflict”, răspunsul conține „45 zile” și apare un al doilea semnal, „Caz de suport deschis”, de gravitate 3.

### 7.8 Grupul de teste „legătura 5: Juridic și Recomandări”

- Dacă regulamentele spun 16 și 18 la `age`, atunci există un semnal pentru „age”, nu se oferă cazare, iar ofertele rămase pentru Sara sunt „upgrade” și „fast_lane”.
- Dacă Campanie e adusă la valoarea din Festival, atunci apare exact o ofertă de cazare cu starea „shown” și semnalul dispare; dacă apoi devine „21”, semnalul revine și cazarea dispare.
- Dacă un grup de patru are ponderi egale, atunci primește cel mult 3 oferte și fără cazare; după ce organizatorul dă golului „cazare” ponderea 5, apare o ofertă de cazare.

### 7.9 Grupul de teste „semnalele Ce arde azi”

- Dacă magazia are cele două regulamente de pornire, atunci „juridic” are 4 semnale de gravitate 3 către `/consola/juridic`, fără termen, cu cheile age, checkin.fee, personalize.deadline, refund.deadline și titlurile „Contradicție la „age””, „Contradicție la „checkin.fee””, „Contradicție la „personalize.deadline””, „Contradicție la „refund.deadline””; detaliul pentru age este „16 în Regulamentul Festivalului Marea Albastră 2027 și 18 în Regulamentul campaniei Valul de Vară”.
- Dacă se încarcă „Document nou” cu două reguli, atunci apare un semnal de gravitate 1 cu titlul „Reguli de confirmat în „Document nou”” și un detaliu care conține „2 reguli”.
- Dacă o pregătire de lansare are reguli în așteptare, atunci semnalele „juridic” nu conțin niciun semnal de forma „reguli de confirmat” pentru ea.
- Dacă magazia e goală, atunci nu există niciun semnal.

### 7.10 Grupul de teste „pregătirea unei lansări” (partea de Juridic)

- Dacă se pregătește o lansare, atunci documentul ei are setul „lansare”, regulile ei sunt neconfirmate, contradicțiile ei se caută doar în documentul ei (de exemplu `refund.deadline`), iar setul „inventat” rămâne cu 4 contradicții; în acel test magazia are doar cele două documente de la Juridic plus documentul lansării.
- Dacă regulamentul are „maximum 4 bilete”, atunci limita lansării este 4 cu sursa „regulament”; fără o astfel de regulă este 6, sursa „implicit”.

### 7.11 Grupul de teste „securitate GraphQL”

- Dacă un document are 200.001 caractere, atunci încărcarea întoarce eroarea `DOCUMENT_TOO_LARGE` și magazia nu primește documentul.

### 7.12 Grupul de teste „structura: departamentul ascunde secțiunea”

- Dacă departamentul 07 este oprit, atunci secțiunile ascunse din meniu sunt exact „juridic”; dacă și departamentul 52 e oprit, sunt „anti-frauda”, „juridic”, „lansare”; la repornirea lui 07 rămân „anti-frauda” și „lansare”; un cod inexistent dă eroare.

### 7.13 Grupul de teste „meniu și rând activ”

- Dacă se citește meniul consolei, atunci grupul „Platformă” are în ordine „Integrare”, „Lansare”, „Anti-fraudă”, „Juridic”, „Creierul”, „Jurnal QM”, meniul are 29 de intrări, iar „Juridic” duce la `/consola/juridic`.
- Dacă adresa curentă este `/consola/juridic` sau `/consola/juridic/contradictii`, atunci rândul activ din meniu este „Juridic”.
- Dacă pagina se randează, atunci antetul cu titlul „Juridic” este cel al paginii.

### 7.14 Grupul de teste „calm: structura paginii”

- Dacă se citește pagina Juridic, atunci conține rândul „Despre această pagină”, rândurile pliabile cu ancorele „ok” (Reguli confirmate) și „up” (Încarcă un document), iar formularul de încărcare ține opțiunile neobligatorii sub „Mai multe opțiuni”.

### 7.15 Grupul de teste „acces” (browser, rutele)

- Dacă rolul este organizator, atunci `/consola/juridic` nu este blocat (și la fel pentru proprietar).
- Dacă rolul este post (Director general) sau echipă, atunci `/consola/juridic` este refuzat cu 403.
- Dacă nu există sesiune, atunci cererea la `/consola/juridic` dă 307 spre `/parola`, cu întoarcerea codificată (`?inapoi=%2Fconsola%2Fjuridic%3Fx%3D1` pentru `?x=1`).

### 7.16 Grupul de teste „scenarii” (partea de Juridic)

- Dacă rulează scenariul „Se schimbă o regulă”, atunci la pasul de la 12 secunde regula `checkin.fee` din Campanie ia valoarea din Festival („75 RON”), actorul fiind al regiei, iar întrebările următoare primesc răspuns fără escaladare.

### 7.17 Verificări din cod fără test în aplicația veche

- Dacă se trimit șapte încărcări de la aceeași sesiune în 10 minute, atunci a șaptea primește mesajul de limită și nu scrie nimic.
- Dacă formularul se trimite cu setul „real”, atunci documentul are setul „real” și nu schimbă panoul „Contradicții”.
- Dacă se apasă „Vezi impactul” cu un câmp gol, atunci apare „Scrie noua valoare.”
- Dacă se apasă „Vezi impactul” pe datele de pornire, atunci apare „Atinge 11 bilete din 8 comenzi.”
- Dacă se schimbă o regulă, apoi valoarea se aduce înapoi la cea din document, atunci linia „Valoare schimbată de organizator…” dispare.
- Dacă o regulă este confirmată de pe pagină, atunci coloana „Confirmată de” arată „jurist:demo”.
- Dacă o încărcare nu are nicio regulă acceptată, atunci mesajul este „Documentul a fost încărcat. 0 reguli așteaptă confirmarea.”
- Dacă ANTHROPIC_API_KEY lipsește, atunci mesajul de succes nu are notă de model.
- Dacă `ai_off` e pornit și există cheie, atunci mesajul de succes se încheie cu nota despre apelurile oprite de organizator.
- Dacă într-un document apare aceeași cheie cu două valori diferite, atunci cele două reguli apar într-o contradicție și, după confirmarea lor, ele rămân în contradicție până la schimbare.

## 8. Prompt de construcție

> Construiește modulul 18, „Juridic (regulamente, contradicții)”, al aplicației Cue Drop: pagina `/consola/juridic`, cu extragere de reguli din documente, confirmare de către un om, detecție de contradicții și schimbare de valoare cu previzualizare. Nu scrie nimic din codul vechi; reconstruiește totul din acest document. Modulul este bonus: începe cu varianta „Minim” din secțiunea 9 și crește.
>
> Module existente de care depinzi: 02 (magazia, colecțiile `rules`, `documents`, `journal`, `decisions`, comutatorul `ai_off`), 01 (poarta și rolurile: organizator și proprietar intră, restul 403, fără sesiune 307 la `/parola`), 03 (cadrul consolei, meniul, RO/EN), 06 (registrul deciziilor, departamentul 07), 04 (datele de pornire: bilete și comenzi pentru previzualizare). Urmează fișierele de bază `../02-stack-si-conventii.md`, `../03-design.md`, `../04-date.md`, `../05-roluri-si-acces.md`, `../06-integrari.md`.
>
> Pași, în ordine:
> 1. Modelează datele din secțiunile 4.1 la 4.4 în magazie (colecțiile `documents` și `rules`; contradicțiile nu se păstrează).
> 2. Scrie extractorul de tipare exact cum e în secțiunea 5.2 (propoziții, cinci feluri de valori, cheia din temă și fel, tabelul de teme) și verifică-l pe cele trei documente din secțiunea 4.8.1: trebuie să iasă cele 26 de reguli din 4.8.2.
> 3. Scrie ingestia (secțiunea 5.4, JUR-04 la JUR-10, JUR-14): validări, strângerea spațiilor, respingerea propozițiilor-sursă care nu sunt în text, evenimentele de jurnal din 4.5.
> 4. Scrie confirmarea, respingerea, previzualizarea impactului și schimbarea de valoare (JUR-16 la JUR-21), inclusiv `original_value` și decizia din 4.6 scrisă în registrul deciziilor.
> 5. Scrie detecția contradicțiilor (secțiunea 5.7, JUR-22 la JUR-26) și evenimentul `conflict.detected` o singură dată pe contradicție.
> 6. Semănarea: la prima pornire încarcă documentele 1 și 2, confirmă regulile cu actorul „seed” (idempotent, doar dacă `documents` e goală); contractul îl adaugă modulul 19.
> 7. Construiește pagina din secțiunea 3: antet, patru cartonașe, panourile „Reguli în așteptare” și „Contradicții”, rândurile pliabile „Reguli confirmate” și „Încarcă un document”, controlul „Schimbă valoarea”, stările, tabelul care devine listă pe telefon, textele RO/EN exact ca în document, numele afișat al cheii din 5.10 și identificatorii de test din 3.9.
> 8. Adaugă extractorul cu Claude (secțiunea 5.3, JUR-11 la JUR-13): apel înaintea scrierii în magazie, 40 de secunde, cădere pe tipare, notele de model din 6.1, limita de 6 încărcări pe 10 minute pe sesiune.
> 9. Expune semnalele din JUR-27 și JUR-28 către modulul 09 și operațiile GraphQL din 5.9.
> 10. Verifică interfața cu modulele 19, 20, 23, 37 (secțiunea 5.8).
>
> Reguli nenegociabile: nicio regulă nu se aplică fără confirmare (JUR-01); o regulă fără propoziție-sursă găsită în text nu se păstrează (JUR-08); contradicțiile se calculează, nu se țin (JUR-25); cheia `other.*` nu intră în contradicție (JUR-22); fără em dash în texte; diacritice cu virgulă (ș, ț); fără cod copiat din aplicația veche; fără date inventate în afara celor din 4.8; toate textele de interfață exact ca în document.
>
> Scrie teste pentru fiecare linie din secțiunea 7 folosind datele din 4.8; ești gata când toate trec.

## 9. Prioritate la demo

**Bonus.** Pagina nu este pe drumul principal al demonstrației (cumpărare, check-in, Event Control, QM), dar leagă bine trei povești care se văd în demo: „regulamentele se contrazic, iar asistentul de bilet nu minte” (modulul 20), „o regulă schimbată se vede peste tot” (scenariul „Se schimbă o regulă”, modulul 37) și „cazarea se deblochează după ce se aliniază vârsta” (modulul 20). Datele de pornire (cele trei documente, cele 4 contradicții) sunt folosite de testele altor module, deci semănarea din 4.8 trebuie să existe chiar dacă pagina nu e gata.

| Nivel | Ce intră | Ore estimate cu AI |
|---|---|---|
| Minim | Semănarea celor trei documente și a celor 26 de reguli (4.8), extractorul de tipare (5.2), detecția contradicțiilor (5.7), pagina cu cele patru cartonașe, panoul „Contradicții” și tabelul „Reguli confirmate” (doar citire), în RO | 3 până la 4 |
| Bun | Plus: ingestia cu verificarea propoziției-sursă, încărcarea din pagină, „Reguli în așteptare” cu „Confirmă” și „Respinge”, schimbarea valorii cu previzualizare, `original_value`, decizia în registru, semnalele către „Ce arde azi”, EN complet, telefon | 3 până la 4 (în plus) |
| Complet | Plus: extractorul cu Claude și căderea pe tipare, limita de 6 pe 10 minute, notele de model, jurnalul `conflict.detected` și `rule.changed` cu notificare, operațiile GraphQL, identificatorii de test și toate liniile din secțiunea 7 | 2 până la 3 (în plus) |
