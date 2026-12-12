# Modulul 02: Magazia de date și gemenul digital

Prioritate la demo: **obligatoriu**. Depinde de: nimic (este temelia, toate celelalte module scriu și citesc prin el). Folosește și: [01 Poarta, rolurile, codurile QR](01-poarta-roluri-qr.md) (cine este proprietar și cine are un rol, la fiecare cerere), [03 Cadrul aplicației](03-cadru-limba-tur.md) (bannerul „doar citire”, indicatorul „Sistem”, limba), [04 Start și „Pornește de la zero”](04-start-reset.md) (resetul folosește instantaneele și copiile de aici), [08 Event Control](08-event-control.md) (ceasul demo, cursorul, sursa Simulare/Live), [11 Mesaje și jurnal](11-mesaje-jurnal.md) (ecranele jurnalului), [22 Integrare și ingestie](22-integrare-ingestie.md) (evenimentele brute live), [37 Regie și scenarii](37-regie-scenarii.md) (panoul comutatoarelor și pagina de stare).

Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../04-date.md](../04-date.md) (se construiește din secțiunea 4 a acestui fișier), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).

Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact, cu varianta în engleză alături. `<...>` într-un șablon este un loc rezervat, descris în cuvinte. Numele cu litere mici și liniuță jos (de exemplu `ai_off`, `journal_gen`) sunt chei de date, nume de comutatoare sau nume de colecții: denumiri pe care le alegem noi, nu cod. Numele operațiilor GraphQL (de exemplu `scena_live`) sunt nume de API și se păstrează exact. Numele variabilelor de mediu sunt date, valorile lor nu apar nicăieri. „Magazia” este documentul unic cu toate datele aplicației. „Instanța” este un proces de server. „Joburi” sunt bucățile scurte de lucru care ating magazia. Banii sunt numere întregi de bani (1 RON = 100 bani) în magazie și RON cu două zecimale în API.

## 1. Scop

Acest modul este fundația pe care stă toată aplicația. Face șapte lucruri:

1. **Magazia unică.** Toată starea aplicației (cele 78 de colecții din secțiunea 4.2 plus jurnalul de evenimente) trăiește într-un singur document logic, numit „magazia”. Nimic altceva nu ține date durabile. Orice modul citește și scrie numai prin magazie.
2. **Trei locuri de păstrare, aceeași formă.** Magazia stă în memorie (teste și rulări fără disc), într-un fișier JSON pe calculator (planul B de pe laptop) sau într-un singur rând al unui tabel Supabase (instalarea de pe internet). Forma documentului salvat este aceeași în toate trei.
3. **Cereri sigure, cu versiuni.** Fiecare cerere (pagină, acțiune de server, ruta GraphQL, ruta cron) trece printr-un singur ajutor care aduce copia de lucru la zi, rulează jobul, salvează cu versiune crescută și, la o ciocnire cu alt scriitor, reia o dată și apoi spune clar că nu s-a salvat.
4. **Jurnalul de evenimente.** O listă de intrări care doar crește, fiecare cu număr de ordine (`seq`), moment, tip, autor, subiect și date. Intrările nu se editează niciodată. Pe Supabase, intrările vechi se mută în tabelul `scena_journal` ca rândul să nu crească la nesfârșit.
5. **API-ul GraphQL `/api/graphql`.** O singură rută, un singur schemă: gemenul digital al API-ului de bilete al organizatorilor (operații fără prefix sau cu prefixul `eps_`, copiate exact) plus toate operațiile noastre cu prefixul `scena_`. Aici sunt și sondajul `scena_live` pe care îl face fiecare ecran deschis și clientul lui din browser.
6. **Timpul.** Ceasul festivalului în ora Bucureștiului, ceasul demo (ora reală plus un decalaj, cu cele cinci zile ale festivalului și reluarea lor), pauza ceasului și comutatorul de platformă Simulare/Live care hotărăște de unde vin cifrele ecranelor de control.
7. **Operațiunea.** Cinci comutatoare de urgență (`ai_off`, `voice_off`, `emitter_off`, `clock_paused`, `read_only`), limba lui QM, copiile de siguranță (ultimele trei), pagina de stare `/regie/stare` și indicatorul „Sistem”.

Plus **gemenul digital al platformei de bilete**: un port de citire (catalog, coșuri, comenzi, bilete, cupoane, rate) cu un adaptor demo care servește datele inventate din magazie și un adaptor gol pentru platforma reală, o oglindă a evenimentelor de bilete primite prin contractul de ingestie, o „cutie de ieșire” cu intențiile pe care Scena le-ar cere platformei și un magazin stand-in care își anunță comenzile prin același contract.

### Non-scopuri

- Nu trebuie să existe o a doua sursă de date durabile (nicio bază relațională cu tabele pe entități, niciun cache care supraviețuiește cererii). Rândul unic și instantaneul întreg sunt decizii de proiect, nu o scurtătură.
- Nu trebuie să ofere scalare pentru trafic mare. Instantaneul întreg este bun pentru o demonstrație cu puțini utilizatori. Scrierile simultane de pe instanțe diferite se rezolvă prin reluare, nu prin îmbinare.
- Nu trebuie să trimită nimic real unei platforme de bilete. „Cutia de ieșire” doar notează intențiile (starea `not_sent` rămâne mereu), iar adaptorul real răspunde „neconectat”.
- Nu trebuie să folosească websockets, cronometre pe server sau conexiuni deschise. Actualizarea ecranelor este un sondaj la 2 secunde.
- Nu trebuie ca un apel de model (Claude) sau de voce (ElevenLabs) să aștepte în interiorul unui job care ține magazia.
- Nu trebuie să șteargă vreodată o intrare din tabelul `scena_journal` și nici să o actualizeze.
- Nu trebuie să pună în pagina de stare chei, texte trimise unui serviciu sau nume de oameni.
- Nu este scop al modulului: ecranele paginilor de control ale altor module, scenariile (modulul 37), contractul de ingestie al evenimentelor brute (modulul 22), regulile de acces pe căi (modulul 01) și formele detaliate ale colecțiilor proprii ale altor module (fiecare le descrie în fișierul lui; aici sunt doar numele, cheile și rolul lor).

## 2. Cine îl folosește

Modulul nu are pagini de pornire proprii; îl folosesc toți, prin aplicație. Matricea completă de permisiuni este în [../05-roluri-si-acces.md](../05-roluri-si-acces.md).

| Rol | Acces la acest modul | Ce vede sau face | Limite |
|---|---|---|---|
| Proprietar (sesiunea cu parolă) | Totul | Poate rula orice operație GraphQL, poate deschide editorul de interogări de pe `/api/graphql`, vede pagina de stare, schimbă cele cinci comutatoare și limba lui QM, ia și readuce copii (prin modulul 04), este singurul care scrie în modul doar-citire | Nu are limite în acest modul |
| Organizator (rol din cod QR) | Operațiile consolei, fără cele ale peretelui regiei și fără operațiile de locație sau de artist | Schimbă ceasul demo (`scena_setDemoClock`, `scena_setControlClock`, `scena_anchorControlClock`) și sursa de date (`scena_setDataSource`); sondează `scena_live` cu rolul `organizator` | Nu vede pagina de stare, nu schimbă comutatoarele (acțiunea de server refuză), nu scrie în modul doar-citire, nu poate apela `scena_wall` |
| Post (rol legat de un post al organigramei) | Doar operațiile de Event Control din domeniul postului lui | Sondează `scena_live` cu rolul `post`; citește `scena_control` și derivatele doar pentru partea lui | Nu schimbă ceasul demo și nici sursa de date (primește codul `NEAUTORIZAT`); în modul doar-citire nu scrie |
| Echipă | `scena_live`, `scena_teamTasks`, `scena_takeTeamTask`, `scena_finishTeamTask` | Sondează evenimentele rolului ei | Nimic altceva din GraphQL |
| Client (cumpărător) | Operațiile magazinului, ale campaniilor, ale lansării, ale programului, ale locației și ale anunțurilor, doar pe biletele lui | Sondează `scena_live` cu rolul `client` și, opțional, cu codul de bare al biletului lui | Nu vede nimic despre alte bilete; în modul doar-citire nu scrie |
| Artist | `scena_live`, `scena_programme`, `scena_reportFromArtist`, operațiile Studio ale propriului act | Sondează `scena_live` cu rolul `artist` și subiectul propriului act | Doar propriul act |
| Marketing | Nicio operație GraphQL | Lucrează prin rutele proprii ale studioului | `scena_*` este refuzat pentru acest rol |
| Fără sesiune | Nimic | Ruta GraphQL răspunde 401 | |

Cine schimbă ce în starea operațională: **numai proprietarul** (sesiunea cu parola) schimbă comutatoarele de urgență și limba lui QM și vede pagina de stare. Organizatorul, oricare alt rol și lipsa sesiunii primesc refuz, atât pe pagină, cât și la acțiunea de server.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Modulul nu are un cadru propriu: elementele lui apar în cadrele modulelor care îl folosesc.
<!-- figma-end -->

Modulul nu are rute de pagină proprii. Suprafețele vizibile pe care le guvernează sunt: editorul de interogări (opțional), indicatorul „Sistem”, bannerul „doar citire”, panoul „Comutatoare de urgență” de pe `/regie`, pagina `/regie/stare`, pilula de prospețime și notificările live, comutatorul „Sursă date” și chip-ul de date din Event Control. Panoul de comutatoare, pagina de stare și comutatorul de sursă sunt descrise aici în întregime, ca datele și regulile din secțiunile 4 și 5 să aibă ecranul lor; paginile `/regie` și `/control` care le găzduiesc sunt construite în modulele [37](37-regie-scenarii.md) și [08](08-event-control.md), care folosesc contractul de aici.

### 3.1 Editorul de interogări (`/api/graphql`, adresa goală)

Scop: o pagină de încercat interogări, doar pentru proprietar. Este pagina standard a serverului GraphQL (un editor de tip GraphiQL). Este opțională: dacă echipa nu o construiește, adresa goală trebuie totuși să dea 403 pentru orice rol.

- Se deschide cu GET pe `/api/graphql`, fără parametrul `query`.
- Proprietarul primește editorul. Orice rol primește 403 cu mesajul „Rolul tău nu are voie să facă asta.” Fără sesiune: 401 „Neautorizat. Intră mai întâi cu parola sau cu un cod.”
- Pagina inițială proprie (landing page) a serverului GraphQL este oprită.
- Stări: nu are stare de gol, de încărcare sau de telefon proprii (este o unealtă de dezvoltare, nu se proiectează pentru telefon).

### 3.2 Indicatorul „Sistem” (antetul Event Control, doar proprietar)

- Poziție: în antetul paginii Event Control, lângă celelalte indicatoare mici. Îl randează pagina doar pentru proprietar; ruta din spatele lui răspunde 403 oricui altcuiva.
- Aspect: o pastilă mică cu un punct colorat și textul „Sistem” / „System” (cheia `ops.chip.label`). Atribute: `data-testid="ops-chip"`, `data-level` cu una din valorile `ok`, `amber`, `red`.
- Culoare: punctul este verde-gri cât e `ok`, galben la `amber`, roșu la `red`.
- Titlu (tooltip) și etichetă pentru cititoare de ecran: „<mesajul nivelului>. Deschide pagina de stare” iar eticheta este „Sistem: <mesajul nivelului>”. Mesajele nivelurilor: `ok` „Sistemul funcționează normal” / „The system works normally”; `amber` „Atenție: un comutator e activ sau un serviciu are probleme” / „Attention: a switch is on or a service has a problem”; `red` „Problemă: magazia de date nu răspunde sau modul doar-citire e pornit” / „Problem: the data store does not answer or read-only mode is on”. Textul din tooltip se încheie cu „Deschide pagina de stare” / „Open the status page”.
- Acțiune: clic duce la `/regie/stare`.
- Comportament: citește `GET /api/regie/stare?nivel=1` la încărcare, apoi la fiecare 15 secunde, doar cât fila e vizibilă, și imediat când se emite evenimentul de browser `scena:ops-changed` (îl emite panoul de comutatoare după fiecare schimbare). Un răspuns care nu e 200 sau nu poartă un nivel valid lasă indicatorul neschimbat. Pornește pe `ok`.

### 3.3 Bannerul „doar citire” (pe toate paginile)

- Poziție: o bandă în capul fiecărei pagini, sub antet, vizibilă oricărei sesiuni conectate. Nu se arată pe pagina de intrare cu parolă (o sesiune fără drept primește 401 de la rută și bannerul tace).
- Text: „Modul doar-citire e pornit: nimeni în afară de proprietar nu poate schimba date acum.” / „Read-only mode is on: nobody but the owner can change data right now.” (cheia `ops.readOnly.banner`).
- Atribute: `role="status"`, `data-testid="readonly-banner"`. Ascuns în panourile încadrate ale peretelui regiei.
- Comportament: citește `GET /api/regie/modul` la încărcare și la fiecare 10 secunde (doar cât fila e vizibilă) și imediat la evenimentul `scena:ops-changed`. Se arată doar când răspunsul spune `read_only` adevărat. Offline: păstrează ce arăta.

### 3.4 Panoul „Comutatoare de urgență” (secțiunea `#comutatoare` din `/regie`)

- Poziție: filă în pagina `/regie`, eticheta scurtă a filei „Comutatoare” / „Switches”, cu `data-testid="ops-section"`; titlul panoului „Comutatoare de urgență” / „Emergency switches” (id `comutatoare`).
- Pentru proprietar: o frază de introducere „Se schimbă imediat, pe toate instanțele, fără o nouă instalare. Doar proprietarul le vede și le schimbă; fiecare schimbare se scrie în jurnal.” / „They change at once, on every instance, without a new deploy. Only the owner sees and changes them; every change is written in the journal.”, lista de cinci cartonașe (`data-testid="switches"`) și dedesubt legătura „Starea scenei” / „Stage status” către `/regie/stare` (`data-testid="ops-status-link"`).
- Pentru oricine altcineva (organizator): în loc de listă, textul „Comutatoarele de urgență și pagina de stare sunt doar pentru proprietar, cel care a intrat cu parola.” / „The emergency switches and the status page are for the owner only, who entered with the password.” (`data-testid="ops-owner-only"`).
- Un cartonaș pe comutator, în ordinea: `ai_off`, `voice_off`, `emitter_off`, `clock_paused`, `read_only`. Fiecare cartonaș (`data-testid="switch-<id>"`, `data-on="true"` sau `"false"`) are, de sus în jos:
  1. Titlul și o insignă de stare (`data-testid="switch-<id>-state"`): „Activ” / „On” sau „Inactiv” / „Off”.
  2. Butonul (`data-testid="switch-<id>-toggle"`, `aria-pressed` egal cu starea): „Activează” / „Turn on” când e inactiv, „Dezactivează” / „Turn off” când e activ. Dezactivat cât durează o schimbare.
  3. Descrierea (ce face comutatorul), din tabelul de mai jos.
  4. Linia „cine și când” (`data-testid="switch-<id>-by"`): „Nu a fost schimbat niciodată.” / „Never changed.” sau „Schimbat de proprietar, <data și ora locală>.” / „Changed by the owner, <date and time>.”.
- Titlurile și descrierile:

| Comutator | Titlu RO | Titlu EN | Descriere RO | Descriere EN |
|---|---|---|---|---|
| `ai_off` | Fără model (Claude) | No model (Claude) | Nimic nu mai cheamă modelul. QM, asistentul de bilet, rezumatul „Ce arde azi”, ofertele și citirea documentelor răspund cu varianta lor fără model și spun asta pe ecran. | Nothing calls the model any more. QM, the ticket assistant, the "What is burning today" summary, the offers and the reading of documents answer with their own variant without the model, and say so on screen. |
| `voice_off` | Fără vocea ElevenLabs | No ElevenLabs voice | QM vorbește cu vocea browserului, cu mesajul pe care îl arată deja când vocea serviciului nu răspunde. Nu se mai trimite nimic la ElevenLabs. | QM speaks with the browser voice, with the notice it already shows when the voice service does not answer. Nothing is sent to ElevenLabs any more. |
| `emitter_off` | Fără emițătorul de evenimente | No event emitter | Emițătorul demo se oprește și nu mai poate fi pornit. Nu mai intră evenimente simulate în Live până nu dezactivezi comutatorul. | The demo emitter stops and cannot be started. No simulated events enter Live until you turn the switch off. |
| `clock_paused` | Ceasul simulării oprit | Simulation clock paused | Ora simulată rămâne pe loc, la momentul în care activezi comutatorul. Harta, programul și simularea nu mai înaintează. Când îl dezactivezi merg mai departe din același loc. | The simulated time stays where it was when you turn the switch on. The map, the programme and the simulation stop moving. When you turn it off they carry on from the same place. |
| `read_only` | Doar citire | Read only | Nimeni în afară de proprietar nu mai poate schimba nimic: orice modificare a unui organizator, a unui post sau a unui client e refuzată. Pe toate paginile apare un banner. | Nobody but the owner can change anything: any change by an organiser, a post or a client is refused. A banner shows on every page. |

- Acțiune: un clic pe buton cheamă acțiunea de server „schimbă comutatorul” cu id-ul și starea cerută; la succes, cartonașul trece pe starea nouă, linia „cine și când” se actualizează, se emite evenimentul `scena:ops-changed`. Mesaje (`data-testid="switch-error"`, `role="alert"`, text în culoarea de eroare): „Doar proprietarul poate schimba comutatoarele.” / „Only the owner can change the switches.” pentru oricine nu e proprietar; „Comutatorul nu s-a putut schimba. Încearcă din nou.” / „The switch could not be changed. Try again.” la id necunoscut sau la eșec. Mesajele de succes (nu se afișează în cartonaș, vin din acțiune): „Comutatorul e activ.” / „The switch is on.” și „Comutatorul e inactiv.” / „The switch is off.”.
- Stări: gol nu există (mereu cinci cartonașe); încărcare: pagina e randată pe server; eroare: linia de mai sus; telefon (sub 768 px): cartonașele se așază unul sub altul pe toată lățimea, butonul rămâne vizibil sub titlu; fără drept: textul pentru organizator de mai sus.

### 3.5 Pagina „Starea scenei” (`/regie/stare`)

Pagina proprietarului care spune ce merge și ce nu pe instanța la care e conectat. Titlul filei de browser este „Starea scenei”. Se citește mereu proaspăt (la fiecare deschidere). Pagina verifică accesul cu pagina-țintă „stare” (numai proprietarul).

De sus în jos:

1. Antet: titlul „Starea scenei” / „Stage status”; subtitlul „Ce merge și ce nu, pe această instanță a serverului. Doar proprietarul o vede. Nu conține chei, texte trimise sau nume de oameni.” / „What works and what does not, on this instance of the server. Only the owner sees it. It holds no keys, no text that was sent and no names of people.”; o insignă de nivel (`data-testid="stare-level"`): „Totul merge” / „All good” (ton `ok`), „Atenție” / „Attention” (ton `warn`), „Problemă” / „Problem” (ton `scarlet`); butonul-legătură „Înapoi la Regie” / „Back to Regie” către `/regie#comutatoare`. Elementul rădăcină are `data-testid="stare"` și `data-level` egal cu nivelul.
2. Un rând de patru cifre: „Mărimea datelor” / „Size of the data” (valoarea în KB cu zero zecimale, indiciul „<n> înregistrări, <journal> intrări în jurnal” / „<n> records, <journal> journal entries”); „Verificare rapidă” / „Quick check” (valoarea „răspunde (<ms> ms)” / „answers (<ms> ms)” sau „nu răspunde” / „does not answer”, indiciul este numele locului de păstrare); „Model, în ultima oră pe această instanță” / „Model, in the last hour on this instance” (numărul de apeluri, indiciul „<total> apeluri, <failed> căzute, <fallback> răspunsuri date fără model” / „<total> calls, <failed> failed, <fallback> answers given without the model”); „Comutatoare active” / „Switches that are on” (numărul lor, indiciul „niciunul” / „none” sau titlurile lor despărțite prin virgulă).
3. Coloana laterală (lângă conținut pe ecran lat, sub el pe telefon): panoul „QM vorbește” / „QM speaks” (secțiunea 3.5.1); panoul „Comutatoare active” cu textul (`data-testid="stare-switches"`) „niciunul” sau lista de titluri; panoul „Copiile de siguranță (ultimele 3)” / „Backup copies (the last 3)” (`data-testid="stare-backups"`): fie „încă nu s-a făcut niciuna: se face una înainte de fiecare „Pornește de la zero”” / „none yet: one is made before every "Start from zero"”, fie o listă cu câte un rând „<data și ora>, <records> înregistrări, <journal> intrări în jurnal” / „<at>, <records> records, <journal> journal entries”.
4. Panoul „Magazia de date” / „The data store” cu rândurile (listă de definiții):
   - „Unde sunt păstrate datele” / „Where the data is kept” (`stare-backend`): „Supabase (baza de date de pe internet)” / „Supabase (the database on the internet)”, „Fișier pe acest calculator” / „A file on this computer”, „Doar în memorie (se pierd la oprire)” / „In memory only (lost when it stops)”.
   - „Rândul folosit” / „The row in use” (`stare-row`): numele rândului în text de cod pe Supabase, altfel „nu se aplică” / „not applicable”.
   - „Mărimea datelor” (`stare-size`): „<KB> KB, <n> înregistrări, <journal> intrări în jurnal”.
   - Numai pe Supabase, „Jurnalul vechi” / „Older journal” (`stare-journal`) cu o insignă (`stare-journal-state`, ton galben la `fallback`, altfel ok): `idle` „tot jurnalul e încă în rândul de date” / „the whole journal is still in the data row”; `ok` „<n> intrări vechi sunt păstrate în tabelul scena_journal, cele noi rămân în rând” / „<n> older entries are kept in the scena_journal table, the newest stay in the row”; `fallback` „tabelul scena_journal nu răspunde sau nu există: jurnalul rămâne în rând și nu se pierde nimic, se reîncearcă singur” / „the scena_journal table does not answer or does not exist: the journal stays in the row and nothing is lost, it retries by itself”.
   - „Versiunea” / „Version” (`stare-version`): numărul sau „nu se numără aici” / „not counted here” (fișier și memorie nu au versiune).
   - „Ultima scriere reușită (de pe această instanță)” / „Last successful write (from this instance)” (`stare-lastwrite`): data și ora locală sau „încă niciuna” / „none yet”.
   - „Verificare rapidă” (`stare-health`): insignă verde „răspunde (<ms> ms)” sau roșie „nu răspunde”.
5. Secțiune pliabilă „Chei și servicii” / „Keys and services”: trei cartonașe (`stare-svc-anthropic`, `stare-svc-elevenlabs`, `stare-svc-store`) cu titlurile „Model (Anthropic)” / „Model (Anthropic)”, „Voce (ElevenLabs)” / „Voice (ElevenLabs)”, „Magazia de date” / „The data store”. Primele două au o insignă (`stare-key-anthropic`, `stare-key-elevenlabs`): „cheie setată” / „key set” (ton ok) sau „cheie lipsă” / „no key”. Sub titlu: „ultima reușită: <data sau „încă niciuna”>. ultima cădere: <data sau „încă niciuna”>. felul erorii: <clasa>.” / „last success: ... last failure: ... kind of error: ...”.
6. Secțiune pliabilă „Model, în ultima oră pe această instanță” cu textul (`stare-model`) „<total> apeluri, <failed> căzute, <fallback> răspunsuri date fără model”.
7. Secțiune pliabilă „Emițătorul de evenimente” / „The event emitter” cu textul (`stare-emitter`): pornit „rulează, ultimul semnal <data>, <n> trimise” / „running, last beat <at>, <n> sent”, altfel „oprit” / „off”; dacă ultima bătaie a avut o eroare se adaugă „ultimul semnal a avut o eroare.” / „the last beat had an error.”.
8. Secțiune pliabilă „Ceasul de pe ecranele Live” / „The clock of the Live screens” cu textul (`stare-clock`, `data-mode` este `paused`, `moved` sau `utc`):
   - `utc` (ora reală): „Pe ora reală, ecranele care urmează ceasul scenei (Event Control, programul, QM) citesc ora UTC, nu ora Bucureștiului: acum arată <shown>, iar în București e <bucharest> (<hours> h în urmă). Ca să arate ora din sală, alege în Event Control, la „Ceas demo”, o zi din program și ora de acum din București.” / „On the real clock, the screens that follow the stage clock (Event Control, the line-up, QM) read the UTC hour, not the hour in Bucharest: now they show <shown> while it is <bucharest> in Bucharest (<hours> h behind). To show the hour of the room, pick in Event Control, under "Demo clock", a day of the line-up and the current hour in Bucharest.”
   - `moved`: „Ceasul demo e mutat: ecranele arată <shown>, iar în București e <bucharest>. În Event Control, „Ceas demo” îl pune la loc pe „Ora reală”.” / „The demo clock is moved: the screens show <shown> while it is <bucharest> in Bucharest. In Event Control, "Demo clock" puts it back on "Real time".”
   - `paused`: „Ceasul simulării e oprit la <shown> (în București e <bucharest>). Se pornește din comutatorul „Ceasul simulării oprit”.” / „The simulation clock is stopped at <shown> (it is <bucharest> in Bucharest). It starts again with the switch "Simulation clock stopped".”
   - <hours> este diferența în ore (2 iarna, 3 vara).
9. La capăt, o notă: „Pe această instanță: pornită <data>. Cifrele de mai sus sunt ale ei; alte instanțe își țin ale lor.” / „On this instance: started <at>. The numbers above are its own; other instances keep theirs.”

Clasele de eroare afișate (textul pentru „felul erorii”): `timeout` „timp depășit” / „timed out”; `network` „rețea” / „network”; `rate_limit` „prea multe cereri” / „too many requests”; `auth` „cheie respinsă” / „key refused”; `server` „eroare la serviciu” / „service error”; `bad_request` „cerere respinsă” / „request refused”; `refused` „refuz” / „refusal”; `switched_off` „oprit de proprietar” / „switched off by the owner”; `conflict` „conflict de versiune” / „version conflict”; `other` „altă eroare” / „other error”; fără eroare „nicio eroare” / „no error”. Butonul „Reîncarcă” / „Reload” (cheia `ops.status.refresh`) există în dicționar; nu are un loc pe pagina actuală și poate lipsi.

Stări: gol nu există; încărcare: schelet de pagină cât se citește; eroare: dacă magazia nu răspunde, pagina cade pe eroarea generală a serverului (ruta API dă 503, vezi secțiunea 5.13); telefon (sub 768 px): coloana laterală trece sub conținut, rândurile de definiții devin o singură coloană; fără drept: orice rol este oprit de verificarea accesului (403), fără sesiune merge la intrarea cu parolă.

#### 3.5.1 „QM vorbește” (setarea limbii lui QM)

- Titlul panoului „QM vorbește” / „QM speaks”, nota „Limba în care QM răspunde, în text și cu vocea, pe Event Control, oricare ar fi limba site-ului. Poți vorbi sau scrie în română sau în engleză: QM te înțelege în ambele.” / „The language QM answers in, in text and with the voice, on Event Control, whatever language the site is in. You may speak or write in Romanian or English: QM understands both.”
- Două butoane (grup, `data-testid="qm-lang-en"` și `data-testid="qm-lang-ro"`): „English” / „English” și „Română” / „Romanian”. Cel ales are `aria-pressed` adevărat. Rădăcina `data-testid="qm-lang"` cu `data-value` egal cu `en` sau `ro`.
- Sub butoane: „Microfonul serverului recunoaște singur româna sau engleza.” / „The server microphone recognises Romanian or English on its own.”
- Acțiune: clic cheamă acțiunea „schimbă limba lui QM”. Eroare (rol altul decât proprietar sau limbă necunoscută): „Limba nu s-a putut schimba. Încearcă din nou.” / „The language could not be changed. Try again.” sau pentru non-proprietar „Doar proprietarul poate schimba comutatoarele.”. Succes: „Gata. QM răspunde de acum în limba aleasă.” / „Done. QM now answers in the chosen language.”.
- Implicit este `en` până când proprietarul alege.

### 3.6 Pilula de prospețime și notificările live

- **Pilula** (`data-testid="live-dot"`) apare în antetul fiecărui ecran care sondează. Are un punct colorat (sau un triunghi de avertizare când datele sunt vechi) și un text care spune doar ce știe sondajul. Titlul (tooltip): `live.on` „Se actualizează singur” / „Updates by itself” când e bine, `live.off` „Conexiunea s-a întrerupt, încerc din nou” / „The connection dropped, trying again” când nu, iar la date vechi „Ce vezi pe ecran poate fi depășit: nu au mai sosit date. Încerc din nou.” / „What you see may be out of date: no data has arrived. Trying again.”. Textul pentru cititoare de ecran, în regiunea `aria-live="polite"`: „Conexiunea merge, ecranul se actualizează.” / „The connection works, the screen is updating.”, „Conexiunea s-a întrerupt, încerc din nou.” / „The connection dropped, trying again.”, „Datele de pe ecran sunt vechi.” / „The data on screen is old.”. Pilula nu spune niciodată „Live” (cuvântul îl spune doar sursa de date).
- Cele șase stări și textul lor: `connecting` „se conectează…” / „connecting…”; `fresh` „actualizat acum <n> s” / „updated <n> s ago”; `refreshing` „se actualizează…” / „updating…”; `paused` „în pauză” / „paused”; `reconnecting` „se reconectează…” / „reconnecting…”; `stale` „date vechi de <n> s” / „data <n> s old” sau, de la 120 de secunde, „date vechi de <n> min” / „data <n> min old” (minute întregi, rotunjite în jos).
- Pilula simplă a peretelui regiei (același `data-testid="live-dot"`): „se actualizează” / „updating” sau „conexiune întreruptă” / „connection lost” (cheile `ctl.online`, `ctl.offline`).
- **Notificările** (`data-testid="live-toasts"`, regiune `aria-live="polite"`, fixă, centrată sus, lățime cel mult 24 rem și 92% din ecran): maximum 3 odată; fiecare (`data-testid="live-toast"`, o legătură către `href` al evenimentului) arată pe un rând „Cue Drop” și ora în București „HH:MM”, apoi titlul, apoi detaliul (cel mult două rânduri). Cele mai vechi, când sunt mai multe, se strâng la titlu (atributul `data-folded`). Fiecare dispare singură după 8 secunde (cea mai veche prima) și la clic (clic merge la legătură și o închide). Poziția de sus pornește sub antetul paginii, dar nu mai jos de o treime din înălțime (minimum 12 px); o pagină care are un antet propriu ce trebuie să rămână liber (Event Control) își poate fixa începutul notificărilor mai jos.
- Textele notificărilor sunt în română în date și se traduc în engleză de modulul 03 prin glosar (nu aici).

### 3.7 „Sursă date” și chip-ul de date (Event Control)

- **Comutatorul „Sursă date”** (`data-testid="source-picker"`, `data-source` cu `simulator` sau `live`): un control segmentat cu eticheta „Sursă date” / „Data source” și două opțiuni: „Simulare” / „Simulation” (`data-testid="source-simulator"`, ton de avertizare cât e activă) și „Live” / „Live” (`data-testid="source-live"`). Îl primesc doar proprietarul și organizatorul (serverul refuză pe oricine altcineva). Un clic pe opțiunea deja activă nu face nimic. Un clic pe cealaltă o dezactivează cât durează cererea `scena_setDataSource`, apoi cere ecranului să se citească din nou. Pe `simulator` tooltip-ul spune „Toate numerele de pe acest ecran sunt inventate pentru demonstrație (date simulate).” / „Every number on this screen is made up for the demo (simulated data).”.
- **Chip-ul de date** (`data-testid="data-chip"`, `data-source`, `data-stale` cu `true` când tonul e stacojiu): textele (RO / EN):
  - sursa `simulator`: „Simulare” / „Simulation”, ton de avertizare, tooltip ca mai sus;
  - `live` fără niciun eveniment primit: „Live · fără date” / „Live · no data”, ton stacojiu, tooltip „Sursa live nu a primit încă niciun eveniment.” / „The live source has not received any event yet.”;
  - `live`, ultimul eveniment mai vechi decât pragul de învechire (implicit 120 s): „Live · fără date de <n> s” sau „... <n> min” / „Live · no data for <n> s”, ton stacojiu, tooltip „Ultimul eveniment a sosit acum <n> s.” / „The last event arrived <n> s ago.”;
  - `live`, proaspăt: „Live · acum <n> s” / „Live · <n> s ago”, ton ok, tooltip „Numerele vin din evenimentele primite.” / „The numbers come from the events received.”; cu sursa mixtă (unele canale tac): „Live (mixt) · acum <n> s” / „Live (mixed) · <n> s ago” și tooltip-ul primește „ Nu au trimis nimic în ultimele minute: <canale>. Cifrele lor sunt estimate sau din ora de început.” / „ Nothing sent in the last few minutes: <channels>. Their numbers are estimates or from the starting hour.” cu canalele „porți”, „plăți”, „stoc”, „locație” / „gates”, „payments”, „stock”, „location”.
  - Contorul trece de la secunde la minute de la 60 de secunde în sus și se mișcă la fiecare secundă pe ecran, între două sondaje.
- **Nota de date** (`data-testid="data-notice"`, `role="status"`, sub bara de sus, text stacojiu): apare doar în cazurile stacojii: „Sursa live nu a primit încă niciun eveniment, deci nu e nimic de arătat. Pornește emițătorul din Regie sau conectează porțile, cashless-ul și aplicația.” / „The live source has not received any event yet, so there is nothing to show. Start the emitter in Regie or connect the gates, the cashless system and the app.” și „Nu au mai sosit evenimente de <n> s. Cifrele de mai jos sunt ultimele primite, nu cele de acum.” / „No events for <n> s. The numbers below are the last ones received, not the current ones.”.
- **Prospețimea ecranului Event Control** (`data-testid="room-fresh"`): „actualizat acum <n> s” / „updated <n> s ago” (de la 120 s: „actualizat acum <n> min” / „updated <n> min ago”), „se încarcă” / „loading” înainte de primul răspuns, „conexiune întreruptă” / „connection lost” când sondajul a căzut; titlul „Starea tehnică a ecranului: când au sosit ultimele date. Nu spune nimic despre festival.” / „The technical status of the screen: when the last data arrived. It says nothing about the festival.”.

### 3.8 Ce nu are acest modul pe ecran

Ceasul demo se alege în Event Control la „Ceas demo” (zi și oră), cursorul de timp și butonul „Lucrează de aici” sunt în modulul [08](08-event-control.md); contractul lor (operații, coduri de eroare, reguli) este în secțiunile 5.9 și 5.10 de aici.

## 4. Date

Acest modul deține forma documentului unic, jurnalul, contoarele, comutatoarele și înregistrările platformei de bilete. Formele detaliate ale colecțiilor celorlalte module sunt în fișierele lor; aici se dau numele, cheia și rolul fiecăreia, ca [../04-date.md](../04-date.md) să poată fi construit din această secțiune. Convenții: momentele sunt texte ISO 8601 în UTC (de exemplu `2026-12-12T16:00:00.000Z`); datele calendaristice sunt `AAAA-LL-ZZ`; banii sunt numere întregi de bani; `synthetic` este adevărat pe tot ce este inventat pentru demo.

### 4.1 Documentul unic („magazia”)

Magazia este un obiect cu 78 de colecții și un jurnal. O **colecție** este o hartă cheie-text către valoare, cu aceste operații: citește după cheie, scrie, are cheia, șterge, listează perechile, listează valorile, numără. Ordinea listării este ordinea primei inserări a cheii (o scriere peste o cheie existentă nu o mută). Orice scriere sau ștergere într-o colecție, și orice adăugare în jurnal, anunță proprietarul magaziei (fișierul se rescrie, copia la distanță se marchează „nesalvată”, numărul de schimbări crește). Încărcarea în bloc a unui instantaneu și golirea în bloc nu anunță pe nimeni: proprietarul este anunțat o singură dată, la sfârșit.

Magazia poate avea un câmp opțional `event_id`: este setat doar pe „vederea” unui eveniment pregătit (`ev1`, vezi [05 Evenimente](05-evenimente.md)), unde id-urile linkurilor de telefon încep cu el. Pe magazia reală lipsește.

### 4.2 Lista celor 78 de colecții

Numele sunt cele ale cheilor din instantaneul salvat (în ordinea în care apar în el). „Grup de resetare” este grupul în care „Pornește de la zero” ([04](04-start-reset.md)) arată rândurile colecției; `ops` și `handoff_seen` nu sunt atinse de resetare.

| # | Colecție | Cheia | Ce ține | Grup de resetare | Modul |
|---|---|---|---|---|---|
| 1 | `products` | sku | Catalogul de bilete și produse (secțiunea 4.3) | orders | [24](24-magazin-cos-plata.md) |
| 2 | `carts` | id-ul coșului | Coșurile de cumpărături | orders | [24](24-magazin-cos-plata.md) |
| 3 | `orders` | numărul comenzii (`SCN-<număr>`) | Comenzile plasate | orders | [24](24-magazin-cos-plata.md) |
| 4 | `tickets` | codul de bare | Biletele emise | orders | [24](24-magazin-cos-plata.md), [25](25-bilet-locatie.md) |
| 5 | `fans` | id-ul fanului | Profilul de fan (de cumpărător) | orders | [26](26-frontrow-nucleu.md), [24](24-magazin-cos-plata.md) |
| 6 | `rules` | id-ul regulii | Regulile extrase din documente, confirmate sau în așteptare | support | [18](18-juridic.md) |
| 7 | `benefits` | id-ul beneficiului | Beneficiile oferibile (upgrade, camping, transport, fast lane etc.) | support | [20](20-recomandari-suport.md) |
| 8 | `documents` | id-ul documentului | Documentele încărcate | support | [18](18-juridic.md) |
| 9 | `coupons` | codul cuponului cu litere mari | Valoarea este proprietarul (un id de fan sau `promo:demo`) | orders | [24](24-magazin-cos-plata.md) |
| 10 | `installment_plans` | id-ul planului (`PLAN-<număr comandă>`) | Planurile de plată în rate | orders | [24](24-magazin-cos-plata.md) |
| 11 | `cases` | id-ul cazului | Cazurile de suport | support | [20](20-recomandari-suport.md) |
| 12 | `campaigns` | id-ul campaniei | Campaniile de clipuri | campaigns | [32](32-campanii-clipuri.md) |
| 13 | `participants` | `<id campanie>\|<id fan>` | Participanții la campanii | campaigns | [32](32-campanii-clipuri.md) |
| 14 | `accounts` | `<platformă>:<id extern>` | Conturile conectate (un cont extern nu poate fi stocat de două ori) | campaigns | [32](32-campanii-clipuri.md) |
| 15 | `clips` | id-ul clipului | Clipurile înregistrate | campaigns | [32](32-campanii-clipuri.md) |
| 16 | `snapshots` | `<id clip>#<număr de ordine>` | Citirile de vizualizări ale clipurilor (nu are legătură cu instantaneul magaziei); doar se adaugă | campaigns | [32](32-campanii-clipuri.md) |
| 17 | `priorities` | golul (tipul de lipsă) | Prioritățile ofertelor | support | [20](20-recomandari-suport.md) |
| 18 | `offers` | id-ul ofertei (fan, gol, articol) | Ofertele făcute fanilor | support | [20](20-recomandari-suport.md) |
| 19 | `launch` | `state` | Comutatorul lansării (activă sau nu) | orders | [23](23-lansare-anti-frauda.md) |
| 20 | `queue` | id-ul sesiunii | Coada de așteptare | orders | [23](23-lansare-anti-frauda.md) |
| 21 | `counters` | numele contorului | Numere de ordine și versiuni de semănare (secțiunea 4.6) | counters | acest modul |
| 22 | `risk_rules` | id-ul regulii | Doar regulile de risc schimbate de un organizator; restul vin din valorile implicite | orders | [23](23-lansare-anti-frauda.md) |
| 23 | `risk_config` | `thresholds` | Pragurile de risc | orders | [23](23-lansare-anti-frauda.md) |
| 24 | `attempts` | id-ul coșului | Încercările de cumpărare cu scorul lor | orders | [23](23-lansare-anti-frauda.md) |
| 25 | `slots` | id-ul slotului | Sloturile programului de test | logistics | [19](19-logistica-program.md) |
| 26 | `suppliers` | id-ul furnizorului | Furnizorii | logistics | [19](19-logistica-program.md) |
| 27 | `transports` | id-ul transportului | Transporturile | logistics | [19](19-logistica-program.md) |
| 28 | `tasks` | id-ul sarcinii | Sarcinile logistice | logistics | [19](19-logistica-program.md) |
| 29 | `notifications` | id-ul notificării | Notificările către bilete | support | [19](19-logistica-program.md) |
| 30 | `drafts` | `launch:<codul magazinului>` | Ciornele „Lansare într-o zi” | orders | [23](23-lansare-anti-frauda.md) |
| 31 | `reports` | id-ul raportului | Ce a spus un artist organizatorului | support | [21](21-siguranta-publicului.md) |
| 32 | `team_tasks` | id-ul sarcinii | Ce au cerut echipelor deciziile organizatorului | support | [21](21-siguranta-publicului.md) |
| 33 | `choices` | `<id raport>\|<cod de bare>` | Răspunsul unui bilet la o înștiințare | support | [21](21-siguranta-publicului.md) |
| 34 | `scenario_runs` | `current` | Scenariul care rulează sau a rulat ultimul | scenarios | [37](37-regie-scenarii.md) |
| 35 | `directions` | id-ul direcției | Cele 12 direcții ale organigramei | structure | [06](06-structura-decizii.md) |
| 36 | `departments` | id-ul departamentului | Cele 84 de departamente | structure | [06](06-structura-decizii.md), [13](13-departamente-echipa.md) |
| 37 | `subdepartments` | id-ul subdepartamentului | Cele 168 de subdepartamente | structure | [06](06-structura-decizii.md) |
| 38 | `posts` | id-ul postului | Cele 959 de posturi (se împachetează la salvare, secțiunea 4.4) | structure | [06](06-structura-decizii.md) |
| 39 | `work_points` | id-ul punctului | Cele 48 de puncte de lucru | structure | [06](06-structura-decizii.md) |
| 40 | `procedures` | id-ul procedurii | Cele 8 proceduri live | structure | [06](06-structura-decizii.md) |
| 41 | `decisions` | id-ul deciziei | Registrul deciziilor; doar se adaugă | structure | [06](06-structura-decizii.md) |
| 42 | `control` | `state` | Starea mică a Event Control (șuvoaie, oameni trimiși, pârghii, realimentări, decalajul ceasului, sursa de date) | control | [08](08-event-control.md) |
| 43 | `programme` | id-ul setului | Programul real al festivalului (scenă, artist, început); sfârșiturile se derivă, nu se stochează | control | [08](08-event-control.md), [19](19-logistica-program.md) |
| 44 | `locatie` | adresa cumpărătorului | Acordul de locație, codul de prieten și codurile adăugate; niciodată o poziție | people | [25](25-bilet-locatie.md) |
| 45 | `firms` | id-ul firmei | Contractorii inventați (coduri fiscale `DEMO-`) | money | [15](15-firme-contracte.md) |
| 46 | `contracts` | id-ul contractului | Contractele | money | [15](15-firme-contracte.md) |
| 47 | `invoices` | id-ul facturii | Facturile | money | [16](16-facturi-bugete-stoc-salarizare.md) |
| 48 | `budgets` | id-ul departamentului | Ce poate cheltui un departament | money | [16](16-facturi-bugete-stoc-salarizare.md) |
| 49 | `stock_moves` | id-ul mișcării | Livrări, corecții și pierderi de stoc; doar se adaugă | money | [16](16-facturi-bugete-stoc-salarizare.md) |
| 50 | `stock_requests` | id-ul cererii | Cererile de marfă, cu decizia înregistrată | money | [16](16-facturi-bugete-stoc-salarizare.md) |
| 51 | `threads` | id-ul firului | Conversațiile legate de un obiect sau între departamente | messages | [11](11-mesaje-jurnal.md) |
| 52 | `messages` | id-ul mesajului | Mesajele (text simplu, cel mult 2000 de caractere); doar se adaugă | messages | [11](11-mesaje-jurnal.md) |
| 53 | `handoffs` | id-ul predării | Sarcinile predate între departamente sau către un post | messages | [11](11-mesaje-jurnal.md) |
| 54 | `msg_seen` | `post:<id>`, `all` sau `department:<id>` | Ce mesaj din fiecare fir a citit fiecare cititor; scris doar la deschidere sau la „marchează citit”, niciodată de un sondaj | messages | [11](11-mesaje-jurnal.md) |
| 55 | `structure_drafts` | id-ul ciornei | Ciorne de structură pentru alt eveniment (șablon plus modificări) | structure | [06](06-structura-decizii.md) |
| 56 | `structure_snapshots` | `latest` | Structura de dinainte de ultima ciornă aplicată | structure | [06](06-structura-decizii.md) |
| 57 | `studio_consents` | id-ul acordului | Acordul unui artist pentru Studio; doar se retrage | studio | [29](29-studio-artisti.md) |
| 58 | `studio_scans` | id-ul scanării | Nume, mărimi și amprente de fișiere, niciodată imagini | studio | [29](29-studio-artisti.md) |
| 59 | `studio_models` | id-ul modelului | Un identificator și un nume | studio | [29](29-studio-artisti.md) |
| 60 | `studio_clips` | id-ul clipului | Descrierea unui clip machetă și traseul lui | studio | [29](29-studio-artisti.md) |
| 61 | `teren` | `state` | Oamenii de pe teren: cereri și răspunsuri, prezențe, rapoarte, anunțuri, linkurile codurilor QR ale posturilor; mică și curățată | control | [14](14-acreditari-poarta-teren.md) |
| 62 | `siguranta` | `state` | Evacuările și pragurile de densitate | control | [21](21-siguranta-publicului.md) |
| 63 | `oameni` | `state` | Oamenii aduși de organizator (manual sau CSV) și invitațiile lor; un singur rând, niciodată scris de un sondaj | people | [12](12-oameni.md) |
| 64 | `evenimente` | id-ul evenimentului (`ev1`) | Evenimentele pregătite pe lângă evenimentul demo activ | events | [05](05-evenimente.md) |
| 65 | `bucla_links` | codul linkului | Linkurile urmărite ale clipurilor aprobate | bucla | [33](33-bucla.md) |
| 66 | `bucla_opens` | `o-<număr>` | Deschideri numărate; plafonat; o repetare în aceeași oră nu se scrie | bucla | [33](33-bucla.md) |
| 67 | `bucla_perks` | id-ul fanului | Ce a hotărât un om despre avantajul unui fan | bucla | [33](33-bucla.md) |
| 68 | `frontrow` | `<fel>:<id>` și `meta` | Frontrow: misiuni, trimiteri, fani, artiști, jurnalul punctelor; doar prin modulul lui | frontrow | [26](26-frontrow-nucleu.md), [27](27-frontrow-feed-shop.md) |
| 69 | `qm_log` | `log` | Ce a întrebat lumea pe QM și ce a făcut (ultimele 500) | control | [10](10-qm.md) |
| 70 | `ops` | `switch:<id>` și `setting:qm_lang` | Comutatoarele de urgență și limba lui QM (secțiunea 4.8) | switches | acest modul |
| 71 | `platform` | `order:<ref comandă>` și `ticket:<ref bilet>` | Oglinda platformei de bilete (secțiunea 4.10) | orders | acest modul, [22](22-integrare-ingestie.md) |
| 72 | `platform_journal` | id-ul evenimentului | Evenimentele de bilete primite; doar se adaugă | orders | acest modul, [22](22-integrare-ingestie.md) |
| 73 | `outbox` | `<tip>:<decizie>` | Intențiile către platformă; doar se adaugă | frontrow | acest modul |
| 74 | `handoff_seen` | `<emitent>:<jti>` | Jetoanele de predare deja folosite (secțiunea 4.10) | switches | [01](01-poarta-roluri-qr.md) |
| 75 | `mesaj_artist` | `profile:<artist>`, `clip:<id>`, `pick:<cod de bare>`, `usage:<zi>` | Mesajul artistului pentru cumpărători | studio | [35](35-mesaj-artist.md) |
| 76 | `prezentare` | `state` | Unde e prezentarea (pasul, ce arată ecranul, propoziția pentru QM) | scenarios | [36](36-prezentare-ecrane.md) |
| 77 | `fan_studio` | `sub:<id>`, `quota:<id fan>:<zi>`, `settings` | Studioul fanilor | studio | [28](28-frontrow-studio-fani.md) |
| 78 | `creatie` | `run:<id>`, `item:<id>`, `request:<id>`, `delegate:<departament>` | Creație pe GPU | studio | [30](30-creatie.md) |

Colecțiile „doar se adaugă” (`snapshots`, `decisions`, `stock_moves`, `messages`, `platform_journal`, `outbox` și jurnalul) nu au vreo operație de editare în aplicație; o resetare le golește odată cu restul.

### 4.3 Înregistrările platformei de bilete (stand-in)

Acestea sunt entitățile pe care gemenul digital le servește prin port (secțiunea 5.12). Sunt scrise de magazinul de demo ([24](24-magazin-cos-plata.md)).

**Produs** (`products`)

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `product_id` | număr întreg | da | id-ul numeric al platformei | 11 |
| `sku` | text | da | cheia | `BEACHPLEASE_2027_GA` |
| `name` | text | da | numele afișat | „BEACH PLEASE 2027: General Access - 5 Days Pass” |
| `sort_order` | număr | da | ordinea de afișare | 11 |
| `ticket_group` | `tickets`, `accommodation` sau nul | da | grupul | `tickets` |
| `price` | bani sau nul | da | nul înseamnă „nu se poate cumpăra” | 87555 |
| `fee_type` | `fixed` sau `percent` | da | felul taxei de rezervare | `fixed` |
| `fee_amount` | număr | da | RON dacă e `fixed`, procent din preț dacă e `percent` (NU bani) | 100 |
| `stock` | număr întreg | da | stocul; peste 100000 în catalogul sursă este un înlocuitor și devine 500 | 500 |
| `stock_synthetic` | adevărat/fals | da | adevărat când stocul era un înlocuitor | adevărat |
| `nr_of_days` | număr sau nul | da | câte zile ține | 5 |
| `special_from_date`, `special_to_date` | dată sau nul | da | fereastra unui preț special | nul |
| `access_right_date_start`, `access_right_date_end` | dată sau nul | da | zilele în care dă acces | 2027-07-07, 2027-07-12 |
| `installments_enabled` | adevărat/fals | da | se poate plăti în rate | adevărat |
| `installments_max_count` | număr sau nul | da | numărul maxim de rate | 8 |
| `installments_last_payment_date` | dată sau nul | da | ultima zi de plată a unei rate | 2027-06-21 |
| `source`, `read_at` | text | da | de unde vine catalogul și când a fost citit | „https://tickets.beach-please.ro/ro (public HTML, inline Apollo state)”, 2026-11-26 |
| `store_code` | text | nu | ce magazin îl vinde; lipsa înseamnă magazinul `bp` | lipsește |

**Linie de coș**: `uid` (text), `sku` (text), `quantity` (număr întreg).
**Atribuire** (pe coș și pe comandă, dacă a venit printr-un link urmărit): `code`, `clip_id`, `fan_id` (sau nul), `at` (momentul), `session` (opțional).

**Coș** (`carts`)

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | cheia | un uuid |
| `email` | text sau nul | da | e-mailul oaspetelui | `ana@example.test` |
| `items` | listă de linii | da | liniile | |
| `applied_coupons` | listă de text | da | codurile aplicate | `["ANDRU27"]` |
| `installments_count` | număr sau nul | da | rate alese | 8 |
| `locked` | adevărat/fals | da | blocat după plasare | fals |
| `order_number` | text sau nul | da | setat când coșul a devenit comandă; face plasarea idempotentă | `SCN-000004` |
| `attribution` | atribuire | nu | setat o singură dată, la primul lucru pus în coș după un link urmărit | |

**Totaluri coș**: `subtotal`, `discount` (0 fără cupon, grand_total îl are deja scăzut), `booking_fee`, `platform_fee`, `installment_fee`, `grand_total`, `total_quantity`; toate în bani, cu excepția cantității.

**Comandă** (`orders`): `order_number`, `cart_id`, `email`, `items` (copia liniilor), `totals` (totaluri coș), `coupon_owner` (text sau nul), `coupon_code` (opțional), `placed_at` (moment), `synthetic` (mereu adevărat), `attribution` (opțional). Exemplu: 2 bilete GA cu cuponul ANDRU27 au totalul de 1951,10 RON; 3 bilete GA fără cupon au totalul de 2926,65 RON, cu taxa de rezervare 300 RON.

**Bilet** (`tickets`)

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `entity_id` | număr întreg | da | id numeric | 1 |
| `barcode` | text | da | cheia; codul pe care îl citește poarta | 16 caractere hexazecimale mari |
| `order_increment_id` | text | da | comanda de care ține | `SCN-000004` |
| `customer_email` | text | da | cumpărătorul | `ana@example.test` |
| `name` | text | da | numele pe bilet | |
| `mapping_name` | text | da | sku-ul biletului | `BEACHPLEASE_2027_GA` |
| `status` | `valid` | da | mereu `valid` | `valid` |
| `checkin_done` | adevărat/fals | da | check-in făcut | fals |
| `checkin_deadline` | moment sau nul | da | termenul de check-in | |
| `checkin_fee_amount` | bani | da | taxa de check-in (7500 bani = 75 RON) | 7500 |
| `allow_personalization` | adevărat/fals | da | | adevărat |
| `personalize_deadline` | moment sau nul | da | | |
| `allow_checkin`, `can_download` | adevărat/fals | da | | |
| `available_upgrades` | listă de `{to_mapping, to_product_name, upgrade_price}` | da | upgrade-urile posibile | |
| `valid_day` | dată | nu | ziua unui bilet de o zi mutat de proprietar | |
| `wristband_serial` | text | nu | seria brățării demo | `DEMO-0001` |
| `inside_since`, `last_gate` | moment/text sau nul | nu | intrat pe la o poartă a aplicației și neieșit; cititorul refuză a doua intrare | |
| `synthetic` | adevărat | da | | |

**Rată** (în plan): `payment_id`, `installment_number`, `amount` (bani), `due_date`, `status` (`paid`, `due`, `overdue`), `paid_at`.
**Plan de rate** (`installment_plans`): `plan_id`, `order_increment_id`, `customer_email`, `total_amount` (bani), `installments_count`, `paid_count`, `status` (`active`, `completed`, `cancelled`), `payments` (listă de rate).
**Caz de suport** (`cases`): `id`, `barcode`, `question`, `intent`, `facts` (listă de `{label, value, source}`, unde sursa este `{document, sentence, note?}` sau `{ticket_field}`), `status` (`open`/`closed`), `reason` (`conflict`, `no_rule`, `needs_human`), `created_at`, `closed_at`.
**Profil de fan** (`fans`): `id`, `email`, `display_name`, `city` (sau nul), `birth_year` (sau nul), `ticket_barcodes` (listă), `risk_score` (număr), `synthetic`.
**Regulă** (`rules`): `id`, `key`, `statement`, `value`, `valid_from`, `valid_to` (sau nul), `document`, `source_sentence`, `confirmed_by` (nul = în așteptare), `applies_to_skus` (opțional; gol sau lipsă = toate biletele), `original_value` (opțional, păstrat când un organizator schimbă valoarea).
**Beneficiu** (`benefits`): `id`, `name`, `kind` (unul din `upgrade`, `camping`, `transport`, `accommodation`, `fast_lane`, `backstage`, `meet_artist`, `vip_wristband`, `credit`, `merch`), `stock`, `value` (bani sau nul), `conditions` (sau nul), `example` (adevărat/fals), `store_code` (opțional).

### 4.4 Instantaneul (forma documentului salvat)

Un singur obiect, același în fișier, în rândul Supabase și în copiile de siguranță:

| Câmp | Tip | Obligatoriu | Sens |
|---|---|---|---|
| `version` | numărul 1 | da | versiunea formatului |
| `collections` | obiect cu câte o intrare pe colecție | da | pentru fiecare dintre cele 78 de nume: lista de perechi `[cheie, valoare]` în ordinea listării; o colecție lipsă se citește ca goală |
| `journal` | listă de evenimente | da | jurnalul, în ordinea scrierii |
| `strings` | listă de texte | nu | textele lungi împărțite de posturile împachetate (apare doar când există posturi) |

Un document este un instantaneu valid doar dacă `version` este 1, `collections` este un obiect nenul și `journal` este o listă. Orice altceva (inclusiv un rând din baza de date cu altă formă) nu se încarcă niciodată peste datele locale.

**Posturile împachetate.** Cele 959 de posturi sunt cea mai mare parte a documentului și fiecare repetă de 14 până la 600 de ori aceleași texte. La salvare, colecția `posts` se scrie altfel: valoarea fiecărui post este o listă cu cele 16 câmpuri într-o ordine fixă, fără nume: `title`, `boss_id`, `reports_to`, `direction_id`, `department_id`, `subdepartment_id`, `level`, `work_point_id`, `responsibility`, `reports_when`, `escalate_situation`, `escalate_to`, `holder`, `substitute`, `employer`, `shift`. Un câmp text mai lung de 12 caractere se scrie o singură dată în `strings`, iar postul îl numește prin poziția lui (un număr); un câmp absent se scrie nul. La încărcare, postul se reface: `id` este cheia, câmpurile se citesc după poziție (un număr înseamnă „ia textul de la acea poziție din `strings`”, nulul rămâne nul), iar `synthetic` este adevărat. O valoare care nu este listă se păstrează întreagă (un instantaneu mai vechi).

### 4.5 Jurnalul de evenimente

Fiecare intrare:

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text (uuid) | da | identificatorul intrării | `0b1f...` |
| `seq` | număr întreg | da | crește cu 1 la fiecare intrare; clientul cere „tot ce e după N” | 395 |
| `at` | moment ISO | da | când s-a întâmplat (ceasul primit de cel care scrie, nu al serverului) | `2026-12-01T10:00:00.000Z` |
| `type` | text | da | `<domeniu>.<fapt>` | `order.placed` |
| `actor` | text sau nul | da | cine: un e-mail, `owner`, `organizator:demo`, `regie`, un id de post, sau nul | `owner` |
| `subject` | text | da | despre ce: `<fel>:<id>` | `switch:ai_off` |
| `data` | obiect | da | detalii; fără persoane, fără mesaje, fără cheile unui bilet unde nu trebuie | `{"switch":"ai_off","on":true}` |
| `synthetic` | adevărat/fals | da | adevărat pentru tot ce produce simularea sau magazinul de demo | fals la comutatoare |
| `run` | text | nu | marca rulării de simulare (secțiunea 5.4), doar pe tipurile unei rulări | `seara-grea:2026-12-12T16:00:00.000Z` |

Intrările salvate înainte să existe `seq` nu îl au: locul lor în jurnal (de la 1) ține loc de `seq`.

**Tipurile de intrări cunoscute** (lista este deschisă; fiecare modul își adaugă ale lui): `account.connected`, `acreditari.backfilled`, `acreditari.issued`, `acreditari.refused`, `acreditari.revoked`, `acreditari.rules_changed`, `artist.report_replaced`, `artist.reported`, `bani.advice_confirmed`, `bilete.refused`, `bucla.link_created`, `bucla.links_backfilled`, `bucla.open`, `bucla.perk_decided`, `campaign.created`, `campaign.joined`, `campaign.rules_updated`, `campaign.sync_failed`, `cart.coupon_applied`, `cart.created`, `cart.email_set`, `cart.installments_cleared`, `cart.installments_set`, `cart.item_added`, `cart.item_removed`, `cart.item_updated`, `cart.marketing_consent`, `clip.flagged`, `clip.registered`, `clip.reviewed`, `clip.snapshot`, `conflict.detected`, `control.action_taken`, `control.clock_set`, `control.evening_started`, `control.evening_stopped`, `control.gate_relieved`, `control.incident_closed`, `control.issue_opened`, `control.issue_resolved`, `control.restock_ordered`, `control.surge_started`, `decision.informed`, `decision.proposed`, `decision.superseded`, `decision.taken`, `decision.withdrawn`, `demo.reset`, `demo.restore`, `department.toggled`, `document.uploaded`, `evenimente.created`, `evenimente.details_changed`, `evenimente.setup_done`, `evenimente.structure_edited`, `evenimente.template_chosen`, `fan.chose`, `financiar.contract_status`, `financiar.invoice_approved`, `financiar.invoice_paid`, `financiar.restock_decided`, `financiar.restock_requested`, `financiar.stock_move`, `incident.decided`, `incident.notified`, `incident.resolved`, `installment.paid`, `installment.plan_created`, `launch.prepared`, `launch.published`, `launch.replaced`, `launch.started`, `launch.stopped`, `layout.applied`, `mesaj.*` (consimțământ, material, probă, aprobare, destinații, clip), `mesaje.handoff_created`, `mesaje.handoff_status`, `mesaje.message_sent`, `notification.read`, `oameni.invitation_accepted`, `oameni.invitation_issued`, `oameni.invitation_revoked`, `oameni.person_revoked`, `offer.accepted`, `offer.declined`, `offer.shown`, `ops.setting`, `ops.switch`, `order.placed`, `prezentare.*` (demo_name, length, map, opened, said, step, stopped), `priorities.changed`, `procedure.noticed`, `procedure.recorded`, `qm.direct`, `qr.rotated`, `queue.admitted`, `queue.joined`, `risk.cleared`, `risk.rules_changed`, `risk.scored`, `risk.verified`, `rule.changed`, `rule.confirmed`, `rule.extracted`, `rule.rejected`, `scenario.finished`, `scenario.started`, `scenario.step`, `scenario.stopped`, `siguranta.evacuation_asked`, `siguranta.evacuation_ended`, `siguranta.evacuation_started`, `siguranta.thresholds`, `slot.cancelled`, `slot.moved`, `slot.replaced`, `structura.draft_created`, `structura.draft_deleted`, `structura.draft_edited`, `studio.clip_attached`, `studio.clip_decided`, `studio.clip_requested`, `studio.clip_scheduled`, `studio.clip_sent`, `studio.clip_stopped`, `studio.consent_given`, `studio.consent_withdrawn`, `studio.scan_decided`, `studio.scan_submitted`, `studio.submitted`, `support.answered`, `support.asked`, `support.case_closed`, `support.escalated`, `support.notice`, `task.created`, `task.status`, `team.task_created`, `team.task_status`, `teren.announced`, `teren.announcement_duplicate`, `teren.link_issued`, `teren.link_revoked`, `teren.proposal_sent`, `teren.report_confirmed`, `teren.report_filed`, `teren.request_answered`, `teren.request_arrived`, `teren.request_missed`, `ticket.issued`, `workpoint.moved`, `workpoint.renamed`. Modulele care nu apar în listă (Frontrow, Jackpot, Creație, Campanii, Bucla) își pot adăuga tipuri cu prefixul domeniului lor.

### 4.6 Contoarele cunoscute (`counters`)

Colecția `counters` are cheia numele contorului și valoarea un număr întreg. Cele cunoscute: `journal_seq` (ultimul `seq`), `journal_gen` (generația arhivei de jurnal), `journal_archived` (câte intrări vechi sunt în tabelul `scena_journal`), `control_seq` (următorul id de șuvoi, desfășurare, pârghie sau realimentare din Event Control), `decision_seq`, `evenimente_seq`, `oameni_seq`, `siguranta_seq`, `teren_seq`, `handoff_seq`, `message_seq`, `thread_seq`, `structura_draft_seq`, `bucla_open_seq`, `seq` (numărul de ordine din coada de așteptare), `ticks` și `last_tick` (bătăile cozii de lansare și momentul ultimei), `demo_clients` (numărătoarea clienților demo creați), și versiunile de semănare `structura_seed_version`, `financiar_seed_version`, `mesaje_seed_version`, `control_programme_seed`, `structura_employers_version`, `structura_layout`, `structura_layout_seed`. Contoarele `journal_gen` și `journal_archived` descriu arhiva și **nu sunt date demo**: o copie de siguranță nu le poartă, iar previzualizarea resetului nu le arată.

### 4.7 Rândul Supabase, tabelul jurnalului și copiile

**Tabelul `scena_store`** (o dată, în editorul SQL): coloane `id` (text, cheie primară), `version` (număr mare, obligatoriu), `data` (JSON, obligatoriu). Securitatea pe rânduri este pornită și forțată, nu există nicio politică, iar rolurile `anon` și `authenticated` nu au nicio permisiune: doar cheia „service role” îl poate atinge.
- Rândul datelor are `id` egal cu numele rândului (`main` implicit; `stage`, `jury` etc.). `version` crește cu 1 la fiecare salvare. `data` este instantaneul din secțiunea 4.4.
- Copiile de siguranță sunt rânduri ale aceluiași tabel cu `id` egal cu `backup:<rând>:<id copie>`, versiunea 1 și `data` egal cu `{meta, snapshot}`.

**Tabelul `scena_journal`** (o dată; se poate rula de oricâte ori):

| Coloană | Tip | Sens |
|---|---|---|
| `store_row` | text | rândul din `scena_store` căruia îi aparține jurnalul |
| `gen` | număr mare | generația (0 este rezervată copiei făcute de scriptul SQL; aplicația nu o citește niciodată) |
| `seq` | număr mare | numărul intrării, adică ordinea jurnalului |
| `id` | text | id-ul intrării |
| `event` | JSON | intrarea întreagă |
| `archived_at` | moment, implicit acum | când a fost arhivată |

Cheia primară este `(store_row, gen, id)`; există un index pe `(store_row, gen, seq, id)`. Securitatea pe rânduri este pornită. Politicile permit doar `select` și `insert` rolurilor `anon` și `authenticated`, și numai dacă o funcție `scena_key_ok()` întoarce adevărat; dacă funcția nu există, scriptul creează una care întoarce fals (tabelul rămâne închis cheii publice, doar „service role” merge) și nu o înlocuiește niciodată pe cea existentă. Nu există nicio actualizare și nicio ștergere, pentru nimeni. Scriptul face și o copie unică a jurnalelor existente sub generația 0, fără rândurile `backup:`, cu `on conflict do nothing`.

**Metadatele unei copii de siguranță** (`meta`): `id` (momentul în formatul `AAAALLZZTHHMMSSmmmZ`, cu sufixul `-<n>` dacă două au același milisecund), `at` (moment), `by` (`owner`), `reason` (mereu `reset`), `bytes` (mărimea JSON), `records` (numărul total de înregistrări din toate colecțiile), `journal` (numărul intrărilor de jurnal din copie).

### 4.8 Comutatoarele și setările (`ops`)

| Cheie | Câmp | Tip | Sens |
|---|---|---|---|
| `switch:<id>` cu `<id>` unul din `ai_off`, `voice_off`, `emitter_off`, `clock_paused`, `read_only` | `id` | text | numele comutatorului |
| | `on` | adevărat/fals | starea |
| | `by` | text | `owner`, mereu (niciodată un nume sau o adresă) |
| | `at` | moment | când a fost schimbat |
| | `frozen_ms` | număr, doar la `clock_paused` | momentul simulat (în milisecunde) la care e ținut ceasul cât comutatorul e activ |
| `setting:qm_lang` | `id` | `qm_lang` | |
| | `on` | fals | neutilizat |
| | `by`, `at` | text, moment | cine și când |
| | `value` | `en` sau `ro` | limba lui QM; implicit `en` |

Un comutator pe care nimeni nu l-a atins nu are înregistrare și se citește ca inactiv.

### 4.9 Ceasul, în datele magaziei

Starea Event Control (`control`, cheia `state`) poartă ceasul demo: `clock_offset_min` (minute întregi adăugate la ora reală; 0 înseamnă ora reală) și `seed` (sămânța variațiilor zilei, implicit `20261212`). O magazie fără această înregistrare se citește ca starea goală (decalaj 0). Sursa de date este în același document, în câmpul `ingest` (secțiunea 4.10).

### 4.10 Sursa de date, oglinda, cutia de ieșire și jetoanele de predare

**Configurația ingestiei** (în `control`, câmpul `ingest`; lipsa înseamnă simularea cu emițătorul oprit): `source` (`simulator` sau `live`) și `emitter` cu `running` (adevărat/fals), `cursor_ms` (tot ce e înaintea lui s-a trimis), `started_at` (sau nul), `last_tick_at` (sau nul), `sent_total` (număr), `last_error` (text fără chei sau conținut, sau nul), `epoch` (un număr care crește când demo-ul pornește sau când ceasul lui se mută; ecranele numără doar evenimentele epocii curente), `clock_offset_min` (decalajul sub care a început epoca). Emițătorul liber: `running` fals, restul 0 sau nul.

**Comandă în oglindă** (`platform`, cheia `order:<ref>`): `kind` (`order`), `order_ref`, `customer_ref` (un hash opac), `total` (bani, cum l-a trimis platforma), `coupon` (sau nul), `lines` (listă de `{sku, qty}`), `placed_at` (moment), `status` (`placed` sau `refunded`), `refunded` (bani dați înapoi până acum; comanda e `refunded` când ajunge la total), `source` (producătorul; `demo-emitter` înseamnă magazinul stand-in).
**Bilet în oglindă** (`platform`, cheia `ticket:<ref>`): `kind` (`ticket`), `ticket_ref`, `order_ref`, `sku`, `customer_ref` (deținutorul curent), `issued_at`, `status` (`valid` sau `cancelled`), `personalized`, `checked_in`, `transferred` (adevărat/fals), `source`.
**Intrare în jurnalul oglinzii** (`platform_journal`, cheia id-ul evenimentului ales de producător, ceea ce face o reluare inofensivă): `id`, `source`, `kind`, `ts` (când s-a întâmplat, de la producător), `ref` (comanda sau biletul), `received_at` (când l-a primit Scena). Nu conține nicio persoană și niciun conținut.
**Intenție** (`outbox`, cheia `<tip>:<decizie>`): `id` (același cu cheia), `type` (`grant_ticket`, `issue_coupon` sau `open_refund_case`), `ref` (decizia care a făcut-o, un id de cerere Frontrow), `detail` (un cuvânt de domeniu, de pildă id-ul recompensei), `created_at`, `delivery` (mereu `not_sent`). Nu numește niciodată o persoană, o adresă sau un cod pe care îl citește poarta.
**Jeton de predare folosit** (`handoff_seen`, cheia `<emitent>:<jti>`): `id`, `exp` (momentul expirării jetonului, în secunde), `seen_at`. Nu are client, adresă sau cod. Un jeton expirat se șterge; o resetare îl lasă în pace ca să nu poată fi refolosit un link.

### 4.11 Forma răspunsurilor API-ului acestui modul

- `scena_live`: `seq` (numărul cel mai nou din jurnal), `changed` (adevărat dacă s-a întâmplat ceva relevant, chiar fără notificare: pagina trebuie să-și recitească datele), `error` (text sau nul), `events` (listă, cel mult 20, cele mai vechi primele) cu `seq`, `at`, `type`, `title`, `detail`, `href`, `work_point_id` (opțional, doar pentru organizator) și `work_point_ids` (opțional, doar dacă sunt mai multe).
- `scena_setDemoClock`, `scena_setControlClock`, `scena_anchorControlClock`: `ok` (adevărat/fals), `offset_minutes` (întreg sau nul), `user_errors`.
- `scena_setDataSource`: `ok`, `source` (`simulator`/`live` sau nul), `user_errors`.
- Orice eroare de utilizator: obiect cu `code` (text) și `message` (text).
- Starea (`GET /api/regie/stare`): secțiunea 5.13.

### 4.12 Datele demo exacte

**a) Catalogul semănat (26 de produse, în ordinea `sort_order`)**, sursa „https://tickets.beach-please.ro/ro (public HTML, inline Apollo state)”, citit la 2026-11-26, cu nota „stock values above 100000 are placeholders, not inventory”. Prețurile sunt în RON în sursă și devin bani la încărcare (rotunjire la bani întregi). `fee` este `fixed` în RON dacă nu se spune altfel. Pe fiecare produs `nr_of_days` și zilele de acces sunt cele din ultimele două coloane. Rata maximă de 8 și ultima zi 2027-06-21 sunt la toate cele cu rate.

| # | sku | preț RON | taxă | stoc | grup | rate | zile |
|---|---|---|---|---|---|---|---|
| 1 | `BEACHPLEASE_BP_PARTY_1911_GA` | 62,88 | 18,87 | 0 | tickets | nu | 1 zi, 2026-11-19 până la 2026-11-20 |
| 2 | `BEACHPLEASE_BP_PARTY_1911_GA_TIER2` | 83,85 | 25,15 | 0 | tickets | nu | 1 zi, 2026-11-19 până la 2026-11-20 |
| 3 | `BEACHPLEASE_BP_PARTY_1911_GA_TIER3` | 104,81 | 31,44 | 0 | tickets | nu | 1 zi, 2026-11-19 până la 2026-11-20 |
| 4 | `BG_ADRIANNOROCEL_1908_CATA` | fără preț | 0 | 0 | niciunul | nu | |
| 5 | `BG_ADRIANNOROCEL_1908_CATB` | fără preț | 0 | 0 | niciunul | nu | |
| 6 | `BG_ADRIANNOROCEL_1908_CATC` | fără preț | 0 | 0 | niciunul | nu | |
| 7 | `checkin-processing-services` | 75 | 0 | 0 | niciunul | nu | |
| 8 | `BG_ADRIANNOROCEL_1908_CATD` | fără preț | 0 | 0 | niciunul | nu | |
| 9 | `personalization-processing-services` | 75 | 0 | 0 | niciunul | nu | |
| 10 | `TICKET-UPGRADE` | 0 | 30 procente | 0 | niciunul | nu | |
| 11 | `BEACHPLEASE_2027_GA` | 875,55 | 100 | 500 (înlocuitor, sursa 494111) | tickets | da, 8 | 5 zile, 2027-07-07 până la 2027-07-12 |
| 12 | `BEACHPLEASE_2027_GC` | 1529,55 | 100 | 500 (sursa 495750) | tickets | da, 8 | 5 zile |
| 13 | `BEACHPLEASE_2027_GAP` | 930,05 | 100 | 500 (sursa 4998108) | tickets | da, 8 | 5 zile |
| 14 | `BEACHPLEASE_2027_VIP` | 1529,55 | 100 | 500 (sursa 499798) | tickets | da, 8 | 5 zile |
| 15 | `BEACHPLEASE_2027_UVIP` | 2074,55 | 100 | 500 (sursa 499966) | tickets | da, 8 | 5 zile |
| 16 | `BEACHPLEASE_2027_UVIP+GC` | 2946,55 | 100 | 500 (sursa 499829) | tickets | da, 8 | 5 zile |
| 17 | `BEACHPLEASE_2027_CMP_CAMPING_PLACE` | 408,75 | 0 | 479 | accommodation | nu | 5 zile |
| 18 | `BEACHPLEASE_GA_DAY4_PDV` | 595 | 0 | 0 | niciunul | nu | acces 2026-07-12 până la 2026-07-13 |
| 19 | `BEACHPLEASE_2027_CMP_PREPITCHED` | 408,75 | 0 | 86 | accommodation | nu | 5 zile |
| 20 | `BEACHPLEASE_2027_CMP_GLAMPING_2P` | 2316,25 | 0 | 14 | accommodation | nu | 5 zile |
| 21 | `BEACHPLEASE_2027_CMP_GLAMPING_4P` | 2588,75 | 0 | 14 | accommodation | nu | 5 zile |
| 22 | `BEACHPLEASE_2027_CMP_SQUAD_CABIN` | 2719,55 | 0 | 5 | accommodation | nu | 5 zile |
| 23 | `BEACHPLEASE_UVIP_DAY4_PDV` | 1465 | 0 | 0 | niciunul | nu | acces 2026-07-12 până la 2026-07-13 |
| 24 | `BEACHPLEASE_2027_CMP_TINYHOUSE` | 6540 | 0 | 1 | accommodation | nu | 5 zile |
| 25 | `BEACHPLEASE_2027_CMP_EXPANDABLE_CONTAINER` | 8175 | 0 | 1 | accommodation | nu | 5 zile |
| 26 | `BEACHPLEASE_2027_CMP_CAMPERVAN` | 2174,55 | 0 | 25 | accommodation | nu | 5 zile |

Numele afișate (de pildă „BEACH PLEASE 2027: General Access - 5 Days Pass” pentru nr. 11) sunt cele din modulul [24](24-magazin-cos-plata.md). Configurația magazinului (`storeConfig`): `website_name` „Beach, Please! Festival”, `base_currency_code` `RON`, `enableTickets` adevărat, `enableRefund` fals (și `order_cancellation_enabled` fals). Catalogul se afișează cu sloturile cu stoc 0 și fără preț vizibile.

**b) Cupoanele semănate.** `ANDRU27`: 10% reducere, expiră 2027-12-31, fără limită de folosiri, listat; proprietar `fan:demo`. `SCENA20`: 20%, expiră 2027-12-31, limită 25 de folosiri, listat. `BONUS50`: reducere fixă de 5000 bani (50 RON), expiră 2027-12-31, listat. `VARA25`: 25%, expiră 2026-06-30 (expirat, nelistat, ca să se poată încerca mesajul „expirat”). Ultimele trei au proprietarul `promo:demo`. Fanul demo: id `fan:demo`, e-mail `fan.demo@example.test`, nume „Fan demo”, `risk_score` 0.

**c) Trei cumpărători inventați** (plasați prin aceleași funcții ca o comandă reală, la date fixe în trecut, ca cele 8 rate să fie oferite): Ioana Vasilescu (`ioana.vasilescu@example.test`, Cluj-Napoca, 1 bilet GA, fără cupon, fără rate, plasat 2026-10-20T09:15:00Z, brățara `DEMO-0001` pe primul bilet), Matei Drăgan (`matei.dragan@example.test`, Iași, 4 bilete GA, cu `ANDRU27`, plasat 2026-11-03T18:40:00Z), Sara Popescu (`sara.popescu@example.test`, Brașov, 1 bilet GA, plan de 8 rate, plasat 2026-11-10T12:05:00Z; planul are 1 rată plătită din 8). Rezultat: 3 comenzi, 6 bilete (toate `synthetic`), 1 plan, 3 intrări `order.placed`. A doua rulare a semănării nu schimbă nimic (un cumpărător care are deja o comandă rămâne în pace).

**d) Ordinea semănării la prima pornire (și după „Pornește de la zero”)**: catalogul, cuponul `ANDRU27` și celelalte, fanul demo, cele două documente inventate de Juridic; apoi: cumpărătorii demo, campania demo cu 14 participanți inventați, antrenorii și fast lane-ul exemplu, programul de test (trei zile, transporturi, un contract, cinci bilete de o zi), programul real al festivalului, structura (12 direcții, 84 de departamente, 168 de subdepartamente, 959 de posturi, 48 de puncte de lucru, 8 proceduri), contractorii și conturile, conversațiile și predările, Frontrow (doi artiști inventați, patru misiuni, patru fani inventați). Fiecare parte se sare dacă este deja acolo. Jurnalul de pornire are în jur de 400 de intrări (un test de arhivă a numărat 394 la data scrierii; numărul exact depinde de semănare și se citește, nu se presupune).

**e) Ceasul demo: cele cinci zile ale festivalului** (ziua festivalului durează de la 12:00 până la 06:00 dimineața următoare; minute de la miezul nopții care începe ziua: 720 până la 1799; 1530 este 01:30 din noaptea de după).

| Zi (cheie) | Etichetă |
|---|---|
| 2026-07-08 | Miercuri 8 iulie |
| 2026-07-09 | Joi 9 iulie |
| 2026-07-10 | Vineri 10 iulie |
| 2026-07-11 | Sâmbătă 11 iulie |
| 2026-07-12 | Duminică 12 iulie |

Orele porților demo (nepublicate în realitate): deschise de la 14:00 (minutul 840) până la 06:00 (minutul 1800), cu eticheta „oră de demo”. Linia sursei programului: „Sursa programului: presă, ediția 2026 (8 până la 12 iulie 2026), reluată în demo. Programul demo al ediției 2027 e în Logistică.” Un set din program fără dată spune „program nepublicat”.

**f) Momente folosite de teste** (toate în UTC): `2026-11-26T12:00:00Z` (testele magaziei la distanță și ale GraphQL; atunci, în București, e 14:00), `2026-12-01T10:00:00Z` (testele twin și ale jurnalului), `2026-12-12T16:00:00Z` (testele comutatoarelor, copiilor și rândurilor), `2026-12-12T12:00:00Z` (iarna: București 14:00, decalaj 120 min), `2026-07-09T12:00:00Z` (vara: București 15:00, decalaj 180 min). Pentru testele de ceas: 9 iulie 2026, ora 21:00 UTC ca „acum”; 17:30 în aceeași zi dă decalajul -210; apoi o privire cu 60 de minute înainte dă -150.

**g) Cheile de proba ale testelor**: parola `parola`, secretul de sesiune `secret-de-test-cu-peste-16-caractere`, cheia magaziei `cheia-service-role-de-proba` și `cheie-de-proba`, URL `https://proiect.supabase.co`. Sunt valori de test, nu secrete reale; nu se pun în cod real.

### 4.13 Forma înregistrărilor scrise de acest modul

| Intrare de jurnal | `actor` | `subject` | `data` | Când |
|---|---|---|---|---|
| `ops.switch` | `owner` | `switch:<id>` | `{switch: <id>, on: <adevărat/fals>}` | la fiecare schimbare reală de comutator; nu se scrie dacă starea cerută e cea existentă |
| `ops.setting` | `owner` | `setting:qm_lang` | `{setting: "qm_lang", value: "en"\|"ro"}` | la schimbarea limbii lui QM (nu se scrie dacă limba e deja cea aleasă și există înregistrarea) |
| `control.clock_set` | `organizator:demo` | `control` | `{offset_minutes: <întreg>, day?: <zi>, minute?: <întreg>}` | la o mutare reală a ceasului demo (nu se scrie dacă decalajul nu se schimbă) |
| `demo.reset` | `owner` | `demo` | `{erased, restored, journal_before}` | la „Pornește de la zero” (modulul 04) |
| `demo.restore` | `owner` | `demo` | `{backup_id, backup_at, records, journal}` (datele copiei readuse) | la „Adu înapoi” |

Exemplu de intrare: `ops.switch` cu `id` uuid, `seq` 395, `at` `2026-12-12T16:00:00.000Z`, `actor` `owner`, `subject` `switch:ai_off`, `data` cu `switch` `ai_off` și `on` adevărat, `synthetic` fals. Intrările sunt înghețate: nici câmpurile, nici `data` nu se pot modifica după scriere.

## 5. Reguli

### 5.1 Reguli numerotate

**Magazia și locurile ei de păstrare**

**DAT-01.** **Un singur document.** Toate datele durabile ale aplicației trebuie să stea în magazie (78 de colecții plus jurnalul). Nu trebuie să existe altă stocare durabilă. Orice modul trebuie să ajungă la date doar prin magazie.

**DAT-02.** **Colecțiile.** O colecție trebuie să fie o hartă cheie-text către valoare, cu: citire după cheie, scriere, „are cheia”, ștergere (întoarce dacă a existat), listare de perechi, listare de valori și număr. Listarea trebuie să urmeze ordinea primei inserări a cheii. Scrierea peste o cheie existentă nu mută cheia. Modulele care au nevoie de „primul” element (de pildă primul cod de cupon al unui proprietar) se bazează pe această ordine.

**DAT-03.** **Fiecare schimbare anunță proprietarul.** O scriere sau o ștergere într-o colecție și o adăugare în jurnal trebuie să anunțe proprietarul magaziei și să crească numărătoarea de schimbări a magaziei. Încărcarea în bloc a unui instantaneu și golirea în bloc nu trebuie să anunțe pentru fiecare intrare; proprietarul este anunțat o singură dată, după. Două numere egale ale numărătorii de schimbări în jurul unei bucăți de lucru înseamnă că ea n-a scris nimic.

**DAT-04.** **Trei locuri, aceeași formă.** Magazia trebuie să se poată păstra în memorie, într-un fișier JSON sau într-un rând Supabase. Locul se alege așa: dacă `SCENA_STORE` (fără majuscule și fără spații) este `supabase`, rândul la distanță; altfel, fișierul, cu excepția cazului în care rularea este de test (variabila `NODE_ENV` egală cu `test`) sau `SCENA_PERSIST` este `0`, când este memoria. Forma documentului salvat trebuie să fie aceeași în toate trei (secțiunea 4.4).

**DAT-05.** **O magazie pe proces.** Într-un proces de server trebuie să existe o singură magazie (sau o singură copie de lucru la distanță), partajată între rutele și paginile procesului, inclusiv între pachetele separate pe care le face framework-ul pentru o acțiune și o rută. Ea trebuie ținută într-un loc comun al procesului (obiectul global), nu într-o variabilă a unui singur modul.

**DAT-06.** **Fișierul.** Magazia în fișier trebuie să citească fișierul la pornire (un fișier lipsă sau stricat, adică ne-JSON sau fără forma unui instantaneu, dă magazie goală, fără excepție) și să-l rescrie după schimbări. Fișierul trebuie scris o singură dată la sfârșitul rundei de execuție care a schimbat ceva (nu după fiecare intrare: o acțiune care scrie cincizeci de intrări nu rescrie fișierul de cincizeci de ori), întâi într-un fișier temporar `<cale>.tmp`, apoi redenumit peste cel real, cu directorul creat dacă lipsește. În timpul încărcării inițiale nu se scrie nimic.

**DAT-07.** **Folderul datelor.** Folderul fișierului este `.data` din folderul de lucru, sau folderul din `SCENA_DATA_DIR` (spații tăiate; gol sau doar spații înseamnă implicit). Fișierul datelor este un fișier JSON în acest folder (numele rămâne la alegerea echipei, de pildă `store.json`), iar copiile de siguranță sunt în subfolderul `backups`. Planul B de pe laptop trebuie să-și țină copia în folderul lui, ca fișierul dezvoltatorului să nu fie citit sau scris de el.

**DAT-08.** **Prima pornire a magaziei locale.** În rulare de test sau cu `SCENA_PERSIST=0`, magazia începe din datele de pornire (secțiunea 4.12). Cu fișier: dacă nu are produse, se pornește din datele de pornire; altfel se adaugă doar documentele inventate de Juridic dacă lipsesc. În toate cazurile, după aceea se rulează semănarea completă, în care fiecare parte se sare dacă e deja acolo. Un fișier salvat de o versiune veche primește partea nouă fără să-și piardă datele.

**DAT-09.** **Ce nu se păstrează.** Magazia nu trebuie să păstreze octeți de imagini, adrese de redare sau chei. Colecțiile care ating fișiere (Studio, Creație) țin doar nume, mărimi, amprente și identificatori.

**Cererile și versiunile (magazia la distanță)**

**DAT-10.** **Configurația.** `SCENA_STORE=supabase` cere `SUPABASE_URL` și `SUPABASE_SERVICE_ROLE_KEY` (spații tăiate); dacă lipsește una, pornirea trebuie să dea eroarea „SCENA_STORE=supabase cere SUPABASE_URL și SUPABASE_SERVICE_ROLE_KEY.” (o jumătate de configurație este eroare, nu o cădere în tăcere pe fișier). `SCENA_STORE_ACCESS_KEY` este opțională și se trimite ca antet `x-scena-key`. Adresa trebuie să înceapă cu `https://`; `http://` este permis doar pe `localhost` și `127.0.0.1`; altfel eroarea „SUPABASE_URL trebuie să înceapă cu https://.” O adresă care nu se poate citi dă eroare.

**DAT-11.** **Rândul.** `SCENA_STORE_ROW` (spații tăiate) alege rândul; gol înseamnă `main`. Valoarea trebuie să înceapă cu o literă mică sau o cifră și să conțină doar litere mici, cifre, `-` și `_`, cel mult 32 de caractere. Orice altceva (majuscule, spațiu, `/`, `:`, `;`, început cu `-` sau `_`, 33 de caractere, diacritice, ghilimele, `%`, `..`, un nume care începe cu `backup:`) trebuie să dea eroarea „SCENA_STORE_ROW poate avea doar litere mici, cifre, - și _ (cel mult 32 de caractere).”, nu o cădere pe alt rând: o greșeală de tastare nu trebuie să trimită o instalare la datele altei instalări. Două instalări pe același tabel își țin datele separat prin rânduri diferite.

**DAT-12.** **Antete și secrete.** Fiecare cerere către tabel trebuie să poarte antetele `apikey` și `Authorization: Bearer <cheia>` și `Content-Type: application/json`, plus `x-scena-key` dacă există cheie de acces. Cheia nu trebuie să apară în adresă, în mesajele de eroare sau în răspunsurile aplicației.

**DAT-13.** **Timp limită și erori.** O cerere către tabel are 10 secunde (implicit). Un timp depășit, o rețea căzută sau un răspuns cu stare 500 sau mai mare (din care se ia doar clasa: `timeout`, `network`, `server`) trebuie să dea eroarea „Nu pot ajunge la baza de date. Încearcă din nou peste câteva secunde.”, fără cheie și fără corpul răspunsului. Un răspuns 200 al cărui corp nu e o listă JSON dă aceeași eroare. O clasă de eroare se notifică observatorului (pagina de stare), niciodată conținutul.

**DAT-14.** **Versiunea.** Copia de lucru ține o versiune: `-1` înseamnă „niciodată încărcată”, `0` înseamnă „nu există rând încă, prima salvare îl inserează”. La fiecare salvare reușită versiunea rândului crește cu 1 (prima salvare creează versiunea 1).

**DAT-15.** **Aducerea la zi.** Înainte de o cerere, copia trebuie adusă la zi: dacă nu a fost încărcată, se încarcă rândul întreg; altfel se citește doar versiunea rândului (o cerere mică), iar dacă diferă de a copiei se reîncarcă rândul întreg. Dacă rândul nu există: dacă copia este deja la versiunea 0, nu se face nimic; altfel (rândul a fost scos pe sub noi) copia se refacă din datele de pornire, nesalvată. O cerere cu copia la zi nu costă decât verificarea versiunii.

**DAT-16.** **Rândul gol și rândul stricat.** Fără rând în tabel, copia devine datele de pornire (secțiunea 4.12) și primul job le salvează prin inserare (versiunea 1). Un rând a cărui `data` nu are forma unui instantaneu sau al cărui `version` nu e număr nu trebuie să se încarce peste datele locale; trebuie să dea eroarea „Rândul din baza de date nu are forma așteptată.”.

**DAT-17.** **După fiecare citire a rândului** trebuie să ruleze „aducerea la zi a semănării”: un rând salvat de o versiune veche primește structura nouă, programul real, conturile, conversațiile și Frontrow, dacă sunt mai vechi decât versiunea curentă. Pasul nu trebuie să schimbe nimic când datele sunt la zi; ce schimbă se salvează la următoarea salvare.

**DAT-18.** **Salvarea.** Dacă nu s-a schimbat nimic, nu se scrie nimic. Dacă textul JSON al instantaneului este identic cu cel de la ultima citire sau salvare, nu se scrie nimic („o schimbare” către o valoare egală nu crește versiunea). Altfel: pentru versiunea 0, inserare cu `version` 1; pentru o versiune `v`, actualizare condiționată de `version = v`, cu `version` egal cu `v + 1`. Dacă inserarea primește 409, sau actualizarea întoarce o listă goală (rândul are altă versiune), rezultatul este „conflict” și nimic nu s-a scris.

**DAT-19.** **O cerere, o trecere.** Fiecare pagină, acțiune de server, operație GraphQL și rută cron care citește sau schimbă date trebuie să treacă prin același ajutor unic. Fără magazie la distanță, ajutorul rulează jobul direct pe magazia locală; cu ea: aducere la zi, job, salvare. Un test trebuie să verifice că nimic din pagini, acțiuni, componente sau rute nu atinge magazia altfel (singura excepție este ruta GraphQL, care își construiește gestionarul pe obiectul magaziei o singură dată, dar fiecare cerere a ei tot trece prin ajutor).

**DAT-20.** **Conflict.** Cu magazia la distanță, dacă salvarea dă „conflict”, copia se reîncarcă și jobul se rulează încă o dată (în total cel mult două rulări). Dacă și a doua salvare dă conflict, copia se aruncă, nimic nu se suprascrie și cererea trebuie să primească eroarea „Altcineva a modificat aceleași date chiar acum și schimbarea ta nu a fost salvată. Încearcă din nou.” (stare 409 pe API). Un job care s-a reluat nu trebuie să mai întrebe un model sau o voce a doua oară (vezi DAT-24).

**DAT-21.** **Job care aruncă.** Dacă jobul aruncă o eroare, schimbările lui se aruncă (copia se scoate și se reîncarcă la cererea următoare) și eroarea se redă. Excepție: erorile care doar îndrumă framework-ul (redirecționare, „nu există”, eroarea HTTP de rezervă) înseamnă că cererea a mers bine; schimbările se păstrează și se salvează, apoi eroarea se redă. O eroare la salvare (rețea căzută în mijloc) aruncă și copia de lucru.

**DAT-22.** **Cererile pe aceeași instanță stau la coadă.** Două cereri ale aceleiași instanțe nu trebuie să ruleze în același timp pe aceeași copie: se așază la coadă și rulează una după alta, ca să nu-și vadă muncile pe jumătate. O cerere care eșuează nu blochează coada. Trei cereri simultane care adaugă fiecare câte o regulă dau versiunea 3 și toate trei regulile.

**DAT-23.** **Citirea pentru pagini.** O pagină care mai ales citește primește copia adusă la zi, fără job. Orice a scris pagina din întâmplare (o ofertă arătată prima dată) se salvează după răspuns (într-o sarcină „după răspuns”), cu excepția modului doar-citire pentru un rol, când se aruncă. O salvare de acest fel care dă conflict sau care eșuează nu dă eroare: copia se aruncă și se reîncarcă data viitoare.

**DAT-24.** **Nimic lent în interiorul unui job.** Cât un job ține magazia, niciun apel la un model (Claude) sau la o voce (ElevenLabs) nu are voie să aștepte: clientul modelului trebuie să refuze să ruleze și să arunce o eroare de model. Operațiile care aud un model (întrebarea către asistentul de bilet, citirea unui document pentru reguli, o ciornă de lansare, motivele ofertelor, rezumatele rețelelor) trebuie să ia magazia doar pentru joburi scurte ale lor și să aștepte modelul între ele. O cerere GraphQL făcută numai din asemenea operații nu ține magazia cât așteaptă. O reluare de job din cauza unui conflict nu trebuie să întrebe modelul din nou: clasificatorul și scriitorul se întreabă fiecare cel mult o dată.

**DAT-25.** **Arhiva magaziei la distanță nu e singurul loc.** Aplicația trebuie să meargă și fără tabelul `scena_journal`: jurnalul rămâne atunci întreg în rând (DAT-39).

**Jurnalul**

**DAT-26.** **Forma intrării.** Intrarea trebuie să aibă câmpurile din secțiunea 4.5. `id` este un uuid nou, `at` este ceasul primit de cel care scrie (nu ceasul serverului), `seq` este numărul următor.

**DAT-27.** **Adăugare.** Scrierea unei intrări trebuie să facă, în această ordine: `seq` = capul jurnalului + 1; contorul `journal_seq` primește `seq`; marca rulării (DAT-30); intrarea se îngheață (și `data` se copiază și se îngheață); se adaugă în jurnal. Capul jurnalului este contorul `journal_seq`, iar dacă lipsește, numărul total de intrări (cele din rând plus cele arhivate). Un jurnal gol are capul 0. După golirea jurnalului și ștergerea contorului, `seq` o ia de la 1.

**DAT-28.** **Niciodată editat.** O intrare nu trebuie să se editeze și nu trebuie să se șteargă. Singura operație care golește jurnalul este resetul la datele de pornire. Intrările sunt înghețate: nu se poate schimba nici un câmp.

**DAT-29.** **Ordinea scrierii nu este ordinea întâmplării.** Jurnalul este în ordinea scrierii, iar istoricul de pornire se scrie în blocuri (comenzile din octombrie după documentele din noiembrie). Orice ecran care arată „cele mai noi” trebuie să sorteze după `at` descrescător, iar la egalitate (sau dacă un `at` nu se poate citi) după `seq` descrescător. Pentru „cele mai noi n” (Event Control cere douăsprezece, de douăzeci de ori pe minut) se returnează exact aceeași ordine fără sortarea întregului jurnal: se citește momentul fiecărei intrări o singură dată și se păstrează o listă de cel mult n candidate, inserate prin căutare binară, scoțând ultimul când depășește n.

**DAT-30.** **Marca rulării.** Un tip de intrare care începe cu `control.`, `decision.`, `task.`, `mesaje.`, `teren.`, `qm.` sau cu `financiar.restock` ia câmpul `run` când o simulare e pornită: marca este cea forțată în acel moment (pentru liniile de început și de sfârșit de rulare), altfel `<id scenariu>:<momentul pornirii>` al serii grele curente (de pildă `seara-grea:2026-12-12T16:00:00.000Z`) sau `run_id` dacă seria îl are. Alte tipuri nu iau marca: o comandă plătită de un cumpărător adevărat în timpul unei repetiții rămâne în toate numerele. Dacă intrarea își aduce deja un `run`, acela rămâne.

**DAT-31.** **Jurnalul operațional.** Ecranele care spun ce s-a întâmplat (rezumatul, semnalele, contoarele, problemele zilei, activitatea unui loc, QM) trebuie să citească jurnalul fără liniile unei rulări de simulare care s-a terminat: dacă măcar o intrare are un `run` diferit de rularea de acum (sau nu mai e nicio rulare), se păstrează doar intrările fără `run` sau cu `run` egal cu cel curent. Altfel jurnalul se dă întreg. Paginile de audit citesc jurnalul întreg.

**DAT-32.** **Numărul total.** „Mărimea jurnalului” este numărul intrărilor din rând plus numărul celor arhivate, adică același număr ca înainte să existe arhiva.

**DAT-33.** **Evenimentele și persoanele.** Datele unei intrări nu trebuie să conțină nume sau e-mailuri ale oamenilor dincolo de ce cere tipul (un `actor` e-mail doar la comenzi), niciun conținut al mesajelor, niciun motiv de refuz de pe teren și nicio cheie.

**Arhivarea jurnalului pe Supabase**

**DAT-34.** **Constantele.** Rândul păstrează cele mai noi 5000 de intrări (`SCENA_JOURNAL_KEEP`: un număr întreg de la 1000 în sus; gol, text, 999 sau 2,5 înseamnă 5000; spațiile se taie, deci ` 1500 ` este 1500). Rândul poate depăși 5000 cu cel mult 500 (rezerva) înainte să se facă o tăiere. O salvare mută cel mult 2000 de intrări.

**DAT-35.** **Cum se taie.** La salvarea unei copii cu mai mult de `keep + slack` intrări: numărul de mutat este cel mai mic dintre `intrări - keep` și 2000; cele mai vechi intrări se scriu mai întâi în `scena_journal`, în loturi de 500, și abia după ce toate loturile au reușit rândul se scrie fără ele. O intrare este mereu în rând sau în tabel, niciodată în niciuna. Scrierea aceluiași lot de două ori este inofensivă (tabelul ignoră o cheie pe care o are deja): asta face sigure o reluare, un al doilea scriitor și o salvare care a pierdut cursa.

**DAT-36.** **Ce spune rândul.** Rândul spune despre arhivă două contoare scrise în aceeași salvare cu tăierea: `journal_gen` (generația) și `journal_archived` (câte intrări sunt în tabel). Un contor lipsă înseamnă „jurnalul e întreg în rând”. O generație nouă este un număr întreg aleatoriu între 1 și 2 la puterea 52 minus 1, ca doi scriitori care pornesc una în același moment să nu o împartă.

**DAT-37.** **Număr de ordine în tabel.** Intrarea arhivată poartă `seq` al ei; una veche fără `seq` primește „arhivate până atunci + poziția în lot + 1”.

**DAT-38.** **Reset, readucere.** Un reset sau o readucere înlocuiește contoarele, deci generația dispare: următoarea tăiere pornește o generație nouă. Rândurile generației vechi rămân în tabel (nu se șterge nimic niciodată) și nu se mai citesc.

**DAT-39.** **Tabelul lipsește sau nu răspunde.** Dacă scrierea în tabel eșuează (lipsă, refuz, timp de 3 secunde depășit, rețea), nimic nu se taie, jurnalul rămâne întreg în rând, pagina merge, se notează clasa erorii pentru pagina de stare (`bad_request`, `server`, `timeout`, `network`) și tabelul nu se mai încearcă 60 de secunde (o cerere scurtă pe minut, nu una la fiecare salvare). O scriere care cade la mijloc (primul lot a trecut, al doilea nu) nu taie nimic; lotul trecut rămâne în tabel; la reîncercare se termină fără duplicate.

**DAT-40.** **Jurnalul întreg pentru copii.** O copie de siguranță trebuie să conțină tot jurnalul: intrările arhivate (citite din tabel, în pagini de 1000, ordonate după `seq` apoi `id`) puse înaintea celor din rând, fără cele care apar în ambele locuri, iar contoarele `journal_gen` și `journal_archived` scoase. O copie care nu poate avea tot jurnalul (tabelul nu răspunde, sau mai puține intrări decât `journal_archived`) trebuie refuzată cu „Copia de siguranță nu a putut fi păstrată.”, ceea ce înseamnă că resetul nu se face.

**DAT-41.** **Tabelul e doar de adăugat.** Aplicația trebuie să trimită către `scena_journal` doar `POST` cu `on_conflict=store_row,gen,id`, nicio actualizare și nicio ștergere. Scriptul SQL nu permite altceva nici rolurilor publice.

**Instantaneul, copiile de siguranță, readucerea**

**DAT-42.** **Instantaneul.** Trebuie să existe operațiile: „ia instantaneul” (toate colecțiile, jurnalul, posturile împachetate), „pune instantaneul în loc” și „instantaneul oricărei magazii construite aici”. Încărcarea unui instantaneu golește fiecare colecție și o umple din instantaneu (o colecție lipsă din instantaneu rămâne goală), apoi înlocuiește jurnalul.

**DAT-43.** **Readucerea păstrează comutatoarele.** O readucere sau un reset nu trebuie să pună înapoi „doar citire” sau „fără model” pe ce nu a ales proprietarul: colecția `ops` se păstrează așa cum era înainte, indiferent de ce spune instantaneul. Proprietarul magaziei este anunțat o singură dată, după, ca fișierul să se rescrie și o copie la distanță să știe că e nesalvată. Un reset nu atinge nici `handoff_seen` (jetoanele de predare folosite).

**DAT-44.** **Copiile de siguranță: păstrare.** Se păstrează cele mai noi 3, cea mai nouă prima. Trebuie să existe trei implementări cu aceleași promisiuni: în memorie, în fișiere (`backup-<id>.json` în subfolderul `backups`, fiecare cu `{meta, snapshot}`, scrise întâi `.tmp` apoi redenumite, cele peste 3 șterse) și în rânduri Supabase `backup:<rând>:<id>` (după salvare, cele peste 3 se șterg; o ștergere eșuată nu strică copia păstrată). `latest` este `null` fără nicio copie. Un fișier de copie stricat se sare.

**DAT-45.** **Id-ul unei copii.** Este momentul copiei fără `-`, `:` și `.`, în forma `AAAALLZZTHHMMSSmmmZ`; dacă două copii au același milisecund, a doua primește sufixul `-1`, apoi `-2` și tot așa (pe Supabase se încearcă până la 5 variante, la un 409 se trece la următoarea; după 5 eșecuri copia nu s-a păstrat). Sortarea după id este sortarea în timp.

**DAT-46.** **Copia înaintea resetului.** Copia trebuie făcută înaintea ștergerii; dacă nu poate fi păstrată, cel care a cerut (resetul) nu face nimic. Copiile unui rând nu trebuie să se amestece cu ale altui rând (rândurile `stage` și `jury` au fiecare copiile lor) și nu trebuie să atingă rândul datelor.

**Comutatoarele și starea**

**DAT-47.** **Cinci comutatoare.** `ai_off`, `voice_off`, `emitter_off`, `clock_paused`, `read_only`. Toate pornesc inactive, iar citirea lor nu scrie nimic (magazia nu are nicio înregistrare `ops` până când cineva atinge unul).

**DAT-48.** **Schimbarea.** Un id necunoscut trebuie refuzat cu codul `BAD_SWITCH` și mesajul „Comutatorul nu există.”. Dacă starea cerută este cea existentă, nu se scrie nimic și nu se pune nicio linie în jurnal (câmpul `at` rămâne cel vechi). Altfel se scrie înregistrarea (`id`, `on`, `by`, `at`) și o intrare `ops.switch` cu `actor` `owner`, `subject` `switch:<id>`, `data` `{switch, on}`, `synthetic` fals.

**DAT-49.** **Doar proprietarul.** Un comutator și limba lui QM nu trebuie să le schimbe decât sesiunea cu parolă; cel care schimbă este mereu `owner` (niciodată un nume sau o adresă). Orice rol (organizatorul inclusiv, deși codul lui apare pe un proiector) și lipsa sesiunii trebuie refuzate la acțiunea de server, nu doar ascunse pe pagină.

**DAT-50.** **Ceasul oprit.** La activare, comutatorul `clock_paused` ține în `frozen_ms` momentul simulat al clipei (ora reală de acum plus `clock_offset_min` minute). Cât e activ, ceasul de control întoarce exact acel moment. La dezactivare, `clock_offset_min` se înlocuiește cu rotunjirea la minut a diferenței dintre `frozen_ms` și ora reală de acum, ca simularea să meargă mai departe din același loc, nu de unde a ajuns ora reală. La activare, apoi dezactivare după 10 minute reale, apoi încă un minut real, ceasul arată `frozen_ms` plus 1 minut.

**DAT-51.** **Fără emițător.** Activarea trebuie să oprească și un emițător care rulează (starea lui `running` devine falsă). Cât e activ, „pornește” și „bătaie” ale emițătorului trebuie refuzate cu stare 409, codul `switched_off` și un mesaj care conține „oprit de proprietar” (textul din dicționar: „Emițătorul e oprit de proprietar (comutatorul „Fără emițătorul de evenimente”).” / „The emitter is switched off by the owner (the switch "No event emitter").”). După dezactivare merg din nou.

**DAT-52.** **Doar citire.** Când `read_only` e activ, orice cerere a unei sesiuni cu rol (organizator, post, client, artist, echipă, marketing) care ar scrie ceva trebuie oprită: ce a apucat să scrie nu rămâne și cererea primește eroarea doar-citire (mesajul „Cue Drop este în modul doar-citire: modificările sunt oprite până când proprietarul îl scoate.”; pe API: stare 423, cod `READ_ONLY`). Citirea merge ca de obicei. Proprietarul scrie întotdeauna. Întrebarea „cine cere” se pune doar când modul e pornit, iar refuzul se aplică doar dacă jobul chiar a schimbat ceva (pe magazia la distanță verificarea se face după ce jobul a rulat). Pe magazia locală jobul rulează și, dacă numărul de schimbări diferă, se pune înapoi instantaneul luat înainte (cu comutatoarele păstrate) și se aruncă eroarea. Pe magazia la distanță copia se aruncă și rândul nu se atinge; o altă instanță care nu a văzut comutatorul îl află din rând la cererea următoare.

**DAT-53.** **Fără model și fără voce.** `ai_off` și `voice_off` trebuie să se citească de oriunde, chiar și din cod care nu are magazia la îndemână (clientul modelului, ruta vocii): fiecare instanță ține o copie a comutatoarelor, actualizată la fiecare citire a magaziei (și la fiecare job). Cu `ai_off`, nimic nu mai cheamă modelul: QM, asistentul de bilet, „Ce arde azi”, ofertele și citirea documentelor răspund cu varianta lor fără model și o spun. Cu `voice_off`, nimic nu se mai trimite la ElevenLabs și QM vorbește cu vocea browserului.

**DAT-54.** **Limba lui QM.** Este o setare, nu un comutator: `en` implicit, `ro` la alegerea proprietarului; o valoare alta decât `en` sau `ro` dă `BAD_LANG` „Limba trebuie să fie en sau ro.”. Dacă limba aleasă este deja cea curentă și înregistrarea există, nu se scrie nimic. Altfel se scrie intrarea `ops.setting`.

**DAT-55.** **Comutatoarele supraviețuiesc resetului** (DAT-43) și sunt singurele date pe care „Pornește de la zero” nu le atinge, alături de jetoanele de predare folosite.

**DAT-56.** **Ce știe instanța despre ea însăși.** Fiecare instanță trebuie să țină în memorie (nu în magazie): copia comutatoarelor și a limbii lui QM și momentul citirii lor; sănătatea a trei servicii (`store`, `anthropic`, `elevenlabs`) și a tabelului jurnalului, fiecare cu ultima reușită, ultima cădere și clasa erorii; ultimele 2000 de apeluri la model (moment, reușit sau nu, a răspuns varianta fără model); momentul ultimei scrieri reușite; momentul pornirii. Pagina de stare spune explicit că cifrele sunt ale instanței.

**DAT-57.** **Clasa unei erori.** Din orice eroare se păstrează doar clasa: `timeout`, `network`, `rate_limit`, `auth`, `server`, `bad_request`, `refused`, `switched_off`, `conflict`, `other`. Se alege din câmpul `kind` dacă e una din aceste clase; altfel din nume (conține „timeout” sau „abort” este `timeout`; „connection”, „fetch” sau „network” este `network`; „conflict” este `conflict`); altfel din starea HTTP: 429 `rate_limit`, 401 sau 403 `auth`, 500 sau mai mult `server`, 400 până la 499 `bad_request`; altfel `other`.

**DAT-58.** **Un serviciu e „căzut”** doar dacă are o ultimă cădere, aceasta e mai nouă decât ultima reușită (sau nu există reușită) și nu e mai veche de 15 minute.

**DAT-59.** **Culoarea.** `red`: magazia nu răspunde la verificarea rapidă, sau magazia e „căzută” (DAT-58), sau `read_only` e activ. `amber`: orice alt comutator e activ, sau un serviciu configurat e căzut (modelul cu cheie setată, vocea cu cheie setată), sau emițătorul rulează cu o ultimă eroare, sau, pe Supabase, tabelul jurnalului e căzut. Altfel `ok`. Indicatorul din antet (`nivel=1`) se calculează doar din ce știe instanța deja (comutatoarele copiate și sănătatea serviciilor), fără să citească magazia și fără nicio cerere către vreun serviciu, și dă și lista motivelor: `switch:<id>` pentru fiecare comutator activ și `failing:store`, `failing:anthropic`, `failing:elevenlabs`, `failing:journal` pentru fiecare serviciu căzut (aici fără a verifica dacă cheia e setată). Din acest motiv indicatorul poate întârzia câteva secunde față de pagina de stare.

**DAT-60.** **Starea nu are secrete.** Pagina și ruta de stare nu trebuie să conțină nicio cheie (doar „setată” sau „lipsă”), niciun text trimis, niciun e-mail, nicio adresă de bilet, nicio parolă; doar clase de erori, numere, momente și `owner` ca singurul nume. Un cumpărător din date nu trebuie să apară în stare.

**GraphQL**

**DAT-61.** **O singură rută.** Tot accesul programatic la date trebuie să treacă prin `/api/graphql` (GET sau POST; OPTIONS răspunde fără date). Schema (secțiunea 5.7) are exact operațiile din tabele. Numele operațiilor fără prefix și cele cu `eps_` sunt ale API-ului organizatorilor și nu se redenumesc; ale noastre au prefixul `scena_`.

**DAT-62.** **Bani.** În API banii sunt RON ca numere cu două zecimale (sau `{value, currency: "RON"}`); în magazie sunt bani întregi. Conversia în RON este împărțirea la 100 cu două zecimale; conversia din RON în bani este `RON × 100` rotunjit la întreg (cu o mică corecție pozitivă ca 875,55 să dea exact 87555).

**DAT-63.** **Erorile de utilizator nu se aruncă.** Un id necunoscut, un text ciudat sau un număr extrem trebuie să dea `null`, listă goală sau `user_errors` (cu `code` și `message`), niciodată o eroare GraphQL. Un test trebuie să parcurgă fiecare operație din schemă cu trei feluri de argumente (necunoscut: text `nu-exista`, număr -1, boolean fals; extrem: text de 5000 de caractere, număr 99999999, boolean adevărat; gol: text gol, număr 0, boolean adevărat) și să verifice că niciuna nu aruncă (peste 100 de apeluri).

**DAT-64.** **Cantitățile și numerele care vin ca „număr cu zecimale”.** Cantitatea, numărul de rate, ritmul de admitere și altele sunt tip `Float` în schemă, pentru ca 0, -1 sau 1,5 să ajungă la domeniu și să se întoarcă drept `user_errors`, nu drept eroare de validare GraphQL.

**DAT-65.** **Corpul cererii.** Un POST trebuie să fie JSON (`application/json` sau `application/graphql-response+json`); altfel 415. Corpul are cel mult 1 000 000 de octeți (declarat sau, dacă clientul minte, numărat): altfel 413. O singură operație pe cerere. Cererea se citește o singură dată și GraphQL primește o cerere reconstruită din valoarea citită (nimic din corpul sau din adresa originală nu ajunge la GraphQL).

**DAT-66.** **Fără CORS.** Serverul nu trebuie să răspundă cu drepturi de acces pentru originea oricărui site: CORS oprit. (Din același motiv POST-ul de pe alt site, care nu poate trimite JSON fără o cerere de verificare, nu poate rula o mutație.)

**DAT-67.** **Acces pe operație.** Proprietarul rulează orice. Un rol rulează doar operațiile meseriei lui (secțiunea 5.6, pasul 8), un client doar pe biletele lui, un artist doar pentru actul lui. Verificarea se face pe aceeași valoare citită ca cea primită de GraphQL.

**DAT-68.** **Limitele modelului.** Operațiile `scena_ask` (alocarea `ask`: 10 pe 10 minute pe sesiune și pe bilet), `scena_uploadDocument` și `scena_prepareLaunch` (alocarea `extract`: 6 pe 10 minute pe sesiune), `scena_offers` și `scena_networks` (alocarea `write`: 20 pe 10 minute pe sesiune). Depășirea dă stare 429, cod `TOO_MANY` și mesajul „Prea multe întrebări într-un timp scurt. Mai așteaptă câteva minute.” / „Too many questions in a short time. Wait a few minutes.” Proprietarul este numărat și el (contează creditul, nu rolul). Cheia contorului este sesiunea, plus codul de bare pentru `scena_ask`.

**DAT-69.** **Răspunsurile de eroare ale magaziei.** Eroarea doar-citire dă 423; conflictul repetat 409; magazia căzută 503, toate cu corpul `{errors: [{message, extensions?}]}`, fără detalii și fără cheie. Orice altă eroare nu are răspuns special (o aruncă mai departe).

**Sondajul live**

**DAT-70.** **Cadența.** Fiecare ecran deschis întreabă `scena_live` la fiecare 2 secunde. Cât fila e ascunsă nu se întreabă nimic; când fila revine, sondajul se face imediat. Un sondaj ratat nu e o eroare: ecranul trece pe „se reconectează…” și reîncearcă la intervalul următor. Primul sondaj (cu `since` -1) doar spune unde e jurnalul; fără `initial_seq` dat de pagină, primul răspuns nu declanșează notificări.

**DAT-71.** **Ce face ecranul cu răspunsul.** Reține `seq` din răspuns pentru sondajul următor; dacă nu e primul răspuns și sunt evenimente, le adaugă la notificări (se păstrează cele mai noi 3) și emite evenimentul de browser `scena:live` cu lista lor; dacă nu e primul răspuns și `changed` e adevărat sau sunt evenimente, își recitește datele (reîmprospătarea paginii, nu o redeschidere).

**DAT-72.** **Notificări.** Fiecare dispare după 8 secunde (cea mai veche prima); cel mult 3 odată; la sosirea celei de-a patra cea mai veche iese. O notificare cu același `seq` ca una existentă nu se adaugă a doua oară.

**DAT-73.** **Starea conexiunii.** Pragul „date vechi” este de 15 secunde (cel puțin de 5 ori cadența sondajelor de 2 și 3 secunde), iar după ce fila revine, primul sondaj are 5 secunde grație înainte să se spună vârsta datelor (secțiunea 5.8.3).

**Timpul**

**DAT-74.** **Ora Bucureștiului este aritmetică pură.** Fără bază de date de fusuri orare și fără bibliotecă de date: iarna UTC+2 (EET), vara UTC+3 (EEST); vara începe în ultima duminică a lui martie la 01:00 UTC (inclusiv) și se termină în ultima duminică a lui octombrie la 01:00 UTC (exclusiv). „Ceasul de perete” al Bucureștiului este un moment a cărui câmpuri UTC sunt câmpurile ceasului de perete: `2027-07-09T21:00:00+03:00` dă 21:00 pe perete (18:00 UTC). Funcția inversă (dintr-o citire a peretelui în moment) are două reguli fixe: o citire care se întâmplă de două ori (ora repetată când ceasurile dau înapoi) înseamnă prima dată, pe ora de vară; o citire care nu se întâmplă niciodată (ora sărită când dau înainte) înseamnă momentul pe care l-ar arăta ceasul cu ora veche, adică o oră mai târziu pe perete (de pildă 03:30 în noaptea de 2027-03-28 dă 04:30 pe perete, 01:30 UTC).

**DAT-75.** **Ziua festivalului** se schimbă la 06:00 pe ceasul de perete din București (nu la 06:00 UTC): ziua este data calendaristică a peretelui minus 6 ore. Exemple: `2027-07-10T04:00:00Z` (07:00 local) este ziua 10; `2027-07-10T05:59:00+03:00` este încă ziua 9, iar `06:00+03:00` este ziua 10; `2026-10-25T02:00:00Z` (04:00 local) este 2026-10-24, iar `04:00Z` este 2026-10-25.

**DAT-76.** **Ceasul lui Event Control este altceva.** Event Control își ține ceasul ca un moment ale cărui câmpuri UTC sunt câmpurile ceasului de perete (programul, curbele, ora afișată), ca și cum serverul ar rula pe UTC. Pe ora reală (decalaj 0) ecranele citesc deci ora UTC, nu a Bucureștiului (2 ore în urmă iarna, 3 vara); pagina de stare spune asta și cum se repară (secțiunea 3.5, ceasul). Ziua programului se schimbă și ea la 06:00 pe aceste câmpuri.

**DAT-77.** **Ceasul demo.** Ceasul de control este `ora reală + clock_offset_min minute`, sau, cât comutatorul `clock_paused` e activ și are `frozen_ms`, exact `frozen_ms`. Decalajul se schimbă doar prin cele trei operații din secțiunea 5.9, fiecare scriind o intrare `control.clock_set`; nu se scrie nimic dacă decalajul nu se schimbă.

**DAT-78.** **Cele cinci zile.** Ziua demo trebuie să fie una din 2026-07-08, 09, 10, 11, 12. Ziua festivalului durează de la 12:00 (minutul 720) până la 06:00 a doua zi (minutul 1800, exclusiv; ultimul minut valid este 1799, adică 05:59), cu minutele numărate de la miezul nopții care începe ziua (1530 este 01:30 din noaptea de după).

**DAT-79.** **Reluarea zilelor.** În afara celor cinci zile (ora reală, în afara lui iulie), programul trebuie să joace una din cele cinci zile, câte una pe zi, ca ecranul să fie viu la orice oră: ziua jucată este a (n modulo 5)-a din lista celor cinci zile, numărând de la 0, unde n este numărul întreg de zile scurse de la 1970-01-01 până la ziua festivalului curentă (modulul se ia nenegativ), și indicatorul `replay` este adevărat. Ora jucată este același minut al zilei în acea zi.

**DAT-80.** **Ora porților și linia sursei programului** sunt constantele din secțiunea 4.12(e).

**Sursa de date (Simulare/Live)**

**DAT-81.** **Două valori.** Sursa numerelor din Event Control este `simulator` (implicit; din ceas și din program) sau `live` (din evenimentele sosite la `/api/ingest/events`). Alt text se refuză cu `BAD_SOURCE`. Doar proprietarul și organizatorul o schimbă. Schimbarea nu scrie nicio intrare de jurnal și nu atinge starea emițătorului; scrie `ingest.source`.

**DAT-82.** **Efectul la fiecare cerere.** La fiecare job și la fiecare citire, dacă sursa e `live`, se citesc agregatele evenimentelor (minute pentru porți, plăți, pontaj, stoc, locație și totaluri pe zi) o dată pe cerere, cu partajare de o secundă între sondaje (zece ecrane deschise înseamnă o singură citire, nu zece) și se atașează magaziei ca „hrană” (în memorie, nu se salvează). Dacă sursa e `simulator`, hrana se șterge și nu costă nimic. Nu se citește niciun ceas când sursa nu e `live` (o pagină prerandată nu trebuie să citească ceasul).

**DAT-83.** **Ferestrele hranei.** Minutele porților și plăților: ultimele 130 de minute până la 11 minute în viitor; stocul: ultimele 12; pingurile de locație: ultimele 6; totalurile pe zi: ziua deschiderii și ziua de azi. Dacă citirea eșuează, hrana este marcată `failed` și nimic din ea nu e actual.

**DAT-84.** **Pragul de învechire.** „Fără date” apare după 120 de secunde fără niciun eveniment; `SCENA_LIVE_STALE_SECONDS` îl poate seta între 5 și 3600 (număr întreg; în afara intervalului sau ne-număr, 120).

**DAT-85.** **În Live nu există viitor.** Cursorul de timp nu trece de „acum” și trecutul este istorie înregistrată: „Lucrează de aici” este refuzat. Emițătorul demo ține un `epoch`; ecranele numără doar evenimentele epocii curente a emițătorului, și numai cât decalajul ceasului demo este cel sub care a început epoca (altfel ale emițătorului nu se numără deloc, evenimentele producătorilor reali se numără mereu).

**Gemenul digital**

**DAT-86.** **Un singur loc alege platforma.** Cine citește catalogul, coșurile, comenzile, biletele, cupoanele și planurile de rate trebuie să o facă prin portul de citire, iar un singur loc trebuie să hotărască ce adaptor stă în spatele lui. Azi este mereu adaptorul demo; ziua în care există unul real se schimbă o singură linie.

**DAT-87.** **Adaptorul demo.** Servește exact ce ține magazia (aceleași înregistrări, în aceeași ordine, același obiect), este o „vedere” și nu o copie (o schimbare făcută ulterior în magazie se vede prin el).

**DAT-88.** **Adaptorul gol.** Fiecare metodă a portului, pe adaptorul pentru platforma reală, trebuie să arunce eroarea cu textul „neconectat” și să nu inventeze nimic.

**DAT-89.** **Granița.** În afara adaptorului și a magazinului stand-in (checkout, catalog, cupoane, rate, semănările care îl stochează, paginile magazinului), nimic nu citește direct din magazie colecțiile `products`, `carts`, `orders`, `tickets`, `coupons`, `installment_plans`. Scrierile care încă merg direct în magazie sunt înghețate la exact cinci: atribuirea coșului după un link urmărit ([33](33-bucla.md)), alegerea unui fan care atinge un bilet ([21](21-siguranta-publicului.md)), publicarea unei lansări care scrie produse ([23](23-lansare-anti-frauda.md)), validarea la poartă care scrie un bilet ([14](14-acreditari-poarta-teren.md)) și acceptarea unei oferte care șterge un coș ([20](20-recomandari-suport.md)). O a șasea este o decizie a unui om, nu un accident. Un test trebuie să prindă o citire directă adăugată într-o pagină, într-un modul de domeniu, printr-un alias sau printr-o destructurare (scanarea e după tip, nu după nume).

**DAT-90.** **Referința clientului.** `customer_ref` (hash opac) al stand-in-ului este SHA-256, în hexazecimal cu litere mici (64 de caractere), al textului `scena-stand-in|<e-mailul în litere mici, fără spații la capete>`. Portul răspunde la „cine e acest `customer_ref`” cu `{email}` (în litere mici) dacă a cumpărat cineva cu acea adresă; altfel nimic (și pentru șirul gol sau pentru un e-mail dat în loc de hash).

**DAT-91.** **Oglinda.** Este ce a aflat Scena de la platformă prin contractul de ingestie: `platform` (starea îndoită, `order:<ref>`, `ticket:<ref>`) și `platform_journal` (cheia id-ul evenimentului; doar adăugat). Regulile ei sunt în secțiunea 5.12.2. Nimeni nu citește oglinda încă pe ecrane afară de pagina „Integrare”; poarta, Frontrow etc. citesc standul-in prin port.

**DAT-92.** **Magazinul stand-in anunță prin contract.** Comenzile și biletele lui se trimit ca `order_placed`, `ticket_issued` și `ticket_updated` (intrat la poartă), cu `source` `demo-emitter`, prin același punct de intrare. Regulile sunt în secțiunea 5.12.3.

**DAT-93.** **Cutia de ieșire.** Notează intențiile Scenei către platformă în același job cu decizia care le face; nu le livrează: nu există webhook și nicio cerere către un sistem extern, deci `delivery` rămâne mereu `not_sent`. O intenție numește decizia, niciodată o persoană, o adresă sau un cod pe care îl citește poarta. Regulile sunt în secțiunea 5.12.4.

**DAT-94.** **Nicio persoană în oglindă și în cutia de ieșire.** O persoană este doar `customer_ref`, un hash opac.

### 5.2 Fluxul unei cereri, pas cu pas

**5.2.1 Magazia locală (fișier sau memorie).** Pentru o acțiune de server, o operație GraphQL sau o rută cron:
1. Copia comutatoarelor instanței se actualizează din magazie.
2. Dacă `read_only` e activ și sesiunea e un rol (nu proprietarul): se ia o copie instantaneu a magaziei și numărul de schimbări; se rulează jobul; dacă numărul de schimbări diferă, copia se pune înapoi (cu `ops` păstrat) și se aruncă eroarea doar-citire; altfel se întoarce valoarea.
3. Altfel jobul rulează direct. Jobul rulează cu marcajul „ține magazia” (DAT-24). Înainte să ruleze, dacă sursa e `live`, hrana se încarcă; dacă nu, se șterge.
4. Un rol este un rol doar dacă sesiunea este un cookie de rol; proprietarul, lipsa sesiunii sau o cerere din afara unei cereri (test, script) nu se numără. Întrebarea „cine cheamă” se pune doar când `read_only` e activ.

**5.2.2 Magazia la distanță.** Cererile unei instanțe stau la coadă (DAT-22). Pentru fiecare:
1. Aducere la zi (DAT-15).
2. Încercarea 1: copia comutatoarelor se actualizează din copie, hrana se pregătește, jobul rulează cu marcajul. Dacă aruncă: (a) o eroare de îndrumare a framework-ului înseamnă că cererea a mers (schimbările se păstrează, eroarea se redă la sfârșit); (b) orice altceva aruncă copia și redă eroarea.
3. Dacă e murdară și se cere verificarea scrierilor (rol cu `read_only` activ): dacă JSON-ul instantaneului diferă de cel de la ultima citire, copia se aruncă și se aruncă eroarea doar-citire; dacă e identic, copia se curăță fără eroare.
4. Salvare (DAT-18). Dacă aruncă (rețea), copia se aruncă și eroarea se redă. Rezultatul `clean` sau `saved` încheie cererea. Rezultatul `conflict`: la prima încercare se reîncarcă rândul (dacă reîncărcarea eșuează, copia se aruncă și eroarea se redă) și se trece la încercarea 2 (pasul 2 din nou); la a doua, copia se aruncă și cererea primește eroarea de conflict.
5. O copie „aruncată” are versiunea -1: cererea următoare reîncarcă rândul întreg.

**5.2.3 Citirea pentru pagini.** Copia se aduce la zi (coada), hrana se pregătește, comutatoarele se copiază, se calculează dacă scrierile sunt refuzate pentru sesiunea de acum și se programează, după răspuns, salvarea a ce s-a scris din întâmplare (aruncarea dacă scrierile sunt refuzate). Dacă nu suntem într-o cerere (test, script), nu se programează nimic.

**5.2.4 Acțiunile unui eveniment pregătit.** O pagină citește magazia reală pentru evenimentul demo sau „vederea” unui eveniment pregătit pentru cel activ (cookie de eveniment); o acțiune scrie în magazia pe care pagina a desenat-o, spusă de pagină (`event_id`, nul pentru evenimentul demo), nu ghicită din cookie: o a doua filă care a schimbat evenimentul între timp nu poate face un import să ajungă în evenimentul greșit. Un eveniment pregătit este deschis doar celor care pot pregăti evenimente ([05](05-evenimente.md)).

### 5.3 Protocolul cu Supabase (cereri HTTP exacte)

Baza este `<origine URL>/rest/v1/<tabel>`; tabelul este `scena_store` (jurnalul: `scena_journal`). `<rând>` este numele rândului codificat pentru adresă.

| Scop | Metodă și adresă | Antete în plus | Corp | Răspuns așteptat |
|---|---|---|---|---|
| Verificare rapidă a versiunii | GET `…/scena_store?id=eq.<rând>&select=version` | | | listă cu zero sau un `{version}` |
| Încărcare | GET `…?id=eq.<rând>&select=version,data` | | | listă cu zero sau un `{version, data}` |
| Prima salvare | POST `…/scena_store` | `Prefer: return=minimal` | `{id, version, data}` | 201; 409 înseamnă conflict |
| Salvare | PATCH `…?id=eq.<rând>&version=eq.<v>&select=version` | `Prefer: return=representation` | `{version: v+1, data}` | listă cu un rând; listă goală înseamnă conflict |
| Lista copiilor | GET `…?id=like.<prefix>*&select=id,meta:data->meta`, prefixul `backup:<rând>:` | | | listă de `{id, meta}`, sortată descrescător după `meta.id` |
| Ultima copie | GET `…?id=eq.<id complet>&select=data` | | | `{data: {meta, snapshot}}`; valid doar dacă are `meta` și un instantaneu |
| Copie nouă | POST `…/scena_store` | `Prefer: return=minimal` | `{id: "backup:<rând>:<id copie>", version: 1, data: {meta, snapshot}}` | 201; 409 înseamnă id luat |
| Ștergere copie veche | DELETE `…?id=eq.<id complet>` | | | 204 |
| Mutare în arhivă | POST `…/scena_journal?on_conflict=store_row,gen,id` | `Prefer: resolution=ignore-duplicates,return=minimal` | listă de cel mult 500 `{store_row, gen, seq, id, event}` | oricare 2xx |
| Citire arhivă | GET `…/scena_journal?store_row=eq.<rând>&gen=eq.<gen>&select=event&order=seq.asc,id.asc&limit=1000&offset=<n>` | | | listă de `{event}`; se continuă cât sunt 1000 de rânduri |

Apelurile către `scena_journal` au timpul lor de 3 secunde și nu hrănesc sănătatea magaziei (un tabel lipsă nu înseamnă o magazie căzută). Pentru fiecare apel către `scena_store`, un răspuns sub 500 se notează ca reușit (`ok`), unul de 500 sau mai mult ca eșec `server`, iar o excepție ca `timeout` sau `network`; la o salvare reușită se notează și momentul scrierii.

### 5.4 Jurnalul: ce intră, în ce ordine, cum se arhivează

1. Orice modul scrie o intrare cu operația „adaugă în jurnal” (tip, actor, subiect, date, `synthetic`, `at` din ceasul lui). Rezultatul este intrarea înghețată, cu `id`, `seq`, `at`.
2. Citirile: „listează” cu filtre opționale pe `type` și pe `subject` (în ordinea scrierii); „cele mai noi” (DAT-29); „capul”; „mărimea”; „jurnalul operațional” (DAT-31).
3. Seria de pornire: istoricul semănat are în jur de 400 de intrări scrise în blocuri; „cele mai noi” nu înseamnă „ultimele scrise”.
4. Pe Supabase: la fiecare salvare se aplică DAT-35. La încărcarea unui rând cu jurnalul încă întreg, totul se citește la fel și tabelul nu se atinge cât jurnalul nu depășește limita; un rând vechi cu mai mult decât limita se taie la prima salvare, fără să piardă o intrare și în aceeași ordine. Două instanțe care adaugă și taie simultan nu dublează și nu pierd nicio intrare, iar ordinea este a numerelor `seq`.

### 5.5 Instantaneu, copii, readucere, reset: ce trebuie să facă pașii

1. **Instantaneul** (secțiunea 4.4) se poate lua din orice magazie construită aici. Pe cea la distanță, copia de siguranță are tot jurnalul (DAT-40); instantaneul pentru rând nu.
2. **Copie înainte de reset**: modulul [04](04-start-reset.md) cere „ia instantaneul” și „păstrează copia” (3 locuri, DAT-44); dacă păstrarea eșuează, nu se șterge nimic.
3. **Reset**: golește toate colecțiile în afară de `ops` și `handoff_seen`, golește jurnalul, apoi reface datele de pornire și scrie o linie `demo.reset` (modulul 04). După el contoarele arhivei dispar și generația se schimbă la următoarea tăiere.
4. **Readucere** („Adu înapoi”): pune instantaneul ultimei copii în loc, cu comutatoarele păstrate (DAT-43), și scrie `demo.restore`. Pe Supabase, jurnalul din copie intră întreg în rând și la următoarea tăiere se arhivează într-o generație nouă; rândurile vechi din tabel rămân neatinse.
5. **Previzualizarea resetului** numără tot jurnalul (rând plus arhivă) și nu arată contoarele arhivei ca date de șters.

### 5.6 Ruta `/api/graphql`: verificări în ordine

1. **Forma cererii.** Dacă metoda e POST și tipul nu e JSON: 415 „Trimite cererea ca JSON (Content-Type: application/json).”. Dacă `content-length` declarat depășește 1 000 000: 413 „Cererea este prea mare.”. OPTIONS: răspuns direct, fără date.
2. **Corpul.** Pentru POST, corpul se citește ca text; dacă are peste 1 000 000 de octeți: 413 „Cererea este prea mare.”.
3. **Sesiunea.** Fără sesiune (nici parola, nici un cod de rol valid): 401 `{errors: [{message: "Neautorizat. Intră mai întâi cu parola sau cu un cod."}]}`.
4. **Operația.** Se citește o singură dată. POST: tip JSON (altfel 415 „Cererea trebuie trimisă ca application/json.”), obiect (altfel 400 „O singură operație pe cerere.”), `query` text nevid (altfel 400 „Lipsește interogarea.”), `variables` obiect (altfel `{}`), `operationName` text opțional. GET cu `query`: `query`, `variables` (JSON din adresă; orice altceva decât obiect este `{}`), `operationName`. O citire care aruncă dă 400 „Cererea nu poate fi citită.”.
5. **Adresa goală** (GET fără `query`): doar proprietarul primește editorul (403 „Rolul tău nu are voie să facă asta.” pentru oricine altcineva).
6. **Operații cu model.** Se calculează câmpurile rădăcină ale operației (cu fragmente și variabile). Dacă sunt toate câmpuri de model (`scena_ask`, `scena_uploadDocument`, `scena_prepareLaunch`, `scena_offers`, `scena_networks`) sau `__typename`: se citește magazia (citirea de pagină), se decide accesul pe operație (pasul 8), se numără cererea în alocarea ei (DAT-68; la depășire 429, cod `TOO_MANY`), apoi cererea trece la un server GraphQL ale cărui rezolvatoare iau magazia doar pentru joburi scurte (DAT-24); nu se ține nimic cât așteaptă modelul.
7. **Orice altceva** trece printr-un singur job al ajutorului unic: accesul se decide în interiorul jobului, pe magazia citită, apoi cererea merge la server. Totul se salvează după, cu reluare la conflict (DAT-20).
8. **Decizia pe operație** (după tipul sesiunii): proprietarul trece; o cerere care nu se poate citi dă 403 „Cererea nu poate fi citită.”; `scena_wall` este refuzat oricărui rol; organizatorul trece, dar nu are voie la operațiile de locație ale participantului și la scrierile Studio ale artistului; `marketing` este refuzat la tot; pentru ceilalți operația trebuie să fie în lista rolului (client: operațiile magazinului, campaniilor, lansării, programului, locației, anunțurilor și `scena_live`, `scena_ask`, `scena_notifications`, `scena_chooseFanOption`; artist: `scena_live`, `scena_programme`, `scena_reportFromArtist`, Studio-ul propriului act; post: Event Control în domeniul lui; echipă: `scena_live`, `scena_teamTasks`, `scena_takeTeamTask`, `scena_finishTeamTask`); altfel 403 „Rolul „<rol>” nu poate apela „<operație>”.”. Reguli suplimentare: `scena_live` cere `role` egal cu rolul sesiunii, artistul doar propriul act, clientul doar propriul bilet (dacă dă un cod); `scena_announcements` cu cod de bare doar pentru clientul acelui bilet; operațiile cu bilet (`scena_ask`, `scena_notifications`, `scena_chooseFanOption` și cele de locație) doar clientului care deține biletul. Detaliile pe roluri sunt în [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și [01](01-poarta-roluri-qr.md). Dacă decizia refuză, răspunsul este `{errors: [{message, extensions: {code: "NEAUTORIZAT"}}]}` cu starea deciziei (401 sau 403).
9. **Răspunsul** este cel al serverului GraphQL (200 chiar și cu `errors` de validare), sau erorile din DAT-69.
10. **Mesajul `NEAUTORIZAT`** la nivel de operație (nu de cerere) este un `user_errors` cu `code` `NEAUTORIZAT` și `message` „Rolul tău nu are voie să facă asta.”; operațiile de Event Control îl dau când sesiunea nu are domeniu pentru ce cere.

### 5.7 Operațiile GraphQL (toate)

Schema are 69 de interogări (7 fără prefix, 62 `scena_`) și 94 de mutații (9 fără prefix `scena_`: 7 cu prefixul `eps_` și 2 pentru rate, fără prefix; 85 cu `scena_`). Coloana „Rol” spune ce rol (în afară de proprietar, care poate tot) are voie: `O` organizator, `C` client, `A` artist, `E` echipă, `Po` post (în domeniul lui). Organizatorul poate tot ce nu e interzis explicit mai jos: nu poate `scena_wall` (doar proprietarul) și nici operațiile de locație ale unui participant (`scena_locMe`, `scena_locSetConsent`, `scena_locAddFriend`, `scena_locRemoveFriend`, `scena_locSimOutside`) și scrierile Studio ale artistului (`scena_studioConsent`, `scena_studioScan`, `scena_studioWithdraw`). `marketing` nu are nicio operație. Fiecare mutație care întoarce un „payload” întoarce și `user_errors`: listă de `{code, message}`, goală la succes. Operațiile de JSON (`scena_JSON`) întorc un obiect compact; forma lui este în modulul care deține operația. Detaliile fiecărei operații (câmpurile exacte și regulile) sunt în modulul din ultima coloană; aici sunt contractul de intrare și de ieșire, în cuvinte.

#### 5.7.1 Gemenul API-ului de bilete (fără prefix și `eps_`, copiate exact)

| Operație | Tip | Intrări | Ieșire | Rol | Modul |
|---|---|---|---|---|---|
| `currentStoreProducts` | interogare | nimic | lista produselor magazinului `bp` în ordinea `sort_order`, cu prețul în RON (număr cu zecimale sau nul) | C, O | [24](24-magazin-cos-plata.md) |
| `storeConfig` | interogare | nimic | `website_name`, `base_currency_code`, `enableTickets`, `enableRefund` | C, O | 24 |
| `eps_cart` | interogare | `cart_id` | coșul (`id`, `email`, `total_quantity`, `applied_coupons` ca listă de `{code}`, `items` ca listă de `{uid, quantity, product}`, `prices`: `grand_total {value, currency}`, `booking_fee`, `platform_fee`, `installment_fee`, toate în RON) sau nul | C, O | 24 |
| `customerTickets` | interogare | `email` | biletele cumpărătorului, cu banii în RON | O | 24, 25 |
| `installmentOptionsForCart` | interogare | `cart_id` | `available`, `max_installments`, `options` (pentru fiecare număr de rate: `count`, `installment_amount`, `schedule` cu `installment_number`, `amount`, `due_date`); fără coș: `available` fals și `options` goală | C, O | 24 |
| `getWristbandTransactions` | interogare | `serial` | lista tranzacțiilor brățării (`vendor`, `amount`, `action`, `date`, `time`); o serie necunoscută dă listă goală | O | 24 |
| `customerInstallmentPlans` | interogare | `email` | planurile de rate ale cumpărătorului | O | 24 |
| `eps_createEmptyCart` | mutație | nimic | id-ul text al unui coș nou | C, O | 24 |
| `eps_addProductsToCart` | mutație | `cartId`, `cartItems` (listă de `{sku, quantity}`; `quantity` este `Float`), `context` opțional (`session_id`, `device_id`, `card_fingerprint`, `queue_token`, `verification_code`) | `{cart, user_errors}`; cât e o lansare pornită, `context` trece prin poarta anti-fraudă | C, O | 24, 23 |
| `eps_updateCartItems` | mutație | `cartId`, `uid`, `quantity` (`Float`) | `{cart, user_errors}` | C, O | 24 |
| `eps_removeItemFromCart` | mutație | `cartId`, `uid` | `{cart, user_errors}` | C, O | 24 |
| `eps_setGuestEmailOnCart` | mutație | `cartId`, `email` | `{cart, user_errors}` | C, O | 24 |
| `eps_applyCouponToCart` | mutație | `cartId`, `code` | `{cart, user_errors}` | C, O | 24 |
| `eps_placeRedirectPaymentOrder` | mutație | `cartId`, `context` opțional | `{order {order_number, email, grand_total {value, currency}, coupon_owner, placed_at, synthetic}, redirect_url, user_errors}`; `redirect_url` este `/plata-simulata?order=<număr comandă>`; plasarea este idempotentă (același coș dă aceeași comandă) | C, O | 24 |
| `setInstallmentsOnCart` | mutație | `cartId`, `installmentsCount` (`Float`) | `{success, installments_count, first_installment_amount, schedule, user_errors}` | C, O | 24 |
| `payInstallmentNow` | mutație | `planId` | `{success, plan, user_errors}`; simulat, nu se încasează nimic | O | 24 |

Coșul nu este afectat de o eroare: după un refuz, `cart` este coșul așa cum e acum (sau nul dacă id-ul nu există), iar `user_errors` spune de ce.

#### 5.7.2 Interogări `scena_` (62)

| Operație | Intrări | Ieșire | Rol | Modul |
|---|---|---|---|---|
| `scena_documents` | nimic | documentele (`id`, `name`, `dataset`, `uploaded_at`, `rule_count`) | O | [18](18-juridic.md) |
| `scena_rules` | `status` opțional (`pending` sau `confirmed`) | regulile, cu `status` calculat din `confirmed_by` | O | 18 |
| `scena_conflicts` | nimic | contradicțiile dintre reguli, doar din setul inventat | O | 18 |
| `scena_supportCases` | `status` opțional (`open` sau `closed`) | cazurile de suport cu faptele și sursele lor | O | [20](20-recomandari-suport.md) |
| `scena_intentCounts` | `since` opțional (ISO; implicit începutul zilei, UTC) | întrebările răspunse de atunci, cele mai frecvente primele | O | 20 |
| `scena_campaigns` | nimic | campaniile | C, O | [32](32-campanii-clipuri.md) |
| `scena_campaign` | `id` | campania sau nul | C, O | 32 |
| `scena_leaderboard` | `campaignId`, `limit` (implicit 10) | clasamentul campaniei | C, O | 32 |
| `scena_participant` | `campaignId`, `fanId` | pagina participantului (clipuri, locul) sau nul | C, O | 32 |
| `scena_offers` | `fanId` | cel mult trei oferte ale fanului (stocate și numărate ca arătate prima dată); fan necunoscut dă listă goală | O (și model: alocarea `write`) | 20 |
| `scena_priorities` | nimic | prioritățile ofertelor | O | 20 |
| `scena_offerStats` | `since` opțional | numărătoarea din jurnal pe fiecare gol | O | 20 |
| `scena_launch` | nimic | starea lansării | C, O | [23](23-lansare-anti-frauda.md) |
| `scena_queueStatus` | `sessionId` | locul unei sesiuni în sala de așteptare; jetonul apare când e admisă | C, O | 23 |
| `scena_riskRules` | nimic | regulile de risc | O | 23 |
| `scena_riskThresholds` | nimic | cele două praguri | O | 23 |
| `scena_networks` | nimic | grupuri de trei sau mai mulți cumpărători legați printr-un dispozitiv, o amprentă de card sau e-mailuri asemănătoare; valorile sunt mascate | O (și model: alocarea `write`) | 23 |
| `scena_launchStats` | `since` opțional | numărătoarea din jurnal pe decizii, motive, scor mediu | O | 23 |
| `scena_stoppedAttempts` | `since`, `limit` (implicit 50) | încercările care nu au trecut simplu, cele mai noi primele | O | 23 |
| `scena_programme` | nimic | programul de test (ore locale `AAAA-LL-ZZTHH:MM`, fără fus), sloturi, furnizori, transporturi | C, A, O | [19](19-logistica-program.md) |
| `scena_tasks` | `status` (`de_facut` sau `facut`) | sarcinile din regulile confirmate de termen și cele legate de un slot | O | 19 |
| `scena_notifications` | `barcode` | notificările unui bilet | C (al lui), O | 19 |
| `scena_launchDrafts` | nimic | ciornele „Lansare într-o zi” | O | 23 |
| `scena_launchDraft` | `id` | o ciornă cu lista de verificare, contradicțiile și regulile în așteptare calculate la interogare, sau nul | O | 23 |
| `scena_live` | `since` (întreg; -1 doar întreabă unde e jurnalul), `role`, `subject` opțional | sondajul fiecărui ecran (secțiunea 5.8) | toate rolurile, doar pentru ale lor | acest modul |
| `scena_incidents` | nimic | raportul artistului, din partea organizatorului (gol pentru alt rol) | O | [21](21-siguranta-publicului.md) |
| `scena_incident` | `id` | un incident cu opțiuni și numărătoarea alegerilor | O | 21 |
| `scena_teamTasks` | `team` (`transport`, `tehnic`, `comunicare`, `suport`) opțional | sarcinile echipelor | E, O | 21 |
| `scena_scenarios` | nimic | lista scenariilor regiei | O | [37](37-regie-scenarii.md) |
| `scena_scenarioRun` | nimic | rularea curentă sau cea de pe urmă, sau nul | O | 37 |
| `scena_wall` | `scenario`, `layout` opționale | peretele regiei: ce arată fiecare panou și ce face scenariul; nul pentru orice rol | doar proprietar | 37 |
| `scena_map` | `department_id` opțional | tot ce cere harta: puncte de lucru (poziții, insigne), oameni de tură, departamente, numărătoare; niciodată cele 959 de posturi | O | [06](06-structura-decizii.md) |
| `scena_structure` | nimic | cele 12 direcții cu arborele lor | O | 06 |
| `scena_department` | `id` | vederea unui departament sau nul | O, Po (al lui) | 06, [13](13-departamente-echipa.md) |
| `scena_post` | `id` | vederea unui post sau nul | O, Po (al lui) | 06 |
| `scena_workPoint` | `id` | vederea unui punct de lucru sau nul | O | 06 |
| `scena_decisions` | `department_id`, `work_point_id`, `post_id`, `limit` opționale | deciziile filtrate | O | 06 |
| `scena_search` | `text` | căutare în structură | O | 06 |
| `scena_control` | `focus` (un punct de lucru), `zone`, `at` (moment ISO sau minute cu semn, de pildă `-90`) | răspuns compact JSON pentru Event Control, tăiat la domeniul sesiunii; `at` dă o vedere de citire pentru acel moment | O, Po | [08](08-event-control.md) |
| `scena_controlDay` | nimic | ziua pentru cronologie: cadre ale numerelor (doar simulare), seturile programului, problemele zilei; doar citire | O, Po | 08 |
| `scena_issueReplay` | `key` | o problemă redată: durata ei și deciziile și sosirile de-a lungul ei; nul pentru problema altuia | O, Po | 08 |
| `scena_orgNode` | `kind` (`start`, `root`, `direction`, `department`, `subdepartment`, `team`, `workpoint`, `post`), `id`, `zone` | un nivel al organizației pentru explorator | O, Po | 08 |
| `scena_zone` | `id` | ce arată o zonă: oameni și probleme deschise în domeniul sesiunii și ce au făcut public organizatorii | O, Po | 08 |
| `scena_locMe` | `barcode` | vederea proprie a participantului: acord, poziție, prieteni, cozi, harta mulțimii; goală până când participantul e de acord | C (al lui) | [25](25-bilet-locatie.md) |
| `scena_locOverview` | `cells` (boolean) | ce primește organizatorul: celule cu cel puțin 20 de oameni și totaluri, niciodată o persoană | O | 25 |
| `scena_finPanel` | `id`, `level` (`place` implicit sau `zone`) | conturile și stocul unui loc sau al unei zone, tăiate la sesiune, sume în bani | O, Po | [15](15-firme-contracte.md), [16](16-facturi-bugete-stoc-salarizare.md) |
| `scena_finance` | `kind` (firme, contracte, facturi, bugete) | listele tăiate la domeniul sesiunii | O, Po | 15, 16 |
| `scena_studioArtist` | `act` | vederea artistului: acord, scanare, model, clipuri aprobate; doar a lui | A (al lui), O | [29](29-studio-artisti.md) |
| `scena_studioScans` | nimic | coada scanărilor (nume, mărimi, amprente scurte) | O | 29 |
| `scena_studioModels` | nimic | artiștii cu modelul gata (identificator și nume) | O, Po (Studio) | 29 |
| `scena_studioClips` | nimic | clipurile pe care sesiunea are voie să le citească | O, Po (Studio) | 29 |
| `scena_threads` | `box` (`department` sau `post`), `boxId` | firele de mesaje, cele mai noi primele, cu numărul de necitite; nu marchează nimic citit | O, Po | [11](11-mesaje-jurnal.md) |
| `scena_thread` | `id`, `box`, `boxId` | un fir cu mesajele și predarea lui | O, Po | 11 |
| `scena_messageTargets` | nimic | departamentele pentru lista „scrie către” | O, Po | 11 |
| `scena_handoffs` | `department` | predările deschise ale unui departament, intrate și ieșite, termenul cel mai apropiat primul | O, Po | 11 |
| `scena_eu` | nimic | pagina de telefon a unui post: tura, locul, ce se cere acum, sarcinile, harta cu traseul | Po (al lui) | [14](14-acreditari-poarta-teren.md) |
| `scena_announcements` | `barcode` opțional | anunțurile valabile acum: bannerul (țintit) și lista; cu codul de bare și sesiunea proprie, un anunț de zonă ajunge la cel cu locația pornită aflat în zonă | C, O | 14 |
| `scena_announcementRows` | nimic | anunțurile trimise, cu câte sesiuni l-au arătat (număr, niciodată cine) și zonele alegibile | O | 14 |
| `scena_entryLinks` | nimic | linkurile codurilor QR ale posturilor, cele active primele, cu ultima deschidere | O, Po (șef de departament, pentru al lui) | 14 |
| `scena_evacuationPlan` | `target` (`toata-incinta`, un sector sau o scenă) | planul de evacuare: trasee, debit, timp, echipe; nu pornește nimic | O, Po (șef de siguranță) | 21 |
| `scena_incidentRows` | nimic | incidentele pe care sesiunea le poate deschide, cele mai noi primele | O, Po | 21 |
| `scena_incidentLog` | `key` | cronologia unui incident (cine a văzut, a hotărât, a fost trimis, a răspuns, când s-a închis) | O, Po | 21 |

#### 5.7.3 Mutații `scena_` (85)

| Operație | Intrări | Ieșire | Rol | Modul |
|---|---|---|---|---|
| `scena_evacuationAsk` | `target`, `reason`, `reasonText` | `{ok, data, user_errors}`; dă planul, întrebarea și un jeton „Confirmi?” semnat valabil două minute, pentru această sesiune, o singură dată; nu pornește nimic | O, Po (șef de siguranță) | [21](21-siguranta-publicului.md) |
| `scena_evacuationConfirm` | `token` | idem; pornește evacuarea | idem | 21 |
| `scena_evacuationEndAsk` | nimic | idem pentru încheiere | idem | 21 |
| `scena_evacuationEndConfirm` | `token` | idem | idem | 21 |
| `scena_setDensityThresholds` | `atentie`, `actiune`, `oprire` (persoane pe metru pătrat), `reset` | `{ok, data, user_errors}`; reset pune valorile de pornire; în limitele pe care le dă vederea | O, Po (șef de siguranță) | 21 |
| `scena_euHeartbeat` | nimic | `{ok, data, user_errors}`; postul vine din sesiune; se scrie doar când bătaia păstrată are cam 90 s sau postul nu era activ | Po | [14](14-acreditari-poarta-teren.md) |
| `scena_euAnswer` | `id`, `answer`, `reason`, `text` | idem; răspunsul la o cerere | Po | 14 |
| `scena_euArrive` | nimic | idem; „Am ajuns” | Po | 14 |
| `scena_euReport` | `kind`, `placeId`, `severity`, `note` | idem; raport de pe teren | Po | 14 |
| `scena_dispatchProposal` | `requestId` | idem; o atingere pe propunerea pentru următorul om, niciodată făcută singură | O, Po | 14 |
| `scena_settleDispatch` | nimic | idem; tăcerea unei cereri devine ratare | O, Po | 14 |
| `scena_sendAnnouncement` | `title`, `text`, `target`, `severity`, `minutes` | idem; anunț către participanți | O | 14 |
| `scena_announcementShown` | `id` | idem; doar un contor | C, O | 14 |
| `scena_issueLink` | `postId`, `expiresAt` | idem; link de cod QR pentru un post | O, Po | 14 |
| `scena_revokeLink` | `id` | idem | O, Po | 14 |
| `scena_renameWorkPoint` | `id`, `name` | `{work_point, user_errors}` | O | [06](06-structura-decizii.md) |
| `scena_moveWorkPoint` | `id`, `x`, `z` (de la 0 la 100 pe planul terenului, tăiate în pătrat) | `{work_point, user_errors}` | O | 06 |
| `scena_setDepartmentEnabled` | `id`, `enabled` | `{department, user_errors}` | O | 06 |
| `scena_proposeDecision` | `what`, `where_work_point_id`, `proposed_by_post_id`, `based_on`, `options` (listă), `informed_post_ids`, `tasks`, `procedure_id` | `{decision, user_errors}` | O | 06 |
| `scena_decide` | `id`, `decided_by_post_id`, `chosen`, `why`, `changed`, `tasks`, `informed_post_ids` | `{decision, user_errors}`; coduri `SELF_APPROVAL` (cel care hotărăște a propus) și `NOT_ENTITLED` (nu e deasupra propunătorului și nici numit de procedură) | O | 06 |
| `scena_supersede` | `id`, `proposed_by_post_id`, `decided_by_post_id`, `chosen`, `why` și câmpurile opționale ale unei decizii noi | `{old, new, user_errors}` | O | 06 |
| `scena_takeControlAction` | `issueKey`, `action`, `byPostId` | `{ok, decision_id, task_ids, user_errors}` | O, Po (al lui) | [08](08-event-control.md) |
| `scena_settleControl` | `issueKey` opțional | `{settled, user_errors}` (câte probleme s-au închis) | O, Po (pentru problema lui) | 08 |
| `scena_acceptForecast` | `alertKey`, `byPostId` | `{ok, decision_id, task_ids, user_errors}`; ia recomandarea unei alerte „urmează” prin codul normal al acțiunii; decizia spune că vine din prognoză | O, Po | 08 |
| `scena_setControlClock` | `minutes` (întreg) | `{ok, offset_minutes, user_errors}` (secțiunea 5.9) | O | acest modul |
| `scena_anchorControlClock` | `at` (ISO) | idem; „Lucrează de aici” | O | acest modul |
| `scena_setDemoClock` | `day` (`AAAA-LL-ZZ`), `minute` (720 până la 1799) | idem; fără zi: ora reală | O | acest modul |
| `scena_setDataSource` | `source` (`simulator` sau `live`) | `{ok, source, user_errors}` | O | acest modul |
| `scena_locSetConsent` | `barcode`, `kind` (`locatie` sau `oferte`), `on` | `{ok, message, user_errors}`; da și nu sunt egale, oricând schimbabile | C (al lui) | [25](25-bilet-locatie.md) |
| `scena_locAddFriend` | `barcode`, `code` | idem; răspunsul e același pentru orice cod bine format, nu spune al cui e | C (al lui) | 25 |
| `scena_locRemoveFriend` | `barcode`, `code` | idem | C (al lui) | 25 |
| `scena_locSimOutside` | `barcode`, `outside` | idem; comutator de demo: „am ieșit prin gard” | C (al lui) | 25 |
| `scena_sendMessage` | `fromPostId`, `text` (până la 2000), `threadId`, `toDepartmentId`, `toPostId`, `objectKind`, `objectId`, `subject`, `mentions` | JSON compact cu mesajul și firul; un post scrie doar ca postul lui | O, Po | [11](11-mesaje-jurnal.md) |
| `scena_markThreadRead` | `threadId`, `box`, `boxId` | JSON; singura cale de a scrie „ultima citire”, alături de `scena_markAllRead` | O, Po | 11 |
| `scena_markAllRead` | `box`, `boxId` | JSON | O, Po | 11 |
| `scena_createHandoff` | `fromPostId`, `toDepartmentId`, `subject`, `detail`, `due`, `objectKind`, `objectId` | JSON; deschide un fir | O, Po | 11 |
| `scena_assignTask` | `fromPostId`, `toPostId`, `subject`, `detail`, `due`, `objectKind`, `objectId` | JSON; doar acel post confirmă primirea | O, Po | 11 |
| `scena_advanceHandoff` | `id`, `step` (`primeste`, `in_lucru`, `inchide`, `refuza`), `byPostId`, `reason` | JSON; doar destinatarul, ca postul lui | O, Po | 11 |
| `scena_studioConsent` | `act`, `version` | JSON; pasul unu al unui artist | A (al lui) | [29](29-studio-artisti.md) |
| `scena_studioScan` | `act`, `files` (trei fișiere `{name, size, sha256}`) | JSON; imaginile nu se trimit niciodată | A (al lui) | 29 |
| `scena_studioWithdraw` | `act` | JSON; retrage acordul, mereu | A (al lui) | 29 |
| `scena_studioDecideScan` | `id`, `approve`, `reason` | JSON; o respingere cere motiv | O | 29 |
| `scena_studioRequestClip` | `modelId`, `track`, `format` (`tiktok` sau `instagram`), `style`, `text` | JSON; un creator cere un clip machetă | Po (creator), O | 29 |
| `scena_studioSendClip` | `id` | JSON; trimite spre aprobare | Po (creator), O | 29 |
| `scena_studioDecideClip` | `id`, `approve`, `reason` | JSON | Po (șeful Social Media), O | 29 |
| `scena_studioScheduleClip` | `id`, `at` | JSON; doar o înregistrare, niciun cont atins | Po (șef), O | 29 |
| `scena_studioAttachClip` | `id`, `campaignId` | JSON; leagă un clip aprobat de o campanie | Po (șef), O | 29 |
| `scena_uploadDocument` | `name`, `text`, `dataset` (`real` sau `inventat`) | `{document, accepted, rejected, user_errors}`; `INVALID_DATASET`, `DOCUMENT_EMPTY` | O (model: alocarea `extract`) | [18](18-juridic.md) |
| `scena_confirmRule` | `id` | `{rule, user_errors}`; `RULE_NOT_FOUND` la id necunoscut; confirmatorul este `jurist:demo` | O | 18 |
| `scena_rejectRule` | `id` | `{rule, user_errors}` | O | 18 |
| `scena_previewRuleChange` | `id`, `newValue` | `{tickets_affected, orders_affected, user_errors}`; nu scrie | O | 18 |
| `scena_changeRule` | `id`, `newValue` | `{rule, user_errors}` | O | 18 |
| `scena_ask` | `barcode`, `question` | `{answer {text, facts, ...}, user_errors}` | C (al lui), O (model: alocarea `ask`) | [20](20-recomandari-suport.md) |
| `scena_closeCase` | `id` | `{support_case, user_errors}` | O | 20 |
| `scena_createCampaign` | `input` | `{campaign, user_errors}` | O | [32](32-campanii-clipuri.md) |
| `scena_updateCampaignRules` | `campaignId`, `input` | `{campaign, user_errors}` | O | 32 |
| `scena_joinCampaign` | `campaignId`, `email`, `display_name`, `birth_year`, `accepts_label_rule` | `{participant, user_errors}` | C, O | 32 |
| `scena_connectAccount` | `campaignId`, `fanId`, `platform` (`youtube`, `tiktok`, `instagram`), `handle` (nume cu sau fără `@` sau link) | `{account, user_errors}` | C, O | 32 |
| `scena_registerClip` | `campaignId`, `accountId`, `url` | `{clip, user_errors}` | C, O | 32 |
| `scena_syncCampaign` | `campaignId` | `{...count, user_errors}`; o citire a fiecărui cont; nimic din aplicație nu o cheamă pe cronometru, o face `GET /api/cron/clipuri` | O | 32 |
| `scena_reviewClip` | `clipId`, `decision` (`clear` sau `remove`), `by` | `{clip, user_errors}` | O | 32 |
| `scena_acceptOffer` | `id` | `{...offer, cart_id?, user_errors}`; cu `sku` dă id-ul unui coș nou, fără, oferta se rezervă | O | 20 |
| `scena_declineOffer` | `id` | `{offer, user_errors}` | O | 20 |
| `scena_setPriorities` | `priorities` (listă `{gap, weight, ...}`; `weight` este `Float`) | `{priorities, user_errors}`; se schimbă doar golurile date | O | 20 |
| `scena_startLaunch` | `admitPerTick` (`Float`) | `{launch, user_errors}` | O | [23](23-lansare-anti-frauda.md) |
| `scena_stopLaunch` | nimic | `{launch, user_errors}` | O | 23 |
| `scena_joinQueue` | `sessionId` | `{status, user_errors}` (detalii în modulul 23) | C, O | 23 |
| `scena_admitNext` | nimic | `{admitted, launch}` (detalii în modulul 23); o bătaie: admite următorii (unul din coada lentă la fiecare a treia) | O | 23 |
| `scena_setRiskRule` | `id`, `points` (`Float`), `params` (listă de `{key, value}`) | `{rule, user_errors}` | O | 23 |
| `scena_setThresholds` | `verificare`, `coadaLenta` | `{thresholds, user_errors}` | O | 23 |
| `scena_clearRisk` | `fanId` | `{...fan, user_errors}`; un om scoate un fan din risc: scorul 0, ofertele și locul în clasament revin | O | 23 |
| `scena_simulateLaunch` | `humans`, `bots`, `seed` (`Float`) | `{simulation, user_errors}`; oameni și boți inventați prin funcțiile reale; lansarea trebuie pornită | O | 23 |
| `scena_previewMove` | `slotId`, `newStartsAt` | `{impact, user_errors}`; nu scrie | O | [19](19-logistica-program.md) |
| `scena_applyMove` | `slotId`, `newStartsAt` | `{slot, impact, notified, fans_notified, user_errors}` (detalii în modulul 19, secțiunea 4.6) | O | 19 |
| `scena_setTaskStatus` | `id`, `status` | `{task, user_errors}` | O | 19 |
| `scena_prepareLaunch` | `organizer`, `event`, `storeCode`, `regulament`, `bilete`, `produse` (poate fi gol) | `{draft, user_errors}`; nu publică nimic | O (model: alocarea `extract`) | 23 |
| `scena_publishLaunch` | `id` | `{draft, user_errors}`; refuzat cu `NOT_READY`, o eroare pentru fiecare punct deschis al listei, până când un om le-a hotărât pe toate | O | 23 |
| `scena_reportFromArtist` | `act`, `kind` (`intarziere` cu minute, `anulare` cu motiv `transport`, `sanatate`, `tehnic`, `altul`), `minutes`, `reason`, `note` | `{report, user_errors}` | A (al lui) | [21](21-siguranta-publicului.md) |
| `scena_decideIncident` | `reportId`, `option`, `fanChoices` (`alta_zi`, `beneficiu`, `rambursare`) | `{...decizie, user_errors}`; o anulare cere cel puțin o alegere | O | 21 |
| `scena_chooseFanOption` | `barcode`, `choice`, `detail` | `{...alegere, user_errors}`; `rambursare` doar deschide un caz de suport | C (al lui), O | 21 |
| `scena_takeTeamTask` | `id` | `{task, user_errors}` | E, O | 21 |
| `scena_finishTeamTask` | `id` | `{task, user_errors}` | E, O | 21 |
| `scena_startScenario` | `id`, `mode` (`automat` sau `manual`) | `{run, user_errors}`; un singur scenariu odată | O | [37](37-regie-scenarii.md) |
| `scena_nextScenarioStep` | nimic | `{run, user_errors}` | O | 37 |
| `scena_stopScenario` | nimic | `{run, user_errors}` | O | 37 |

Notă: `{...}` din coloana „Ieșire” înseamnă „obiectul schimbat, sub numele din payload”. Formele exacte (câmp cu câmp) ale fiecărui payload sunt ale modulului din ultima coloană. Pentru acest modul sunt obligatorii exact: `scena_live`, `scena_setDemoClock`, `scena_setControlClock`, `scena_anchorControlClock`, `scena_setDataSource` și regula generală că nicio operație nu aruncă.

### 5.8 Sondajul live

#### 5.8.1 `scena_live` pe server

1. Intrări: `since` (întreg), `role` (unul din `client`, `artist`, `organizator`, `echipa`, `post`, `marketing`), `subject` opțional (codul de bare al biletului pentru un client, id-ul actului pentru un artist). Sesiunea hotărăște rolul și subiectul; argumentele sunt doar sugestii care trebuie să se potrivească.
2. Verdictul accesului, în ordine: fără sesiune: „Nu ești autentificat.”; rol necunoscut: „Rol necunoscut.”; proprietarul poate cere orice rol; un rol cere doar rolul lui, altfel „Rolul tău nu poate citi evenimentele altui rol.”; un artist doar actul lui, altfel „Artistul poate citi doar evenimentele actului lui.”; un client fără subiect este primit, cu subiect trebuie să dețină biletul, altfel „Biletul acesta nu e al tău.”; alte roluri sunt primite fără subiect. Un verdict negativ întoarce `{seq: 0, events: [], changed: false, error: <mesaj>}`, fără eroare GraphQL.
3. Pe un verdict pozitiv: orice sondaj ține în mișcare un scenariu automat în curs (scrie doar când un pas e scadent); seara grea pregătită își închide buclele când oamenii trimiși au ajuns (nu scrie nimic înainte); apoi se calculează răspunsul din jurnal.
4. Răspunsul: `{seq, events, changed, error: null}` cu `error` nul.

#### 5.8.2 Algoritmul răspunsului

1. `head` este capul jurnalului.
2. Dacă rolul nu e valid, `since` nu e număr finit sau `since < 0`: întoarce `{seq: head, events: [], changed: false}`.
3. Dacă `since > head` (jurnalul a fost golit, de pildă după un reset): `{seq: head, events: [], changed: true}` (pagina trebuie să citească din nou).
4. Altfel se parcurge jurnalul din rând, de la cea mai nouă către cea mai veche, oprindu-se la prima intrare cu `seq <= since` (seq-ul unei intrări vechi fără `seq` este poziția ei de la 1). Pentru fiecare intrare se cere verdictul rolului: nul (nu e pentru rol, se sare), „quiet” (se marchează `changed` adevărat, fără notificare) sau o notificare (`changed` adevărat și intrarea intră în listă). Pentru organizator, o notificare poartă și punctul de lucru (`work_point_id`) sau punctele (`work_point_ids`, doar dacă sunt mai multe) la care se referă evenimentul, pentru ca harta să pulseze.
5. Lista de notificări se întoarce de la cea mai veche la cea mai nouă, păstrând doar ultimele 20 (cele mai noi). `seq` din răspuns este `head`.
6. Dacă nu s-a schimbat nimic: `{seq: head, events: [], changed: false}`.

Capul crește cu 1 pentru fiecare intrare; după golirea jurnalului și a contorului, `seq` o ia de la 1; jurnalele vechi fără `seq` continuă de la lungimea lor.

#### 5.8.3 Starea conexiunii pe client

Clientul ține patru fapte: când a pornit ecranul, ultimul sondaj reușit, dacă ultimul a căzut, dacă fila e ascunsă (și când a revenit). Din ele, la un moment dat, spune una din șase stări. Pentru vârsta datelor se ia ultimul sondaj reușit, sau pornirea ecranului dacă niciunul n-a reușit; `seconds` este vârsta în secunde întregi, rotunjită în jos. În ordine:
1. fila ascunsă: `paused` (se consideră actual);
2. fila a revenit de mai puțin de 5 secunde și niciun sondaj n-a răspuns de atunci: `refreshing` (actual);
3. vârsta de cel puțin 15 secunde: `stale` (nu actual), fie că sondajele au căzut, fie că pur și simplu n-au mai venit;
4. ultimul sondaj a căzut: `reconnecting` (nu actual);
5. niciun sondaj reușit încă: `connecting` (actual);
6. altfel: `fresh` (actual).
Un eveniment care nu schimbă nimic (o a doua ascundere, o revenire fără ascundere) nu schimbă starea. Un eșec după reușită trece pe `reconnecting`, iar următorul reușit trece pe `fresh`. Un eșec înaintea oricărui succes este reconectare, apoi date vechi măsurate de la pornirea ecranului. Textele sunt în secțiunea 3.6; lipsa unui punct lung în ele este verificată.

#### 5.8.4 Ce vede fiecare rol (textele din română, în date)

Toate rolurile primesc `quiet` (fără notificare, doar „citește din nou”) pentru tipurile `clip.snapshot`, `queue.joined`, `queue.admitted`, `order.placed`, `support.case_closed`, `clip.reviewed`, `task.status` și `notification.read`, `support.answered`; artistul și echipa nu primesc nimic pentru ele (nul). Restul, pe tip, sunt notificările de mai jos (titlu, apoi detaliu; `href` după `→`). „Org” este organizatorul. Un client sau un artist vede doar ce ține de propriul bilet sau act.

| Tip | Org | Client | Artist | Echipă |
|---|---|---|---|---|
| `ticket.issued` | „Bilet nou vândut” / „<numele produsului sau sku>, comanda <comandă>.” → `/consola` | | | |
| `artist.reported` | `<act> nu mai poate ajunge` (anulare) sau `<act> întârzie <minute>` / „Motiv: <motiv>. Hotărăște ce se întâmplă mai departe.” (fără motiv, doar a doua propoziție) → `/consola/incident/<raport>` | | propriul act: „Anunțul tău a ajuns la organizator” / „Primești răspunsul aici, imediat ce hotărăște.” → `/artist/<act>` | |
| `incident.decided` | „Hotărârea a plecat la echipă” / „<opțiunea>. <n sarcină\|sarcini>, <n bilet anunțat\|bilete anunțate>.” → incident | pentru tipul „anuleaza” sau „inlocuieste”: „Programul s-a schimbat” / „Festivalul a publicat o modificare pentru „<act>”.” → `/program` | propriul act: „Organizatorul a hotărât” / „<opțiunea>.” | „Sarcini noi de la organizator” / „<n sarcină nouă\|sarcini noi> pentru „<act>”.” → `/echipa` |
| `incident.notified` | | propriul bilet: „Mesaj pentru biletul tău” / „Programul s-a schimbat pentru „<act>”. Poți alege ce faci mai departe.” → `/bilet/<cod>` | | |
| `team.task_created` | quiet | | | quiet |
| `team.task_status` | „Sarcină terminată” sau „Sarcină preluată” / „<echipa>: <titlul, 90 de caractere>” → incident | | propriul act: quiet | la fel, → `/echipa` |
| `incident.resolved` | „Incident rezolvat” / „Echipele au terminat tot pentru „<act>”.” | | propriul act: „Totul e rezolvat” / „Echipele au terminat ce aveau de făcut pentru tine.” | „Incident rezolvat” / „Toate sarcinile pentru „<act>” sunt gata.” |
| `fan.chose` | „Un fan a ales” / <eticheta alegerii> | propriul bilet: „Alegerea ta a fost înregistrată” / <eticheta> | | |
| `slot.moved` | „Program mutat” / „<act>: de la <ora veche> la <ora nouă>.” → `/consola/logistica` | „Programul s-a schimbat” / același text → `/program` | actul lui: „Ora ta s-a schimbat” / „Acum începi pe <ora nouă>.” | |
| `studio.scan_submitted` | „Scanare nouă de aprobat” / „<artist> a trimis cele trei imagini (doar nume, mărime și amprentă).” → `/consola/studio` | | propriul act: „Scanarea ta a ajuns la organizator” / „Vezi aici cum merge.” | |
| `studio.scan_decided` | quiet | | propriul act: „Scanarea ta e aprobată” sau „Scanarea ta a fost respinsă” / „Modelul de demo se pregătește.” sau „Motivul e pe pagina ta.” | |
| `studio.consent_withdrawn` | „Acord retras în Studio” / „<artist>: modelul e marcat retras, <n clip oprit\|clipuri oprite>.” | | propriul act: quiet | |
| `studio.consent_given`, `studio.clip_requested`, `studio.clip_sent`, `studio.clip_scheduled`, `studio.clip_attached`, `studio.clip_stopped` | quiet | | | |
| `studio.clip_decided` | quiet | | propriul act, dacă aprobat: „Un clip cu tine a fost aprobat” / „Machetă de demo, conținut generat cu AI.” | |
| `launch.started` | „Lansare pornită” / „Coada e deschisă.” → `/consola/anti-frauda` | „Lansarea a început” / „Intri în sala de așteptare, apoi în magazin.” → `/lansare` | | |
| `launch.stopped` | „Lansare oprită” / „Coada s-a închis.” | „Lansarea s-a încheiat” / „Magazinul e deschis oricum.” → `/magazin` | | |
| `risk.scored` | „Încercare oprită” / „A fost trimisă în coada lentă.” sau „A primit un pas în plus de verificare.” → `/consola/anti-frauda`; pentru decizia „trece”: quiet | | | |
| `clip.flagged` | „Clip trimis la verificare” / „Vizualizările au crescut brusc, fără aprecieri sau comentarii pe măsură.” → `/consola/clipuri` | quiet | | |
| `offer.accepted` | „Ofertă acceptată” / <eticheta golului> → `/consola/recomandari` | | | |
| `support.asked` | „Întrebare nouă la suport” / <întrebarea, 90 de caractere> → `/consola/suport` | | | |
| `support.escalated` | „Caz deschis la suport” / „Regulile se contrazic, deci decide un om.” sau „Răspunsul cere un om.” | | | |
| `rule.changed` | „Regulă schimbată” / „<cheia>: din <vechi> în <nou>.” → `/consola/juridic` | quiet | | |
| `decision.proposed` | „Decizie propusă” / <ce, 110 caractere> → `/consola/decizii` | | | |
| `decision.informed` | „Posturi informate” / „<n post a aflat\|posturi au aflat>: <ce, 90>” | | | |
| `decision.taken` | „Decizie luată” / „<ce, 80>: <ales, 80>.” ; dacă are `source` (un incident sau o schimbare de regulă are propria notificare): quiet | | | |
| `decision.superseded` | „Decizie înlocuită” / <ce, 110> | | | |
| `procedure.noticed`, `procedure.recorded` | <titlul> / <detaliul, 140> → `/consola/decizii` | | | |
| `workpoint.moved`, `workpoint.renamed`, `department.toggled` | quiet | | | |
| `control.issue_opened` | „Problemă: <titlu, 90>” / „O preia cineva acum.” → `/control` | | | |
| `control.action_taken` | „Acțiune: <etichetă, 80>” / <efect, 140> | | | |
| `control.issue_resolved` | „Problemă rezolvată” / „Cifrele au coborât sub prag.” | | | |
| `control.surge_started`, `control.clock_set`, `control.evening_started`, `control.evening_stopped` | quiet | | | |
| `control.restock_ordered` | „Comanda de aprovizionare a fost trimisă” / <eticheta> | | | |
| `control.gate_relieved` | „Ajutoarele au ajuns la poartă” / <eticheta> | | | |
| `control.incident_closed` | „Raportul echipei de securitate” / <eticheta> | | | |
| `qm.direct` | nimic (comanda proprietarului are deja notificarea ei) | | | |
| `siguranta.evacuation_asked` | <eticheta> / „Se așteaptă confirmarea.” → `/control` | | | |
| `siguranta.evacuation_started`, `siguranta.evacuation_ended` | <eticheta> / „<cine, 80>. Decizia aparține responsabilului de siguranță.” | | | |
| `siguranta.thresholds` | <eticheta> / <cine, 80> | | | |
| `mesaj.material_sent` | „Artistul <nume> a trimis materialele” / „A sosit mostra de voce, <n secundă\|secunde>.” sau „A sosit portretul.” → `/consola/mesaj-artist` | | propriul act: quiet | |
| `mesaj.sample_ready` | „Proba artistului <nume> e gata” / „Ascult-o și hotărăște: aprobi sau respingi.” | | propriul act: „Proba ta e gata” / „O vede și organizatorul. Aprobarea e a lui.” | |
| `mesaj.approved`, `mesaj.rejected` | „Mesajul artistului <nume> a fost aprobat” / „Merge la mesajele de mulțumire pentru cumpărători. Alege și alte destinații, dacă vrei.” sau „... a fost respins” / „Artistul vede motivul pe pagina lui.” | | „Organizatorul a aprobat mesajul tău” / „De acum cumpărătorii care te aleg primesc mesajul.” sau „... a respins ...” / „Motivul e pe pagina ta.” | |
| `mesaj.clip_ready` | „Clipul unui cumpărător e gata” / „Mesajul de la <nume>, pregătit dinainte.” sau „... a ajuns pe biletul lui.” | biletul lui: „Ai un mesaj de la <nume>” / „E pe biletul tău. Mesaj generat cu AI, cu acordul artistului.” → `/bilet/<cod>` | | |
| `mesaj.destinations` | „Destinațiile probei aprobate” / <eticheta, 140> | | | |
| `mesaj.picked`, `mesaj.premade_attached`, `mesaj.consent_given`, `mesaj.consent_withdrawn`, `mesaj.text_changed`, `mesaj.generation_asked`, `mesaj.script_source_changed`, `mesaj.script_received`, `mesaj.script_fallback` | quiet | | propriul act: quiet | |
| `scenario.started`, `scenario.finished` | „Scenariu: <titlu>” / <eticheta> → `/regie`; dacă scenariul doar pregătește o stare (seara grea), quiet | | | |
| `scenario.step`, `scenario.stopped` | „Scenariu: <titlu>” / <eticheta> | | | |
| `prezentare.*` (pași, deschidere, lungime, spus, oprit, nume demo) | nimic, intenționat (un anunț pentru fiecare apăsare a telefonului prezentatorului ar fi zgomot în fața sălii; jurnalul păstrează fiecare apăsare cu o etichetă în cuvinte) | | | |
| orice alt tip | nimic | | | |

Un tip care nu apare în tabel nu este pentru nimeni. Nicio notificare nu citește vreun nume sau e-mail: vederea clientului spune doar ce a schimbat festivalul și ce a făcut biletul lui (testele verifică că „altcineva.secret@example.test”, „IBAN” și un cod de bilet străin nu apar în text).

### 5.9 Ceasul demo: operațiile

1. **`scena_setDemoClock(day, minute)`.** Permis proprietarului și organizatorului; oricine altcineva primește `NEAUTORIZAT`. Fără `day`: ceasul revine pe ora reală (decalaj 0). Cu `day`: trebuie să fie una din cele cinci zile, altfel `BAD_DAY` „Ziua trebuie să fie una dintre cele cinci zile ale festivalului, 8 până la 12 iulie.”; `minute` trebuie să fie un număr finit, cel puțin 720 și sub 1800, altfel `BAD_HOUR` „Ora trebuie să fie între 12:00 și 06:00 a doua zi dimineață.” (un `minute` lipsă este tot `BAD_HOUR`). Momentul simulat se pune în ziua aleasă: decalajul în minute este rotunjirea diferenței dintre `miezul nopții UTC al zilei + minute rotunjit` și ora reală de acum, împărțită la 60 000. Decalajul se scrie dacă s-a schimbat; atunci se scrie `control.clock_set` cu `offset_minutes` (și `day`, `minute` rotunjit, dacă s-a ales o zi). Răspunsul: `{ok: true, offset_minutes}`. Exemplu: ceasul pe 2026-07-11 minutul 1530 face ca „ceasul programului” să spună ziua 2026-07-11 și ora 01:30.
2. **`scena_setControlClock(minutes)`.** Doar organizator și proprietar. `minutes` este un întreg; valoarea absolută trebuie să fie cel mult 1440 (24 de ore), altfel `BAD_OFFSET` „Decalajul trebuie să fie de cel mult 24 de ore.”. Se scrie decalajul (rotunjit) dacă s-a schimbat, cu aceeași intrare `control.clock_set` (`offset_minutes`). `0` pune ceasul pe ora reală. Exemplu: `90` dă `offset_minutes` 90.
3. **`scena_anchorControlClock(at)`** („Lucrează de aici”). Doar organizator și proprietar. `at` se citește ca la cursor (secțiunea 5.10); dacă nu se poate citi, `BAD_AT` „Momentul nu poate fi citit.”. Apoi:
   a. cu sursa `live`: `LIVE_PAST` „Cu sursa live, trecutul e istoric înregistrat: acolo nu se lucrează. Acțiunile se fac doar în prezent.”;
   b. momentul se taie la ziua de festival a ceasului (de la 12:00 la 05:59) și se rezolvă ca la cursor; dacă rezultatul este „acum” (în 20 de secunde de acum), nu se face nimic și răspunsul este tot `ok` (decalajul nu se schimbă, nu se scrie nimic);
   c. cu ceasul oprit (`clock_paused` activ): `CLOCK_PAUSED` „Ceasul simulării e oprit. Pornește-l din comutatorul „Ceasul simulării oprit” și apoi alege momentul de lucru.”;
   d. altfel decalajul nou este decalajul de acum plus rotunjirea diferenței în minute dintre momentul privit și ora reală de acum; se scrie și `control.clock_set`. Decalajul **se adună** la cel de dinainte, nu îl înlocuiește.
   Exemple (ziua 9 iulie 2026, ora reală 21:00 UTC): a privi 17:30 dă decalajul -210 și ceasul 17:30; apoi a privi cu 60 de minute înainte de „acum”-ul nou (care e 17:30, deci 18:30) dă -150 și ceasul 18:30; un moment de 09:00 se taie la 12:00; unul de 33:00 (09:00 a doua zi) se taie la 05:59.
4. **Pauza**: comutatorul `clock_paused` (DAT-50).
5. **Cine poate**: un post nu poate (orice încercare dă `NEAUTORIZAT` și decalajul nu se schimbă), un client, un artist și echipa primesc refuz la nivel de operație (403).
6. **Ceasul programului** (ce arată Event Control după o mutare): ziua și ora `HH:MM` ale momentului ceasului de control (de pildă, ziua 2026-07-11 și ceasul `01:30` după mutarea pe minutul 1530).

### 5.10 Cursorul de timp (vedere, nu stare)

1. Cursorul este o stare de vizualizare: un moment pe care ecranul îl privește. Trăiește în adresă (`?t=`, `?viteza=`) și în client; a-l muta nu scrie niciodată în magazie și nu mută ceasul demo al celorlalți.
2. Ce acceptă adresa: un moment ISO care începe cel puțin cu `AAAA-LL-ZZTHH:MM`, sau minute cu semn față de acum (`-90`, `+30`, cel mult patru cifre). Orice altceva sau lipsa înseamnă „acum”. Vitezele de redare sunt 1, 10 și 60 (implicit 10).
3. Intervalul: ziua de festival în care e ceasul demo, de la 12:00 până la 06:00 (ultimul moment privibil: 05:59), ca instante reale. În simulare orice moment din interval; cu sursa `live` trecutul vine din agregatele stocate, iar viitorul nu există ca date: cursorul nu trece de „acum”.
4. Un moment cerut în afara intervalului se taie la margine și se marchează `clamped`. Un moment aflat la cel mult 20 de secunde de „acum” (cadența sondajului) este „acum”. Altfel modul este `past` sau `future`.
5. Acțiunile se fac doar în prezent: cât cursorul nu e „acum”, un buton de acțiune este blocat cu „Acțiunile se fac doar în prezent” și, pentru cine poate muta ceasul, cu „Apasă „Lucrează de aici” ca să poți acționa”.
6. Citirile cu cursor nu scriu nimic.

### 5.11 Comutatorul Simulare/Live

1. `scena_setDataSource(source)`: `source` este `simulator` sau `live`; altceva dă `BAD_SOURCE` „Sursa poate fi „simulator” sau „live”.”. Doar proprietar și organizator; altfel `NEAUTORIZAT`.
2. Valoarea se scrie în configurația ingestiei; emițătorul își păstrează starea. Nu se scrie nicio linie în jurnal. Răspunsul: `{ok: true, source}`.
3. Efectul la citiri este cel din DAT-82 până la DAT-85. Cu `live`, chip-ul de date și nota de date (secțiunea 3.7) spun cât de proaspete sunt cifrele; cu `simulator`, toate numerele sunt inventate și chip-ul o spune.
4. Pagina „Surse” ([22](22-integrare-ingestie.md)) arată aceeași sursă cu textele „Sursa Event Control: Live” / „Sursa Event Control: Simulare”.

### 5.12 Gemenul digital al platformei de bilete

#### 5.12.1 Portul de citire

Portul oferă, fără să scrie nimic: produsele (listă în ordinea platformei, după sku, dacă există, număr), coșurile (listă, după id), comenzile (listă, după număr, număr), biletele (listă, după codul de bare, ale unei comenzi, număr), cuponul (cine deține un cod, dacă există un cod, primul cod al unui proprietar sau nul), planul de rate după id și „cine e acest `customer_ref`”. Un cod sau un id care nu există dă „nimic găsit”, `false` sau lista goală, niciodată o eroare. Biletele unei comenzi sunt cele care o numesc, iar împreună pentru toate comenzile dau toate biletele. Un cod de cupon și proprietarul lui se indică reciproc (pentru `ANDRU27`, proprietarul `fan:demo`; pentru un proprietar necunoscut, `null`). Un plan de rate (de pildă cel al comenzii cu 8 rate) are `installments_count` 8.

#### 5.12.2 Oglinda (contractul de bilete)

Evenimentele luate în oglindă sunt de patru feluri (`order_placed`, `ticket_issued`, `ticket_updated`, `order_refunded`); forma lor de intrare (câmpuri, validare, chei, limite) este în modulul [22](22-integrare-ingestie.md). Un lot se aplică în ordinea sosirii, eveniment cu eveniment:
1. Dacă id-ul evenimentului e deja în `platform_journal`: este o repetare, se numără ca „duplicat” și nu schimbă nimic.
2. Altfel se aplică:
   - `order_placed`: dacă o comandă cu acel `order_ref` există, refuz `ref_exists`; altfel se scrie comanda cu starea `placed`, `refunded` 0, `placed_at` din `ts`, `coupon` sau nul, liniile copiate.
   - `ticket_issued`: dacă biletul există, `ref_exists`; altfel se scrie cu starea `valid`, sau `cancelled` dacă comanda lui e deja rambursată integral (ordinea nu e promisă: un bilet poate sosi după rambursarea comenzii lui), `personalized`, `checked_in`, `transferred` false.
   - `ticket_updated` cu `change` unul din `personalized`, `checked_in`, `transferred`: biletul trebuie să existe (altfel `unknown_ticket`); `transferred` pune și `customer_ref` nou (sau îl păstrează pe cel de acum dacă lipsește).
   - `order_refunded` cu `amount`: comanda trebuie să existe (altfel `unknown_order`); suma rambursată crește cu `amount`; dacă depășește totalul, `refund_exceeds_total` (nimic nu se scrie); dacă ajunge la total, comanda devine `refunded` și toate biletele ei devin `cancelled`.
3. Un eveniment aplicat se scrie în `platform_journal` cu `received_at` egal cu ceasul primitorului și `ref` egal cu `ticket_ref` pentru bilete și `order_ref` pentru comenzi. Un eveniment refuzat nu lasă urme și poate fi retrimis.
4. Rezultatul unui lot: `accepted` (câte au fost noi), `duplicates`, `errors` (listă de `{index, reason}`, unde `index` este poziția în lot).
5. Motivele refuzului, cu textul pentru producător: `unknown_order` „Comanda nu există în oglindă: trimite întâi order_placed, apoi retrimite.”; `unknown_ticket` „Biletul nu există în oglindă: trimite întâi ticket_issued, apoi retrimite.”; `ref_exists` „O comandă sau un bilet cu acest ref există deja (cu alt id de eveniment).”; `refund_exceeds_total` „Suma rambursată depășește totalul comenzii.”
6. Oglinda cunoaște „ultimul eveniment” ca momentul `received_at` cel mai mare, opțional pe producător (`null` dacă niciunul). Jurnalul oglinzii se listează cel mai nou primit primul, la egalitate după id.
7. `source` egal cu `demo-emitter` înseamnă magazinul stand-in; orice altceva este o platformă.

#### 5.12.3 Magazinul stand-in își anunță comenzile

La fiecare bătaie a emițătorului (modulul [37](37-regie-scenarii.md) / [22](22-integrare-ingestie.md)), magazinul de demo produce evenimente de contract din ce are, citind prin port și prin oglindă și nescriind nici una, nici alta:
1. Doar comenzile din ultimele 23 de ore (punctul de intrare nu ia nimic mai vechi de o zi); istoricul semănat din lunile trecute nu se anunță niciodată.
2. Pentru fiecare comandă care nu e în oglindă: `order_placed` cu id `standin.order_placed.<număr comandă>`, `source` `demo-emitter`, `ts` egal cu cel mai mic dintre momentul plasării și acum, `order_ref` numărul comenzii, `customer_ref` hash-ul din DAT-90, `total` totalul comenzii în bani, `coupon` dacă a avut, `lines` (sku, cantitate) cel mult 50.
3. Pentru fiecare bilet al comenzii care nu e în oglindă: `ticket_issued` cu id `standin.ticket_issued.<ref bilet>`; `ticket_ref` este `SCN-T-` urmat de `entity_id` completat cu zerouri la 6 cifre (niciodată codul de bare, pe care îl citește poarta); `sku` este `mapping_name` al biletului.
4. Un bilet intrat la poartă (`checkin_done`, sau `last_gate` nenul, sau `inside_since` nenul) și încă nemarcat intrat în oglindă primește `ticket_updated` cu `change` `checked_in`, id `standin.ticket_updated.<ref>.checked_in` și `ts` egal cu acum, după `ticket_issued`.
5. O bătaie adaugă cel mult 300 de evenimente (restul vine la bătaia următoare); o a doua bătaie nu retrimite ce e deja în oglindă; nici adresa, nici codul de bare nu pleacă din magazin.
6. Evenimentele sunt valide pe schema contractului. Trimise prin punctul de intrare cu cheia producătorului `demo-emitter`, ajung în oglindă cu `source` `demo-emitter`. Un tick al emițătorului le pune în oglindă, nu le numără în `sent_total` și la a doua bătaie nu le mai trimite.

#### 5.12.4 Cutia de ieșire

1. Singura decizie care scrie azi aici este aprobarea de către un organizator a unei cereri Frontrow pentru un bilet de festival (`grant_ticket`, recompensa „w-2” în datele demo): `ref` este id-ul cererii, `detail` este id-ul recompensei, `created_at` momentul deciziei, `delivery` `not_sent`. Nu scriu nimic: recompensele de tip marfă (`w-1`), meet and greet (`w-3`) și backstage (`w-4`), o cerere în așteptare și un refuz. `issue_coupon` și `open_refund_case` sunt numite de audit și nu au încă un producător; pagina o spune.
2. O a doua apăsare pe aceeași aprobare nu scrie nimic nou și nu schimbă ora. Scrierea se face în același job cu decizia.
3. Citiri: toate intențiile, cele mai noi primele, la egalitate după id; numărătoarea pe cele trei tipuri are mereu toate cele trei chei (`grant_ticket`, `issue_coupon`, `open_refund_case`), cu 0 unde nu e nimic.
4. Colecția este în grupul de resetare Frontrow: o pornire de la zero o golește.

#### 5.12.5 Panorama „Integrare”

Pagina `/consola/integrare` ([22](22-integrare-ingestie.md)) citește un singur obiect, calculat din magazie, fără să scrie, cu doar numere care există (un număr de nimic este 0, un moment care nu s-a întâmplat este nul):
- `port`: `products`, `orders`, `tickets` (ce servește portul; mereu ce are magazinul stand-in);
- `mirror`: `orders` și `tickets` fiecare cu `total`, `stand_in`, `platform` (împărțit după `source`); `refunded_orders` (comenzi cu `refunded` mai mare ca 0); `checked_in_tickets`; `journal` (câte evenimente); `by_kind` cu toate cele patru tipuri prezente; `last_at` și `last_platform_at` (ISO sau nul; al doilea doar pentru un producător care nu e stand-in-ul); `heard_from_platform` (adevărat doar dacă a venit un eveniment de la ceva diferit de stand-in); `recent` (cel mult 8, cele mai noi primele, fără persoane);
- `scena`: numere ale înregistrărilor existente: `posts`, `accreditations`, `decisions`, `journal_events`, `tracked_links`, `frontrow_requests`, `qm_questions`;
- `outbox`: `total`, `by_type`, `recent` (cel mult 8).
Exemplu din teste: o magazie fără evenimente de bilete are oglinda goală; cu un producător stand-in și unul `ticketing` care au trimis 9 evenimente, `mirror.orders` este `{total 3, stand_in 1, platform 2}`, `mirror.tickets` este `{total 3, stand_in 2, platform 1}`, `checked_in_tickets` 2, `refunded_orders` 1, `journal` 9, `by_kind` `{order_placed 3, ticket_issued 3, ticket_updated 2, order_refunded 1}`.

### 5.13 Starea scenei: rute, calcul și coduri

1. **`GET /api/regie/stare`**: doar proprietarul. Fără sesiune: 401 `{error: "Neautorizat."}`; orice rol: 403 `{error: "Doar proprietarul poate vedea starea."}`. Cu `?nivel=1`: răspunde doar cu `{level, reasons}` (secțiunea DAT-59), fără să citească magazia. Fără: starea completă (mai jos). Antetul `Cache-Control: no-store` pe toate. Magazie căzută: erorile din DAT-69.
2. **`GET /api/regie/modul`**: oricare sesiune; răspunde doar `{read_only: <adevărat/fals>}` (nimic din celelalte comutatoare; sunt ale proprietarului). Fără sesiune 401. Citește magazia ca să aducă comutatoarele la zi.
3. **Starea completă** are cheile: `generated_at`, `level`, `store`, `keys`, `services`, `model`, `emitter`, `switches`, `clock`, `qm_lang`, `backups`, `instance`.
   - `store`: `backend` (`supabase`, `file`, `memory`), `row` (numele rândului pe Supabase, altfel `-`), `size_bytes` (lungimea JSON a instantaneului), `version` (a copiei locale sau nul), `records` (suma intrărilor din toate colecțiile), `journal` (intrările din rând plus cele arhivate), `journal_archive` (`archived`, `state`, `last_fail_at`, `error_class`), `last_write_at`, `health` (`ok`, `ms`). `state` este `fallback` dacă backend-ul e Supabase și tabelul jurnalului e căzut (DAT-58), altfel `ok` dacă `archived` e mai mare ca 0 sau tabelul a răspuns vreodată, altfel `idle`.
   - `keys`: `anthropic`, `elevenlabs` (adevărat doar dacă `ANTHROPIC_API_KEY`, respectiv `ELEVENLABS_API_KEY` are o valoare nevidă; valoarea nu se pune niciodată).
   - `services`: pentru `store`, `anthropic`, `elevenlabs`: `last_ok_at`, `last_fail_at`, `error_class`, `configured` (`store` mereu adevărat).
   - `model`: `calls_last_hour` cu `total`, `failed`, `fallback`, pe ultima oră a instanței.
   - `emitter`: `running`, `last_tick_at`, `sent_total`, `failing` (adevărat dacă `last_error` e nenul).
   - `switches`: pentru fiecare dintre cele cinci, în ordinea fixă, `{id, on, by, at}` (`by` și `at` nule dacă nu a fost atins).
   - `clock`: `shown` (ora `HH:MM` a ceasului de control), `bucharest` (ora `HH:MM` a Bucureștiului), `offset_min` (decalajul), `paused` (comutatorul), `behind_min` (diferența dintre peretele Bucureștiului și ora reală, în minute, adică 120 iarna, 180 vara). Exemple: pe 2026-12-12 la 12:00 UTC, `shown` 12:00, `bucharest` 14:00, `behind_min` 120; pe 2026-07-09 la 12:00 UTC, `bucharest` 15:00, `behind_min` 180; după un decalaj de 120 de minute la 12:00 UTC, `shown` 14:00; cu ceasul oprit la 12:00 UTC și citit la 12:30 UTC, `shown` 12:00 și `bucharest` 14:30.
   - `qm_lang`: `value`, `by`, `at`.
   - `backups`: pentru fiecare copie doar `at`, `by`, `records`, `journal`, `bytes`, fără date.
   - `instance`: `started_at`, `switches_read_at`.
   Cheile de nivel superior sunt exact cele douăsprezece de mai sus.
4. **Fără secrete și fără oameni**: nicio cheie, niciun e-mail (nicio secvență de forma `text@domeniu.tld`), nicio adresă de bilet, nicio parolă în textul serializat al stării.

## 6. Integrări și cazuri limită

### 6.1 Servicii externe, API-uri de browser și variabile de mediu

**Variabile de mediu** (doar nume; valorile nu se scriu nicăieri):

| Nume | Pentru ce | Implicit și reguli |
|---|---|---|
| `SCENA_STORE` | alege magazia la distanță cu valoarea `supabase` (fără majuscule și spații) | lipsă sau altceva: fișier sau memorie |
| `SUPABASE_URL` | adresa proiectului, `https://<proiect>.supabase.co`; `http` doar pe `localhost` sau `127.0.0.1` | obligatorie cu `SCENA_STORE=supabase` |
| `SUPABASE_SERVICE_ROLE_KEY` | cheia „service role”; nu iese niciodată din server | obligatorie cu `SCENA_STORE=supabase` |
| `SCENA_STORE_ACCESS_KEY` | a doua cheie, trimisă ca antet `x-scena-key`, când `SUPABASE_SERVICE_ROLE_KEY` este o cheie publică și politicile tabelului verifică antetul | opțională |
| `SCENA_STORE_ROW` | rândul tabelului pentru această instalare | `main`; reguli în DAT-11 |
| `SCENA_JOURNAL_KEEP` | câte intrări de jurnal rămân în rând | 5000, minimum 1000 |
| `SCENA_DATA_DIR` | folderul fișierului local și al copiilor | `.data` din folderul de lucru |
| `SCENA_PERSIST` | `0` oprește păstrarea în fișier (memorie) | pornit |
| `NODE_ENV` | `test` oprește fișierul | |
| `SCENA_LIVE_STALE_SECONDS` | pragul „fără date” al sursei live | 120, între 5 și 3600 |
| `SCENA_PASSWORD`, `SCENA_SESSION_SECRET` | parola proprietarului și cheia de semnare a sesiunilor (modulul [01](01-poarta-roluri-qr.md)) | |
| `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY` | doar „setată” sau „lipsă” pe pagina de stare | |
| `CRON_SECRET` | rutele cron răspund 401 fără el când e setat | |

**Supabase (REST/PostgREST).** Doar `fetch`, fără bibliotecă client. Tabelele sunt `scena_store` și `scena_journal` (secțiunea 4.7); evenimentele brute ale sursei live stau într-un al treilea tabel, `scena_events`, descris în [22](22-integrare-ingestie.md), nu în rândul unic. Timp limită: 10 secunde pentru `scena_store`, 3 secunde pentru `scena_journal`. Un tabel `scena_journal` lipsă nu strică aplicația (DAT-39). Un test fals al Supabase trebuie să existe în teste: o hartă de rânduri după id, GET cu `select`, POST care dă 409 la id existent, PATCH condiționat de versiune, DELETE, `like` cu prefix, plus un cârlig înainte de PATCH, unul care eșuează cererea și unul care o face să lipsească.

**Vercel.** Fără cronometre și fără websockets; ecranele sondează. O sarcină „după răspuns” (a framework-ului) salvează ce a scris o pagină de citire. Rutele cron (`/api/cron/clipuri` și altele) trec prin același ajutor unic. Fiecare instanță are propria copie; o instanță care n-a văzut un comutator îl află din rând la cererea ei următoare.

**Planul B pe laptop.** O comandă locală pornește aplicația construită pe `http://localhost:4410`, fără nicio cheie și fără internet: modelul răspunde din reguli, vocea este a browserului, datele sunt un fișier. Datele sunt o copie a unui instantaneu cu nume (implicit `seed`) pusă în folderul de rulare (ignorat de git); fișierul dezvoltatorului nu se atinge (DAT-07). Este opțional pentru recreare.

**API-uri de browser.** `fetch` către `/api/graphql`, `/api/regie/stare`, `/api/regie/modul`; `document.hidden` și evenimentul `visibilitychange` (sondajul se oprește cu fila ascunsă și pornește imediat când revine); `setInterval` pentru indicator (15 s), banner (10 s) și sondaj (2 s, ca un lanț de `setTimeout`); `CustomEvent` cu numele `scena:live` (detaliu: lista notificărilor sondajului) și evenimentul `scena:ops-changed`; `Intl.DateTimeFormat` pentru etichetele de oră: ora unei notificări este `HH:MM` în română (24 de ore) pe fusul `Europe/Bucharest`; o etichetă a unui moment din altă zi decât cea de referință (zi calendaristică în București) este `ZZ.LL HH:MM`.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Fișierul local lipsește sau nu e JSON sau nu are forma unui instantaneu | Magazie goală, fără excepție; prima scriere creează fișierul |
| Rândul Supabase nu există | Copia devine datele de pornire, nesalvată; primul job le salvează cu versiunea 1 prin inserare |
| Doi scriitori pornesc simultan fără rând | Unul inserează, celălalt primește 409, reîncarcă și reia pe rândul lui; ambele schimbări rămân |
| Rândul are altă versiune la salvare | Conflict: reîncărcare și o singură reluare; a doua oară eroare clară, nimic suprascris, copia aruncată |
| Un job aruncă după ce a scris ceva | Schimbările se aruncă, copia se reîncarcă la cererea următoare; excepția: erorile de îndrumare ale framework-ului păstrează schimbările |
| Rețea căzută sau 500 | Eroarea „Nu pot ajunge la baza de date. Încearcă din nou peste câteva secunde.”, fără cheie în mesaj; 503 pe API |
| Răspuns 200 al cărui corp nu e JSON | Aceeași eroare |
| Rând cu `data` fără formă de instantaneu | „Rândul din baza de date nu are forma așteptată.”; datele locale nu se înlocuiesc |
| O cerere de citire a paginii a scris ceva din întâmplare (o ofertă arătată) | Se salvează după răspuns; în modul doar-citire pentru un rol se aruncă; un conflict acolo nu dă eroare |
| Trei cereri simultane pe aceeași instanță | Stau la coadă; rezultatul e versiunea +3 și toate schimbările |
| O cerere nu schimbă nimic sau schimbă într-o valoare egală | Nu se scrie nimic, versiunea rămâne |
| `SCENA_STORE_ROW` cu o valoare nepermisă | Eroare la pornire; nu se trece pe alt rând |
| Două rânduri (`stage`, `jury`) pe același tabel | Date și copii separate; fiecare instalare își spune rândul pe pagina de stare |
| Jurnalul depășește 5500 de intrări pe Supabase | Cele mai vechi (cel mult 2000 odată) se mută în `scena_journal`; rândul rămâne cu ≥ 5000 |
| Tabelul `scena_journal` lipsește, refuză sau expiră | Pagina merge; jurnalul rămâne întreg în rând; indicator galben „fallback”; nu se mai încearcă 60 de secunde; la reîncercare se termină tăierea |
| Un lot al arhivei a trecut, următorul nu | Nu se taie nimic; la reîncercare lotul trecut nu se dublează |
| Acelasi lot trimis de două ori | Tabelul îl ignoră (aceeași cheie) |
| Salvarea pierde cursa după ce a copiat în arhivă | Copia rămâne în tabel; reluarea o scrie din nou fără duplicate |
| Copie de siguranță cu arhiva nepusă la dispoziție | Copia nu se păstrează; resetul nu se face |
| `read_only` pornit și un organizator scrie | Nimic nu rămâne; cererea primește 423 cu mesajul doar-citire; citirile merg |
| `read_only` pornit și proprietarul scrie | Se salvează ca de obicei |
| Reset sau readucere când `read_only` e pornit | Comutatorul rămâne pornit (nu e atins) |
| Comutator cerut în starea în care e deja | Nimic scris, nicio linie în jurnal, `at` neschimbat |
| `clock_paused` pornit și se cere „Lucrează de aici” | `CLOCK_PAUSED`; decalajul nu se schimbă |
| `clock_paused` oprit după 10 minute reale | Simularea merge mai departe de unde a rămas; decalajul se rescrie |
| Sursa `live` și „Lucrează de aici” | `LIVE_PAST` |
| Sursa `live` fără niciun eveniment | Chip „Live · fără date” stacojiu și nota „Sursa live nu a primit încă niciun eveniment...” |
| Sursa `live` și citirea evenimentelor eșuează | Hrana este marcată `failed`; nimic din ea nu e actual; cererea merge mai departe |
| Ceasul demo pe ora reală, în afara lui iulie | Programul joacă una din cele cinci zile (câte una pe zi), cu `replay` adevărat |
| Salt între ora de iarnă și de vară | Ziua festivalului rămâne câte 24 de ore pe perete; ora repetată înseamnă prima trecere, ora sărită înseamnă ora cu o oră mai târziu |
| `scena_live` cu `since` negativ | Doar spune unde e jurnalul; fără notificări |
| `scena_live` cu `since` mai mare decât capul | `changed` adevărat, fără evenimente: pagina se reîncarcă (după un reset) |
| Mai mult de 20 de notificări într-un sondaj | Se păstrează cele mai noi 20 |
| Intrări de jurnal salvate fără `seq` | Locul lor în jurnal (de la 1) ține loc de `seq`; noile continuă de la lungimea jurnalului |
| Un client cere `scena_live` cu biletul altcuiva | `{seq: 0, events: [], changed: false, error: "Biletul acesta nu e al tău."}` |
| Un rol cere `scena_live` pentru alt rol | `error` „Rolul tău nu poate citi evenimentele altui rol.” |
| Cerere POST cu alt tip decât JSON | 415 |
| Cerere de peste 1 000 000 de octeți | 413, declarat sau numărat |
| Cerere cu mai multe operații | Se citește doar una; un tablou este refuzat cu 400 „O singură operație pe cerere.” |
| O operație cu model depășește alocarea | 429, cod `TOO_MANY`, mesaj în română sau engleză după alocare (RO e standardul din API) |
| O operație GraphQL cu id necunoscut | `null`, listă goală sau `user_errors`; niciodată o eroare GraphQL |
| Un rol cere o operație care nu e a lui | 403 „Rolul „<rol>” nu poate apela „<operație>”.” |
| Organizatorul cere `scena_wall` | 403, doar proprietarul |
| Comutatorul `ai_off` pornit | Orice cod care chema modelul răspunde cu varianta fără model; clasa `switched_off` apare în stare |
| Pagina de stare cerută de un organizator | 403 pe rută; pagina refuză prin verificarea accesului |
| Un jeton de predare folosit a doua oară | Refuzat (modulul 01); `handoff_seen` îl ține minte până expiră |
| Un bilet al stand-in-ului sosește după rambursarea comenzii | Se naște `cancelled` |
| Un eveniment `ticket_updated` pentru un bilet necunoscut | `unknown_ticket`; nu rămâne nicio urmă; se poate retrimite |
| O rambursare peste total | `refund_exceeds_total`; nimic scris |
| A doua aprobare a aceleiași cereri Frontrow | Nicio intenție nouă, ora neschimbată |

### 6.3 Precizări

Precizările de aici au prioritate peste secțiunile de mai sus.

1. **Nume de colecții.** Colecțiile se numesc cu litere mici și liniuță jos, exact ca în secțiunea 4.2, și acestea sunt cheile din instantaneul salvat. Nu trebuie să se păstreze alte nume.
2. **Banii în `fee_amount`.** La produsele cu `fee_type` `fixed`, `fee_amount` este în RON (nu în bani), la `percent` este un procent. Toate celelalte sume ale magaziei sunt bani întregi. API-ul le dă în RON.
3. **Cine este „rol”.** Pentru doar-citire, „rol” înseamnă orice sesiune cu cookie de rol, inclusiv `marketing` și `post`. Proprietarul nu este rol. Lipsa sesiunii (o cerere din afara unei cereri, un test) nu este rol.
4. **Ceasul scris în jurnal.** `at` al unei intrări vine de la cel care o scrie (un test dă un ceas fix; serverul dă ora reală). Comutatoarele și ceasul demo scriu cu ora reală a serverului, nu cu cea simulată.
5. **Instantaneul include `ops`.** Un instantaneu (și o copie de siguranță) conține comutatoarele din clipa luării lui, dar o readucere nu le pune înapoi (DAT-43).
6. **Reluarea nu repetă efectele lente.** Un job reluat după un conflict poate fi rulat de două ori, deci nu trebuie să facă nimic cu efecte în afara magaziei (apel la model, la voce, la un serviciu): acestea se fac înainte sau după, în afara jobului (DAT-24).
7. **Cum se decide „a scris ceva” în doar-citire.** Pe magazia locală se compară numărătoarea de schimbări în jurul jobului; pe cea la distanță se compară JSON-ul instantaneului cu cel de la ultima citire. Doar scrierile care schimbă ceva real duc la refuz.
8. **Primul sondaj.** Un ecran poate porni cu `initial_seq` dat de pagina lui (capul jurnalului la momentul în care pagina și-a citit datele); atunci și primele notificări apar. Fără el, primul răspuns doar spune unde e jurnalul.
9. **Ce înseamnă „acum” pentru cursor.** „Acum” este ora reală a serverului; vederea și acțiunile se fac pe ceasul demo (ora reală plus decalaj).
10. **Pagina de stare nu e în meniul rolurilor.** Doar proprietarul o primește, prin legătura „Starea scenei” din panoul de comutatoare sau prin indicatorul „Sistem”.
11. **Limba textelor.** Textele paginii de stare, ale panoului de comutatoare, ale bannerului și ale indicatorului urmează limba site-ului (română sau engleză); mesajele erorilor de API (de pildă „Neautorizat. Intră mai întâi cu parola sau cu un cod.”) sunt în română în orice limbă, ca erorile cele mai multe ale rutelor. Notificările live sunt în română în date și se traduc în engleză la afișare (modulul [03](03-cadru-limba-tur.md)).
12. **Nicio liniuță lungă în texte.** Nici un text de interfață din acest modul nu conține liniuța lungă (testele o verifică la textele conexiunii).
13. **Jurnalul de pornire.** După „Pornește de la zero”, jurnalul conține intrările istoricului semănat și o linie `demo.reset`; nu conține nimic dinainte.
14. **Marketing și GraphQL.** Rolul `marketing` nu are nicio operație GraphQL; își face treaba prin rutele studioului ([29](29-studio-artisti.md)).
15. **Locația unui anunț.** `scena_announcements` cu cod de bare dă bannerul țintit doar pentru clientul acelui bilet.
16. **Serverul fără bază de date de fusuri.** Funcțiile de timp ale Bucureștiului sunt aritmetică pură (DAT-74); doar etichetele din browser folosesc `Intl`.
17. **Ce este în plus față de contract.** Operațiile `scena_*` ale altor module nu sunt specificate aici decât ca intrare și ieșire; regulile lor sunt în modulele lor.
18. **Ordinea de construcție.** Nimic din acest modul nu trebuie să aștepte alt modul; dar colecțiile altor module se declară (numele, cheia) aici ca magazia să le poată salva chiar dacă modulul care le scrie nu e încă construit: o colecție fără modul rămâne goală.
19. **Un loc pentru fiecare lucru.** Dacă o echipă adaugă o colecție nouă, o trece în lista din secțiunea 4.2, în grupul ei de resetare și în instantaneu; un test trebuie să pice dacă o colecție nu e numită într-un grup de resetare.
20. **Numele de produs din sursă.** Numele „BEACH PLEASE 2027: General Access - 5 Days Pass” are în sursa publică o liniuță lungă; în această reconstrucție se scrie cu cratimă (liniuță scurtă) ca să nu apară nicio liniuță lungă.
21. **Ce nu trebuie să apară niciodată în `/regie/stare`.** Nicio cheie, nicio adresă de e-mail, niciun nume de om; singurul nume de persoană este `owner`.

## 7. Criterii de acceptare

Fiecare linie este un test de scris. Valorile numerice vin din secțiunea 4.12 (datele demo exacte).

### 7.1 Grupul de teste «ora Bucureștiului» (8)

1. Dacă un producător trimite `2027-07-09T21:00:00+03:00`, atunci momentul este `2027-07-09T18:00:00.000Z` iar ceasul de perete arată `2027-07-09T21:00:00`.
2. Dacă momentul este `2027-07-09T23:30:00+03:00`, atunci ceasul de perete rămâne în aceeași zi și ziua festivalului este 2027-07-09; la `2027-07-10T05:59:00+03:00` ziua este tot 2027-07-09, iar la `06:00+03:00` ziua este 2027-07-10.
3. Dacă momentul este `2027-07-10T04:00:00Z`, atunci ziua festivalului este 2027-07-10 (nu 2027-07-09, cât ar da o tăiere la 06:00 UTC).
4. Dacă ceasurile dau înainte (2027-03-28), atunci `00:59:59Z` arată 02:59:59 pe perete și nu e vară, `01:00:00Z` arată 04:00:00 și e vară; citirea 03:30 (ora care nu există) devine momentul `01:30:00.000Z`, care arată 04:30 pe perete.
5. Dacă ceasurile dau înapoi (2026-10-25), atunci `00:59:59Z` arată 03:59:59, `01:00:00Z` arată 03:00:00; citirea 03:30 (ora repetată) înseamnă prima trecere, `00:30:00.000Z`, iar `01:30:00Z` arată 03:30.
6. Dacă trece schimbarea de oră, atunci ziua festivalului rămâne câte 24 de ore pe perete: `2026-10-25T02:00:00Z` este 2026-10-24, `04:00:00Z` este 2026-10-25, `2027-03-28T02:59:00Z` este 2027-03-27 și `03:00:00Z` este 2027-03-28.
7. Dacă se parcurge fiecare sfert de oră din anii 2026 și 2027, atunci conversia înapoi dă momentul inițial, sau, în a doua trecere a orei repetate, momentul cu o oră mai devreme, iar peretele rămâne același; cel puțin 60 000 de momente se potrivesc exact.
8. Dacă se cere decalajul, atunci iarna este 2 ore și vara 3 ore, iar un moment dat ca dată sau ca număr dă același perete.

### 7.2 Grupul de teste «magazia în fișier» (3)

1. Dacă se scriu o regulă, un cupon și o intrare de jurnal și se așteaptă o rundă de execuție, atunci un fișier redeschis are aceeași regulă, același cupon (`ABC` pentru `fan:1`) și o intrare de jurnal cu datele ei; o ștergere se vede și ea la redeschidere.
2. Dacă fișierul nu e JSON, atunci magazia este goală (fără produse, fără jurnal), iar o scriere ulterioară (`X` pentru `y`) se salvează și se vede la redeschidere.
3. Dacă fișierul lipsește, atunci magazia este goală.

### 7.3 Grupul de teste «magazia la distanță: încărcare și salvare» (5)

1. Dacă nu există rând, atunci primul job vede peste 20 de produse, rândul are versiunea 1 și o formă de instantaneu, s-a făcut un singur POST, versiunea locală este 1 și nu există schimbări nesalvate.
2. Dacă o instanță nouă citește rândul, atunci vede aceleași date (o regulă adăugată de prima), versiunea ei locală este 1, iar cheia pleacă în antetele `apikey` și `Authorization: Bearer ...` și în niciun URL.
3. Dacă versiunea locală e la zi, atunci o cerere costă o singură cerere GET cu `select=version` fără `data`; când rândul e mai nou (versiunea 2 după ce alta a scris), se reîncarcă și versiunea locală devine 2.
4. Dacă o cerere nu schimbă nimic, atunci nu se scrie nimic; dacă schimbă ceva, atunci se face exact un PATCH cu `version=eq.1` și corpul cu `version` 2; o „schimbare” către o valoare egală nu crește versiunea (rămâne 2).
5. Dacă trei cereri pornesc deodată pe aceeași instanță, atunci stau la coadă, versiunea rândului devine 3 și o instanță nouă vede toate trei regulile.

### 7.4 Grupul de teste «magazia la distanță: conflicte» (3)

1. Dacă un al doilea scriitor mută rândul la versiunea 3 chiar înaintea primului PATCH, atunci jobul rulează de două ori, a doua oară vede regula celuilalt, rândul are versiunea 3 și conține și regula celuilalt și pe a mea.
2. Dacă la fiecare PATCH altcineva a scris între timp, atunci jobul rulează de două ori, cererea primește o eroare de conflict cu textul „nu a fost salvată”, rândul nu conține regula mea, versiunea rândului rămâne 3, copia locală este aruncată (versiunea locală -1), iar după ce conflictul dispare o cerere nouă nu vede regula mea.
3. Dacă doi pornesc deodată fără niciun rând, atunci unul inserează, celălalt primește 409 și reia, iar o instanță nouă vede ambele reguli.

### 7.5 Grupul de teste «magazia la distanță: erori» (5)

1. Dacă jobul adaugă o regulă și apoi aruncă, atunci rândul rămâne la aceeași versiune, versiunea locală este -1 și regula nu apare la cererea următoare.
2. Dacă jobul aruncă o eroare de redirecționare a framework-ului după ce a scris o regulă, atunci eroarea se redă neschimbată și regula se află în rând.
3. Dacă rețeaua cade (mesajul conține adresa și cheia), apoi un răspuns 500 cu cheia în corp, apoi un 200 cu corp ne-JSON, atunci fiecare dă eroarea „nu pot ajunge la baza de date” și niciun mesaj nu conține cheia.
4. Dacă rândul are o `data` care nu e un instantaneu (versiunea 5), atunci cererea dă eroarea de indisponibilitate și datele locale nu se înlocuiesc.
5. Dacă o pagină citește (`read`), atunci nu se scrie nimic și produsele sunt peste 20; dacă pagina a adăugat o regulă și se face `flush`, atunci rândul are versiunea 1; dacă altă instanță a scris între timp, un `flush` următor nu dă eroare și versiunea locală este -1.

### 7.6 Grupul de teste «configurare» (3)

1. Dacă nu există `SCENA_STORE` sau este `file`, atunci nu se folosește magazia la distanță; dacă este `supabase` fără variabile, eroare; fără cheia, eroarea numește `SUPABASE_SERVICE_ROLE_KEY`; cu ambele (și ` Supabase ` cu spații și majuscule), configurația este `{url, key, rowId: "main"}`.
2. Dacă adresa e `http://proiect.supabase.co`, atunci eroarea cere https; `not a url` dă eroare; `http://localhost:54321` și `https://proiect.supabase.co/` (cu bară la capăt) merg.
3. Dacă se citește semănarea unei magazii noi, atunci conține cel puțin o regulă.

### 7.7 Grupul de teste «rândul `SCENA_STORE_ROW`» (4)

1. Dacă nu există valoare (sau doar spații), atunci rândul este `main`, ca până acum.
2. Dacă valorile sunt `stage`, `jury`, `scena-2027`, `a_b`, `0` sau 32 de litere, atunci se primesc; ` stage ` cu spații devine `stage`.
3. Dacă valorile sunt `Stage`, `a b`, `a/b`, `a:b`, `a;b`, `-x`, `_x`, 33 de caractere, `ștage`, `main' or 1=1`, `a%20b`, `../x`, `backup:main:x`, atunci pornirea dă eroare.
4. Dacă trei instalări pe același tabel folosesc `stage`, `jury` și nimic, atunci rândurile sunt `jury`, `main`, `stage`, un cupon scris în unul nu se vede în celelalte, și fiecare își spune rândul (`stage`, `jury`, `main`).

### 7.8 Grupul de teste «folderul datelor» (1)

1. Dacă `SCENA_DATA_DIR` lipsește, e gol sau e doar spații, atunci folderul este `.data` din folderul de lucru; dacă e `/tmp/plan-b/run`, atunci acela.

### 7.9 Grupul de teste «jurnalul» (1)

1. Dacă se scrie o intrare `cart.created` pentru `cart:1` la `2026-12-01T10:00:00Z`, atunci `at` este `2026-12-01T10:00:00.000Z`, listarea după tip dă o intrare, după alt subiect nimic, iar intrarea este înghețată (nu se poate edita).

### 7.10 Grupul de teste «numerele de ordine și sondajul» (10)

1. Dacă se scriu trei intrări, atunci `seq` este 1, 2, 3 și capul jurnalului este 3.
2. Dacă un jurnal vechi are două intrări fără `seq`, atunci capul este 2, intrarea următoare are `seq` 3, iar după golirea jurnalului și ștergerea contorului capul este 0.
3. Dacă `scena_live` e cerut cu `since` egal cu `seq`-ul de la mijloc, atunci primește doar cele două notificări următoare, oldest-first, cu `seq` consecutive, iar o a doua cerere cu `since` egal cu capul dă `{seq, events: [], changed: false}`.
4. Dacă `since` este -1, atunci răspunsul este `{seq: 1, events: [], changed: false}`; dacă `since` este 99 (peste cap), atunci `{seq: 1, events: [], changed: true}`; un rol necunoscut dă `{seq: 1, events: [], changed: false}`.
5. Dacă s-au întâmplat o comandă, un raport de artist și o sarcină de echipă, atunci organizatorul vede `ticket.issued`, `artist.reported`, `team.task_status`; echipa doar `team.task_status`; artistul `trupa-x` doar `artist.reported`; artistul `alta-trupa` nimic; clientul nimic.
6. Dacă altcineva cumpără, întreabă la suport și are un incident pe alt bilet, iar o lansare pornește și un slot se mută, atunci clientul cu biletul `BILETULMEU` vede doar `launch.started` și `slot.moved`, iar textul nu conține „altcineva”, „example.test”, „IBAN”, „ALTBILET” sau „cumparator”.
7. Dacă două bilete (`AAA`, `BBB`) au fiecare un `incident.notified` și biletul `AAA` un `fan.chose`, atunci clientul `AAA` vede ambele evenimente ale lui, cu `href` `/bilet/AAA`; `CCC` și un client fără subiect nu văd nimic.
8. Dacă se citește un clip (`clip.snapshot`), atunci clientul primește `{seq: 1, events: [], changed: true}` iar echipa `{seq: 1, events: [], changed: false}`.
9. Dacă se scriu 30 de pași de scenariu, atunci organizatorul primește exact 20 de notificări, ultima fiind „pas 29”, iar `seq` este 30.
10. Dacă un cumpărător nou plătește, atunci organizatorul vede „Bilet nou vândut” cu numele produsului în detaliu și fără adresa cumpărătorului.

### 7.11 Grupul de teste «starea conexiunii» (9)

1. Dacă nu a răspuns niciun sondaj, atunci starea este `connecting` și textul „se conectează…” / „connecting…”.
2. Dacă un sondaj a reușit acum 3,9 secunde, atunci textul este „actualizat acum 3 s” / „updated 3 s ago”.
3. Dacă un sondaj a căzut după unul reușit, atunci starea este `reconnecting` („se reconectează…”) și nu e actuală; următorul reușit o face `fresh` cu 0 secunde.
4. Dacă ultimul reușit are 15 secunde (pragul), atunci starea este `stale` cu 15 s; la 47 s „date vechi de 47 s”; la 119,999 s „date vechi de 119 s”; la 120 s „date vechi de 2 min”; la 7 min 59 s „date vechi de 7 min”; în engleză „data 7 min old”.
5. Dacă un sondaj nu răspunde și nu cade, atunci după 15 secunde starea trece tot pe `stale` (și un ecran la care primul sondaj nu răspunde niciodată nu rămâne pe „se conectează”); un eșec înaintea oricărui succes este `reconnecting`, apoi `stale` măsurat de la pornire (20 s).
6. Dacă fila e ascunsă, atunci starea este `paused` chiar după zece minute; la revenire este `refreshing` („se actualizează…”); un sondaj reușit o face `fresh`; un sondaj căzut după pauză spune „date vechi de 10 min”; dacă nu mai vine nimic, după 5 secunde de grație este `stale`.
7. Dacă un eveniment de vizibilitate nu schimbă nimic, atunci starea rămâne același obiect.
8. Dacă se compară pragul cu cadențele, atunci pragul (15 s) este cel puțin de 5 ori cadența sondajului live (2 s) și a ecranului `/eu` (3 s), iar grația este mai mare decât cadența lui `/eu`.
9. Dacă se citește fiecare dintre cele șapte chei de text ale conexiunii, atunci există în română și engleză, iar textele nu conțin liniuță lungă sau semipauză.

### 7.12 Grupul de teste «comutatoarele scenei» (6)

1. Dacă magazia e nouă, atunci toate cele cinci comutatoare sunt inactive, iar citirea nu scrie nimic (`ops` are 0 intrări).
2. Dacă proprietarul pornește `ai_off` la `2026-12-12T16:00:00Z`, atunci înregistrarea este `{id: "ai_off", on: true, by: "owner", at: <momentul>}`, există o singură linie `ops.switch` cu `actor` `owner` și `data` `{switch: "ai_off", on: true}`; o a doua cerere identică nu adaugă linie și nu schimbă `at`.
3. Dacă id-ul e `nu_exista`, atunci operația este refuzată.
4. Dacă emițătorul rulează și proprietarul pornește `emitter_off`, atunci emițătorul nu mai rulează.
5. Dacă se oprește ceasul la 16:00 și se pornește la 16:10, atunci ceasul de control a rămas pe loc cât a fost oprit, la reluare e tot unde a rămas, apoi merge la ritmul real (un minut mai târziu arată cu un minut mai mult), iar decalajul este rotunjirea diferenței dintre momentul înghețat și 16:10.
6. Dacă `read_only` și `voice_off` sunt pornite, apoi se face un reset și o readucere a unei copii luate înainte de `ai_off`, atunci `read_only`, `voice_off` și `ai_off` rămân pornite.

### 7.13 Grupul de teste «acțiunile proprietarului» (2)

1. Dacă fiecare rol (client, artist, organizator, echipă, post) și lipsa sesiunii cer acțiunea de server „schimbă comutatorul” pentru `ai_off` pornit, atunci primesc eroare și `ai_off` nu are înregistrare; proprietarul primește succes cu `on` adevărat, înregistrarea are `by: owner`, ultima linie `ops.switch` are `actor` `owner`, un id necunoscut dă eroare, iar dezactivarea o oprește.
2. Dacă `qm_lang` este `en` implicit, atunci fiecare rol refuzat nu o schimbă; proprietarul o pune pe `ro`; `fr` dă eroare; se poate pune înapoi pe `en`.

### 7.14 Grupul de teste «doar-citire» (4)

1. Dacă `read_only` e pornit pe magazia locală, atunci fiecare dintre `organizator`, `client`, `post`, `artist`, `echipa` care încearcă să scrie primește eroarea doar-citire și ce a scris nu rămâne (cuponul `SCRIS-<rol>` lipsește); o cerere de citire reușește (mai mult de 0 produse); proprietarul scrie; comutatorul a rămas pornit prin toate aruncările.
2. Dacă comutatorul e oprit, atunci organizatorul scrie ca înainte (`LIBER1`).
3. Dacă eroarea doar-citire ajunge la API, atunci răspunsul are starea 423.
4. Dacă `read_only` e pornit în rândul Supabase de proprietar, atunci schimbarea unui organizator nu ajunge în rând (versiunea rămâne), copia se aruncă și următoarea citire nu vede cuponul; schimbarea proprietarului crește versiunea cu 1; o a doua instanță care n-a văzut comutatorul îl află din rând și refuză un organizator.

### 7.15 Grupul de teste «fără emițător» (1)

1. Dacă emițătorul pornește (200, `running` adevărat), apoi proprietarul pornește `emitter_off`, atunci `running` devine fals; `start` și `tick` primesc 409 cu codul `switched_off` și un mesaj care conține „oprit de proprietar”; după dezactivare `start` dă iar 200 și `running` adevărat.

### 7.16 Grupul de teste «pagina de stare și indicatorul» (14)

1. Dacă se cere pagina-țintă `stare`, atunci proprietarul o primește, lipsa sesiunii și fiecare rol nu.
2. Dacă se cere `GET /api/regie/stare`, atunci proprietarul primește 200, fiecare rol 403, lipsa sesiunii 401; cu `?nivel=1` proprietarul 200, organizatorul 403.
3. Dacă se cere `GET /api/regie/modul`, atunci proprietarul și fiecare rol primesc 200 cu exact cheia `read_only`, lipsa sesiunii 401.
4. Dacă `ANTHROPIC_API_KEY` și `ELEVENLABS_API_KEY` au valori, atunci textul stării nu conține nici una (nici parola, nici secretul sesiunii, nici cheia magaziei), nu conține nicio adresă de e-mail, iar `keys` este `{anthropic: true, elevenlabs: true}`.
5. Dacă un cumpărător e în date și anthropic a căzut cu `timeout`, atunci starea nu conține adresa lui nici vreun `@`, are exact cheile `backups`, `clock`, `emitter`, `generated_at`, `instance`, `keys`, `level`, `model`, `qm_lang`, `services`, `store`, `switches`, `services.anthropic.error_class` este `timeout` și `store.records` este peste 0.
6. Dacă există un comutator pornit și o copie, atunci `switches` are `{id: voice_off, on: true, by: owner, at}`, `backups` are o intrare cu exact cheile `at`, `by`, `bytes`, `journal`, `records`.
7. Dacă nu se întâmplă nimic, atunci nivelul este `ok`; cu `ai_off` sau un serviciu căzut, `amber`; cu `read_only`, magazia nepusă la dispoziție sau magazia „căzută”, `red`.
8. Dacă o cădere e mai nouă decât ultima reușită și are cel mult 15 minute, atunci serviciul e „căzut”; fără cădere, cu reușită mai nouă, sau cu o cădere de 16 minute, nu.
9. Dacă nu s-a citit magazia, atunci indicatorul din antet spune `{level: ok, reasons: []}`; după ce `emitter_off` e pornit și copiat, `amber` cu `switch:emitter_off`; după o cădere a magaziei mai nouă decât o reușită, `red`; cu `read_only`, motivele conțin `switch:read_only`.
10. Dacă ceasul e pe ora reală la `2026-12-12T12:00:00Z`, atunci `clock` este `{shown: "12:00", bucharest: "14:00", offset_min: 0, paused: false, behind_min: 120}`.
11. Dacă ceasul e pe ora reală la `2026-07-09T12:00:00Z`, atunci `{shown: "12:00", bucharest: "15:00", offset_min: 0, paused: false, behind_min: 180}`.
12. Dacă ceasul demo e mutat cu 120 de minute la `2026-12-12T12:00:00Z`, atunci `shown` este `14:00`, `bucharest` este `14:00`, `offset_min` 120.
13. Dacă ceasul e oprit la 12:00 UTC și starea se citește la 12:30 UTC, atunci `shown` este `12:00`, `bucharest` este `14:30`, `paused` adevărat.
14. Dacă o magazie are tot jurnalul în rând, atunci `journal_archive` este `{archived: 0, state: "idle", last_fail_at: null, error_class: null}`.

### 7.17 Grupul de teste «copiile de siguranță» (6)

1. Dacă se fac cinci copii (în memorie, în fișiere și în Supabase), atunci rămân 3, cea mai nouă prima (momentele 5, 4, 3), fiecare cu `by` `owner`, `reason` `reset` și `records` mai mare ca 0, iar `latest` are id-ul primei din listă, un instantaneu valid și, în cea mai nouă, cuponul al cincilea.
2. Dacă două copii au același milisecund, atunci id-urile diferă și ambele se păstrează.
3. Dacă nu există nicio copie, atunci `latest` este `null`.
4. Dacă rândurile `stage` și `jury` fac fiecare copii, atunci `stage` are 1 copie și `jury` 0; rândurile sunt `backup:stage:20261212T160001000Z`, `jury`, `stage` și rândul `jury` are versiunea 1 neatinsă.
5. Dacă se face un reset cu copie înainte, atunci cuponul `SCENA99` dispare după reset, există o linie `demo.reset` cu `actor` `owner`, iar după readucere cuponul revine și `voice_off` rămâne pornit.
6. Dacă lista de resetat s-a schimbat între timp (un cupon nou `NOU99`), atunci confirmarea cu amprenta veche nu face nimic.

### 7.18 Grupul de teste «jurnalul scos din rând» (19)

Configurația testelor: rândul păstrează 100 de intrări cu 20 de rezervă, reîncercare după 60 s.
1. Dacă un rând vechi are tot jurnalul înăuntru și nu depășește limita, atunci se încarcă la fel, se citește la fel, mărimea este numărul de intrări, 3 intrări noi se adaugă în rând și tabelul nu e atins (zero cereri, tabel gol).
2. Dacă un rând vechi are mai mult decât limita, atunci prima citire nu taie nimic, iar prima salvare lasă 100 de intrări în rând, `journal_archived` egal cu totalul minus 100, și jurnalul întreg (tabel plus rând) are aceleași intrări în aceeași ordine.
3. Dacă o magazie nouă se salvează cu limita mică, atunci rândul are ultimele 100 de intrări, `journal_archived` este totalul minus 100, generația este peste 0, tabelul are primele intrări în ordine, copia locală are 100, jurnalul întreg este cel semănat, iar rândul serializat e mai mic decât cu tot jurnalul; un alt cititor vede 100 în rând și aceeași mărime totală.
4. Dacă jurnalul e sub limita plus rezerva (300 plus 200), atunci nu se atinge tabelul.
5. Dacă se muta intrări în tabel, atunci toate cererile sunt POST cu `on_conflict=store_row,gen,id`.
6. Dacă rândul se mută între copiere și salvare (conflict), atunci reîncercarea copiază aceleași intrări din nou fără duplicate în generație, iar jurnalul întreg e intact.
7. Dacă tabelul lipsește, atunci prima cerere reușește, jurnalul rămâne întreg în rând, observatorul primește `{ok: false, errorClass: "bad_request"}`, tabelul rămâne gol; în următoarele 60 de secunde tabelul nu se mai încearcă; după 61 de secunde și după ce tabelul există, o salvare taie la 100, observatorul primește `{ok: true}` și jurnalul întreg are cu două intrări mai mult.
8. Dacă a doua scriere de lot cade (de pildă 1394 de intrări în 3 loturi de 500), atunci nu se taie nimic, 500 de intrări rămân în tabel, iar la reîncercare după 61 de secunde rândul are 100 de intrări, jurnalul întreg e în ordine, fără duplicate, cu o cheie unică pe rând.
9. Dacă tabelul expiră, atunci cererea reușește și jurnalul rămâne întreg în rând.
10. Dacă două instanțe adaugă și taie simultan 30 de intrări fiecare, atunci jurnalul întreg are toate intrările fără duplicate, în ordinea `seq` unice, iar `journal_archived` este totalul minus lungimea rândului.
11. Dacă se face o copie după tăiere, atunci copia are tot jurnalul (ordinea originală), `meta.journal` este totalul, nu poartă contoarele arhivei dar poartă `journal_seq`; după o readucere rândul are cel mult 120 de intrări, generația este nouă și diferită, jurnalul întreg are aceleași intrări, iar generația veche rămâne neatinsă în tabel.
12. Dacă tabelul nu răspunde la copiere, atunci copia este refuzată cu eroare de indisponibilitate și nu se creează niciun rând `backup:`.
13. Dacă se face „Pornește de la zero”, atunci contoarele arhivei dispar, generația este nouă, generația veche rămâne cu aceleași rânduri, jurnalul întreg este doar cel de pornire și nu conține nimic din cel vechi.
14. Dacă se previzualizează resetul, atunci numărul jurnalului de acum este totalul (rând plus arhivă), niciun rând de tip `counters` nu apare, iar `clean` este fals.
15. Dacă tabelul e căzut și se construiește starea, atunci `journal_archive` este `{archived: 0, state: "fallback", error_class: "bad_request"}`, `journal` este totalul, nivelul `amber` și motivele conțin `failing:journal`; după o mutare reușită `state` este `ok`, `archived` este totalul minus 100.
16. Dacă `SCENA_JOURNAL_KEEP` este lipsă, gol, `abc`, `999` sau `2.5`, atunci valoarea este 5000; ` 1500 ` dă 1500.
17. Dacă nu există variabila, atunci configurația este `{url, key, rowId}` fără niciun câmp nou; cu `2000`, `journal` este `{keep: 2000}`.
18. Dacă se citește scriptul SQL al tabelului `scena_journal` (fără comentarii, cu litere mici), atunci conține `create table if not exists public.scena_journal`, `create index if not exists`, `drop policy if exists` pentru ambele politici, o inserare cu `on conflict do nothing`, cheia primară `(store_row, gen, id)`, `grant select, insert`, `enable row level security` și `public.scena_key_ok()`; nu conține `update`, `delete`, `truncate`, `drop table`, nicio politică pentru `update`, `delete` sau `all`.
19. Dacă se citește același script SQL, atunci copierea inițială nu modifică `scena_store` și exclude rândurile `backup:%`.

### 7.19 Grupul de teste «niciun apel de model cât magazia e ținută» (6)

1. Dacă un cumpărător întreabă asistentul de bilet, atunci clasificatorul și scriitorul sunt așteptați între joburi scurte, niciodată în ele.
2. Dacă salvarea răspunsului dă un conflict și jobul se reia, atunci clasificatorul și scriitorul se întreabă fiecare cel mult o dată și niciun apel nu are loc cât magazia e ținută.
3. Dacă un apel la model e făcut din greșeală într-un job al magaziei, atunci clientul modelului îl refuză cu eroare de model și nu cheamă SDK-ul.
4. Dacă se scriu motivele ofertelor, atunci se scriu între joburi.
5. Dacă se citește un document pentru reguli, atunci modelul este așteptat înainte de jobul de scriere, cu o singură întrebare.
6. Dacă o cerere GraphQL e făcută doar din `scena_ask`, atunci nu ține magazia cât așteaptă; răspunsul are text și nu are erori.

### 7.20 Grupul de teste «gemenul digital: portul» (8)

1. Dacă se aplică contractul portului la adaptorul demo și la alegerea unică a adaptorului, atunci listele și numerele coincid (produse, comenzi, bilete mai mari ca 0), fiecare înregistrare se găsește după cheie, o cheie care nu există dă „nimic găsit”, `false` sau listă goală, fără excepție.
2. Dacă se iau biletele fiecărei comenzi, atunci fiecare numește comanda lui și suma lor este toate biletele; o comandă necunoscută dă listă goală.
3. Dacă se cere `ANDRU27`, atunci proprietarul există, codul există, codul unui proprietar este `ANDRU27`, iar un proprietar necunoscut dă `null`.
4. Dacă se cere `customer_ref` al unei comenzi, atunci întoarce `{email}` cu adresa în litere mici; o referință străină, șirul gol sau adresa dată în loc de hash nu găsesc nimic.
5. Dacă se cere planul unei comenzi cu rate, atunci are 4 rate pentru comanda aleasă de test (sau 8 pentru cea din seed cu 8).
6. Dacă adaptorul demo e comparat cu magazia, atunci dă aceleași înregistrări, în aceeași ordine, aceleași obiecte; o schimbare ulterioară în magazie se vede prin el; o magazie doar cu catalogul are produse și nicio comandă.
7. Dacă se cheamă oricare din cele 18 metode ale adaptorului pentru platforma reală, atunci aruncă „neconectat”; lista metodelor testate este exact lista metodelor adaptorului demo.
8. Dacă se scanează sursa, atunci nicio citire a `products`, `carts`, `orders`, `tickets`, `coupons` sau `installment_plans` nu apare în afara adaptorului și a magazinului stand-in; scrierile directe sunt exact cele cinci cunoscute; scanarea nu e oarbă (codul adaptorului copiat în afara folderului lui este prins, în interior este exceptat); o citire directă adăugată într-o pagină, într-un modul, printr-un alias sau printr-o destructurare este prinsă.

### 7.21 Grupul de teste «oglinda, magazinul stand-in și cutia de ieșire» (14)

1. Dacă un cumpărător plătește în magazin, atunci evenimentele stand-in sunt `order_placed`, `ticket_issued`, `ticket_issued`, toate valide pe schema contractului, cu `source` `demo-emitter`, cu o singură comandă anunțată (nu istoricul semănat), cu `order_ref` numărul comenzii, `total` totalul, `customer_ref` hash-ul adresei și `lines` `[{sku: "BEACHPLEASE_2027_GA", qty: 2}]`, fără adresa cumpărătorului și fără niciun cod de bare în text.
2. Dacă un bilet intră la poartă (`inside_since` și `last_gate` puse), atunci evenimentele sunt `order_placed`, `ticket_issued`, `ticket_updated` cu `change` `checked_in` și `ticket_ref` al biletului; anunțul de intrare apare o singură dată, după cel de emitere.
3. Dacă evenimentele sunt trimise prin punctul de intrare cu cheia `demo-emitter`, atunci 3 sunt acceptate, 0 respinse, oglinda are comanda cu `source` `demo-emitter` și totalul, două bilete, iar a doua cerere de evenimente stand-in dă listă goală.
4. Dacă o comandă are 24 de ore, atunci nu se trimite; dacă sunt multe comenzi, atunci o bătaie are cel mult 300 de evenimente, iar cu plafonul 5 sunt exact 5.
5. Dacă ruta emițătorului pornește și bate, atunci comanda ajunge în oglindă cu `source` `demo-emitter`, cele 3 evenimente ale comenzii (`shop_accepted` 3) nu intră în `sent_total` (care egalează `accepted`), `last_error` rămâne nul, iar o bătaie ulterioară dă `shop_accepted` 0 și nicio dublură.
6. Dacă se aprobă o cerere Frontrow pentru biletul de festival `w-2`, atunci apare o singură intenție `{id: "grant_ticket:<cerere>", type: "grant_ticket", ref: <cerere>, detail: "w-2", created_at: <momentul>, delivery: "not_sent"}` fără nume de om sau adresă; a doua apăsare nu schimbă nimic.
7. Dacă se aprobă `w-1`, `w-3` sau `w-4`, o cerere în așteptare sau un refuz, atunci nu se scrie nicio intenție.
8. Dacă se scrie o intenție de trei ori pentru aceeași decizie, atunci prima are `created: true`, a doua `false` cu aceeași intenție; numărătoarea pe tipuri are mereu cele trei tipuri; ordinea este cele mai noi primele, la egalitate după id.
9. Dacă se face un reset, atunci `outbox` este printre colecțiile curățate, în grupul Frontrow, și rămâne goală după pornirea de la zero.
10. Dacă magazia nu are evenimente de bilete, atunci oglinda este goală (`total` 0 peste tot, `last_at` și `last_platform_at` nule, `heard_from_platform` fals, cele patru tipuri la 0), iar cutia de ieșire are `total` 0 și cele trei tipuri la 0.
11. Dacă produc stand-in-ul și un producător `ticketing` 9 evenimente, atunci împărțirea este cea din secțiunea 5.12.5 (3/1/2 comenzi, 3/2/1 bilete, 2 intrate, 1 rambursată, 9 în jurnal, `by_kind`), iar `heard_from_platform` este adevărat.
12. Dacă un eveniment se repetă, atunci `duplicates` este 1 și jurnalul oglinzii are 1 intrare; dacă doar stand-in a trimis, `heard_from_platform` rămâne fals, `last_platform_at` nul, `last_at` momentul primirii.
13. Dacă 12 evenimente sosesc la secunde diferite, atunci `recent` are exact 8 rânduri, `P-11` până la `P-4`, fără persoane; ultimul eveniment pe producător se citește din jurnalul oglinzii, cu ceasul primitorului.
14. Dacă se calculează panorama, atunci nu schimbă oglinda, jurnalul oglinzii sau cutia de ieșire; numerele `scena` sunt întregi nenegativi egali cu mărimile colecțiilor.

### 7.22 Grupul de teste «gemenul GraphQL» (12)

1. Dacă se cere catalogul, atunci sunt 26 de produse, iar `BEACHPLEASE_2027_GA` are prețul 875,55, taxa 100 și `installments_max_count` 8; `storeConfig` dă `enableRefund` fals și `base_currency_code` `RON`.
2. Dacă se cere catalogul, atunci `BEACHPLEASE_BP_PARTY_1911_GA` are stocul 0 și cel puțin un produs are prețul nul (rămân vizibile).
3. Dacă se pun 3 bilete GA în coș, atunci cantitatea totală este 3, `grand_total` este 2926,65 RON, taxa de rezervare 300, iar `platform_fee` și `installment_fee` sunt 0, fără cupoane.
4. Dacă coșul nu există, atunci `eps_addProductsToCart` dă `cart` nul și `user_errors[0].code` `CART_NOT_FOUND`; `eps_applyCouponToCart` și `eps_placeRedirectPaymentOrder` la fel; `eps_cart` dă nul; niciuna nu dă erori GraphQL.
5. Dacă cantitatea este 0, -1, 1,5 sau 501, atunci `user_errors` are o intrare, coșul rămâne la 0; la `eps_updateCartItems` cu 0, codul este `BAD_QUANTITY` și coșul rămâne la 2.
6. Dacă un produs are stoc 0, atunci eroarea este `OUT_OF_STOCK`.
7. Dacă se actualizează, se șterge, se pune e-mail (`ana@example.test`; `x` dă `BAD_EMAIL`) și cuponul `andru27`, atunci cantitatea devine 4, apoi 0; cuponul aplicat este `ANDRU27`.
8. Dacă se plasează comanda de două ori cu 2 bilete GA și e-mailul `ana@example.test`, atunci prima dă totalul 1951,10 RON fără erori, a doua același număr de comandă, jurnalul are o singură intrare `order.placed`, sunt 2 bilete cu taxa de check-in 75 și cel puțin un upgrade disponibil.
9. Dacă se cer ratele pentru un coș cu un bilet GA la 2026-12-01, atunci disponibile, maximum 8; 8 rate nu se oferă (a opta ar cădea după 2027-06-21), 7 da, cu prima scadență 2026-12-01; un coș necunoscut dă `{available: false, options: []}`; brățara `DEMO-0001` are peste 3 tranzacții, o serie necunoscută listă goală.
10. Dacă se parcurge un drum complet (coș, 2 bilete GA, e-mail, cupon `ANDRU27`, plasare), atunci cuponul dă `coupon_owner` `fan:demo`, `redirect_url` este `/plata-simulata?order=<număr>`, biletele au `checkin_deadline`, a doua plasare dă aceeași comandă, nu se dublează biletele, fanul `ana@example.test` are 2 bilete și jurnalul are o singură `order.placed`.
11. Dacă se parcurge schema prin introspecție (peste 100 de apeluri: fiecare interogare și mutație cu argumente necunoscute, extreme și goale), atunci niciuna nu returnează `errors`.
12. Dacă se cer operațiile `scena_` ale celorlalte module, atunci testele lor (documentele și regulile Juridic: 2 documente, reguli confirmate peste 15, 4 contradicții, doar din setul inventat; suport: întrebare, caz, închidere, numărătoare; rate: drum cap-coadă; structură: hartă cu 48 de puncte și restul; lansare, clipuri, recomandări, logistică, anti-fraudă, control) trec prin aceeași rută și nu aruncă niciodată pe id necunoscut; ele sunt acceptate la modulele lor.

### 7.23 Grupul de teste «ruta GraphQL cu magazia la distanță» (7)

1. Dacă o mutație (`scena_startLaunch`) merge pe o instanță, atunci răspunsul este `{data: {scena_startLaunch: {launch: {active: true}, user_errors: []}}}`, rândul are versiunea 1, iar o instanță nouă vede `scena_launch.active` adevărat.
2. Dacă o interogare simplă se repetă, atunci după prima salvare versiunea nu mai crește și nu se mai face nicio scriere (exact o singură cerere care nu e GET).
3. Dacă un conflict se repetă (altcineva mută rândul la fiecare PATCH), atunci răspunsul este 409 cu „nu a fost salvată” și rândul nu conține `"active":true`.
4. Dacă baza de date cade cu un 500 care conține cheia, atunci răspunsul este 503 și corpul nu conține cheia.
5. Dacă ruta cron `clipuri` primește secretul `Bearer secret-de-proba`, atunci răspunde 200 cu mai mult de 0 instantanee, rândul are versiunea 1 și conține `clip.snapshot`; fără secret 401 și zero cereri.
6. Dacă nu există magazie la distanță, atunci ajutorul rulează direct pe magazia din memorie (peste 20 de produse) și citirea dă același număr; erorile magaziei au răspunsuri clare (conflict 409, indisponibil 503), altă eroare nu are.
7. Dacă se scanează paginile, acțiunile, componentele și rutele, atunci nimeni nu atinge magazia direct în afara rutei GraphQL (care o ia o singură dată și trece fiecare cerere prin ajutor).

### 7.24 Grupul de teste «ceasul demo și cursorul prin GraphQL» (13)

1. Dacă proprietarul și organizatorul cer `scena_control` cu `at` în trecut, atunci primesc acel moment cu modul `past` și `can_act` fals; un post primește doar partea lui (prognoza fără sectoare, doar alerte de tip bar).
2. Dacă se cere matricea, atunci fără sesiune 401; clientul, artistul și echipa 403; un post doar pentru ce e al lui.
3. Dacă organizatorul alege ceasul pe `2026-07-11` minutul 1530, atunci `ok` adevărat și programul spune ziua `2026-07-11` și ceasul `01:30`.
4. Dacă ziua este `2026-08-01` minutul 1000, atunci `BAD_DAY`; fără zi, `ok` adevărat și `offset_minutes` 0.
5. Dacă un post cere `scena_setControlClock(minutes: 60)` sau `scena_setDemoClock(...)`, atunci `ok` fals și decalajul nu se schimbă (codul `NEAUTORIZAT`).
6. Dacă organizatorul cere `scena_anchorControlClock` pentru 17:30, atunci primește `ok` cu decalajul egal cu diferența în minute față de acum; un post `NEAUTORIZAT` și decalajul rămâne 0; un moment `ieri` dă `BAD_AT`; cu sursa `live` `LIVE_PAST`.
7. Dacă proprietarul cere `scena_setControlClock(minutes: 90)`, atunci `ok` și `offset_minutes` 90.
8. Dacă se cere „Lucrează de aici” în simulare pentru 17:30 când acum e 21:00, atunci decalajul este -210, ceasul de control este 17:30, ora ceasului este `17:30` și există o singură intrare `control.clock_set` cu `offset_minutes` -210.
9. Dacă se cere a doua oară un moment cu 60 de minute înainte de acum, atunci decalajul este -150 (se adună) și ceasul 18:30.
10. Dacă momentul privit e deja „acum” (sau la 5 secunde de acum), atunci nu se scrie nimic.
11. Dacă sursa este `live`, atunci „Lucrează de aici” este refuzat cu `LIVE_PAST` și decalajul rămâne 0; dacă ceasul e oprit, `CLOCK_PAUSED` și decalajul nu se schimbă.
12. Dacă momentul este 09:00 sau 33:00 al zilei, atunci se taie la 12:00, respectiv 05:59.
13. Dacă o citire cu cursor se face, atunci nu scrie nimic în `control`.

### 7.25 Grupul de teste «scenariul de browser 28: trecerea clientului de la platformă (stand-in) în Scena» (3)

1. Dacă un cumpărător plătește în magazinul stand-in și apasă pe butonul de pe pagina comenzii (`data-testid="handoff-button"`), atunci blocul `handoff` conține eticheta magazinului și nota, butonul are textul din dicționar, un formular semnat este trimis prin POST la `/intra/platforma` (jetonul în corp, cu trei părți separate prin puncte, adresa fără parametri, `inapoi` egal cu `/bilet/<cod>`), nicio adresă vizitată nu conține jetonul sau e-mailul, jetonul nu conține `@`, browserul primește un cookie de rol `httpOnly` cu rolul `client` și subiectul corespunzător, iar sesiunea aceea deschide biletul și comanda cumpărătorului și nu pe ale altuia (vederea „nu există”), și `/consola/integrare` dă 403.
2. Dacă același link se folosește a doua oară (în română și în engleză), atunci pagina are titlul și textul „folosit” din dicționar, fără liniuță lungă, în engleză fără diacritice românești, nu se setează niciun cookie de rol; o semnătură greșită dă 403 fără cookie; un link deschis din bara de adrese (GET) dă 405 cu titlul de metodă și nu setează cookie.
3. Dacă pagina comenzii e în engleză, atunci butonul și nota sunt în engleză; la revenire pe română, în română.

## 8. Prompt de construcție

> **Sarcină.** Construiește modulul 02 „Magazia de date și gemenul digital” al aplicației Cue Drop, de la zero, fără cod dinainte de eveniment. Este fundația: nu depinde de niciun alt modul, iar toate celelalte îl folosesc. Citește întâi [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și [../06-integrari.md](../06-integrari.md). Modulul [01 Poarta, rolurile, codurile QR](01-poarta-roluri-qr.md) hotărăște cine e proprietar și cine are un rol; dacă nu e încă făcut, folosește o sesiune falsă cu cele două feluri (proprietar și rol) ca să poți testa.
>
> **Ce faci, în ordine** (fiecare pas citează secțiunile acestui fișier):
> 1. **Colecțiile și documentul unic.** Construiește magazia cu cele 78 de colecții din secțiunea 4.2 (hartă cheie-text, ordinea primei inserări, anunțarea proprietarului la fiecare schimbare, DAT-01 până la DAT-03), jurnalul din secțiunea 4.5 și contoarele din 4.6. Adaugă înregistrările platformei din 4.3 doar ca tipuri; modulele care le scriu vin mai târziu.
> 2. **Instantaneul.** Forma din 4.4 (inclusiv posturile împachetate), „ia”, „pune în loc” cu comutatoarele păstrate (DAT-42, DAT-43).
> 3. **Fișierul și memoria.** Magazia în memorie și cea în fișier (DAT-04 până la DAT-09), folderul din `SCENA_DATA_DIR`. Scrie testele din 7.2 și 7.8.
> 4. **Jurnalul.** Adăugarea cu `seq`, „cele mai noi”, jurnalul operațional, numărul total (DAT-26 până la DAT-33, 5.4). Testele din 7.9 și 7.10.
> 5. **Ajutorul unic al cererilor.** Pe magazia locală (5.2.1) cu verificarea doar-citire (DAT-52), citirea pentru pagini (5.2.3), acțiunile unui eveniment pregătit (5.2.4). Interzice orice apel de model în interiorul unui job (DAT-24, test 7.19).
> 6. **Magazia la distanță.** Protocolul din 5.3 cu versiuni, conflict și reluare o dată, coadă pe instanță, erori fără cheie (DAT-10 până la DAT-25, 5.2.2). Construiește și un Supabase fals pentru teste. Testele din 7.3 până la 7.7.
> 7. **Arhiva jurnalului.** Tăierea în `scena_journal`, generații, reîncercare după 60 de secunde, copii cu tot jurnalul (DAT-34 până la DAT-41, 4.7, 7.18).
> 8. **Copiile de siguranță.** Trei implementări (memorie, fișiere, rânduri Supabase), cele mai noi 3 (DAT-44 până la DAT-46, 4.7, 7.17).
> 9. **Comutatoarele, starea, indicatorul, bannerul.** Cele cinci comutatoare, limba lui QM, starea instanței, nivelul de culoare, `GET /api/regie/stare` și `GET /api/regie/modul` (DAT-47 până la DAT-60, 5.13), panoul din 3.4, pagina din 3.5, indicatorul din 3.2 și bannerul din 3.3. Panoul și pagina trebuie legate de `/regie` și `/regie/stare` din modulul [37](37-regie-scenarii.md). Testele din 7.12 până la 7.16.
> 10. **Timpul.** Ora Bucureștiului ca aritmetică pură, ziua festivalului, ceasul de control, cele trei operații de ceas, pauza, cursorul (DAT-74 până la DAT-80, 5.9, 5.10). Testele din 7.1, 7.12 (punctul 5) și 7.24.
> 11. **Ruta GraphQL.** O singură rută `/api/graphql`, cu verificările din 5.6 în ordine, cu schema din 5.7 (cel puțin operațiile modulelor pe care le construiești; restul se adaugă când vin modulele lor, dar numele și forma sunt cele din tabele), cu regula că nicio operație nu aruncă (DAT-61 până la DAT-69, test 7.22 punctul 11).
> 12. **Sondajul live.** `scena_live` pe server (5.8.1, 5.8.2, tabelul 5.8.4), clientul care sondează la 2 secunde, notificările și pilula de prospețime (DAT-70 până la DAT-73, 3.6, 5.8.3). Testele din 7.10 și 7.11.
> 13. **Sursa de date Simulare/Live.** `scena_setDataSource`, hrana per cerere cu partajare de o secundă, chip-ul și nota de date (DAT-81 până la DAT-85, 5.11, 3.7). Contractul evenimentelor este în [22](22-integrare-ingestie.md).
> 14. **Gemenul digital.** Portul de citire, adaptorul demo, adaptorul gol „neconectat”, granița, oglinda, magazinul stand-in care își anunță comenzile, cutia de ieșire, panorama (DAT-86 până la DAT-94, 5.12). Testele din 7.20 și 7.21.
>
> **Reguli care nu se negociază.** (a) Toate datele durabile într-un singur document; nicio altă stocare. (b) Toate cererile prin ajutorul unic; un test care pică dacă o pagină, acțiune sau componentă atinge magazia altfel. (c) Niciun apel la model sau voce în interiorul unui job care ține magazia. (d) Jurnalul doar crește; intrările nu se editează; tabelul `scena_journal` este doar de adăugat. (e) Cheile și valorile secretelor nu apar niciodată în cod, în mesaje, în răspunsuri sau în pagina de stare. (f) Numai proprietarul schimbă comutatoarele, limba lui QM și vede pagina de stare, verificat pe server. (g) Banii sunt bani întregi în magazie și RON cu două zecimale în API. (h) Nicio operație GraphQL nu aruncă pe date greșite; răspunde cu `null`, listă goală sau `user_errors`. (i) Fără liniuță lungă în nicio expresie de interfață. (j) Datele demo exacte din 4.12.
>
> **Teste.** Scrie un test pentru fiecare linie din secțiunea 7, folosind datele din 4.12. Gata este când toate trec: cele cu Supabase rulează pe Supabase-ul fals, cele cu arhiva pe un Supabase fals cu tabelul `scena_journal`. Nu raporta „gata” înainte să le fi rulat.

## 9. Prioritate la demo

**Obligatoriu.** Fără magazie, fără ajutorul de cerere, fără jurnal și fără ruta GraphQL nu există demonstrație: toate celelalte 36 de module citesc și scriu prin acest modul. Comutatorul „doar citire”, pauza ceasului și indicatorul „Sistem” sunt ce îi dă proprietarului încrederea să ruleze pe scenă; „Pornește de la zero” are nevoie de instantaneu și de copii.

| Nivel | Ce intră | Ore estimate cu AI |
|---|---|---|
| **Minim** | Magazia în memorie și în fișier cu cele 78 de colecții (numele și cheile), instantaneu, jurnal cu `seq` și „cele mai noi”, ajutorul unic de cerere pe magazia locală, ruta `/api/graphql` cu verificarea de acces, `scena_live` pe server și sondajul clientului la 2 secunde, ora Bucureștiului și ceasul demo (`scena_setDemoClock`), comutatoarele `read_only`, `ai_off` și `clock_paused` cu panoul proprietarului și bannerul, `scena_setDataSource`, portul de citire cu adaptorul demo și datele semănate din 4.12, testele de la 7.1, 7.2, 7.9, 7.10 și 7.12 | 6 până la 8 |
| **Bun** | Plus: magazia Supabase cu versiune, conflict și reluare, coadă pe instanță, Supabase fals pentru teste, copiile de siguranță (3), pagina de stare și indicatorul cu nivelul de culoare și ceasul, toate cele cinci comutatoare, limba lui QM, cursorul și „Lucrează de aici”, starea conexiunii și notificările live, interdicția modelului în job, oglinda și stand-in-ul care își anunță comenzile, testele de la 7.3 până la 7.8, 7.11 până la 7.17, 7.19, 7.24 | 12 până la 15 |
| **Complet** | Plus: arhivarea jurnalului în `scena_journal` (generații, reîncercare, copii cu tot jurnalul, scriptul SQL), cutia de ieșire, panorama „Integrare”, adaptorul „neconectat”, scanarea graniței, planul B pe laptop (opțional), toate testele din secțiunea 7 inclusiv scenariul de browser 28, plus parcurgerea automată a schemei | 18 până la 24 |

Recomandare: se construiește primul, în prima oră a hackathonului (colecțiile și ajutorul de cerere sunt ce deblochează restul echipei); „Bun” înainte de ora 6, ca modulele 04, 08 și 37 să aibă comutatoare și pagină de stare reale.
