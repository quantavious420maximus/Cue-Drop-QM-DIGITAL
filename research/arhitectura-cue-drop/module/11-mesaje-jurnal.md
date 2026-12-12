# Modulul 11: Mesaje, predări și jurnal

Prioritate la demo: **important**. Depinde de: [02 Magazia de date](02-magazie-date.md), [12 Oameni și acces](12-oameni.md). Folosește și: [08 Event Control](08-event-control.md) (sertarul de mesaje, „Ce cere atenție”, cardurile de probleme, ceasul și cursorul), [10 QM](10-qm.md) (QM scrie mesaje și predări și citește firele), [13 Departamente și arborele echipei](13-departamente-echipa.md) (legături către cutia unui departament), [14 Acreditări, poarta de acces și oamenii de pe teren](14-acreditari-poarta-teren.md) (aplicația „/eu” are „Mesajele mele” și lista de predări), [21 Siguranța publicului](21-siguranta-publicului.md) (jurnalul de incident și evacuările), [37 Regie și scenarii demo](37-regie-scenarii.md) (rularea simulată „Seara grea”, readucerea la zero, starea jurnalului pe pagina de regie), [01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md) (poarta rolurilor), [03 Cadrul aplicației](03-cadru-limba-tur.md) (meniu, limbă, titluri), [15 Firme și contracte](15-firme-contracte.md) și [16 Facturi, bugete, stoc și salarizare](16-facturi-bugete-stoc-salarizare.md) (obiecte la care se leagă firele, facturile restante din datele demo), [29 Studio pentru artiști](29-studio-artisti.md) (scrie sarcini ca atribuiri).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).
Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; unde dicționarul are și variantă în engleză, ea apare după „EN:”. Numele cu litere mici și liniuță jos (de exemplu `thread_id`, `mesaje.message_sent`) sunt nume de câmpuri, de tipuri de evenimente sau de operații pe care le alegem noi, nu cod. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste. „Fir” este o conversație (în engleză „thread”). „Predare” este o sarcină dată unui alt departament; „atribuire” este o sarcină dată unui singur post. „Ora” într-un tabel de seed este ora în UTC, așa cum se păstrează în date; ecranul o arată în ora Bucureștiului acolo unde e spus. Orice regulă din secțiunea 6.3 (Precizări) are prioritate față de secțiunile de dinaintea ei.

## 1. Scop

Modulul dă organizației trei lucruri legate între ele: comunicare scrisă între oameni și departamente, predări de sarcini cu termen și stări, și o urmă de audit care se poate citi și descărca.

1. **Mesaje și fire.** Un post scrie unui departament sau unui singur post, opțional „despre” un lucru din aplicație (o problemă din Event Control, un loc de lucru, un contract, o factură, un post). Mesajele sunt text simplu, cel mult 2000 de caractere, grupate în fire. Cine vede un fir este decis numai de cine participă la el.
2. **Cutii și necitite.** Fiecare cititor (un post, sau proprietarul și organizatorul împreună, sau o cutie de departament privită de organizator) are propria evidență „citit până la mesajul n”. Numărul de necitite se derivă din ea. Citirea se scrie numai când cineva deschide un fir sau apasă „Toate citite”, niciodată dintr-o interogare periodică.
3. **Predări și atribuiri.** Un departament dă o sarcină altui departament (predare), sau un post dă o sarcină unui singur post (atribuire), cu termen. Destinatarul trece sarcina prin stările Trimisă, Primită, În lucru, Închisă sau Refuzată (cu motiv). Fiecare pas se scrie în istoricul predării, ca mesaj în firul ei și ca linie în jurnal.
4. **Sertarul de mesaje din Event Control** (butonul „Mesaje” cu numărul de necitite), lista „Predări” din „Ce cere atenție”, formularele „Scrie-i celui care răspunde” și „Predă către…” de pe cardul unei probleme, pagina „Mesaje și predări” (`/consola/mesaje`) pentru organizator și proprietar, și „Mesajele mele” din aplicația de teren.
5. **Jurnalul de evenimente al aplicației.** O listă care doar crește, în care fiecare acțiune importantă lasă o linie (cine, ce, când, ce obiect). Se citește în ordinea momentului în care s-au întâmplat lucrurile, nu a ordinii scrierii. Liniile unei simulări încheiate se ascund din ecranele operaționale, dar nu se șterg.
6. **Arhiva jurnalului.** Când jurnalul din rândul de date depășește limita (5000 de linii plus o rezervă de 500), cele mai vechi linii se mută, în loturi, într-un tabel doar-adăugare, fără pierderi și fără dubluri; dacă tabelul nu răspunde, jurnalul rămâne întreg în rând.
7. **Jurnalul de incident** (`/consola/jurnal` și `/consola/jurnal/<cheie>`): lista incidentelor zilei și a evacuărilor, cronologia unui incident (cine a văzut, cine a decis, cine a fost trimis, ce a răspuns, când s-a închis), export CSV și tipărire. Conținutul cronologiei aparține modulului [21 Siguranța publicului](21-siguranta-publicului.md); aici sunt ecranele, forma și exportul.
8. **Notificări către oameni** înseamnă numai ce se vede în aplicație: numărul de necitite din buton, lista „Predări” cu „N te așteaptă”, firele care apar în cutie. Nu pleacă nimic în afara aplicației (niciun SMS, e-mail, apel sau notificare push).

### Non-scopuri

- Nu există SMS, e-mail, notificări push, apeluri sau alt canal în afara aplicației.
- Mesajele nu conțin formatare: nu se interpretează markdown, etichete, adrese (nu devin linkuri), emoji ca imagine sau atașamente. Nu există fișiere atașate, imagini, reacții, editare sau ștergere de mesaj, „tastează…”, confirmare de citire pentru expeditor.
- Nu există mențiuni tastate (`@nume`): mențiunile se aleg dintr-o listă de posturi.
- Nu există căutare în mesaje, arhivare de fire, fixare, grupuri libere sau mesaje către persoane din afara structurii (client, artist, echipă).
- Nu există redirecționarea unei predări către alt departament, redeschiderea uneia închise sau refuzate, ștergerea ei sau schimbarea termenului.
- Jurnalul nu se editează și nu se șterge din aplicație (nici măcar de proprietar); singura golire este „Pornește de la zero” din [37 Regie și scenarii demo](37-regie-scenarii.md) și [04 Start și readucere la zero](04-start-reset.md).
- Jurnalul de incident nu produce el însuși incidentele și nu decide gravitatea; le citește. Nu există filtre pe lista de incidente în această versiune (nu căutare, nu filtrare pe gravitate sau stare); lista are un singur ecran, cu „Arată restul rândurilor” pe telefon.
- Arhiva jurnalului nu are ecran de căutare în liniile arhivate: sunt citite numai la copia de siguranță, la numărarea jurnalului și la readucere.
- Nu se afișează date personale reale: toți oamenii, firmele și facturile sunt de demonstrație.

## 2. Cine îl folosește

Matricea completă este în [../05-roluri-si-acces.md](../05-roluri-si-acces.md). Pentru acest modul:

| Sesiune | Acces | Ce vede / face | Limite |
|---|---|---|---|
| Fără sesiune | 401 pe ruta de date; 307 spre `/parola` pe pagini | nimic | nu se aplică |
| Proprietar (sesiunea parolei) | complet | citește toate firele și cutiile, scrie în numele postului „Manager Event Control” (sau, dacă acesta nu există, „Director general”), poate trece o predare fără șef ca „loc ținut” (vezi MES-26), vede jurnalul de incident, descarcă CSV | scrie mereu ca postul de birou al Event Control, nu ca altul, din interfață; operațiile de date acceptă orice post existent |
| Rolul „organizator” | la fel ca proprietarul pentru mesaje, predări și jurnal | la fel; are propria evidență de citire („all”), comună cu a proprietarului; poate deschide cutia oricărui departament sau post | nu poate chema operațiile de locație ale participanților |
| Rolul „post” legat de un post real (șefi, șefi de echipă, execuție) | prin GraphQL și prin sertarul din `/control` și „Mesajele mele” din `/eu`; **nu** deschide `/consola/mesaje` și nici `/consola/jurnal` (poarta răspunde 403 „Rolul tău nu are acces la această pagină.”) | citește doar firele în care e postul lui sau departamentul lui (sau departamente pe care le deține întregi: șeful unui departament, directorul unei direcții); scrie numai ca postul lui; confirmă numai predările primite de el | nu poate deschide cutia altui departament sau post; nu poate predă în numele altuia; nu poate scrie despre un obiect pe care nu îl vede |
| Rolurile „client”, „artist”, „echipa”, „marketing” | refuzate 403 pe toate operațiile acestui modul („Rolul „<rol>” nu poate apela „<operație>”.”) | nimic | nu se aplică |

Notă: „proprietar” și „organizator” au același drept pe paginile modulului. Pagina `/consola/mesaje` și paginile de jurnal se deschid prin dreptul „harta” (cel al Event Control); fără el răspunsul este pagina „negăsită” (404), identică pentru „nu există” și „nu e al tău”. Detaliile porții sunt în [01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md).

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (3), capturate din aplicația de referință:

- [/consola/jurnal · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=7-2) · 1440x1188 · pagina 01 Event Control (Acum)
- [/consola/jurnal/[cheie] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=8-2) · 1440x900 · pagina 01 Event Control (Acum)
- [/consola/mesaje · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=6-2) · 1440x2069 · pagina 01 Event Control (Acum)
<!-- figma-end -->

Aspectul general (culori, tipografie, carduri, tabele, insigne, butoane) este în [../03-design.md](../03-design.md). Ora afișată pe ecranele de mesaje este ora Bucureștiului, 24 de ore, de forma „23:50” (fără zi); ora unui termen de predare este afișată din câmpurile UTC, ca „26.11 18:00” (zi.lună oră:minut). Aceste două ceasuri diferă în datele demo (vezi 6.3, precizarea 7).

### 3.0 Unde apare modulul

| Loc | Ce se vede | Detalii |
|---|---|---|
| `/consola/mesaje` | pagina „Mesaje și predări”: trei cifre, lista de fire, firul deschis | 3.1 |
| `/control` (Event Control), antet | butonul „Mesaje” cu numărul de necitite | 3.4 |
| `/control`, dreapta hărții | sertarul „Mesaje”: lista firelor, un fir, mesaj nou | 3.4 |
| `/control`, panoul „Ce cere atenție” | lista pliabilă „Predări” | 3.5 |
| `/control`, cardul unei probleme deschise | „Scrie-i celui care răspunde” și „Predă către…” | 3.6 |
| `/eu` (oamenii de teren), fila „Mesaje” | „Mesajele mele”: cutia postului | 3.1 (aceeași componentă), modulul 14 |
| `/eu`, fila „Sarcini” | lista „Predări” | 3.5 |
| `/consola/departament/<id>` | legătura „Mesaje și predări” către cutia departamentului (pentru organizator, în demo); în cererile departamentului, legătura „Firul de mesaje al cererii” | doar legături, vezi [13 Departamente și arborele echipei](13-departamente-echipa.md) |
| `/consola/jurnal` | lista „Jurnal de incident” | 3.7 |
| `/consola/jurnal/<cheie>` | cronologia unui incident sau a unei evacuări | 3.8 |
| `/consola/jurnal/<cheie>/csv` | descărcarea CSV (nu e ecran) | 5.8 |
| Meniul consolei | „Mesaje” (`/consola/mesaje`) și „Jurnal incidente” (`/consola/jurnal`); EN: „Messages”, „Incident log” | modulul 03 |

### 3.1 `/consola/mesaje`: „Mesaje și predări”

Scop: organizatorul sau proprietarul citește toate firele sau cutia unui departament ori a unui șef, deschide un fir și răspunde.

Titlul filei (browser): „Mesaje · Cue Drop”; EN: „Messages · Cue Drop”.

De sus în jos:

| Element | RO | EN | Poziție | Acțiune | data-testid |
|---|---|---|---|---|---|
| Titlu de pagină | „Mesaje și predări” | „Messages and handovers” | antet stânga | nu se apasă | |
| Insignă | „Date de demo” (ton avertisment) | „Demo data” | sub titlu, înaintea subtitlului | nu se apasă | |
| Subtitlu | „Conversațiile dintre departamente, legate de problemele din Event Control. Textul e simplu: nimic din mesaje nu se interpretează.” | „The conversations between departments, tied to the problems in Event Control. The text is plain: nothing in a message is interpreted.” | după insignă | nu se apasă | |
| Buton secundar „Event Control” | „Event Control” | „Event Control” | antet dreapta | duce la `/control` | |
| Cele trei cifre | etichetele „Fire”, „Mesaje necitite”, „Fire cu predare”; valoarea „…” cât timp lista nu a venit | „Threads”, „Unread messages”, „Threads with a handoff” | rând de trei carduri, sub antet | nu se apasă | `mailbox-figures` (rândul), `mailbox` (tot blocul) |
| Panoul listei | titlul secțiunii = numele cutiei: „Toate firele” sau „<cod> · <departament>” sau titlul postului; sub el „{n} fire, {u} necitite”; EN „{n} threads, {u} unread” | | coloana din stânga (pe ecran lat, 18 până la 23 rem), deasupra pe telefon | | |
| Buton „Toate citite” | „Toate citite” | „All read” | dreapta antetului panoului, apare doar dacă există necitite | marchează citite toate firele cutiei curente, apoi recitește lista | |
| Alegerea cutiei | eticheta „Cutia unui departament sau a unui post”; opțiunea goală „Toate firele”; grup „Departamente” cu toate cele 84 de departamente „<cod> · <nume>” în ordinea codului (numeric); grup „Șefi de departament și directori” cu posturile de nivel șef de departament sau director de direcție, ordonate după id (cifrele înaintea literelor, comparație numerică), câte unul pe rând „<titlu>, <titular>” | „The inbox of a department or of a post”; „All threads”; „Departments”; „Heads of department and directors” | în panoul listei, deasupra firelor | schimbarea valorii trimite formularul de la sine (GET cu `cutie=department:<id>` sau `cutie=post:<id>`); fără scripturi apare butonul „Deschide cutia” (EN „Open the inbox”) | `msg-box` |
| Lista de fire | câte un buton pe fir, vezi 3.2 | | sub alegerea cutiei | deschide firul în panoul din dreapta | |
| Panoul firului | vezi 3.3; gol: titlul „Niciun fir deschis”, textul „Alege un fir din listă. Deschiderea lui îl marchează citit, doar pentru această cutie.” | „No thread open”, „Pick a thread from the list. Opening it marks it as read, for this box only.” | coloana din dreapta (de la 1024 px lățime); sub listă pe ecran îngust | | `thread-pane` (are atributul „data-empty” când nu e deschis niciun fir) |

Parametrul de adresă `cutie` are forma `department:<id>` sau `post:<id>`; orice altă valoare, sau lipsa lui, înseamnă „toate firele”. Un `cutie` cu un id inexistent se afișează cu id-ul ca etichetă, iar lista este cea a serverului: pentru proprietar și organizator o cutie de departament inexistent nu e permisă (vezi MES-14), deci lista arată „Cutia asta nu se poate citi.”.

Cutia se schimbă prin reîncărcarea paginii; starea (firul deschis, textul tastat) se pierde la schimbarea cutiei.

Stări:

| Stare | Ce se vede |
|---|---|
| Încărcare | în panoul listei un schelet pulsatoriu (`aria-busy`); cifrele arată „…”; pagina întreagă are scheletul paginii cât timp serverul pregătește datele |
| Gol | „Niciun fir în cutia asta.”; EN „No threads in this box.” |
| Eroare | „Cutia asta nu se poate citi.”; EN „This box cannot be read.” (listă null: serverul a refuzat sau rețeaua a căzut) |
| Telefon (sub 768 px; la fel pe orice ecran sub 1024 px) | o coloană: cifrele, lista, apoi firul; panoul firului este ascuns cât timp nu e ales niciun fir; la alegerea unui fir pagina derulează la începutul panoului (lin; fără animație dacă utilizatorul a cerut mișcare redusă); în listă, subiectul și linia de participanți se taie la două rânduri |
| Fără drept | 404 (pagină negăsită) pentru o sesiune fără dreptul „harta”; 403 de la poartă pentru rolurile care nu deschid `/consola` |
| Eroare de scriere | vezi 3.3 |

Lista se reîncarcă singură la 3 secunde cât fila e vizibilă; dacă fila e ascunsă, interogarea sare peste acel tact și reia când fila redevine vizibilă. Interogarea nu marchează nimic citit.

### 3.2 Lista de fire (componenta „cutie”, folosită în 3.1 și în `/eu`)

Un fir este un buton pe toată lățimea listei, în ordinea: cel mai recent mesaj întâi (la egalitate, id-ul mai mare întâi).

| Element | Conținut | Detalii |
|---|---|---|
| Avatar | prima literă a subiectului, majusculă | decorativ (`aria-hidden`) |
| Subiect | subiectul firului, text brut; **îngroșat** cât firul are necitite | pe telefon, tăiat la două rânduri; pe ecran lat, o linie cu „…” |
| Contor de necitite | un cerc cu numărul, doar dacă există necitite | |
| Linia a doua | „<participanți>” + (dacă firul poartă o predare) „, predare: <stare cu litere mici>” + „ · <ora ultimului mesaj>” | participanții: numele departamentelor din fir unite cu „ ↔ ” (în ordinea din fir), sau, fără departamente, titlurile primelor 3 posturi din fir unite cu „, ”. Starea predării și numele de departamente se traduc în engleză din glosarul Event Control; subiectul nu se traduce niciodată (e text scris de oameni). EN: „handoff: received” |
| Deschis | butonul firului deschis are `aria-current` adevărat și fond evidențiat | |

Clic pe un fir: îl deschide în panoul din dreapta (3.3) și îl marchează citit, pentru această cutie (vezi MES-15).

### 3.3 Panoul unui fir (componenta „fir”, folosită în 3.1, 3.4 și în `/eu`)

`data-testid`: `thread-panel` pentru tot panoul, `compose` pentru zona de scris, `message-text` pentru fiecare corp de mesaj.

De sus în jos:

| Element | Conținut | Acțiune |
|---|---|---|
| Antet | titlul = subiectul firului; sub el „<participanți>” plus, dacă firul are obiect, „, <eticheta obiectului>” (de exemplu „Loc: Sector 1”) | |
| „Toate firele” | legătură mică, dreapta antetului, doar în sertar | întoarce la listă; EN „All threads” |
| Cardul predării | doar dacă firul poartă o predare; aria „Predare”; prima linie „Predare: <stare>” sau „Atribuire: <stare>”; a doua linie „<titlul expeditorului> către <destinatar>, termen <zz.ll hh:mm>”; dacă a fost refuzată, a treia linie „Motivul refuzului: <motiv>”; apoi butoanele pașilor (3.5) | EN: „Handoff: Received”, „Assignment: …”, „{from} to {to}, due {due}”, „Reason for refusing: {reason}” |
| Lista de mesaje | listă ordonată, aria „Mesaje” (EN „Messages”), mesajele în ordinea n crescătoare | vezi mai jos |
| Zona de scris | doar dacă sesiunea are un post în numele căruia scrie (`act_as`); altfel apare „Nu ai un post în numele căruia să scrii.” (EN „You have no post to write on behalf of.”) | |

Un mesaj: avatar (prima literă a titlului expeditorului), linia „**<titlu>**, <titular> (<departament>)” și, la dreapta, ora; apoi balonul cu textul (afișat numai ca text, păstrând rândurile noi) și, dacă are mențiuni, „Menționat: <titlu>, <titlu>” (EN „Mentioned: …”). Atribute: „data-mine” dacă mesajul e al sesiunii (numai pentru o sesiune legată de un post; proprietarul și organizatorul nu au mesaje „proprii”), „data-unread” dacă n depășește „citit până la” și nu e al sesiunii.

Zona de scris, de sus în jos:

| Element | RO | EN | Detalii |
|---|---|---|---|
| Etichetă | „Scrii ca {title}” | „Writing as {title}” | `title` = titlul postului în numele căruia se scrie |
| Câmp de text | substituent „Mesajul, ca text simplu” (EN „Your message, as plain text”); 3 rânduri; maxim 2000 de caractere | | |
| Mențiuni alese | câte o insignă „<titlu> ×” pentru fiecare; clic o scoate; eticheta ARIA „Scoate mențiunea {title}” (EN „Remove the mention of {title}”) | | |
| Alegere de mențiune | listă cu primul rând „Menționează un post…” (EN „Mention a post…”), eticheta ARIA „Menționează un post” (EN „Mention a post”); opțiuni „<titlu>, <departament>”, fără cele deja alese | | apare doar dacă există candidați rămași și mai puțin de 10 mențiuni alese |
| Contor | „{lungime}/2000” | | dreapta, cifre tabulare |
| Eroare | mesajul serverului, `role=alert`, text roșu | | mesajele din MES-02 până MES-28, verbatim |
| „Marchează citit” | buton secundar mic, doar dacă firul are necitite; EN „Mark as read” | marchează firul citit, reîncarcă firul | stânga rândului de jos |
| „Trimite” | butonul principal; în timpul trimiterii „Se trimite…”; EN „Send” / „Sending…” | dezactivat cât se trimite sau cât textul (după tăiere) e gol | dreapta rândului de jos |

La trimitere reușită: câmpul și mențiunile se golesc, firul se marchează citit pentru cititorul curent, firul se reîncarcă, listele din jur se reîncarcă. La eroare, textul rămâne în câmp și apare mesajul serverului.

Deschiderea firului (prima încărcare pentru un id) marchează firul citit o singură dată, dacă are necitite; mesajele care sosesc ulterior prin sondajul de 3 secunde (sau prin „ștampila” din 5.5) apar în listă, dar nu se marchează citite.

Stări ale panoului: încărcare = schelet; fir inexistent sau refuzat = „Firul nu există sau nu e al tău.” (EN „This thread does not exist or is not yours.”).

### 3.4 Sertarul „Mesaje” din Event Control

Aparține paginii `/control`; poziționarea față de hartă, ordinea față de celelalte sertare și interdicția de a avea două suprafețe pe dreapta în același timp sunt în [08 Event Control](08-event-control.md).

**Butonul din antet.** Buton secundar mic cu pictograma unui balon, textul „Mesaje” (EN „Messages”) și numărul de necitite (`data-testid` `unread-count`; cerc colorat dacă numărul depășește 0, text estompat la 0). Butonul însuși: `messages-button`, `aria-expanded` urmărește starea sertarului. Clic deschide sau închide sertarul. Numărul vine din sondajul pe care Event Control îl face oricum (nu are interogare proprie).

**Sertarul.** Panou lateral pe dreapta hărții (`data-testid` `message-drawer`, aria „Mesaje”), lățime cel mult 26 rem sau 92% din hartă, care e mai mică; sus la 3,5 rem plus marginea de sus rezervată, dreapta la 0,75 rem, jos la 7,6 rem (deasupra butoanelor QM și hărții); rămâne la distanță de sertarul zonei sau locului de pe stânga. Își măsoară lățimea (plus 24 px) și o raportează hărții ca să încadreze camera; la închidere raportează 0.

| Element | RO | EN | Acțiune |
|---|---|---|---|
| Titlu | „Mesaje” și, dacă există post de scris, „ · ca <titlu>” (cu text estompat) | „Messages”, „ · as <title>” | |
| Buton de închidere | pictogramă „x”; ARIA „Închide mesajele” | „Close messages” | închide sertarul |
| „Mesaj nou” | buton, doar dacă există post de scris | „New message” | deschide formularul 3.4.1 |
| „Marchează tot citit” | buton discret, doar dacă numărul de necitite este peste 0 | „Mark all as read” | marchează citite toate firele sesiunii, reîncarcă |
| Lista | aria „Fire de discuție” (EN „Threads”); un buton pe fir: subiect (îngroșat dacă are necitite), cerc cu numărul, linia „<participanți>, predare: <stare> · <ora>”, apoi previzualizarea ultimului mesaj (primele 120 de caractere, spațiile multiple făcute unul) | | clic deschide firul în același sertar (3.3, cu „Toate firele”) |
| Gol | „Niciun fir încă. Poți scrie unui departament sau unui post de pe cardul unei probleme.” | „No threads yet. You can write to a department or a post from an issue card.” | |
| Eroare | „Nu am putut citi mesajele.” | „Could not read the messages.” | |
| Încărcare | schelet pulsatoriu | | |

Lista se recitește când se schimbă „ștampila” sau numărul de necitite din sondaj, și după orice scriere.

#### 3.4.1 Formularul „Mesaj nou” (`data-testid` `new-message`)

În sertar, după „Toate firele” (legătură mică). Trimite un fir nou către un departament.

| Câmp | Etichetă RO | EN | Reguli |
|---|---|---|---|
| Departament | „Către departamentul” cu primul rând „Alege…” și cele 84 de departamente „<cod> · <nume>” în ordinea codului | „To department”, „Choose…” | obligatoriu |
| Subiect | „Subiect (opțional)” | „Subject (optional)” | maxim 140 de caractere; gol = subiect implicit „Mesaj către <numele departamentului>” |
| Mesaj | „Mesaj”, 4 rânduri | „Message” | maxim 2000 |
| Buton | „Trimite” / „Se trimite…” | „Send” / „Sending…” | dezactivat până e ales departamentul și mesajul are text |

La reușită: formularul se închide, firul nou se deschide în sertar, listele se reîncarcă. La eroare apare mesajul serverului sub câmpuri.

### 3.5 Lista „Predări” (în „Ce cere atenție” din Event Control și în fila „Sarcini” din `/eu`)

Apare numai dacă sesiunea are cel puțin o predare deschisă (stare Trimisă, Primită sau În lucru); altfel nu se desenează nimic. Card (`data-testid` `handoff-list`, aria „Predări”), închis la început, ca să nu împingă problemele în jos.

| Element | RO | EN | Acțiune |
|---|---|---|---|
| Antet | „Predări” + numărul rândurilor + (dacă sunt) „, {n} te așteaptă” | „Handoffs”, „{n} waiting for you” | clic deschide sau închide lista (`aria-expanded`); săgeata se rotește |
| Rând | subiectul (îngroșat), apoi „Către tine · ” sau „Trimisă de tine · ” (nimic pentru proprietar și organizator), „<titlu expeditor> către <destinatar> · <stare> · termen <zz.ll hh:mm>” | „To you”, „Sent by you”, „{from} to {to}”, „due {due}” | clic pe rând deschide firul predării în sertarul de mesaje (în `/control`: deschide sertarul și firul) |
| Butoane de pas | vezi mai jos | | |
| Înghețat | când cursorul de timp privește alt moment decât „acum”, butoanele de pas se arată dar nu se pot apăsa, cu un indiciu (în simulare: „Apasă „Lucrează de aici” ca să poți acționa”; altfel „Acțiunile se fac doar în prezent”) | | vezi [08 Event Control](08-event-control.md) |

„Te așteaptă” numără predările cu direcția „intrare”.

**Butoanele de pas** (`data-testid` `handoff-steps`, în cardul predării din fir și în fiecare rând al listei): apar numai dacă sesiunea e destinatarul și predarea e deschisă, și numai pașii permiși din starea curentă (vezi tabelul din MES-26).

| Pas | RO | EN | Stil |
|---|---|---|---|
| primeste | „Primesc” | „Accept” | principal |
| in_lucru | „Încep lucrul” | „Start work” | principal |
| inchide | „Închid” | „Close” | principal |
| refuza | „Refuz” | „Refuse” | discret |

„Refuz” deschide un câmp: eticheta „Motivul refuzului” (EN „Reason for refusing”), text de 2 rânduri, maxim 500 de caractere; butoanele „Trimite refuzul” (dezactivat cât motivul e gol; EN „Send the refusal”) și „Înapoi” (EN „Back”). Un pas reușit golește câmpul, ascunde formularul și cere reîncărcarea. O eroare apare ca `role=alert` sub butoane. Cât timp un pas se trimite, butoanele sunt dezactivate.

Pentru proprietar și organizator, pașii se fac „în numele” postului care primește predarea (cel din `act_as`): șeful departamentului primitor sau postul atribuit; dacă departamentul n-are șef, în numele postului lui cel mai înalt (vezi MES-28).

### 3.6 Formularele de pe cardul unei probleme (în `/control`)

Apar în cardul unei probleme deschise (după ce cardul e desfăcut și nu s-a ales deja o acțiune), în cadrul `data-testid` `issue-messaging`, numai dacă: sesiunea are post de scris; problema nu este rezolvată; lanțul problemei (cine răspunde, cine coordonează, cine decide, cine a observat, cine e informat) are cel puțin o persoană diferită de postul de scris. Persoanele se iau o singură dată din lanțul pe care cardul îl arată deja; nimeni nu tastează un nume.

| Element | RO | EN | Acțiune |
|---|---|---|---|
| „Scrie-i celui care răspunde” | buton discret; apare doar dacă există destinatar: primul răspunzător din lanț (dacă nu e chiar postul de scris), altfel prima persoană din listă | „Write to the responder” | deschide sau închide formularul de mesaj |
| „Predă către…” | buton discret | „Hand over to…” | deschide sau închide formularul de predare |
| Confirmare | „Trimis către {cine}.” / „Predat către {cine}.” (`role=status`, verde) | „Sent to {who}.” / „Handed over to {who}.” | rămâne până la următoarea apăsare |

**Formularul de mesaj:** eticheta „Către {titlu}, {titular}” (EN „To {title}, {holder}”), câmp de 3 rânduri cu substituentul „Mesajul, ca text simplu”, maxim 2000; „Trimite” (dezactivat pe gol) și „Renunță” (EN „Cancel”). Trimite un mesaj către acel post, cu obiectul = problema cardului și subiectul = titlul problemei.

**Formularul de predare:**

| Câmp | RO | EN | Reguli |
|---|---|---|---|
| Către | „Către”, listă „<titlu>, <departament>” cu persoanele din lanț (fără postul de scris); implicit prima persoană care are departament, altfel prima | „To” | |
| Atribuire | caseta „Atribuie chiar postului „{titlu}” (confirmă primirea), nu departamentului”; apare doar dacă persoana alesă are departament | „Assign to the post "{title}" itself (it confirms receipt), not to the department” | bifată = atribuire, nebifată = predare către departament |
| Ce se predă | „Ce se predă”, text pe o linie, maxim 140; valoarea inițială = titlul problemei (tradus în limba ecranului), tăiat la 140 | „What is handed over” | gol = „Predă” dezactivat |
| Detalii | „Detalii (opțional)”, 2 rânduri, maxim 2000 | „Details (optional)” | |
| Termen | „Termen” cu opțiunile „în 30 de minute”, „într-o oră” (implicit), „în două ore”, „în patru ore” | „Due”: „in 30 minutes”, „in an hour”, „in two hours”, „in four hours” | termenul = momentul apăsării plus 30, 60, 120 sau 240 de minute (ceasul browserului) |
| Butoane | „Predă” (EN „Hand over”; în timpul trimiterii „Se trimite…”) și „Renunță” | | |

Dacă persoana aleasă nu are departament, se face întotdeauna atribuire către postul ei. Obiectul predării = problema cardului. Predarea către propriul departament primește eroarea `SAME_DEPARTMENT` din MES-23 și o arată sub formular.

### 3.7 `/consola/jurnal`: „Jurnal de incident” (lista)

Titlul filei: „Jurnal de incident · Cue Drop”; EN „Incident log · Cue Drop”. Cadru: `data-testid` `jurnal-list`.

| Element | RO | EN | Detalii |
|---|---|---|---|
| Titlu | „Jurnal de incident” | „Incident log” | |
| Subtitlu | „Cine a văzut, cine a decis, cine a fost trimis, ce a răspuns fiecare și când s-a închis, pentru fiecare problemă și pentru fiecare evacuare.” | „Who saw it, who decided, who was sent, what each one answered and when it closed, for every problem and every evacuation.” | prima propoziție în subtitlu; restul, dacă ar fi, sub „Despre această pagină” (EN „About this page”) |
| Buton „Event Control” | | | duce la `/control` |
| Patru cifre (`jurnal-kpis`) | „Incidente în jurnal” (toate), „Deschise”, „Închise”, „Urgent” (cele cu gravitatea 3) | „Incidents in the log”, „Open”, „Closed”, „Urgent” | carduri într-un rând |
| Secțiune | „Cronologia incidentelor”; sub ea nota „Cifrele și răspunsurile din simulare sunt marcate „simulat”. Jurnalul ține problemele zilei curente și evacuările; descarcă-l la sfârșitul turei.” | „Incident timeline”; „Figures and answers from the simulation are marked "simulated". The log keeps the problems of the current day and the evacuations; download it at the end of the shift.” | |
| Gol | „Nicio problemă încă. Apar aici de îndată ce una e preluată sau se pornește o evacuare.” | „No problem yet. They show here as soon as one is taken or an evacuation starts.” | |
| Tabel | coloane „Incident”, „Gravitate”, „Ziua”, „De la”, „Până la”, „Stare” | „Incident”, „Severity”, „Day”, „From”, „Until”, „Status” | pe telefon, primele 20 de rânduri, apoi butonul „Arată încă {n}” (EN „Show {n} more”, `table-more`) |

Un rând: **Incident** = legătură către `/consola/jurnal/<cheie codificată pentru adresă>` cu titlul incidentului (tradus în engleză din glosarul de semnale); **Gravitate** = pentru 3 o insignă roșie „urgent”, pentru 1 „de urmărit”, pentru 2 „important” (EN „to watch”, „important”, „urgent”); **Ziua** = data lungă („26 noiembrie 2026”; EN „26 November 2026” cu formatul englez), în fusul Bucureștiului; **De la** = „hh:mm” luat din câmpurile UTC ale momentului de început; **Până la** = „hh:mm” luat din câmpurile UTC ale închiderii sau „în curs” (EN „ongoing”); **Stare** = insignă „închis” (verde; EN „closed”) sau „deschis” (galbenă; EN „open”) și, pentru un exercițiu, încă o insignă „exercițiu” (EN „exercise”). Lista este ordonată cu începutul cel mai recent întâi, un rând pe pereche (cheie, început).

Cifrele „Deschise” și „Închise” numără rândurile fără și cu moment de închidere. Fără drept: 404.

### 3.8 `/consola/jurnal/<cheie>`: cronologia unui incident

Cadru: `data-testid` `jurnal-incident`. O cheie care nu corespunde niciunui incident dă pagina „negăsită” (404).

| Element | RO | EN | Detalii |
|---|---|---|---|
| Firimituri | „Jurnal de incident” (legătură către listă) > titlul incidentului | „Incident log” > title | |
| Titlu | titlul incidentului (tradus) | | |
| Subtitlu | „<data lungă> · de la hh:mm:ss până la hh:mm:ss” sau „<data lungă> · de la hh:mm:ss, încă în curs”, plus „ · N min” dacă durata în minute depășește 0 | „from {from} to {to}”, „from {from}, still ongoing” | orele iau câmpurile UTC cu secunde |
| Acțiuni | „Export CSV” (`jurnal-csv`; legătură discretă, descarcă, fără prefetch) și „Tipărește sau salvează PDF” (`print`; EN „Print or save as PDF”) | „Export CSV” | ascunse la tipărire |
| Notă exercițiu | „EXERCIȚIU: nimic din acest incident nu s-a întâmplat în realitate.” (galben), doar pentru exerciții | „EXERCISE: nothing in this incident happened in reality.” | |
| Notă | pentru incident: „Jurnalul se alcătuiește din registrul de decizii, din jurnalul de evenimente și din cererile trimise oamenilor. Un răspuns marcat „simulat” a venit de la ceas, nu de la un om.”; pentru evacuare, aceeași propoziție plus „ Planul rămâne un plan de demo: decizia aparține responsabilului de siguranță.” | „The log is put together from the decision register, the event log and the requests sent to people. An answer marked "simulated" came from the clock, not from a person.” (+ „ The plan stays a demo plan: the decision belongs to the safety officer.”) | |
| Tabel | coloanele „Ora”, „Pas”, „Cine”, „Ce s-a întâmplat” și, **doar dacă cel puțin o intrare are mod**, „Răspuns” | „Time”, „Step”, „Who”, „What happened”, „Answer” | fiecare rând are atributul „data-kind” cu felul intrării |

Un rând: ora „hh:mm:ss” (câmpuri UTC), felul („Observat”, „Decizie”, „Trimis”, „Confirmat”, „Refuzat sau fără răspuns”, „Ajuns la loc”, „Anunț”, „Încheiat”, „Informare”; EN „Noticed”, „Decision”, „Sent”, „Confirmed”, „Refused or no answer”, „Arrived”, „Announcement”, „Closed”, „Information”), cine, ce s-a întâmplat (text tradus în engleză din glosarul de semnale când limba e engleza), iar în coloana „Răspuns” insigna „simulat” (galbenă) sau „real” (verde) dacă intrarea are mod.

Stări: încărcare = scheletul paginii; telefon = tabelul devine liste de rânduri cu câte două linii (nume, valoare), conform componentei de tabel din [../03-design.md](../03-design.md); fără drept = 404.

## 4. Date

Entitățile comune (posturi, departamente, direcții, locuri, contracte, facturi, magazia) sunt definite în [../04-date.md](../04-date.md) și în [02 Magazia de date](02-magazie-date.md). Aici sunt câmpurile pe care modulul le citește și le scrie.

### 4.1 Firul (`thread`), colecție în magazie

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text „fir-” + număr cu 4 cifre | da | cheia | „fir-0001” |
| kind | „obiect”, „departamente” sau „directa” | da | „obiect”: despre un lucru; „departamente”: între două departamente fără obiect; „directa”: către un post sau departament fără obiect, din același departament sau fără departament | „obiect” |
| subject | text, maxim 140 | da | titlul firului | „Bar 3: reaprovizionare înainte de final” |
| object | {kind, id} sau nul | da (poate fi nul) | despre ce e firul; kind este una din „problema”, „loc”, „contract”, „factura”, „post” | {„loc”, „bar-3”} |
| department_ids | listă de id-uri de departament | da (poate fi goală) | departamentele din fir; toți membrii lor îl văd | [„dep-60”, „dep-42”] |
| post_ids | listă de id-uri de post, unice | da | posturile din fir: autorii, destinatarul direct, cei menționați | [„60a.3”, „F60”, „F42”, „42a.1”] |
| created_by_post_id | id de post | da | cine a deschis firul | „60a.3” |
| created_at | instant ISO | da | | „2026-11-26T20:40:00.000Z” |
| last_at | instant ISO | da | momentul ultimului mesaj (la început, cel al creării) | „2026-11-26T21:25:00.000Z” |
| message_count | număr întreg | da | numărul mesajelor; „n” al ultimului | 5 |
| handoff_id | id de predare sau nul | da | predarea pe care o poartă firul | „pre-0003” |
| sim_run | text | nu | rularea simulată în care s-a deschis (vezi MES-21) | |

### 4.2 Mesajul (`message`)

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | „msg-” + 4 cifre | da | cheia | „msg-0007” |
| thread_id | id de fir | da | | „fir-0002” |
| n | număr întreg de la 1 | da | numărul în fir; „citit până la n” se referă la el | 2 |
| from_post_id | id de post | da | autorul | „F60” |
| at | instant ISO | da | | „2026-11-26T20:42:00.000Z” |
| text | text simplu | da | după curățare (MES-02) | |
| mentions | listă de id-uri de post | da (poate fi goală) | posturi alese din listă; intră în fir | [„F42”] |
| to_department_id | id sau nul | da | destinatarul-departament al acestui mesaj, dacă a fost numit | „dep-42” |
| to_post_id | id sau nul | da | destinatarul-post, dacă a fost numit | nul |
| sim_run | text | nu | marca rulării simulate | |

### 4.3 Predarea (`handoff`) și pasul din istoric

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | „pre-” + 4 cifre | da | | „pre-0003” |
| kind | „predare” sau „atribuire” | da | departament către departament, respectiv post către un post | „predare” |
| thread_id | id de fir | da | firul în care se vorbește despre ea | „fir-0009” |
| subject | text, maxim 140 | da | ce se predă | „Reaprovizionare Bar 3: bere și apă” |
| detail | text (poate fi gol) | da | detaliile | „O paletă de bere și două de apă, înainte de finalul serii.” |
| object | {kind, id} sau nul | da | | {„loc”, „bar-3”} |
| from_post_id | id de post | da | expeditorul | „F60” |
| from_department_id | id sau nul | da | departamentul expeditorului | „dep-60” |
| to_department_id | id sau nul | da | departamentul primitor (la atribuire: departamentul postului) | „dep-42” |
| to_post_id | id sau nul | da | postul atribuit; nul la predare | nul |
| due | instant ISO | da | termenul, normalizat la ISO complet cu milisecunde | „2026-11-26T21:45:00.000Z” |
| status | „trimisa”, „primita”, „in_lucru”, „inchisa” sau „refuzata” | da | eticheta: „Trimisă”, „Primită”, „În lucru”, „Închisă”, „Refuzată” (EN „Sent”, „Received”, „In progress”, „Closed”, „Refused”) | „in_lucru” |
| refuse_reason | text sau nul | da | motivul refuzului | nul |
| created_at | instant ISO | da | | |
| updated_at | instant ISO | da | momentul ultimului pas | |
| history | listă de pași | da | cel puțin primul pas „trimisa” | |

Un pas din istoric: status; at (instant ISO); by_post_id (cine a făcut pasul); reason (doar la refuz); stand_in (adevărat, doar când a răspuns organizatorul în numele postului celui mai înalt al unui departament fără șef).

Predarea este „deschisă” cât starea e „trimisa”, „primita” sau „in_lucru”.

### 4.4 Evidența citirii (`message_seen`)

O înregistrare pe cititor: **key** (text) și **threads** (dicționar id de fir către numărul „citit până la n”). Cheia este: „post:<id post>” pentru o sesiune legată de un post; „all” pentru proprietar și organizator (fără cutie); „department:<id>” sau „post:<id>” pentru o cutie deschisă de organizator (de aceea citirea unei cutii este separată de a sesiunii lui). Fără înregistrare, valoarea este 0.

### 4.5 Contoare în magazie

| Cheie | Sens |
|---|---|
| thread_seq, message_seq, handoff_seq | ultimul număr dat (pentru „fir-NNNN”, „msg-NNNN”, „pre-NNNN”) |
| mesaje_stamp | crește cu 1 la orice schimbare ce trebuie să se vadă (mesaj nou, predare care se mișcă, retragerea unei rulări simulate); ecranele o citesc cu sondajul lor și își reîncarcă listele când se schimbă |
| mesaje_seed_version | 1 după ce datele demo ale mesageriei au fost scrise (4.8) |
| journal_seq | numărul ultimei linii de jurnal scrise |
| journal_gen, journal_archived | descriu arhiva jurnalului (4.6); nu sunt stare de demo: nu apar în previzualizarea readucerii la zero și nu intră în copiile de siguranță |

### 4.6 Jurnalul de evenimente (`journal_event`) și arhiva

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | identificator unic generat | da | | |
| seq | număr întreg, +1 la fiecare linie | da | ordinea scrierii; un jurnal salvat înainte să existe câmpul folosește locul liniei (index plus 1) | 395 |
| at | instant ISO | da | momentul dat de ceasul aplicației la scriere | „2026-11-26T12:00:00.000Z” |
| type | text „zonă.fel” | da | felul liniei | „mesaje.message_sent” |
| actor | id de post sau etichetă sau nul | da | cine | „F47” |
| subject | text | da | despre ce, „fel:id” | „thread:fir-0001” |
| data | dicționar înghețat | da | detalii (vezi 4.7) | |
| synthetic | adevărat/fals | da | datele de demo scriu „adevărat” | adevărat |
| run | text | nu | rularea simulată căreia îi aparține linia (doar pentru felurile din MES-38) | |

O linie scrisă este înghețată (nu se poate modifica) împreună cu `data`. Magazia ține jurnalul ca listă în ordinea scrierii.

**Arhiva** este un tabel doar-adăugare, denumit `scena_journal`, cu coloanele: store_row (rândul magaziei de care ține: „main”, „stage” sau „jury”, vezi SCENA_STORE_ROW), gen (generația, număr întreg mare), seq (numărul liniei), id, event (linia întreagă), archived_at (momentul arhivării, implicit acum). Cheia primară este (store_row, gen, id); există un index pe (store_row, gen, seq, id). Securitatea pe rând este activă; singurele drepturi sunt citire și adăugare (niciun update, niciun delete, pentru nimeni). Accesul este cel al magaziei: cheia de serviciu, sau cheia anonimă plus antetul secret `x-scena-key`. Un fișier de pregătire a tabelului trebuie să poată fi rulat de oricâte ori fără efect (idempotent). Generația 0 e rezervată pentru o copie opțională, o singură dată, a jurnalului existent, pe care aplicația nu o citește niciodată.

### 4.7 Forma liniilor scrise de mesagerie

| type | actor | subject | data |
|---|---|---|---|
| mesaje.message_sent | postul autor | „thread:<id fir>” | thread_id, message_id, to_department_id, to_post_id, mentions (numărul mențiunilor, nu lista). **Textul mesajului nu intră niciodată în jurnal.** |
| mesaje.handoff_created | postul expeditor | „handoff:<id>” | handoff_id, kind, thread_id, to_department_id, to_post_id |
| mesaje.handoff_status | postul care a făcut pasul | „handoff:<id>” | handoff_id, from (starea veche), to (starea nouă), reason (doar la refuz), stand_in (adevărat doar când a răspuns organizatorul în locul unui șef lipsă) |

Toate au synthetic adevărat. La crearea unei predări se scriu, în ordine, o linie `mesaje.message_sent` (mesajul de deschidere) și `mesaje.handoff_created`. La un pas se scriu, în ordine, `mesaje.message_sent` (linia de stare din fir) și `mesaje.handoff_status`. Sarcinile din Studio ([29 Studio pentru artiști](29-studio-artisti.md)) scriu aceleași tipuri de linii pentru atribuirile lor.

### 4.8 Datele demo exacte

Datele de pornire ale mesageriei se scriu o singură dată, după ce structura (posturile, departamentele) există. Ele depind de structura și de facturile din [12 Oameni și acces](12-oameni.md), [13 Departamente și arborele echipei](13-departamente-echipa.md) și [16 Facturi, bugete, stoc și salarizare](16-facturi-bugete-stoc-salarizare.md). Ziua de referință este **2026-11-26** (joi); toate orele de mai jos sunt UTC. Testele rulează cu „acum” = 2026-11-26 12:00 UTC.

Regula de scriere: dacă magazia nu are posturi, sau `mesaje_seed_version` este deja cel puțin 1, nu se scrie nimic. Altfel se golesc firele, mesajele și predările existente și se scriu cele de mai jos; apoi `thread_seq` = 23, `message_seq` = 63, `handoff_seq` = 15, `mesaje_seed_version` = 1. Nu se scriu linii de jurnal (și nici `mesaje_stamp` nu se mișcă). Rezultat obligatoriu: **23 de fire, 63 de mesaje, 15 predări**; nicio evidență de citire (toate mesajele sunt necitite pentru toți). Un post al unei povești se alege ca primul post, în ordinea naturală a id-urilor, al departamentului `dep-<nr>`, cu nivelul cerut (șef = șef de departament, echipă = șef de echipă, exec = execuție) și, când e dat, la locul dat; dacă o poveste nu își găsește postul, ea se omite.

**Posturile folosite** (id | titlu | titular | departament | nivel | loc):

| id | Titlu | Titular | Departament | Nivel | Loc |
|---|---|---|---|---|---|
| F47 | Crowd Safety Manager | Ecaterina Țârâitoru | dep-47 Crowd management | șef departament | central |
| 47a.1 | Șef sector public | Rareș Fâlfâitoru | dep-47 | șef echipă | sector-1 |
| 47a.2 | Șef sector public | Vlad Nălucescu | dep-47 | șef echipă | sector-2 |
| F46 | Manager securitate | Emanuel Hățișanu | dep-46 Securitate și pază | șef departament | central |
| 46a.1 | Șef dispozitiv pază | Viorica Perișor | dep-46 | șef echipă | central |
| F60 | Bar Operations Director | Viorica Umbrelaru | dep-60 Baruri și băuturi | șef departament | central |
| 60a.3 | Șef de bar | Vlad Șoptescu | dep-60 | șef echipă | bar-3 |
| F42 | Freight Manager | Vlad Moțăitoru | dep-42 Logistică marfă | șef departament | central |
| 42a.1 | Coordonator expediții | Maria Umbrelaru | dep-42 | șef echipă | central |
| F13 | Director financiar | Larisa Scânteieru | dep-13 Finanțe și controlling | șef departament | central |
| 13a.1 | Controller principal | Cosmin Hățișanu | dep-13 | șef echipă | central |
| F14 | Trezorier-șef | Silviu Jucăușescu | dep-14 Trezorerie și plăți | șef departament | central |
| F64 | Manager facilități sanitare | Cosmin Fâlfâitoru | dep-64 Toalete și dușuri | șef departament | central |
| 64a.3 | Șef bloc sanitar | Paula Tărâmescu | dep-64 | șef echipă | bloc-sanitar-3 |
| F63 | Manager curățenie | Matei Șoptescu | dep-63 Curățenie | șef departament | central |
| F54 | Gate Operations Manager | Petru Nostimescu | dep-54 Operațiuni porți | șef departament | central |
| 54a.2 | Șef poartă | Tudor Scânteieru | dep-54 | șef echipă | poarta-2 |
| F52 | Ticketing Manager | Cosmin Vântureanu | dep-52 Ticketing și box office | șef departament | central |
| F49 | Director medical | Anamaria Gogoșaru | dep-49 Medical | șef departament | central |
| F5 | Manager Event Control | Maria Hățișanu | dep-05 Event Control | șef departament | central |
| F29 | Manager producție scene | Silviu Nălucescu | dep-29 Producție de scenă | șef departament | central |
| F61 | Food Court Manager | Ilinca Izvoraș | dep-61 Food Court | șef departament | central |

Postul „Manager Event Control” (F5) este cel în numele căruia scriu proprietarul și organizatorul.

#### 4.8.1 Cele șase povești de conversație (fire 1 până la 6)

Fiecare fir are `kind` „obiect”; `post_ids` și `department_ids` se calculează din expeditori, destinatari și mențiuni (ordinea în care apar mai jos). Primul mesaj poartă `to_department_id` al departamentului-destinatar; celelalte nu au destinatar.

**fir-0001**, subiect „Sectorul din fața scenei mari: cine acoperă bariera”; obiect: problema „sector_aglomerat:sector-1”; departamente [dep-47, dep-46]; posturi [F47, F46, 47a.1, 46a.1]; început 21:50.

| Mesaj | Ora | Autor | Text |
|---|---|---|---|
| msg-0001 | 21:50 | F47 | „Sectorul din fața scenei mari urcă repede și trece de 85% în câteva minute. Aveți oameni liberi pentru bariera din față?” (către dep-46) |
| msg-0002 | 21:53 | F46 | „Avem patru agenți de perimetru liberi. Îi trimit la bariera din față, plus doi la coridorul de evacuare.” |
| msg-0003 | 21:55 | 47a.1 | „Din sector se vede că lumea se strânge dinspre intrarea din Sector 2. Ar ajuta un om acolo.” mențiune: 46a.1 |
| msg-0004 | 21:58 | 46a.1 | „Am trimis un agent la intrarea din Sector 2. Ceilalți patru sunt la bariera din față.” |
| msg-0005 | 22:05 | F46 | „Rămân acolo până dați voi semnalul. Predarea de mai jos rămâne scrisă ca să știm cine ce a preluat.” |

**fir-0002**, subiect „Bar 3: reaprovizionare înainte de final”; obiect: locul „bar-3”; departamente [dep-60, dep-42]; posturi [60a.3, F60, F42, 42a.1]; început 20:40.

| Mesaj | Ora | Autor | Text |
|---|---|---|---|
| msg-0006 | 20:40 | 60a.3 | „La Bar 3 mai avem bere pentru cam o oră, apa e aproape gata. Cu aglomerația asta nu ajungem până la final.” (către dep-42) |
| msg-0007 | 20:42 | F60 | „Am cerut reaprovizionare. Ne spuneți când poate pleca o livrare spre Bar 3?” mențiune: F42 |
| msg-0008 | 20:46 | F42 | „Avem o paletă de bere și două de apă pregătite. Poarta 2 e liberă, deci ajung în jumătate de oră.” |
| msg-0009 | 21:20 | 42a.1 | „Livrarea a plecat. Șoferul ajunge pe la 21:25.” |
| msg-0010 | 21:25 | 60a.3 | „Am primit marfa. Stocul urcă, mulțumim.” |

**fir-0003**, subiect „Bugetul Crowd management a trecut peste alocare”; obiect: problema „buget_depasit:dep-47”; departamente [dep-13, dep-47]; posturi [F13, F47, 13a.1]; început 10:15.

| Mesaj | Ora | Autor | Text |
|---|---|---|---|
| msg-0011 | 10:15 | F13 | „Contractele active ale departamentului Crowd management depășesc bugetul alocat. Sumele sunt de demo, dar ordinul de mărime contează.” (către dep-47) |
| msg-0012 | 10:27 | F47 | „Știm. Contractul de stewarzi a crescut după ce am adăugat sectoarele. Pregătesc o justificare.” |
| msg-0013 | 10:35 | 13a.1 | „Controllerul poate propune o realocare din bugetul de rezervă. Aveți nevoie de aprobarea Financiar.” |
| msg-0014 | 10:50 | F47 | „Trimit justificarea până la prânz. Predarea e mai jos.” |

**fir-0004**, subiect „Bloc sanitar indisponibil: curățenie și service”; obiect: locul „bloc-sanitar-3”; departamente [dep-64, dep-63]; posturi [64a.3, F64, F63]; început 19:05.

| Mesaj | Ora | Autor | Text |
|---|---|---|---|
| msg-0015 | 19:05 | 64a.3 | „Blocul sanitar 3 s-a oprit, nu mai merge apa. Lumea a început să se aglomereze la Blocul 2.” (către dep-63) |
| msg-0016 | 19:08 | F64 | „Chem service-ul. Pentru coada de la Blocul 2 am nevoie de curățenie mai deasă acolo.” |
| msg-0017 | 19:11 | F63 | „Trimit o echipă la Blocul 2 și una să ajute la Blocul 3 după reparație.” |
| msg-0018 | 20:00 | 64a.3 | „Service-ul a pornit apa. Blocul 3 e din nou în funcțiune.” |

**fir-0005**, subiect „Coada de la Poarta 2 și cotele de bilete”; obiect: locul „poarta-2”; departamente [dep-54, dep-52]; posturi [54a.2, F54, F52]; început 17:30.

| Mesaj | Ora | Autor | Text |
|---|---|---|---|
| msg-0019 | 17:30 | 54a.2 | „La Poarta 2 se adună oameni cu bilete de o zi pe care scannerul nu le recunoaște la prima citire.” (către dep-52) |
| msg-0020 | 17:34 | F54 | „Putem verifica din partea voastră dacă e o problemă de cote sau doar de citire?” |
| msg-0021 | 17:41 | F52 | „Cotele sunt în regulă. Se pare că biletele tipărite acasă se citesc greu. Recomandăm să le scanați de pe telefon.” |
| msg-0022 | 17:44 | 54a.2 | „Am pus un agent să ajute lumea să afișeze codul pe telefon. Coada scade.” |

**fir-0006**, subiect „Punctul medical din Sector 2: acces pentru ambulanță”; obiect: locul „sector-2”; departamente [dep-47, dep-49]; posturi [47a.2, F49]; început 22:10.

| Mesaj | Ora | Autor | Text |
|---|---|---|---|
| msg-0023 | 22:10 | 47a.2 | „Culoarul spre punctul medical din Sector 2 s-a îngustat. Dacă e nevoie de ambulanță, trecerea e greu de ținut liberă.” (către dep-49) |
| msg-0024 | 22:13 | F49 | „Ne trebuie un culoar de trei metri liber, cu doi stewarzi la capete. Putem conta pe asta?” |
| msg-0025 | 22:15 | 47a.2 | „Da, pun doi stewarzi acolo acum și îi las până la sfârșit.” |

#### 4.8.2 Cele cincisprezece predări (fire 7 până la 21, predări pre-0001 până pre-0015)

Fiecare predare are un fir al ei (în ordine, fir-0007 până fir-0021), cu `handoff_id` setat, subiectul firului = subiectul predării, obiectul = obiectul predării. Primul mesaj al firului are autorul expeditorului, ora de început și textul: „Predare către <numele departamentului sau titlul postului primitor>: <subiect>. Termen: <aaaa-ll-zz hh:mm>.” urmat, pe rând nou, de detaliu (termenul este data ISO a termenului cu T înlocuit prin spațiu, tăiată la minut). Fiecare pas din cale adaugă în fir un mesaj „<Stare>: <subiect>.” scris de cel care a făcut pasul (șeful departamentului primitor, sau postul atribuit); la refuz se adaugă „ Motiv: <motiv>”. Termenul = început plus numărul de ore din coloana „termen”.

| Predare | Fir | Tip | De la | Către | Subiect | Detaliu | Obiect | Început | Termen (ore) | Calea (pas, minute după început) | Stare finală |
|---|---|---|---|---|---|---|---|---|---|---|---|
| pre-0001 | fir-0007 | predare | F47 | dep-46 (F46) | Doi agenți la intrarea din Sector 2 | Pentru ca fluxul să nu se strângă la intrare în timpul setului de seară. | problema sector_aglomerat:sector-1 | 21:58 | 1 | primită +3, închisă +40 | Închisă |
| pre-0002 | fir-0008 | predare | F46 | dep-47 | Raport despre fluxul de la bariera din față | Un rezumat scurt cu orele la care s-a aglomerat și când a fost nevoie de agenți în plus. | problema sector_aglomerat:sector-1 | 22:30 | 5 | nicio cale | Trimisă |
| pre-0003 | fir-0009 | predare | F60 | dep-42 (F42) | Reaprovizionare Bar 3: bere și apă | O paletă de bere și două de apă, înainte de finalul serii. | locul bar-3 | 20:45 | 1 | primită +5, în lucru +8 | În lucru |
| pre-0004 | fir-0010 | predare | F42 | dep-60 | Confirmați ora de primire pentru livrarea de mâine | Ca să programăm șoferul fără să blocăm accesul clienților. | fără | 23:05 | 18 | nicio cale | Trimisă |
| pre-0005 | fir-0011 | predare | F60 | dep-63 (F63) | Curățenie la zona barurilor, tura de noapte | Gunoiul se strânge repede în jurul Barurilor 1 până la 4. | fără | 23:20 | 3 | primită +10 | Primită |
| pre-0006 | fir-0012 | atribuire | F64 | postul 64a.3 | Repornește apa la Blocul sanitar 3 împreună cu service-ul | Rămâi la fața locului până se verifică presiunea. | locul bloc-sanitar-3 | 19:10 | 2 | primită +4, închisă +55 | Închisă |
| pre-0007 | fir-0013 | predare | F63 | dep-64 (F64) | Consumabile sanitare pentru Blocul 2 | Hârtie și săpun, pentru coada mai mare de la Blocul 2. | locul bloc-sanitar-2 | 19:25 | 2 | primită +6 | Primită |
| pre-0008 | fir-0014 | predare | F54 | dep-52 (F52) | Lista biletelor cu probleme de citire la Poarta 2 | Cu seriile, ca să le putem verifica la sursă. | locul poarta-2 | 17:40 | 4 | refuzată +12, motiv „Nu ținem lista seriilor în sistemul de bilete. Cereți-o din scannerul porții, noi nu o avem.” | Refuzată |
| pre-0009 | fir-0015 | predare | F52 | dep-54 (F54) | Mutați un agent de ajutor la scanarea de pe telefon | La Poarta 2, între 17:30 și 19:00. | locul poarta-2 | 17:50 | 1 | primită +4, închisă +70 | Închisă |
| pre-0010 | fir-0016 | predare | F5 | dep-29 (F29) | Pregătiți Scena 3 pentru actul mutat | Doar dacă întârzierea de pe Scena 2 depășește 40 de minute. | locul scena-2 | 18:30 | 1 | primită +8 | Primită |
| pre-0011 | fir-0017 | predare | F49 | dep-47 (F47) | Doi stewarzi la capetele culoarului medical | Culoar de trei metri liber spre punctul medical din Sector 2. | locul sector-2 | 22:15 | 1 | primită +2, în lucru +4 | În lucru |
| pre-0012 | fir-0018 | predare | F13 | dep-47 (F47) | Justificarea depășirii de buget | Un paragraf cu motivul și ce anume a crescut, ca să o putem aproba. | problema buget_depasit:dep-47 | 10:30 | 6 | primită +15 | Primită |
| pre-0013 | fir-0019 | predare | F14 | dep-60 | Aprobați factura restantă a furnizorului de băuturi | Prima aprobare e a șefului departamentului. Fără ea Financiar nu poate plăti. | problema factura_restanta:dep-60 | 09:40 | 4 | nicio cale | Trimisă |
| pre-0014 | fir-0020 | predare | F14 | dep-63 (F63) | Confirmați prestația din factura de curățenie | Lipsește confirmarea că echipele au lucrat în zilele facturate. | problema factura_restanta:dep-63 | 09:55 | 4 | primită +20 | Primită |
| pre-0015 | fir-0021 | predare | F61 | dep-14 (F14) | Încasarea concesiunii de la standurile 1 până la 5 | Trezoreria să confirme când intră taxa fixă, ca să putem închide dosarul. | problema factura_restanta:dep-61 | 11:10 | 8 | refuzată +25, motiv „Încasările de concesiune se confirmă de Facturare și încasări, nu de Trezorerie. Trimiteți către ei.” | Refuzată |

Ora fiecărui pas = început plus minutele; autorul pasului este șeful departamentului primitor (cum e numit în paranteză), sau, la pre-0006, postul 64a.3. Istoricul fiecărei predări începe cu „trimisa” la ora de început, de către expeditor. `updated_at` = ora ultimului pas (sau începutul, dacă nu există pași). Exemplu complet pentru pre-0001: istoric trimisa 21:58 de F47, primita 22:01 de F46, inchisa 22:38 de F46; termen 22:58. Mesajul de deschidere al lui fir-0007: „Predare către Securitate și pază: Doi agenți la intrarea din Sector 2. Termen: 2026-11-26 22:58.” pe prima linie, apoi „Pentru ca fluxul să nu se strângă la intrare în timpul setului de seară.” pe a doua. Mesajele de pas: „Primită: Doi agenți la intrarea din Sector 2.” (22:01, F46) și „Închisă: Doi agenți la intrarea din Sector 2.” (22:38, F46).

Cele închise sunt pre-0001, 0006 și 0009; cele refuzate pre-0008 și 0015; deci sunt **10 predări deschise** (Trimisă, Primită sau În lucru; testul cere cel puțin 8). Toate cele cinci stări apar cel puțin o dată. La pre-0006 (atribuire) departamentul primitor este dep-64, al postului atribuit.

#### 4.8.3 Două fire despre facturi restante (fire 22 și 23)

Se aleg, din facturile cu starea „restantă” la 2026-11-26 12:00 UTC, în ordinea listei de facturi, primele două **din departamente diferite**; pentru fiecare, firul se deschide între Trezorerie (F14) și șeful departamentului facturii, numai dacă acest șef există și nu e chiar F14. Obiectul firului este factura. Datele demo ale lui [16 Facturi, bugete, stoc și salarizare](16-facturi-bugete-stoc-salarizare.md) dau:

| Fir | Subiect | Obiect | Departamente | Posturi | Început (11 plus numărul de ordine al firului din serie) |
|---|---|---|---|---|---|
| fir-0022 | „Factura DEMO-0069 a Băuturi Demo Eta SRL, restantă” | factura fct-0069 | dep-14, dep-60 | F14, F60 | 12:00 |
| fir-0023 | „Factura DEMO-0026 a Scena Demo Trei SRL, restantă” | factura fct-0026 | dep-14, dep-29 | F14, F29 | 13:00 |

Mesajele (primul către departamentul facturii): F14 la început: „Factura <număr> a <firma> e restantă de <zile> de zile. Nu o putem plăti până nu are prima aprobare din partea departamentului.” (zile = 32 pentru DEMO-0069, 30 pentru DEMO-0026); șeful departamentului la +18 minute: „Verific cu cine a recepționat prestația și revin cu aprobarea. Valorile sunt de demo, dar fluxul e cel real.”; F14 la +25 minute: „Bine. După prima aprobare o putem plăti în aceeași zi, dacă a doua aprobare e dată.” (msg-0058 până msg-0063).

Dacă facturile nu există în datele lui modul 16, cele două fire se omit și numărătoarea scade la 21 de fire și 57 de mesaje; testul acceptă 45 până la 70 de mesaje și cel mult 40 de fire.

### 4.9 Forma răspunsurilor pentru ecran (vederi calculate, nu se păstrează)

| Vedere | Câmpuri |
|---|---|
| Rând de fir | id, kind, subject, object_label (sau nul), with (participanții, vezi 3.2), last_at, preview (ultimul mesaj, spații multiple făcute unul, primele 120 de caractere), count, unread, handoff_status (eticheta stării sau nul) |
| Mesaj afișat | id, n, at, from (post_id, title, holder, department), text, mentions (lista de „cine”), unread, mine |
| „Cine” | post_id, title, holder, department (numele departamentului postului, sau al direcției dacă nu are departament; dacă postul nu există: titlul = id-ul, restul gol) |
| Detaliul unui fir | thread (rândul de mai sus), messages, handoff (rândul predării sau nul), mentionable (candidații la mențiune), act_as („cine” al postului de scris sau nul) |
| Rând de predare | id, kind, thread_id, subject, detail, status, status_label, due, from („cine”), to (titlul postului sau numele departamentului), to_post („cine” sau nul), object_label, refuse_reason, direction („incoming”, „outgoing” sau „all”), steps (pașii permiși acum), act_as (postul în numele căruia se fac) |
| Vederea de mesagerie din sondajul Event Control | unread (necitite peste tot ce citește sesiunea), threads (numărul firelor vizibile), stamp (mesaje_stamp), act_as, handoffs (predările deschise ale sesiunii) |
| Candidat la mențiune | post_id, title, holder, department |
| Destinatar | id, name = „<cod> · <nume departament>” |

Etichetele de obiect: „problema” → „Problemă: <felul cu liniuțe jos înlocuite prin spații>, <numele locului sau al departamentului sau id>” (id-ul problemei are forma „felul:id”; exemplu „Problemă: sector aglomerat, Sector 1”); „loc” → „Loc: <nume afișat sau id>”; „post” → „Post: <titlu sau id>”; „contract” → „Contract: <obiectul contractului sau id>”; „factura” → „Factură: DEMO-<id fără prefixul „fct-”>”.

### 4.10 Forma intrărilor jurnalului de incident și a exportului

Intrarea (rând din cronologie): at, kind (una din nouă valori, 3.8), kind_label, who, text, mode („real”, „simulat” sau nul). Incidentul: key, title, place, kind, severity (1, 2 sau 3), opened_at, closed_at (sau nul), minutes (de la prima observare la închidere sau la acum), exercise, entries, note. Rândul listei: key, title, place, severity, opened_at, closed_at, acted, exercise. Cheia este cea a problemei din Event Control (de exemplu „sector_aglomerat:sector-1”) sau „evacuare:<id>”.

Exportul CSV are antetul „Incident;Ora;Pas;Cine;Ce s-a întâmplat;Răspuns”; câte un rând pe intrare: titlul incidentului, momentul `at` complet (ISO), eticheta felului, cine, textul, și „simulat”, „real” sau gol.

## 5. Reguli

### 5.1 Reguli numerotate

**MES-01.** **Text simplu, fără interpretare.** Un mesaj se păstrează și se afișează numai ca text: nicio etichetă, niciun markdown, nicio adresă nu devine ceva. O etichetă de script sau o imagine scrisă în mesaj rămâne caractere vizibile, scăpate; o adresă rămâne text. Rândurile noi se păstrează. Afișarea mesajelor se face într-un singur loc (componenta de text de mesaj).

**MES-02.** **Curățarea textului.** Textul trebuie să fie șir. Se transformă sfârșiturile de rând de tip Windows sau Mac vechi în rând nou, se elimină caracterele de control (codurile 0 până la 8, 11, 12, 14 până la 31 și 127; rândul nou și tabulatorul rămân), se taie spațiile de la capete. Gol după curățare: eroare `EMPTY_TEXT` „Mesajul e gol.”; neșir: `BAD_TEXT` „Mesajul trebuie să fie text.”. Exemplu: „una”, un caracter de control, un spațiu, un alt caracter de control, „doua”, un sfârșit de rând Windows, „trei” devine „una doua”, rând nou, „trei”.

**MES-03.** **Limita de 2000 de caractere.** După curățare, exact 2000 se acceptă, 2001 se refuză cu `TEXT_TOO_LONG` „Mesajul are peste 2000 de caractere.”. Aceeași limită se aplică detaliului unei predări și motivului unui refuz.

**MES-04.** **Mențiuni alese din listă.** O mențiune este id-ul unui post existent. Duplicatele se elimină (două ori același post = o mențiune). Cel mult 10: peste 10, `TOO_MANY_MENTIONS` „Cel mult 10 mențiuni într-un mesaj.”. Un id care nu există: `POST_NOT_FOUND` „Postul <id> nu există.”. Un nume tastat în text (de exemplu „@Nume (id)”) nu leagă pe nimeni: mențiunea rămâne goală și postul nu intră în fir. Postul menționat intră în `post_ids` și deci vede firul.

**MES-05.** **Lista de candidați la mențiune.** Posturile din fir, plus șefii de departament și șefii de echipă ai departamentelor din fir și ai departamentului postului de scris; fără postul de scris; ordonate după numele departamentului (comparație românească), apoi titlu; cel mult 80. Pentru un fir nou (fără fir): numai șefii departamentului postului de scris. Un fir pe care sesiunea nu îl vede dă listă goală.

**MES-06.** **Cine scrie.** Sesiunea scrie numai în numele postului ei: `from_post_id` diferit de postul sesiunii dă `NOT_ENTITLED` „Scrii doar în numele postului tău.”. Proprietarul și organizatorul pot numi orice post existent (din interfață scriu ca „Manager Event Control”, sau, dacă lipsește, „Director general”; fără niciunul, nu au post de scris și interfața arată „Nu ai un post în numele căruia să scrii.”). Fără sesiune: `NOT_ENTITLED` „Nu ești autentificat.”. Post inexistent: `POST_NOT_FOUND` „Postul <id> nu există.”.

**MES-07.** **Un fir nou are un destinatar.** Trebuie dat un departament sau un post (sau ambele); altfel `NO_RECIPIENT` „Spune cui scrii: un departament sau un post.”. Un departament inexistent: `DEPARTMENT_NOT_FOUND` „Departamentul <id> nu există.”; un post inexistent: `POST_NOT_FOUND`.

**MES-08.** **Obiectul firului și dreptul de a-l atașa.** Obiectul este opțional. Dacă e dat, `kind` trebuie să fie unul din cinci și `id` nevid (altfel `BAD_OBJECT` „Obiectul firului nu e valid.”). Sesiunea trebuie să poată deschide singură obiectul: problema (aceeași regulă ca paginile Event Control, vezi [08 Event Control](08-event-control.md)), locul (există și intră în domeniul sesiunii), postul (există și intră în domeniul sesiunii), contractul (există și departamentul lui e unul la care sesiunea are drept în conturi), factura (se verifică prin contractul ei). Altfel `NOT_ENTITLED` „Nu poți scrie despre un lucru pe care nu îl vezi.”. Proprietarul și organizatorul pot atașa orice obiect existent (în sensul regulilor de mai sus).

**MES-09.** **Tipul, participanții și subiectul unui fir nou.** Tipul: „obiect” dacă are obiect; altfel „departamente” dacă are departament destinatar și postul expeditor are un departament diferit de al destinatarului; altfel „directa”. `department_ids` = departamentul expeditorului (numai dacă există destinatar-departament și expeditorul are departament), apoi departamentul destinatar, fără dubluri. `post_ids` = expeditorul și, dacă există, postul destinatar. Subiectul = textul dat, tăiat la capete și la 140 de caractere; dacă e gol: eticheta obiectului, dacă există obiect, altfel „Mesaj către <titlul postului sau numele departamentului destinatar>”. Un fir nou începe cu `message_count` 0, `last_at` = `created_at` = acum și `handoff_id` nul sau al predării.

**MES-10.** **Scrierea unui mesaj.** n = `message_count` plus 1; id = „msg-” cu numărătorul `message_seq`; firul își actualizează `message_count`, `last_at` = momentul mesajului, `post_ids` (se adaugă autorul, mențiunile, postul destinatar, fără dubluri) și `department_ids` (se adaugă departamentul destinatar); se mărește `mesaje_stamp`; se scrie linia „mesaje.message_sent” (4.7). Un răspuns într-un fir existent poate numi încă un departament sau post destinatar, care se adaugă firului (și firul devine vizibil lor); numele inexistente se refuză ca la MES-07. Proprietarul și organizatorul pot răspunde în orice fir. Un post răspunde numai într-un fir pe care îl vede; altfel `THREAD_NOT_FOUND` „Firul nu există.”, la fel pentru „nu există” și „nu e al tău”.

**MES-11.** **Ordinea verificărilor la trimitere.** Cel mult în această ordine, la prima eroare se oprește: postul expeditor (MES-06), textul (MES-02, MES-03), mențiunile (MES-04), apoi, pentru un răspuns: firul vizibil, departamentul și postul destinatar existente; pentru un fir nou: destinatarul (MES-07), obiectul (MES-08). Nimic nu se scrie la o eroare.

**MES-12.** **Id-uri.** `fir-`, `msg-`, `pre-` urmate de numărătorul respectiv cu cel puțin 4 cifre (zero-uri în față), de la 0001, fără goluri la o secvență liniștită; sunt unice și nu se refolosesc.

**MES-13.** **Cine vede un fir.** Proprietarul și organizatorul văd toate firele; fără sesiune nu se vede nimic. Un post vede firul dacă: postul lui e în `post_ids`; sau departamentul lui e în `department_ids`; sau firul are un departament din cele pe care sesiunea le deține întregi (șeful unui departament, directorul unei direcții). Aceeași regulă se aplică în domeniu, în pagini, în rezolvatori și în matricea de acces (nu se decide de două ori în feluri diferite). Un post nu vede firele în care nu e implicat nici el, nici departamentul lui.

**MES-14.** **Cutiile.** O cutie este „tot ce ține de un departament” sau „tot ce ține de un post”: un fir e în cutia unui departament dacă acesta e în `department_ids`, în cutia unui post dacă postul e în `post_ids`. Proprietarul și organizatorul deschid cutia oricărui departament sau post existent. Un post deschide cutia lui și pe cea a departamentului lui sau a departamentelor pe care le deține întregi; alta: `NOT_ENTITLED` „Cutia asta nu e a ta.”. Lista unei cutii conține numai firele pe care sesiunea le vede și care sunt în cutie.

**MES-15.** **Citirea este explicită.** Evidența „citit până la n” se scrie numai (a) când cineva deschide un fir (marcare citit până la ultimul mesaj, doar pentru acel cititor), (b) când apasă „Marchează citit” sau „Toate citite”, (c) la trimiterea unui mesaj din ecran (firul se marchează citit). Nicio interogare periodică, nicio listare, nicio deschidere de pagină nu scrie nimic. Marcarea unui fir deja citit nu scrie nimic. Marcarea unui fir pe care sesiunea nu îl vede: `THREAD_NOT_FOUND`, fără nicio scriere.

**MES-16.** **Necitite.** Pentru un cititor și un fir, necitite = mesajele cu n mai mare decât „citit până la” și al căror autor nu este postul cititorului (proprietarul și organizatorul nu au post, deci numără toate). Totalul sesiunii = suma peste firele pe care le vede (sau peste cele dintr-o cutie). Cheia cititorului: „post:<id>” pentru post, „all” pentru proprietar și organizator, „<fel>:<id>” pentru o cutie. Citirea unei cutii nu o schimbă pe a sesiunii și invers. Un mesaj propriu nu este niciodată necitit pentru autor; un răspuns al altuia este necitit pentru autor până deschide firul.

**MES-17.** **„Toate citite”.** Marchează, într-o singură scriere, toate firele vizibile (sau ale cutiei) la `message_count`; dacă nimic nu era necitit, nu scrie nimic. Răspunde cu numărul de fire schimbate. Fără sesiune: `NOT_ENTITLED` „Nu ești autentificat.”.

**MES-18.** **„Ștampila”.** `mesaje_stamp` crește la orice mesaj scris, la orice predare creată sau mutată și la retragerea unei rulări simulate; ecranele o primesc prin sondajul pe care îl fac oricum (Event Control) și își reîncarcă listele când diferă de ultima văzută. Vederea de mesagerie din sondaj este numai citire.

**MES-19.** **Jurnalul nu păstrează textul.** Liniile „mesaje.*” conțin identificatori și numere, niciodată textul mesajului, detaliul predării sau subiectul (motivul unui refuz intră numai în `mesaje.handoff_status`).

**MES-20.** **Marca rulării simulate.** Un fir sau un mesaj scris cât timp rulează simularea pregătită („Seara grea”) poartă `sim_run` = identificatorul rulării. Liniile de jurnal cu tipul începând cu „control.”, „decision.”, „task.”, „mesaje.”, „teren.”, „qm.” sau exact „financiar.restock” primesc `run` = rularea în curs; liniile altor tipuri (de exemplu o comandă plătită de un cumpărător real în timpul unei repetiții) nu primesc nimic și rămân în toate numărătorile.

**MES-21.** **La oprirea unei rulări simulate** (vezi [37 Regie și scenarii demo](37-regie-scenarii.md)): mesajele cu `sim_run` = rularea se șterg; firele deschise în rulare se șterg; un fir mai vechi decât rularea își recalculează `message_count` (n al ultimului mesaj rămas, sau 0) și `last_at` (momentul acelui mesaj sau `created_at`); evidența de citire a fiecărui cititor se taie: firele șterse dispar, iar numărul „citit până la” nu depășește noul `message_count`; se mărește `mesaje_stamp`. Liniile de jurnal nu se șterg niciodată.

**MES-22.** **Tipuri de predare.** „Predare” = de la un post la un alt departament (`to_department_id`, fără `to_post_id`). „Atribuire” = de la un post la un singur post (`to_post_id` setat, `to_department_id` = departamentul acelui post). La atribuire, numai acel post confirmă; la predare, o confirmă șeful departamentului primitor.

**MES-23.** **Crearea unei predări: verificări, în ordine.** (1) postul expeditor (MES-06); (2) subiectul tăiat la capete nevid (`EMPTY_SUBJECT` „Spune ce se predă.”) și de cel mult 140 de caractere (`SUBJECT_TOO_LONG` „Titlul are peste 140 de caractere.”); (3) termenul: șir care se poate citi ca dată (`BAD_DUE` „Termenul nu e o dată validă.”); un termen în trecut se acceptă; (4) detaliul, dacă nu e gol: curățat și cel mult 2000 (MES-02, MES-03); (5) obiectul, dacă e dat, cu `kind` valid (`BAD_OBJECT` „Obiectul nu e valid.”). Apoi, pentru predare: departament dat și existent (`DEPARTMENT_NOT_FOUND` „Alege departamentul care primește.”), diferit de al expeditorului (`SAME_DEPARTMENT` „Predarea merge către alt departament; în același departament folosește atribuirea către un post.”). Pentru atribuire: postul țintă există (`POST_NOT_FOUND`), nu e expeditorul (`SELF_ASSIGN` „Nu îți poți atribui singur o sarcină.”). Apoi se aplică regulile firului nou (MES-07 până MES-09, inclusiv dreptul de a atașa obiectul).

**MES-24.** **Ce scrie crearea.** Se creează firul predării (subiectul = subiectul predării, `handoff_id` setat), se scrie mesajul de deschidere (autor expeditorul; către departamentul sau postul primitor), se creează predarea cu starea „trimisa”, termenul normalizat la ISO complet, `created_at` = `updated_at` = acum, istoricul cu un singur pas „trimisa” de către expeditor; se mărește `mesaje_stamp`; se scriu liniile „mesaje.message_sent” și „mesaje.handoff_created” (4.7). Textul de deschidere: „Predare către <numele departamentului sau titlul postului>: <subiect>. Termen: <aaaa-ll-zz hh:mm>.” (termenul ISO tăiat la minut, T înlocuit cu spațiu) și, dacă există detaliu, pe rând nou, detaliul.

**MES-25.** **Cine răspunde la o predare.** Destinatarul este: pentru atribuire, postul atribuit; pentru predare, șeful departamentului primitor (postul de nivel șef de departament; dacă departamentul nu are unul, primul post de nivel mai înalt din el). Un post obișnuit al departamentului primitor **citește** predarea (firul e în cutia departamentului) și **nu** o poate muta.

**MES-26.** **Pașii și ordinea lor.** Pașii: „primeste”, „in_lucru”, „inchide”, „refuza”. Din ce stare se poate face fiecare pas și în ce stare duce:

| Pas | Butonul | Din starea | Duce în starea |
|---|---|---|---|
| primeste | „Primesc” | Trimisă | Primită |
| in_lucru | „Încep lucrul” | Primită | În lucru |
| inchide | „Închid” | Primită sau În lucru | Închisă |
| refuza | „Refuz” | Trimisă sau Primită | Refuzată |

Stările Închisă și Refuzată sunt finale. Un destinatar nu primește nicio acțiune dacă predarea e încheiată sau dacă el nu e destinatarul.

**MES-27.** **Ordinea verificărilor la un pas.** (1) postul care acționează (MES-06); (2) predarea există (`HANDOFF_NOT_FOUND` „Predarea nu există.”), iar firul ei e vizibil sesiunii (la fel pentru „nu există” și „nu e a ta”); (3) pasul e unul din patru (`BAD_STEP` „Pasul nu există.”); (4) postul poate răspunde (`NOT_ENTITLED`, cu textul „Doar cel căruia i s-a atribuit sarcina o confirmă.” pentru atribuire și „Predarea o primește departamentul destinatar.” pentru predare); (5) predarea e deschisă (`ALREADY_CLOSED` „Predarea e încheiată.”); (6) pasul se poate face din starea curentă (`STEP_ORDER`, textul „Din „<Starea curentă>” nu se poate face acest pas.”); (7) la refuz, motivul curățat nevid (`REASON_REQUIRED` „Un refuz are nevoie de un motiv.”; un motiv de peste 2000 de caractere sau doar spații dă tot această eroare).

**MES-28.** **Departamentul fără șef.** Dacă departamentul primitor nu are niciun post de nivel șef de departament sau mai înalt, proprietarul și organizatorul răspund în numele postului lui cel mai înalt (ordinea nivelurilor: direcție generală, director de direcție, șef de departament, șef de echipă, execuție; la egalitate, id-ul cel mai mic în ordine naturală). Pasul se marchează `stand_in` adevărat în istoric și în jurnal, iar linia din fir se încheie cu „ (Departamentul nu are șef: a răspuns organizatorul.)”. Pentru un departament cu șef, proprietarul și organizatorul pot lucra tot în numele șefului (rândul de predare le arată pașii în numele lui).

**MES-29.** **Ce scrie un pas.** Starea nouă, `updated_at` = acum, `refuse_reason` = motivul la refuz (altfel rămâne neschimbat), un pas nou în istoric; un mesaj în firul predării scris de postul care a făcut pasul, cu textul „<Starea nouă>: <subiect>.” și, la refuz, „ Motiv: <motiv>”, plus eventual nota de la MES-28; se mărește `mesaje_stamp`; se scriu liniile „mesaje.message_sent” și „mesaje.handoff_status” (4.7). Dacă textul liniei ar depăși 2000 de caractere, linia din fir se omite (pasul și jurnalul rămân).

**MES-30.** **Listele de predări.** „Predările deschise ale unui departament” (pentru QM și pentru pagina departamentului): intrările și ieșirile, cele cu termenul cel mai apropiat întâi, apoi după id; direcția „intrare” dacă departamentul e cel primitor, „ieșire” dacă e cel expeditor; listă goală pentru un departament pe care sesiunea nu îl poate deschide (un post deschide al lui și pe cele pe care le deține; proprietarul și organizatorul deschid orice departament). „Predările sesiunii” (cele din „Ce cere atenție” și din `/eu`): predările deschise al căror fir îl vede sesiunea, în aceeași ordine; direcția „toate” pentru proprietar și organizator; pentru un post: „intrare” dacă e destinatar sau dacă departamentul lui (ori un departament deținut de el) e cel primitor, altfel „ieșire”.

**MES-31.** **Interfața arată numai pașii permiși.** Butoanele din 3.5 se desenează numai dacă lista de pași a rândului nu e goală; „act_as” este postul în numele căruia se fac (al sesiunii, sau, pentru proprietar și organizator, destinatarul: postul atribuit, șeful departamentului primitor sau postul de loc ținut).

**MES-32.** **Jurnalul doar crește și e înghețat.** O linie nu se modifică și nu se șterge din aplicație; se adaugă în ordine, cu `seq` crescător cu 1, `id` unic, `at` = ceasul aplicației la scriere, `data` înghețat. Filtrul după tip și după subiect cere potrivire exactă.

**MES-33.** **Numerotarea.** `seq` următor = (contorul `journal_seq`, iar dacă lipsește, numărul de linii ale jurnalului: cele arhivate plus cele din rând) plus 1; contorul se actualizează. O linie salvată fără `seq` folosește locul ei în jurnal (index plus 1). Numărul total al liniilor = arhivate plus cele din rând (acesta este numărul pe care îl arată numărătorile: „intrări în jurnal”).

**MES-34.** **Ordinea „cele mai noi”.** Orice ecran care spune „ce s-a întâmplat de curând” trebuie să sorteze după momentul `at` (descrescător), iar la egalitate sau când momentul nu se poate citi, după `seq` descrescător. Ordinea scrierii nu e ordinea întâmplării: istoricul de demo se scrie în blocuri (comenzile din octombrie după documentele din noiembrie), deci „ultimele scrise” nu sunt „cele mai noi”. Pentru „cele mai noi n linii” (Event Control cere douăsprezece, de douăzeci de ori pe minut) rezultatul trebuie să fie identic cu primele n din sortarea completă, fără sortarea întregului jurnal: dacă n ≥ numărul liniilor, se sortează tot; altfel se păstrează numai candidații care pot intra în primele n.

**MES-35.** **Jurnalul operațional.** Ecranele care spun ce s-a întâmplat (briefing, semnale, numărătoare, problemele zilei, activitatea unui loc, QM) citesc jurnalul fără liniile unei rulări simulate încheiate: dacă există cel puțin o linie cu `run` diferit de rularea în curs (sau fără rulare în curs), se păstrează numai liniile fără `run` și cele ale rulării în curs; altfel tot jurnalul. Paginile de audit citesc jurnalul întreg.

**MES-36.** **Arhivarea, pragurile.** Rândul păstrează cel mult 5000 dintre cele mai noi linii și poate trece de el cu 500 (rezerva) înainte să se facă o tăiere; o tăiere mută cel mult 2000 de linii (lotul), cele mai vechi, trimise tabelului în cereri de câte 500 de rânduri. Valoarea „păstrează” poate fi schimbată cu variabila de mediu `SCENA_JOURNAL_KEEP`: un număr întreg de cel puțin 1000; gol, text, număr zecimal sau sub 1000 înseamnă implicitul (5000); spațiile de la capete se ignoră. Numărul de linii mutate la o tăiere = minimul dintre (liniile din rând minus „păstrează”) și lot. Istoricul de demo are aproximativ 400 de linii (394 în datele testelor), deci nu declanșează nimic implicit.

**MES-37.** **Copierea vine înaintea tăierii.** La salvarea magaziei, dacă jurnalul din rând depășește „păstrează” plus rezerva: întâi se trimit liniile vechi în tabel (cu rezoluția „ignoră dublurile” pe cheia (store_row, gen, id), numai cereri POST, niciun update sau delete), apoi, numai dacă toate cererile au reușit, salvarea scoate liniile din rând și scrie contoarele `journal_gen` și `journal_archived`. O linie este deci mereu în rând sau în tabel, niciodată în niciunul. Aceleași linii trimise a doua oară (o salvare pierdută la concurență, doi scriitori) nu se dublează. Ordinea celor două surse este ordinea `seq` (la egalitate, id).

**MES-38.** **Generația.** `journal_gen` leagă rândul de generația lui din tabel; prima tăiere alege un număr aleatoriu de la 1 la 2 la puterea 52 minus 1 (ca doi scriitori care pornesc una în același moment să nu o împartă). Arhiva este considerată activă numai dacă ambele contoare sunt peste 0; altfel numărul arhivat este 0. O readucere dintr-o copie sau „Pornește de la zero” înlocuiește contoarele, deci generația veche dispare din rând, iar rândurile ei rămân în tabel și nu se mai citesc; următoarea tăiere pornește o generație nouă.

**MES-39.** **Tabel lipsă sau căzut.** O cerere către tabel are limită de 3 secunde. Dacă tabelul lipsește, expiră sau răspunde cu eroare: nu se taie nimic, jurnalul rămâne întreg în rând, pagina merge, se notează pentru pagina de stare (clasa erorii: expirare, rețea, server sau cerere greșită), și tabelul nu se mai încearcă un minut (60 de secunde, după ceasul injectat); după un minut se reîncearcă la următoarea salvare. O scriere care cade la jumătate (de exemplu a doua cerere de 500 din trei) nu taie nimic; ce a ajuns în tabel rămâne acolo și la reîncercare se termină, fără dubluri. Un tabel care nu răspunde nu face magazia „căzută”. Pe pagina de stare: „Jurnalul vechi” cu trei stări: nimic mutat încă („tot jurnalul e încă în rândul de date”), ok („{n} intrări vechi sunt păstrate în tabelul scena_journal, cele noi rămân în rând”), rezervă („tabelul scena_journal nu răspunde sau nu există: jurnalul rămâne în rând și nu se pierde nimic, se reîncearcă singur”; nivel galben). EN: „Older journal”, „the whole journal is still in the data row”, „{n} older entries are kept in the scena_journal table, the newest stay in the row”, „the scena_journal table does not answer or does not exist: the journal stays in the row and nothing is lost, it retries by itself”.

**MES-40.** **Copia de siguranță, readucerea și resetul.** O copie de siguranță conține întreg jurnalul: liniile arhivate (citite din tabel, pagină cu pagină de câte 1000, în ordinea seq și id) puse înaintea celor din rând, fără contoarele arhivei; dacă tabelul nu răspunde sau lipsesc linii, copia se **refuză** cu „Copia de siguranță nu a putut fi păstrată.” și nu se scrie nimic (resetul nu s-ar face). Readucerea pune tot jurnalul în rând și îl taie la prima salvare cu o generație nouă, fără a atinge rândurile vechi din tabel. „Pornește de la zero” golește jurnalul, aduce înapoi liniile de pornire (în jur de 394) și scrie o linie care spune că resetul s-a făcut; contoarele arhivei dispar, nimic din tabel nu se șterge; previzualizarea resetului numără tot jurnalul și nu arată contoarele arhivei ca date de șters. Cifra „intrări în jurnal” din copii și din pagina de stare = liniile din rând plus cele arhivate.

**MES-41.** **Doi scriitori deodată.** Două instanțe care adaugă și taie în același timp nu pierd și nu dublează nicio linie; numerele `seq` rămân unice și crescătoare; numărul arhivat = total minus ce a rămas în rând.

**MES-42.** **Notificările către oameni sunt doar în aplicație.** Un om află de un mesaj sau de o predare prin: numărul din butonul „Mesaje”, lista „Predări” cu „N te așteaptă” și cutia lui din `/eu`. Fără sondaj nou: aceleași date vin cu sondajul Event Control (la 3 secunde pe `/consola/mesaje` și în sertar, prin „ștampilă”). Nimic nu pleacă pe SMS, e-mail sau push.

**MES-43.** **Jurnalul de incident citește, nu scrie.** Lista, cronologia și exportul sunt citiri pure; nu scriu nimic în magazie. Ele se alcătuiesc din registrul de decizii, din jurnalul operațional și din cererile trimise oamenilor (conținutul este în [21 Siguranța publicului](21-siguranta-publicului.md) și [08 Event Control](08-event-control.md)). Paginile folosesc domeniul „toată organizația”: proprietarul și organizatorul văd toate incidentele și evacuările.

**MES-44.** **Exportul CSV al unui incident.** Separator „;”, UTF-8 cu marcajul BOM la început, sfârșit de rând CRLF, un rând de antet și câte un rând pe intrare; numerele cu virgulă zecimală; un text care ar fi citit de un tabelar drept formulă (începe cu „=”, „+”, „@”, tabulator sau cu „-” nefolosit de o cifră) primește un apostrof în față; rândurile noi din text devin spații; un câmp cu „;”, ghilimele sau spații la capete se pune între ghilimele cu ghilimelele dublate. Numele fișierului: „scena-jurnal-incident-<cheia>.csv”, unde cheia are fiecare grup de caractere în afara literelor, cifrelor, „_” și „-” înlocuit cu „-” și e tăiată la 60 de caractere. Răspunsul poartă `content-type` text/csv în UTF-8, `content-disposition` de descărcare, `cache-control: no-store` și `x-content-type-options: nosniff`.

**MES-45.** **Limbă.** Textele fixe se traduc din dicționar în română sau engleză după limba cererii. Textele alcătuite pe server în română (etichetele de stare ale predărilor, numele departamentelor din „participanți”, etichetele de obiect, titlurile și intrările cronologiei) se arată în engleză prin glosarul Event Control și cel de semnale când limba e engleza; textul scris de oameni (subiectul firului, mesajele, detaliul și motivul unei predări) nu se traduce niciodată.

**MES-46.** **Titlurile paginilor.** „Mesaje” și „Jurnal de incident”, urmate de „ · Cue Drop”; EN „Messages” și „Incident log”.

### 5.2 Operațiile de date (GraphQL, ruta `/api/graphql`)

Toate operațiile trec prin matricea de acces (rol, apoi verificări pe argumente pentru post) și apoi prin rezolvator, care taie răspunsul la sesiune cu aceleași reguli. Numele operațiilor și ale argumentelor sunt cele de mai jos (alese de noi, în snake_case). Ieșirile au forma: `ok` (adevărat/fals), câmpurile rezultatului, `user_errors` (listă de {code, message}; goală la reușită). Codurile de eroare scrise cu majuscule (de exemplu `TEXT_TOO_LONG`) fac parte din contractul răspunsului: ecranele și testele le compară, deci se păstrează întocmai.

| Operație | Intrare | Ieșire la reușită | Cine |
|---|---|---|---|
| scena_threads (citire) | box (nul, „department” sau „post”), box_id | ok, threads (rânduri de fir, 4.9) | proprietar, organizator, post (cutia numai dacă e a lui) |
| scena_thread (citire) | id, box, box_id | ok, thread, messages, handoff, mentionable, act_as | idem; firul doar dacă îl vede |
| scena_message_targets (citire) | nimic | listă de {id, name} cu cele 84 de departamente „<cod> · <nume>”, ordonate după cod (numeric); listă goală fără sesiune | oricine cu sesiune de acest modul |
| scena_handoffs (citire) | department | listă de rânduri de predare ale departamentului (MES-30) | un post numai pentru departamentul lui sau cele deținute |
| scena_send_message (scriere) | from_post_id, text, thread_id, to_department_id, to_post_id, object_kind, object_id, subject, mentions | ok, thread_id, message_id | post numai cu from_post_id = postul lui și, la răspuns, thread_id vizibil lui |
| scena_mark_thread_read (scriere) | thread_id, box, box_id | ok, read_up_to (= message_count al firului) | idem citire |
| scena_mark_all_read (scriere) | box, box_id | ok, threads (câte fire s-au schimbat) | idem |
| scena_create_handoff (scriere) | from_post_id, to_department_id, subject, detail, due, object_kind, object_id | ok, handoff_id, thread_id | post numai cu from_post_id = al lui |
| scena_assign_task (scriere) | from_post_id, to_post_id, subject, detail, due, object_kind, object_id | ok, handoff_id, thread_id | idem |
| scena_advance_handoff (scriere) | id, step, by_post_id, reason | ok, status (starea nouă) | post numai cu by_post_id = al lui și predare pe care o vede |

**Poarta de acces (matricea).** Fără sesiune: 401 „Neautorizat.”. Proprietarul: totul. Rolul „organizator”: totul (în afară de operațiile de locație ale participanților). Rolurile „client”, „artist”, „echipa”: 403 „Rolul „<rol>” nu poate apela „<operație>”.”; la fel „marketing” (nu are nicio operație GraphQL). Rolul „post”: operațiile din tabel, cu verificările: cutia dată trebuie să fie a lui; firul dat (id sau thread_id) trebuie să fie al lui, altfel 403 deja în matrice; `scena_handoffs` numai pentru departamentul lui sau deținut; scrierea cu `from_post_id` sau `by_post_id` diferit de postul sesiunii e refuzată în matrice; predarea de mutat trebuie să fie una pe care o vede. Rezolvatorul repetă verificările (adâncime în apărare): un fir străin întoarce `ok` fals cu `THREAD_NOT_FOUND`, fără niciun fragment din text; o cutie străină întoarce `ok` fals; un rol fără sesiune primește `ok` fals și listă goală.

**Erori pe care ecranul le arată.** Mesajul primului `user_errors` apare sub formular. Dacă cererea cade (rețea, 403, 401) sau răspunsul are erori GraphQL, clientul arată „Nu s-a putut trimite. Încearcă din nou.”; o listă care nu se poate citi devine „null” (ecranele afișează „Cutia asta nu se poate citi.” sau „Nu am putut citi mesajele.”). Mesajele serverului, verbatim, sunt cele din MES-02 până MES-28.

### 5.3 Fluxuri pas cu pas

**Trimiterea unui mesaj dintr-un fir deschis.** (1) Ecranul trimite scena_send_message cu from_post_id = postul de scris, text, thread_id = firul, mențiunile alese. (2) Matricea verifică postul și firul. (3) Rezolvatorul construiește sesiunea; domeniul verifică MES-06, apoi MES-02 până MES-04, apoi firul vizibil, apoi scrie mesajul (MES-10) și linia de jurnal. (4) Ecranul golește câmpul, marchează firul citit pentru cititorul curent, reîncarcă firul, anunță listele.

**Mesaj nou din sertar.** scena_send_message fără thread_id, cu to_department_id și subiect opțional (nul dacă e gol). Se creează un fir „departamente” sau „directa” (MES-09) și primul mesaj. Răspunsul poartă `thread_id`; sertarul deschide firul.

**Scrie-i celui care răspunde (de pe cardul unei probleme).** scena_send_message cu to_post_id = persoana aleasă, obiect „problema” cu cheia problemei, subiect = titlul problemei. Domeniul verifică dreptul asupra problemei (MES-08); un post care nu vede problema primește `NOT_ENTITLED` „Nu poți scrie despre un lucru pe care nu îl vezi.”. Firul rezultat este de tip „obiect”; are în `post_ids` expeditorul și destinatarul, iar `department_ids` pe cele două departamente numai dacă mesajul numește și un departament (aici nu).

**Predarea de pe cardul unei probleme.** Termenul = momentul apăsării plus minutele alese, ca instant ISO. Dacă „Atribuie chiar postului” e bifat sau persoana n-are departament: scena_assign_task către acel post; altfel scena_create_handoff către departamentul persoanei. Se aplică MES-23 și MES-24; la succes apare „Predat către {cine}.” (cine = titlul postului la atribuire, numele departamentului la predare).

**Mutarea unei predări.** scena_advance_handoff cu id, step, by_post_id (postul care acționează, aflat din rândul predării: `act_as`), reason (doar la refuz). Se aplică MES-27 apoi MES-29. La succes, ecranul reîncarcă firul și listele.

**Deschiderea unei cutii.** `/consola/mesaje?cutie=department:dep-46`: pagina citește `cutie`, afișează eticheta cutiei, montează componenta de cutie cu cheia schimbată (starea se resetează); componenta cere scena_threads cu cutia respectivă la fiecare 3 secunde.

**Sondajul de pe `/consola/mesaje`.** În fiecare tact (3 s) și numai dacă fila e vizibilă: se citește lista; se înlocuiește starea; „Toate citite” cere scena_mark_all_read cu cutia curentă și reîncarcă lista (prin schimbarea unui contor intern care repornește sondajul).

### 5.4 Jurnalul: citire și afișare

Listele de jurnal din aplicație (cele mai noi n linii în Event Control, activitatea unui loc, briefing, QM) trebuie să treacă prin MES-34 și MES-35. Pagina QM de jurnal („jurnalul QM”) este alt lucru (o înregistrare a turelor QM) și este în [10 QM](10-qm.md).

### 5.5 Sondajul Event Control și mesageria

Vederea Event Control întoarce, pentru sesiunea curentă, un bloc „messaging” (4.9): unread, threads, stamp, act_as, handoffs. Este o citire pură; testul „nu scrie nimic” numără schimbările magaziei în cinci sondaje consecutive și cere 0. Sertarul își reîncarcă lista când `stamp` sau `unread` se schimbă; fila „Mesaje” din `/eu` folosește aceeași componentă de cutie, cu cutia postului.

### 5.6 Rutele

| Rută | Metodă | Intrare | Ieșire | Coduri |
|---|---|---|---|---|
| `/consola/mesaje` | GET (pagină) | `cutie` în adresă | pagina 3.1 | 404 fără drept |
| `/consola/jurnal` | GET (pagină) | nimic | pagina 3.7 | 404 fără drept |
| `/consola/jurnal/<cheie>` | GET (pagină) | cheia codificată pentru adresă | pagina 3.8 | 404 fără drept sau cheie necunoscută |
| `/consola/jurnal/<cheie>/csv` | GET | cheia | fișier CSV (5.8) | 200; 403 „Neautorizat.” fără dreptul „harta”; 404 „Incidentul nu există.” pentru cheie necunoscută |
| `/api/graphql` | POST | operațiile din 5.2 | JSON | 401, 403, 200 cu `user_errors` |

### 5.7 Cronologia incidentului (rezumat, sursa e modulul 21)

Pentru ca ecranele din 3.7 și 3.8 să poată fi construite fără a deschide alt modul, iată forma. Conținutul exact al intrărilor este definit în [21 Siguranța publicului](21-siguranta-publicului.md); dacă diferă, modulul 21 are prioritate pentru conținut, iar acest modul pentru ecran și export.

- **Lista**: o intrare pentru fiecare problemă (după cheie) din Event Control pe care cineva a preluat-o sau asupra căreia s-a acționat, plus o intrare pentru fiecare evacuare (cheie „evacuare:<id>”, gravitate 3, titlu „Evacuare: <zonă>”, cu prefixul „EXERCIȚIU · ” la exerciții). Titlul unei probleme: „<loc>: <fel>” unde felul este una din: sector aglomerat, coadă la poartă, stoc scăzut, bloc sanitar indisponibil, artist întârziat, coadă înainte de scenă, sector la final de noapte, fluxuri încrucișate, factură restantă, buget depășit, coadă raportată din teren, lipsă de stoc raportată din teren, incident raportat din teren, cerere de ajutor din teren. Un rând pe pereche (cheie, început), cele mai recente primele.
- **Cronologia unei probleme**: „Observat” la început (cine a observat, cine decide), apoi, ordonate după moment: „Informare” (problema e preluată), „Decizie” (acțiunea luată, efectul și motivul), „Trimis” (cerere către o persoană, cu modul real sau simulat), „Confirmat” (a primit și pleacă), „Refuzat sau fără răspuns” (nu poate, cu motiv, sau fără răspuns în fereastra de timp), „Ajuns la loc”, „Încheiat” (cifrele au coborât sub prag; sau „Problema s-a încheiat.” când nu există altă intrare de închidere). Se iau liniile de jurnal ale cheii între cu 5 minute înainte de început și cu 2 minute după sfârșit.
- **Cronologia unei evacuări**: intrări din liniile „siguranta.evacuation_*” ale evacuării (cerută, pornită = „Decizie”, încheiată = „Încheiat”), „Observat” cu motivul și planul (oameni, trasee, minute estimate), „Anunț” către participanți, cererile trimise oamenilor.
- Minutele = durata de la început până la închidere (sau acum), rotunjită la minut, cel puțin 0.

### 5.8 Descărcarea CSV, pas cu pas

(1) Se verifică dreptul „harta” (altfel 403 „Neautorizat.”). (2) Se citește incidentul pentru cheia decodificată (altfel 404 „Incidentul nu există.”). (3) Se construiește fișierul (MES-44) și se întoarce cu antetele de descărcare.

## 6. Integrări și cazuri limită

### 6.1 Servicii externe și API-uri de browser

| Ce | Cum se folosește | Când lipsește |
|---|---|---|
| Supabase (tabelul `scena_journal`, rândul `scena_store`) | arhiva jurnalului (MES-36 până MES-41); variabilele de mediu sunt `SCENA_STORE` (alege magazia), `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SCENA_STORE_ROW` (numele rândului, implicit „main”) și `SCENA_JOURNAL_KEEP` (coada păstrată în rând); valorile nu se scriu în document | magazia în memorie (fără Supabase): tot jurnalul rămâne în rând; tabel lipsă sau căzut: jurnalul rămâne în rând, retry după 60 s, stare galbenă pe pagina de regie |
| Sondajul Event Control | aduce blocul de mesagerie la fiecare tact | pe `/consola/mesaje` sondajul este propriu, la 3 s |
| Browserul: vizibilitatea filei | sondajul sare peste tactul cât fila e ascunsă | reia la revenire |
| Browserul: ResizeObserver | sertarul își măsoară lățimea pentru cameră | fără, harta nu se mută |
| Browserul: derulare la element (fără animație dacă se cere mișcare redusă) | pe ecrane sub 1024 px | nimic |
| Browserul: tipărire | butonul „Tipărește sau salvează PDF” | |
| Rețeaua | clientul tratează orice eșec ca „null” | vezi 5.2 |
| SMS, e-mail, push, apeluri | **nu există** | |

Cererea către tabelul arhivei are limită de 3 secunde (în teste se coboară). Cererile de scriere merg în loturi de câte 500 de rânduri; citirea la copie merge pe pagini de câte 1000.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Text de exact 2000 de caractere | acceptat |
| Text de 2001 de caractere | `TEXT_TOO_LONG` |
| Text doar cu spații și rânduri noi | `EMPTY_TEXT` |
| Text cu caractere de control | acestea se elimină, restul se păstrează |
| Text cu etichete HTML, markdown, adrese | păstrat literal și afișat literal; nu devine link |
| Același post de două ori în mențiuni | o mențiune |
| 11 mențiuni | `TOO_MANY_MENTIONS`, nimic scris |
| Mențiune cu id inexistent | `POST_NOT_FOUND` |
| Mesaj fără destinatar și fără fir | `NO_RECIPIENT` |
| Răspuns într-un fir al altora | `THREAD_NOT_FOUND`, fără nicio informație despre conținut |
| Post care scrie în numele altuia | `NOT_ENTITLED` |
| Post care scrie despre un loc, un contract sau o problemă din afara domeniului lui | `NOT_ENTITLED` „Nu poți scrie despre un lucru pe care nu îl vezi.”; contractul propriului departament se acceptă |
| Predare către propriul departament | `SAME_DEPARTMENT` |
| Predare cu termen text care nu e dată („mâine”) | `BAD_DUE` |
| Predare cu termen în trecut | acceptată |
| Atribuire către sine | `SELF_ASSIGN` |
| Un post al departamentului primitor care nu e șef apasă „Primesc” | nu are butoane; prin API: `NOT_ENTITLED` |
| Expeditorul încearcă să primească propria predare | `NOT_ENTITLED` |
| „Încep lucrul” dintr-o predare Trimisă | `STEP_ORDER` |
| Orice pas pe o predare închisă sau refuzată de către destinatar | `ALREADY_CLOSED` |
| Refuz fără motiv | `REASON_REQUIRED` |
| Atribuire confirmată de alt post | `NOT_ENTITLED` |
| Departament primitor fără șef și organizatorul apasă „Primesc” | trece în numele postului celui mai înalt, cu nota „(Departamentul nu are șef: a răspuns organizatorul.)” și `stand_in` în istoric și jurnal |
| Departament primitor fără niciun post | nu există destinatar pentru butoane: lista de pași e goală |
| Același fir deschis a doua oară | nu scrie nimic (deja citit) |
| „Toate citite” când nu există necitite | nu scrie nimic; butonul nici nu apare |
| Mesaj nou sosit în firul deschis | apare în listă, nu e marcat citit |
| Cutie a unui departament inexistent | `NOT_ENTITLED` „Cutia asta nu e a ta.” prin domeniu; pe pagină „Cutia asta nu se poate citi.” |
| `cutie` cu alt format | tratat ca „toate firele” |
| Fire în rularea simulată oprită | dispar odată cu rularea; firele mai vechi se întorc la ultimul mesaj dinaintea ei |
| Predare cu opțiunea cursorului pe alt moment | butoanele se arată dar nu se pot apăsa, cu indiciu |
| Jurnal sub limită | nimic nu se mută |
| Jurnal sub limită plus rezervă | nimic nu se mută (tăierea începe numai peste 5500) |
| Tabel lipsă la prima tăiere | `ok` fals pentru arhivă, jurnalul rămâne întreg, retry după 60 s |
| Scriere de arhivă căzută la a doua cerere din trei | nimic nu se taie; la reîncercare se termină, fără dubluri |
| Timeout al tabelului | pagina nu se blochează |
| Copie de siguranță cu tabel căzut | refuzată; resetul nu se face |
| Cheie de incident necunoscută | 404 pe pagină, 404 „Incidentul nu există.” pe CSV |
| Titlu de incident cu două puncte în cheie | cheia se codifică pentru adresă și se decodifică la citire; numele fișierului o înlocuiește cu „-” |
| Rol fără drept pe CSV | 403 „Neautorizat.” |
| Lista de incidente goală | „Nicio problemă încă. Apar aici de îndată ce una e preluată sau se pornește o evacuare.” |
| O intrare fără mod în cronologie | nu apare coloana „Răspuns” dacă nicio intrare nu are mod |
| Predare cu detaliu de 2000 de caractere | textul de deschidere depășește 2000: eroare `TEXT_TOO_LONG` (vezi 6.3, precizarea 9) |
| Pas cu motiv foarte lung | pasul reușește, dar linia din fir se omite dacă depășește 2000 |

### 6.3 Precizări (au prioritate față de secțiunile de dinaintea ei)

1. **Cine scrie din interfață.** Proprietarul și organizatorul scriu mereu ca postul „Manager Event Control”; dacă lipsește, ca „Director general”; dacă lipsesc amândouă, nu au zonă de scris și nici butonul „Mesaj nou”. Un post scrie ca el însuși.
2. **Citirea unui fir de către un post nu e a departamentului.** Fiecare cititor are a lui evidență; „citit” de un șef nu schimbă „necitit” al unui coleg. Cutia unui departament deschisă de organizator are evidență separată de sesiunea lui.
3. **Numărătoarea necitite pentru proprietar și organizator** include toate mesajele, inclusiv cele scrise de „Manager Event Control” (nu au post al sesiunii). În datele demo proaspete, necititele lor = 63.
4. **O atribuire în același departament.** O atribuire către un post din propriul departament are, la creare, `department_ids` = departamentul acela (o singură dată); firul devine vizibil întregului departament și șefilor care îl dețin, nu doar celor două posturi. Datele demo de la pre-0006 sunt scrise altfel (fără departamente în fir; vizibil numai celor două posturi): demo este adevărul pentru demo, creația live este adevărul pentru ce se creează în aplicație.
5. **Subiectul unei predări este și subiectul firului ei.** Subiectul poate fi gol la mesaje (se calculează), nu la predări.
6. **Termenul predării** se păstrează ca instant ISO complet (cu milisecunde, UTC) și se afișează „zz.ll hh:mm” din câmpurile UTC, fără conversie de fus. Ora mesajelor se afișează în ora Bucureștiului.
7. **Două ceasuri diferite.** În datele demo, ora unui mesaj de la 21:50 UTC apare ca „23:50”, iar termenul predării aferente de la 22:58 UTC apare ca „26.11 22:58”. În lista de incidente, „De la” și „Până la” sunt luate din câmpurile UTC ale instantului, iar „Ziua” este data în ora Bucureștiului. Rămân așa; nu se unifică în acest modul.
8. **Ordinea firelor.** Cele mai noi întâi după `last_at` (comparație de text ISO), la egalitate id-ul mai mare (comparație de text) întâi.
9. **O creare de predare cu text de deschidere peste 2000 de caractere** (subiect de 140 plus detaliu de 2000 plus textul fix) este refuzată cu `TEXT_TOO_LONG`. Implementarea de referință a deschis deja firul și a consumat numerele de fir și de predare înainte să verifice textul, lăsând un fir gol fără predare; reconstrucția **trebuie** să valideze toate câmpurile înainte să scrie ceva, astfel încât o eroare să nu lase fire orfane.
10. **Predarea în numele unui post nu schimbă firul vizibil.** Un post vede o predare dacă îi vede firul (MES-13); lista „Predări” și „ce te așteaptă” se calculează din firele vizibile.
11. **Ce este „șeful” care primește o predare** este definiția din MES-25; o predare către un departament cu șef lipsă este mutabilă numai de proprietar și organizator (MES-28).
12. **Jurnalul nu are ecran propriu pentru toate liniile.** Singurele ecrane care îl citesc direct în acest modul sunt pagina de stare din regie (numărul de intrări și starea arhivei) și jurnalul de incident; restul le folosesc ecranele altor module.
13. **Tabelul de jurnal al incidentelor nu arată incidente de antrenament ale altor zile** în mod special: arată ce dă domeniul (problemele zilei curente și evacuările); „descarcă-l la sfârșitul turei” este ghidajul din pagină.
14. **Limba subiectului unui fir creat de la un card de problemă**: subiectul predării sau al mesajului este titlul problemei în limba ecranului în momentul în care a fost creat; ulterior nu se traduce.
15. **Fără ștergere și editare.** Nu există nicio cale în interfață sau în operații de a modifica sau șterge un mesaj, o predare încheiată sau o linie de jurnal.

## 7. Criterii de acceptare

Teste cu date din 4.8; „acum” este 2026-11-26 12:00 UTC în toate grupurile de domeniu. Primele șase grupuri sunt testele de domeniu ale aplicației de referință; ultimele două sunt pentru ecrane, fără test automat în aplicația veche, derivate din comportamentul descris în secțiunea 3.

### 7.1 Grupul de teste „mesajele sunt text simplu”

- Dacă textul are exact 2000 de caractere, atunci se acceptă; dacă are 2001, atunci eroarea e `TEXT_TOO_LONG`.
- Dacă textul e doar spații și rânduri noi, atunci eroarea e `EMPTY_TEXT`; dacă nu e șir, atunci eroarea e `BAD_TEXT`.
- Dacă textul conține caractere de control și un sfârșit de rând Windows, atunci se păstrează textul fără caracterele de control și cu rând nou simplu („una doua”, rând nou, „trei”).
- Dacă un mesaj conține o etichetă de script, o imagine cu atribut de eroare, un link markdown, o adresă și text îngroșat, atunci se păstrează întocmai în mesaj și în magazie.
- Dacă o mențiune este un nume tastat în text, atunci mențiunile mesajului rămân goale și postul nu intră în `post_ids`.
- Dacă o mențiune are un id inexistent, atunci `POST_NOT_FOUND`; dacă sunt 11 mențiuni, atunci `TOO_MANY_MENTIONS`; dacă același post e dat de două ori, atunci mesajul are o mențiune, iar postul intră în fir.
- Dacă se cere lista de candidați la mențiune, atunci are cel puțin un candidat, cel mult 80 și nu conține postul de scris.

### 7.2 Grupul de teste „trimiterea către un departament sau un post”

- Dacă F47 trimite un mesaj către dep-46, atunci firul are tipul „departamente”, `department_ids` [dep-47, dep-46], `message_count` 1, `created_by_post_id` F47, iar mesajul are n 1 și `to_department_id` dep-46.
- Dacă F47 trimite către postul F49, atunci firul are tipul „directa”, `department_ids` goale și `post_ids` [F47, F49].
- Dacă nu se dă destinatar și nu se dă fir, atunci `NO_RECIPIENT`; dacă F46 răspunde în firul existent, atunci mesajul are n 2 și firul `message_count` 2.
- Dacă se trimite un mesaj cu text „secret de familie”, atunci jurnalul primește exact o linie „mesaje.message_sent” și nicio linie din jurnal nu conține acel text.

### 7.3 Grupul de teste „cine vede ce”

- Dacă un fir e între dep-47 și dep-46, atunci îl văd F47, F46 și șeful de echipă 47a.1 (departamentul lui e în fir), iar F49 (Medical) nu îl vede și nu apare în lista lui.
- Dacă sesiunea e proprietarul sau organizatorul, atunci vede toate firele; dacă nu are sesiune, atunci nu vede nimic.
- Dacă se parcurg posturile F47, F46, F49 și 47a.1, atunci fiecare vede exact firele în care e postul sau departamentul lui și niciun altul.
- Dacă F49 scrie în numele lui F47, atunci `NOT_ENTITLED`; dacă F49 răspunde într-un fir pe care nu îl vede, atunci `THREAD_NOT_FOUND`; dacă nu există sesiune, atunci eroare.
- Dacă F49 scrie despre locul „bar-3”, despre un contract al altui departament sau despre problema „sector_aglomerat:sector-1”, atunci `NOT_ENTITLED`; dacă scrie despre un contract al propriului departament, atunci se acceptă.

### 7.4 Grupul de teste „predări”

- Dacă F47 creează o predare către dep-46 cu termen 2026-11-26 18:00 UTC, atunci predarea are tipul „predare”, starea „trimisa”, departamentul primitor dep-46, cel expeditor dep-47, termenul dat, firul ei are `handoff_id` setat, apare la dep-46 cu direcția „intrare” și la dep-47 cu direcția „ieșire”.
- Dacă termenul e „mâine”, atunci `BAD_DUE`; dacă subiectul e gol, atunci `EMPTY_SUBJECT`; dacă departamentul primitor e dep-47, atunci `SAME_DEPARTMENT`; dacă e dep-999, atunci `DEPARTMENT_NOT_FOUND`.
- Dacă predarea trece pe rând „primeste”, „in_lucru”, „inchide” făcute de F46, atunci stările sunt „primita”, „in_lucru”, „inchisa”, istoricul are patru stări în ordine, iar firul are 4 mesaje; dacă F47 (expeditor) sau F49 încearcă „primeste”, atunci eroare; dacă F46 încearcă „in_lucru” din „trimisa”, atunci `STEP_ORDER`; dacă încearcă „refuza” după închidere, atunci `ALREADY_CLOSED`; după închidere predarea nu mai apare în lista predărilor deschise.
- Dacă F46 refuză fără motiv, atunci `REASON_REQUIRED`; dacă refuză cu motivul „Nu avem oameni liberi”, atunci starea e „refuzata” și `refuse_reason` îl păstrează.
- Dacă F47 atribuie o sarcină unui șef de echipă (47a.1), atunci predarea are tipul „atribuire” și `to_post_id` setat; alt șef de echipă (47a.2) și F47 nu o pot primi, iar 47a.1 o primește (stare „primita”); dacă F47 își atribuie singur, atunci `SELF_ASSIGN`.
- Dacă F49 predă în numele lui F47, atunci `NOT_ENTITLED`; dacă F49 cere predările lui dep-46, atunci lista e goală; dacă F46 le cere, atunci lista are cel puțin o intrare.

### 7.5 Grupul de teste „matricea de acces și rezolvatorii”

- Dacă rolul e „client”, „artist” sau „echipa”, atunci nici listarea firelor, nici trimiterea nu sunt permise; dacă e „organizator” sau proprietar, atunci sunt; dacă nu există sesiune, atunci nu.
- Dacă F46 cere firul dintre dep-47 și dep-46, atunci matricea îl lasă; dacă F49 îl cere sau cere un alt fir străin, sau marchează citit firul, sau cere un fir cu id inexistent, atunci matricea refuză.
- Dacă F49 cere cutia dep-46 sau cutia postului F47, atunci refuzat; cutia dep-49 sau lista fără cutie, atunci permis; dacă F49 trimite cu from_post_id = F47, atunci refuzat; cu from_post_id = F49, atunci permis; dacă răspunde în firul străin, atunci refuzat; dacă cere predările lui dep-46, atunci refuzat, iar F46 le poate cere; dacă F49 predă în numele lui F47, atunci refuzat, iar în numele lui însuși, permis.
- Dacă șeful departamentului primitor mută o predare în numele lui, atunci matricea îl lasă; dacă un post de alt departament, fără legătură cu firul ei, încearcă, atunci e refuzat; dacă un post încearcă în numele altuia, atunci e refuzat.
- Dacă F46 cere lista, atunci rezolvatorul întoarce firele lui și nu pe ale lui F49; organizatorul și proprietarul primesc `store.threads.size` fire; clientul primește `ok` fals și listă goală.
- Dacă F49 cere firul dintre dep-47 și dep-46 prin rezolvator, atunci `ok` fals cu `THREAD_NOT_FOUND` și răspunsul nu conține nicio parte din text; dacă cere cutia dep-46, atunci `ok` fals.
- Dacă un mesaj conține etichete și markdown și este randat, atunci în HTML nu apar „<script”, „<img”, „<a ”, „href=”, „<strong”, „<code”, iar textul scăpat („&lt;script&gt;…”), „**gros**”, „[click](javascript:alert(1))” și adresa apar ca text; rândurile noi se păstrează.

### 7.6 Grupul de teste „necitite”

- Dacă se fac cinci sondaje succesive (vederea Event Control pentru organizator și pentru F47, vederea de mesagerie, lista de fire, detaliul unui fir, numărătoarea), atunci magazia nu înregistrează nicio schimbare.
- Dacă se ia vederea Event Control a organizatorului, atunci `threads` = numărul firelor din magazie și `unread` = numărul mesajelor; pentru F47, atunci `threads` este mai mic, `unread` mai mare decât 0, toate predările lui implică Crowd management, iar `act_as` este F47; pentru F46, lista de predări nu e goală.
- Dacă F47 trimite un mesaj către dep-46, atunci pentru F47 firul are 0 necitite, iar pentru F46 are 1; dacă F46 deschide firul, atunci scrie o înregistrare doar a lui („post:F46”) și are 0; dacă F46 răspunde, atunci F47 are necitite.
- Dacă F46 marchează iar citit un fir deja citit, atunci nu se scrie nimic; „toate citite” pune totalul la 0 și o a doua apăsare nu scrie nimic.
- Dacă F49 marchează citit un fir străin, atunci `THREAD_NOT_FOUND` și nu se scrie nicio evidență.
- Dacă organizatorul deschide cutia dep-46 și marchează un fir citit, atunci necititele cutiei scad, iar necititele lui fără cutie rămân toate cele 63.

### 7.7 Grupul de teste „datele de pornire ale mesageriei”

- Dacă magazia e proaspătă, atunci are între 45 și 70 de mesaje (63), exact 15 predări, cel mult 40 de fire (23) și `mesaje_seed_version` = 1.
- Dacă se verifică povestea, atunci fiecare mesaj e într-un fir real, scris de un post real, textul are cel mult 2000 de caractere și nu conține liniuța lungă (em dash), numărul n maxim al fiecărui fir coincide cu `message_count`, iar mențiunile, posturile și departamentele din fire există.
- Dacă se verifică predările, atunci fiecare are fir cu `handoff_id` corespunzător, termen valid, primul pas „trimisa”, ultimul pas = starea; cele refuzate au motiv; atribuirile au `to_post_id`; apar toate cele cinci stări și cel puțin 8 predări deschise.
- Dacă se verifică acoperirea, atunci există fire între Crowd management și Securitate, între Baruri și Logistică, și un fir despre o factură cu Trezorerie.
- Dacă se rulează scrierea datelor a doua oară, atunci nu schimbă nimic; dacă se șterge versiunea și mesajele, atunci o nouă rulare restabilește același număr de mesaje.

### 7.8 Grupul de teste „mesaje prin GraphQL”

- Dacă F47 trimite un mesaj „Salut <b>echipă</b>” către dep-46 despre locul sector-1, atunci răspunsul e `ok` cu un `thread_id`; detaliul firului are textul întocmai, subiectul începe cu „Loc: ” și 1 necitit; o a doua citire nu schimbă necititul (rămâne 1); `scena_mark_thread_read` îl pune la 0.
- Dacă F47 creează o predare către dep-46, atunci `ok` cu `handoff_id`; dacă F47 încearcă să o primească, atunci `NOT_ENTITLED`; dacă F46 o primește, atunci `ok` cu stare „primita”; lista predărilor lui dep-46 o arată cu starea „primita” și direcția „intrare”.
- Dacă se cer destinatarii, atunci sunt 84 de departamente; dacă un text are 2001 de caractere, atunci `ok` fals cu `TEXT_TOO_LONG`.

### 7.9 Grupul de teste „jurnalul” (testul de bază)

- Dacă se adaugă o linie „cart.created” cu momentul 2026-12-01 10:00 UTC, atunci `at` este „2026-12-01T10:00:00.000Z”, filtrul după tip o găsește, filtrul după un subiect inexistent întoarce zero, iar linia e înghețată (nu se poate modifica).

### 7.10 Grupul de teste „arhiva jurnalului”

Setările de test: coada 100, rezerva 20, reîncercare după 60 s; jurnalul de pornire are 394 de linii.

- Dacă un rând vechi are tot jurnalul înăuntru și aplicația rulează cu setările implicite, atunci jurnalul se încarcă la fel, numărul total e cel din rând, tabelul nu e atins, iar trei linii adăugate se adaugă în rând.
- Dacă un rând vechi are peste „păstrează” plus rezerva (394 plus 600 de linii) și se rulează cu setările de test, atunci o citire nu taie nimic, prima scriere taie la 100 de linii, `journal_archived` = total minus 100, nicio linie nu se pierde și ordinea se păstrează.
- Dacă jurnalul de pornire (394) trece peste 120, atunci la prima salvare rândul rămâne cu ultimele 100 de linii, tabelul primește primele 294 în ordinea lor, generația e un număr pozitiv, rândul e mai mic decât jurnalul întreg, iar un alt cititor vede aceeași mărime totală.
- Dacă rândul e sub „păstrează” plus rezerva (300 și 200), atunci nu se taie nimic și tabelul nu primește nicio cerere.
- Dacă se taie, atunci cererile către tabel sunt numai POST și poartă „on_conflict” pe store_row, gen și id.
- Dacă o salvare e refuzată din cauza unei versiuni mai noi și se reîncearcă, atunci aceleași linii nu apar de două ori în tabel.
- Dacă tabelul lipsește, atunci pagina merge, jurnalul rămâne întreg, se notează eroarea „cerere greșită”, tabelul nu e atins în minutul următor, iar după 61 de secunde și după ce tabelul apare, rândul se taie la 100 și nimic nu se pierde.
- Dacă o scriere cade la a doua cerere din trei (1394 de linii), atunci nu se taie nimic, în tabel rămân primele 500, iar după 61 de secunde o nouă salvare termină tăierea fără dubluri.
- Dacă tabelul expiră, atunci pagina nu se blochează și jurnalul rămâne întreg în rând.
- Dacă două instanțe adaugă 30 de linii fiecare și taie în același timp, atunci nu e nicio dublură sau pierdere, `seq` sunt unice și crescătoare, iar numărul arhivat = total minus rândul.
- Dacă se face o copie de siguranță, atunci conține tot jurnalul (394), nu poartă contoarele arhivei, dar poartă `journal_seq`; după schimbări și readucere, rândul are cel mult 120 de linii, generația e nouă, tot jurnalul e la loc, iar rândurile generației vechi sunt neatinse.
- Dacă tabelul nu răspunde la o copie, atunci copia se refuză cu eroarea magaziei și nu rămâne nicio copie.
- Dacă se pornește de la zero, atunci contoarele arhivei dispar, generația se schimbă la următoarea tăiere, tabelul vechi rămâne neatins, jurnalul întreg e cel de pornire și niciuna din liniile lui nu e din generația veche; previzualizarea numără tot jurnalul (394) și nu arată contoarele arhivei, iar „curat” e fals.
- Dacă nu s-a mutat nimic, atunci pagina de stare arată „tot jurnalul e încă în rândul de date” (stare „idle”, 0 arhivate); după o mutare reușită, „ok” cu numărul arhivat (total minus 100) și numărul total; cu tabel căzut, „rezervă”, clasa erorii, nivel galben și motivul „failing:journal”; un magazin în memorie cu tot jurnalul în rând e „idle”.
- Dacă variabila `SCENA_JOURNAL_KEEP` e goală, text, 999 sau 2,5, atunci se folosește 5000; „ 1500 ” dă 1500; fără variabilă, configurația magaziei nu primește niciun câmp nou; cu „2000”, primește coada 2000.
- Dacă se citește fișierul de pregătire a tabelului, atunci poate fi rulat de oricâte ori (tabel, index, politici și copiere idempotente), nu are update sau delete și nicio politică sau drept pentru ele, iar copierea inițială lasă rândul neatins și nu ia copiile de siguranță.

### 7.11 Criterii pentru ecrane (fără test automat în aplicația de referință)

- Dacă un organizator deschide `/consola/mesaje` fără parametru, atunci vede „Toate firele”, cele trei cifre (23, 63 și 15 în datele proaspete, cu „Mesaje necitite” = 63; „Fire cu predare” = 15) și 23 de fire, cel mai nou primul după ultimul mesaj (fir-0011 cu ultimul mesaj la 23:30 UTC, apoi fir-0010 la 23:05, apoi fir-0008 la 22:30).
- Dacă alege „46 · Securitate și pază” din listă, atunci pagina se reîncarcă cu `cutie=department:dep-46` și arată numai firele cu dep-46.
- Dacă deschide un fir cu necitite, atunci contorul firului dispare și „Mesaje necitite” scade cu numărul acelor mesaje.
- Dacă fila e ascunsă, atunci nu se fac cereri; când revine, sondajul se reia.
- Dacă un post cu rol „post” cere `/consola/mesaje`, atunci primește 403 „Rolul tău nu are acces la această pagină.”.
- Dacă, în Event Control, un șef cu o predare care îl așteaptă deschide „Predări”, atunci vede rândul cu „Către tine · …” și butonul „Primesc”; după clic, rândul arată „Primită” și butonul „Încep lucrul”.
- Dacă o persoană apasă „Refuz”, atunci „Trimite refuzul” e dezactivat până scrie motivul.
- Dacă un incident din jurnal are răspunsuri de la oameni, atunci apare coloana „Răspuns” cu „simulat” sau „real”; altfel lipsește.
- Dacă se apasă „Export CSV”, atunci se descarcă un fișier „scena-jurnal-incident-<cheie>.csv” cu BOM, separator „;” și antetul „Incident;Ora;Pas;Cine;Ce s-a întâmplat;Răspuns”.

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește modulul „Mesaje, predări și jurnal” al aplicației Cue Drop, exact după fișierul „Modulul 11”. Aplicația are deja magazia de date cu jurnalul de evenimente și instantaneele (modulul 02), oamenii cu posturi, departamente și scopul de acces al unei sesiuni (modulul 12), Event Control cu sondajul, sertarele din dreapta hărții, cardurile de probleme și cursorul de timp (modulul 08), poarta cu roluri (modulul 01) și cadrul cu meniu și limbi (modulul 03). Respectă stack-ul din „02-stack-si-conventii”, aspectul din „03-design”, entitățile din „04-date” și accesul din „05-roluri-si-acces”. Nu scrie cod în documentația ta; scrie cod numai în aplicație.
>
> Lucrează în ordinea de mai jos și oprește-te după fiecare pas ca să rulezi testele corespunzătoare:
> 1. **Domeniul mesajelor** (secțiunile 4.1 până la 4.5 și regulile MES-01 până MES-21): fire, mesaje, curățarea textului, mențiuni, vizibilitate, cutii, evidența citirii, „ștampila”, liniile de jurnal fără text, marca rulării simulate și retragerea ei. Testele: grupurile 7.1, 7.2, 7.3, 7.6.
> 2. **Predările** (4.3, MES-22 până MES-31): creare, atribuire, pași și ordinea lor, locul ținut de organizator, listele de predări. Testele: grupul 7.4.
> 3. **Datele demo** (secțiunea 4.8): 23 de fire, 63 de mesaje, 15 predări, versionate; depinde de structura din modulul 12 și de facturile din modulul 16 (dacă lipsesc, omite cele două fire de facturi). Testele: grupul 7.7.
> 4. **Operațiile de date** (secțiunea 5.2) și poarta de acces, cu verificările pe argumente pentru sesiunile de post și rezolvatori care taie răspunsul la sesiune. Testele: grupurile 7.5 și 7.8.
> 5. **Interfața de mesaje** (secțiunile 3.1 până la 3.6): pagina „Mesaje și predări”, lista de fire, panoul unui fir (un singur loc pentru afișarea textului, ca text), sertarul din Event Control cu butonul și numărul de necitite, lista „Predări” cu butoanele de pas, formularele de pe cardul unei probleme, cutia din aplicația de teren. Sondaj de 3 secunde care nu marchează nimic citit. Criterii: 7.11.
> 6. **Jurnalul** (4.6, MES-32 până MES-35): linii înghețate, `seq`, ordinea „cele mai noi”, jurnalul operațional, `newest n`. Testul: grupul 7.9.
> 7. **Arhiva jurnalului** (MES-36 până MES-41 și secțiunea 6.1): tăiere în loturi cu copiere înaintea tăierii, generație, tabel doar-adăugare, rezervă la tabel căzut, copie de siguranță, readucere, reset. Testele: grupul 7.10.
> 8. **Jurnalul de incident** (secțiunile 3.7, 3.8, 5.7, 5.8, MES-43, MES-44): lista, cronologia, exportul CSV, tipărirea; folosește cronologia din modulul 21.
>
> Reguli care nu se negociază: mesajele sunt text simplu și se desenează într-un singur loc, ca text; citirea se scrie numai la deschiderea unui fir sau la „Toate citite”, niciodată dintr-un sondaj; jurnalul doar crește, e înghețat și nu conține textul mesajelor; „cele mai noi” se sortează după moment, nu după ordinea scrierii; copierea în arhivă vine înaintea tăierii și un tabel lipsă nu strică nimic; nicio notificare nu iese din aplicație; mesajele serverului se copiază literă cu literă din secțiunea 5; verifică toate câmpurile înainte să scrii ceva, ca să nu rămână fire orfane (6.3, precizarea 9); nu folosi liniuța lungă (em dash) în texte afișate.
>
> Scrie teste pentru fiecare rând din secțiunea 7, cu datele din 4.8 (ceasul de test 2026-11-26 12:00 UTC); ai terminat când toate trec și când poți demonstra: un șef primește un mesaj și o predare, o primește, o închide, iar organizatorul vede totul în `/consola/mesaje` și descarcă jurnalul unui incident.

## 9. Prioritate la demo

**Important.** Modulul face demonstrația credibilă: arată comunicare și predare de sarcini între departamente, cu urmă de audit ușor de arătat (QM trimite un mesaj sau o predare și se vede imediat în sertar și în cutia departamentului). Fără el, QM și Event Control merg, dar cu mai puține lucruri de arătat.

| Nivel | Ce intră | Timp estimat cu AI |
|---|---|---|
| Minim | domeniul mesajelor (fire, mesaje, vizibilitate, necitite), datele demo (23 de fire, 15 predări), sertarul din Event Control cu lista și firul, trimiterea către un departament, jurnalul simplu (linii înghețate, `seq`, „cele mai noi”) | 3 ore |
| Bun | predările cu pașii și lista „Predări”, formularele de pe cardul unei probleme, pagina `/consola/mesaje` cu alegerea cutiei, evidența de citire pe cititor, matricea de acces și rezolvatorii, lista și cronologia jurnalului de incident cu export CSV | plus 3 ore |
| Complet | arhiva jurnalului (tăiere în loturi, generație, tabel, rezervă, copie de siguranță, readucere), retragerea mesajelor unei rulări simulate, locul ținut al organizatorului, engleza completă pe glosare, ecranul de telefon cu toate stările | plus 3 ore |
