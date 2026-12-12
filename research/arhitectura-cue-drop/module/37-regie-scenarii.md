# Modulul 37: Regie și scenarii demo

Prioritate la demo: **obligatoriu**. Depinde de: [02 Magazia de date](02-magazie-date.md), [08 Event Control](08-event-control.md), [10 QM](10-qm.md). Folosește și: [03 Cadrul aplicației](03-cadru-limba-tur.md) (cadrul consolei, tab-urile, glosarele RO/EN, panourile din perete), [04 Start și „Pornește de la zero”](04-start-reset.md) (butonul de resetare din Regie și din perete), [06 Structura și deciziile](06-structura-decizii.md) (procedurile live, registrul deciziilor), [09 Consola: „Ce arde azi”](09-consola-semnale-creier.md), [11 Mesaje și jurnal](11-mesaje-jurnal.md), [14 Acreditări, poarta și oamenii de pe teren](14-acreditari-poarta-teren.md) (raportul stewardului), [18 Juridic](18-juridic.md), [19 Logistică și program](19-logistica-program.md), [20 Recomandări și suport](20-recomandari-suport.md), [21 Siguranța publicului](21-siguranta-publicului.md) (raportul artistului, evacuarea), [22 Integrare și ingestie](22-integrare-ingestie.md) (generarea evenimentelor emițătorului), [23 Lansare cu coadă și anti-fraudă](23-lansare-anti-frauda.md), [24 Magazin](24-magazin-cos-plata.md), [25 Biletul meu](25-bilet-locatie.md), [29 Studio pentru artiști](29-studio-artisti.md), [31 Jackpot UGC](31-jackpot-ugc.md), [32 Campanii de clipuri](32-campanii-clipuri.md), [34 Telecomanda](34-telecomanda.md) și [36 Prezentare pe ecrane](36-prezentare-ecrane.md) (butoanele „Seara grea” de pe telefon).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).
Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; unde dicționarul are și engleza, ea e dată după bară („RO” / EN). `<...>` într-un șablon este un loc rezervat, descris în cuvinte. Numele cu litere mici și liniuță jos (de exemplu `done_steps`) sunt câmpuri sau chei de date, iar cele cu liniuțe (de exemplu `artistul-intarzie`) sunt identificatori de scenariu; sunt denumiri pe care le alegem noi, nu cod. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. „Rularea” este o pornire a unui scenariu, de la primul pas la ultimul. „Proprietarul” este sesiunea cu parola, „organizatorul” este sesiunea cu rol din cod QR. „Peretele” este pagina `/regie/perete`. Unde un text din dicționarul scenariilor are în engleză ghilimele curbe “ ”, ele se copiază așa.

## 1. Scop

Regie este ecranul regizorului demo-ului. Fără ea, prezentarea ar cere mâinile prezentatorului pe zeci de ecrane; cu ea, demo-ul „rulează fără mâini”: o apăsare pornește un scenariu, iar ecranele tuturor rolurilor se mișcă odată cu el, prin aceleași funcții pe care le folosesc oamenii adevărați, cu oameni inventați. Modulul:

1. Ține **catalogul de 19 scenarii** (șapte povești, opt proceduri live ale organigramei, „Sectorul din fața scenei mari se aglomerează”, „De la scanare la clip aprobat”, „Jackpot: de la piesă la șase clipuri aprobate”, „Evacuare parțială a sectorului scenei mari”), fiecare cu pașii, momentele și textele lui, plus **scenariul pregătit „Seara grea”** (o stare gata făcută, nu o poveste), care nu e în listă.
2. Rulează un scenariu **automat** (pașii se fac singuri, la momentele lor, cât timp orice ecran deschis sondează serverul) sau **pas cu pas** (la „Pasul următor”), unul singur odată, cu oprire.
3. Nu raportează niciodată un pas care nu s-a întâmplat: un pas poate **aștepta starea reală**, iar un pas pe care un om l-a făcut deja în panourile peretelui nu se repetă.
4. Arată **peretele regiei** (`/regie/perete`): pe un singur ecran, paginile reale ale rolurilor scenariului (2 până la 4 panouri, în cadre), cu pasul și decizia scrise mare, cu comenzile dedesubt; plus a doua dispunere „Eveniment și organizator”. Peretele e numai al proprietarului.
5. Pune pe `/regie` pagina de comandă: pornire automată sau pas cu pas, „Pasul următor”, „Oprește”, progresul, motivul de așteptare, emițătorul de evenimente, comutatoarele de urgență, resetarea și lista legăturilor pentru prezentare.
6. Dă **comutatoarele de urgență** ale scenei (cinci, doar ale proprietarului), limba lui QM („QM vorbește: English / Română”) și **pagina „Starea scenei”** (`/regie/stare`): fiecare verificare de sănătate (magazia, cheile, modelul, emițătorul, ceasul, copiile de siguranță), cu indicatorul „Sistem” din Event Control și bannerul de doar-citire.
7. Oferă **emițătorul de evenimente** (`/api/regie/emitator`): transformă simularea în evenimente individuale și le trimite prin aceeași ușă ca orice sistem real, cât timp pagina `/regie` e deschisă.
8. Pregătește **„Seara grea”**: joi 21:45, festivalul plin, trei probleme deodată (coadă de 2000 la o poartă, un bar la 14% din stoc, un raport de pe teren), pornită dintr-o apăsare (și de pe telefon), care se oprește fără urme și își pune la loc ceasul și sursa de date.
9. Descrie **repetiția și planul B**: drumul cap-coadă cronometrat (spectacolul de browser 29) și varianta pe laptop, fără internet, la `http://localhost:4410`.

### Non-scopuri

- Modulul nu inventează funcții de domeniu: fiecare pas apelează funcțiile modulelor 18 până la 32 (raport de artist, decizie de incident, lansare, clipuri, reguli, oferte, procedurile din registrul deciziilor, Studio, Jackpot, evacuare) așa cum le apelează un om. Cum lucrează ele este descris în modulele lor.
- Nu scrie și nu citește date reale: toți cumpărătorii, fanii, boții și numele echipei de intervenție sunt inventați și marcați `synthetic`.
- Nu are timer pe server: nimic nu merge „de la sine” fără un ecran deschis care sondează (sondajul live sau peretele). Fără ecran deschis, un scenariu automat stă pe loc și își ajunge din urmă pașii scadenți la următorul sondaj.
- Nu pornește mai multe scenarii deodată (singura excepție: „Seara grea” rulează pe lângă un scenariu care merge, secțiunea 5.7).
- Nu schimbă parametri de siguranță reali și nu trimite nimic în afara aplicației: evacuarea din scenariu este un EXERCIȚIU și nu lasă nimic activ.
- Nu cere nicio cheie externă: scenariile merg fără model și fără voce (comutatoarele „Fără model” și „Fără vocea ElevenLabs” sunt opționale).
- Nu construiește tururile ghidate, telecomanda sau slide-urile (modulele 03, 34, 36); le leagă doar din tab-ul „Prezentare”.
- Planul B nu e o a doua aplicație: e aceeași aplicație pornită local, descrisă în secțiunea 5.11.

## 2. Cine îl folosește

Regulile de acces sunt în [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și în [01 Poarta, rolurile, codurile QR](01-poarta-roluri-qr.md).

| Rol | Acces | Ce vede și ce face | Limite |
|---|---|---|---|
| Proprietar (parola) | `/regie`, `/regie/perete`, `/regie/stare`, `/api/regie/*`, toate operațiile GraphQL ale scenariilor, `scena_wall` | Pornește, urmărește, oprește scenarii; deschide peretele; schimbă comutatoarele și limba lui QM; vede starea scenei; pornește emițătorul; are în tab-ul „Prezentare” telecomanda și ecranul de scenă | Niciuna |
| Organizator (cod QR) | `/regie`, `/api/regie/emitator`, `/api/regie/modul`, operațiile `scena_scenarios`, `scena_scenarioRun`, `scena_startScenario`, `scena_nextScenarioStep`, `scena_stopScenario` | Pornește, avansează și oprește scenarii; folosește emițătorul; vede lista scenariilor și rularea | Nu vede comutatoarele (vede doar textul „Comutatoarele de urgență și pagina de stare sunt doar pentru proprietar, cel care a intrat cu parola.”), nu vede butoanele de resetare (vede motivul), nu deschide peretele (pe `/regie/perete` primește un card care spune de ce), nu deschide `/regie/stare` (pagină inexistentă pentru el, 404), `GET /api/regie/stare` îi dă 403, nu schimbă limba lui QM, nu vede în „Prezentare” telecomanda și ecranul de scenă |
| Client, artist, echipă, marketing, post | Nimic din `/regie` | Poarta de roluri oprește calea. Pot apela doar `GET /api/regie/modul` (fiecare sesiune) ca să afle dacă stagiunea e doar-citire | Operațiile scenariilor dau `NEAUTORIZAT`; `scena_scenarios` dă listă goală și `scena_scenarioRun` dă nul; `POST /api/regie/emitator` dă 403 |
| Fără sesiune | Nimic | Poarta cu parolă (modulul 01); `/api/regie/*` dă 401 | |

Notă: peretele e doar al proprietarului pentru că încadrează paginile clientului și ale artistului, pe care niciun rol de organizator nu are voie să le deschidă împreună (modulul 01, regula de acces „wall”). Pagina „stare” și comutatoarele sunt doar ale proprietarului, pentru că un cod de organizator poate fi arătat pe un proiector.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (5), capturate din aplicația de referință:

- [/regie · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=68-2) · 1440x924 · pagina 06 Instrumente
- [/regie/perete · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=69-2) · 1440x900 · pagina 06 Instrumente
- [/regie [Comutatoare de urgență] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=188-2) · 1440x1118 · pagina 06 Instrumente
- [/regie [Date și resetare] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=189-2) · 1440x900 · pagina 06 Instrumente
- [/regie [Prezentare] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=190-2) · 1440x900 · pagina 06 Instrumente
<!-- figma-end -->

Toate cele trei pagini sunt randate pe server la fiecare deschidere (starea e a momentului: nu se păstrează în cache). Titlurile filelor de browser (partea dinaintea „ · Cue Drop”): `/regie` „Regie” / Direction desk; `/regie/perete` „Peretele regiei” / The director's wall; `/regie/stare` „Starea scenei” / Stage status.

### 3.1 `/regie`, pagina de comandă

Scop: din ea pornești un scenariu, vezi cât a ajuns, îl oprești, folosești emițătorul și comutatoarele și deschizi celelalte instrumente de prezentare. Cadru: cadrul consolei (meniul lateral, pilula de conexiune) pe zona „regie”, cu pagina în containerul standard; cât se citește pagina apare scheletul de pagină (modulul 03).

#### 3.1.1 Antetul

- Titlul „Regie” / Regie (în dicționar ambele limbi au „Regie”).
- Subtitlul „Ecranul regizorului: pornești un scenariu și toate ecranele, pe toate rolurile, se mișcă odată cu el.” / The director's screen: start a scenario and every screen, for every role, moves with it.
- Sub subtitlu, pliat sub eticheta „Despre această pagină” / About this page (se deschide cu un clic), două paragrafe: „Fiecare scenariu face ce ar face oamenii, prin aceleași funcții, cu oameni inventați. Un singur scenariu rulează odată. Ecranele deschise se schimbă singure.” / Each scenario does what people would do, through the same functions, with invented people. Only one scenario runs at a time. Open screens update by themselves.; apoi „Peretele pune pe un ecran paginile fiecărui rol, cu pasul și decizia scrise mare.” / The wall puts the pages of every role on one screen, with the step and the decision written large. urmat, dacă sesiunea nu poate deschide peretele (nu e proprietar), de „Peretele cere sesiunea cu parola, nu rolul de organizator.” / The wall needs the password session, not the organiser role.

#### 3.1.2 Panoul rulării (deasupra file-lor, apare doar când există o rulare)

Există o rulare (în curs sau încheiată) numai după ce un scenariu a fost pornit cel puțin o dată; după „Pornește de la zero” nu mai există (colecția `scenario_runs` se golește).

- **Rulare în curs**: panou deschis, cu chenarul în culoarea de brand (`id="ruleaza"`). Titlu: „Rulează acum: <titlul scenariului>” / Running now: <title>, urmat de o insignă: „automat” / automatic (ton accent) sau „pas cu pas” / step by step (ton accent). Subtitlu (`data-testid="progres"`): „Pasul <pași făcuți> din <total>” / Step <done> of <total>. Acțiune în colțul panoului: legătura „Deschide peretele” / Open the wall către `/regie/perete?scenariu=<id>`, **numai** dacă sesiunea e proprietar.
- **Rulare încheiată** (terminată sau oprită): același conținut, dar într-un rând pliat (închis implicit, `id="ruleaza"`): titlu „Ultimul scenariu: <titlu>” / Last scenario: <title> cu insigna „terminat” / finished (ton succes) sau „oprit” / stopped (ton neutru); în dreapta, același „Pasul n din m”. Nu are comenzi.
- Corpul (identic în ambele): 
  1. Numai la o rulare în curs și numai dacă următorul pas așteaptă starea reală: un paragraf (`data-testid="regie-waiting"`, `role="status"`, ton de avertizare): „Așteaptă starea reală: <motivul, tradus>” / Waiting for the real state: <reason>.
  2. O listă ordonată cu **toți** pașii scenariului, în ordine. Fiecare rând: un semn (`✓` pentru pasul făcut, `→` pentru pasul următor al unei rulări în curs, `·` pentru restul) și textul: la o rulare automată `<secunda pasului> s · <eticheta pasului>` (de exemplu „20 s · Organizatorul hotărăște: …”), la una pas cu pas doar eticheta. Pasul făcut are text estompat; pasul următor al unei rulări în curs e îngroșat.
  3. Numai la o rulare în curs: comenzile (3.1.3 de mai jos): „Pasul următor” (numai la pas cu pas) și „Oprește”.
- Etichetele pașilor se traduc prin glosarul scenariilor (secțiunea 4.4); o etichetă fără engleză rămâne în română.

#### 3.1.3 Comenzile rulării

| Element | RO | EN | Poziție | Acțiune | data-testid |
|---|---|---|---|---|---|
| Buton „Pasul următor” | „Pasul următor” | Next step | primul din rând, doar când rularea e pas cu pas | execută următorul pas (secțiunea 5.2, „Pasul următor”) | nu are |
| Buton „Oprește” | „Oprește” | Stop | după el, stil de pericol | oprește rularea (secțiunea 5.2) | nu are |
| Mesaj de rezultat | succes: „Pasul <n> s-a făcut.” / „Scenariul s-a oprit. Ce a făcut până acum rămâne în date.”; eroare: textul refuzului | Step <n> done. / The scenario stopped. What it did so far stays in the data. | sub butoane (`role="status"` la succes, `role="alert"` la eroare) | dispare la următoarea apăsare | nu are |

Cât durează apăsarea, ambele butoane sunt dezactivate. După fiecare acțiune reușită pagina `/regie` și `/consola` sunt invalidate (se citesc din nou).

#### 3.1.4 Filele paginii

Sub panou: patru secțiuni într-un control cu file (modulul 03, controlul cu file al paginilor lungi, cu file la **orice lățime**, o secțiune pe ecran). Etichetele filelor (cele scurte): „Scenarii” / Scenarios, „Comutatoare” / Switches, „Date” / Data, „Prezentare” / Presentation. Adresa cu `#` deschide fila: `/regie#scenarii`, `/regie#comutatoare`, `/regie#date`, `/regie#prezentare`; implicit prima. Cât timp rulează ceva, filele rămân montate (ce rulează într-o filă, de exemplu emițătorul, continuă și când e în fundal). Titlurile secțiunilor (anteturile `h2`) au `id` egal cu numele din adresă.

#### 3.1.5 Fila „Scenarii” (`#scenarii`)

- Titlu „Scenarii” / Scenarios; subtitlu „Pornești unul și toate ecranele se mișcă odată cu el.” / Start one and every screen moves with it.
- Dacă o rulare e în curs: o notă de brand (`role="status"`): „Rulează acum: <titlu>. Oprește-l ca să pornești altul.” / Running now: <title>. Stop it to start another.
- Lista (modulul 03, lista cu „Arată toate”, restrânsă la **orice lățime**): se văd primele **6** scenarii; butonul de dedesubt „Arată toate cele 19 scenarii” / Show all 19 scenarios deschide restul (primul rând nou primește focusul de tastatură), apoi butonul spune „Arată mai puține” / Show fewer. Lista are, în ordine, cele 19 scenarii din catalog (4.4), nu și „Seara grea”.
- Un rând (listă de acțiuni): titlul scenariului; sub el rezumatul, în două rânduri tăiate, care se deschide cu un clic pe el (un `details`); la dreapta, **butoanele de pornire**; dacă scenariul e blocat, dedesubt motivul (ton de avertizare, tradus): de exemplu „Structura nu e încărcată. Apasă „Pornește de la zero”.”.
- **Butoanele de pornire** (formular cu id-ul scenariului ascuns): butonul principal „Pornește automat” / Start automatically (trimite modul „automat”); alături un meniu „Mai multe acțiuni” / More actions cu „Pornește pas cu pas” / Start step by step (trimite modul „manual”) și, numai pentru proprietar, legătura „Deschide peretele” / Open the wall către `/regie/perete?scenariu=<id>`. Ambele butoane de pornire sunt dezactivate cât durează cererea, cât timp **orice** scenariu rulează și cât timp scenariul acela e blocat. Sub butoane apare rezultatul: succes „Pornit. Pașii se fac singuri, pe măsură ce trece timpul.” / Started. The steps happen by themselves as time passes. (automat) sau „Pornit pas cu pas. Apasă „Pasul următor”.” / Started step by step. Press “Next step”. (manual); eroare: motivul refuzului (secțiunea 5.2), tradus în limba site-ului.
- Stări: nu există stare goală (catalogul are mereu 19); telefon (sub 768 px): același control cu file, rândurile pe toată lățimea.

#### 3.1.6 Fila „Comutatoare” (`#comutatoare`, `data-testid="ops-section"`)

Titlu „Comutatoare de urgență” / Emergency switches (`id="comutatoare"`).

- **Proprietar**: nota „Se schimbă imediat, pe toate instanțele, fără o nouă instalare. Doar proprietarul le vede și le schimbă; fiecare schimbare se scrie în jurnal.” / They change at once, on every instance, without a new deploy. Only the owner sees and changes them; every change is written in the journal. (prima frază vizibilă, restul sub „Detalii” / Details), lista de cinci cartonașe (`data-testid="switches"`) și dedesubt legătura „Starea scenei” / Stage status către `/regie/stare` (`data-testid="ops-status-link"`).
- **Oricine altcineva**: în loc de listă, textul „Comutatoarele de urgență și pagina de stare sunt doar pentru proprietar, cel care a intrat cu parola.” / The emergency switches and the status page are for the owner only, who entered with the password. (`data-testid="ops-owner-only"`).
- Cartonașe, în ordinea `ai_off`, `voice_off`, `emitter_off`, `clock_paused`, `read_only`. Fiecare (`data-testid="switch-<id>"`, `data-on="true"` sau `"false"`, ton de avertizare când e activ) are:

| Element | Conținut | data-testid |
|---|---|---|
| Titlu | titlul din tabelul 3.1.6.1 | nu are |
| Insigna de stare | „Activ” / On (ton avertizare) sau „Inactiv” / Off (ton neutru) | `switch-<id>-state` |
| Butonul | „Activează” / Turn on când e inactiv (stil secundar liniștit), „Dezactivează” / Turn off când e activ (stil primar); `aria-pressed` egal cu starea; dezactivat cât durează o schimbare | `switch-<id>-toggle` |
| Descrierea | din tabelul 3.1.6.1 | nu are |
| Cine și când | „Nu a fost schimbat niciodată.” / Never changed. sau „Schimbat de proprietar, <data și ora locală, în limba site-ului>.” / Changed by the owner, <date and time>. | `switch-<id>-by` |

Eroarea (deasupra listei, `role="alert"`, `data-testid="switch-error"`): „Doar proprietarul poate schimba comutatoarele.” / Only the owner can change the switches. pentru oricine nu e proprietar; „Comutatorul nu s-a putut schimba. Încearcă din nou.” / The switch could not be changed. Try again. altfel. La succes, cartonașul trece pe starea nouă, linia „cine și când” se actualizează cu momentul de acum, iar browserul emite evenimentul `scena:ops-changed` (ca indicatorul „Sistem” și bannerul să se actualizeze la loc).

##### 3.1.6.1 Titlurile și descrierile (RO / EN)

| Comutator | Titlu RO | Titlu EN | Descriere RO | Descriere EN |
|---|---|---|---|---|
| `ai_off` | Fără model (Claude) | No model (Claude) | Nimic nu mai cheamă modelul. QM, asistentul de bilet, rezumatul „Ce arde azi”, ofertele și citirea documentelor răspund cu varianta lor fără model și spun asta pe ecran. | Nothing calls the model any more. QM, the ticket assistant, the "What is burning today" summary, the offers and the reading of documents answer with their own variant without the model, and say so on screen. |
| `voice_off` | Fără vocea ElevenLabs | No ElevenLabs voice | QM vorbește cu vocea browserului, cu mesajul pe care îl arată deja când vocea serviciului nu răspunde. Nu se mai trimite nimic la ElevenLabs. | QM speaks with the browser voice, with the notice it already shows when the voice service does not answer. Nothing is sent to ElevenLabs any more. |
| `emitter_off` | Fără emițătorul de evenimente | No event emitter | Emițătorul demo se oprește și nu mai poate fi pornit. Nu mai intră evenimente simulate în Live până nu dezactivezi comutatorul. | The demo emitter stops and cannot be started. No simulated events enter Live until you turn the switch off. |
| `clock_paused` | Ceasul simulării oprit | Simulation clock paused | Ora simulată rămâne pe loc, la momentul în care activezi comutatorul. Harta, programul și simularea nu mai înaintează. Când îl dezactivezi merg mai departe din același loc. | The simulated time stays where it was when you turn the switch on. The map, the programme and the simulation stop moving. When you turn it off they carry on from the same place. |
| `read_only` | Doar citire | Read only | Nimeni în afară de proprietar nu mai poate schimba nimic: orice modificare a unui organizator, a unui post sau a unui client e refuzată. Pe toate paginile apare un banner. | Nobody but the owner can change anything: any change by an organiser, a post or a client is refused. A banner shows on every page. |

#### 3.1.7 Fila „Date” („Date și resetare”, `#date`)

Eticheta lungă „Date și resetare” / Data and reset; eticheta scurtă „Date” / Data. Două panouri, unul sub altul:

1. **„Înainte de un scenariu nou”** / Before a new scenario (`id="zero"`): nota „Scenariile schimbă programul și datele. „Pornește de la zero” le pune pe toate la loc.” / Scenarios change the line-up and the data. "Start from zero" puts everything back.; apoi panoul de resetare din [04](04-start-reset.md) (butoanele „Pornește de la zero” și „Adu înapoi” pentru proprietar, cu cele două confirmări; pentru oricine altcineva textul cu motivul, `data-testid="reset-owner-only"`). Acest modul nu redefinește resetarea.
2. **„Emițător de evenimente”** / Event emitter (`id="emitator"`): o introducere cu prima frază vizibilă și restul sub „Detalii”: „Transformă simularea în evenimente individuale (scanări la porți, plăți, mișcări de stoc, pinguri de locație doar pentru cei cu acord, pontaje) și le trimite prin același endpoint ca orice sistem real. În Event Control alege „Live” la „Sursă date” ca să vezi cifrele din evenimente. Emite cât timp această pagină e deschisă.” / Turns the simulation into individual events (gate scans, payments, stock moves, location pings only for people who agreed, clock-ins) and sends them through the same endpoint as any real system. In Event Control choose "Live" under "Data source" to see the figures from events. It emits while this page is open.; dacă comutatorul `emitter_off` e activ, un paragraf (`role="status"`, ton avertizare, `data-testid="emitter-switched-off"`): „Emițătorul e oprit de proprietar (comutatorul „Fără emițătorul de evenimente”).” / The emitter is switched off by the owner (the switch "No event emitter").; panoul emițătorului (3.1.7.1); legătura „Producători și schemă” / Producers and schema către `/consola/surse`.

##### 3.1.7.1 Panoul emițătorului (`data-testid="emitter-panel"`)

| Element | RO | EN | Poziție | Acțiune | data-testid |
|---|---|---|---|---|---|
| Insigna de stare | „Pornit” / „Oprit” | Running / Stopped | primul rând (ton ok când rulează, neutru altfel) | nu e interactivă | `emitter-state` |
| Contor | „Trimise: <n> evenimente · ultimul lot: <ora ultimei bătăi sau „încă nu”>” și, după prima bătaie din această deschidere a paginii, „, <n> evenimente” (mărimea ultimului lot) | Sent: <n> events · last batch: <time or "not yet"> | după insignă | se actualizează după fiecare răspuns | `emitter-sent` |
| Butonul | „Pornește emițătorul” (primar) când e oprit, „Oprește emițătorul” (liniștit) când rulează | Start the emitter / Stop the emitter | al doilea rând | pornește sau oprește (5.4); dezactivat cât durează cererea | `emitter-toggle` |
| Avertisment de blocaj | „Emițătorul rulează, dar nu a trimis niciun eveniment de 2 minute, deși simularea are oameni înăuntru. Oprește-l și pornește-l din nou; dacă rămâne așa, verifică cheia și ceasul demo.” (doar în română, nu e în dicționar) | | sub butoane, `role="alert"`, ton eroare | apare după 120 de secunde fără evenimente trimise | `emitter-stalled` |
| Eroare | ultima eroare a emițătorului sau a cererii (de exemplu „Răspuns 500.” sau „Nu pot ajunge la server.”) | | sub butoane, `role="alert"` | | nu are |

Timpul din „ultimul lot” se scrie cu ora locală în limba site-ului (secunde incluse).

#### 3.1.8 Fila „Prezentare” (`#prezentare`)

Titlu „Prezentare” / Presentation. Listă de acțiuni, în ordine; fiecare rând are un titlu, o descriere scurtă și un buton „Deschide” / Open (`aria-label` „Deschide: <ce>” / Open: <what>):

| Rând | Titlu | Descriere | Buton | Cine îl vede | data-testid |
|---|---|---|---|---|---|
| 1 | „Prezentarea ghidată” / The guided presentation | „Turul prin produs, pas cu pas, fără să scrie în date.” / The tour of the product, step by step, writing nothing to the data. | butonul de pornire a turului (modulul 03) | oricine are pagina | nu are |
| 2 | „Telecomanda” / Remote | „Conduci prezentarea în 18 pași de pe telefon, iar laptopul de pe scenă urmează.” / You lead the pitch in 18 steps from the phone, and the laptop on stage follows. | „Deschide” către `/telecomanda` (secundar, fără preîncărcare) | doar proprietarul | `regie-remote` |
| 3 | „Ecranul de scenă” / The stage screen | „Laptopul de pe scenă urmează telecomanda.” / The laptop on stage follows the remote. | „Deschide” către `/prezentare/ecran` | doar proprietarul | `regie-stage` |
| 4 | „Peretele” / The wall | „Peretele pune pe un ecran paginile fiecărui rol, cu pasul și decizia scrise mare. Dispunere cu două panouri: Eveniment și organizator.” (proprietar) sau aceeași primă propoziție urmată de „Peretele cere sesiunea cu parola, nu rolul de organizator.” (altcineva) | „Deschide peretele” / Open the wall către `/regie/perete?dispunere=eveniment`, doar proprietarul | oricine vede rândul; butonul doar proprietarul | nu are |
| 5 | „Event Control” | „Harta festivalului, cifrele zilei și ce cere un om acum.” / The festival map, the figures of the day and what needs a person now. | „Deschide Event Control” / Open Event Control către `/control` | toți | nu are |
| 6 | „Coduri pentru public” / Codes for the audience | „Codurile pe care publicul le scanează cu telefonul.” / The codes the audience scans with a phone. | „Deschide” către `/qr` | toți | nu are |

#### 3.1.9 Stările paginii `/regie`

- **Gol**: nu există (catalogul și comutatoarele sunt mereu acolo; panoul rulării lipsește doar cât nu s-a pornit niciun scenariu).
- **Încărcare**: scheletul de pagină.
- **Eroare**: dacă magazia nu răspunde, pagina cade pe eroarea generală a cadrului (modulul 03).
- **Telefon (<768 px)**: filele sunt tot control cu file, rândurile se așază pe toată lățimea, butoanele de pornire rămân la dreapta rândului și trec sub titlu dacă nu încap.
- **Fără drept**: orice rol în afară de proprietar și organizator e oprit de poartă. Organizatorul vede pagina, cu restricțiile din secțiunea 2.

### 3.2 `/regie/perete`, peretele regiei

Scop: ecranul mare al unui scenariu. Pe el stau paginile reale ale rolurilor, cu pasul curent scris mare. Peretele nu folosește cadrul consolei (fără meniu lateral): un `main` care ocupă tot ecranul, cu marginea de 12 px.

#### 3.2.1 Accesul și parametrii

- Cât se citește: textul „Se încarcă peretele…” / Loading the wall…
- **Organizator (sesiune de rol)**: în loc de perete, un card centrat (lățime cel mult 36 rem): titlul „Peretele cere sesiunea cu parola” / The wall needs the password session; „Peretele pune pe un ecran paginile clientului, ale artistului, ale echipei și ale organizatorului. Rolul de organizator nu are voie să deschidă paginile clientului și ale artistului, așa că nu poate deschide nici peretele.” / The wall puts the client's, the artist's, the team's and the organiser's pages on one screen. The organiser role may not open the client's and the artist's pages, so it cannot open the wall either.; apoi, mai estompat, „Intră cu parola proprietarului. Scenariile se pornesc și din” / Sign in with the owner's password. Scenarios can also be started from urmat de legătura „Regie” / Regie către `/regie` și un punct. Acest card se verifică **înaintea** verificării dreptului de pagină.
- Orice alt rol sau fără sesiune: pagina nu există (404 sau poarta cu parolă); doar proprietarul o vede.
- Parametrii din adresă: `scenariu` (id-ul scenariului ales) și `dispunere` (`scenariu` sau `eveniment`; orice altă valoare, sau lipsa ei, înseamnă `scenariu`). Nimic altceva, mai ales niciun rol sau sesiune, nu se citește din adresă.
- La deschidere, pagina primește starea peretelui calculată pe server (secțiunea 5.8) și lista scenariilor din catalog (id, titlu, motivul blocării sau nul); scenariul ales la început este cel din adresă, altfel cel al stării.

#### 3.2.2 Ce se vede, de sus în jos (`data-testid="perete"`)

1. **Bannerul de evacuare** (numai când o evacuare e în vigoare, exercițiu inclus): bara din [21](21-siguranta-publicului.md) cu zona, cu marcajul „exercițiu” și cu minutele scurse (în timp simulat, înmulțite cu scara de timp a evacuării), pe stilul de perete (`evac-wall`). E la fel pentru orice scenariu.
2. **Secțiunea „Pasul acum”** / Current step (`aria-label`; cadru cu margine și fundal de suprafață):
   - Pe un rând: titlul scenariului (`h1`) sau, fără scenariu, „Peretele regiei” / The director's wall; linia pasului (`data-testid="pas"`, text mare în culoarea de brand): fără scenariu „Alege un scenariu” / Pick a scenario; înainte de primul pas „Gata de pornire, <n> pași” / Ready to start, <n> steps; în timpul rulării „Pasul <i> din <n>” / Step <i> of <n>; după final „Pasul <i> din <n>, scenariul s-a terminat” / <base>, the scenario finished; după oprire „Pasul <i> din <n>, scenariul s-a oprit” / <base>, the scenario stopped. Apoi, cât rularea e în curs, o insignă „automat” / automatic sau „pas cu pas” / step by step. În dreapta, pilula de conexiune („se actualizează” / updating sau „conexiune întreruptă” / connection lost, cu `data-testid="live-dot"`).
   - **Propoziția** (`data-testid="propozitie"`, text foarte mare, îngroșat): propoziția pasului care **tocmai** s-a făcut. Până la primul pas, în locul ei, rezumatul scenariului (text mare, estompat), iar fără scenariu textul „Alege un scenariu mai jos și apasă „Pornește”, sau schimbă dispunerea.” / Pick a scenario below and press "Start", or change the layout.
   - **Decizia** (`data-testid="decizie"`, bloc cu chenar de avertizare): apare doar dacă pasul curent are o decizie; începe cu „Aici hotărăște un om.” / A person decides here. (îngroșat), urmat de textul deciziei.
   - **Următorul** (`data-testid="urmeaza"`, text mai mic, estompat): „Urmează:” / Next: (îngroșat) urmat de propoziția pasului următor; lipsește când nu mai e niciun pas.
3. **Panourile** (`data-testid="panouri"`, `aria-label` „Panouri” / Panels; înălțime minimă 28 rem; pe telefon panourile stau unul sub altul, fiecare înalt de 34 rem): dacă nu e niciun panou, textul „Niciun panou încă. Alege un scenariu.” / No panels yet. Pick a scenario. Pentru fiecare panou (`data-pane="<id panou>"`, `data-highlight` cu `actor` sau `next` când e cazul):
   - Cadru cu margine de 2 px: `actor` are chenar în culoarea de brand și un inel în jur; `next` are chenar punctat de avertizare; restul margine obișnuită. Un panou cu rolul `client` e cadru **de telefon**: lățime fixă de 390 px (neextensibil), colțuri foarte rotunjite; celelalte sunt ferestre care își împart restul lățimii.
   - Antet: insigna rolului („Client”, „Artist”, „Organizator”, „Echipă”, „Public” / Client, Artist, Organiser, Team, Public; ton accent la `actor`), titlul panoului (tăiat dacă nu încape; tradus), la dreapta „face pasul” / takes the step (la `actor`, brand) sau „urmează” / next (la `next`, avertizare).
   - Un cadru de pagină (iframe) cu `name="perete"`, `title` „<Rol>: <titlu panou>”, care încarcă adresa panoului cu marcajul `in=perete` adăugat (ținând interogarea și fragmentul existente, fără a-l pune de două ori): pagina din cadru ascunde antetul mare, bannerul demo și meniul lateral (modulul 03). Cadrul rămâne „perete” și când se urmează legături din el.
   - Un înveliș de puls (decorativ, `aria-hidden`) pe toată suprafața panoului, care se reia o dată la fiecare pas nou, **numai** pentru panourile din lista „watch” a pasului curent și numai după primul pas.
4. **Comenzile** (`aria-label` „Comenzi” / Controls; cadru de suprafață), un rând care se rupe pe mai multe:

| Element | RO | EN | Acțiune | Dezactivat când |
|---|---|---|---|---|
| Buton | „Pasul următor” | Next step | „Pasul următor” pe rularea curentă (5.2) | se lucrează, sau rularea nu e pas cu pas în curs |
| Control segmentat „Cum rulează” | „Automat” / „Pas cu pas” | Automatic / Step by step | alege modul pentru următoarea pornire; implicit „Pas cu pas”; în timpul rulării arată modul rulării | rularea e în curs |
| Buton liniștit | „Pornește” | Start | pornește scenariul ales în modul ales, prin aceeași acțiune ca pe Regie | se lucrează, o rulare e în curs, nu e ales niciun scenariu, scenariul ales e blocat |
| Buton de pericol | „Oprește” | Stop | oprește rularea | se lucrează, sau nu e rulare în curs |
| Butoanele de resetare | din [04](04-start-reset.md) | | | |
| Selector „Scenariu” | opțiunile „<nr>. <titlu>” pentru cele 19 scenarii (numerotate de la 1); fără scenariu ales, prima opțiune „Alege un scenariu” | Scenario | schimbă scenariul arătat (și imediat cere o stare nouă) | rularea e în curs (arată scenariul rulării) |
| Selector „Dispunere” | „Toate rolurile scenariului” / „Eveniment și organizator” | Layout: Every role in the scenario / Event and organiser | schimbă dispunerea (și cere o stare nouă) | niciodată |
| Legătură „Regie” | „Regie” | Regie | către `/regie` | niciodată |

   Sub rând: motivul blocării scenariului ales, dacă nu rulează nimic (ton avertizare, tradus); mesajul ultimei comenzi (`role="status"` ton ok, sau `role="alert"` ton eroare, tradus); nota de subsol „Panourile sunt pagini reale și se pot folosi: apasă în panoul artistului sau al organizatorului și ce faci se socotește ca pas făcut. Tot ce face scenariul e inventat de noi.” / The panels are real pages and they work: click in the artist's or the organiser's panel and what you do counts as a step taken. Everything the scenario does is made up by us.
5. Rolurile din legendele panourilor: cheile `pg.role.*` (Client, Artist, Organizator, Echipă, Public).

#### 3.2.3 Comportament

- **Sondajul**: la fiecare **2 secunde** (și imediat la deschidere), cât fila e vizibilă, o cerere GraphQL `scena_wall` cu scenariul și dispunerea dorite (5.4). Un răspuns care nu mai corespunde alegerii curente (alt scenariu sau altă dispunere între timp) se aruncă. Dacă cererea eșuează sau răspunsul e nul, pilula arată „conexiune întreruptă” și starea rămâne cea veche. Când fila redevine vizibilă, se sondează imediat. După orice comandă (pornire, pas, oprire) și după schimbarea scenariului sau a dispunerii se sondează imediat.
- **Panouri stabile**: la o stare nouă, un panou a cărui adresă, rol și titlu nu s-au schimbat rămâne același obiect, deci cadrul lui **nu se reîncarcă**; se reîncarcă doar un cadru a cărui adresă s-a schimbat (de exemplu panoul organizatorului când apare pagina incidentului). Dacă nimic nu s-a schimbat, lista de panouri rămâne neschimbată.
- **Adresa** din bara browserului se actualizează (fără o intrare nouă în istoric) cu `scenariu=<id ales>` (ștearsă dacă nu e ales niciunul) și `dispunere=<dispunerea>`.
- **Evidențierea**: panoul al cărui id e `actor`-ul pasului curent are `data-highlight="actor"`; dacă nu, panoul `actor`-ului pasului următor are `next`.
- **Pornire**: butonul „Pornește” trimite scenariul ales (altfel cel al stării) și modul ales prin aceeași acțiune de server ca pe Regie (3.1, secțiunea 5.3).
- **Stări**: gol: „Niciun panou încă. Alege un scenariu.”; încărcare: textul de la 3.2.1; eroare: pilula „conexiune întreruptă”; telefon (<768 px): controalele se rup pe rânduri, selectorul „Scenariu” trece primul pe rând, pe toată lățimea; cadrele de panou stau unul sub altul pe toată lățimea; fără drept: cardul de la 3.2.1 sau 404.

### 3.3 `/regie/stare`, „Starea scenei”

Pagina proprietarului care spune ce merge și ce nu pe **instanța** serverului la care e conectat. Rădăcina are `data-testid="stare"` și `data-level` egal cu nivelul (`ok`, `amber`, `red`). Se citește proaspăt la fiecare deschidere. Nu are un buton „Reîncarcă” (există cheia `ops.status.refresh` „Reîncarcă” / Reload în dicționar, dar nu are loc pe pagină).

De sus în jos:

1. **Antet**: titlul „Starea scenei” / Stage status; subtitlul „Ce merge și ce nu, pe această instanță a serverului. Doar proprietarul o vede. Nu conține chei, texte trimise sau nume de oameni.” / What works and what does not, on this instance of the server. Only the owner sees it. It holds no keys, no text that was sent and no names of people.; la dreapta o insignă de nivel (`data-testid="stare-level"`): „Totul merge” / All good (ton ok), „Atenție” / Attention (ton avertizare), „Problemă” / Problem (ton stacojiu); și un buton-legătură „Înapoi la Regie” / Back to Regie către `/regie#comutatoare`.
2. **Un rând de patru cifre**:

| Cifră | Valoare | Indiciu |
|---|---|---|
| „Mărimea datelor” / Size of the data | KB cu zero zecimale („<n> KB”, cu separatorul limbii) | „<n> înregistrări, <j> intrări în jurnal” / <n> records, <j> journal entries |
| „Verificare rapidă” / Quick check | „răspunde (<ms> ms)” / answers (<ms> ms) sau „nu răspunde” / does not answer | numele locului de păstrare (3 variante, mai jos) |
| „Model, în ultima oră pe această instanță” / Model, in the last hour on this instance | numărul total de apeluri | „<total> apeluri, <failed> căzute, <fallback> răspunsuri date fără model” / <total> calls, <failed> failed, <fallback> answers given without the model |
| „Comutatoare active” / Switches that are on | numărul lor | „niciunul” / none sau titlurile lor despărțite prin virgulă |

3. **Coloana laterală** (lângă conținut pe ecran lat, sub el pe telefon): panoul „QM vorbește” / QM speaks (3.3.1); panoul „Comutatoare active” cu textul (`data-testid="stare-switches"`) „niciunul” sau lista de titluri; panoul „Copiile de siguranță (ultimele 3)” / Backup copies (the last 3) (`data-testid="stare-backups"`): fie textul „încă nu s-a făcut niciuna: se face una înainte de fiecare „Pornește de la zero”” / none yet: one is made before every "Start from zero", fie o listă cu un rând pe copie: „<data și ora locală>, <n> înregistrări, <j> intrări în jurnal” / <at>, <n> records, <j> journal entries (cea mai nouă prima).
4. **Panoul „Magazia de date”** / The data store, cu o listă de definiții:

| Rând | Etichetă RO / EN | Valoare | data-testid |
|---|---|---|---|
| 1 | „Unde sunt păstrate datele” / Where the data is kept | „Supabase (baza de date de pe internet)” / Supabase (the database on the internet); „Fișier pe acest calculator” / A file on this computer; „Doar în memorie (se pierd la oprire)” / In memory only (lost when it stops) | `stare-backend` |
| 2 | „Rândul folosit” / The row in use | numele rândului în text de cod pe Supabase, altfel „nu se aplică” / not applicable | `stare-row` |
| 3 | „Mărimea datelor” | „<KB> KB, <n> înregistrări, <j> intrări în jurnal” | `stare-size` |
| 4 | „Jurnalul vechi” / Older journal (doar pe Supabase) | insignă (`data-testid="stare-journal-state"`, ton avertizare la `fallback`, altfel ok): `idle` „tot jurnalul e încă în rândul de date” / the whole journal is still in the data row; `ok` „<n> intrări vechi sunt păstrate în tabelul scena_journal, cele noi rămân în rând” / <n> older entries are kept in the scena_journal table, the newest stay in the row; `fallback` „tabelul scena_journal nu răspunde sau nu există: jurnalul rămâne în rând și nu se pierde nimic, se reîncearcă singur” / the scena_journal table does not answer or does not exist: the journal stays in the row and nothing is lost, it retries by itself | `stare-journal` |
| 5 | „Versiunea” / Version | numărul sau „nu se numără aici” / not counted here (fișierul și memoria nu au versiune) | `stare-version` |
| 6 | „Ultima scriere reușită (de pe această instanță)” / Last successful write (from this instance) | data și ora locală sau „încă niciuna” / none yet | `stare-lastwrite` |
| 7 | „Verificare rapidă” | insignă verde „răspunde (<ms> ms)” sau stacojie „nu răspunde” | `stare-health` |

5. **Secțiune pliabilă „Chei și servicii”** / Keys and services: trei cartonașe (`data-testid="stare-svc-anthropic"`, `stare-svc-elevenlabs`, `stare-svc-store`) cu titlurile „Model (Anthropic)”, „Voce (ElevenLabs)” / Voice (ElevenLabs), „Magazia de date” / The data store. Primele două au o insignă (`stare-key-anthropic`, `stare-key-elevenlabs`): „cheie setată” / key set (ok) sau „cheie lipsă” / no key (neutru). Sub titlu: „ultima reușită: <data sau „încă niciuna”>. ultima cădere: <data sau „încă niciuna”>. felul erorii: <clasa>.” / last success: … last failure: … kind of error: ….
6. **Pliabilă „Model, în ultima oră pe această instanță”**: textul (`data-testid="stare-model"`) „<total> apeluri, <failed> căzute, <fallback> răspunsuri date fără model”.
7. **Pliabilă „Emițătorul de evenimente”** / The event emitter: textul (`data-testid="stare-emitter"`): pornit „rulează, ultimul semnal <data>, <n> trimise” / running, last beat <at>, <n> sent; altfel „oprit” / off; dacă ultima bătaie a avut o eroare, se adaugă „ ultimul semnal a avut o eroare.” / the last beat had an error.
8. **Pliabilă „Ceasul de pe ecranele Live”** / The clock of the Live screens: textul (`data-testid="stare-clock"`, `data-mode` egal cu `paused`, `moved` sau `utc`):
   - `utc` (ora reală): „Pe ora reală, ecranele care urmează ceasul scenei (Event Control, programul, QM) citesc ora UTC, nu ora Bucureștiului: acum arată <shown>, iar în București e <bucharest> (<hours> h în urmă). Ca să arate ora din sală, alege în Event Control, la „Ceas demo”, o zi din program și ora de acum din București.” / On the real clock, the screens that follow the stage clock (Event Control, the line-up, QM) read the UTC hour, not the hour in Bucharest: now they show <shown> while it is <bucharest> in Bucharest (<hours> h behind). To show the hour of the room, pick in Event Control, under "Demo clock", a day of the line-up and the current hour in Bucharest.
   - `moved`: „Ceasul demo e mutat: ecranele arată <shown>, iar în București e <bucharest>. În Event Control, „Ceas demo” îl pune la loc pe „Ora reală”.” / The demo clock is moved: the screens show <shown> while it is <bucharest> in Bucharest. In Event Control, "Demo clock" puts it back on "Real time".
   - `paused`: „Ceasul simulării e oprit la <shown> (în București e <bucharest>). Se pornește din comutatorul „Ceasul simulării oprit”.” / The simulation clock is stopped at <shown> (it is <bucharest> in Bucharest). It starts again with the switch "Simulation clock stopped".
   - `<hours>` e diferența în ore (2 iarna, 3 vara). Alegerea: dacă `paused` e adevărat, `paused`; altfel dacă decalajul ceasului demo nu e 0, `moved`; altfel `utc`.
9. **Notă de final**: „Pe această instanță: pornită <data>. Cifrele de mai sus sunt ale ei; alte instanțe își țin ale lor.” / On this instance: started <at>. The numbers above are its own; other instances keep theirs.

Textele pentru „felul erorii” (clasa): `timeout` „timp depășit” / timed out; `network` „rețea” / network; `rate_limit` „prea multe cereri” / too many requests; `auth` „cheie respinsă” / key refused; `server` „eroare la serviciu” / service error; `bad_request` „cerere respinsă” / request refused; `refused` „refuz” / refusal; `switched_off` „oprit de proprietar” / switched off by the owner; `conflict` „conflict de versiune” / version conflict; `other` „altă eroare” / other error; fără eroare „nicio eroare” / no error.

Stări: gol nu există; încărcare: scheletul de pagină; eroare: dacă magazia nu răspunde, pagina cade pe eroarea generală a cadrului (ruta API dă 503); telefon (<768 px): coloana laterală trece sub conținut, rândurile de definiții devin o singură coloană; fără drept: 404 pentru orice rol, poarta cu parolă fără sesiune.

#### 3.3.1 „QM vorbește” (setarea limbii lui QM, `data-testid="qm-lang"`, `data-value` egal cu `en` sau `ro`)

- Titlu „QM vorbește” / QM speaks; nota „Limba în care QM răspunde, în text și cu vocea, pe Event Control, oricare ar fi limba site-ului. Poți vorbi sau scrie în română sau în engleză: QM te înțelege în ambele.” / The language QM answers in, in text and with the voice, on Event Control, whatever language the site is in. You may speak or write in Romanian or English: QM understands both.
- Un grup de două butoane (`role="group"`, `aria-label` „QM vorbește”): „English” / English (`data-testid="qm-lang-en"`) și „Română” / Romanian (`data-testid="qm-lang-ro"`); cel ales e primar și are `aria-pressed` adevărat; ambele sunt dezactivate cât durează o schimbare.
- Sub ele: „Microfonul serverului recunoaște singur româna sau engleza.” / The server microphone recognises Romanian or English on its own.
- Eroare (`role="alert"`): „Doar proprietarul poate schimba comutatoarele.” / Only the owner can change the switches. (alt rol) sau „Limba nu s-a putut schimba. Încearcă din nou.” / The language could not be changed. Try again. Succes: butonul ales devine primar; acțiunea întoarce „Gata. QM răspunde de acum în limba aleasă.” / Done. QM now answers in the chosen language. (nu se afișează pe pagină).
- Implicit `en` până când proprietarul alege.

### 3.4 Ce arată alte pagini datorită acestui modul

| Element | Unde | Text și comportament | data-testid |
|---|---|---|---|
| Indicatorul „Sistem” | antetul din Event Control (modulul 08), numai pentru proprietar | punct colorat și textul „Sistem” / System; `data-level` egal cu `ok`, `amber`, `red`; titlul („tooltip”) „<fraza nivelului>. Deschide pagina de stare” cu frazele: ok „Sistemul funcționează normal” / The system works normally; amber „Atenție: un comutator e activ sau un serviciu are probleme” / Attention: a switch is on or a service has a problem; red „Problemă: magazia de date nu răspunde sau modul doar-citire e pornit” / Problem: the data store does not answer or read-only mode is on; `aria-label` „Sistem: <fraza>”; legătură către `/regie/stare`; citește `GET /api/regie/stare?nivel=1` la încărcare și la fiecare 15 secunde (doar cât fila e vizibilă) și imediat la evenimentul `scena:ops-changed`; un răspuns 403 sau de eroare lasă starea veche | `ops-chip` |
| Banner „doar-citire” | sus pe toate paginile, pentru orice sesiune | „Modul doar-citire e pornit: nimeni în afară de proprietar nu poate schimba date acum.” / Read-only mode is on: nobody but the owner can change data right now.; se arată doar când `GET /api/regie/modul` spune `read_only` adevărat; verifică la încărcare, la fiecare 10 secunde (doar cât fila e vizibilă) și la `scena:ops-changed`; `role="status"`, ascuns în panourile peretelui | `readonly-banner` |
| Rândul „Sistem” din răspunsul QM la salut | QM (modulul 10) | „all systems are online” doar când verificările sunt verzi | (în QM) |

### 3.5 Textele de eroare și mesajele (unde apar)

| Situație | Text RO | EN |
|---|---|---|
| Rol fără drept (acțiuni de server ale scenariilor, GraphQL) | „Rolul tău nu are voie să facă asta.” (cod `NEAUTORIZAT`) | fără engleză în dicționarul scenariilor: se arată în română |
| Comutator schimbat de non-proprietar | „Doar proprietarul poate schimba comutatoarele.” | Only the owner can change the switches. |
| Comutator care nu se poate schimba | „Comutatorul nu s-a putut schimba. Încearcă din nou.” | The switch could not be changed. Try again. |
| Comutator schimbat | „Comutatorul e activ.” / „Comutatorul e inactiv.” | The switch is on. / The switch is off. (răspunsul acțiunii; pe ecran schimbarea se vede în cartonaș) |
| Limbă QM schimbată / eșuată | „Gata. QM răspunde de acum în limba aleasă.” / „Limba nu s-a putut schimba. Încearcă din nou.” | Done. QM now answers in the chosen language. / The language could not be changed. Try again. |
| Doar-citire (orice scriere a unui rol) | „Cue Drop este în modul doar-citire: modificările sunt oprite până când proprietarul îl scoate.” (HTTP 423 pe API) | fără engleză în dicționar |
| Emițător oprit de comutator | „Emițătorul e oprit de proprietar (comutatorul „Fără emițătorul de evenimente”).” (HTTP 409, cod `switched_off`) | The emitter is switched off by the owner (the switch "No event emitter"). |
| Cele 10 motive de blocare și de așteptare ale scenariilor | secțiunile 5.2 și 5.5 | engleza lor din glosar, unde există |

## 4. Date

Colecțiile se numesc ca în [02 Magazia de date](02-magazie-date.md), secțiunea 4; entitățile comune (programul, sloturile, biletele, fanii, deciziile, sarcinile, mesajele, jurnalul) sunt în [../04-date.md](../04-date.md) și în modulul [04 Start și „Pornește de la zero”](04-start-reset.md), secțiunea 4. Acest modul **deține** colecția `scenario_runs` și stările `evening` (în `control`) și `ingest.emitter` (în `control`), și **împarte** cu modulul 02 colecția `ops`. Citește și scrie, prin funcțiile altor module: `reports`, `team_tasks`, `choices`, `slots`, `transports`, `tickets`, `fans`, `orders`, `cases`, `rules`, `benefits`, `offers`, `priorities`, `campaigns`, `participants`, `clips`, `launch`, `attempts`, `decisions`, `tasks`, `messages`, `threads`, `msg_seen`, `studio_*`, `posts`, `work_points`, `stock_requests`, `stock_moves`, `teren`, `journal`.

### 4.1 Rularea curentă (colecția `scenario_runs`, o singură înregistrare cu cheia `current`)

Un singur scenariu rulează odată, deci e o singură înregistrare: rularea în curs sau cea care a fost ultima. O pornire nouă o înlocuiește. „Pornește de la zero” o șterge.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `scenario_id` | text | da | id-ul scenariului (din 4.4) | `lansare-cu-boti` |
| `started_at` | moment ISO 8601 UTC | da | când a fost pornită rularea; de aici se socotesc secundele pașilor | `2026-11-26T12:00:00.000Z` |
| `done_steps` | număr întreg, 0 până la numărul de pași | da | câți pași s-au făcut (inclusiv cei care au dat eroare) | `3` |
| `mode` | text: `automat` sau `manual` | da | cum rulează | `automat` |
| `status` | text: `in_curs`, `terminat` sau `oprit` | da | starea | `in_curs` |
| `data` | hartă text la text | nu (pornește goală) | ce lasă un pas pentru pașii următori (4.2) | `{ "fan": "fan:…" }` |

Pe rețea (GraphQL, 5.4) rularea are doar primele cinci câmpuri; `data` nu e expusă.

### 4.2 Memoria rulării (`data`), pe scenariu

Un pas poate scrie o cheie, iar pașii următori o citesc. Cheile sunt ale unui singur scenariu și dispar odată cu rularea.

| Scenariu | Cheie | Valoare | Cine o scrie | Cine o citește |
|---|---|---|---|---|
| „Un clip explodează” (4) | `fan`, `clip`, `views`, `likes`, `comments`, `gain` | id-ul fanului-țintă, id-ul clipului care urcă, numărătoarea lui de vizualizări, aprecieri și comentarii la prima citire, câștigul total de vizualizări (toate ca text) | pasul 1 | pașii 2, 3, 4 (și panoul „Pagina participantului”) |
| Procedurile (8 până la 15) | `decision` | id-ul deciziei scrise de primul responsabil | pasul 2 | pașii 3, 4, 5 |
| „Sectorul din fața scenei mari se aglomerează” (16) | `issue` | cheia problemei (`sector_aglomerat:<id sector>`) | pasul 1 | pasul 3 |
| „De la scanare la clip aprobat” (17) | `clip` | id-ul clipului-machetă | pasul 6 sau cel care îl face | pașii 7, 8, 9 |
| „Jackpot” (18) | `clips` | id-urile celor șase clipuri, separate prin virgulă | pasul 6 | pașii 7, 8, 9 |
| „Evacuare parțială” (19) | `token`, `evacuation`, `clock_before` | jetonul primei confirmări, id-ul evacuării, decalajul ceasului de dinainte | pașii 1, 2, 5 | pașii 2, 5 |

### 4.3 Starea peretelui (răspunsul lui `scena_wall`)

Un obiect calculat la fiecare sondaj (5.8), nu stocat. Câmpuri:

| Câmp | Tip | Sens | Exemplu |
|---|---|---|---|
| `layout` | `scenariu` sau `eveniment` | dispunerea | `scenariu` |
| `run` | rularea (5 câmpuri din 4.1) sau nul | rularea scenariului arătat, dacă e a lui | |
| `scenario` | `{id, title, summary, steps}` sau nul | scenariul arătat și numărul lui de pași | `{ id: "lansare-cu-boti", steps: 5 }` |
| `step_index` | număr | câți pași s-au făcut: „Pasul N din M” e acest număr | `2` |
| `current` | `{label, actor, caption, decision, watch}` sau nul | pasul care tocmai s-a făcut (nul înainte de primul); `decision` e text sau nul; `watch` e lista de id-uri de panou | |
| `next` | `{label, actor, caption}` sau nul | pasul pe care l-ar face „Pasul următor” (nul când nu mai e niciunul sau rularea s-a încheiat) | |
| `panes` | listă de `{id, role, title, href}` | panourile, cu adresa lor la momentul acesta | |
| `done` | adevărat/fals | rularea s-a încheiat (terminată sau oprită) | |
| `evacuation` | `{zone, exercise, minutes}` sau nul | o evacuare în vigoare, indiferent de scenariu; `minutes` e timpul scurs în minute întregi, în timp simulat (momentul de acum minus începutul, înmulțit cu scara de timp a evacuării, rotunjit în jos, cel puțin 0) | |

### 4.4 Catalogul scenariilor, exact

Catalogul are **19** scenarii în ordinea de mai jos (aceasta e ordinea din lista Regie, din selectorul peretelui, din ghidul de pe `/` ([04](04-start-reset.md), secțiunea 3.1.3) și din telecomandă) și **un** scenariu pregătit în afara listei. Fiecare scenariu are: un id, un titlu, un rezumat, 2 până la 4 panouri (distribuția), pașii cu momentul lor, și, opțional, un motiv de blocare (5.2) și o curățare (doar „Seara grea”). Un pas are: momentul în secunde de la pornire (`at_seconds`, mereu crescător, primul la 0), eticheta, actorul (id de panou), propoziția (o frază simplă: cine ce face), decizia (doar la pașii în care hotărăște un om), lista `watch` (panourile care se schimbă vizibil după pas), acțiunea și, opțional, condiția de așteptare (5.2). Tabelele de mai jos dau tot ce se vede; ce **face** fiecare pas e în secțiunea 5.5. Textele sunt cele din glosarul scenariilor (RO) și din traducerea lor (EN); un text care nu e în glosar rămâne în română și în limba engleză (testul de acoperire, 7.2, cere ca nicio etichetă, propoziție, decizie sau titlu de panou să rămână fără engleză).

Pentru toate cele 19 (și pentru „Seara grea”): propozițiile și deciziile nu conțin liniuță de pauză (nici lungă, nici scurtă), propozițiile au peste 15 caractere, deciziile peste 15 caractere, titlul peste 5, rezumatul peste 40, și fiecare scenariu din cele 19 are cel puțin 5 pași.

#### 4.4.1 Scenariul 1: „Artistul nu mai poate ajunge”

- Id: `artistul-nu-mai-poate-ajunge`. Titlu EN: The artist can no longer make it.
- Rezumat RO: „Artistul anunță că nu mai poate veni. Organizatorul hotărăște, echipele preiau sarcinile și o duzină de fani aleg ce vor: altă zi, un beneficiu sau o cerere de rambursare.”
- Rezumat EN: The artist says they can no longer come. The organiser decides, the teams take over the tasks and a dozen fans choose what they want: another day, a benefit or a refund request.
- Pași: 10. Panouri: 4.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `artist` | artist | Pagina artistului | The artist's page | `/artist/trupa-nisipul-canta` |
| `organizator` | organizator | Consola organizatorului | The organiser's console | `/consola/incident/<id raport>` cât timp actul „Trupa Nisipul Cântă” are un raport (cel mai nou, în orice stare); înainte de raport: `/control?punct=<id punct de lucru al scenei primului slot al actului>` (în datele demo `/control?punct=scena-1`) |
| `echipa` | echipa | Echipele | The teams | `/echipa` |
| `client` | client | Biletul unui fan | A fan's ticket | `/bilet/<cod de bare>` al primului bilet de o zi valabil pe 8 iulie 2027, în ordinea din date; fără așa ceva `/bilete` |

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `artist` | Trupa Nisipul Cântă anunță că nu mai poate ajunge (transport). | The band Nisipul Cântă says it can no longer make it (transport). | Trupa Nisipul Cântă anunță organizatorul că nu mai poate ajunge, din cauza transportului. | The band Nisipul Cântă tells the organiser it can no longer make it, because of transport. | `artist`, `organizator` |
| 2 | 8 | `client` | Mai apar douăsprezece cumpărători inventați cu bilet pentru 8 iulie. | Twelve more made-up buyers appear with a ticket for 8 July. | Mai mulți fani cumpără bilet de o zi pentru 8 iulie, cu date inventate de noi. | Several fans buy a one-day ticket for 8 July, with data we made up. | `organizator` |
| 3 | 20 | `organizator` | Organizatorul hotărăște: anulează concertul și lasă fanii să aleagă (altă zi, beneficiu, cerere de rambursare). Se aplică doar dacă nu hotărâse deja un om. | The organiser decides: cancels the concert and lets the fans choose (another day, a benefit, a refund request). Applies only if a person had not already decided. | Organizatorul hotărăște ce se întâmplă cu concertul și îi anunță pe fanii care au bilet pentru ziua aceea. | The organiser decides what happens to the concert and tells the fans who hold a ticket for that day. | `organizator`, `artist`, `echipa`, `client` |
| 4 | 30 | `echipa` | Echipa de transport preia sarcinile. | The transport team takes over the tasks. | Echipa de transport preia sarcinile pentru autocarele concertului anulat. | The transport team takes over the tasks for the buses of the cancelled concert. | `echipa`, `organizator` |
| 5 | 36 | `client` | Primii patru fani aleg. | The first four fans choose. | Primii patru fani aleg ce vor să facă cu biletul. | The first four fans choose what to do with their ticket. | `client`, `organizator` |
| 6 | 42 | `echipa` | Transportul termină, echipa tehnică preia și termină. | Transport finishes, the technical team takes over and finishes. | Transportul termină, apoi echipa tehnică preia sarcina și o termină. | Transport finishes, then the technical team takes the task and finishes it. | `echipa`, `organizator` |
| 7 | 48 | `client` | Alți patru fani aleg. | Four more fans choose. | Alți patru fani își aleg varianta. | Four more fans pick their option. | `client`, `organizator` |
| 8 | 54 | `echipa` | Comunicarea publică anularea și termină. | Communications announces the cancellation and finishes. | Comunicarea publică anularea și își bifează sarcina. | Communications announces the cancellation and ticks off its task. | `echipa`, `organizator` |
| 9 | 60 | `client` | Ultimii patru fani aleg. | The last four fans choose. | Ultimii patru fani își aleg varianta. | The last four fans pick their option. | `client`, `organizator` |
| 10 | 70 | `echipa` | Suportul preia cererile și termină. Anunțul e rezolvat. | Support takes the requests and finishes. The notice is resolved. | Suportul preia cererile și termină, iar anunțul artistului se rezolvă. | Support takes the requests and finishes, and the artist's notice is resolved. | `echipa`, `organizator`, `artist` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 3 | Organizatorul alege între patru variante: mută concertul, îl pune la alt interval, îl înlocuiește cu altă trupă sau îl anulează. Aici alege anularea și le dă fanilor trei variante: biletul valabil în altă zi, un beneficiu sau o cerere de rambursare. | The organiser chooses between four options: move the concert, put it in another slot, replace it with another band or cancel it. Here they cancel and give the fans three options: the ticket valid on another day, a benefit or a refund request. |
| 5 | Fiecare fan alege singur: biletul valabil în altă zi, un beneficiu din partea festivalului sau o cerere de rambursare. Nimic nu se rambursează automat, cererile ajung la un om. | Each fan chooses alone: the ticket valid on another day, a benefit from the festival or a refund request. Nothing is refunded automatically, requests go to a person. |

#### 4.4.2 Scenariul 2: „Artistul întârzie două ore”

- Id: `artistul-intarzie`. Titlu EN: The artist is two hours late.
- Rezumat RO: „Artistul anunță o întârziere de două ore. Concertul se mută, autocarele pleacă mai târziu, fanii sunt anunțați, iar câțiva primesc un beneficiu ales de ei.”
- Rezumat EN: The artist reports a two-hour delay. The concert moves, the buses leave later, the fans are told and a few get a benefit of their own choosing.
- Pași: 6. Panouri: 4.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `artist` | artist | Pagina artistului | The artist's page | `/artist/trupa-nisipul-canta` |
| `organizator` | organizator | Consola organizatorului | The organiser's console | `/consola/incident/<id raport>` cât timp actul „Trupa Nisipul Cântă” are un raport (cel mai nou, în orice stare); înainte de raport: `/control?punct=<id punct de lucru al scenei primului slot al actului>` (în datele demo `/control?punct=scena-1`) |
| `echipa` | echipa | Echipele | The teams | `/echipa` |
| `client` | client | Biletul unui fan | A fan's ticket | `/bilet/<cod de bare>` al primului bilet de o zi valabil pe 8 iulie 2027, în ordinea din date; fără așa ceva `/bilete` |

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `artist` | Trupa Nisipul Cântă anunță că întârzie două ore. | The band Nisipul Cântă says it is two hours late. | Trupa Nisipul Cântă anunță că întârzie două ore, din cauza unui ambuteiaj. | The band Nisipul Cântă says it is two hours late, because of a traffic jam. | `artist`, `organizator` |
| 2 | 10 | `organizator` | Organizatorul mută concertul cu două ore (autocarele și sarcinile se mută odată cu el) și anunță fanii. Se aplică doar dacă nu hotărâse deja un om. | The organiser moves the concert by two hours (the buses and tasks move with it) and tells the fans. Applies only if a person had not already decided. | Organizatorul mută concertul cu două ore, iar autocarele și sarcinile se mută odată cu el. | The organiser moves the concert by two hours, and the buses and tasks move with it. | `organizator`, `artist`, `echipa`, `client` |
| 3 | 20 | `echipa` | Transportul preia și termină: autocarele pleacă mai târziu. | Transport takes over and finishes: the buses leave later. | Transportul reprogramează autocarele pentru ora nouă și își termină sarcinile. | Transport reschedules the buses for the new time and finishes its tasks. | `echipa`, `organizator` |
| 4 | 28 | `client` | Patru fani aleg un beneficiu de compensare. | Four fans choose a compensation benefit. | Patru fani aleg un beneficiu de compensare pentru întârziere. | Four fans choose a compensation benefit for the delay. | `client`, `organizator` |
| 5 | 36 | `echipa` | Echipa tehnică și comunicarea termină. | The technical team and communications finish. | Echipa tehnică și comunicarea își termină sarcinile. | The technical team and communications finish their tasks. | `echipa`, `organizator` |
| 6 | 44 | `echipa` | Suportul termină. Anunțul e rezolvat. | Support finishes. The notice is resolved. | Suportul își termină sarcinile, iar anunțul artistului se rezolvă. | Support finishes its tasks, and the artist's notice is resolved. | `echipa`, `organizator`, `artist` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 2 | Organizatorul alege între patru variante: mută concertul cu cât a anunțat artistul, îl pune la alt interval, îl înlocuiește cu altă trupă sau îl anulează. Aici îl mută cu două ore și le oferă fanilor un beneficiu de compensare. | The organiser chooses between four options: move the concert by as much as the artist said, put it in another slot, replace it with another band or cancel it. Here they move it by two hours and offer the fans a compensation benefit. |
| 4 | Fiecare fan poate alege un beneficiu din partea festivalului, ca să fie compensat pentru ora nouă. | Each fan can choose a benefit from the festival, to make up for the new time. |

#### 4.4.3 Scenariul 3: „Lansare cu boți”

- Id: `lansare-cu-boti`. Titlu EN: Launch with bots.
- Rezumat RO: „Pornește o lansare. Oameni și boți inventați vin în valuri, coada îi admite, iar încercările suspecte sunt oprite cu motivul scris. La sfârșit lansarea se oprește.”
- Rezumat EN: A launch starts. Made-up people and bots arrive in waves, the queue admits them, and suspicious attempts are stopped with the reason written down. At the end the launch stops.
- Pași: 5. Panouri: 3.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `organizator` | organizator | Anti-fraudă | Anti-fraud | `/consola/anti-frauda` |
| `semnale` | organizator | Ce arde azi | What is burning today | `/consola/semnale` |
| `public` | public | Sala de așteptare | The waiting room | `/lansare` |

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `organizator` | Lansarea pornește: coada se deschide. | The launch starts: the queue opens. | Organizatorul pornește lansarea și coada se deschide. | The organiser starts the launch and the queue opens. | `organizator`, `public` |
| 2 | 6 | `public` | Primul val: 20 de oameni și 5 boți (inventați de noi). | First wave: 20 people and 5 bots (made up by us). | Primul val intră în coadă: douăzeci de oameni și cinci boți, toți inventați de noi. | The first wave joins the queue: twenty people and five bots, all made up by us. | `organizator`, `public` |
| 3 | 16 | `public` | Al doilea val: 15 oameni și 15 boți. | Second wave: 15 people and 15 bots. | Al doilea val aduce cincisprezece oameni și cincisprezece boți inventați. | The second wave brings fifteen people and fifteen made-up bots. | `organizator`, `public` |
| 4 | 26 | `public` | Al treilea val: 10 oameni și 25 de boți. | Third wave: 10 people and 25 bots. | Al treilea val aduce zece oameni și douăzeci și cinci de boți, iar încercările suspecte sunt oprite cu motivul scris. | The third wave brings ten people and twenty-five bots, and suspicious attempts are stopped with the reason written down. | `organizator`, `semnale`, `public` |
| 5 | 40 | `organizator` | Lansarea se oprește. | The launch stops. | Organizatorul oprește lansarea. | The organiser stops the launch. | `organizator`, `semnale`, `public` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 1 | Organizatorul alege câți oameni intră în magazin la fiecare tur al cozii. Aici alege zece. | The organiser chooses how many people enter the shop on each turn of the queue. Here they choose ten. |

#### 4.4.4 Scenariul 4: „Un clip explodează”

- Id: `un-clip-explodeaza`. Titlu EN: A clip takes off.
- Rezumat RO: „Clipul unui participant din afara Top 10 urcă la fiecare citire până îl depășește. Se vinde un bilet cu codul lui. Alt clip are un salt fals de vizualizări, fără aprecieri, și e oprit la verificare.”
- Rezumat EN: The clip of a participant outside the Top 10 climbs with every reading until it passes it. A ticket is sold with their code. Another clip has a fake jump in views, with no likes, and is held at review.
- Pași: 5. Panouri: 3.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `public` | public | Clasamentul campaniei | The campaign leaderboard | `/campanii/<id campanie, codificat pentru adresă>` cât timp există o campanie live; altfel `/consola/clipuri` |
| `organizator` | organizator | Clipuri | Clips | `/consola/clipuri` |
| `client` | client | Pagina participantului | The participant's page | fără campanie live `/consola/clipuri`; altfel `/campanii/<id>/participant/<id fan>` cu fanul memorat în rularea curentă (cheia `fan`), iar până atunci participantul de sub Top 10 (secțiunea 5.5, scenariul 4); dacă nu există niciun fan, `/campanii/<id>` |

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `organizator` | Prima citire: clipul unui participant aflat chiar sub Top 10 începe să urce. | First reading: the clip of a participant just below the Top 10 starts to climb. | Prima citire a vizualizărilor: clipul unui participant aflat chiar sub Top 10 începe să urce. | First reading of the views: the clip of a participant just below the Top 10 starts to climb. | `organizator`, `public`, `client` |
| 2 | 10 | `organizator` | A doua citire: urcă mai departe. | Second reading: it keeps climbing. | A doua citire: clipul urcă mai departe, iar aprecierile cresc odată cu vizualizările. | Second reading: the clip keeps climbing, and the likes grow with the views. | `organizator`, `public`, `client` |
| 3 | 20 | `organizator` | A treia citire: trece de locul 10 din Top. | Third reading: it passes 10th place in the Top. | A treia citire: participantul trece de locul 10 și intră în Top. | Third reading: the participant passes 10th place and enters the Top. | `organizator`, `public`, `client` |
| 4 | 28 | `client` | Se vinde un bilet cu codul personal al participantului. | A ticket is sold with the participant's personal code. | Un fan cumpără un bilet cu codul personal al participantului. | A fan buys a ticket with the participant's personal code. | `client`, `public` |
| 5 | 38 | `organizator` | Alt clip arată un salt fals: vizualizări multe, aprecieri deloc. Rămâne la verificare, în afara clasamentului. | Another clip shows a fake jump: lots of views, no likes at all. It stays at review, outside the leaderboard. | Alt clip are un salt fals de vizualizări, fără aprecieri, și rămâne la verificare, în afara clasamentului. | Another clip has a fake jump in views, with no likes, and stays at review, outside the leaderboard. | `organizator`, `public` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 5 | Organizatorul poate lăsa clipul în clasament sau îl poate scoate. Până hotărăște un om, clipul rămâne la verificare. | The organiser can leave the clip in the leaderboard or take it out. Until a person decides, the clip stays at review. |

#### 4.4.5 Scenariul 5: „Se schimbă o regulă”

- Id: `se-schimba-o-regula`. Titlu EN: A rule changes.
- Rezumat RO: „Două regulamente spun lucruri diferite despre taxa de check-in, așa că întrebările ajung la un om. Organizatorul aduce regulile la același număr, iar un val de fani primește răspunsul nou, cu sursa lui.”
- Rezumat EN: Two rulebooks say different things about the check-in fee, so the questions go to a person. The organiser brings the rules to the same value, and a wave of fans gets the new answer, with its source.
- Pași: 6. Panouri: 3.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `juridic` | organizator | Juridic | Legal | `/consola/juridic` |
| `suport` | organizator | Suport | Support | `/consola/suport` |
| `client` | client | Biletul unui fan | A fan's ticket | `/bilet/<cod>` al primului bilet după numărul din date; fără bilet `/bilete` |

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `client` | Un fan întreabă despre taxa de check-in: regulile se contrazic, deci cazul merge la un om. | A fan asks about the check-in fee: the rules contradict each other, so the case goes to a person. | Un fan întreabă despre taxa de check-in, dar regulile se contrazic, așa că întrebarea ajunge la un om. | A fan asks about the check-in fee, but the rules contradict each other, so the question reaches a person. | `client`, `suport` |
| 2 | 12 | `juridic` | Organizatorul aduce regula din regulamentul campaniei la valoarea din regulamentul festivalului. | The organiser brings the rule in the campaign rulebook to the value in the festival rulebook. | Organizatorul aduce regula din regulamentul campaniei la valoarea din regulamentul festivalului. | The organiser brings the rule in the campaign rulebook to the value in the festival rulebook. | `juridic`, `suport` |
| 3 | 22 | `client` | Primul val de fani întreabă și primește răspunsul nou, cu sursa. | The first wave of fans asks and gets the new answer, with the source. | Primul val de fani întreabă și primește răspunsul nou, cu sursa scrisă. | The first wave of fans asks and gets the new answer, with the source written out. | `client`, `suport` |
| 4 | 32 | `client` | Al doilea val. | The second wave. | Al doilea val de fani primește același răspuns. | The second wave of fans gets the same answer. | `suport` |
| 5 | 42 | `client` | Al treilea val. | The third wave. | Al treilea val de fani primește același răspuns. | The third wave of fans gets the same answer. | `suport` |
| 6 | 50 | `suport` | Organizatorul închide cazul deschis la început: regula e clară acum. | The organiser closes the case opened at the start: the rule is clear now. | Organizatorul închide cazul deschis la început, pentru că regula e clară acum. | The organiser closes the case opened at the start, because the rule is clear now. | `suport`, `juridic` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 2 | Când două regulamente spun lucruri diferite, organizatorul alege ce valoare rămâne. Aici păstrează valoarea din regulamentul festivalului. | When two rulebooks say different things, the organiser chooses which value stays. Here they keep the value from the festival rulebook. |

#### 4.4.6 Scenariul 6: „Autocarul se umple”

- Id: `autocarul-se-umple`. Titlu EN: The bus fills up.
- Rezumat RO: „Opt fani din Timișoara primesc oferta de autocar. Unul după altul o acceptă, până când locurile se termină, iar oferta dispare pentru cei care mai vin.”
- Rezumat EN: Eight fans in Timișoara get the bus offer. One after another they accept, until the seats run out, and the offer disappears for those who arrive later.
- Pași: 9. Panouri: 3.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `organizator` | organizator | Recomandări | Recommendations | `/consola/recomandari` |
| `client` | client | Fanul din Timișoara | The fan from Timișoara | `/bilet/<cod>` al fanului din Timișoara care tocmai a acționat: dintre cei opt fani inventați din Timișoara se ia cel cu indexul egal cu numărul de pași făcuți minus 2, mărginit între 0 și numărul de fani minus 1; înainte să existe fanii, `/bilete` |
| `semnale` | organizator | Ce arde azi | What is burning today | `/consola/semnale` |

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `organizator` | Organizatorul urcă prioritatea transportului, iar opt cumpărători inventați din Timișoara își iau bilet. | The organiser raises the priority of transport, and eight made-up buyers from Timișoara get a ticket. | Organizatorul urcă prioritatea transportului, iar opt cumpărători inventați din Timișoara își iau bilet. | The organiser raises the priority of transport, and eight made-up buyers from Timișoara get a ticket. | `organizator`, `client`, `semnale` |
| 2 | 6 | `client` | Fanul 1 din Timișoara acceptă autocarul. | Fan 1 from Timișoara accepts the bus. | Fanul 1 din Timișoara acceptă oferta de autocar. | Fan 1 from Timișoara accepts the bus offer. | `client`, `organizator`, `semnale` |
| 3 | 12 | `client` | Fanul 2 din Timișoara acceptă autocarul. | Fan 2 from Timișoara accepts the bus. | Fanul 2 din Timișoara acceptă oferta de autocar. | Fan 2 from Timișoara accepts the bus offer. | `client`, `organizator`, `semnale` |
| 4 | 18 | `client` | Fanul 3 din Timișoara acceptă autocarul. | Fan 3 from Timișoara accepts the bus. | Fanul 3 din Timișoara acceptă oferta de autocar. | Fan 3 from Timișoara accepts the bus offer. | `client`, `organizator`, `semnale` |
| 5 | 24 | `client` | Fanul 4 din Timișoara acceptă autocarul. | Fan 4 from Timișoara accepts the bus. | Fanul 4 din Timișoara acceptă oferta de autocar. | Fan 4 from Timișoara accepts the bus offer. | `client`, `organizator`, `semnale` |
| 6 | 30 | `client` | Fanul 5 din Timișoara acceptă autocarul. | Fan 5 from Timișoara accepts the bus. | Fanul 5 din Timișoara acceptă oferta de autocar. | Fan 5 from Timișoara accepts the bus offer. | `client`, `organizator`, `semnale` |
| 7 | 36 | `client` | Fanul 6 din Timișoara acceptă autocarul. | Fan 6 from Timișoara accepts the bus. | Fanul 6 din Timișoara acceptă oferta de autocar. | Fan 6 from Timișoara accepts the bus offer. | `client`, `organizator`, `semnale` |
| 8 | 42 | `client` | Fanul 7 din Timișoara deschide biletul: dacă autocarul s-a umplut, oferta nu mai apare. | Fan 7 from Timișoara opens the ticket: if the bus has filled up, the offer no longer appears. | Fanul 7 din Timișoara deschide biletul, dar autocarul s-a umplut și oferta nu mai apare. | Fan 7 from Timișoara opens the ticket, but the bus has filled up and the offer no longer appears. | `client`, `organizator`, `semnale` |
| 9 | 48 | `client` | Fanul 8 din Timișoara deschide biletul: dacă autocarul s-a umplut, oferta nu mai apare. | Fan 8 from Timișoara opens the ticket: if the bus has filled up, the offer no longer appears. | Fanul 8 din Timișoara deschide biletul, dar autocarul s-a umplut și oferta nu mai apare. | Fan 8 from Timișoara opens the ticket, but the bus has filled up and the offer no longer appears. | `client`, `organizator`, `semnale` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 1 | Organizatorul alege cât de important e transportul printre lipsurile festivalului. Aici îl pune la cea mai mare valoare, ca fanii din Timișoara să primească oferta de autocar. | The organiser chooses how important transport is among the festival's gaps. Here they set it to the highest value, so the fans from Timișoara get the bus offer. |
| 2 | Fiecare fan alege dacă acceptă oferta de autocar sau o lasă. Când locurile se termină, oferta nu mai apare nimănui. | Each fan chooses whether to accept the bus offer or leave it. When the seats run out, the offer no longer appears for anyone. |

#### 4.4.7 Scenariul 7: „Val de întrebări”

- Id: `val-de-intrebari`. Titlu EN: A wave of questions.
- Rezumat RO: „Treizeci de întrebări despre același subiect într-un minut. Semnalele din „Ce arde azi” cresc, apoi răspunsul organizatorului închide cazurile.”
- Rezumat EN: Thirty questions on the same subject within a minute. The signals in “What is burning today” rise, then the organiser's answer closes the cases.
- Pași: 8. Panouri: 3.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `suport` | organizator | Suport | Support | `/consola/suport` |
| `semnale` | organizator | Ce arde azi | What is burning today | `/consola/semnale` |
| `client` | client | Biletul unui fan | A fan's ticket | `/bilet/<cod>` al primului bilet după numărul din date; fără bilet `/bilete` |

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `client` | Apar douăzeci și cinci de cumpărători inventați cu bilet. | Twenty-five made-up buyers with a ticket appear. | Apar douăzeci și cinci de cumpărători inventați, fiecare cu bilet. | Twenty-five made-up buyers appear, each with a ticket. | niciun panou |
| 2 | 5 | `client` | Valul 1: cinci fani întreabă despre anularea unui concert. | Wave 1: five fans ask about a concert being cancelled. | Valul 1: cinci fani întreabă ce se întâmplă dacă se anulează un concert. | Wave 1: five fans ask what happens if a concert is cancelled. | `client`, `suport`, `semnale` |
| 3 | 15 | `client` | Valul 2: cinci fani întreabă despre anularea unui concert. | Wave 2: five fans ask about a concert being cancelled. | Valul 2: cinci fani întreabă ce se întâmplă dacă se anulează un concert. | Wave 2: five fans ask what happens if a concert is cancelled. | `suport`, `semnale` |
| 4 | 25 | `client` | Valul 3: cinci fani întreabă despre anularea unui concert. | Wave 3: five fans ask about a concert being cancelled. | Valul 3: cinci fani întreabă ce se întâmplă dacă se anulează un concert. | Wave 3: five fans ask what happens if a concert is cancelled. | `suport`, `semnale` |
| 5 | 35 | `client` | Valul 4: cinci fani întreabă despre anularea unui concert. | Wave 4: five fans ask about a concert being cancelled. | Valul 4: cinci fani întreabă ce se întâmplă dacă se anulează un concert. | Wave 4: five fans ask what happens if a concert is cancelled. | `suport`, `semnale` |
| 6 | 45 | `client` | Valul 5: cinci fani întreabă despre anularea unui concert. | Wave 5: five fans ask about a concert being cancelled. | Valul 5: cinci fani întreabă ce se întâmplă dacă se anulează un concert. | Wave 5: five fans ask what happens if a concert is cancelled. | `suport`, `semnale` |
| 7 | 55 | `client` | Valul 6: cinci fani întreabă despre anularea unui concert. | Wave 6: five fans ask about a concert being cancelled. | Valul 6: cinci fani întreabă ce se întâmplă dacă se anulează un concert. | Wave 6: five fans ask what happens if a concert is cancelled. | `suport`, `semnale` |
| 8 | 75 | `suport` | Organizatorul răspunde pe pagina de suport și închide cazurile. | The organiser answers on the support page and closes the cases. | Organizatorul răspunde pe pagina de suport și închide cazurile deschise. | The organiser answers on the support page and closes the open cases. | `suport`, `semnale` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 8 | Pentru fiecare caz deschis, organizatorul poate răspunde fanului sau poate închide cazul. Aici le închide pe toate. | For each open case, the organiser can answer the fan or close the case. Here they close them all. |

#### 4.4.8 Scenariul 8: „Procedura: Headliner întârziat”

- Id: `procedura-headliner-intarziat`. Titlu EN: Procedure: Headliner late.
- Rezumat RO: „Procedura din organigramă pentru „Headliner întârziat”: artist liaison observă, manager backstage acționează primul, booking, Stage Manager, Event Control, comunicare sunt informați, iar decizia se scrie în registru.”
- Rezumat EN: The procedure from the org chart for “Headliner întârziat”: the artist liaison notices, the backstage manager acts first, booking, the Stage Manager, Event Control and communications are informed, and the decision is written in the log.
- Pași: 5. Panouri: 3.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `organizator` | organizator | Harta, la punctul de lucru | The map, at the work point | `/control?punct=scena-1` |
| `decizii` | organizator | Registrul deciziilor | The decision log | `/consola/decizii?punct=scena-1` |
| `semnale` | organizator | Ce arde azi | What is burning today | `/consola/semnale` |

Pașii acestui scenariu se construiesc după șablonul procedurilor (secțiunea 4.5); textele de mai jos sunt cele rezultate.

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `organizator` | Un post observă situația. | A post notices the situation. | Postul „Artist liaison” observă situația: headliner întârziat. | The post “Artist liaison” notices the situation: headliner late. | `organizator`, `semnale` |
| 2 | 6 | `organizator` | Primul responsabil acționează și scrie propunerea. | The first responder acts and writes the proposal. | Postul „Manager backstage” preia situația și scrie propunerea de decizie, cu variantele procedurii. | The post “Manager backstage” takes over the situation and writes the decision proposal, with the procedure's options. | `organizator`, `decizii` |
| 3 | 12 | `organizator` | Posturile de coordonare sunt informate. | The coordination posts are informed. | Sunt informați booking, Stage Manager, Event Control, comunicare, înainte să hotărască cineva. | Booking, the Stage Manager, Event Control and communications are informed before anyone decides. | `organizator`, `decizii` |
| 4 | 20 | `organizator` | Deciderul hotărăște. | The decider decides. | Postul „Director artistic” hotărăște, în limitele mandatului lui, și spune de ce. | The post “Director artistic” decides, within its mandate, and says why. | `organizator`, `decizii`, `semnale` |
| 5 | 28 | `organizator` | Decizia e scrisă în registru. | The decision is written in the log. | Registrul păstrează ce cere procedura: orar confirmat, acord agent, versiune publicată. | The log keeps what the procedure asks for: confirmed schedule, agent agreement, published version. | `organizator`, `decizii`, `semnale` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 4 | Deciderul alege între: „Mută concertul și anunță publicul” sau „Scurtează setul și păstrează ora de final” sau „Păstrează programul și așteaptă confirmarea”. Aici alege „Mută concertul și anunță publicul”. | The decider chooses between: “Mută concertul și anunță publicul” (move the concert and tell the public), “Scurtează setul și păstrează ora de final” (shorten the set and keep the end time) or “Păstrează programul și așteaptă confirmarea” (keep the schedule and wait for confirmation). Here they choose “Mută concertul și anunță publicul”. |

#### 4.4.9 Scenariul 9: „Procedura: Poarta pierde conexiunea”

- Id: `procedura-poarta-pierde-conexiunea`. Titlu EN: Procedure: The gate loses its connection.
- Rezumat RO: „Procedura din organigramă pentru „Poarta pierde conexiunea”: operator scanner observă, șef poartă acționează primul, iT, ticketing, crowd management, Event Control sunt informați, iar decizia se scrie în registru.”
- Rezumat EN: The procedure from the org chart for “Poarta pierde conexiunea”: the scanner operator notices, the gate chief acts first, IT, ticketing, crowd management and Event Control are informed, and the decision is written in the log.
- Pași: 5. Panouri: 3.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `organizator` | organizator | Harta, la punctul de lucru | The map, at the work point | `/control?punct=poarta-2` |
| `decizii` | organizator | Registrul deciziilor | The decision log | `/consola/decizii?punct=poarta-2` |
| `semnale` | organizator | Ce arde azi | What is burning today | `/consola/semnale` |

Pașii acestui scenariu se construiesc după șablonul procedurilor (secțiunea 4.5); textele de mai jos sunt cele rezultate.

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `organizator` | Un post observă situația. | A post notices the situation. | Postul „Operator scanner” observă situația: poarta pierde conexiunea. | The post “Operator scanner” notices the situation: the gate loses its connection. | `organizator`, `semnale` |
| 2 | 6 | `organizator` | Primul responsabil acționează și scrie propunerea. | The first responder acts and writes the proposal. | Postul „Șef poartă” preia situația și scrie propunerea de decizie, cu variantele procedurii. | The post “Șef poartă” takes over the situation and writes the decision proposal, with the procedure's options. | `organizator`, `decizii` |
| 3 | 12 | `organizator` | Posturile de coordonare sunt informate. | The coordination posts are informed. | Sunt informați iT, ticketing, crowd management, Event Control, înainte să hotărască cineva. | IT, ticketing, crowd management and Event Control are informed before anyone decides. | `organizator`, `decizii` |
| 4 | 20 | `organizator` | Deciderul hotărăște. | The decider decides. | Postul „Gate Operations Manager” hotărăște, în limitele mandatului lui, și spune de ce. | The post “Gate Operations Manager” decides, within its mandate, and says why. | `organizator`, `decizii`, `semnale` |
| 5 | 28 | `organizator` | Decizia e scrisă în registru. | The decision is written in the log. | Registrul păstrează ce cere procedura: interval, porți afectate, validări de reconciliat. | The log keeps what the procedure asks for: the interval, the affected gates, the validations to reconcile. | `organizator`, `decizii`, `semnale` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 4 | Deciderul alege între: „Treci la alternativa din plan, scanare locală” sau „Redirecționează publicul către alte porți”. Aici alege „Treci la alternativa din plan, scanare locală”. | The decider chooses between: “Treci la alternativa din plan, scanare locală” (switch to the plan's alternative, local scanning) or “Redirecționează publicul către alte porți” (redirect the public to other gates). Here they choose “Treci la alternativa din plan, scanare locală”. |

#### 4.4.10 Scenariul 10: „Procedura: Întrerupere de spectacol”

- Id: `procedura-intrerupere-de-spectacol`. Titlu EN: Procedure: Show interruption.
- Rezumat RO: „Procedura din organigramă pentru „Întrerupere de spectacol”: orice membru al echipei observă, event Control și Stage Manager prin canalul convenit acționează primul, siguranță, producție, artist, comunicare sunt informați, iar decizia se scrie în registru.”
- Rezumat EN: The procedure from the org chart for “Întrerupere de spectacol”: any team member notices, Event Control and the Stage Manager act first through the agreed channel, safety, production, the artist and communications are informed, and the decision is written in the log.
- Pași: 5. Panouri: 3.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `organizator` | organizator | Harta, la punctul de lucru | The map, at the work point | `/control?punct=scena-3` |
| `decizii` | organizator | Registrul deciziilor | The decision log | `/consola/decizii?punct=scena-3` |
| `semnale` | organizator | Ce arde azi | What is burning today | `/consola/semnale` |

Pașii acestui scenariu se construiesc după șablonul procedurilor (secțiunea 4.5); textele de mai jos sunt cele rezultate.

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `organizator` | Un post observă situația. | A post notices the situation. | Postul „Operator cue sheets” observă situația: întrerupere de spectacol. | The post “Operator cue sheets” notices the situation: show interruption. | `organizator`, `semnale` |
| 2 | 6 | `organizator` | Primul responsabil acționează și scrie propunerea. | The first responder acts and writes the proposal. | Postul „Stage Manager” preia situația și scrie propunerea de decizie, cu variantele procedurii. | The post “Stage Manager” takes over the situation and writes the decision proposal, with the procedure's options. | `organizator`, `decizii` |
| 3 | 12 | `organizator` | Posturile de coordonare sunt informate. | The coordination posts are informed. | Sunt informați siguranță, producție, artist, comunicare, înainte să hotărască cineva. | Safety, production, the artist and communications are informed before anyone decides. | `organizator`, `decizii` |
| 4 | 20 | `organizator` | Deciderul hotărăște. | The decider decides. | Postul „Director siguranță” hotărăște, în limitele mandatului lui, și spune de ce. | The post “Director siguranță” decides, within its mandate, and says why. | `organizator`, `decizii`, `semnale` |
| 5 | 28 | `organizator` | Decizia e scrisă în registru. | The decision is written in the log. | Registrul păstrează ce cere procedura: ora, decident, confirmări și condiții de reluare. | The log keeps what the procedure asks for: the time, the decider, confirmations and conditions for resuming. | `organizator`, `decizii`, `semnale` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 4 | Deciderul alege între: „Oprește spectacolul acum” sau „Pauză scurtă, cu publicul anunțat”. Aici alege „Pauză scurtă, cu publicul anunțat”. | The decider chooses between: “Oprește spectacolul acum” (stop the show now) or “Pauză scurtă, cu publicul anunțat” (short pause, with the public informed). Here they choose “Pauză scurtă, cu publicul anunțat”. |

#### 4.4.11 Scenariul 11: „Procedura: Solicitare medicală”

- Id: `procedura-solicitare-medicala`. Titlu EN: Procedure: Medical request.
- Rezumat RO: „Procedura din organigramă pentru „Solicitare medicală”: participant sau membru al personalului observă, dispecer medical conform circuitului local acționează primul, coordonator medical; Event Control pentru acces și resurse sunt informați, iar decizia se scrie în registru.”
- Rezumat EN: The procedure from the org chart for “Solicitare medicală”: an attendee or staff member notices, the medical dispatcher acts first according to the local circuit, the medical coordinator and Event Control (for access and resources) are informed, and the decision is written in the log.
- Pași: 5. Panouri: 3.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `organizator` | organizator | Harta, la punctul de lucru | The map, at the work point | `/control?punct=sector-2` |
| `decizii` | organizator | Registrul deciziilor | The decision log | `/consola/decizii?punct=sector-2` |
| `semnale` | organizator | Ce arde azi | What is burning today | `/consola/semnale` |

Pașii acestui scenariu se construiesc după șablonul procedurilor (secțiunea 4.5); textele de mai jos sunt cele rezultate.

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `organizator` | Un post observă situația. | A post notices the situation. | Postul „Agent curățenie teren” observă situația: solicitare medicală. | The post “Agent curățenie teren” notices the situation: medical request. | `organizator`, `semnale` |
| 2 | 6 | `organizator` | Primul responsabil acționează și scrie propunerea. | The first responder acts and writes the proposal. | Postul „Dispecer medical” preia situația și scrie propunerea de decizie, cu variantele procedurii. | The post “Dispecer medical” takes over the situation and writes the decision proposal, with the procedure's options. | `organizator`, `decizii` |
| 3 | 12 | `organizator` | Posturile de coordonare sunt informate. | The coordination posts are informed. | Sunt informați coordonator medical; Event Control pentru acces și resurse, înainte să hotărască cineva. | The medical coordinator and Event Control (for access and resources) are informed before anyone decides. | `organizator`, `decizii` |
| 4 | 20 | `organizator` | Deciderul hotărăște. | The decider decides. | Postul „Director medical” hotărăște, în limitele mandatului lui, și spune de ce. | The post “Director medical” decides, within its mandate, and says why. | `organizator`, `decizii`, `semnale` |
| 5 | 28 | `organizator` | Decizia e scrisă în registru. | The decision is written in the log. | Registrul păstrează ce cere procedura: evidență clinică separată; impact operațional minimal în jurnal. | The log keeps what the procedure asks for: a separate clinical record, minimal operational impact in the journal. | `organizator`, `decizii`, `semnale` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 4 | Deciderul alege între: „Trimite echipa medicală mobilă” sau „Îndrumă persoana spre postul medical”. Aici alege „Trimite echipa medicală mobilă”. | The decider chooses between: “Trimite echipa medicală mobilă” (send the mobile medical team) or “Îndrumă persoana spre postul medical” (direct the person to the medical post). Here they choose “Trimite echipa medicală mobilă”. |

#### 4.4.12 Scenariul 12: „Procedura: Grup sanitar indisponibil”

- Id: `procedura-grup-sanitar-indisponibil`. Titlu EN: Procedure: Restroom block unavailable.
- Rezumat RO: „Procedura din organigramă pentru „Grup sanitar indisponibil”: agent igienizare observă, șef bloc sanitar acționează primul, service sanitar, manager zonă, Guest Services sunt informați, iar decizia se scrie în registru.”
- Rezumat EN: The procedure from the org chart for “Grup sanitar indisponibil”: the sanitation agent notices, the restroom block chief acts first, sanitary service, the zone manager and Guest Services are informed, and the decision is written in the log.
- Pași: 5. Panouri: 3.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `organizator` | organizator | Harta, la punctul de lucru | The map, at the work point | `/control?punct=bloc-sanitar-5` |
| `decizii` | organizator | Registrul deciziilor | The decision log | `/consola/decizii?punct=bloc-sanitar-5` |
| `semnale` | organizator | Ce arde azi | What is burning today | `/consola/semnale` |

Pașii acestui scenariu se construiesc după șablonul procedurilor (secțiunea 4.5); textele de mai jos sunt cele rezultate.

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `organizator` | Un post observă situația. | A post notices the situation. | Postul „Agent igienizare” observă situația: grup sanitar indisponibil. | The post “Agent igienizare” notices the situation: restroom block unavailable. | `organizator`, `semnale` |
| 2 | 6 | `organizator` | Primul responsabil acționează și scrie propunerea. | The first responder acts and writes the proposal. | Postul „Șef bloc sanitar” preia situația și scrie propunerea de decizie, cu variantele procedurii. | The post “Șef bloc sanitar” takes over the situation and writes the decision proposal, with the procedure's options. | `organizator`, `decizii` |
| 3 | 12 | `organizator` | Posturile de coordonare sunt informate. | The coordination posts are informed. | Sunt informați service sanitar, manager zonă, Guest Services, înainte să hotărască cineva. | Sanitary service, the zone manager and Guest Services are informed before anyone decides. | `organizator`, `decizii` |
| 4 | 20 | `organizator` | Deciderul hotărăște. | The decider decides. | Postul „Manager facilități sanitare” hotărăște, în limitele mandatului lui, și spune de ce. | The post “Manager facilități sanitare” decides, within its mandate, and says why. | `organizator`, `decizii`, `semnale` |
| 5 | 28 | `organizator` | Decizia e scrisă în registru. | The decision is written in the log. | Registrul păstrează ce cere procedura: bloc afectat, alternativă accesibilă, ora redeschiderii. | The log keeps what the procedure asks for: the affected block, an accessible alternative, the reopening time. | `organizator`, `decizii`, `semnale` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 4 | Deciderul alege între: „Cheamă service-ul sanitar și indică blocul vecin” sau „Închide blocul până la remediere”. Aici alege „Cheamă service-ul sanitar și indică blocul vecin”. | The decider chooses between: “Cheamă service-ul sanitar și indică blocul vecin” (call the sanitary service and point to the next block) or “Închide blocul până la remediere” (close the block until it is fixed). Here they choose “Cheamă service-ul sanitar și indică blocul vecin”. |

#### 4.4.13 Scenariul 13: „Procedura: Sponsor solicită livrabil suplimentar”

- Id: `procedura-sponsor-solicita-livrabil-suplimentar`. Titlu EN: Procedure: Sponsor asks for an extra deliverable.
- Rezumat RO: „Procedura din organigramă pentru „Sponsor solicită livrabil suplimentar”: brand account manager observă, account Director acționează primul, producție activări, juridic, controlling sunt informați, iar decizia se scrie în registru.”
- Rezumat EN: The procedure from the org chart for “Sponsor solicită livrabil suplimentar”: the brand account manager notices, the Account Director acts first, activation production, legal and controlling are informed, and the decision is written in the log.
- Pași: 5. Panouri: 3.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `organizator` | organizator | Harta, la punctul de lucru | The map, at the work point | `/control?punct=central` |
| `decizii` | organizator | Registrul deciziilor | The decision log | `/consola/decizii?punct=central` |
| `semnale` | organizator | Ce arde azi | What is burning today | `/consola/semnale` |

Pașii acestui scenariu se construiesc după șablonul procedurilor (secțiunea 4.5); textele de mai jos sunt cele rezultate.

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `organizator` | Un post observă situația. | A post notices the situation. | Postul „Brand account manager” observă situația: sponsor solicită livrabil suplimentar. | The post “Brand account manager” notices the situation: sponsor asks for an extra deliverable. | `organizator`, `semnale` |
| 2 | 6 | `organizator` | Primul responsabil acționează și scrie propunerea. | The first responder acts and writes the proposal. | Postul „Account Director” preia situația și scrie propunerea de decizie, cu variantele procedurii. | The post “Account Director” takes over the situation and writes the decision proposal, with the procedure's options. | `organizator`, `decizii` |
| 3 | 12 | `organizator` | Posturile de coordonare sunt informate. | The coordination posts are informed. | Sunt informați producție activări, juridic, controlling, înainte să hotărască cineva. | Activation production, legal and controlling are informed before anyone decides. | `organizator`, `decizii` |
| 4 | 20 | `organizator` | Deciderul hotărăște. | The decider decides. | Postul „Director comercial” hotărăște, în limitele mandatului lui, și spune de ce. | The post “Director comercial” decides, within its mandate, and says why. | `organizator`, `decizii`, `semnale` |
| 5 | 28 | `organizator` | Decizia e scrisă în registru. | The decision is written in the log. | Registrul păstrează ce cere procedura: cost, aprobare, anexă și termen. | The log keeps what the procedure asks for: cost, approval, annex and deadline. | `organizator`, `decizii`, `semnale` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 4 | Deciderul alege între: „Acceptă livrabilul, cu anexă la contract” sau „Refuză livrabilul suplimentar”. Aici alege „Acceptă livrabilul, cu anexă la contract”. | The decider chooses between: “Acceptă livrabilul, cu anexă la contract” (accept the deliverable, with a contract annex) or “Refuză livrabilul suplimentar” (refuse the extra deliverable). Here they choose “Acceptă livrabilul, cu anexă la contract”. |

#### 4.4.14 Scenariul 14: „Procedura: Factură contestată”

- Id: `procedura-factura-contestata`. Titlu EN: Procedure: Disputed invoice.
- Rezumat RO: „Procedura din organigramă pentru „Factură contestată”: contabil furnizori observă, șef contabilitate furnizori acționează primul, achiziții, recepții, contract owner sunt informați, iar decizia se scrie în registru.”
- Rezumat EN: The procedure from the org chart for “Factură contestată”: the accounts payable accountant notices, the head of accounts payable acts first, procurement, goods receipt and the contract owner are informed, and the decision is written in the log.
- Pași: 5. Panouri: 3.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `organizator` | organizator | Harta, la punctul de lucru | The map, at the work point | `/control?punct=central` |
| `decizii` | organizator | Registrul deciziilor | The decision log | `/consola/decizii?punct=central` |
| `semnale` | organizator | Ce arde azi | What is burning today | `/consola/semnale` |

Pașii acestui scenariu se construiesc după șablonul procedurilor (secțiunea 4.5); textele de mai jos sunt cele rezultate.

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `organizator` | Un post observă situația. | A post notices the situation. | Postul „Contabil furnizori” observă situația: factură contestată. | The post “Contabil furnizori” notices the situation: disputed invoice. | `organizator`, `semnale` |
| 2 | 6 | `organizator` | Primul responsabil acționează și scrie propunerea. | The first responder acts and writes the proposal. | Postul „Șef contabilitate furnizori” preia situația și scrie propunerea de decizie, cu variantele procedurii. | The post “Șef contabilitate furnizori” takes over the situation and writes the decision proposal, with the procedure's options. | `organizator`, `decizii` |
| 3 | 12 | `organizator` | Posturile de coordonare sunt informate. | The coordination posts are informed. | Sunt informați achiziții, recepții, contract owner, înainte să hotărască cineva. | Procurement, goods receipt and the contract owner are informed before anyone decides. | `organizator`, `decizii` |
| 4 | 20 | `organizator` | Deciderul hotărăște. | The decider decides. | Postul „Director financiar” hotărăște, în limitele mandatului lui, și spune de ce. | The post “Director financiar” decides, within its mandate, and says why. | `organizator`, `decizii`, `semnale` |
| 5 | 28 | `organizator` | Decizia e scrisă în registru. | The decision is written in the log. | Registrul păstrează ce cere procedura: comandă, dovadă recepție, diferență, soluție. | The log keeps what the procedure asks for: the order, proof of receipt, the difference, the solution. | `organizator`, `decizii`, `semnale` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 4 | Deciderul alege între: „Plătește partea necontestată” sau „Oprește plata până se confirmă recepția”. Aici alege „Oprește plata până se confirmă recepția”. | The decider chooses between: “Plătește partea necontestată” (pay the undisputed part) or “Oprește plata până se confirmă recepția” (hold the payment until receipt is confirmed). Here they choose “Oprește plata până se confirmă recepția”. |

#### 4.4.15 Scenariul 15: „Procedura: Incident cu date personale”

- Id: `procedura-incident-cu-date-personale`. Titlu EN: Procedure: Personal data incident.
- Rezumat RO: „Procedura din organigramă pentru „Incident cu date personale”: agent suport sau analist securitate observă, responsabil securitate IT și manager confidențialitate acționează primul, juridic, furnizor implicat, conducere sunt informați, iar decizia se scrie în registru.”
- Rezumat EN: The procedure from the org chart for “Incident cu date personale”: a support agent or security analyst notices, the IT security officer and the privacy manager act first, legal, the vendor involved and management are informed, and the decision is written in the log.
- Pași: 5. Panouri: 3.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `organizator` | organizator | Harta, la punctul de lucru | The map, at the work point | `/control?punct=central` |
| `decizii` | organizator | Registrul deciziilor | The decision log | `/consola/decizii?punct=central` |
| `semnale` | organizator | Ce arde azi | What is burning today | `/consola/semnale` |

Pașii acestui scenariu se construiesc după șablonul procedurilor (secțiunea 4.5); textele de mai jos sunt cele rezultate.

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `organizator` | Un post observă situația. | A post notices the situation. | Postul „Analist securitate” observă situația: incident cu date personale. | The post “Analist securitate” notices the situation: personal data incident. | `organizator`, `semnale` |
| 2 | 6 | `organizator` | Primul responsabil acționează și scrie propunerea. | The first responder acts and writes the proposal. | Postul „Responsabil securitate IT” preia situația și scrie propunerea de decizie, cu variantele procedurii. | The post “Responsabil securitate IT” takes over the situation and writes the decision proposal, with the procedure's options. | `organizator`, `decizii` |
| 3 | 12 | `organizator` | Posturile de coordonare sunt informate. | The coordination posts are informed. | Sunt informați juridic, furnizor implicat, conducere, înainte să hotărască cineva. | Legal, the vendor involved and management are informed before anyone decides. | `organizator`, `decizii` |
| 4 | 20 | `organizator` | Deciderul hotărăște. | The decider decides. | Postul „Manager confidențialitate” hotărăște, în limitele mandatului lui, și spune de ce. | The post “Manager confidențialitate” decides, within its mandate, and says why. | `organizator`, `decizii`, `semnale` |
| 5 | 28 | `organizator` | Decizia e scrisă în registru. | The decision is written in the log. | Registrul păstrează ce cere procedura: cronologie, sisteme afectate, acces restrâns la dosar. | The log keeps what the procedure asks for: timeline, affected systems, restricted access to the file. | `organizator`, `decizii`, `semnale` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 4 | Deciderul alege între: „Aplică procedura de incident și restrânge accesul” sau „Monitorizează și revino cu o evaluare”. Aici alege „Aplică procedura de incident și restrânge accesul”. | The decider chooses between: “Aplică procedura de incident și restrânge accesul” (apply the incident procedure and restrict access) or “Monitorizează și revino cu o evaluare” (monitor and come back with an assessment). Here they choose “Aplică procedura de incident și restrânge accesul”. |

#### 4.4.16 Scenariul 16: „Sectorul din fața scenei mari se aglomerează”

- Id: `sectorul-din-fata-scenei-se-aglomereaza`. Titlu EN: The sector in front of the main stage gets crowded.
- Rezumat RO: „Mulțimea se strânge în sectorul din fața scenei mari. Event Control vede problema, arată cine trebuie să vorbească cu cine și propune acțiuni. Dacă nu hotărăște nimeni, după o pauză se trimite crowd management în sector, iar umplerea scade în câteva minute.”
- Rezumat EN: The crowd gathers in the sector in front of the main stage. Event Control sees the problem, shows who must talk to whom and proposes actions. If nobody decides, after a pause crowd management is sent to the sector, and the fill level drops within a few minutes.
- Pași: 5. Panouri: 3.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `control` | organizator | Event Control | Event Control | `/control` |
| `crowd` | organizator | Event Control, crowd management | Event Control, crowd management | `/control?ca=<id postului „Crowd Safety Manager”>`; dacă postul nu există, `F47` |
| `public` | public | Programul public | The public programme | `/program` |

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `control` | Mulțimea se strânge în sectorul din fața scenei mari. | The crowd gathers in the sector in front of the main stage. | Un șuvoi de oameni urcă umplerea sectorului din fața scenei mari spre prag. Numerele sunt simulate. | A stream of people pushes the fill level of the sector in front of the main stage towards the threshold. The numbers are simulated. | `control`, `crowd` |
| 2 | 10 | `control` | Event Control vede problema și lanțul ei. | Event Control sees the problem and its chain. | Problema apare în coloana „Ce cere atenție”, cu cine a observat, cine răspunde, cu cine se coordonează și cine hotărăște. Departamentul crowd management o vede și el. | The problem appears in the “What needs attention” column, with who noticed it, who answers, who it is coordinated with and who decides. The crowd management department sees it too. | `control`, `crowd` |
| 3 | 24 | `crowd` | Se trimite crowd management în sector. Se aplică doar dacă nu hotărâse deja un om. | Crowd management is sent to the sector. Applies only if a person had not already decided. | Cine hotărăște alege „Trimite echipa”: oamenii cei mai apropiați de la crowd management pleacă spre sector, iar decizia se scrie în registru. | Whoever decides picks “Send the team”: the nearest crowd management people head for the sector, and the decision is written in the log. | `control`, `crowd` |
| 4 | 48 | `control` | Echipa ajunge în sector. | The team reaches the sector. | Capsulele oamenilor trimiși ajung la sector, iar problema trece la „Zona se degajează”. | The capsules of the people sent reach the sector, and the problem moves to “Zone clearing”. | `control`, `crowd` |
| 5 | 75 | `control` | Umplerea scade și problema pleacă din listă. | The fill level drops and the problem leaves the list. | După câteva minute de timp simulat umplerea coboară sub prag, iar cardul iese din listă. Decizia rămâne în cronologie. | After a few minutes of simulated time the fill level falls below the threshold and the card leaves the list. The decision stays in the timeline. | `control`, `crowd`, `public` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 3 | Cel care hotărăște alege între: trimite echipa, anunț pe ecrane și de la scenă, volum redus la scena cea mai apropiată sau o trecere deschisă. Aici alege trimiterea echipei. | Whoever decides chooses between: send the team, an announcement on screens and from the stage, reduced volume at the nearest stage or an open passage. Here they choose to send the team. |

#### 4.4.17 Scenariul 17: „De la scanare la clip aprobat”

- Id: `de-la-scanare-la-clip-aprobat`. Titlu EN: From scan to approved clip.
- Rezumat RO: „Un artist dă acordul și trimite trei imagini, organizatorul aprobă scanarea, modelul de demo se pregătește (simulat), echipa de conținut, care vede doar numele, face o machetă de clip, șeful Social Media o aprobă și programează publicarea (simulat). Nimic nu pleacă din aplicație.”
- Rezumat EN: An artist gives consent and sends three images, the organiser approves the scan, the demo model gets ready (simulated), the content team, who see only the name, make a clip mock-up, and the Social Media lead approves it and schedules publishing (simulated). Nothing leaves the app.
- Pași: 9. Panouri: 4.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `artist` | artist | Pagina artistului | The artist's page | `/artist/<slug al actului al doilea din program>` (dacă programul are un singur act, al primului) |
| `organizator` | organizator | Studio, organizatorul | Studio, the organiser | `/consola/studio` |
| `creatori` | organizator | Studio, echipa de conținut | Studio, the content team | `/consola/studio?ca=<id postului de creator ales>` |
| `social` | organizator | Studio, șeful Social Media | Studio, the Social Media lead | `/consola/studio?ca=<id postului care aprobă (șeful Social Media)>` |

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `artist` | Artistul citește textul și dă acordul. | The artist reads the text and gives consent. | Acordul e un pas separat, cu înregistrarea lui: scopul, textul exact de pe ecran, versiunea și data. Textul e de demo, neverificat juridic. | Consent is a separate step, with its own record: the purpose, the exact text on screen, the version and the date. The text is a demo one, not legally verified. | `artist` |
| 2 | 8 | `artist` | Artistul trimite cele trei imagini de test. | The artist sends the three test images. | La server ajung doar numele, mărimea și amprenta fiecărei imagini, nu imaginile. Scanarea apare în coada organizatorului. | Only the name, size and fingerprint of each image reach the server, not the images. The scan appears in the organiser's queue. | `artist`, `organizator` |
| 3 | 18 | `organizator` | Organizatorul aprobă scanarea. | The organiser approves the scan. | Aprobarea e o decizie în registru, cu scanarea și acordul ca temei. Modelul de demo începe să se pregătească. | The approval is a decision in the log, with the scan and the consent as its basis. The demo model starts to get ready. | `organizator`, `artist` |
| 4 | 40 | `artist` | Modelul se antrenează, simulat. | The model trains, simulated. | Nu se antrenează nimic în realitate: stările trec doar după ceas, fără cronometre. Artistul vede „în antrenare”, echipa de conținut încă nu vede nimic. | Nothing is actually trained: the states only move with the clock, with no timers. The artist sees “in training”, the content team still sees nothing. | `artist`, `creatori` |
| 5 | 72 | `creatori` | Modelul e gata: echipa de conținut vede numele artistului. | The model is ready: the content team sees the artist's name. | Echipa de conținut vede doar numele artistului, nu imaginile, nu acordul și nu calea modelului. Își poate cere o machetă de clip. | The content team sees only the artist's name, not the images, not the consent and not the model's path. They can request a clip mock-up. | `creatori`, `artist` |
| 6 | 82 | `creatori` | Echipa de conținut face o machetă de clip. | The content team makes a clip mock-up. | Piesa, formatul TikTok, stilul UGC și un text. Motorul simulat desenează mișcare abstractă cu numele artistului, marcată „machetă de demo, conținut generat cu AI”. | The track, the TikTok format, the UGC style and a text. The simulated engine draws abstract motion with the artist's name, marked “demo mock-up, AI-generated content”. | `creatori` |
| 7 | 92 | `creatori` | Clipul pleacă la aprobare. | The clip goes for approval. | Clipul trimis la aprobare devine o sarcină atribuită șefului Social Media, cu un fir de discuție în care se întoarce răspunsul. | The clip sent for approval becomes a task assigned to the Social Media lead, with a thread where the answer comes back. | `creatori`, `social` |
| 8 | 104 | `social` | Șeful Social Media aprobă clipul. | The Social Media lead approves the clip. | Aprobarea e o decizie înregistrată: cine a cerut, cine a aprobat și pe ce acord. O respingere ar cere un motiv, care ajunge în fir la cel care a cerut clipul. | The approval is a recorded decision: who asked, who approved and on which consent. A rejection would need a reason, which reaches the requester in the thread. | `social`, `creatori`, `artist` |
| 9 | 116 | `social` | Șeful Social Media programează publicarea, simulat. | The Social Media lead schedules publishing, simulated. | Programarea scrie o înregistrare și o linie de jurnal, nimic altceva: niciun cont real nu e atins. | Scheduling writes a record and a journal line, nothing else: no real account is touched. | `social`, `creatori` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 1 | Artistul alege dacă acceptă să existe un model de demo al imaginii lui. Poate retrage acordul oricând. | The artist chooses whether to accept that a demo model of their likeness exists. They can withdraw consent at any time. |
| 3 | Organizatorul aprobă sau respinge scanarea (o respingere cere un motiv pe care artistul îl vede). Aici o aprobă. | The organiser approves or rejects the scan (a rejection needs a reason the artist can see). Here they approve it. |
| 8 | Șeful Social Media aprobă sau respinge clipul. Aici îl aprobă. | The Social Media lead approves or rejects the clip. Here they approve it. |

#### 4.4.18 Scenariul 18: „Jackpot: de la piesă la șase clipuri aprobate”

- Id: `jackpot-de-la-piesa-la-sase-clipuri-aprobate`. Titlu EN: Jackpot: from a track to six approved clips.
- Rezumat RO: „Un artist cu model gata și acord activ, o piesă, un brief. Generatorul local (fără model, fără rețea) dă șase variante în cinci stiluri; echipa de conținut editează hook-ul uneia și trimite toate șase; șeful Social Media le aprobă și programează publicarea (simulat). Clipurile se desenează în browser; nimic nu se publică.”
- Rezumat EN: An artist with a ready model and active consent, a track, a brief. The local generator (no model, no network) gives six variants in five styles; the content team edits the hook of one and sends all six; the Social Media lead approves them and schedules publishing (simulated). The clips are drawn in the browser; nothing is published.
- Pași: 9. Panouri: 3.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `creatori` | organizator | Jackpot UGC, echipa de conținut | Jackpot UGC, the content team | `/consola/studio/jackpot?ca=<id postului de creator>` |
| `social` | organizator | Studio, șeful Social Media | Studio, the Social Media lead | `/consola/studio?ca=<id postului șef Social Media>` |
| `artist` | artist | Pagina artistului | The artist's page | `/artist/<slug al actului al doilea din program>` |

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `artist` | Artistul dă acordul (dacă nu există deja un model gata). | The artist gives consent (if there is no ready model yet). | Jackpot lucrează doar cu artiști care au dat acordul și au un model gata. Dacă nu există unul, scenariul îl pornește pe cel din Studio. | Jackpot works only with artists who gave consent and have a ready model. If there is none, the scenario starts the one from Studio. | `artist` |
| 2 | 8 | `artist` | Artistul trimite cele trei imagini de test. | The artist sends the three test images. | La server ajung doar numele, mărimea și amprenta fiecărei imagini. | Only the name, size and fingerprint of each image reach the server. | `artist` |
| 3 | 18 | `artist` | Organizatorul aprobă scanarea. | The organiser approves the scan. | Aprobarea e o decizie în registru. Modelul de demo se pregătește, simulat. | The approval is a decision in the log. The demo model gets ready, simulated. | `artist` |
| 4 | 74 | `creatori` | Modelul e gata: echipa de conținut scrie brief-ul piesei. | The model is ready: the content team writes the track's brief. | Artistul (doar numele), piesa „Valul de vară”, mood, o frază despre temă fără versuri, TikTok, română, șase variante, toate tonurile. Nu se cere și nu se păstrează nici versuri, nici audio. | The artist (name only), the track “Valul de vară”, a mood, one sentence about the theme with no lyrics, TikTok, Romanian, six variants, all tones. No lyrics and no audio are asked for or kept. | `creatori` |
| 5 | 84 | `creatori` | Generatorul local dă șase variante în cinci stiluri. | The local generator gives six variants in five styles. | În scenariu nu se apelează niciun model: variantele vin din șabloane, etichetate „variantă locală”. În aplicație, același brief merge la Claude și cade pe șabloane doar când nu merge. | No model is called in the scenario: the variants come from templates, labelled “local variant”. In the app, the same brief goes to Claude and falls back to templates only when that does not work. | `creatori` |
| 6 | 94 | `creatori` | Un creator editează hook-ul uneia și trimite toate șase la aprobare. | A creator edits the hook of one and sends all six for approval. | Fiecare variantă devine un clip Studio de tip jackpot, cu brief-ul, creierul care l-a făcut, nota de editare și eticheta „conținut generat cu AI”, și pleacă la șeful Social Media ca sarcină. | Each variant becomes a Studio clip of the jackpot type, with the brief, the engine that made it, the edit note and the label “AI-generated content”, and goes to the Social Media lead as a task. | `creatori`, `social` |
| 7 | 106 | `social` | Șeful Social Media aprobă primele trei. | The Social Media lead approves the first three. | Fiecare aprobare e o decizie înregistrată: cine a cerut, cine a aprobat, pe ce acord. O respingere ar cere un motiv, care ajunge în fir la creator. | Each approval is a recorded decision: who asked, who approved, on which consent. A rejection would need a reason, which reaches the creator in the thread. | `social`, `creatori`, `artist` |
| 8 | 116 | `social` | Șeful Social Media aprobă ultimele trei. | The Social Media lead approves the last three. | Nu are rost să stea o săptămână pe șase clipuri: le trece pe rând, fiecare cu decizia lui. | There is no point in sitting a week on six clips: they go through one by one, each with its own decision. | `social`, `creatori`, `artist` |
| 9 | 126 | `social` | Șeful Social Media programează publicarea celor șase, simulat. | The Social Media lead schedules publishing of the six, simulated. | Programarea scrie o înregistrare și o linie de jurnal, nimic altceva: niciun cont real nu e atins. Artistul vede clipurile aprobate pe pagina lui, doar citire. | Scheduling writes a record and a journal line, nothing else: no real account is touched. The artist sees the approved clips on their page, read only. | `social`, `creatori`, `artist` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 3 | Organizatorul aprobă sau respinge scanarea. Aici o aprobă. | The organiser approves or rejects the scan. Here they approve it. |
| 6 | Echipa de conținut alege ce trimite și poate edita orice text înainte (și editările trec verificarea). Aici le trimite pe toate șase. | The content team chooses what to send and can edit any text first (and the edits pass the check). Here they send all six. |
| 7 | Șeful Social Media aprobă sau respinge fiecare clip. Aici le aprobă. | The Social Media lead approves or rejects each clip. Here they approve them. |

#### 4.4.19 Scenariul 19: „Evacuare parțială a sectorului scenei mari”

- Id: `evacuare-partiala-a-sectorului-scenei-mari`. Titlu EN: Partial evacuation of the main stage sector.
- Rezumat RO: „EXERCIȚIU, rulat accelerat de la plan la încheiere, în doi pași la pornire și la oprire. Nu rămâne nimic activ după el. Cifrele sunt estimări de demo; decizia aparține responsabilului de siguranță.”
- Rezumat EN: EXERCISE, run accelerated from plan to close, in two steps at start and at stop. Nothing stays active after it. The figures are demo estimates; the decision belongs to the safety officer.
- Pași: 6. Panouri: 4.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `control` | organizator | Event Control, EXERCIȚIU de evacuare | Event Control, evacuation EXERCISE | `/control` |
| `crowd` | organizator | Event Control, crowd management | Event Control, crowd management | `/control?ca=<id postului „Crowd Safety Manager”>`; altfel `F47` |
| `jurnal` | organizator | Jurnal de incident | Incident log | `/consola/jurnal` |
| `public` | public | Programul public (anunțul pentru participanți) | The public programme (the announcement for attendees) | `/program` |

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `control` | EXERCIȚIU: platforma calculează planul de evacuare al sectorului scenei mari. | EXERCISE: the platform calculates the evacuation plan of the main stage sector. | EXERCIȚIU. Platforma calculează trasee spre porți pe aleile terenului, capacitatea fiecărei porți, timpul și echipele care se mută. Nu pornește nimic: cere confirmarea. | EXERCISE. The platform calculates routes to the gates along the site's paths, the capacity of each gate, the time and the teams that move. Nothing starts: it asks for confirmation. | `control`, `crowd` |
| 2 | 10 | `control` | EXERCIȚIU: organizatorul confirmă. Evacuarea pornește. | EXERCISE: the organiser confirms. The evacuation starts. | EXERCIȚIU. A doua confirmare pornește evacuarea: bannerul apare pe Event Control, pe perete și pe telefoanele echipelor, iar participanții primesc un anunț marcat „exercițiu”. | EXERCISE. The second confirmation starts the evacuation: the banner appears on Event Control, on the wall and on the teams' phones, and attendees get an announcement marked “exercise”. | `control`, `crowd`, `jurnal`, `public` |
| 3 | 22 | `crowd` | EXERCIȚIU: echipele pleacă spre porți, mulțimea curge spre ieșiri. | EXERCISE: the teams head for the gates, the crowd flows towards the exits. | EXERCIȚIU. Oamenii de la crowd management și de la securitate primesc cererea pe telefon (sau răspund simulat), iar pe hartă săgețile arată traseele și mulțimea pornește spre porți. | EXERCISE. The crowd management and security people get the request on their phones (or answer in simulation), and on the map the arrows show the routes and the crowd heads for the gates. | `control`, `crowd` |
| 4 | 45 | `control` | EXERCIȚIU: sectorul se golește. | EXERCISE: the sector empties. | EXERCIȚIU. Planul rulează de cincisprezece ori mai repede decât în realitate: zona se golește, iar timpul estimat de platformă se apropie de sfârșit. | EXERCISE. The plan runs fifteen times faster than in reality: the zone empties and the time the platform estimated nears its end. | `control`, `crowd` |
| 5 | 70 | `control` | EXERCIȚIU: organizatorul încheie evacuarea, în doi pași. | EXERCISE: the organiser ends the evacuation, in two steps. | EXERCIȚIU. Încheierea cere și ea o confirmare. După ea, bannerul dispare, anunțul se retrage, oamenii se întorc la posturi și nu rămâne nimic activ. | EXERCISE. Closing also asks for a confirmation. After it, the banner disappears, the announcement is withdrawn, people go back to their posts and nothing stays active. | `control`, `crowd`, `public` |
| 6 | 82 | `jurnal` | EXERCIȚIU încheiat: jurnalul păstrează tot. | EXERCISE ended: the log keeps everything. | Jurnalul de incident are linia întregului exercițiu: cine a cerut, cine a confirmat, cine a fost trimis, ce a răspuns fiecare și când s-a încheiat, cu export CSV și variantă de tipărit. | The incident log has the line of the whole exercise: who asked, who confirmed, who was sent, what each answered and when it ended, with CSV export and a printable version. | `jurnal` |

Decizii afișate (blocul „Aici hotărăște un om.” de pe perete), pe pas:

| Pas | RO | EN |
|---|---|---|
| 2 | Aici hotărăște un om, responsabilul de siguranță: confirmă planul sau renunță. În exercițiu, regia confirmă în locul lui. | Here a person decides, the safety officer: confirms the plan or drops it. In the exercise, the director's desk confirms in their place. |
| 5 | Aici hotărăște un om: zona se consideră sigură abia după ce responsabilul de siguranță confirmă. | Here a person decides: the zone counts as safe only after the safety officer confirms. |

#### 4.4.20 Scenariul pregătit „Seara grea” (în afara listei)

- Id: `seara-grea`. Titlu EN: The hard evening.
- Rezumat RO: „Joi, 21:45, festivalul plin. Coadă de aproape 2000 de oameni la Intrarea de nord-vest cu un singur scanner, barul 6 la 14% din stoc și un steward care raportează un scandal în mulțime. Problemele le rezolvă prezentatorul, cu QM. Totul e simulat; pornit din nou, o ia de la capăt.”
- Rezumat EN: Thursday, 21:45, the festival full. A queue of almost 2000 people at Intrarea de nord-vest with a single scanner, bar 6 at 14% of its stock and a steward reporting a row in the crowd. The presenter solves the problems, with QM. Everything is simulated; started again, it begins from the start.
- Pași: 1. Panouri: 2.

Panouri (în ordinea în care apar pe perete):

| id panou | rol | titlu RO | titlu EN | adresa |
|---|---|---|---|---|
| `control` | organizator | Event Control | Event Control | `/control` |
| `public` | public | Programul public | The public programme | `/program` |

Pași:

| Nr. | La secunda | Actor | Etichetă RO | Etichetă EN | Propoziție RO | Propoziție EN | Se schimbă (watch) |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `control` | Seara grea e pregătită: coadă la poartă, un bar aproape gol, un raport de pe teren. | The hard evening is ready: a queue at the gate, a bar almost empty, a report from the ground. | Ceasul demo trece la joi, 21:45. La Intrarea de nord-vest se strânge o coadă de aproape 2000 de oameni cu un singur scanner, barul 6 rămâne cu 14% din stoc, iar un steward raportează un scandal în mulțime. Numerele sunt simulate. | The demo clock moves to Thursday, 21:45. A queue of almost 2000 people gathers at Intrarea de nord-vest with a single scanner, bar 6 is left with 14% of its stock, and a steward reports a row in the crowd. The numbers are simulated. | `control` |

### 4.5 Procedurile live: șablonul și datele celor opt

Scenariile 8 până la 15 nu sunt scrise de mână: se construiesc din cele opt rânduri ale documentului „decizii live” al organigramei (datele de pornire din modulul [06](06-structura-decizii.md), cheia `decizii_live` din datele de organigramă, în ordinea documentului, `proc-1` până la `proc-8`), plus o distribuție (cine joacă) scrisă pentru demo. Șablonul:

| Element | Regula |
|---|---|
| Id | `procedura-` urmat de situația transformată: fără semne diacritice, litere mici, orice secvență de caractere care nu sunt litere latine sau cifre devine o liniuță, fără liniuțe la capete (de exemplu „Poarta pierde conexiunea” devine `poarta-pierde-conexiunea`) |
| Titlu | „Procedura: <situația>” |
| Rezumat | „Procedura din organigramă pentru „<situația>”: <cine observă, prima literă făcută mică> observă, <primul responsabil, prima literă mică> acționează primul, <cu cine coordonează, prima literă mică> sunt informați, iar decizia se scrie în registru.” Doar **prima** literă se face mică, deci „IT, ticketing, …” devine „iT, ticketing, …” (așa e în aplicație, vezi 6.3) |
| Panouri | `organizator` „Harta, la punctul de lucru” (`/control?punct=<punct de lucru>`), `decizii` „Registrul deciziilor” (`/consola/decizii?punct=<punct de lucru>`), `semnale` „Ce arde azi” (`/consola/semnale`); toate cu rolul organizator |
| Blocare | dacă distribuția nu se poate rezolva în structura încărcată (lipsește un post): „Structura nu e încărcată. Apasă „Pornește de la zero”.” |
| Pași | cinci, la 0, 6, 12, 20 și 28 de secunde, toți cu actorul `organizator` |
| Pasul 1 (0 s) | eticheta „Un post observă situația.”, propoziția „Postul „<titlul postului care observă>” observă situația: <situația, prima literă mică>.”, watch `organizator`, `semnale` |
| Pasul 2 (6 s) | „Primul responsabil acționează și scrie propunerea.”, „Postul „<titlul primului responsabil>” preia situația și scrie propunerea de decizie, cu variantele procedurii.”, watch `organizator`, `decizii` |
| Pasul 3 (12 s) | „Posturile de coordonare sunt informate.”, „Sunt informați <cu cine coordonează, prima literă mică>, înainte să hotărască cineva.”, watch `organizator`, `decizii` |
| Pasul 4 (20 s) | „Deciderul hotărăște.”, „Postul „<titlul primului decider>” hotărăște, în limitele mandatului lui, și spune de ce.”, decizia „Deciderul alege între: „<varianta 1>” sau „<varianta 2>”. Aici alege „<varianta aleasă>”.” (variantele despărțite prin „ sau ”), watch `organizator`, `decizii`, `semnale` |
| Pasul 5 (28 s) | „Decizia e scrisă în registru.”, „Registrul păstrează ce cere procedura: <ce se consemnează, prima literă mică>.”, watch `organizator`, `decizii`, `semnale` |

Rândurile documentului (modulul 06 le deține; ele dau textele de mai sus):

| Id | Situație (document) | Cine observă (document) | Primul responsabil (document) | Cu cine coordonează (document) | Cine decide în simulare (document) | Ce se consemnează (document) |
|---|---|---|---|---|---|---|
| `proc-1` | Headliner întârziat | Artist liaison | Manager backstage | Booking, Stage Manager, Event Control, comunicare | Director artistic pentru program, director general dacă se schimbă angajamentele ediției | Orar confirmat, acord agent, versiune publicată |
| `proc-2` | Poarta pierde conexiunea | Operator scanner | Șef poartă | IT, ticketing, crowd management, Event Control | Manager porți aplică alternativa prevăzută în plan; Event Control coordonează impactul între porți | Interval, porți afectate, validări de reconciliat |
| `proc-3` | Întrerupere de spectacol | Orice membru al echipei | Event Control și Stage Manager prin canalul convenit | Siguranță, producție, artist, comunicare | Titularul desemnat în procedura de oprire a ediției; Stage Manager transmite decizia scenei | Ora, decident, confirmări și condiții de reluare |
| `proc-4` | Solicitare medicală | Participant sau membru al personalului | Dispecer medical conform circuitului local | Coordonator medical; Event Control pentru acces și resurse | Personalul medical competent pentru conduita clinică | Evidență clinică separată; impact operațional minimal în jurnal |
| `proc-5` | Grup sanitar indisponibil | Agent igienizare | Șef bloc sanitar | Service sanitar, manager zonă, Guest Services | Manager facilități sanitare decide intervenția și comunică disponibilitatea | Bloc afectat, alternativă accesibilă, ora redeschiderii |
| `proc-6` | Sponsor solicită livrabil suplimentar | Brand account manager | Account Director | Producție activări, juridic, controlling | Director comercial în limitele mandatului; financiar aprobă impactul bugetar | Cost, aprobare, anexă și termen |
| `proc-7` | Factură contestată | Contabil furnizori | Șef contabilitate furnizori | Achiziții, recepții, contract owner | Responsabilul de recepție confirmă prestația; financiarul aprobă plata conform mandatului | Comandă, dovadă recepție, diferență, soluție |
| `proc-8` | Incident cu date personale | Agent suport sau analist securitate | Responsabil securitate IT și manager confidențialitate | Juridic, furnizor implicat, conducere | Responsabilii desemnați aplică procedura de incident și evaluează obligațiile | Cronologie, sisteme afectate, acces restrâns la dosar |

Distribuția fiecărei proceduri (posturile care joacă, locul, variantele; toate inventate pentru demo). „La punctul de lucru” înseamnă postul cu acel titlu de la punctul de lucru al procedurii; „central” înseamnă postul cu acel titlu din clădirea de comandă.

| Id | Punct de lucru | Observă | Primul responsabil | Coordonare | Deciderii (primul hotărăște) | Variantele (etichetă: consecință) | Aleasă | De ce | Sarcini | Ce se schimbă |
|---|---|---|---|---|---|---|---|---|---|---|
| `proc-1` | `scena-1` | „Artist liaison” (din clădirea de comandă) | „Manager backstage” (din clădirea de comandă) | „Director booking” (din clădirea de comandă); „Stage Manager” (la punctul de lucru al procedurii); „Manager Event Control” (din clădirea de comandă); „Director comunicare” (din clădirea de comandă) | „Director artistic” (din clădirea de comandă); „Director general” (din clădirea de comandă) | „Mută concertul și anunță publicul”: Programul se mută, iar autocarele și sarcinile se mută odată cu el. / „Scurtează setul și păstrează ora de final”: Ora de final rămâne, setul e mai scurt, iar agentul artistului trebuie să accepte. / „Păstrează programul și așteaptă confirmarea”: Nimic nu se schimbă până ajunge artistul. | 1 („Mută concertul și anunță publicul”) | Programul rămâne corect pentru public și pentru echipe, iar angajamentele ediției nu se schimbă. | Confirmă noua oră cu agentul artistului; Publică versiunea nouă a programului | Orarul confirmat și versiunea publicată a programului. |
| `proc-2` | `poarta-2` | „Operator scanner” (la punctul de lucru al procedurii) | „Șef poartă” (la punctul de lucru al procedurii) | „Manager infrastructură IT” (din clădirea de comandă); „Ticketing Manager” (din clădirea de comandă); „Crowd Safety Manager” (din clădirea de comandă); „Manager Event Control” (din clădirea de comandă) | „Gate Operations Manager” (din clădirea de comandă) | „Treci la alternativa din plan, scanare locală”: Intrarea merge mai departe, iar validările se reconciliază după reluarea conexiunii. / „Redirecționează publicul către alte porți”: Coada se mută la porțile vecine, iar Event Control urmărește aglomerația. | 1 („Treci la alternativa din plan, scanare locală”) | Alternativa din plan păstrează fluxul public fără să încarce celelalte porți. | Notează intervalul fără conexiune; Reconciliază validările după reluarea conexiunii | Intervalul, porțile afectate și validările de reconciliat. |
| `proc-3` | `scena-3` | „Operator cue sheets” (la punctul de lucru al procedurii) | „Stage Manager” (la punctul de lucru al procedurii) | „Manager Event Control” (din clădirea de comandă); „Manager producție scene” (din clădirea de comandă); „Artist Liaison Lead” (din clădirea de comandă); „Director comunicare” (din clădirea de comandă) | „Director siguranță” (din clădirea de comandă) | „Oprește spectacolul acum”: Scena se golește pe cale controlată, iar reluarea cere o decizie nouă. / „Pauză scurtă, cu publicul anunțat”: Spectacolul se reia numai după confirmarea siguranței. | 2 („Pauză scurtă, cu publicul anunțat”) | O pauză scurtă dă timp verificării fără să mute publicul din loc. | Transmite decizia scenei prin Stage Manager; Anunță publicul și artistul | Ora, decidentul, confirmările și condițiile de reluare. |
| `proc-4` | `sector-2` | „Agent curățenie teren” (la punctul de lucru al procedurii) | „Dispecer medical” (din clădirea de comandă) | „Coordonator medical mobil” (din clădirea de comandă); „Manager Event Control” (din clădirea de comandă) | „Director medical” (din clădirea de comandă) | „Trimite echipa medicală mobilă”: Echipa ajunge la sector, iar Event Control deschide drumul de acces. / „Îndrumă persoana spre postul medical”: Persoana e însoțită până la postul medical cel mai apropiat. | 1 („Trimite echipa medicală mobilă”) | Conduita clinică o stabilește personalul medical, iar echipa mobilă ajunge cea mai repede. | Deschide accesul echipei medicale; Notează impactul operațional fără date clinice | Evidența clinică rămâne separată; în jurnal doar impactul operațional. |
| `proc-5` | `bloc-sanitar-5` | „Agent igienizare” (la punctul de lucru al procedurii) | „Șef bloc sanitar” (la punctul de lucru al procedurii) | „Coordonator service sanitar” (din clădirea de comandă); „Guest Services Manager” (din clădirea de comandă); „Director operațiuni teren” (din clădirea de comandă) | „Manager facilități sanitare” (din clădirea de comandă) | „Cheamă service-ul sanitar și indică blocul vecin”: Publicul e îndrumat spre alternativa accesibilă cât durează intervenția. / „Închide blocul până la remediere”: Blocul nu mai primește public, iar Guest Services anunță alternativa. | 1 („Cheamă service-ul sanitar și indică blocul vecin”) | Publicul are o alternativă accesibilă, iar intervenția începe imediat. | Cheamă service-ul sanitar; Anunță alternativa accesibilă | Blocul afectat, alternativa accesibilă și ora redeschiderii. |
| `proc-6` | `central` | „Brand account manager” (din clădirea de comandă) | „Account Director” (din clădirea de comandă) | „Brand Production Manager” (din clădirea de comandă); „Director juridic” (din clădirea de comandă); „Controller principal” (din clădirea de comandă) | „Director comercial” (din clădirea de comandă) | „Acceptă livrabilul, cu anexă la contract”: Costul intră în buget, iar financiarul aprobă impactul. / „Refuză livrabilul suplimentar”: Contractul rămâne neschimbat, iar sponsorul primește o ofertă pentru ediția viitoare. | 1 („Acceptă livrabilul, cu anexă la contract”) | Cererea se încadrează în mandatul comercial, cu impactul bugetar aprobat separat. | Pregătește anexa la contract; Cere aprobarea financiară a costului | Costul, aprobarea, anexa și termenul. |
| `proc-7` | `central` | „Contabil furnizori” (din clădirea de comandă) | „Șef contabilitate furnizori” (din clădirea de comandă) | „Manager achiziții” (din clădirea de comandă); „Coordonator recepții” (din clădirea de comandă); „Manager contractori” (din clădirea de comandă) | „Director financiar” (din clădirea de comandă) | „Plătește partea necontestată”: Diferența rămâne în discuție până la confirmarea recepției. / „Oprește plata până se confirmă recepția”: Nimic nu se plătește până când responsabilul de recepție confirmă prestația. | 2 („Oprește plata până se confirmă recepția”) | Plata se aprobă numai pe baza dovezii de recepție. | Cere dovada de recepție; Notează diferența contestată | Comanda, dovada de recepție, diferența și soluția. |
| `proc-8` | `central` | „Analist securitate” (din clădirea de comandă) | „Responsabil securitate IT” (din clădirea de comandă) | „Director juridic” (din clădirea de comandă); „Manager confidențialitate” (din clădirea de comandă); „Director general” (din clădirea de comandă) | „Manager confidențialitate” (din clădirea de comandă) | „Aplică procedura de incident și restrânge accesul”: Dosarul are acces restrâns, iar obligațiile de notificare se evaluează. / „Monitorizează și revino cu o evaluare”: Nu se schimbă nimic până la evaluare, cu risc ca termenele să se strângă. | 1 („Aplică procedura de incident și restrânge accesul”) | Procedura de incident cere acces restrâns la dosar de la început. | Restrânge accesul la dosar; Evaluează obligațiile de notificare | Cronologia, sistemele afectate și accesul restrâns la dosar. |

Titlurile de posturi din distribuție sunt cele ale organigramei și rămân neschimbate în engleză, la fel și etichetele variantelor.

### 4.6 „Seara grea”: valorile exacte

| Valoare | Ce e | Număr sau text |
|---|---|---|
| Ziua | joia festivalului (ziua din lista celor cinci zile 2026-07-08 până la 2026-07-12 care cade joi, altfel a doua zi); în datele demo | `2026-07-09` |
| Ora | minutele de la miezul nopții zilei | 1305 (21:45) |
| Poarta | punctul de lucru al cozii (numele afișat „Intrarea de nord-vest”) | `poarta-1` |
| Coada | oameni care așteaptă la poartă după ce s-a strâns | 2000 |
| Strângerea | coada s-a strâns în atâtea minute înainte de pornire, ca să fie întreagă de la prima privire | 12 |
| Pe scanner | oameni pe care un om cu scanner îi trece într-un minut | 20 |
| Barul | punctul de lucru al barului cu stoc mic | `bar-6` |
| Stocul | nivelul la care numărătoarea găsește barul (14% pe ecran) | 0,144 |
| Incidentul | sectorul în care steward-ul raportează | `sector-1` („Zona Beach, Please! Stage”) |
| Alt sector | sector care se umple, ca harta să aibă mai mult de trei probleme | `sector-2`, nivel țintă 0,9 |
| Echipa de intervenție | stă la punctul `punct-info-3`; atâția agenți | 5 |
| Departamentul securitate | id | `dep-46` |
| Departamentul crowd management | id | `dep-47` |
| Gravitatea raportului | | 2 |
| Textul raportului | „O persoană în stare de ebrietate a pornit un scandal și deranjează publicul din jur. (simulat)” (descrie ce se întâmplă, niciodată cine) | |
| Numele celor cinci agenți | inventate, în ordine | „Tudor Vijelescu”, „Ilinca Zăvoreanu”, „Rareș Scutaru”, „Bogdan Străjeru”, „Mara Pavăzescu” |
| Id-urile posturilor lor | | `46i.1` până la `46i.5` |
| Titlul și tura lor | | „Agent intervenție”, tura `B`; responsabilitatea „Intervine în echipă la incidentele de securitate din incintă (post de simulare).”; restul câmpurilor copiate de la primul post de execuție al departamentului securitate (în ordine numerică a id-urilor, fără cele `46i.`) |
| Marca rulării | începe cu `seara-grea:` urmat de momentul pornirii (ISO) | `seara-grea:2026-12-03T10:00:00.000Z` |

Efecte pe ecran, la pornire, în datele demo: ceasul de control marchează `2026-07-09T21:45:00.000Z` (joi); în festival sunt peste 75 000 și sub 82 000 de oameni; coada la `poarta-1` este 2000 cu un singur operator de scanner pe poartă; barul 6 e la 14% din stoc (cu coadă la bar peste 50 de oameni și peste 30 de minute până se termină); problemele operaționale includ `coada_poarta:poarta-1` (gravitatea 3), `stoc_scazut:bar-6`, `raport_incident:sector-1` și `sector_aglomerat:sector-2`.

### 4.7 Înregistrarea serii grele (câmpul `evening` din starea `control`)

Există cât timp seara e pornită; dispare la oprire.

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `run_id` | text | nu (o înregistrare mai veche îl are neînscris și se citește ca marca construită din `started_at`) | marca rulării | `seara-grea:2026-12-03T10:00:00.000Z` |
| `started_at` | moment | da | momentul pornirii | `2026-12-03T10:00:00.000Z` |
| `prev_offset_min` | număr întreg | da | decalajul ceasului demo de dinainte; oprirea îl pune la loc | `0` |
| `gate_id` | text | da | poarta cozii | `poarta-1` |
| `bar_id` | text | da | barul | `bar-6` |
| `incident_work_point_id` | text | da | unde e raportul | `sector-1` |
| `report_id` | text | da (gol dacă raportul nu s-a putut depune) | id-ul raportului stewardului | |
| `surge_ids` | listă de texte | da | șuvoiul pornit în alt sector | |
| `team_post_ids` | listă de texte | da | posturile echipei de intervenție | `46i.1` … `46i.5` |
| `prev_source` | text `live` | nu | sursa de date era Live la pornire; oprirea o pune la loc | `live` |
| `prev_frozen_ms` | număr | nu | ceasul simulării era ținut (comutatorul `clock_paused`), la acest moment simulat în milisecunde; oprirea îl ține iar acolo | |
| `gate_relieved_at` | moment | nu | când au ajuns toți cei trimiși la poartă (o singură dată) | |
| `closed` | `{at, report, by_post_ids}` | nu | când a ajuns echipa de securitate și incidentul s-a închis, cu raportul scurt | |

Pe lângă `evening`, seara scrie în starea `control`: o listă `gate_jams` cu o înregistrare `{id, gate_id, started_at, ramp_min, queue, per_scanner}` (cu `started_at` egal cu momentul pornirii minus 12 minute, `ramp_min` 12, `queue` 2000, `per_scanner` 20) și o listă `stock_counts` cu o înregistrare `{id, work_point_id, at, level}` (cu `at` egal cu momentul pornirii și `level` 0,144), ambele cu id-uri din contorul stării (module 08).

### 4.8 Stările emițătorului

Stau în configurarea de ingestie din starea `control` (cheia `ingest`, câmpul `emitter`):

| Câmp | Tip | Sens | Valoare inițială |
|---|---|---|---|
| `running` | adevărat/fals | emițătorul e pornit | fals |
| `cursor_ms` | număr | până la ce moment simulat (în ms) s-au trimis evenimente; 0 înainte de prima pornire | 0 |
| `started_at` | moment sau nul | momentul ultimei porniri | nul |
| `last_tick_at` | moment sau nul | momentul ultimei bătăi | nul |
| `sent_total` | număr | evenimente acceptate de la ultima pornire | 0 |
| `last_error` | text sau nul | ultima eroare | nul |
| `epoch` | număr | generația demo-ului; se mărește cu 1 la fiecare pornire și când ceasul demo s-a mutat | 0 |
| `clock_offset_min` | număr | decalajul ceasului demo la începutul generației | 0 |

Ce întoarce ruta și ce afișează pagina (`view`): `running`, `started_at`, `last_tick_at`, `sent_total`, `last_error` și `cursor` (cursorul ca moment ISO, sau nul dacă `cursor_ms` e 0).

### 4.9 Comutatoarele și limba lui QM (colecția `ops`)

Forma înregistrărilor (`switch:<id>` pentru cele cinci comutatoare, `setting:qm_lang` pentru limbă) este în [02 Magazia de date](02-magazie-date.md), secțiunea 4.8, și regulile ei (DAT-47 până la DAT-59) sunt contractul acestui modul: aici se repetă doar ce trebuie ca pagina să fie construită. Un comutator pe care nimeni nu l-a atins nu are înregistrare și se citește „inactiv”. Înregistrarea are `id`, `on`, `by` (mereu `owner`), `at` și, doar la `clock_paused`, `frozen_ms`; limba are `value` egal cu `en` sau `ro` (implicit `en`, fără înregistrare).

### 4.10 Datele demo exacte ale testelor

| Dată | Valoare |
|---|---|
| Ceasul de probă al testelor de scenarii | `2026-11-26T12:00:00Z`; un pas la secunda `s` se socotește la acest moment plus `s` secunde |
| Ceasul de probă al seriei grele | `2026-12-03T10:00:00Z` (orice oră reală: seara are ceasul ei) |
| Ceasul de probă al comutatoarelor | `2026-12-12T16:00:00Z` și, un al doilea, `2026-12-12T16:10:00Z` |
| Actul-vedetă al scenariilor 1 și 2 | `trupa-nisipul-canta` („Trupa Nisipul Cântă”) |
| Slotul lui | `slot:2027-07-08-mare-nisip`, scena mare, de la `2027-07-08T21:30` la `2027-07-08T23:00` |
| Slotul după „întârzie două ore” | de la `2027-07-08T23:30` la `2027-07-09T01:00`, schimbare de tip „mutat” |
| Transporturile lui | `transport:08-tur` pleacă la `2027-07-08T20:30` (după mutare `2027-07-08T22:30`); `transport:08-retur` la `2027-07-08T23:15` (după mutare `2027-07-09T01:15`) |
| Bilete de o zi pentru 8 iulie 2027 din datele demo | cinci, deci scenariul 2 trimite cinci notificări de incident; scenariul 1 adaugă 12 cumpărători (deci biletele cresc cu 12) |
| Produsul biletului | `BEACHPLEASE_2027_GA` |
| Opțiunile hotărârii în scenariul 1 | `anuleaza`, cu variantele pentru fani `alta_zi`, `beneficiu`, `rambursare`; în scenariul 2 `muta:120`, cu varianta `beneficiu` |
| Cine hotărăște în scenarii | `organizator:regie` |
| Echipele de pe incident | `transport`, `tehnic`, `comunicare`, `suport`; un om le preia cu `echipa:<nume echipă>` |
| Lansarea (scenariul 3) | `admit_per_tick` 10; valurile: 20 oameni și 5 boți (sămânța 101), 15 și 15 (102), 10 și 25 (103); în total 90 de intrări în coadă |
| Campania (scenariul 4) | campania live din datele demo (modulul 32); clipul cu salt fals: primul, în ordinea id-urilor, dintre clipurile cu moderare „none” care nu sunt ale fanului-țintă și au o citire |
| Regulile contrazise (scenariul 5) | cheia `checkin.fee`; documentele „Regulamentul Festivalului Marea Albastră 2027” (rămâne) și „Regulamentul campaniei Valul de Vară” (se aduce la valoarea celuilalt) |
| Întrebările scenariului 5 | „Cât costă taxa de check-in?”, „Care este taxa de check-in pentru biletul meu?”, „Cât se plătește la check-in?” |
| Autocarul (scenariul 6) | beneficiul `benefit:recomandari:autocar-timisoara`, cu stocul 6 la început; prioritatea golului `transport` urcă la 5; opt fani din Timișoara, inventați; primii șase acceptă |
| Întrebările scenariului 7 | cele șase din 5.5, scenariul 7 |
| Sectorul și scena din scenariile 16 și 19 | scena `scena-1`, sectorul în fața ei `sector-1` (fallback `sector-1`), titlul „Zona Beach, Please! Stage”; postul „Crowd Safety Manager” `F47` |
| Piesa din scenariul 18 | „Valul de vară”, atmosfera „pop luminos, de vară”, tema „o vară care nu se mai termină” |
| Fișierele scanării (17, 18) | `scan-demo-1.svg`, `scan-demo-2.svg`, `scan-demo-3.svg`, de 601, 602 și 603 de octeți, amprentele „51” repetat de 32 de ori, „52” de 32 de ori, „53” de 32 de ori |
| Textul clipului din scenariul 17 | piesa „Valul de vară”, format `tiktok`, stil `ugc`, textul „Vine vara, vin și eu pe scenă.” |
| Postul de creator | „Editor conținut live”, altfel primul post din echipa Creatori |
| Viteza exercițiului de evacuare | de 15 ori mai repede decât timpul real |
| Datele stării (test) | 2026-12-12 la 12:00 UTC: `shown` 12:00, `bucharest` 14:00, `behind_min` 120; 2026-07-09 la 12:00 UTC: `bucharest` 15:00, `behind_min` 180; ceas mutat cu 120 de minute la 12:00 UTC: `shown` 14:00; ceas oprit la 12:00 UTC citit la 12:30 UTC: `shown` 12:00, `bucharest` 14:30, `paused` adevărat |

### 4.11 Forma înregistrărilor scrise (jurnal)

Toate liniile scenariilor au `actor` egal cu `regie`, `synthetic` adevărat și un `subject` de forma `scenario:<id>` (cu excepțiile notate). Formele (restul câmpurilor sunt în `data`):

| Tip | Când | `data` | Exemplu de etichetă |
|---|---|---|---|
| `scenario.started` | la pornire (și la pornirea pregătită pe lângă alt scenariu) | `title`, `label`, `mode` (`automat` sau `manual`), `prepared` (adevărat, doar pentru un scenariu cu curățare) | „A pornit, automat.” / „A pornit, pas cu pas.” / „Pregătit, pe lângă scenariul care rulează.” |
| `scenario.step` | după fiecare pas | `title`, `label` (eticheta pasului, sau eticheta urmată de „ (nu a reușit: <mesajul erorii>)” dacă pasul a aruncat o eroare), `done` (pașii făcuți), `total` | „Primul val: 20 de oameni și 5 boți (inventați de noi).” |
| `scenario.finished` | după ultimul pas | `title`, `label` „Scenariul s-a terminat.”, `prepared` (doar la cele cu curățare) | |
| `scenario.stopped` | la oprire | `title`, `label` „Oprit după <n> pași.” | „Oprit după 4 pași.” |
| `control.evening_started` | la pornirea serii grele | `label` „Seara grea a pornit (simulare).”, `work_point_ids` (`poarta-1`, `bar-6`, `sector-1`) | |
| `control.evening_stopped` | la oprirea serii | `label` „Seara grea s-a oprit: ceasul și efectele ei sunt la loc.”, `withdrawn` (`decisions`, `tasks`, `messages`: câte s-au scos); are `run` | |
| `control.gate_relieved` | când au ajuns toți cei trimiși la poartă; `actor` nul, `subject` `gate:poarta-1` | `label` (de forma „Cei <n> au ajuns la Intrarea de nord-vest: coada începe să scadă.” sau, la un singur om, „Ajutorul a ajuns la Intrarea de nord-vest: coada începe să scadă.”), `people`, `work_point_id`, `work_point_ids` | |
| `control.incident_closed` | când a ajuns echipa de securitate; `actor` nul, `subject` `raport:<id raport>` | `label` (raportul scurt, 5.7), `report_id`, `people`, `work_point_id`, `work_point_ids` | |
| `decision.withdrawn` | la oprirea serii, pentru fiecare decizie scoasă din registru | `decision_id`, `work_point_id`, `what`, `chosen`, `label` „Decizie luată în simulare, scoasă din registru la oprirea simulării.”, `record` (decizia întreagă); are `run`; `subject` `decision:<id>` | |
| `control.surge_started` | pasul 1 al scenariului 16 (și al serii grele, prin aceeași funcție) | `work_point_id`, `work_point_ids`, `strength` | |
| `ops.switch` | la schimbarea unui comutator (nu și când starea cerută e cea existentă) | `switch`, `on`; `actor` `owner`; `subject` `switch:<id>`; `synthetic` fals | |
| `ops.setting` | la schimbarea limbii lui QM | `setting` (`qm_lang`), `value`; `actor` `owner`; `subject` `setting:qm_lang`; `synthetic` fals | |

Notificările pe care le primește organizatorul din liniile de mai sus (modulul 02, secțiunea 5.8): `scenario.step` și `scenario.stopped` arată „Scenariu: <titlu>” cu eticheta ca detaliu; `scenario.started` și `scenario.finished` arată „Scenariu: <titlu>” **numai** dacă scenariul nu doar pregătește o stare (la „Seara grea” ele nu spun nimic). `control.gate_relieved` se arată organizatorului cu titlul „Ajutoarele au ajuns la poartă” (legătură către `/control`), iar `control.incident_closed` cu titlul „Raportul echipei de securitate” și detaliul egal cu raportul; clientul nu primește niciuna dintre ele.
## 5. Reguli

### 5.1 Reguli numerotate

#### Motorul și catalogul

**REG-01.** **Catalogul.** Aplicația trebuie să aibă exact 19 scenarii în lista Regie, în ordinea: șapte povești (`artistul-nu-mai-poate-ajunge`, `artistul-intarzie`, `lansare-cu-boti`, `un-clip-explodeaza`, `se-schimba-o-regula`, `autocarul-se-umple`, `val-de-intrebari`), opt proceduri (`procedura-…`, în ordinea documentului), apoi `sectorul-din-fata-scenei-se-aglomereaza`, `de-la-scanare-la-clip-aprobat`, `jackpot-de-la-piesa-la-sase-clipuri-aprobate`, `evacuare-partiala-a-sectorului-scenei-mari`. Un al douăzecilea scenariu, „Seara grea” (`seara-grea`), trebuie să fie pornibil după id (de telecomandă) dar **nu** trebuie să apară în lista Regie, în selectorul peretelui, în ghidul de pe `/` sau în `scena_scenarios`.

**REG-02.** **Un singur scenariu odată.** Cât o rulare e `in_curs`, orice altă pornire trebuie refuzată cu `ALREADY_RUNNING`, inclusiv repornirea aceluiași scenariu. După oprire sau final, poate porni altul. Butoanele de pornire din Regie trebuie să fie dezactivate cât rulează orice scenariu.

**REG-03.** **Ordinea verificărilor la pornire.** Id necunoscut (`SCENARIO_NOT_FOUND`), mod în afara lui `automat` și `manual` (`BAD_MODE`), altă rulare în curs (`ALREADY_RUNNING`), scenariul blocat (`BLOCKED`, cu motivul scenariului). Prima care eșuează răspunde; nimic nu se scrie.

**REG-04.** **Pornirea.** O pornire reușită trebuie să scrie rularea (`done_steps` 0, `status` `in_curs`, `data` goală, `started_at` momentul de acum) și o linie `scenario.started` în jurnal. Pornirea nu execută niciun pas (nici pe cel de la secunda 0); primul pas al unei rulări automate se face la primul sondaj, iar al unei rulări pas cu pas la primul „Pasul următor”.

**REG-05.** **Când e scadent un pas automat.** Un pas al unei rulări automate este scadent când timpul scurs de la `started_at` este **mai mare sau egal** cu `at_seconds` înmulțit cu 1000 de milisecunde. Toți pașii scadenți se fac, în ordine, într-un singur apel; apelul se oprește la primul pas care nu e scadent sau a cărui condiție de așteptare dă un motiv. O rulare pas cu pas nu trebuie mișcată niciodată de ceas.

**REG-06.** **Cine mișcă ceasul.** Un scenariu automat se mișcă la: orice sondaj live `scena_live` al oricărui rol cu verdict pozitiv; orice interogare `scena_wall` a proprietarului; pornirea pregătită (secțiunea 5.7). Un apel în care nimic nu e scadent nu trebuie să scrie nimic (nici în jurnal, nici în rulare). Nu trebuie să existe un cronometru pe server.

**REG-07.** **Un pas nu se raportează dacă nu s-a întâmplat.** Un pas poate avea o condiție de așteptare care dă un motiv (text) cât timp starea reală de care are nevoie nu e acolo. Cât motivul există, motorul nu face pasul și **nu-l numără**; la „Pasul următor” răspunde `STEP_WAITING` cu motivul; Regie arată motivul în `regie-waiting`. Când un om a făcut deja ce ar fi făcut pasul, condiția nu mai dă motiv. Condiții de așteptare au doar pașii scenariului 17 (secțiunea 5.5).

**REG-08.** **Un pas care aruncă nu blochează scenariul.** Dacă acțiunea unui pas dă o eroare, pasul se numără oricum (`done_steps` crește), linia `scenario.step` are eticheta urmată de „ (nu a reușit: <mesajul erorii>)”, iar scenariul merge mai departe.

**REG-09.** **Ce a făcut deja un om nu se repetă.** Fiecare pas care ar fi făcut ceva ce un om poate face în panourile peretelui trebuie să nu facă nimic, în liniște, dacă omul a făcut deja acel lucru (anunțul artistului, hotărârea, sarcinile preluate sau terminate, acțiunea din Event Control). Pasul se numără oricum. Detaliile sunt la fiecare scenariu (5.5).

**REG-10.** **Oprirea.** „Oprește” trebuie să pună `status` pe `oprit` (restul rămâne: `done_steps`, `data`), să scrie `scenario.stopped` cu „Oprit după <n> pași.” și să lase în date tot ce s-a făcut până atunci. Fără rulare în curs: `NOT_RUNNING` „Niciun scenariu nu rulează.”.

**REG-11.** **„Pasul următor”.** Doar la o rulare pas cu pas în curs: altfel `NOT_RUNNING` (fără rulare în curs) sau `NOT_MANUAL` „Scenariul rulează automat. Pornește unul pas cu pas ca să folosești „Pasul următor”.”. Dacă scenariul nu mai există în catalog, `SCENARIO_NOT_FOUND`. Dacă pasul următor are un motiv de așteptare, `STEP_WAITING` cu motivul și nimic nu se schimbă. Altfel pasul se face, `done_steps` crește cu 1, iar la ultimul pas `status` devine `terminat` și se scrie și `scenario.finished` „Scenariul s-a terminat.”.

**REG-12.** **Tot ce face un scenariu e sintetic.** Comenzile, biletele, fanii și evenimentele noi pe care le fac scenariile trebuie să poarte `synthetic`; singurele linii de jurnal fără `synthetic` sunt `priorities.changed` (scenariul 6) și `rule.changed` (scenariul 5), care sunt schimbări reale de configurare.

**REG-13.** **Rezultat repetabil.** Același scenariu pornit pe date proaspete trebuie să dea același rezultat de fiecare dată (de exemplu „Artistul întârzie două ore” mută slotul la aceeași oră și face același număr de sarcini). Nu se folosesc numere aleatoare în afara semințelor fixe ale valurilor din scenariul 3.

**REG-14.** **Forma unui scenariu.** Fiecare dintre cele 19 trebuie să aibă titlu de peste 5 caractere, rezumat de peste 40, cel puțin 5 pași cu `at_seconds` în ordine crescătoare și primul la 0. Fiecare pas are actorul într-un panou din distribuție, o propoziție de peste 15 caractere fără liniuță de pauză (nici lungă, nici scurtă), toate id-urile `watch` în distribuție, și, dacă are decizie, o decizie de peste 15 caractere.

**REG-15.** **Distribuția.** Fiecare scenariu are 2 până la 4 panouri cu id unic în scenariu, rol dintre `client`, `artist`, `organizator`, `echipa`, `public`, titlu de peste 2 caractere și o adresă care începe cu `/` și duce la o **pagină reală** a aplicației, cu datele ei reale: `/bilet/<cod>` trebuie să existe, `/artist/<act>` trebuie să fie un act din program, `/consola/incident/<id>` un raport existent, `/campanii/<id>` o campanie existentă, `/campanii/<id>/participant/<fan>` un fan existent. Asta trebuie să rămână adevărat la **fiecare** moment al rulării (și după ce apar raportul și cumpărătorii noi).

**REG-16.** **Panoul organizatorului la scenariile cu artistul.** Până apare raportul artistului, panoul `organizator` trebuie să fie harta deschisă pe scena actului (`/control?punct=<punct>`); din clipa în care există un raport al actului (în orice stare), trebuie să fie `/consola/incident/<id raport>`. Panoul `client` nu se mută când apar cei 12 cumpărători noi: arată mereu **primul** bilet de o zi pentru 8 iulie din date, iar cumpărătorii noi vin după el.

**REG-17.** **Engleza scenariilor.** Fiecare titlu, rezumat, etichetă, propoziție, decizie, titlu de panou și motiv de așteptare sau de blocare din catalog trebuie să aibă engleză în glosarul scenariilor (un test o cere). Engleza nu are semne diacritice românești în afara numelor proprii („Nisipul Cântă”, „Timișoara”, „Valul de vară”) și a textelor între ghilimele curbe, și nu are liniuță de pauză; româna trebuie să rămână neatinsă. Un text care nu e în glosar rămâne în română în ambele limbi (6.3).

#### Peretele

**REG-18.** **Peretele e doar al proprietarului.** Nicio sesiune de rol (organizator, client, artist, echipă) nu deschide `/regie/perete`; interogarea `scena_wall` trebuie să răspundă nul oricărui rol și fără sesiune (fără eroare), și trebuie refuzată la verificarea pe operație (403 pentru rol, 401 fără sesiune), chiar dacă e ascunsă într-un fragment sau într-o operație cu nume. Pe pagina peretelui un organizator trebuie să primească cardul „Peretele cere sesiunea cu parola” **înainte** de orice verificare de drept și înainte de orice încadrare.

**REG-19.** **Nimic nu se alege din adresă în afară de scenariu și dispunere.** Pagina peretelui citește doar `scenariu` și `dispunere`; nu citește niciun rol, nicio sesiune, niciun acces.

**REG-20.** **Ce scenariu arată peretele.** Dacă o rulare e în curs, scenariul ei, oricare ar fi cel ales. Altfel scenariul ales (după id), iar fără alegere scenariul ultimei rulări; dacă nu e niciunul sau id-ul e necunoscut, „fără scenariu”. Rularea se atașează stării doar dacă e rularea scenariului arătat.

**REG-21.** **Pas curent și pas următor.** `step_index` este numărul de pași făcuți. `current` este pasul cu indexul `step_index` minus 1 (nul înainte de primul pas); `next` este pasul cu indexul `step_index` (nul când rularea s-a încheiat, terminată sau oprită, sau când nu mai e niciun pas). `done` este adevărat când există o rulare a scenariului arătat care nu mai e în curs.

**REG-22.** **A doua dispunere.** `dispunere=eveniment` trebuie să dea exact două panouri, în ordinea: `public` „Pagina publică a evenimentului” (`/program`) și `organizator` „Event Control” (`/control`), pentru orice scenariu. Actorii și `watch` ai pașilor se mută pe aceste două panouri: rolurile `client`, `artist` și `public` merg pe `public`; `organizator` și `echipa` merg pe `organizator`; un actor sau un `watch` care nu e în distribuția scenariului rămâne cum e; dublurile din `watch` se elimină. Cu un scenariu neales, panourile sunt tot aceste două. Orice altă valoare a dispunerii înseamnă `scenariu`.

**REG-23.** **Bannerul de evacuare.** Orice evacuare în vigoare (exercițiu inclus) trebuie să apară în `evacuation` și să facă să se arate bara de evacuare, indiferent de scenariu și dispunere.

**REG-24.** **Sondaj.** Peretele sondează la 2000 de milisecunde, nu cât fila e ascunsă, imediat când redevine vizibilă și după orice comandă; un răspuns la o întrebare care nu mai e cea curentă se aruncă.

**REG-25.** **Cadrele nu pâlpâie.** Un panou a cărui adresă, rol și titlu nu s-au schimbat trebuie să păstreze același obiect (cadrul lui nu se reîncarcă); dacă nu s-a schimbat nimic, lista rămâne aceeași.

**REG-26.** **Adresa peretelui** (de pus în legături și în ghid): `/regie/perete`, cu `scenariu=<id>` și/sau `dispunere=<dispunerea>`, în această ordine, doar parametrii dați.

**REG-27.** **Comenzile peretelui sunt cele ale Regiei.** Pornirea, pasul și oprirea din perete trebuie să treacă prin aceleași acțiuni de server ca pe `/regie`, cu verificarea lor de rol (organizator sau proprietar). Modul implicit al peretelui la pornire este „Pas cu pas”.

**REG-28.** **Panourile se pot folosi.** Ce face un om într-un panou (de exemplu un clic în panoul artistului) se socotește ca pas făcut: pașii care urmează nu repetă ce s-a făcut (REG-09).

**REG-29.** **Evidențierea.** `data-highlight="actor"` pe panoul cu id-ul actorului pasului curent; dacă nu, `next` pe panoul actorului pasului următor. Panoul pulsează o dată la fiecare pas nou **doar** dacă e în `watch`-ul pasului curent și s-a făcut cel puțin un pas.

#### Comutatoare, limba lui QM, stare

**REG-30.** **Doar proprietarul.** Un comutator sau limba lui QM nu le schimbă decât sesiunea cu parola; orice rol (organizatorul inclusiv) și lipsa sesiunii sunt refuzate pe server, cu mesajul „Doar proprietarul poate schimba comutatoarele.” (în limba site-ului), iar nimic nu se schimbă. Pagina cu comutatoare și `/regie/stare` nu există pentru niciun rol.

**REG-31.** **Cele cinci comutatoare.** `ai_off`, `voice_off`, `emitter_off`, `clock_paused`, `read_only`, toate inactive la început, cu citirea lor fără scriere în magazie (colecția `ops` începe goală).

**REG-32.** **Schimbarea.** Un id necunoscut dă `BAD_SWITCH` „Comutatorul nu există.”. Dacă starea cerută e cea existentă, nu se scrie nimic și nu apare linie în jurnal. Altfel se scrie înregistrarea (`id`, `on`, `by` `owner`, `at`) și o linie `ops.switch` cu `switch` și `on`.

**REG-33.** **Ceasul oprit.** La activare, `clock_paused` ține în `frozen_ms` momentul simulat de acum (ora reală plus decalajul ceasului demo). Cât e activ, ceasul de control întoarce exact acel moment. La dezactivare, decalajul ceasului demo devine diferența rotunjită, în minute, dintre momentul înghețat și momentul de acum, ca simularea să meargă mai departe din același loc.

**REG-34.** **Fără emițător.** Activarea oprește și un emițător care rulează. Cât e activ, „start” și „tick” ale emițătorului trebuie refuzate cu 409, codul `switched_off` și mesajul „Emițătorul e oprit de proprietar (comutatorul „Fără emițătorul de evenimente”).”.

**REG-35.** **Doar citire.** Cu `read_only` activ, orice cerere a unei sesiuni cu rol care ar scrie ceva trebuie oprită (HTTP 423 pe API, eroare în acțiunea de server), ce a apucat să scrie nu rămâne, iar citirile merg. Proprietarul scrie. Comutatorul însuși rămâne activ prin anulare. Starea comutatoarelor se învață de fiecare instanță de la rândul de date la prima cerere după schimbare. Ruta `GET /api/regie/modul` răspunde oricărei sesiuni cu `{read_only}` și nimic altceva.

**REG-36.** **Comutatoarele supraviețuiesc resetului.** „Pornește de la zero” și „Adu înapoi” nu ating colecția `ops`; o copie făcută când comutatoarele erau altfel nu le pune înapoi.

**REG-37.** **Limba lui QM.** Implicit `en`; doar `en` sau `ro` sunt valide, altfel `BAD_LANG` „Limba trebuie să fie en sau ro.”; dacă limba cerută e cea curentă și înregistrarea există, nu se scrie nimic; altfel se scrie `setting:qm_lang` și o linie `ops.setting`.

**REG-38.** **Culoarea indicatorului.** `red`: magazia nu răspunde la verificarea rapidă, sau e „căzută”, sau `read_only` e activ. `amber`: orice alt comutator e activ, sau un serviciu configurat e căzut (modelul cu cheie setată, vocea cu cheie setată, jurnalul vechi pe Supabase), sau emițătorul rulează cu o eroare la ultima bătaie. Altfel `ok`.

**REG-39.** **Un serviciu e „căzut”** doar dacă are o ultimă cădere, aceasta e mai nouă decât ultima reușită (sau nu există reușită) și nu e mai veche de 15 minute.

**REG-40.** **Starea nu conține secrete și nu conține oameni.** Nicio cheie, niciun e-mail (nicio secvență `text@domeniu.tld`), nicio adresă de bilet, nicio parolă; cheile apar doar ca „setată”/„lipsă”, erorile doar ca clasă. Copiile de siguranță apar doar cu `at`, `by`, `records`, `journal`, `bytes`, fără datele lor. Cheile de nivel superior ale stării sunt exact: `generated_at`, `level`, `store`, `keys`, `services`, `model`, `emitter`, `switches`, `clock`, `qm_lang`, `backups`, `instance`.

**REG-41.** **Acces la rutele de stare.** `GET /api/regie/stare`: proprietarul 200, orice rol 403 „Doar proprietarul poate vedea starea.”, fără sesiune 401 „Neautorizat.”; cu `?nivel=1`, doar `{level, reasons}`, calculat din ce știe instanța, fără să citească magazia. `GET /api/regie/modul`: orice sesiune 200 cu exact cheia `read_only`, fără sesiune 401. Ambele cu `Cache-Control: no-store`.

**REG-42.** **Ceasul de pe ecranele Live.** `clock` din stare spune `shown` (ora ceasului de control, `HH:MM`), `bucharest` (ora Bucureștiului, `HH:MM`), `offset_min`, `paused`, `behind_min` (120 iarna, 180 vara, între ora reală UTC și București). Pe ora reală (fără decalaj, nepus pe pauză) ecranele citesc ora UTC.

#### Emițătorul

**REG-43.** **Ruta emițătorului.** `POST /api/regie/emitator` cu corpul `{action}`; `action` e `start`, `stop`, `tick` sau `status`. Doar proprietarul și organizatorul. Ordinea verificărilor în 5.4.

**REG-44.** **Un start e o epocă nouă.** La `start`, emițătorul pornește cu cursorul la începutul zilei simulate de pe ceasul ecranului (dar nu mai târziu de acum și nu cu mai mult de 23 de ore în urmă), `started_at` acum, `last_tick_at` nul, `sent_total` 0, `last_error` nul, `epoch` mai mare cu 1 și `clock_offset_min` cel al ceasului demo; ce a trimis o epocă veche nu mai contează pe niciun ecran.

**REG-45.** **Bătaia.** Pagina Regie bate la 3000 de ms cât emițătorul rulează și pagina e deschisă; dacă răspunsul spune `more` adevărat (mai e timp simulat de recuperat), următoarea bătaie vine după 50 ms. Închisă pagina, fluxul se oprește. Un `tick` trimite simularea de la cursor până la acum (cel mult 120 de minute simulate și cel mult 2000 de evenimente pe bătaie; module 22) prin ușa de ingestie reală, în același proces, cu cheia producătorului demo, în loturi de cel mult 500, și **abia după aceea** mută cursorul.

**REG-46.** **Blocajul se vede.** Dacă emițătorul rulează, bătaia întoarce `sent` 0 cât simularea are oameni înăuntru (`active` adevărat) și au trecut peste 120 de secunde de la ultimul progres (sau de la pornire), panoul arată avertismentul `emitter-stalled`.

**REG-47.** **Ceasul demo mutat și cursorul în viitor.** Dacă ceasul demo s-a mutat de când a început epoca, bătaia începe o epocă nouă (cursorul la începutul zilei, `last_error` șters). Un cursor în viitor ar bloca emițătorul pe veci: trebuie adus la acum, cu `last_error` „Cursorul emițătorului era în viitor și a fost adus la ora de acum.”.

#### „Seara grea”

**REG-48.** **Pornită dintr-o apăsare, gata pe loc.** „Seara grea” e un scenariu **pregătit** (cu un singur pas la secunda 0 și cu o curățare): la pornire face pasul imediat, deci ecranul e gata când apăsarea revine; rularea ei e `terminat` pe loc. Pornită iar, cât e pornită, **o ia de la capăt** (REG-52).

**REG-49.** **Starea ei.** Vezi 4.6 și 5.7: joi 21:45, festivalul plin (peste 75 000 și sub 82 000 de oameni), coadă de 2000 la `poarta-1` cu un singur operator de scanner, barul 6 la 14%, un raport de steward la `sector-1`, un alt sector (`sector-2`) umplut la 0,9, cinci agenți de intervenție la `punct-info-3`. Coada rămâne 2000 cât nimeni nu ajută.

**REG-50.** **Sursa și ceasul.** Seara are nevoie de sursa simulată și de un ceas care merge. Dacă sursa era Live la pornire, trece pe simulare (și ține minte); dacă ceasul era ținut de `clock_paused`, comutatorul se dezactivează (și ține minte momentul înghețat). La oprire le pune pe amândouă la loc: sursa Live, iar comutatorul `clock_paused` activ, ținut exact la momentul de dinainte (nu la cel la care a ajuns timpul real).

**REG-51.** **Marca rulării.** Tot ce scrie seara în decizii, sarcini, mesaje, fire și în liniile de jurnal ale camerei (`control.`, `decision.`, `task.`, `mesaje.`, `teren.`, `qm.`, `financiar.restock`) poartă marca rulării (`run`); o linie care nu e a camerei (un bilet vândut între timp) nu o primește.

**REG-52.** **Pornită din nou: de la capăt.** Pornirea unei seri cât alta e pornită scoate mai întâi rularea veche (cu aceeași curățare ca la oprire), apoi pregătește: toți cei trimiși undeva sunt înapoi la posturi, cererile de teren șterse, coada și stocul ca la început. Două porniri de la zero, la același moment, trebuie să dea același ecran. Ce îți amintește seara (decalajul de dinainte, sursa, ceasul oprit) nu se pierde la repornire.

**REG-53.** **Oprirea: nu lasă urme.** „Oprește seara grea” scoate coada, numărătoarea de stoc, raportul, echipa (cele cinci posturi dispar), cererile de marfă și livrările cerute în seară, oamenii trimiși, pârghiile, reaprovizionările și acțiunile tratate din seară, șuvoaiele ei, mesajele și firele deschise în seară, sarcinile și deciziile cu marca ei; pune decalajul ceasului la loc și scrie `control.evening_stopped`. Fiecare registru trebuie să fie exact ca înainte de pornire (cu excepția numărătoarelor care doar cresc și a stărilor `control`, `teren`, `scenario_runs`, `qm_log`). Nepornită, nu are ce opri (`NOT_RUNNING` pe calea scenariului).

**REG-54.** **Ce rămâne în jurnal.** Liniile de jurnal nu se șterg niciodată. Deciziile luate în seară sunt scoase din registru, **întregi**, în jurnal (`decision.withdrawn`, cu marca rulării); ecranele care spun „ce s-a întâmplat” (jurnalul operațional, rezumatul de tură) lasă deoparte o rulare încheiată. O decizie al cărei efect rămâne după seară (un anunț către public, o evacuare, o regulă, o factură; adică orice decizie cu origine neprecizată sau `qm`) **nu** se scoate: stă în registru, marcată „luată într-o simulare încheiată”.

**REG-55.** **Firele mai vechi decât seara.** Un fir deschis înainte de seară și continuat în seară revine la ultimul mesaj de dinainte (numărul de mesaje și `last_at` ale lui), iar nimeni nu rămâne cu „citit până la” peste el.

**REG-56.** **Poarta se ușurează o singură dată.** Când toți cei trimiși la poartă (după pornire) au ajuns (după timpul de mers între locul lor și poartă), coada începe să scadă din acel moment, iar jurnalul primește **o singură** linie `control.gate_relieved` (setată cu `gate_relieved_at`). Înainte de sosirea ultimului nu se scrie nimic.

**REG-57.** **Incidentul se închide o singură dată.** Când toți cei din securitate trimiși la `sector-1` au ajuns, raportul stewardului se închide, cei trimiși se întorc la posturi, iar jurnalul primește **o singură** linie `control.incident_closed` cu raportul scurt (5.7). Raportul spune ce s-a întâmplat și cine a intervenit, niciodată cine e persoana.

**REG-58.** **Seara nu ține motorul.** Cât seara e pornită, un alt scenariu poate porni; și, dacă un scenariu rulează, apăsarea seara grea o pregătește **pe lângă** el, fără să-l oprească și fără să-i schimbe rularea, cu o linie `scenario.started` „Pregătit, pe lângă scenariul care rulează.”.

**REG-59.** **O notificare la pornire.** Pornirea serii arată organizatorului o singură notificare „Scenariu: Seara grea” cu detaliul „Seara grea e pregătită: coadă la poartă, un bar aproape gol, un raport de pe teren.”; pornitul și terminatul tac. La repornire, tot una.

#### Scenarii specifice

**REG-60.** **Scenariile cu artistul.** Pornirea e blocată dacă slotul actului nu mai e în program, dacă a fost deja schimbat, sau dacă artistul a anunțat deja ceva și așteaptă un răspuns (5.5). Hotărârea scenariului nu o suprascrie pe a unui om: dacă omul a hotărât înainte, fanii aleg doar dintre variantele oferite de om.

**REG-61.** **Studio: modelul se antrenează după ceas.** În scenariul 17, „Modelul e gata” nu trece cât antrenarea simulată (aprobarea scanării, apoi 6 secunde de pauză și 45 de secunde de antrenare, adică 51 de secunde, modulul 29) nu s-a terminat, și spune de ce; nu se face niciun clip dintr-un model care nu e gata.

**REG-62.** **Procedurile folosesc aceleași funcții ca oamenii.** Cele opt proceduri trebuie să treacă prin aceleași funcții ca butoanele registrului deciziilor (observare, primul responsabil, informare, decizie după procedură, afișarea înregistrării), nu printr-un drum separat.

**REG-63.** **Exercițiul de evacuare nu lasă nimic activ.** La final: bannerul dispare, anunțul se retrage, oamenii sunt la posturi, evacuarea nu mai e activă și ceasul de control e la loc (5.5, scenariul 19).

#### Repetiție și plan B

**REG-64.** **Repetiția.** Spectacolul de browser 29 (7.21) parcurge tot drumul într-o singură sesiune, fără reset între pași, cronometrat: 8 secunde pentru o navigare sau o acțiune, 12 secunde pentru un răspuns QM fără cheie. Un pas peste buget pică testul, după ce tabelul întreg e tipărit și scris. Același spectacol rulează și pe planul B.

**REG-65.** **Planul B.** Aceeași aplicație, pornită local pe `http://localhost:4410`, fără internet, fără nicio cheie, cu datele dintr-o copie (secțiunea 5.11). Nu trebuie să atingă niciodată fișierul de date de dezvoltare.

### 5.2 Motorul scenariilor: pornire, pas, oprire, avansare

Mesajele din coloana „Text” sunt cele din cod; ele ajung pe ecran traduse prin glosarul scenariilor acolo unde glosarul are engleză (6.3).

| Cod | Text | Când |
|---|---|---|
| `SCENARIO_NOT_FOUND` | „Scenariul nu există.” | id necunoscut la pornire, la „Pasul următor” sau la curățare |
| `BAD_MODE` | „Alege pornirea automată sau pas cu pas.” | modul nu e `automat` sau `manual` |
| `ALREADY_RUNNING` | „Rulează deja „<titlul>”. Oprește-l întâi.” (titlul în română; dacă scenariul rulat nu mai e în catalog, id-ul lui) | altă rulare `in_curs` |
| `BLOCKED` | motivul scenariului (5.5) | scenariul are o condiție de blocare care dă un motiv |
| `NOT_RUNNING` | „Niciun scenariu nu rulează.” | „Pasul următor”, „Oprește” sau curățare fără rulare potrivită |
| `NOT_MANUAL` | „Scenariul rulează automat. Pornește unul pas cu pas ca să folosești „Pasul următor”.” | „Pasul următor” pe o rulare automată |
| `STEP_WAITING` | motivul pasului (de exemplu „Pasul așteaptă acordul artistului.”) | „Pasul următor” când pasul are condiție care dă un motiv |
| `NEAUTORIZAT` | „Rolul tău nu are voie să facă asta.” | rol fără drept |

Fluxuri:

1. **Pornirea normală**: verificările din REG-03; scrie rularea (cheia `current` în `scenario_runs`) și `scenario.started` (cu `prepared` adevărat dacă scenariul are curățare). Nu execută pași.
2. **Pasul (intern)**: execută acțiunea pasului `done_steps`; dacă dă eroare, o reține ca text; citește din nou rularea (acțiunea poate fi scris `data`), setează `done_steps` plus 1 și `status` (`terminat` dacă a fost ultimul, altfel `in_curs`); scrie `scenario.step`; la final scrie și `scenario.finished`. Întoarce rularea nouă.
3. **Motivul de așteptare al rulării** (pentru Regie): condiția pasului următor al rulării în curs, sau nimic. Se arată doar cât rularea e în curs.
4. **„Pasul următor”**: REG-11. Un singur pas pe apăsare.
5. **Oprirea**: REG-10.
6. **Avansarea**: REG-05 și REG-06; întoarce câți pași s-au făcut (0 dacă nimic nu era scadent sau rularea nu e automată).
7. **Pornirea pregătită (folosită de telecomandă, modulul 34)**: pentru un scenariu cu curățare: dacă aceeași rulare e în curs, o oprește și o ia de la capăt; dacă **alt** scenariu rulează și acesta are curățare, nu-l oprește: face la loc toți pașii lui (în afara rulării unice a motorului), scrie `scenario.started` cu eticheta „Pregătit, pe lângă scenariul care rulează.” (modul `automat`) și întoarce rularea care merge; verifică întâi motivul de blocare. Altfel pornește scenariul automat și îi face imediat pașii scadenți. 
8. **Curățarea**: doar pentru un scenariu cu curățare; dacă rularea lui e în curs, o oprește; apoi rulează curățarea; dacă n-avea ce curăța (`false`), răspunde `NOT_RUNNING`. Folosită de butonul „Oprește seara grea” al telecomenzii.

### 5.3 Acțiunile de server ale paginilor

| Acțiune | Intrare | Verificări în ordine | Rezultat |
|---|---|---|---|
| Pornește scenariul (Regie și perete) | `id`, `mode` (`manual` dacă e exact acest text, altfel `automat`) | rol organizator sau proprietar (altfel `{error: „Rolul tău nu are voie să facă asta.”}`); motorul (5.2) | succes `{done: „Pornit pas cu pas. Apasă „Pasul următor”.”}` la manual sau `{done: „Pornit. Pașii se fac singuri, pe măsură ce trece timpul.”}` la automat; eroare `{error: <mesajul primei erori>}`; invalidează `/regie` și `/consola` |
| „Pasul următor” | nimic | rol organizator sau proprietar; „Pasul următor” al motorului | `{done: „Pasul <n> s-a făcut.”}` cu `n` egal cu pașii făcuți după pas; eroare cu mesajul |
| „Oprește” | nimic | la fel; oprirea motorului | `{done: „Scenariul s-a oprit. Ce a făcut până acum rămâne în date.”}` |
| Schimbă comutatorul | `id`, `on` | proprietar (altfel `{error: „Doar proprietarul poate schimba comutatoarele.”}` în limba site-ului); id valid (altfel eroarea „Comutatorul nu s-a putut schimba. Încearcă din nou.”); `setSwitch` | `{done: „Comutatorul e activ.” sau „Comutatorul e inactiv.”, on}`; invalidează `/regie`, `/consola`, `/regie/stare` |
| Schimbă limba lui QM | `value` | proprietar (același refuz); limba validă (altfel „Limba nu s-a putut schimba. Încearcă din nou.”) | `{done: „Gata. QM răspunde de acum în limba aleasă.”, value}`; invalidează `/regie/stare` |

Cu `read_only` activ, o sesiune de rol primește eroarea doar-citire la orice acțiune care scrie (REG-35); proprietarul nu.

### 5.4 API-uri

#### 5.4.1 GraphQL (`POST /api/graphql`, schema modulului 02)

| Operație | Intrare | Ieșire | Cine | Comportament |
|---|---|---|---|---|
| `scena_scenarios` | nimic | listă de `{id, title, summary, steps: [{at_seconds, label}], blocked}` (cele 19, fără „Seara grea”) | organizator, proprietar; altcineva primește listă goală | `blocked` e motivul sau nul |
| `scena_scenarioRun` | nimic | `{scenario_id, started_at, done_steps, mode, status}` sau nul | la fel; altcineva nul | rularea curentă sau ultima |
| `scena_startScenario` | `id`, `mode` | `{run, user_errors}` | organizator, proprietar; altcineva `{run: nul, user_errors: [{code: NEAUTORIZAT, …}]}` | `startScenario` (5.2) |
| `scena_nextScenarioStep` | nimic | `{run, user_errors}` | la fel | „Pasul următor” (5.2) |
| `scena_stopScenario` | nimic | `{run, user_errors}` | la fel | oprirea (5.2) |
| `scena_wall` | `scenario`, `layout` (opționale) | starea peretelui (4.3), cu rularea fără `data` | doar proprietar; oricine altcineva (și fără sesiune) primește nul, fără eroare | mai întâi avansează un scenariu automat scadent, apoi calculează starea (5.8); un scenariu necunoscut sau o dispunere ciudată nu aruncă (scenariul devine nul, dispunerea `scenariu`) |
| `scena_live` | (modulul 02) | | orice rol cu verdict | avansează scenariul automat și închide buclele serii grele (REG-06) |

Verificarea pe operație: `scena_wall` e refuzată oricărui rol (403) și fără sesiune (401), proprietarului i se permite; celelalte operații ale scenariilor sunt ale organizatorului (și ale proprietarului). Cu `read_only` activ, o mutație a unui rol primește 423.

#### 5.4.2 `POST /api/regie/emitator`

Doar proprietar și organizator. Corpul: JSON cu `{ "action": "start" | "stop" | "tick" | "status" }`. Toate răspunsurile au `Cache-Control: no-store`. Verificări în ordine:

1. fără sesiune: 401 `{error: {code: "unauthorized", message: "Neautorizat. Intră mai întâi cu parola."}}`;
2. rol fără drept (nu organizator): 403 `{error: {code: "forbidden", message: "Rolul tău nu are voie să facă asta."}}`;
3. corp care nu e JSON: 400 `{error: {code: "bad_json", message: "Corpul nu este JSON valid."}}`; `action` lipsă sau alta: 400 `{error: {code: "bad_action", message: "Acțiunea poate fi start, stop, tick sau status."}}`;
4. `status`: 200 `{ok: true, emitter: <view>}`;
5. `stop`: 200 `{ok: true, emitter: <view>}` (setează `running` fals; merge și cu comutatorul activ);
6. `start`: dacă comutatorul `emitter_off` e activ: 409 `{ok: false, error: {code: "switched_off", message: „Emițătorul e oprit de proprietar (comutatorul „Fără emițătorul de evenimente”).”}, emitter: <view-ul stării goale>}`; altfel REG-44, 200 `{ok: true, emitter: <view>}`;
7. `tick`: 
   1. fără cheia producătorului: 503 `{error: {code: "not_configured", message: "Emițătorul nu este configurat (SCENA_EMITTER_KEY lipsește)."}}`; cheia e variabila de mediu `SCENA_EMITTER_KEY`; în afara producției, dacă lipsește, se folosește cheia de dezvoltare a producătorului demo (`demo-emitter`); în producție lipsa ei dă 503;
   2. comutatorul activ: 409 `switched_off` ca la `start`;
   3. emițătorul nu rulează: 409 `{ok: false, error: {code: "not_running", message: "Emițătorul nu este pornit."}, emitter: <view gol>}`;
   4. altfel, în aceeași cerere de magazie: dacă ceasul demo s-a mutat, epocă nouă (REG-47); dacă cursorul e în viitor, adus la acum, cu eroarea din REG-47; se calculează fereastra de evenimente de la cursor (modulul 22) plus evenimentele de bilete și comenzi ale magazinului stand-in pe care oglinda nu le știe încă (modulul 22);
   5. evenimentele se trimit prin ușa de ingestie reală, **în același proces**, la o adresă fixă care nu se accesează niciodată (`http://scena.invalid/api/ingest/events`; nimic din cererea apelantului nu decide încotro merge cheia), cu antetele `authorization: Bearer <cheia>` și `x-scena-producer: demo-emitter`, în loturi de cel mult 500; întâi evenimentele ferestrei, apoi cele ale magazinului; la primul lot cu răspuns diferit de 2xx sau la o excepție, se oprește: `failure` este „Endpointul a răspuns <cod>” urmat, dacă răspunsul are `error.code`, de „ (<cod>)”, urmat de punct, sau „Endpointul de evenimente nu a răspuns.”;
   6. apoi, într-o scriere: dacă a fost eșec, `last_error` devine mesajul și `last_tick_at` acum, **cursorul nu se mută**; altfel cursorul devine maximul dintre cursorul curent și limita acoperită de fereastră, `last_tick_at` acum, `sent_total` crește cu evenimentele **acceptate** ale ferestrei (nu cele ale magazinului), `last_error` devine „<n> evenimente respinse de endpoint.” dacă a fost vreunul respins, altfel (dacă eroarea veche începea cu „Cursorul”) rămâne aceea, altfel nul;
   7. răspuns: 200 (sau 502 la eșec) `{ok, sent: <câte evenimente ale ferestrei s-au planificat>, shop_accepted, active, accepted, duplicates, rejected, more, emitter: <view>}`.

#### 5.4.3 `GET /api/regie/modul` și `GET /api/regie/stare`

Vezi REG-41. `GET /api/regie/stare` fără parametri: 200 cu starea completă (3.3; cheile din REG-40). Cu magazia căzută, ambele dau 503 (răspunsul de eroare al magaziei din modulul 02, DAT-69).

### 5.5 Ce face fiecare scenariu, pas cu pas

Textele, momentele și panourile sunt în 4.4; aici e ce **face** fiecare pas și cum evită să repete ce a făcut un om. Toate numerele vin din cod și din teste. „Echipa X preia / termină” înseamnă: pentru fiecare sarcină a echipei X legată de raportul în lucru, se apelează aceleași funcții ca butoanele paginii `/echipa` (preia, apoi termină), cu actorul `echipa:<X>`; fără raport în lucru, nu se face nimic. Când ceva e „făcut de un om”, rămâne neatins.

**Scenariul 1: „Artistul nu mai poate ajunge”.** Blocat (în ordinea asta) dacă slotul actului lipsește din program („Concertul din 8 iulie nu mai e în program. Apasă „Pornește de la zero”.”), dacă slotul are deja o schimbare („„<numele actului>” a fost deja schimbat în program. Apasă „Pornește de la zero” ca să joci scenariul din nou.”) sau dacă actul are un raport deschis care așteaptă un răspuns („Artistul a anunțat deja ceva și așteaptă un răspuns. Apasă „Pornește de la zero” sau lucrează la anunț.”; această verificare și cea a scenariului 2 sunt aceleași).
1. (0 s) Dacă nu e un raport deschis al actului, artistul anunță: fel `anulare`, motiv `transport`, notă „Autocarul trupei a rămas în pană. (simulat)”.
2. (8 s) Apar 12 cumpărători inventați, fiecare cu bilet de o zi pentru 8 iulie (aceeași funcție ca „cumpără un bilet demo”, modulul 25 și 24).
3. (20 s) Dacă există raportul actului cu starea `nou` (nehotărât), organizatorul hotărăște: opțiunea `anuleaza`, variantele pentru fani `alta_zi`, `beneficiu`, `rambursare`, de `organizator:regie`. Dacă un om a hotărât deja, nu se face nimic.
4. (30 s) Echipa de transport preia sarcinile raportului în lucru.
5. (36 s) Primii **patru** fani aleg (regula „fanii aleg” de mai jos, cu decalajul 0).
6. (42 s) Transportul termină; echipa tehnică preia și termină.
7. (48 s) Alți patru fani aleg (decalajul 1).
8. (54 s) Comunicarea preia și termină.
9. (60 s) Ultimii patru fani aleg (decalajul 2).
10. (70 s) Suportul preia și termină; raportul se rezolvă.

*Fanii aleg*: dintre biletele de o zi pentru 8 iulie 2027 (în ordinea din date), cele al căror titular a fost înștiințat de incident și nu a ales încă (nu există alegere cu cheia `<id raport>|<cod de bare>`), primii `n`; pentru al `i`-lea dintre ei, varianta aleasă e a `(i + decalaj) modulo numărul variantelor oferite` din lista variantelor oferite de hotărâre. Detaliul alegerii: pentru `alta_zi` una dintre celelalte zile oferite biletului, cu indexul `(i + decalaj) modulo 2` (sau text gol dacă nu sunt); pentru `beneficiu`, `benefit:program:upgrade` când `(i + decalaj)` e par și `benefit:program:credit` când e impar; pentru `rambursare`, „Nu pot veni în altă zi.”. Rezultat după rularea completă: raportul `rezolvat`, slotul cu schimbarea `anulat`, toate sarcinile echipelor `gata`, exact 12 alegeri (cele trei feluri), cele de rambursare cu un caz de suport „needs_human”, bilete +12.

**Scenariul 2: „Artistul întârzie două ore”.** Același blocaj. 
1. (0 s) Dacă nu e raport deschis: anunț de felul `intarziere`, `minutes` 120, nota „Ne-a prins un ambuteiaj. (simulat)”.
2. (10 s) Dacă raportul e `nou`: hotărăște opțiunea `muta:<minutele raportului sau 120>` (urmează ce a spus artistul, chiar dacă l-a scris un om), variantele pentru fani `beneficiu`, de `organizator:regie`.
3. (20 s) Transportul preia și termină.
4. (28 s) Patru fani aleg (decalajul 0; toți `beneficiu`, alternativ `upgrade` și `credit`).
5. (36 s) Echipa tehnică și comunicarea preiau și termină.
6. (44 s) Suportul preia și termină; raportul se rezolvă.
Rezultat: slotul mutat de la 21:30 la 23:30 (sfârșit `2027-07-09T01:00`), transporturile mutate cu două ore, 5 notificări `incident.notified`, 4 alegeri `beneficiu`.

**Scenariul 3: „Lansare cu boți”.**
1. (0 s) Pornește o lansare cu `admit_per_tick` 10, de `organizator:regie`.
2. (6 s) Primul val: 20 de oameni și 5 boți, sămânța 101 (generatorul de valuri din modulul 23, cu aceeași sămânță dă același rezultat).
3. (16 s) 15 oameni și 15 boți, sămânța 102.
4. (26 s) 10 oameni și 25 de boți, sămânța 103.
5. (40 s) Lansarea se oprește.
Rezultat: lansarea oprită; un `launch.started` și un `launch.stopped`; cel puțin 90 de `queue.joined`; admiteri; peste 20 de încercări de cumpărare, iar cele care nu trec au motive scrise; comenzi peste cele din date.

**Scenariul 4: „Un clip explodează”.** Folosește campania `live` (prima din listă cu starea `live`); dacă nu e niciuna, pașii 1 până la 3 nu fac nimic.
1. (0 s) **Prima citire.** Alege **ținta**: participantul de chiar sub Top 10 (dintre rândurile clasamentului cu loc și neținute, primul cu rang peste 10, altfel ultimul). Alege **clipul** lui: dintre clipurile campaniei, ale conturilor lui, eligibile, cu moderare „none” și cu cel puțin o citire, cel cu cele mai multe vizualizări la ultima citire. **Câștigul** = max(totalul de vizualizări al locului 4 din Top 10, sau al ultimului din clasament dacă sunt mai puțin de 4 locuri, sau 0, minus totalul țintei; 0) + 3000. Scrie în memoria rulării (4.2): `fan`, `clip`, `views`, `likes`, `comments` (la ultima citire) și `gain`; apoi aplică citirea numărul 0.
2. (10 s) A doua citire (numărul 1).
3. (20 s) A treia citire (numărul 2).

Citirea `k` (0, 1, 2) aplică, prin sincronizarea clipurilor (modulul 32), o citire a contului țintei cu **un singur clip**, cu: vizualizări = baza plus rotunjit(câștig × cota `k`), cotele fiind 0,3, 0,65 și 1; aprecieri = baza aprecierilor plus rotunjit(câștigul acela de vizualizări × 0,06); comentarii = baza comentariilor plus rotunjit(același câștig × 0,004); adresa, legenda și data publicării cele ale clipului (data de acum dacă clipul nu are). Astfel clipul urcă real, cu aprecieri și comentarii proporționale.
4. (28 s) Se vinde un bilet cu codul personal al participantului: se face un coș, se adaugă 1 `BEACHPLEASE_2027_GA`, se pune e-mailul „cumparator.cu.cod.<numărul comenzilor de acum plus 1>@example.test”, se aplică codul, și, dacă toți pașii au reușit, se plasează comanda.
5. (38 s) Un clip cu salt fals: se alege primul, în ordinea id-urilor, dintre clipurile campaniei cu moderare „none” care nu sunt ale țintei și au o citire; i se aplică o citire cu vizualizările egale cu maximul dintre de 4 ori cele curente și cele curente plus 4000, **aprecierile și comentariile neschimbate**. Campania îl pune „la verificare”, în afara clasamentului.
Rezultat: ținta în Top 10 (rang cel mult 5), `tickets_brought` 1, un clip în plus cu moderarea `flagged`, semnal „clipuri:moderare” în „Ce arde azi”, cel puțin 3 citiri.

**Scenariul 5: „Se schimbă o regulă”.**
1. (0 s) Un fan întreabă prima întrebare despre taxa de check-in (prin asistentul de suport, cu clasificatorul pe cuvinte-cheie): cazul merge la un om (conflict).
2. (12 s) Se găsește contradicția cu cheia `checkin.fee`; se păstrează regula din documentul care începe cu „Regulamentul Festivalului”; fiecare altă regulă a contradicției cu altă valoare se aduce la valoarea ei, de `organizator:regie`. Dacă nu e contradicție, nu se face nimic.
3. (22 s) Valul 1: patru fani întreabă (a doua întrebare, începând de la al doilea bilet). 4. (32 s) Valul 2: patru, a treia întrebare, de la al șaselea bilet. 5. (42 s) Valul 3: patru, prima întrebare, de la al zecelea bilet. (Biletele se iau în ordinea numerelor din date, circular.)
6. (50 s) Se închid cazurile deschise cu intenția `checkin_fee`.
Rezultat: contradicția dispare; 13 răspunsuri `support.answered`, primul cu `escalated` adevărat și motivul `conflict`, celelalte 12 cu `escalated` fals; nicio cerere deschisă `checkin_fee`; un `rule.changed`.

**Scenariul 6: „Autocarul se umple”.**
1. (0 s) Dacă prioritatea golului `transport` e sub 5, se pune la 5 (celelalte priorități rămân); apoi apar 8 cumpărători inventați din Timișoara, cu bilet `BEACHPLEASE_2027_GA`.
2. (6, 12, 18, 24, 30, 36 s) Fanul 1 până la 6 din Timișoara acceptă oferta de autocar. 3. (42, 48 s) Fanii 7 și 8 deschid biletul: oferta nu mai apare (stocul s-a terminat).
Fanii sunt cei 8 din Timișoara, inventați, cu e-mail care se termină în `@example.test`, sortați după e-mail (ordine „ro” cu numere), ultimii 8. Pasul `i` ia oferta de autocar a fanului `i` (dacă există) și o acceptă. Rezultat: stocul beneficiului scade de la 6 la 0; 6 oferte acceptate; fanii 7 și 8 nu mai primesc oferta.

**Scenariul 7: „Val de întrebări”.**
1. (0 s) 25 de cumpărători inventați cu bilet.
2. (5, 15, 25, 35, 45, 55 s) Valul `i` (i = 1 până la 6): cinci fani întreabă `i`-a întrebare din lista de mai jos, pornind de la biletul `(i − 1) × 5` în ordinea numerelor (circular).
3. (75 s) Se închid cazurile deschise cu intenția `event_cancelled`.
Întrebările: „Dacă se anulează un concert, ce se întâmplă cu biletul meu?”, „Ce fac dacă anulează concertul la care vreau să merg?”, „Se anulează festivalul dacă plouă?”, „Concertul meu a fost anulat, cum aflu ce urmează?”, „Pot afla ce se întâmplă dacă se anulează ziua mea?”, „Anulează cineva concertul de sâmbătă? Biletul rămâne valabil?”. Rezultat la 70 de secunde: 30 de cazuri deschise `event_cancelled`, semnalele de suport mai multe cu 30, rularea încă `in_curs`; la 75: toate închise, semnalele la loc.

**Scenariile 8 până la 15: procedurile.** Secțiunea 5.6.

**Scenariul 16: „Sectorul din fața scenei mari se aglomerează”.** Blocat: „Structura nu e încărcată. Apasă „Pornește de la zero”.” dacă lipsește punctul `scena-1` sau nu sunt posturi.
1. (0 s) Dacă nu există deja un șuvoi în sectorul scenei, pornit în ultima oră: ceasul de control se pune seara (dacă nu e între 20:00 și 23:00, decalajul se alege ca ceasul să arate 21:45; când diferența depășește 12 ore se aduce înapoi cu 24 de ore); apoi se citește umplerea prognozată a sectorului la un minut în viitor (0,6 dacă nu se găsește), puterea șuvoiului devine `0,9 − umplerea`, limitată între 0,08 și 0,5; se pornește șuvoiul ca și cum ar fi început cu 4 minute în urmă (deci e la înălțime); în memorie se scrie `issue` = `sector_aglomerat:<sectorul>`.
2. (10 s) Nimic de făcut: Event Control vede problema și lanțul ei.
3. (24 s) Dacă nimeni nu a acționat pe problemă (nu e „tratată și deschisă”), se ia acțiunea pe care ar lua-o cel care decide în lanț: `trimite_echipa` dacă e printre cele sugerate, altfel prima sugerată; se aplică prin aceeași funcție ca butoanele din Event Control, cu postul care decide. Dacă problema nu mai e sau nu are decident, nimic.
4. (48 s) Se așază situația (echipa a ajuns; problema trece la „Zona se degajează”).
5. (75 s) Se așază din nou (umplerea a coborât sub prag, cardul iese).
Rezultat: un șuvoi; ceasul mutat; o singură acțiune `control.action_taken`; o decizie în registru cu `what` care conține „Zona Beach, Please! Stage” și `chosen` de forma „Trimite <n> oameni”; oameni trimiși; după 75 s + 12 minute simulate problema nu mai e în listă, iar umplerea sectorului e sub 0,85. Dacă un om a acționat deja pe problemă, scenariul nu trimite pe nimeni.

**Scenariul 17: „De la scanare la clip aprobat”.** Actul: al doilea act al programului (altfel primul). Blocat: „Programul nu are niciun act. Apasă „Pornește de la zero”.” fără act; „Structura nu are postul de șef Social Media sau echipa Creatori.” dacă lipsește postul care aprobă sau nu e niciun creator; „„<numele actului>” are deja un acord sau o scanare în Studio. Apasă „Pornește de la zero” ca să joci scenariul din nou.” dacă actul are acord deschis sau scanare vie. Actori: artistul actului, organizatorul, creatorul („Editor conținut live”, altfel primul din Creatori), șeful care aprobă. Condiții de așteptare (cu motivul exact):

| Pasul | Așteaptă cât timp | Motiv |
|---|---|---|
| 2 (8 s) | nu e nici acord deschis, nici scanare vie | „Pasul așteaptă acordul artistului.” |
| 3 (18 s) | nu e scanare vie; scanarea e retrasă | „Pasul așteaptă ca artistul să trimită imaginile.”; „Acordul a fost retras, deci scenariul nu mai poate merge mai departe. Oprește-l.” |
| 4 (40 s) | nu e scanare; retrasă; încă primită (neaprobată); aprobată dar antrenarea nu a început | „Pasul așteaptă ca artistul să trimită imaginile.”; „Acordul a fost retras, …”; „Pasul așteaptă aprobarea scanării.”; „Pasul așteaptă ca antrenarea simulată să înceapă.” |
| 5 (72 s) | (și clipul încă nu există) nu e scanare; retrasă; primită; antrenarea nu s-a terminat | „Pasul așteaptă ca artistul să trimită imaginile.”; „Acordul a fost retras, …”; „Pasul așteaptă aprobarea scanării.”; „Modelul încă se antrenează, simulat. Pasul așteaptă ca antrenarea să se termine.” |
| 6 (82 s) | la fel ca pasul 5 | la fel |
| 7 (92 s) | la fel ca pasul 5, apoi dacă nu există clip: | „Pasul așteaptă ca macheta să fie trimisă la aprobare.” |
| 8 (104 s) | clipul e ciornă, respins sau nu există | „Pasul așteaptă ca macheta să fie trimisă la aprobare.” |
| 9 (116 s) | clipul e respins, oprit, sau încă trimis, ciornă ori inexistent | „Clipul a fost respins, deci nu se mai poate programa. Oprește scenariul.”; „Clipul a fost oprit, deci nu se mai poate programa. Oprește scenariul.”; „Pasul așteaptă decizia șefului Social Media.” |

(Pe scurt: nu se raportează nimic înainte ca starea reală să fie acolo; un pas pe care un om l-a făcut între timp nu mai așteaptă.)
1. (0 s) Artistul dă acordul (dacă nu e deja acord deschis sau scanare vie).
2. (8 s) Artistul trimite cele trei fișiere (4.10): numai nume, mărime și amprentă.
3. (18 s) Organizatorul aprobă scanarea (dacă e `primita`).
4. (40 s) Nimic de făcut: modelul „se antrenează”, simulat; pasul doar se numără când antrenarea a început.
5. (72 s) Nimic de făcut: modelul e gata (numai după 51 de secunde de la aprobare).
6. (82 s) Echipa de conținut face clipul-machetă (piesă, format, stil, text din 4.10) dacă nu există deja unul în rulare; își notează id-ul în memorie.
7. (92 s) Clipul pleacă la aprobare dacă e ciornă sau respins.
8. (104 s) Șeful Social Media aprobă dacă clipul e `trimis`.
9. (116 s) Șeful programează publicarea peste o oră (simulat) dacă clipul e `aprobat`.
Rezultat: clipul `programat`; 9 pași; nimic nu pleacă din aplicație.

**Scenariul 18: „Jackpot: de la piesă la șase clipuri aprobate”.** Același act. Blocat în aceleași două feluri ca la 17 (fără act; fără șef care aprobă sau fără creatori), plus: dacă **nu** există niciun model gata cu acord neretras (orice artist, modulul 29) și actul are un acord deschis sau o scanare vie, motivul e „„<numele actului>” are deja un acord sau o scanare în Studio care nu e gata. Apasă „Pornește de la zero” ca să joci scenariul din nou.” (o persoană poate să fi pregătit un model, iar atunci scenariul îl folosește).
1. (0 s) Artistul dă acordul dacă nu există un model gata și nu e acord sau scanare. 2. (8 s) Trimite fișierele (aceeași condiție). 3. (18 s) Organizatorul aprobă scanarea (dacă e `primita`).
4. (74 s) Nimic de făcut: echipa de conținut își scrie brief-ul. 5. (84 s) Nimic de făcut: generatorul local dă șase variante.
6. (94 s) Dacă nu au fost trimise deja (memoria `clips` goală) și există un model gata: se trimit **toate șase** variantele ca clipuri jackpot, cu brief-ul (piesa, atmosfera, tema din 4.10, platformă `tiktok`, limbă `ro`, tonurile `pov`, `reactie`, `trend`, `povestea`, `behind`, `fan`, număr 6), creierul `local` și variantele generate local pentru artist, **prima cu hook-ul editat** („Vara începe cu <numele artistului>”, tăiat la 60 de caractere); id-urile clipurilor se notează în memorie (`clips`).
7. (106 s) Șeful aprobă primele trei clipuri care sunt încă `trimis`. 8. (116 s) Aprobă ultimele trei. 9. (126 s) Programează fiecare clip aprobat, al `i`-lea la `i + 1` ore de acum (simulat).
Rezultat: șase clipuri aprobate și programate; nimic nu se publică. Scenariul nu are condiții de așteptare.

**Scenariul 19: „Evacuare parțială a sectorului scenei mari”** (EXERCIȚIU). Blocat: „O evacuare este deja în curs. Încheie-o întâi din Event Control.” dacă o evacuare e activă; altfel „Structura nu e încărcată. Apasă „Pornește de la zero”.” dacă lipsește `scena-1` sau nu sunt posturi. Actorul exercițiului este proprietarul (etichetă „Regie (exercițiu)”), cu un secret propriu al rulării pentru semnarea celor două confirmări.
1. (0 s) Dacă nu e o evacuare activă: ceasul de control se pune seara (ca la scenariul 16, dar se ține minte decalajul de dinainte în memorie, `clock_before`); apoi platforma calculează planul pentru sectorul scenei, cu motivul `exercitiu`, și cere confirmarea; jetonul se ține în memorie (`token`). Nu pornește nimic.
2. (10 s) Dacă nu e o evacuare activă și există jeton: a doua confirmare pornește evacuarea; evacuarea se accelerează de 15 ori; id-ul ei se ține în memorie (`evacuation`). Bannerul apare peste tot ca exercițiu; participanții primesc un anunț marcat „exercițiu”.
3. (22 s) Cererile către echipe se așază (se răspunde simulat pentru cei care nu răspund).
4. (45 s) Se așază din nou.
5. (70 s) Dacă o evacuare e activă și e exercițiu: se cere încheierea și se confirmă (cele două confirmări), apoi ceasul de control se pune la decalajul memorat. Dacă evacuarea nu e exercițiu, nu se atinge.
6. (82 s) Nimic de făcut: jurnalul de incident păstrează tot (cine a cerut, cine a confirmat, cine a fost trimis, ce a răspuns fiecare, când s-a încheiat), cu export CSV și variantă de tipărit.
Rezultat: evacuarea nu mai e activă, anunțul retras, oamenii la posturi, ceasul la loc.

**Scenariul „Seara grea”** (pregătit): un singur pas, la 0 s, care pregătește seara (5.7).

### 5.6 Procedurile live (scenariile 8 până la 15)

Fiecare procedură parcurge, prin aceleași funcții ca registrul deciziilor (modulul [06](06-structura-decizii.md)), cinci pași. Distribuția (4.5) alege postul care observă, primul responsabil, cei informați și deciderii, la punctul de lucru al procedurii (sau din clădirea de comandă). Regulile fiecărui pas (toate lasă neatins ce a făcut deja un om):

1. (0 s) Postul care observă anunță situația (scrie o linie în jurnal și un semn în „Ce arde azi”).
2. (6 s) Dacă memoria rulării nu are încă o decizie: primul responsabil preia și scrie **propunerea de decizie**, cu variantele procedurii (4.5); id-ul deciziei se ține în memorie (`decision`). Dacă decizia există deja, nimic.
3. (12 s) Dacă decizia există și nu e hotărâtă: posturile de coordonare sunt informate (mesaje și sarcini simulate către ele).
4. (20 s) Dacă decizia există și nu e hotărâtă: deciderul hotărăște, în limitele mandatului, cu varianta aleasă din distribuție (indexul „Aleasă”) și motivul din distribuție („De ce”); se creează sarcinile procedurii.
5. (28 s) Dacă decizia e hotărâtă: se arată înregistrarea (ce a cerut procedura să se consemneze).
Dacă între timp un om a hotărât decizia din registru, pașii 3 și 4 nu fac nimic, iar pasul 5 arată înregistrarea omului.

### 5.7 „Seara grea”: pregătire, închidere, oprire

Scenariul pregătit `seara-grea` are un titlu „Seara grea” / The hard evening, un rezumat și un singur pas (în catalogul 4.4.20). Rezumatul și propoziția sunt cele din tabel.

**Pornirea** (din Regie nu apare; vine de la telecomandă sau din id): 

1. Dacă lipsește oricare dintre punctele de lucru `poarta-1`, `bar-6`, `sector-1`, `sector-2`, `punct-info-3`, sau nu sunt posturi, scenariul e blocat cu „Structura nu e încărcată. Apasă „Pornește de la zero”.” și nu se face nimic.
2. Se rețin: sursa de date era Live? comutatorul `clock_paused` era activ (și momentul simulat la care era ținut ceasul)? Dacă era activ, se dezactivează (de către `regie`); dacă sursa era Live, se trece pe simulare.
3. Decalajul de dinainte (`prev_offset_min`) este cel al serii vechi dacă una era pornită, altfel decalajul curent al ceasului demo. Dacă o seară era pornită, se scoate acum (curățarea din 5.7, „Oprirea”, în marca ei, cu decalajul pus la valoarea de dinainte).
4. Marca noua e `seara-grea:<momentul pornirii ISO>`. În interiorul ei (deci tot ce se scrie primește marca):
   1. Se șterg oamenii trimiși undeva (toate trimiterile) și toate cererile către oamenii de pe teren.
   2. Ceasul demo se pune pe joia festivalului, minutul 1305 (4.6).
   3. Se pornește un șuvoi în `sector-2`: puterea = `0,9 − umplerea prognozată a sectorului la un minut în viitor` (0,7 dacă nu se găsește), limitată între 0,08 și 0,5; ca și cum ar fi început cu 4 minute în urmă.
   4. Cei cinci agenți de intervenție (4.6) se pun de serviciu la `punct-info-3` ca posturi de execuție ale departamentului securitate (copiate după primul post de execuție al departamentului, în ordinea numerică a id-urilor, fără cele `46i.`); dacă departamentul nu are niciun post de execuție, echipa e goală.
   5. Se alege **stewardul**: dintre posturile de execuție ale departamentului crowd management care sunt acum de serviciu, în ordinea numerică a id-urilor, cel de la `sector-1`, altfel primul. Dacă există, depune un raport de teren: fel `incident`, loc `sector-1`, gravitate 2, textul din 4.6, prin aceeași ușă ca orice raport de teren (modulul 14).
   6. Se scrie înregistrarea `evening` (4.7), lista `gate_jams` și lista `stock_counts` (4.7), apoi linia `control.evening_started` (4.11).
5. Pasul se numără; rularea devine `terminat` imediat (pornirea pregătită face pașii scadenți pe loc).

**Închiderea buclelor** (la fiecare sondaj live, nu scrie nimic înainte de moment): 

- *Poarta*: dacă `gate_relieved_at` nu e setat și, dintre trimiterile făcute de la pornire, cel puțin una merge către `poarta-1`, iar toate acelea au ajuns (momentul plecării plus timpul de mers dintre locul de plecare și poartă, modulul 08), se scrie `gate_relieved_at`, o linie `control.gate_relieved` cu eticheta „Cei <n> au ajuns la <numele porții>: coada începe să scadă.” (sau, la un singur om, „Ajutorul a ajuns la <numele porții>: coada începe să scadă.”), iar de la acel moment coada scade în model. Engleza: „All <n> have arrived at <poartă>: the queue is starting to fall.” (în test: „All 3 have arrived at Intrarea de nord-vest: the queue is starting to fall.”).
- *Incidentul*: dacă `closed` nu e setat și, dintre trimiterile de la pornire către `sector-1`, cele cu cel puțin un post de securitate au ajuns toate (cel puțin una există), raportul stewardului se scoate din raporturile de teren, cei trimiși sunt readuși la posturi, `closed` se scrie cu `{at, report, by_post_ids}` și apare linia `control.incident_closed`. Raportul scurt (în română): „Incident de securitate rezolvat la <numele punctului>. Persoana a fost însoțită la punctul medical. Fără pagube. A intervenit o echipă de <n> agenți de securitate: <numele celor n, despărțite prin virgulă și spațiu>.” Engleza: „Security incident at <punct> resolved. The person was accompanied to the medical point. No damage. Handled by a team of <n> security agents: <nume>.” Fără detalii medicale și fără nicio descriere a persoanei.
- Verificarea întoarce câte bucle a închis (0, 1 sau 2). Cu poarta ajutată de trei oameni de la porțile îndepărtate, ultimul ajunge în aproximativ 70 de secunde; echipa de securitate, trimisă la secunda 10 a serii, a ajuns până la secunda 45 (bucla incidentului se închide atunci).

**Oprirea** („Oprește seara grea” de pe telefon; la pornire din nou se face doar partea de curățare):

1. În marca rulării: se șterg șuvoaiele serii, trimiterile, pârghiile, reaprovizionările și acțiunile tratate făcute **după pornire**, decalajul ceasului rămâne cel de acum până la pasul 3, `gate_jams`, `stock_counts` și `evening` se șterg; din starea terenului se scot raportul serii și orice raport sau cerere făcute după pornire; cererile de marfă făcute după pornire și livrările lor se șterg; echipa de intervenție dispare (cele cinci posturi `46i.` se șterg).
2. Se retrag din registre cele făcute în marca rulării (REG-51, REG-53, REG-54, REG-55): sarcinile cu marca se șterg; mesajele cu marca se șterg, firele cu marca se șterg, firele mai vechi revin la ultimul mesaj de dinainte, iar „citit până la” al fiecărui cititor se aduce sub numărul real de mesaje; deciziile cu marca se scot din registru și se pun întregi în jurnal (`decision.withdrawn`), cu excepția celor cu efect durabil.
3. Decalajul ceasului se pune la `prev_offset_min` prin ușa ceasului (deci jurnalul spune că ceasul s-a mutat).
4. Dacă sursa de dinainte era Live, se pune la loc. Dacă ceasul era ținut, comutatorul `clock_paused` se activează din nou (de către `regie`) și i se scrie exact `frozen_ms` de dinainte.
5. Linia `control.evening_stopped` cu cifrele retragerii (4.11).
Rezultat: `evening` dispare, `gate_jams` și `stock_counts` dispar, oamenii trimiși se întorc, ecranul „evening” din vedere e nul, nimeni din `46i.` nu mai e pe teren sau nu mai poate fi trimis.

### 5.8 Peretele: calculul stării (la fiecare sondaj)

Intrare: scenariul ales (id sau nimic), dispunerea (text), momentul de acum. Pași:

1. Dispunerea: `eveniment` dacă textul e exact acesta, altfel `scenariu`.
2. Scenariul arătat și rularea lui (REG-20). Dacă nu e niciun scenariu: panourile (cele două ale dispunerii `eveniment`, altfel niciunul), `run` nul, `scenario` nul, `step_index` 0, `current` nul, `next` nul, `done` fals.
3. Evacuarea: dacă o evacuare e în vigoare (activă la acest moment), `evacuation` are zona, dacă e exercițiu și minutele scurse (4.3); altfel nul. Se completează la **orice** scenariu și dispunere.
4. Panourile: cele din distribuția scenariului (sau cele două ale dispunerii `eveniment`), fiecare cu adresa calculată **acum** (adresa unui panou poate depinde de date, de exemplu pagina incidentului abia după raportul artistului).
5. `step_index` = pașii făcuți ai rulării (0 dacă nu e rulare); `done` = există rulare și nu e `in_curs`; `current` și `next` după REG-21; actorii și `watch` se mută după REG-22.
6. Se întoarce `run` (cu cele 5 câmpuri, fără `data`), `scenario` (`id`, `title`, `summary`, număr de pași), restul.

Pentru `scena_wall` rularea, dacă e automată și un pas e scadent, se avansează înainte de calcul (REG-06).

### 5.9 Comutatoarele, limba lui QM și stările cerute de ele

Regulile sunt în 5.1 (REG-30 până la REG-37), iar contractul datelor în [02](02-magazie-date.md), DAT-47 până la DAT-59. Efectul fiecărui comutator în aplicație:

| Comutator | Unde se simte | Efect |
|---|---|---|
| `ai_off` | clientul modelului (QM, asistentul de bilet, „Ce arde azi”, oferte, citirea documentelor) | nimic nu mai cheamă modelul; fiecare răspunde cu varianta fără model și spune asta pe ecran (de exemplu nota de bilet „oprite de organizator”) |
| `voice_off` | ruta vocii și QM | QM vorbește cu vocea browserului; nimic nu se mai trimite la ElevenLabs |
| `emitter_off` | ruta emițătorului | REG-34 |
| `clock_paused` | ceasul de control | REG-33 |
| `read_only` | toate scrierile sesiunilor cu rol | REG-35 |

Comutatoarele se citesc de oriunde, chiar din cod care nu are magazia la îndemână (clientul modelului, ruta vocii): fiecare instanță ține în memorie o copie a lor (și a limbii lui QM), reîmprospătată la fiecare citire a magaziei și la fiecare schimbare; deci o instanță care nu a văzut schimbarea o află la prima cerere următoare.

**Limba lui QM** („QM vorbește”): înseamnă limba în care QM răspunde în text și cu vocea pe Event Control, oricare ar fi limba site-ului; QM înțelege româna și engleza în ambele. Implicit engleza. (Detaliile răspunsului și ale vocii sunt în [10 QM](10-qm.md).)

### 5.10 „Starea scenei”: ce se calculează

Detaliul cheilor e în REG-40 și în 3.3; formulele:

- **Mărimea datelor**: lungimea textului JSON al instantaneului magaziei, în octeți; afișată în KB (împărțit la 1024, zero zecimale). **Înregistrări**: suma intrărilor tuturor colecțiilor. **Jurnal**: intrările din rând plus cele arhivate.
- **Verificarea rapidă a magaziei**: pe Supabase, o cerere de verificare (timp în ms); pe fișier sau memorie, mereu „răspunde (0 ms)”. **Versiunea**: a copiei locale pe Supabase, altfel „nu se numără aici”.
- **Jurnalul vechi** (doar Supabase): `fallback` dacă tabelul jurnalului e căzut (15 minute, ca la REG-39), `ok` dacă s-a arhivat ceva sau tabelul a răspuns vreodată, altfel `idle`.
- **Chei**: „setată” numai dacă variabila de mediu (`ANTHROPIC_API_KEY`, respectiv `ELEVENLABS_API_KEY`) are o valoare nevidă; valoarea nu se pune niciodată în răspuns. Magazia e mereu „configurată”.
- **Servicii**: pentru `store`, `anthropic`, `elevenlabs`: ultima reușită, ultima cădere și clasa erorii (REG-39 spune când e „căzut”); instanța le ține în memorie. Clasa unei erori se alege din câmpul `kind` dacă e una din cele zece clase; altfel din numele erorii (conține „timeout” sau „abort” → `timeout`; „connection”, „fetch” sau „network” → `network`; „conflict” → `conflict`) sau din codul HTTP (429 → `rate_limit`; 401 sau 403 → `auth`; 500 și peste → `server`; alt 4xx → `bad_request`); altfel `other`. Niciodată mesajul erorii.
- **Model**: apelurile din ultima oră pe această instanță (`total`, `failed`, `fallback`; se păstrează cel mult 2000).
- **Emițătorul**: din starea 4.8 (`running`, `last_tick_at`, `sent_total`, `failing` dacă `last_error` e nenul).
- **Ceasul**: REG-42.
- **Copiile**: ultimele 3, cele mai noi primele.
- **Nivelul**: REG-38. Indicatorul din antet folosește varianta scurtă (`?nivel=1`), care întoarce `{level, reasons}` din ce știe instanța: `reasons` e o listă cu `switch:<id>` pentru fiecare comutator activ, `failing:store`, `failing:anthropic`, `failing:elevenlabs`, `failing:journal` pentru serviciile căzute.

### 5.11 Repetiția și planul B

Acest modul nu adaugă cod pentru repetiție în afara spectacolului de browser 29 și a planului B, dar documentele de repetiție sunt parte din contract: demo-ul trebuie să poată fi repetat și să aibă un plan B.

**Repetiția automată (spectacolul 29).** O singură sesiune de browser, fără reset între pași, cu fiecare pas cronometrat: 8 secunde pentru o navigare sau o acțiune, 12 secunde pentru un răspuns QM fără cheie; pașii peste buget fac testul să pice, după ce tabelul „Rehearsal timing” (număr, pas, secunde, buget, „OVER” unde e cazul, total) e tipărit și scris. Ordinea (7.21): parola; turul de 14 pași; Event Control cu QM (o întrebare și două comenzi într-un mesaj, apoi „Da”); oamenii care pleacă pe hartă; camera simulată la 9 iulie, 17:30; Integrare cât emițătorul trimite; trecerea clientului din platformă; fiecare comutator pornit și oprit, cu pagina folosibilă; copia, „Pornește de la zero” și „Adu înapoi”. Același spectacol rulează pe planul B, cu adresa de bază schimbată.

**Lista de repetiție pe zi (documentul „Repetiție și plan B”).** În scurt, ca să poată fi refăcută:

- *Seara dinainte*: laptop încărcat și la priză, actualizări automate oprite; telefon încărcat, cu baterie externă, blocarea ecranului la maximum, „Nu deranja”; verificat care variantă a aplicației e online (aspectul închis); planul B construit și pornit o dată; telecomanda încercată pe planul B (neîncercată de nimeni la data documentului); repetiția completă și cea scurtă, cu cronometrul în mână; artistul cap-coadă o dată (acord, poză, voce, „Generează proba”, „Aprobă proba”, un bilet cumpărat, clipul pe bilet); clipurile de rezervă verificate; plafonul de 30 de generări de clipuri pe zi nu se consumă dimineața; cheile arătate ca „cheie setată” în „Starea scenei”; acordul artistului demo retras ca să se poată da din nou pe scenă.
- *O oră înainte*: rețeaua sălii verificată de pe laptop și telefon, cu hotspot pregătit (de preferat pe un al doilea telefon); „Starea scenei” verde; sunetul laptopului la boxe, cu o întrebare de probă; ecranul citit din fundul sălii (text gri și butoane cyan pe proiector); Event Control pe proiector, harta plată dacă 3D e lentă; planul B pornit într-o fereastră de terminal ascunsă; un cod QR scanat cu alt telefon pe rețeaua sălii; zece minute fără întrebări către QM (limita e de 60 de întrebări la 10 minute).
- *Cinci minute înainte*: laptopul pe `/prezentare/ecran` cu butonul „Acest ecran urmează telecomanda”; telefonul pe telecomandă, cu lungimea aleasă („Întreagă” sau „Scurtă”); o apăsare de probă („Înainte”, slide-ul „Seara grea”, telefonul spune „Ecranul a urmat”), apoi „Oprește prezentarea”; „Starea scenei” verde cu „Comutatoare active: niciunul”; seara grea oprită; artistul demo fără acord; sunetul pornit; ecranul laptopului nu adoarme.
- *Pe scenă*: ordinea pașilor e cea a documentului de pitch (22 de pași, două lungimi: întreagă, scurtă cu pașii 1, 2, 4, 5, 10, 11, 13, 21, 22). Seara grea: la pasul 4 se apasă „Pornește seara grea: festival plin, trei probleme”; telefonul spune „Seara grea e pe ecran: joi, 21:45, trei probleme. Totul e simulat.”; apăsat din nou, o ia de la capăt; ordinea butoanelor: poarta (un buton), barul (întrebarea, apoi comanda), scandalul (raportul, securitatea, înapoi la hartă); nu se mută „Ceas demo” cu mâna cât e pornită; „Oprește seara grea” la tranziția spre conținut (pasul 8) sau după prezentare.
- *Timpi măsurați* (1 decembrie, pe laptop, fără internet): intrarea cu parola 1 s; Event Control se deschide în 1 s; QM răspunde la o comandă în 1 până la 2 s fără model; oamenii pleacă pe hartă după o comandă în 3 până la 4 s; o comandă de cumpărare până la comanda făcută 3 s; planul B pornește în aproximativ 5 secunde. Ceilalți timpi (apăsare pe telefon până la laptop, proba artistului, clipul juratului, trecerea la planul B) sunt „de măsurat de prezentator”.
- *Dacă ceva nu merge* (o linie fiecare): telefonul spune „Ecranul nu a răspuns încă” → verifici laptopul; dacă nu s-a schimbat, reapeși „Acest ecran urmează telecomanda”; „Telefonul nu ajunge la server” → date mobile, altfel conduci de pe laptop cu mâna; „Doar proprietarul poate folosi telecomanda” → intri din nou cu parola; seara grea nu apare → reapeși butonul, iar la „Structura nu e încărcată” apeși „Pornește de la zero” în Regie; QM cere confirmare → „Da, confirmă”; QM lent → comutatorul „Fără model (Claude)” (cele patru fraze ale serii grele merg și așa); QM nu se aude → sunetul laptopului, apoi „Fără vocea ElevenLabs”; „Prea multe cereri” → ai trecut de 60 de întrebări în 10 minute, treci la conținut sau la planul B; harta lentă → harta plată; pagină goală → reîncarci o dată, apoi „Starea scenei”, apoi planul B.
- *După*: retrasul acordului artistului, oprirea serii grele și a prezentării, rotirea cheilor (inclusiv cea de clipuri), plafonul de cheltuieli, curățenia.

**Planul B pe laptop (descris în cuvinte).** Un script de pornire (comanda `npm run scena:plan-b`) pornește **aceeași aplicație**, din varianta construită pentru producție, pe laptop, **fără internet și fără nicio cheie**, la `http://localhost:4410` (portul se poate schimba între 1024 și 65535; dacă e ocupat, scriptul refuză). Ce face, în ordine: verifică portul; construiește aplicația dacă nu există o construcție sau sursele sunt mai noi; face o copie nouă a datelor de pornire într-un folder propriu (copia rulării anterioare se păstrează o generație); pornește serverul pe `localhost` cu folderul de date arătând spre copie; așteaptă (cel mult două minute) să răspundă pagina cu parolă; tipărește „PLAN B is up” cu adresa, datele, parola obișnuită (cea a aplicației online, citită dintr-un fișier local, niciodată tipărită), faptul că nu e internet (QM răspunde din reguli, vocea e a browserului, nu e model și nici bază de date) și fișierul de jurnal al serverului; se oprește cu Ctrl+C.
- Datele de pornire: implicit „seed” (ce dă „Pornește de la zero”) sau o copie numită, păstrată în folderul de copii al planului B; comenzile `list` (arată copiile) și `save <nume>` (păstrează datele ultimei rulări sau un fișier „Adu înapoi” ca copie numită; numele are litere, cifre, punct, liniuță sau liniuță de jos, nu `seed`).
- Cheile care cer rețea sunt puse **goale** (modelul, vocea, Supabase, cheia magaziei, secretul de cron), deci QM răspunde din reguli, vocea e a browserului, datele sunt copia; secretele de sesiune ale rulării sunt aruncate la oprire; emițătorul are o cheie proprie, de rulare.
- Un paznic (încărcat la pornirea serverului) **refuză orice conexiune către altă mașină** decât laptopul și o scrie într-un fișier de refuzuri; la oprire se tipărește câte au fost. Scriptul nu citește și nu scrie niciodată fișierul de date de dezvoltare și verifică înainte și după că a rămas neschimbat.
- Ce nu merge pe planul B: nimic nu pleacă pe internet (niciun clip nou de la HeyGen, QM din reguli, vocea browserului); telefonul nu poate ajunge la planul B (adresa `localhost` e doar a laptopului), deci acolo se conduce de pe laptop, cu mâna sau cu `/telecomanda` într-o a doua fereastră care nu e pe proiector. Ce merge: harta, seara grea, cele patru fraze pentru QM, slide-urile, campania, Bucla, Frontrow.
- **Trecerea la planul B în sub un minut** (de repetat cu cronometrul): fereastra de terminal cu planul B e deja deschisă; pe laptop deschizi `http://localhost:4410` și intri cu aceeași parolă; deschizi `/prezentare/ecran` și butonul de urmărire, iar într-o a doua fereastră `/telecomanda` și sari la pasul la care erai din „Toți pașii”; dacă erai în seara grea, o pornești din nou (datele planului B sunt o copie, seara nu e pornită acolo); spui juriului într-o frază: „Arătăm copia locală, aceeași aplicație.” Juriul vede adresa `localhost:4410`, QM din reguli cu vocea browserului, niciun clip nou, datele ca o copie (ce s-a făcut online nu e acolo).

## 6. Integrări și cazuri limită

### 6.1 Servicii externe, API-uri de browser, variabile de mediu

| Ce | Folosit pentru | Detalii |
|---|---|---|
| Magazia de date ([02](02-magazie-date.md)) | rularea, comutatoarele, starea, copiile | citită la fiecare deschidere de pagină; o magazie căzută dă 503 pe rutele API și eroarea generală pe pagini |
| GraphQL (`/api/graphql`) | operațiile scenariilor, peretele, sondajul live | 5.4.1 |
| Ușa de ingestie (modulul 22) | emițătorul | apelată **în același proces**, la o adresă fixă care nu se accesează niciodată; nimic din cererea apelantului nu decide încotro merge cheia |
| `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY` | doar prezența (nevidă sau nu) se arată în „Starea scenei”; valoarea nu se pune niciodată în răspuns, jurnal sau pagină | cheia lipsă = „cheie lipsă”; scenariile merg fără ele |
| `SCENA_EMITTER_KEY` | cheia producătorului demo `demo-emitter` pentru emițător | lipsa ei: în producție 503 „not_configured”; în afara producției se folosește cheia de dezvoltare |
| `SCENA_PASSWORD`, `SCENA_SESSION_SECRET` | sesiunea proprietarului și a rolurilor | modulul 01; planul B le citește din același loc ca aplicația online |
| Variabile ale planului B (doar nume) | `SCENA_DATA_DIR`, `SCENA_PERSIST`, `PORT`, `SCENA_OFFLINE_LOG`, `SCENA_QUEUE_SECRET`, `SCENA_TEREN_KEY`, `SCENA_INGEST_KEYS`, `SCENA_ISSUER_KEYS`, `SCENA_EMITTER_KEY`; puse **goale**: `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SCENA_STORE`, `SCENA_STORE_ACCESS_KEY`, `CRON_SECRET` | 5.11 |
| API-uri de browser | `fetch` (cu `cache: no-store`), `setTimeout`, `setInterval`, `document.hidden` și `visibilitychange`, `window.history.replaceState`, `window.matchMedia` (tab-urile), `window.dispatchEvent` cu evenimentul `scena:ops-changed`, `toLocaleString` și `toLocaleTimeString` cu limba site-ului, iframe-uri cu `name="perete"` | |

Timpi: sondajul peretelui 2000 ms; bătaia emițătorului 3000 ms (50 ms când mai e de recuperat); blocajul emițătorului se arată după 120 000 ms fără progres; indicatorul „Sistem” se reîmprospătează la 15 000 ms; bannerul de doar-citire la 10 000 ms; un serviciu e „căzut” 15 minute după ultima cădere; bugetele repetiției 8 s și 12 s; antrenarea simulată a unui model 6 s plus 45 s.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Se pornește un scenariu cât altul rulează | `ALREADY_RUNNING`, nimic nu se schimbă; butoanele Regiei sunt dezactivate |
| Un scenariu manual și ceasul trece de orele pașilor | nu se mișcă; doar „Pasul următor” avansează |
| Nici un ecran nu e deschis la un scenariu automat | rularea stă pe loc; la următorul sondaj se fac toți pașii scadenți, în ordine, într-un singur apel |
| Sondajul vine la secunda exactă a unui pas | pasul se face (limita e „mai mare sau egal”) |
| Un pas aruncă o eroare | se numără, eticheta din jurnal spune „ (nu a reușit: …)”, scenariul merge mai departe |
| Un om a făcut deja pasul în panou (anunțul artistului, hotărârea, sarcinile, acțiunea din Event Control) | pasul nu repetă și nu înlocuiește; se numără; jurnalul nu are linii duble (`artist.reported` rămâne unul) |
| Anunț al artistului făcut de om înainte de primul pas, în „întârzie” | scenariul merge mai departe cu anunțul omului: hotărârea mută concertul cu minutele omului (de exemplu 45) |
| Hotărâre luată de un om înainte de pasul 3 al scenariului 1 | rămâne a omului (de exemplu „înlocuiește cu Formația Ceasul Verde”); fanii aleg doar dintre variantele lui; raportul se rezolvă la capăt |
| Scenariile cu artistul după ce programul a fost schimbat sau când artistul așteaptă deja un răspuns | `BLOCKED` cu motivul; după „Pornește de la zero” merg din nou |
| Pasul Studio „modelul e gata” înainte ca antrenarea să se fi terminat | nu se face și nu se numără; Regie arată motivul; la „Pasul următor” `STEP_WAITING` |
| Acordul artistului retras în scenariul 17 | motivul „Acordul a fost retras, …”; singura ieșire e „Oprește” |
| Un panou al peretelui își schimbă adresa la mijlocul rulării (apare raportul) | doar acel cadru se reîncarcă |
| Peretele deschis cu scenariu necunoscut sau dispunere ciudată | nu aruncă: scenariul e nul, dispunerea `scenariu` |
| Un organizator deschide peretele | cardul „Peretele cere sesiunea cu parola” cu legătura către Regie |
| Un organizator cere `scena_wall` | nul, fără eroare (și 403 la verificarea pe operație) |
| Sondajul peretelui eșuează | pilula „conexiune întreruptă”, starea veche rămâne |
| Schimbi scenariul sau dispunerea cât un sondaj e pe drum | răspunsul vechi se aruncă |
| Evacuare în vigoare cât rulează orice scenariu | bannerul se arată pe perete |
| Un comutator e schimbat de non-proprietar | refuz, nimic nu se scrie, nicio linie de jurnal |
| Un comutator e „pornit” când e deja pornit | nu se scrie nimic, `at` rămâne vechi |
| `read_only` pornit, un organizator pornește un scenariu | 423 (GraphQL) sau eroare în acțiune; nicio rulare nu apare; proprietarul pornește |
| `read_only` pornit, o instanță care nu l-a văzut | îl învață din rândul de date la prima cerere următoare |
| „Pornește de la zero” sau „Adu înapoi” cu comutatoare active | comutatoarele rămân așa cum sunt |
| Emițătorul și comutatorul „fără emițător” | activarea oprește emițătorul; „start” și „tick” dau 409; `stop` și `status` merg |
| Bătaia vine cu emițătorul oprit | 409 `not_running` |
| Un lot de evenimente primește un răspuns de eroare | cursorul nu se mută, `last_error` spune „Endpointul a răspuns <cod> (<cod eroare>).”, răspunsul e 502 |
| Evenimente respinse de ușă | rămân în `last_error` ca „<n> evenimente respinse de endpoint.”, cursorul se mută |
| Pagina Regie se închide cu emițătorul pornit | bătăile se opresc; emițătorul rămâne „Pornit” pe server până cineva îl oprește sau redeschide pagina |
| Seara grea pornită de două ori la rând | a doua o ia de la capăt, fără să uite ce are de pus la loc |
| Seara grea cu sursa Live și ceasul oprit | trece pe simulare, pornește ceasul; la oprire pune la loc ambele |
| Seara grea oprită când nu era pornită | nu are ce opri (`NOT_RUNNING` pe calea scenariului; „fals” pe cea directă) |
| Seara grea, post de securitate sau echipă lipsă | echipa e goală, raportul nu se închide niciodată singur (nu are cine ajunge); nu aruncă |
| Seara grea, structură neîncărcată | blocată cu „Structura nu e încărcată. Apasă „Pornește de la zero”.” |
| Un scenariu pregătit pornit cât rulează un altul | nu-l oprește și nu-i schimbă rularea; scrie „Pregătit, pe lângă scenariul care rulează.” |
| O seară grea poartă efecte de durată (un anunț, o evacuare) | decizia rămâne în registru, marcată „luată într-o simulare încheiată” |
| Un fir mai vechi decât seara primește un mesaj în seară | la oprire revine la ultimul mesaj de dinainte |
| Starea scenei cere un cumpărător, e-mail, cheie | nu apar niciodată în răspuns |
| Planul B: portul e ocupat sau copia numită nu există | scriptul refuză cu un mesaj și nu pornește nimic |
| Planul B: lipsește parola | scriptul refuză; nu tipărește niciodată parola |
| Telefonul față de planul B | nu poate ajunge (adresa `localhost` e doar a laptopului) |

### 6.3 Precizări

Aceste precizări **câștigă** peste orice alt text din fișier, dacă ar părea să difere.

1. **Câte scenarii sunt.** Sunt **19** în lista Regie. Un test are în nume „optsprezece”, dar numără 19: codul și testele spun 19, iar documentul le urmează.
2. **Unde trăiește „Seara grea”.** Nu e în lista Regie, nici în selector, nici în ghid. Se pornește prin id (de la telecomandă, modulul 34, sau prin motorul scenariilor) și are curățare. Un scenariu cu curățare se poate porni din nou oricând.
3. **Cine pornește ce.** Pornirea, pasul și oprirea sunt ale organizatorului și ale proprietarului. Peretele, comutatoarele, limba lui QM și starea sunt doar ale proprietarului. Emițătorul e al ambelor.
4. **Ce se traduce.** Toate textele scenariilor (titluri, rezumate, etichete, propoziții, decizii, titluri de panou, motivele de blocare și de așteptare, „Pasul n s-a făcut.”) trec prin glosarul scenariilor; un text care nu e în glosar rămâne neschimbat. Nu au engleză în glosarul scenariilor, deci apar în română în ambele limbi: mesajele motorului `SCENARIO_NOT_FOUND`, `BAD_MODE`, `ALREADY_RUNNING`, `NOT_RUNNING`, `NOT_MANUAL`; „Rolul tău nu are voie să facă asta.”; „Cue Drop este în modul doar-citire: …”; etichetele jurnalului „A pornit, automat.”, „A pornit, pas cu pas.”, „Scenariul s-a terminat.”, „Oprit după <n> pași.”; textele emițătorului care nu sunt în dicționar („Emițătorul rulează, dar nu a trimis niciun eveniment de 2 minute, …”, „Nu pot ajunge la server.”, „Răspuns <cod>.”, „Endpointul a răspuns …”). Etichetele jurnalului „Seara grea a pornit (simulare).” și cea de oprire au engleză în glosarul ecranului de control (modulul 08), nu în cel al scenariilor.
5. **Ghilimelele.** În română ghilimelele sunt „ ”; în engleza glosarului scenariilor sunt curbe “ ” (se copiază așa). Titlurile de posturi și etichetele variantelor procedurilor rămân neschimbate în engleză (ale organigramei).
6. **Prima literă mică.** La procedurile live, în rezumat și în propoziții, textele din document sunt puse cu **prima literă** mică, nimic altceva. De aceea apare „iT, ticketing, crowd management, Event Control” în loc de „IT, …”; asta e comportamentul din aplicație și rămâne, ca textul din glosar să se potrivească litera cu litera. Dacă îl corectezi, corectezi și glosarul.
7. **Ora scenariilor.** Pașii se socotesc din `started_at`, în ceasul serverului la momentul sondajului, nu din ceasul simulat al scenei. Doar „Seara grea” și scenariile 16 și 19 mută ceasul de control (decalajul), nu momentul în care se socotesc pașii.
8. **Cine e „regie” în date.** Hotărârile scenariilor poartă `organizator:regie`; liniile de jurnal ale scenariilor `regie`; acțiunile de comutator `owner`. Comutatorul `clock_paused` pus la loc de seara grea are `by` egal cu `regie` (singurul caz în care un comutator nu e al lui `owner`; apare doar la o seară pornită cu ceasul oprit).
9. **Regie nu avansează singură.** Pagina `/regie` nu are un cronometru propriu: ea se reîmprospătează prin sondajul live al cadrului (modulul 03), care mută și scenariile automate. Un scenariu automat merge deci oricât timp cât există **un** ecran deschis care sondează.
10. **Locul unde se citește „Starea scenei”.** Starea e a instanței: o altă instanță a serverului are cifrele ei. Copiile și datele magaziei sunt comune; contoarele de apeluri, sănătatea serviciilor și momentul pornirii sunt ale instanței.
11. **Textul „Despre această pagină”** al lui `/regie` conține două paragrafe, iar al doilea are, pentru non-proprietar, încă o propoziție (3.1.1). 
12. **Resetarea nu face parte din acest modul.** Regie găzduiește panoul din [04](04-start-reset.md); „Pornește de la zero” șterge și rularea curentă, dar nu comutatoarele.
13. **Telefon sub 768 px.** `/regie` și `/regie/perete` rămân folosibile pe telefon (tab-uri, panouri unul sub altul); „Stare” pune coloana laterală sub conținut.
14. **Ce nu e deliberat în acest modul.** Nu există un buton de pornire pentru „Seara grea” pe Regie; nu există o pagină de listare a rulărilor trecute (doar ultima); nu se păstrează istoricul rulărilor în afara jurnalului.

## 7. Criterii de acceptare

Toate testele de mai jos se scriu cu datele din 4.10 și din 4.4; „proaspăt” înseamnă datele de pornire complete ale aplicației.

### 7.1 Grupul de teste «scenariile, de la cap la coadă, pe un ceas simulat»

- Dacă pornești „Artistul nu mai poate ajunge” și lași ceasul să treacă până se termină, atunci rularea e `terminat` cu 10 pași, raportul artistului e `rezolvat` cu hotărârea `anuleaza` de `organizator:regie`, slotul are schimbarea `anulat`, toate sarcinile echipelor sunt `gata`, există 12 alegeri de fani din cele trei feluri, cele de rambursare au un caz „needs_human”, biletele cresc cu 12, jurnalul are `artist.reported`, `incident.decided`, `incident.notified`, `team.task_created`, `team.task_status`, `incident.resolved`, `fan.chose`, `scenario.finished`, și semnalul de incident dispare din „Ce arde azi”.
- Dacă pornești „Artistul întârzie două ore” și îl termini, atunci slotul e de la `2027-07-08T23:30` la `2027-07-09T01:00` cu schimbare „mutat”, transporturile pleacă la `2027-07-08T22:30` și `2027-07-09T01:15`, sunt 5 `incident.notified`, 4 alegeri `beneficiu`, iar raportul e `intarziere` cu 120 de minute, `rezolvat`.
- Dacă pornești „Lansare cu boți” și o termini, atunci lansarea e oprită, există un `launch.started` și un `launch.stopped`, cel puțin 90 de `queue.joined`, cel puțin o `queue.admitted`, peste 20 de încercări, toate cele oprite au motive, iar comenzile sunt peste 8.
- Dacă pornești „Un clip explodează”, atunci după primul pas ținta din memorie e primul participant de sub Top 10; după 60 de secunde rularea e `terminat`, ținta e în Top 10, are `tickets_brought` 1 și rang cel mult 5, există cel puțin 3 `clip.snapshot`, un clip în plus are moderarea `flagged`, apare un `clip.flagged`, iar „Ce arde azi” are un semnal „clipuri:moderare”.
- Dacă pornești „Se schimbă o regulă”, atunci contradicția `checkin.fee` există la început și dispare la sfârșit, sunt 13 răspunsuri `support.answered` (primul `escalated` adevărat cu motivul `conflict`, restul fals), nicio cerere deschisă cu intenția `checkin_fee` și un `rule.changed`.
- Dacă pornești „Autocarul se umple”, atunci stocul beneficiului scade de la 6 la 0, 6 oferte sunt acceptate, există 8 fani din Timișoara, toți sintetici, și niciunul nu mai primește oferta.
- Dacă pornești „Val de întrebări” și treci de 70 de secunde, atunci rularea e încă `in_curs`, există 30 de cazuri deschise `event_cancelled` și semnalele de suport au crescut cu 30; după 75 de secunde rularea e `terminat`, cazurile sunt închise și semnalele sunt la loc.
- Dacă rulezi scenariile 1, 3, 7 și 6, atunci toate comenzile, biletele și fanii noi au `synthetic`, iar singurele linii de jurnal fără `synthetic` sunt `priorities.changed` și `rule.changed`.

### 7.2 Grupul de teste «scenariile din Regie, în engleză»

- Dacă iei toate titlurile, rezumatele, titlurile de panou, etichetele, propozițiile și deciziile celor 19 scenarii (peste 250 de texte), atunci fiecare are engleză în glosar.
- Dacă iei engleza lor, atunci nu are semne diacritice românești (în afara „Nisipul Cântă”, „Timișoara”, „Valul de vară” și a textelor între ghilimele curbe) și nu are liniuță de pauză.
- Dacă iei motivele de așteptare ale scenariului Studio (peste 5), atunci toate au engleză.
- Dacă ceri româna, atunci textul rămâne neschimbat.
- Dacă ceri engleza motivului „Structura nu e încărcată. Apasă „Pornește de la zero”.”, atunci conține „Start from zero”; la „„Nisipul Cântă” a fost deja schimbat în program. …” conține „already changed”.
- Dacă iei „Seara grea”, atunci și titlul, rezumatul, eticheta și propoziția ei au engleză, fără semne diacritice.

### 7.3 Grupul de teste «scenariile: motorul»

- Dacă citești catalogul, atunci are 19 scenarii: primele șapte cu id-urile din REG-01, în ordine; cele de la 8 la 15 încep cu `procedura-`; al 16-lea e `sectorul-din-fata-scenei-se-aglomereaza`, al 17-lea `de-la-scanare-la-clip-aprobat`, al 18-lea `jackpot-de-la-piesa-la-sase-clipuri-aprobate`, al 19-lea `evacuare-partiala-a-sectorului-scenei-mari`; fiecare are titlu peste 5, rezumat peste 40, cel puțin 5 pași, momente crescătoare și primul la 0.
- Dacă pornești un id necunoscut, atunci `SCENARIO_NOT_FOUND`; un mod necunoscut dă `BAD_MODE`; pornești manual un scenariu și încerci altul, atunci `ALREADY_RUNNING`; încerci același, atunci `false`; oprești, atunci rularea e `oprit`; oprești iar, atunci `NOT_RUNNING`; poți porni altul.
- Dacă „Pasul următor” fără rulare, atunci `NOT_RUNNING`; într-o rulare manuală, ceasul la 1000 de secunde nu mută nimic (`done_steps` rămâne 0); fiecare „Pasul următor” face un pas și, la ultimul, `status` e `terminat` și jurnalul are un `scenario.step` pe pas și un `scenario.finished`; după final, `NOT_RUNNING`.
- Dacă o rulare e automată, atunci „Pasul următor” dă `NOT_MANUAL`.
- Dacă o rulare automată de „Lansare cu boți” e pornită, atunci la secunda 0 se face 1 pas, la secunda 3 niciunul, la 4 niciunul și jurnalul nu crește, la 16 se fac 2 (al doilea și al treilea val), `done_steps` 3.
- Dacă nu e niciun scenariu pornit, atunci sondajul live nu face nimic și nu scrie nimic.
- Dacă un pas aruncă o eroare, atunci „Pasul următor” reușește oricum, `done_steps` crește, iar jurnalul are un `scenario.step` cu „defect de probă” în etichetă.
- Dacă artistul are un raport de întârziere deschis, atunci „Artistul întârzie două ore” e `BLOCKED`; dacă un om a hotărât și slotul e „mutat”, atunci „Artistul nu mai poate ajunge” e `BLOCKED`, iar slotul rămâne „mutat”.
- Dacă un om hotărăște (înlocuiește cu „formatia-ceasul-verde”) după pasul 2 al scenariului 1, atunci scenariul nu-i suprascrie hotărârea: `incident.decided` rămâne 1, slotul devine „Formația Ceasul Verde” (înlocuit), toate alegerile fanilor sunt `alta_zi`, raportul se rezolvă.
- Dacă rulezi „Artistul întârzie două ore” de două ori pe date proaspete, atunci rezultatul e același (aceeași oră de început a slotului și același număr de sarcini).

### 7.4 Grupul de teste «distribuția fiecărui scenariu»

- Dacă iei fiecare scenariu din cele 19, atunci are 2 până la 4 panouri cu id unic, rol dintre cele cinci, titlu peste 2 caractere și adresă care începe cu `/`, iar adresa (fără interogare) e o pagină existentă a aplicației cu date reale.
- Dacă iei fiecare pas, atunci actorul e în distribuție, propoziția are peste 15 caractere și nu are liniuță de pauză, fiecare `watch` e în distribuție, iar decizia (dacă există) are peste 15 caractere.
- Dacă pornești fiecare scenariu automat și avansezi ceasul din 4 în 4 secunde până la 120, atunci adresa fiecărui panou rămâne o pagină reală cu date reale la fiecare moment.
- Dacă citești panoul organizatorului la scenariul 1 înainte de pornire, atunci e `/control?punct=scena-1`; după primul pas e `/consola/incident/<id raport>`.

### 7.5 Grupul de teste «scenariul „Sectorul din fața scenei mari se aglomerează”»

- Dacă îl rulezi automat până la capăt, atunci rularea e `terminat`, există un șuvoi, ceasul de control e mutat, există exact un `control.action_taken`, o decizie în registru cu `what` care conține „Zona Beach, Please! Stage” și `chosen` de forma „Trimite <n> oameni”, oameni trimiși, iar după 75 de secunde plus 12 minute problema nu mai e în listă și umplerea e sub 0,85.
- Dacă îl rulezi manual cu cinci „Pasul următor” la 10 secunde distanță, atunci rularea e `terminat`, cu o singură acțiune și o singură decizie.
- Dacă un om acționează deja pe problemă (de exemplu un anunț) înainte de pasul 3, atunci scenariul nu trimite pe nimeni (zero trimiteri), rămâne o singură acțiune și o singură decizie.
- Dacă ceri peretele pentru acest scenariu, atunci panourile au adresele `/control`, `/control?ca=F47`, `/program`, scenariul are 5 pași; îl poți porni a doua oară după ce s-a terminat.

### 7.6 Grupul de teste «ce face un om într-un panou nu se repetă»

- Dacă artistul apasă „Nu mai pot ajunge” înainte de primul pas manual, atunci pasul 1 se numără, raportul omului rămâne (motiv „sanatate”, nota omului, stare `nou`), `artist.reported` rămâne 1 și `artist.report_replaced` e 0.
- Dacă artistul anunță 45 de minute înainte de primul pas al lui „întârzie”, atunci după pasul 2 raportul are `minutes` 45, e `in_lucru` și hotărârea e de `organizator:regie`; `artist.reported` rămâne 1.
- Dacă nu e niciun om, atunci pasul 1 trimite anunțul de 120 de minute.
- Dacă un om a preluat și a terminat sarcinile de transport înainte, atunci scenariul nu mai scrie schimbări de stare pentru transport (aceleași linii, toate cu actorul omului), rularea se termină și raportul se rezolvă.

### 7.7 Grupul de teste «scenariul Studio: nu raportează un pas care nu s-a întâmplat»

- Dacă îl rulezi pas cu pas, atunci primii trei pași (acord, fișiere, aprobare) merg imediat; la 31 de secunde de la aprobare „Pasul următor” dă `STEP_WAITING` (antrenarea nu a început); la 40 de secunde pasul 4 merge; la 50 de secunde dă `STEP_WAITING` cu „se antrenează”, `done_steps` rămâne 4, nu există niciun model gata și motivul de așteptare al rulării conține „se antrenează”; la 82 de secunde (aprobare la 30 s) pasul 5 merge și există un model gata, iar motivul e nul; pasul 6 face clipul (un singur clip) și jurnalul are 6 `scenario.step`.
- Dacă îl rulezi automat cu sondaje târzii (aprobarea la 30 de secunde), atunci la 72 de secunde `done_steps` e 4, nu e model gata și nu e niciun clip; la 74 și 76 tot 4; la 82 e un model gata; la 200 rularea e `terminat` cu 9 pași, iar clipul e `programat`.
- Dacă un om a dat acordul înainte, atunci primul pas merge, iar motivul de așteptare al pasului 2 e nul.

### 7.8 Grupul de teste «peretele: starea»

- Dacă nu e ales niciun scenariu și nu e rulare, atunci starea are `run` nul, `scenario` nul, `step_index` 0, `current` nul, `next` nul, `panes` gol, `done` fals, dispunerea `scenariu`.
- Dacă alegi „Artistul nu mai poate ajunge” înainte de pornire, atunci panourile au id-urile din distribuție (`artist`, `organizator`, `echipa`, `client`), `artist` e `/artist/trupa-nisipul-canta`, `echipa` e `/echipa`, `client` începe cu `/bilet/`, `current` e nul, `next` e primul pas (actor `artist`), `done` fals; un scenariu necunoscut dă `scenario` nul.
- Dacă ai făcut un pas manual, atunci `step_index` e 1, rularea e `manual`/`in_curs`/1, `current` are eticheta, actorul `artist`, propoziția, decizia nulă și `watch` `artist`, `organizator`; `next` are actorul `client`.
- Dacă ai făcut 3 pași, atunci `current.actor` e `organizator`, decizia conține „anulează” și „rambursare”, `watch` e `organizator`, `artist`, `echipa`, `client`, iar `next.actor` e `echipa`.
- Dacă ai făcut toți pașii, atunci `done` e adevărat, `next` nul, `step_index` egal cu numărul de pași, rularea `terminat`, `current.caption` e cea a ultimului pas; cu `scenario` ales alt scenariu, `run` e nul.
- Dacă oprești după 2 pași, atunci `done` e adevărat, `next` nul, rularea `oprit`, `step_index` 2.
- Dacă pornești scenariul 1 și faci primul pas, atunci adresa panoului `organizator` trece de la `/control?punct=scena-1` la `/consola/incident/<id raport>`, celelalte rămân; după al doilea pas (12 cumpărători), adresa panoului `client` nu se schimbă.
- Dacă ceri dispunerea `eveniment`, atunci apar exact două panouri, `public` („Pagina publică a evenimentului”, `/program`) și `organizator` („Event Control”, `/control`); după 3 pași, `current` are actorul `organizator` și `watch` `organizator`, `public`, iar `next.actor` e `organizator`.
- Dacă parsezi dispunerea, atunci „eveniment” dă `eveniment`, „altceva” și lipsa dau `scenariu`.
- Dacă iei fiecare scenariu din cele 19 și faci câte un pas manual la fiecare dispunere, atunci peretele are cel puțin 2 panouri cu adrese care încep cu `/`, fiecare id din `watch` e în panouri, iar actorul curent nu e gol, la fiecare pas, inclusiv înainte de primul și după ultimul.
- Dacă construiești adresa peretelui, atunci: fără nimic `/regie/perete`; cu scenariu `/regie/perete?scenariu=<id>`; cu dispunere `/regie/perete?dispunere=eveniment`; cu amândouă `?scenariu=<id>&dispunere=scenariu`.

### 7.9 Grupul de teste «seara grea: starea pregătită a pitch-ului»

- Dacă citești catalogul, atunci „Seara grea” e printre scenariile pornibile după id, nu în lista celor 19, are curățare, iar titlul, rezumatul, etichetele și propozițiile ei au engleză fără semne diacritice românești.
- Dacă pornești seara pe o magazie de control, atunci rularea e `terminat` pe loc; ceasul de control e `2026-07-09T21:45:00.000Z` (joi); sunt între 75 000 și 82 000 de oameni în festival; coada la `poarta-1` e 2000 cu un singur „Operator scanner” acolo; barul 6 e la 14% (cu coadă peste 50 și peste 30 de minute până se termină); problemele includ cele patru chei din 4.6, cea a porții cu gravitatea 3; raportul stewardului („Steward”) are textul exact din 4.6, fără cuvinte despre persoană (bărbat, femeie, ani, tricou, înalt, blond, brunet); echipa de 5 stă la `punct-info-3`; după 300 de secunde fără ajutor coada e tot 2000.
- Dacă seara e pornită, atunci un alt scenariu („Un clip explodează”) poate porni; apoi o comandă „QM, send security.” trimite oameni, iar pornirea serii din nou, cât acel scenariu rulează, șterge trimiterile, pune `started_at` al serii la momentul nou, iar scenariul „Un clip explodează” rămâne `in_curs`.
- Dacă două magazii pornesc seara de la zero la același moment, atunci ecranul lor (ceas, zi, totaluri, porți, stoc, sectoare, probleme, plasări, trimiteri, incident, de serviciu) e identic; dacă cineva trimisese 3 oameni înainte, seara pornește totuși cu un scanner și toată coada.
- Dacă proprietarul comandă mai multe lucruri în seară (trei oameni la poartă, comanda de reaprovizionare, securitatea) și apasă din nou „Pornește seara grea”, atunci trimiterile și cererile de marfă sunt șterse, cererile de teren sunt goale, raportul stewardului e unul, iar ecranul e identic cu al unei magazii proaspete pornite la același moment; decalajul ceasului de dinainte rămâne cel din prima pornire (0).
- Dacă ceasul era mutat la 90 de minute și pornești și apoi oprești seara, atunci ceasul revine la 90, `evening`, `gate_jams`, `stock_counts` lipsesc, trimiterile și șuvoaiele sunt goale, rapoartele de teren goale, problemele operaționale sunt cele de dinainte, vederea nu mai are seara, nimeni din `46i.` nu mai e pe teren, iar o a doua oprire dă `false`; oprirea nepornită dă eroare.
- Dacă trimiți trei oameni la poartă, atunci înainte de sosire nu se scrie nimic și coada e 2000; după aproximativ 100 de secunde bucla se închide o dată (valoarea întoarsă 1), coada scade și continuă să scadă, a doua verificare întoarce 0, există exact o linie `control.gate_relieved` (arătată cu titlul „Ajutoarele au ajuns la poartă” și legătura `/control`), cu eticheta engleză „All 3 have arrived at Intrarea de nord-vest: the queue is starting to fall.”.
- Dacă trimiți securitatea („QM, send security.”, răspunsul „People sent”), atunci până sosesc nu se scrie nimic și problema `raport_incident:sector-1` rămâne; sunt 5 oameni în deplasare; la 45 de secunde se închide o dată: `closed.by_post_ids` are 5 posturi, raportul începe cu „Incident de securitate rezolvat la Zona Beach, Please! Stage. Persoana a fost însoțită la punctul medical. Fără pagube. A intervenit o echipă de 5 agenți de securitate: ” și nu are cuvinte medicale sau despre persoană; problema dispare; există o linie `control.incident_closed` sintetică, arătată organizatorului cu titlul „Raportul echipei de securitate” și detaliul raportului, nu clientului; engleza raportului începe cu „Security incident at Zona Beach, Please! Stage resolved. …”; vederea spune `incident` nul și raportul închis; oamenii merg înapoi spre `sector-1`; a doua verificare întoarce 0, rămâne o singură linie; rularea e `terminat`.

### 7.10 Grupul de teste «seara grea: o singură notificare la pornire și ce are nevoie ca să pornească»

- Dacă pornești seara, atunci organizatorul primește o singură notificare „Scenariu: Seara grea” cu detaliul „Seara grea e pregătită: coadă la poartă, un bar aproape gol, un raport de pe teren.”; `scenario.started` și `scenario.finished` tac; pornită din nou, tot una.
- Dacă pornești un scenariu obișnuit, atunci `scenario.started` arată detaliul „A pornit, automat.”.
- Dacă sursa e Live și ceasul e oprit și pornești seara la 600 de secunde de la oprire, atunci sursa devine simulator, comutatorul `clock_paused` e inactiv, `evening` ține `prev_source` `live` și `prev_frozen_ms` egal cu momentul înghețat; vederea arată ceasul 21:45, sursa simulator; ceasul de control merge cu 120 de secunde la 120 de secunde reale; pornită din nou, `prev_source` și `prev_frozen_ms` rămân; la oprire sursa e Live, comutatorul activ și ceasul ținut exact la momentul înghețat, la orice moment ulterior.
- Dacă sursa e simulată și ceasul pornit, atunci seara nu ține minte nimic în plus și oprirea lasă sursa simulată și comutatorul inactiv.

### 7.11 Grupul de teste «seara grea: tot ce scrie poartă marca rulării»

- Dacă joci o seară (pornire, o acțiune din cameră, trei comenzi către QM, închiderea buclelor), atunci marca rulării e `seara-grea:<ISO>`; deciziile (cel puțin 3), sarcinile `task:control-…`, mesajele și liniile de jurnal `control.`, `decision.`, `task.`, `mesaje.`, `teren.`, `qm.` făcute de la pornire poartă marca (deciziile și cu sursa de date `simulator`); nicio altă linie nu o poartă.
- Dacă oprești seara, atunci fiecare registru (în afară de `counters`, `control`, `teren`, `scenario_runs`, `qm_log`) e exact ca înainte de pornire; `control` și `teren` sunt egale cu cele de dinainte; nu mai e o marcă de rulare.
- Dacă oprești, atunci jurnalul crește; fiecare decizie scoasă are o linie `decision.withdrawn` cu decizia întreagă și marca; `control.evening_stopped` are marca și cifrele retragerii (decizii cât cele scoase, sarcini peste 0); jurnalul operațional nu mai are linii din rularea încheiată și e mai scurt decât tot jurnalul; rezumatul de tură numără 0 decizii; registrul deciziilor nu mai are decizii marcate.
- Dacă pornești din nou după oprire, atunci ecranul e identic cu al unei magazii proaspete, marca e alta, iar numărul de decizii, sarcini, mesaje, fire și posturi e egal cu al magaziei proaspete.
- Dacă pornești din nou cât e pornită, atunci rularea veche se scoate fără oprire: deciziile și sarcinile revin la numărul de dinainte, mesajele ei lipsesc, liniile `decision.withdrawn` au marca rulării vechi.
- Dacă un fir mai vechi primește un răspuns în seară și oprești, atunci firul are iar 1 mesaj și `last_at` de dinainte, mesajul din seară lipsește, iar „citit până la” e 1.
- Dacă o decizie cu efect durabil (de exemplu „Anunț către public”) e scrisă în seară, atunci după oprire rămâne în registru cu marca și e arătată ca „luată într-o simulare încheiată”; o decizie fără marcă nu e arătată ca simulare.

### 7.12 Grupul de teste «comenzile regizorului sunt doar ale organizatorului»

- Dacă un client, un artist, echipa sau fără sesiune cer `scena_startScenario`, `scena_nextScenarioStep` sau `scena_stopScenario`, atunci răspunsul are `user_errors` `[{code: NEAUTORIZAT}]` fără eroare GraphQL; `scena_scenarios` dă listă goală și `scena_scenarioRun` dă nul; nicio rulare nu apare.
- Dacă organizatorul pornește manual „Lansare cu boți”, atunci `run.status` e `in_curs`; „Pasul următor” dă `done_steps` 1; oprirea dă `oprit`.
- Dacă proprietarul pornește, atunci merge; organizatorul vede 19 scenarii cu pașii lor.
- Dacă un rol cu verdict pozitiv sondează `scena_live`, atunci un scenariu automat pornit se mișcă (cel puțin 1 pas).

### 7.13 Grupul de teste «peretele regiei e doar al proprietarului»

- Dacă cineva deschide pagina, atunci niciun rol (client, artist, echipă, organizator) și nimeni fără sesiune nu o poate vedea; proprietarul da.
- Dacă un rol cere `scena_wall`, inclusiv în fragment sau în operație cu nume, atunci verificarea pe operație răspunde 403; fără sesiune 401; proprietarul trece.
- Dacă interogarea ajunge totuși la rezolvator cu orice rol sau fără sesiune, atunci răspunsul e nul fără erori; proprietarul primește `done` fals și `step_index` 0, cu panourile `artist`, `organizator`, `echipa`, `client`.
- Dacă proprietarul pornește automat „Lansare cu boți” și cere peretele, atunci pasul se face, `step_index` e cel puțin 1, `current.caption` are peste 10 caractere, `scenario.steps` e 5.
- Dacă ceri un scenariu necunoscut cu o dispunere ciudată, atunci nu e eroare; `scenario` e nul, `panes` gol.
- Dacă citești sursa paginii peretelui, atunci cardul pentru organizator se verifică înainte de orice verificare de drept și de orice încadrare, cu textul „Peretele cere sesiunea cu parola”; pagina citește doar `scenariu` și `dispunere`, nu `rol`, `sesiune` sau `acces`; comenzile din perete sunt acțiunile de server ale Regiei, care verifică rolul organizator.

### 7.14 Grupul de teste «comutatoarele scenei»

- Dacă magazia e nouă, atunci toate cele cinci comutatoare sunt inactive și citirea nu scrie nimic (colecția `ops` are 0 intrări).
- Dacă pornești `ai_off` ca proprietar, atunci e activ, înregistrarea e `{id: ai_off, on: true, by: owner, at: <momentul>}`, jurnalul are exact o linie `ops.switch` cu actorul `owner` și datele `{switch: ai_off, on: true}`; reapăsarea aceleiași stări nu scrie nimic și `at` rămâne vechi.
- Dacă ceri un comutator necunoscut, atunci refuz.
- Dacă pornești un emițător și activezi `emitter_off`, atunci emițătorul se oprește.
- Dacă pui ceasul pe pauză și treci 10 minute reale, atunci ceasul de control e neschimbat; la reluare e tot la acel moment, iar după un minut real e cu un minut mai departe; decalajul ceasului devine diferența rotunjită în minute dintre momentul înghețat și momentul reluării.
- Dacă pornești `read_only` și `voice_off`, apoi „Pornește de la zero”, atunci rămân active; dacă faci o copie, schimbi, și o readuci, `read_only` rămâne cum era înainte de readucere.

### 7.15 Grupul de teste «modul doar-citire»

- Dacă `read_only` e activ, atunci fiecare rol (organizator, client, post, artist, echipă) care încearcă să scrie e oprit cu eroarea doar-citire, ce a scris nu rămâne, citirea merge, proprietarul scrie; comutatorul rămâne activ.
- Dacă `read_only` e inactiv, atunci organizatorul scrie ca înainte.
- Dacă ceri API-ul și magazia e doar-citire, atunci răspunsul pentru eroarea doar-citire e 423.
- Dacă magazia e pe Supabase, atunci schimbarea unui rol nu ajunge în rând (versiunea rândului e neschimbată), copia e aruncată (citirea următoare nu o vede), proprietarul scrie și versiunea crește cu 1; o a doua instanță care nu a văzut comutatorul îl află la prima cerere și refuză un organizator.

### 7.16 Grupul de teste «Pornește de la zero, Adu înapoi, comutatoare și limba QM: doar proprietarul»

- Dacă un client, artist, organizator, echipă, post sau fără sesiune cere lista de ștergere, ștergerea sau readucerea, atunci primește eroare „Doar proprietarul”; nimic nu se șterge, nu se face nicio copie.
- Dacă proprietarul resetează, atunci se face mai întâi o copie, datele se șterg, jurnalul are `demo.reset` de la `owner`, copia are `by` `owner`; „Adu înapoi” arată ce înlocuiește; fără confirmare sau pentru altă copie nu face nimic; cu confirmare readuce datele și scrie `demo.restore` cu `backup_id`.
- Dacă lista de ștergere e veche (datele s-au schimbat), atunci nu șterge nimic și nu face nicio copie.
- Dacă un rol cere schimbarea unui comutator prin acțiunea de server, atunci primește eroare; comutatorul rămâne neatins. Proprietarul îl pornește (`by` `owner`, jurnal `ops.switch` cu actorul `owner`); un id necunoscut dă eroare; îl oprește la loc.
- Dacă un rol cere schimbarea limbii lui QM, atunci eroare și limba rămâne `en`; proprietarul o pune pe `ro`; `fr` dă eroare.

### 7.17 Grupul de teste «comutatorul „fără emițător”»

- Dacă pornești emițătorul (200, `running` adevărat), activezi `emitter_off`, atunci `running` devine fals; „start” și „tick” dau 409 cu codul `switched_off` și mesajul care conține „oprit de proprietar”; `running` rămâne fals; după dezactivare „start” dă 200 și `running` e adevărat.

### 7.18 Grupul de teste «starea scenei și comutatoarele, pe roluri»

- Dacă cineva deschide pagina de stare, atunci proprietarul da, niciun rol și nimeni fără sesiune nu.
- Dacă cineva cere `GET /api/regie/stare`, atunci proprietarul 200, fiecare rol 403, fără sesiune 401; cu `?nivel=1`, proprietarul 200, organizatorul 403.
- Dacă cineva cere `GET /api/regie/modul`, atunci proprietarul și fiecare rol primesc 200 cu exact cheia `read_only`; fără sesiune 401.
- Dacă citești starea, atunci nu conține nicio cheie (nici `sk-ant…`, nici `el-…`, nici parola, nici secretul de sesiune, nici cheile de probă), niciun e-mail; `keys` e `{anthropic: true, elevenlabs: true}` când variabilele au valoare.
- Dacă în date e un cumpărător, atunci starea nu conține nimic din el; cheile de nivel superior sunt exact cele 12 din REG-40; `services.anthropic.error_class` e `timeout` după o cădere `timeout`; `store.records` e peste 0.
- Dacă ai o copie de siguranță și un comutator activ, atunci starea arată comutatorul cu `by` `owner` și `at`, copia cu doar `at`, `by`, `bytes`, `journal`, `records`.
- Dacă iei nivelul, atunci verde când totul merge; galben pentru un comutator sau un serviciu căzut; roșu pentru magazie nesănătoasă, magazie căzută sau doar-citire.
- Dacă un serviciu nu a căzut, atunci nu e „căzut”; căzut acum 1 minut fără reușită e căzut; căzut acum 1 minut dar cu o reușită mai nouă nu e; căzut acum 16 minute nu e.
- Dacă citești indicatorul scurt, atunci fără nimic e `{level: ok, reasons: []}`; după activarea lui `emitter_off` e `amber` cu `switch:emitter_off`; după o cădere a magaziei `red`; cu `read_only` activ lista conține `switch:read_only`.
- Dacă citești ceasul de pe ecranele Live, atunci la 2026-12-12 12:00 UTC: `{shown: 12:00, bucharest: 14:00, offset_min: 0, paused: false, behind_min: 120}`; la 2026-07-09 12:00 UTC: `{shown: 12:00, bucharest: 15:00, behind_min: 180}`; cu ceasul mutat 120 de minute, `shown` 14:00 și `offset_min` 120; cu ceasul oprit la 12:00 și citit la 12:30 UTC, `shown` 12:00, `bucharest` 14:30, `paused` adevărat.

### 7.19 Grupul de teste «limba în care vorbește QM» (partea acestui modul)

- Dacă citești limba, atunci implicit e `en`; proprietarul o schimbă pe `ro` și jurnalul are o linie `ops.setting` cu actorul `owner`; o limbă necunoscută (`fr`) e refuzată și limba rămâne `ro`; după sincronizarea copiei instanței, limba curentă a instanței e `ro`.

### 7.20 Grupul de teste «scenariul de browser 25: Scena sigură»

- Dacă un organizator deschide `/regie#comutatoare`, atunci `reset-owner-only` are textul motivului, `reset-open` și `restore-open` lipsesc, `ops-owner-only` e vizibil, `switches` lipsește; `/regie/stare` nu arată `stare` și nici `qm-lang`; `GET /api/regie/stare` dă 403.
- Dacă proprietarul pornește de la zero (două confirmări) și apoi aduce înapoi, atunci după reset un schimb cu QM lăsat înainte dispare din jurnalul QM, iar după readucere apare din nou; textul de readucere conține „înregistrări”.
- Dacă proprietarul deschide `/regie/stare`, atunci `stare` e vizibil, `stare-backend` spune „Doar în memorie (se pierd la oprire)”, `stare-key-anthropic` „cheie lipsă”, `stare-health` „răspunde”, iar textul paginii nu conține „sk-ant”, „el-” sau „@”.
- Dacă proprietarul pornește `clock_paused`, atunci indicatorul din Event Control (`ops-chip`) trece de la `data-level` `ok` la `amber`; un clic pe el duce la starea, unde `stare-switches` conține „Ceasul simulării oprit”; după oprirea comutatorului, organizatorul nu vede indicatorul.
- Dacă `ai_off` e activ, atunci asistentul de bilet răspunde din reguli și arată nota „oprite de organizator” (`ask-model-note`).
- Dacă `read_only` e activ, atunci bannerul `readonly-banner` apare organizatorului în cel mult 30 de secunde, o mutație `scena_startScenario` a organizatorului dă 423 și nu pornește nimic (proprietarul nu vede `progres`), proprietarul pornește (`in_curs`) și apoi oprește; după dezactivare, bannerul lipsește.
- Dacă ai QM pe engleză implicit, atunci salutul e „Good (morning|afternoon|evening). All systems are online.”, o întrebare în română primește răspuns în engleză (`lang` `en`), copia rostită spune „zero point five liters” și nu conține „0,5” sau cifre; un răspuns scris conține „0,5 L”.

### 7.21 Grupul de teste «scenariul de browser 29: Repetiția»

- Dacă un browser curat intră cu parola (la `/parola`, apoi „Intră în cont”, „Organizator” până la `/start`), atunci pasul e sub 8 s.
- Dacă parcurgi cei 14 pași ai turului în ordine, atunci fiecare are pagina, cardul (`tour-card` cu `data-step`), titlul și ținta marcată, fără `tour-missing`; la pașii cu o întrebare pregătită, câmpul QM o are completată și Enter dă un răspuns în sub 12 s.
- Dacă în Event Control scrii într-un mesaj o întrebare și două comenzi, atunci răspunsul spune „2 orders” sau „2 comenzi”, apare „Da”, iar după „Da” QM spune că a cerut; cel puțin un om merge pe hartă în 30 de secunde.
- Dacă pui ceasul demo la 2026-07-09, 17:30 și întrebi despre intrarea de nord-vest, atunci răspunsul conține „camera C-<n>”, eticheta camerei spune „cameră simulată”, apare „Da” (propunere, nu comandă); după „Da” QM spune că a cerut; rechemarea oamenilor și readucerea ceasului la ora reală merg.
- Dacă pornești emițătorul într-o altă filă la `/regie#date` și cumperi un bilet în magazinul stand-in, atunci pe `/consola/integrare` totalul evenimentelor crește în 30 de secunde, iar lista conține „sursa stand-in”; oprești emițătorul.
- Dacă butonul „Trecere” al comenzii e apăsat, atunci duce la biletul clientului; după trecere `/regie#comutatoare` se deschide la fel.
- Dacă pui fiecare dintre cele cinci comutatoare pornit, folosești pagina, și îl oprești, atunci pagina merge (`ai_off`: indicatorul `amber`, QM răspunde; `voice_off`: `amber`, QM dă fraza vocii browserului; `emitter_off`: `emitter-switched-off` vizibil, Integrare se deschide; `clock_paused`: `amber`; `read_only`: Oameni se deschide, Event Control merge); la sfârșit indicatorul e `ok`.
- Dacă faci copia, „Pornește de la zero” și „Adu înapoi”, atunci după reset un schimb cu QM dispare, `/regie/stare` arată copia de dinainte de reset în `stare-backups`, iar după readucere schimbul revine și Event Control se deschide.
- Dacă tabelul de timpi e tipărit, atunci niciun pas nu depășește bugetul (8 s navigare sau acțiune, 12 s răspuns QM), nu există mesaje în consolă în afara celor binevoitoare (WebGL, GL Driver, THREE, preloaded) și tabelul e scris într-un fișier.

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește modulul „Regie și scenarii demo” al aplicației Cue Drop, exact după fișierul „Modulul 37: Regie și scenarii demo”. Aplicația are deja poarta cu parolă și rolurile (modulul 01), magazia de date cu jurnalul de evenimente, comutatoarele și GraphQL (modulul 02), cadrul cu tab-uri, glosarele RO/EN și panourile de perete (modulul 03), panoul „Pornește de la zero” (modulul 04), registrul deciziilor și procedurile live (06), Event Control cu ceasul de control, șuvoaiele, trimiterile și raporturile de teren (08, 14), QM (10), și funcțiile de domeniu ale modulelor 18 până la 32 pe care scenariile le apelează. Folosește stack-ul și convențiile din „02-stack-si-conventii”, aspectul din „03-design”, entitățile din „04-date” și regulile de acces din „05-roluri-si-acces”. Nu scrie cod în afara aplicației. Respectă textele verbatim din secțiunile 3 și 4, în română cu diacritice cu virgulă (ș ț), fără liniuță de pauză.
>
> Lucrează în ordinea aceasta și oprește-te după fiecare pas ca să rulezi testele din secțiunea 7:
>
> 1. **Rularea și motorul** (secțiunile 4.1, 4.2, 5.2, REG-01 până la REG-14): colecția `scenario_runs`, pornirea, „Pasul următor”, oprirea, avansarea automată (la sondajul live și la `scena_wall`), condițiile de așteptare, un pas care aruncă, jurnalul `scenario.*`. Fără timer pe server.
> 2. **Catalogul** (4.4, 4.5, REG-15 până la REG-17): cele 19 scenarii cu id, titlu, rezumat, panouri (cu adresele din tabele, valabile la fiecare moment), pași și momente, exact cu textele RO și EN din 4.4, plus șablonul procedurilor din 4.5 și glosarul scenariilor.
> 3. **Pașii scenariilor** (5.5 și 5.6), în ordinea dependențelor de module: scenariile cu artistul (21), lansarea (23), clipurile (32), regulile și suportul (18, 20), autocarul (20), procedurile (06), sectorul (08), Studio (29), Jackpot (31), evacuarea (21). Fiecare pas apelează funcțiile modulului respectiv, nu un drum separat, și nu repetă ce a făcut un om (REG-09).
> 4. **Peretele** (4.3, 5.8, REG-18 până la REG-29): `scena_wall`, a doua dispunere, evacuarea, adresele panourilor, apoi pagina `/regie/perete` (3.2) cu cadrele, evidențierea, pulsul, sondajul de 2 secunde și comenzile.
> 5. **Acțiunile și operațiile** (5.3, 5.4.1): acțiunile de server ale Regiei și operațiile GraphQL ale scenariilor, cu rolurile din secțiunea 2.
> 6. **Pagina `/regie`** (3.1): panoul rulării, cele patru file, lista de 19 scenarii cu „Arată toate”, butoanele de pornire, fila „Date și resetare”, fila „Prezentare”.
> 7. **Comutatoare, limba lui QM și starea** (3.1.6, 3.3, 3.4, 4.9, REG-30 până la REG-42, 5.9, 5.10, 5.4.3): cartonașele, acțiunile doar pentru proprietar, rutele `GET /api/regie/stare` și `GET /api/regie/modul`, indicatorul „Sistem” și bannerul de doar-citire, pagina `/regie/stare`.
> 8. **Emițătorul** (3.1.7.1, 4.8, 5.4.2, REG-43 până la REG-47): ruta `POST /api/regie/emitator` și panoul cu bătaia de 3 secunde.
> 9. **„Seara grea”** (4.6, 4.7, 5.7, REG-48 până la REG-59): pregătirea, închiderea buclelor, oprirea fără urme și marca rulării.
> 10. **Repetiția și planul B** (5.11, REG-64, REG-65): spectacolul de browser cu bugete și scriptul planului B (opțional).
>
> Reguli care nu se negociază: nimic nu rulează fără ecran deschis care sondează (fără timer pe server); fiecare pas trece prin funcțiile de domeniu ale oamenilor; tot ce face un scenariu e sintetic și marcat; peretele, comutatoarele, limba lui QM și starea sunt doar ale proprietarului, verificate pe server; starea nu conține chei, e-mailuri sau oameni; seara grea nu lasă nimic după oprire și își pune la loc ceasul și sursa; nicio cheie nu se scrie în pagină, jurnal sau răspuns; textele sunt cele din fișier, cu diacritice cu virgulă și fără liniuță de pauză.
>
> Scrie teste pentru fiecare linie din secțiunea 7, cu datele din 4.10 și din 4.4. Gata înseamnă că toate testele trec.

## 9. Prioritate la demo

**Obligatoriu.** Regia rulează demo-ul fără mâini: prezentatorul apasă un buton, iar ecranele rolurilor se mișcă; „Seara grea” și comutatoarele sunt plasa de siguranță a scenei (fără model, fără voce, doar-citire, ceas oprit). Fără acest modul, demo-ul cere mâinile prezentatorului pe zeci de ecrane și nu are plan B dacă ceva cade.

Dacă timpul e scurt, ordinea de tăiere (de la ce se păstrează sigur la ce se lasă):

| Nivel | Ce intră | Timp estimat cu AI |
|---|---|---|
| Minim (obligatoriu) | rularea și motorul (pornire, „Pasul următor”, oprire, avansare la sondaj), catalogul cu cele șapte povești și cu „Seara grea”, pagina `/regie` cu panoul rulării, lista de scenarii, butoanele de pornire și fila „Comutatoare” cu cele cinci comutatoare doar pentru proprietar, pagina „Starea scenei” cu indicatorul „Sistem” și bannerul de doar-citire | 7 ore |
| Bun (important) | peretele regiei cu panourile reale, evidențierea, sondajul și a doua dispunere; cele opt proceduri, „Sectorul din fața scenei mari se aglomerează” și „Evacuare parțială”; emițătorul de evenimente cu panoul lui; limba lui QM; garda „ce a făcut un om nu se repetă”; marca rulării și retragerea la oprirea serii grele; acces pe roluri complet | plus 6 ore |
| Complet (bonus) | scenariile „De la scanare la clip aprobat” și „Jackpot” cu condițiile de așteptare; fila „Prezentare”; spectacolul de browser 29 (repetiția cronometrată) și 25; scriptul planului B pe laptop; toate textele în engleză din glosar și testul lor de acoperire | plus 5 ore |
