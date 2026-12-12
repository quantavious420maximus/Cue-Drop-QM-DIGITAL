# Modulul 34: Telecomanda de pe telefon și ecranul de scenă

Prioritate la demo: **important**. Depinde de: [10 QM](10-qm.md), [35 Mesajul artistului](35-mesaj-artist.md), [36 Prezentare pe ecrane](36-prezentare-ecrane.md). Folosește și: [01 Poarta cu parolă și roluri](01-poarta-roluri-qr.md), [02 Magazia de date](02-magazie-date.md), [03 Cadrul aplicației](03-cadru-limba-tur.md), [04 Start și „Pornește de la zero”](04-start-reset.md), [07 Harta 3D](07-harta-3d.md), [08 Event Control](08-event-control.md), [37 Regie și scenarii](37-regie-scenarii.md), [24 Magazin, coș, plată simulată](24-magazin-cos-plata.md), [25 Biletul meu](25-bilet-locatie.md).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).
Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; unde există și varianta engleză, ea urmează după „ / EN ”. `<...>` într-un text este un loc rezervat, descris în cuvinte. „Telefonul” este browserul proprietarului pe `/telecomanda`; „ecranul de scenă” (sau „scena”) este browserul de pe laptopul din sală, marcat ca ecran de scenă; „pasul” este una din cele 20 de stări ale prezentării. Numele cu litere mici și liniuță jos (de exemplu `ack_rev`) sunt nume de câmpuri alese de noi în acest document; nu sunt cod. Valorile cu litere mici și liniuță (de exemplu `fly:bar-6`, `tour-stop`, `seara-grea`) sunt valori de date și se păstrează exact. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. Unde textele de pe ecran și comportamentul din cod nu se potrivesc, comportamentul câștigă (secțiunea 6.3 spune unde se întâmplă asta).

## 1. Scop

Telecomanda lasă proprietarul să conducă o prezentare în fața unei săli cu telefonul în mână, în timp ce laptopul conectat la ecranul mare urmează singur, fără ca cineva să-l atingă. Modulul face șapte lucruri:

1. **Telecomanda** (`/telecomanda`, doar pentru proprietar): pasul de acum, ce are prezentatorul de spus, butoanele pasului, „Înapoi” și „Înainte” sub degetul mare, lungimea prezentării („Întreagă” sau „Scurtă”), lista tuturor celor 20 de pași pentru salt direct și „Oprește prezentarea”.
2. **Ecranul de scenă** (`/prezentare/ecran` și urmăritorul care rulează pe orice pagină): un browser marcat de proprietar „urmează telecomanda”: întreabă serverul la fiecare 700 de milisecunde unde e prezentarea, deschide pagina aleasă de telefon, spune serverului că a urmat și aduce din timp paginile pe care următoarea apăsare le-ar putea cere. Browserele nemarcate nu fac nimic.
3. **Prima propoziție și propozițiile pentru QM**: o propoziție scrisă, rostită (microfonul telefonului) sau pregătită (butoanele pașilor) ajunge pe scenă în fereastra lui [QM](10-qm.md) și este trimisă o singură dată, exact ca și cum ar fi fost tastată acolo. Scena e dusă întâi la Event Control dacă nu e acolo.
4. **Comenzi pentru harta 3D**: nouă mișcări (vedere de ansamblu, apropie, depărtează, tur cinematic, oprește turul, urmărește oamenii trimiși, trei zboruri) pe care scena le face pe harta din [Event Control](08-event-control.md) (vezi [07 Harta 3D](07-harta-3d.md)).
5. **Pașii mesajului artistului**: la pașii cu artistul demo telefonul arată „Unde s-a ajuns” (portret, voce, probă, ultimul bilet cumpărat, clipul lui), aprobă proba, bifează destinațiile, pune biletul cumpărat pe scenă și face **selfie-ul** care devine portretul artistului (cu acordul apăsat de prezentator). Mesajul artistului în sine este în [35](35-mesaj-artist.md).
6. **Prompterul**: aceeași informație ca „Ce spui”, dar mare, frază cu frază, sau pe tot ecranul telefonului, cuvânt cu cuvânt, cu trei ritmuri (la atingere, în ritm, după voce), plus **bucla pitch-ului** (cele patru momente: Miza, Întrebarea, Falsa pistă, Reagățarea), desenată și pe telefon, și pe scenă.
7. **Pregătirea**: numele de botez al clientului demo (implicit „Ioana”), pe care îl salută clipul făcut dinainte și pe care magazinul îl completează la cumpărare.

Starea prezentării este o singură înregistrare mică în magazie ([02](02-magazie-date.md), colecția `prezentare`, rândul `state`). Fiecare apăsare pe telefon are un efect pe server, scris în jurnal cu o etichetă în cuvinte. Slide-urile (`/prezentare/s/<slide>`) sunt în [36](36-prezentare-ecrane.md); acest modul doar le deschide.

### Non-scopuri

- Nu există conturi, roluri sau invitații la telecomandă: doar sesiunea proprietarului (parola). Codul de organizator nu o deschide, fiindcă se arată pe un proiector.
- Nu se transmite imagine, sunet sau mouse între telefon și laptop; se transmite doar starea (un pas, o adresă, o propoziție, o comandă de hartă).
- Nu e un canal general de control: scena nu poate fi trimisă la o adresă din afara listei de la secțiunea 4.5 și 4.6 (plus pagina unui bilet).
- Nu e o tehnologie de conexiune permanentă: telefonul și scena întreabă serverul la intervale scurte (secțiunea 5.2.2); nu se folosesc conexiuni deschise permanent.
- Nu e un mod de autentificare a ecranului de scenă: marcajul „ecran de scenă” stă numai în browserul respectiv și nu dă nicio putere; sesiunea de proprietar rămâne cerută la fiecare cerere.
- Nu pornește singur nimic: scena nu se mișcă înainte de prima apăsare pe telefon; prompterul nu apasă „Înainte”; selfie-ul nu apasă acordul.
- Nu generează clipuri, nu aprobă probe pe cont propriu, nu publică nimic: aprobarea și generarea trec prin operațiile din [35](35-mesaj-artist.md), cu toate verificările lor.
- Nu conține slide-urile, scenariul „Seara grea” și scenariul „Un clip explodează” (sunt în [36](36-prezentare-ecrane.md) și [37](37-regie-scenarii.md)); aici există doar butoanele care le pornesc.
- Nu cuprinde meniul „lanternă” al consolei și peretele Regiei (sunt în alte module, vezi secțiunea 6.3, punctul 12).

## 2. Cine îl folosește

Detaliile de acces sunt în [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și în [01](01-poarta-roluri-qr.md).

| Rol | Acces | Ce vede / face | Limite |
|---|---|---|---|
| Proprietar (sesiunea parolei) | `/telecomanda`, `/prezentare/ecran`, `/prezentare/s/<slide>`, `GET` și `POST` pe `/api/prezentare`, `GET` pe `/api/prezentare/fapte`, cele trei acțiuni de server ale telecomenzii | totul din acest modul; marchează un browser ca ecran de scenă; apasă pe telefon | singurul rol cu acces |
| Organizator (cod QR) | niciun acces | pe pagini primește răspunsul poartei 403; pe rutele de API primește 401 (poarta îl oprește înaintea rutei); dacă o cerere ajunge totuși la rută, răspunsul este 403 „Doar proprietarul poate folosi telecomanda.” | codul de organizator se arată pe un proiector și nu trebuie să poată muta scena |
| Client, artist, echipă, post | niciun acces | la fel ca organizatorul | la fel |
| Fără sesiune | niciun acces | pe pagini este trimis la `/parola?inapoi=%2Ftelecomanda` (pentru `/telecomanda`); pe API primește 401 `{"error":"Neautorizat."}` | nimic nu se citește din magazie |

Mai departe, „artistul” din acest modul este artistul demo „Andru” (pe care îl joacă chiar prezentatorul, vezi pasul „Pagina artistului, pe viu”); el are propriul rol în [35](35-mesaj-artist.md), dar nu are acces la telecomandă.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (2), capturate din aplicația de referință:

- [/telecomanda · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=73-2) · 1440x2871 · pagina 06 Instrumente
- [/telecomanda · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=139-2) · 375x2987 · pagina 06 Instrumente
<!-- figma-end -->

Cadrul comun al paginilor `/telecomanda` și `/prezentare/s/<slide>`: aceste pagini nu desenează antetul de site (ele sunt în lista paginilor cu cadru propriu, vezi [03](03-cadru-limba-tur.md), regula despre antet). Banda „Demo HACKSTAGE · nu este magazinul oficial” rămâne vizibilă (pe telefon, mai jos, în fața ei stă bara fixă cu „Înapoi” și „Înainte”). Titlul filei browserului: „Telecomanda · Cue Drop” / EN „Remote · Cue Drop”; pentru ecranul de scenă „Ecranul de scenă · Cue Drop” / EN „The stage screen · Cue Drop”.

### 3.1 `/telecomanda` (telefonul)

Scop: proprietarul conduce prezentarea cu o mână. Pagina este o singură coloană, centrată, lățime maximă 32 rem, margini laterale 1 rem, spațiu de 1 rem între blocuri, cu un spațiu jos egal cu înălțimea barei fixe plus 1,5 rem (ca nimic să nu rămână sub bară). Aceeași coloană se folosește pe orice lățime (telefon sau laptop). Elementul rădăcină (`main`, `data-testid="remote"`) poartă trei atribute: `data-step` (id-ul pasului, sau gol cât prezentarea nu a început), `data-rev` (numărul schimbării, secțiunea 4.2) și `data-pending` (adevărat cât o apăsare așteaptă răspunsul serverului).

Elemente, de sus în jos:

| # | Element | Text RO | Text EN | Poziție | Acțiune | data-testid |
|---|---|---|---|---|---|---|
| 1 | Antet: titlu (h1) | „Telecomanda” | „Remote” | stânga sus, corp 1,75 rem (28 px), gros | nu are | nu are |
| 2 | Antet: subtitlu | „Ce apeși aici se vede pe laptopul de pe scenă.” | „What you press here shows on the laptop on stage.” | sub titlu | nu are | nu are |
| 3 | Comutatorul de limbă | RO / EN | RO / EN | dreapta sus, pe același rând cu titlul | schimbă limba ([03](03-cadru-limba-tur.md)) | nu are |
| 4 | Linia de stare (`role=status`) | vezi tabelul de mai jos | vezi tabelul | sub antet, rând plin, înălțime minimă 2,5 rem, punct colorat la început | nu are; se redesenează (cheie nouă) la fiecare schimbare de `epoch`, `rev` sau stare, ca să reia animația | `remote-status`, atribut `data-state` |
| 5 | Indiciul | „Niciun ecran nu urmează telecomanda. Pe laptop, deschide /prezentare/ecran și apasă „Acest ecran urmează telecomanda”.” | „No screen is following the remote. On the laptop, open /prezentare/ecran and press “This screen follows the remote”.” | sub linia de stare; apare doar cât `ack_rev` este 0 și telefonul e conectat | nu are | `remote-hint` |
| 6 | Cardul „Pregătire” | vezi 3.1.1 | | apare doar cât prezentarea nu a început (pasul este nul) | | `remote-prep` |
| 7 | Comutatorul „Cum vezi pasul” | grup de opțiuni (`role=radiogroup`) cu eticheta „Cum vezi pasul” / EN „How you see the step”; opțiunile „Telecomandă” / EN „Remote” și „Prompter” / EN „Prompter” | | sub card | alege modul; se ține minte în acest telefon (secțiunea 5.2.12) | `remote-mode-remote`, `remote-mode-prompter` |
| 8 | Comutatorul „Lungimea prezentării” | `role=radiogroup` cu eticheta „Lungimea prezentării” / EN „Length of the pitch”; opțiunile „Întreagă” / EN „Full” și „Scurtă” / EN „Short” | | sub comutatorul de mod | apăsarea pe alta decât cea aleasă trimite „lungime”; pe cea aleasă nu face nimic | `remote-length-full`, `remote-length-short` |
| 9 | Nota lungimii | „Toți cei 20 de pași, cam 13 minute.” (întreagă) sau „10 pași, cam 5 minute.” (scurtă) / EN „All 20 steps, about 13 minutes.” și „10 steps, about 5 minutes.” | | sub comutator, centrat, text secundar | nu are | nu are |
| 10 | Cardul pasului | vezi 3.1.2 | | | | `remote-step` (`aria-live=polite`) |
| 11 | Cardul „Spune-i lui QM” | vezi 3.1.3 | | | | `remote-qm` |
| 12 | Cardul „Harta 3D” | vezi 3.1.4 | | | | `remote-map-card` |
| 13 | Pregătirea pliată | rezumat „Clientul demo: <nume>.” / EN „The demo client: <nume>.” | | apare doar cât prezentarea rulează (pas ne-nul); pliat implicit; deschis conține nota și formularul din 3.1.1 | | `remote-prep` (același id ca la rândul 6; într-o stare se vede doar unul) |
| 14 | Lista pașilor (`nav`) | titlul „Toți pașii” / EN „All steps”; eticheta navigației „Pașii prezentării” / EN „The steps of the pitch” | | sub carduri | vezi 3.1.5 | `remote-steps` |
| 15 | Subsolul | legătura „Ecranul de scenă” / EN „The stage screen” (spre `/prezentare/ecran`, fără aducere din timp) și butonul discret „Oprește prezentarea” / EN „Stop the pitch” | | stânga și dreapta, pe un rând | butonul trimite „oprește”; este dezactivat cât prezentarea nu a început | `remote-stop` |
| 16 | Bara fixă de jos | vezi 3.1.6 | | lipită de fundul ferestrei, deasupra benzii „Demo” | | `remote-bar` |

Linia de stare (rândul 4). Stările se calculează în ordinea: telefonul nu ajunge la server → „offline”; altfel `rev` este 0 → „idle”; altfel `ack_rev` este cel puțin `rev` → „followed”; altfel „waiting”.

| `data-state` | Text RO | Text EN | Înfățișare |
|---|---|---|---|
| `offline` | „Telefonul nu ajunge la server. Verifică internetul.” | „The phone cannot reach the server. Check the internet connection.” | fundal de avertizare (galben) |
| `idle` | „Nimic trimis încă” | „Nothing sent yet” | fundal neutru |
| `followed` | „Ecranul a urmat” | „The screen followed” | fundal verde |
| `waiting` | „Ecranul nu a răspuns încă” | „The screen has not answered yet” | neutru, apoi, după o scurtă întârziere, avertizare (animație de stil, nu logică) |

#### 3.1.1 Cardul și formularul „Pregătire”

Card cu titlul (h2) „Pregătire” / EN „Before you start”, nota „Numele cu care te salută clipul pregătit dinainte. Același nume se completează în magazin când cumperi.” / EN „The name the clip made ahead greets. The same name is filled in at the shop when you buy.” și formularul. Același formular apare în varianta pliată (rândul 13).

| Element | Text | Acțiune | data-testid |
|---|---|---|---|
| Câmpul de text | etichetă și substituent „Numele clientului demo” / EN „The demo client's name”; cel mult 40 de caractere; fără completare automată; tasta de pe tastatura telefonului „gata” | valoarea inițială este numele salvat (implicit „Ioana”) | `remote-demo-name` |
| Butonul „Salvează numele” / EN „Save the name” | secundar, mare | trimite „nume demo”; este dezactivat cât textul (fără spații la capete) este egal cu numele salvat | `remote-demo-save` |

După salvare nota de jos spune „Clientul demo se numește <nume>.” / EN „The demo client is called <nume>.”, iar butonul se dezactivează. Un nume fără nicio literă (de exemplu „42”) dă eroarea „Scrie un prenume, din litere.” / EN „Type a first name, in letters.” Numele se păstrează pe server: după reîncărcarea telefonului câmpul arată numele salvat.

#### 3.1.2 Cardul pasului

Un card cu `aria-live=polite` (`remote-step`). Conținut, de sus în jos:

**Dacă prezentarea nu a început** (pasul este nul): titlul (h2, `remote-step-title`) „Prezentarea nu a început” / EN „The pitch has not started” și textul „Apasă „Înainte” ca să deschizi primul pas pe ecranul de scenă.” / EN „Press “Next” to open the first step on the stage screen.”

**Dacă un pas e deschis:**

| # | Element | Text | Observații |
|---|---|---|---|
| 1 | Supratitlul mișcării | „Mișcarea <n> din 7 · <nume>” / EN „Movement <n> of 7 · <nume>” (numele mișcărilor în secțiunea 4.5) | text mic, majuscule de stil |
| 2 | Titlul pasului (h2, `remote-step-title`) și numărătoarea (`remote-step-count`) | titlul pasului din 4.7; numărătoarea „Pasul <la> din <din>” / EN „Step <la> of <din>”, de exemplu „Pasul 1 din 20” | pe același rând, numărătoarea mică, la dreapta titlului sau dedesubt dacă nu încape |
| 3 | Avertismentul versiunii scurte | „Nu face parte din versiunea scurtă” / EN „Not part of the short version” | apare doar cât lungimea e „Scurtă” și pasul nu face parte din ea |
| 4 | Corpul, în modul „Telecomandă” | nota pasului (dacă are; paragraf cu bară colorată în stânga), apoi secțiunea „Ce spui” (`aria-label` „Ce spui” / EN „What you say”) cu fiecare frază ca paragraf (corp 1,375 rem), sau, dacă pasul nu are nicio frază, „Aici nu ai o frază fixă. Lasă ecranul să vorbească.” / EN „No fixed sentence here. Let the screen do the talking.”; sub ele bara buclei (3.1.7) | |
| 4b | Corpul, în modul „Prompter” | prompterul mic (3.1.8), sub el sfatul „Atinge textul pentru fraza următoare. „Înainte” trece la pasul următor.” / EN „Tap the text for the next sentence. "Next" moves to the next step.”, butonul „Pe tot ecranul” / EN „Full screen” (secundar, mare, `prompter-open`, deschide 3.2), iar nota pasului, dacă are, într-un pliant cu rezumatul „Ce apeși” / EN „What to press” | |
| 5 | Lista butoanelor pasului | `ul` cu eticheta „Butoanele pasului” / EN „The buttons of this step”; un `li` pentru fiecare acțiune a pasului, în ordinea din 4.6; apare doar dacă pasul are acțiuni | vezi regulile butoanelor mai jos |
| 6 | „Unde s-a ajuns” | secțiunea de fapte din 3.1.9 | apare doar la pașii mesajului artistului și doar după ce faptele au sosit |

Fiecare buton al pasului este mare (înălțime minimă 3,25 rem), pe tot rândul, cu eticheta în stânga și, când are, o insignă în dreapta, iar sub etichetă, la butoanele „spune”, propoziția exactă trimisă lui QM, în engleză (`lang="en"`). Culoarea: butoanele „spune” și „aprobă” sunt primare; restul secundare. Fiecare are `data-testid="pitch-action-<id>"` și `data-kind` cu felul acțiunii. Tipurile de buton:

| Fel (`data-kind`) | Înfățișare și acțiune |
|---|---|
| `open`, `scenario`, `scenario-stop`, `say`, `ticket` | buton care apasă pe server (secțiunea 5.2.5); cât apasarea așteaptă, nu se blochează alte butoane, dar `data-pending` pe rădăcină este adevărat |
| `approve` | buton primar „Aprobă proba”; dezactivat dacă faptele arată că proba nu e gata sau artistul e deja aprobat; cât artistul e aprobat poartă insigna verde „aprobat” / EN „approved” și `data-on="true"` |
| `destination` | buton cu `aria-pressed`; dezactivat până la aprobare; poartă insigna „bifat” (verde) sau „nebifat” (neutră) / EN „ticked” / „not ticked” când faptele au sosit; `data-on` este „true” sau „false” |
| `phone` | legătură (nu apăsare pe server) care deschide pagina chiar pe telefon, fără aducere din timp; insigna neutră „se deschide aici” / EN „opens here”; variantă secundară dacă pasul are și buton `selfie`, altfel primară |
| `selfie` | nu e buton: în `li` stă panoul selfie (3.3); `li` are `data-testid="pitch-action-selfie"` și `data-kind="selfie"` |
| `pending` | buton dezactivat cu insigna „urmează” / EN „coming” și eticheta de accesibilitate „<etichetă>: nu e construit încă” / EN „<etichetă>: not built yet”; **în datele actuale niciun pas nu are o astfel de acțiune** (testele cer zero) |

Regula „nu se oferă ce nu poate face nimic”: `approve` este dezactivat dacă faptele au sosit și (proba nu e gata sau starea artistului este „Aprobat”); `destination` este dezactivat dacă faptele au sosit și starea artistului nu este „Aprobat”; `ticket` este dezactivat dacă faptele au sosit și nu există nicio cumpărare în această rulare a prezentării; câtă vreme faptele n-au sosit încă, nu se dezactivează nimic din acestea. Butoanele dezactivate au fundal înfundat, margine întreruptă, text terțiar.

#### 3.1.3 Cardul „Spune-i lui QM”

Card cu titlul (h2) „Spune-i lui QM” / EN „Tell QM”, nota „Propoziția ajunge pe laptop, în fereastra lui QM, ca și cum ai fi scris-o acolo. Răspunsul se aude din laptop.” / EN „The sentence reaches the laptop, in QM's window, as if you had typed it there. The answer is heard from the laptop.”

| # | Element | Text RO | Text EN | Acțiune | data-testid |
|---|---|---|---|---|---|
| 1 | Zona de voce (3.1.10) | butonul „Ține apăsat și vorbește” | „Hold and speak” | vezi 3.1.10 | `remote-voice` (butonul: `remote-voice-hold`); dacă browserul nu poate asculta: `remote-voice-none` |
| 2 | Câmpul propoziției | substituent „Scrie ce vrei să-i spui lui QM”; etichetă „Propoziția pentru QM” / EN „The sentence for QM”; cel mult 400 de caractere; tasta „trimite” | „Type what you want to tell QM” | la trimiterea formularului: câmp gol → eroare locală „Scrie întâi propoziția.”; altfel golește câmpul și trimite „spune” | `remote-qm-input` |
| 3 | Butonul „Trimite” / EN „Send” | primar, mare, lângă câmp | | trimite formularul | `remote-qm-send` |
| 4 | Grupul de răspuns (`role=group`) cu două butoane secundare, mari, pe un rând | „Da, confirmă” și „Nu, renunță”; eticheta grupului „Răspunsul la întrebarea lui QM” | „Yes, confirm” și „No, cancel”; eticheta „The answer to QM's question” | trimit „spune” cu textul englezesc „Yes” și, respectiv, „No” (indiferent de limba interfeței, fiindcă QM răspunde în engleză implicit) | `remote-qm-yes`, `remote-qm-no` |

#### 3.1.4 Cardul „Harta 3D”

Titlul (h2) „Harta 3D” / EN „3D map”. Conține `remote-map` cu nouă butoane secundare, mari; fiecare are `data-testid="remote-map-<comandă cu «:» înlocuit prin «-»>"`. Se dezactivează toate cât o apăsare așteaptă răspunsul. Ordinea și grupurile:

| Rând | Buton RO / EN | Comandă | data-testid |
|---|---|---|---|
| 1 | „Vedere de ansamblu” / „Overview” | `overview` | `remote-map-overview` |
| 1 | „Apropie” / „Zoom in” | `zoom-in` | `remote-map-zoom-in` |
| 1 | „Depărtează” / „Zoom out” | `zoom-out` | `remote-map-zoom-out` |
| 2 | „Tur cinematic” / „Cinematic tour” | `tour` | `remote-map-tour` |
| 2 | „Oprește turul” / „Stop the tour” | `tour-stop` | `remote-map-tour-stop` |
| 3 | „Urmărește oamenii trimiși” / „Follow the people sent” (lățime plină) | `follow` | `remote-map-follow` |
| 4, pe coloană, lățime plină | „Zboară la poarta de nord-vest” / „Fly to the north-west gate” | `fly:poarta-1` | `remote-map-fly-poarta-1` |
| 4 | „Zboară la barul 6” / „Fly to bar 6” | `fly:bar-6` | `remote-map-fly-bar-6` |
| 4 | „Zboară la scena mare” / „Fly to the main stage” | `fly:scena-1` | `remote-map-fly-scena-1` |

Sub butoane nota „Laptopul trece pe hartă și face mișcarea. Turul se oprește cu „Oprește turul”.” / EN „The laptop goes to the map and makes the move. Stop the tour with "Stop the tour".” După o apăsare reușită nota de jos spune „Harta a primit comanda.” / EN „The map got the command.”

#### 3.1.5 Lista „Toți pașii”

Pentru fiecare dintre cele 7 mișcări, în ordine: o secțiune cu `aria-label` „Mișcarea <n> din 7 · <nume>”, un titlu mic cu același text și o listă ordonată cu pașii mișcării, în ordinea scenariului. Fiecare pas este un buton lat, înalt de cel puțin 3 rem: un cerc cu numărul pasului (1 până la 20), titlul pasului și, la pasul curent, insigna „aici” / EN „here”. Eticheta de accesibilitate: „Pasul <n>: <titlu>” / EN „Step <n>: <titlu>”. Pasul curent are `aria-current="step"` și margine colorată. Cât lungimea e „Scurtă”, pașii care nu fac parte din ea au `data-dim="true"` (text slăbit, margine întreruptă) dar rămân apăsabili. Apăsarea trimite „salt” la pasul respectiv. `data-testid="remote-jump-<id pas>"`.

#### 3.1.6 Bara fixă de jos

Fixă, lipită de fundul ferestrei, deasupra benzii „Demo”, pe toată lățimea, cu conținutul centrat în coloana de 32 rem, fundal material translucid, linie sus. Conține, de sus în jos:

1. **Nota ultimei apăsări** (dacă există), `data-testid="remote-note"`, centrată, text 0,875 rem: verde pentru succes (`role=status`, `data-tone="ok"`), galben pentru eroare (`role=alert`, `data-tone="error"`). Ea dispare la începutul următoarei apăsări și rămâne altfel până atunci.
2. **Rândul de butoane**, două coloane în raportul 2 la 3: „Înapoi” / EN „Back” (secundar, `remote-back`) și „Înainte” / EN „Next” (primar, `remote-next`). Fiecare are înălțime de 3,75 rem (60 px), text 1,1875 rem, colțuri rotunjite 16 px. Ele sunt mereu active; la capetele scenariului serverul răspunde cu o notă de eroare (secțiunea 5.2.4).

#### 3.1.7 Bara buclei (pe telefon)

O listă ordonată (`data-testid="prompter-loop"`, `aria-label` „Bucla pitch-ului” / EN „The pitch loop”) cu patru coloane egale, câte una pe moment, în ordinea: „Miza” / „Stakes”, „Întrebarea” / „The question”, „Falsa pistă” / „Head fake”, „Reagățarea” / „Re-hook”. Fiecare moment are `data-beat` (`miza`, `intrebarea`, `falsa-pista`, `reagatarea`), `data-state` (`done`, `now`, `next`), o pistă subțire cu umplere și numele dedesubt. Momentul curent are `aria-current="step"`, numele îngroșat. Umplerea (cât din pistă e colorată): 1 pentru momentele trecute, 0 pentru cele viitoare, iar pentru cel curent maximul dintre 0,12 și „cât din moment a trecut” (secțiunea 5.5.4). Înainte de începutul prezentării nu e marcat niciun moment (nimic nu are `aria-current`).

#### 3.1.8 Prompterul mic (modul „Prompter”)

Secțiune (`data-testid="prompter"`, `aria-label` „Ce spui”) cu un singur buton mare care conține fiecare frază a pasului pe un rând propriu (`data-testid="prompter-line"`), cu corp de 1,75 rem, gros; fraza curentă (`data-current="true"`) are culoarea plină, cele de dinainte (`data-past="true"`) sunt estompate, cele de după sunt cenușii; dedesubt bara buclei. Butonul are eticheta de accesibilitate „Fraza următoare” / EN „Next sentence”. O atingere pe text trece la fraza următoare; la ultima fraza nu se mai trece. Un pas nou pornește din nou de la prima frază (componenta se recreează pentru fiecare pas).

#### 3.1.9 Secțiunea „Unde s-a ajuns”

Apare în cardul pasului, dedesubtul butoanelor, doar când pasul este unul din cei cinci pași ai mesajului (`pagina`, `aprobarea`, `cumparare`, `arata-bilet`, `biletul`) și faptele au sosit de la server. Secțiune (`data-testid="remote-facts"`, `aria-label` „Unde s-a ajuns” / EN „Where things stand”, `data-state` = starea artistului, `data-purchase` = codul de bare al ultimei cumpărări sau gol) cu un titlu mic „Unde s-a ajuns” / „Where things stand” și propoziții, în funcție de pas:

| Pas | Propoziție | Text RO | Text EN | data-testid |
|---|---|---|---|---|
| `pagina`, `aprobarea` | starea | „Mesajul artistului <nume>: <stare>.” (de exemplu „Mesajul artistului Andru: Fără acord.”) | „The message of artist <nume>: <stare>.” | `remote-facts-state` |
| `pagina`, `aprobarea` | materialele: trei propoziții scrise una după alta, separate printr-un spațiu | „Portretul a sosit.” sau „Portretul nu a sosit încă.”; „Mostra de voce a sosit.” sau „Mostra de voce nu a sosit încă.”; „Proba e gata.” sau „Proba nu e gata încă.” | „The portrait has arrived.” / „The portrait has not arrived yet.”; „The voice sample has arrived.” / „The voice sample has not arrived yet.”; „The sample is ready.” / „The sample is not ready yet.” | `remote-facts-material` |
| `cumparare` | clientul demo | „Clientul demo: <nume>.” | „The demo client: <nume>.” | `remote-facts-demo` |
| `pagina`, `aprobarea`, `cumparare` | clipul făcut dinainte (atribute `data-status` = starea clipului sau gol, `data-attached="true"` când e pe un bilet) | vezi tabelul de mai jos | vezi tabelul | `remote-facts-premade` |
| `arata-bilet`, `biletul` | ultima cumpărare | „Ultimul bilet cumpărat: <prenume>, cu artistul <artist>.” sau, fără cumpărare, „Niciun bilet cumpărat încă în prezentarea asta.” | „The newest ticket bought: <prenume>, with artist <artist>.” / „No ticket bought in this pitch yet.” | `remote-facts-purchase` |
| `arata-bilet`, `biletul`, când există cumpărare | clipul cumpărătorului | „Clipul lui: <stare>.” (starea: „Se scrie textul”, „În coadă”, „Se generează”, „Gata”, „Nereușit”) sau, dacă nu a fost cerut, „Clipul lui nu a fost cerut: mesajul artistului nu e aprobat pentru cumpărători.” | „Their clip: <stare>.” (Text being written, Queued, Generating, Ready, Failed) / „Their clip was not asked for: the artist's message is not approved for buyers.” | `remote-facts-clip` |
| `arata-bilet`, `biletul`, când clipul e cel făcut dinainte | | „Biletul a primit clipul pregătit dinainte.” | „The ticket got the clip made ahead.” | `remote-facts-clip-premade` |

Textele clipului făcut dinainte (rândul `remote-facts-premade`), în ordinea condițiilor:

| Situație | Text RO | Text EN |
|---|---|---|
| nu există clip pentru numele clientului demo | „Clipul pentru <nume>: nu a fost cerut încă.” | „The clip for <nume>: not asked for yet.” |
| clipul e pe un bilet cumpărat | „Clipul pentru <nume> e pe biletul cumpărat.” | „The clip for <nume> is on the ticket that was bought.” |
| clipul a eșuat | „Clipul pentru <nume>: eșuat. Motivul: <motiv>” (motivul este mesajul eșecului, altfel codul lui, altfel gol) | „The clip for <nume>: failed. The reason: <motiv>” |
| altfel | „Clipul pentru <nume>: <stare>.” cu starea „se generează” (pentru „în coadă”, „se procesează” și „se scrie textul”), „gata” sau „eșuat” | „The clip for <nume>: <stare>.” cu „generating”, „ready”, „failed” |

După oricare din primele trei variante nu se adaugă nimic; după varianta „<stare>”, dacă există clip, nu e pe bilet și starea artistului nu e „Aprobat”, se adaugă un spațiu și „Ajunge la cumpărător doar după aprobarea organizatorului.” / EN „It reaches the buyer only after the organiser approves.” Exemplu din test: „Clipul pentru Ștefania: gata. Ajunge la cumpărător doar după aprobarea organizatorului.”

Stările artistului (textul din `<stare>`), în ordinea în care apar în fluxul din [35](35-mesaj-artist.md): „Fără acord” / „No consent”, „Lipsește portretul” / „Portrait missing”, „Lipsește proba” / „Sample missing”, „Proba se generează” / „The sample is being generated”, „Proba nu a reușit” / „The sample failed”, „Așteaptă aprobarea organizatorului” / „Waiting for the organiser's approval”, „Aprobat” / „Approved”, „Respins” / „Rejected”, „Așteaptă acordul artistului” / „Waiting for the artist's consent”.

#### 3.1.10 Zona de voce către QM

Un buton cu microfon (`remote-voice-hold`) care **se ține apăsat**: la apăsare începe ascultarea, la ridicarea degetului ascultarea se oprește. Textul butonului este „Ține apăsat și vorbește” / EN „Hold and speak”, iar cât ascultă „Te ascult. Ridică degetul când ai terminat.” / EN „Listening. Lift your finger when you are done.” (butonul are `data-listening="true"`). Tastatura: Enter sau Spațiu pornește, iar apăsat din nou oprește (nu se repetă la tasta ținută). Meniul contextual al butonului este oprit. Butonul e dezactivat până când pagina află dacă browserul poate asculta. Dacă browserul nu poate asculta, în loc de buton apare „Browserul acestui telefon nu poate asculta. Scrie fraza mai jos.” / EN „This phone's browser can't listen. Type the sentence below.” (`remote-voice-none`).

După ce ascultarea s-a oprit și s-a înțeles ceva, apare un bloc (`remote-voice-heard`): „Am înțeles” / EN „I heard” urmat de textul înțeles între „ ”, și două butoane: „Trimite lui QM” / EN „Send to QM” (primar, `remote-voice-send`) și „Încă o dată” / EN „Again” (secundar; golește textul). **Nimic nu pleacă fără apăsarea pe „Trimite lui QM”.** În timpul ascultării textul înțeles până acum se arată în direct sub buton. Probleme (text secundar): microfon refuzat sau serviciu refuzat: „Microfonul nu a pornit. Dă voie microfonului în browser sau scrie fraza.” / EN „The microphone didn't start. Allow the microphone in the browser or type the sentence.”; ascultare terminată fără niciun cuvânt: „Nu am auzit nimic. Încearcă din nou.” / EN „I didn't hear anything. Try again.”

### 3.2 Prompterul pe tot ecranul (strat peste telefon)

Se deschide cu „Pe tot ecranul” (3.1.2, rândul 4b). Un dialog (`role=dialog`, `aria-modal`, `aria-label` „Prompter pe tot ecranul” / EN „Full-screen prompter”, `data-testid="prompter-stage"`, atributele `data-pace` și `data-playing`) care acoperă toată fereastra (fix, deasupra restului, fundal aproape negru, text alb), cu trei zone verticale:

| Zonă | Conținut | data-testid |
|---|---|---|
| Sus | titlul pasului (1 rem, gros) și numărătoarea „Pasul <la> din <din>” sub el; la dreapta butonul „Ieși” / EN „Exit” (contur subțire, înălțime minimă 44 px) care închide dialogul | `prompter-stage-close` |
| Mijloc | toate frazele pasului ca un singur text mare (corp între 2 rem și 3,2 rem, gros), pe cuvinte; la fiecare început de frază nouă (alta decât prima) se pune un spațiu vertical; zona derulează singură, fără bară vizibilă, cu margini estompate sus și jos; un clic pe text mută la fraza următoare. Fiecare cuvânt este un `span` cu `data-state` `said` (spus, estompat), `now` (de spus acum, alb cu o subliniere colorată groasă) sau `next` (de spus, ușor estompat). Cuvântul curent este ținut în mijlocul ecranului (derulare lină, sau instantanee dacă preferința de mișcare redusă e pusă). Când toate cuvintele au fost spuse: „Gata. „Înainte” pentru pasul următor.” / EN „Done. "Next" for the next step.” Dacă pasul nu are fraze: „Aici nu ai o frază fixă. Lasă ecranul să vorbească.” | `prompter-stage-text`; cuvintele `prompter-word` |
| Jos | bara buclei (aceeași ca la 3.1.7, cu culori pentru fundal închis); grupul de ritmuri (`role=radiogroup`, `aria-label` „Cum înaintează textul” / EN „How the text moves”) cu trei opțiuni rotunjite: „La atingere” / „On tap”, „În ritm” / „Steady pace”, „După voce” / „Follow my voice” (ultima apare doar dacă browserul poate asculta); lângă ele, doar când ritmul nu e „La atingere”, butonul „Pornește” / „Start” sau „Pauză” / „Pause”; sub ele, doar la „După voce”, linia de stare (`role=status`): „Te ascult: cuvintele se aprind pe măsură ce le spui.” / EN „Listening: words light up as you say them.” sau „Microfonul nu e pornit. Apasă „Pornește” sau treci la „În ritm”.” / EN „The microphone is off. Press "Start" or switch to "Steady pace".”; apoi rândul „Înapoi” (secundar) și „Înainte” (primar), înalte, cu aceleași nume ca în bara fixă; ele trimit aceleași comenzi „înapoi”/„înainte” ca butoanele din bara fixă a paginii | ritmurile `prompter-pace-tap`, `prompter-pace-pace`, `prompter-pace-voice`; `prompter-play`; `prompter-stage-back`, `prompter-stage-next` |

Comportamentul ritmurilor este în secțiunea 5.5.3. Dialogul se închide doar cu „Ieși”; când pasul se schimbă cât dialogul e deschis (după „Înainte” sau „Înapoi”), dialogul se reface pentru pasul nou, cu frazele lui, pornit de la primul cuvânt și cu ritmul „La atingere”.

### 3.3 Panoul selfie (în cardul pasului „Pagina artistului, pe viu”)

Apare în cardul pasului `pagina`, ca primul element al listei de butoane (3.1.2). Este un bloc (`data-testid="selfie-panel"`, atributul `data-consent` cu „yes” sau „no”) cu titlul mic „Selfie pentru portret” / EN „A selfie for the portrait”. De sus în jos:

| # | Element | Text RO | Text EN | Condiție de afișare | Acțiune | data-testid |
|---|---|---|---|---|---|---|
| 1 | Blocul acordului | „Mai întâi acordul. Îl apeși tu: ești artistul, e chipul și vocea ta.”; pliantul „Textul acordului” cu textul de acord al artistului, în limba curentă ([35](35-mesaj-artist.md)); căsuța „Am citit și sunt de acord.”; butonul „Îmi dau acordul” | „Consent first. You press it: you are the artist, it is your face and your voice.”; „The consent text”; „I have read it and I agree.”; „I give my consent” | doar când faptele au sosit și artistul nu are acord | căsuța nu e bifată implicit; butonul e dezactivat până la bifare și cât durează trimiterea; apăsat cere acordul prin același drum ca pagina artistului (versiunea curentă a textului) | `selfie-consent` (blocul), `selfie-consent-text`, `selfie-consent-box`, `selfie-consent-give` |
| 2 | Butonul de fișier | „Fă un selfie” (după ce există o poză: „Fă alt selfie”); lângă el numele fișierului ales sau „Niciun fișier ales” | „Take a selfie” / „Take another selfie”; „No file chosen” | mereu | intrarea de fișier acceptă imagini (`image/*`) și cere camera din față (atributul de captură „user”); pe laptop deschide selectorul de fișiere | `selfie-file` (pe intrarea de fișier) |
| 3 | Previzualizarea | imaginea, cu textul alternativ „Selfie-ul tău, încă netrimis” / EN „Your selfie, not sent yet”, lățime plină, înălțime maximă 18 rem | | doar când există o poză aleasă | nu are | `selfie-preview` |
| 4 | „Trimite ca portret” | „Trimite ca portret” (cât trimite: „Se trimite…”) | „Send as the portrait” / „Sending…” | doar când există o poză | dezactivat fără acord, cât trimite sau cât o altă apăsare așteaptă; apăsat trimite poza (5.2.6) | `selfie-send` |
| 5 | Nota „fără acord” | „Fără acord nu se trimite nicio poză.” | „Without the consent no photo is sent.” | cu poză, fără acord | nu are | nu are |
| 6 | „Generează clipul” | „Generează clipul pentru <nume>” | „Generate the clip for <nume>” | doar când există acord și portret și nu există poză nouă în așteptare, iar clipul pentru acest nume nu există, a eșuat sau e deja pe un bilet | pornește generarea (5.2.7) | `selfie-generate` |
| 7 | Linia de rezultat | textul rezultatului sau al erorii (5.2.7), `role=alert` pentru eroare, `role=status` altfel, `data-tone` | | după prima acțiune | nu are | `selfie-note` |

Poza se micșorează în browser înainte de trimitere: desenată pe o pânză cu latura lungă de cel mult 1280 de pixeli (nu se mărește niciodată) și codificată JPEG cu calitate 0,86, cu orientarea din fișier respectată. Dacă fișierul nu poate fi citit ca imagine, nota spune „Fișierul nu a putut fi citit ca imagine. Alege un JPEG sau un PNG.” / EN „The file could not be read as an image. Choose a JPEG or a PNG.” și previzualizarea dispare.

### 3.4 `/prezentare/ecran` (pagina în care un browser devine ecran de scenă)

Doar proprietarul. Pagina folosește cadrul obișnuit al aplicației (antet de site, coloană îngustă). Titlul paginii (h1) „Ecranul de scenă” / EN „The stage screen”, subtitlul „Laptopul de pe scenă arată singur ce apeși pe telefon.” / EN „The laptop on stage shows by itself what you press on the phone.” Două carduri, de sus în jos:

| Card | Conținut | data-testid |
|---|---|---|
| 1 | lista numerotată: „Deschide această pagină pe laptopul care se vede în sală și apasă butonul de mai jos.” / „Open this page on the laptop the room sees and press the button below.”; „Pe telefon, deschide Telecomanda. Fiecare apăsare ajunge aici în cam o secundă.” / „On the phone, open the Remote. Every press arrives here in about a second.”; „Ecranul rămâne al tău: poți da clic oriunde. La următoarea apăsare pe telefon, urmează din nou.” / „The screen stays yours: you may click anywhere. At the next press on the phone it follows again.”; apoi comutatorul (3.4.1) | rădăcina paginii: `stage-page` |
| 2 | codul QR (pătrat de 9,5 rem, fundal alb, `role=img`, `aria-label` „Cod QR către Telecomandă, pentru telefonul tău. Telefonul cere parola o dată.” / EN „QR code to the Remote, for your phone. The phone asks for the password once.”), lângă el același text ca paragraf și legătura „Deschide Telecomanda” / EN „Open the Remote” spre `/telecomanda` (fără aducere din timp). Pe ecran îngust (sub 640 px) codul și textul se așază unul sub altul | `stage-remote-link` |

Codul QR codifică adresa completă a telecomenzii și nimic altceva: schema (din antetul „x-forwarded-proto”, altfel „http” dacă gazda începe cu „localhost”, altfel „https”), gazda (din antetul „x-forwarded-host”, altfel antetul „host”, altfel „localhost:3000”) și calea `/telecomanda`. Nu poartă sesiune, jeton sau parolă: telefonul cere parola o dată.

#### 3.4.1 Comutatorul ecranului de scenă

Bloc (`data-testid="stage-setup"`, `data-on` „true” sau „false”). O insignă (`role=status`): „Acest ecran urmează telecomanda.” / EN „This screen follows the remote.” (verde) sau „Acest ecran nu urmează telecomanda.” / EN „This screen does not follow the remote.” (neutră). Dedesubt un singur buton, mare: când nu urmează, „Acest ecran urmează telecomanda” / EN „This screen follows the remote” (primar, `stage-enable`); când urmează, „Oprește urmărirea” / EN „Stop following” (secundar, `stage-disable`). Starea vine din browser (5.2.1), nu de la server.

### 3.5 Ecranul de scenă în sine (urmăritorul, pe orice pagină)

Urmăritorul este montat o singură dată, în cadrul comun al tuturor paginilor, și nu desenează nimic într-un browser nemarcat. Într-un browser marcat desenează două lucruri:

| Element | Text | Poziție și înfățișare | data-testid |
|---|---|---|---|
| Cipul „Ecran de scenă” | „Ecran de scenă · urmează telecomanda” / EN „Stage screen · follows the remote”; când ultima întrebare către server a eșuat: „Ecran de scenă · nu e conectat” / EN „Stage screen · not connected” | fix, jos stânga, 0,5 rem de margine, înălțime 1,6 rem, formă de pilulă, text de 0,6875 rem, un punct colorat în față; în starea nu e conectat fundal și text de avertizare; pe ecran sub 48 rem textul se ascunde vizual (rămâne pentru cititoare de ecran), rămân punctul și butonul; ascuns în panourile încorporate ale peretelui Regiei (atributul `data-pane` pe `html`) | `stage-chip`, atributul `data-online` |
| Butonul din cip | pictogramă „x”; `aria-label` și `title` „Oprește urmărirea telecomenzii pe acest ecran” / EN „Stop following the remote on this screen” | în dreapta cipului, 1,25 rem | `stage-chip-stop`; oprește urmărirea (ca „Oprește urmărirea” din 3.4.1) |
| Bucla pentru sală (3.5.1) | numele momentului, mare, câteva secunde la fiecare moment nou, și bara cu cele patru momente | vezi 3.5.1 | `stage-loop`, `stage-loop-title` |

Dacă browserul blochează stocarea locală, marcajul rămâne doar cât pagina nu se reîncarcă (copie în memorie).

#### 3.5.1 Bucla pentru sală

Dacă pasul curent este nul nu se desenează nimic. Altfel, un strat fix (în partea de jos a ferestrei, deasupra benzii „Demo” cu 0,9 rem, centrat, care nu primește clicuri, ascuns cititoarelor de ecran, ascuns în panourile încorporate) conține:

- **Anunțul momentului** (`stage-loop-title`): un card rotunjit, întunecat, cu „<nr> / 4” (numărul momentului, de exemplu „3 / 4”) și numele momentului, foarte mare (între 3 rem și 5,5 rem); apare 2600 ms când prezentarea **intră într-un moment nou** (nu la fiecare pas din interiorul lui) și dispare apoi (intrarea cu o animație scurtă, dezactivată la mișcare redusă).
- **Bara momentelor** (aceeași listă ca la 3.1.7, lățime minimă a lui 32 rem sau 48% din fereastră, în funcție de care e mai mică, pe un panou translucid): desenată **numai** când pagina curentă nu este Event Control (`/control`); pe Event Control, care își are propriile bare, apare doar anunțul.

### 3.6 Intrările spre telecomandă

Legăturile către `/telecomanda` și `/prezentare/ecran` de pe alte pagini sunt descrise în modulele lor; aici sunt doar contractul și testid-urile:

| Unde | Element | Text | data-testid | Modul |
|---|---|---|---|---|
| `/start` (proprietar) | card „Prezentarea de pe telefon” (titlu „Prezentarea de pe telefon” / „The pitch from the phone”, text „Conduci prezentarea în 20 de pași de pe telefon, iar laptopul de pe scenă urmează.” / „You lead the pitch in 20 steps from the phone, and the laptop on stage follows.”) cu butonul secundar „Telecomanda” / „Remote” (spre `/telecomanda`, fără aducere din timp) și legătura „Ecranul de scenă” / „The stage screen” (spre `/prezentare/ecran`) | | `start-remote`, `start-stage` | [04](04-start-reset.md) |
| `/regie` (proprietar) | rând „Telecomanda” cu același text și butonul „Deschide Telecomanda” (cu eticheta „Deschide <ce>” din cadrul Regiei) | | `regie-remote` | [37](37-regie-scenarii.md) |
| Meniul și titlurile | numele „Telecomanda” / „Remote” și „Ecranul de scenă” / „The stage screen” sunt titluri de pagină cunoscute (vezi titlul filei, mai sus) | | | [03](03-cadru-limba-tur.md) |

Stările paginii `/telecomanda`:

| Stare | Ce se vede |
|---|---|
| Încărcare | schelet de pagină până când starea e citită de pe server |
| Gol (prezentarea nu a început) | cardul „Pregătire”, pasul „Prezentarea nu a început”, linia de stare „Nimic trimis încă”, indiciul (dacă nu a urmat nimeni), butonul „Oprește prezentarea” dezactivat |
| Rulează | cardul pasului cu pașii lui, „Pregătirea” pliată |
| Eroare de rețea | linia de stare „offline”; apăsările care eșuează dau nota „Nu a mers. Apasă din nou.” / EN „That did not work. Press again.” și starea se întoarce la cea de dinainte de apăsare |
| Fără drept | un rol ne-proprietar nu ajunge pe pagină: 403 de la poartă; un proprietar fără sesiune este trimis la `/parola`; dacă pagina e totuși cerută cu un rol, ea răspunde „nu există” (pagina 404 a aplicației) |
| Telefon (sub 768 px) | pagina este gândită pentru telefon, la orice lățime; pe 390 px nimic nu depășește lățimea (fără derulare pe orizontală), fiecare control are cel puțin 44 px în ambele dimensiuni și un nume accesibil |

## 4. Date

Colecțiile se numesc exact ca în [02](02-magazie-date.md), secțiunea 4.2. Câmpurile stării sunt numite aici cu litere mici și liniuță jos; ele sunt și numele din răspunsul `GET /api/prezentare` și din rândul stocat (aceeași formă).

### 4.1 Ce citește și ce scrie modulul

| Colecție | Operație | Cheie | Cine o deține |
|---|---|---|---|
| `prezentare` | citește la fiecare cerere de stare, scrie la fiecare apăsare cu efect și la confirmarea ecranului | `state` | acest modul (colecția e în grupa de resetare „scenarii”, [04](04-start-reset.md)) |
| `journal` | adaugă o intrare `prezentare.*` la fiecare apăsare cu efect (secțiunea 4.9) | | [02](02-magazie-date.md) |
| `mesaj_artist` | citește profilul artistului demo, probele, clipurile, cumpărările (`pick:<cod>`) pentru „Unde s-a ajuns”; scrie doar prin operațiile din [35](35-mesaj-artist.md) (acordul, proba, aprobarea, destinațiile, clipul făcut dinainte, portretul) | | [35](35-mesaj-artist.md) |
| `scenario_runs` și `control` | scrie prin pornirea și oprirea scenariilor „Seara grea” și „Un clip explodează” | `current`, `state` | [37](37-regie-scenarii.md), [08](08-event-control.md) |
| `tickets`, `campaigns`, `carts` | nu le scrie; paginile de pe scenă (bilet, campanie, magazin) le citesc | | [24](24-magazin-cos-plata.md), [25](25-bilet-locatie.md), [32](32-campanii-clipuri.md) |

Modulul **nu** scrie în `qm_log`: propoziția relayată este trimisă de fereastra lui QM de pe scenă exact ca una tastată, deci [10](10-qm.md) o înregistrează la fel ca pe oricare alta.

### 4.2 Starea prezentării (`prezentare`, rândul `state`)

O singură înregistrare. Un rând lipsă înseamnă „neînceput”.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `rev` | număr întreg, începe de la 0 | da | numără fiecare schimbare pe care o face telefonul; scena aplică o stare al cărei (`epoch`, `rev`) nu l-a aplicat încă | 4 |
| `length` | `full` sau `short` | da | lungimea aleasă; implicit `full` | `short` |
| `step_id` | id de pas (secțiunea 4.5) sau nul | da | pasul afișat; nul cât prezentarea nu a început sau după oprire | `poarta` |
| `href` | text (adresă pe același site) sau gol | da | ce trebuie să deschidă scena; gol cât nu a început | `/control?ecran=complet` |
| `say` | nul sau obiect cu `rev` (număr) și `text` (text) | da | ultima propoziție relayată lui QM; `rev` este `rev`-ul la care a fost relayată | `{rev: 3, text: "Yes"}` |
| `ack_rev` | număr întreg | da | cel mai nou `rev` pe care o scenă a spus că l-a aplicat; implicit 0 | 3 |
| `updated_at` | moment ISO sau gol | da | ultima schimbare (inclusiv schimbarea numelui demo) | `2026-12-03T18:00:05.000Z` |
| `epoch` | moment ISO sau gol | da | începutul rulării acestei stări: momentul primei schimbări după pornire sau după resetare; `rev` o ia de la 1 după resetare, deci două stări se deosebesc după (`epoch`, `rev`) | `2026-12-03T18:00:00.000Z` |
| `demo_name` | prenume | da | prenumele clientului demo; implicit „Ioana” | „Ștefania” |
| `map` | nul sau obiect cu `rev` și `cmd` | da | ultima comandă pentru harta 3D; `cmd` este una din cele nouă din 3.1.4 | `{rev: 5, cmd: "fly:bar-6"}` |

Starea „neînceput” (de la care pornește totul): `rev` 0, `length` `full`, `step_id` nul, `href` gol, `say` nul, `ack_rev` 0, `updated_at` gol, `epoch` gol, `demo_name` „Ioana”, `map` nul.

### 4.3 Faptele pentru telefon (răspunsul `GET /api/prezentare/fapte`)

Nu se stochează: se calculează la cerere din [35](35-mesaj-artist.md). Doar pentru artistul demo (sluguri: `andru`).

| Câmp | Tip | Sens | Exemplu |
|---|---|---|---|
| `artist.slug`, `artist.name` | text | artistul demo | `andru`, „Andru” |
| `artist.state` | una din stările din 3.1.9 (în cod: fără acord, fără portret, fără probă, proba se generează, proba a eșuat, așteaptă aprobarea, aprobat, respins, așteaptă acordul) | unde stă mesajul artistului | `awaiting_approval` |
| `artist.portrait` | adevărat/fals | există un portret | adevărat |
| `artist.voice` | adevărat/fals | există acord **și** o mostră de voce păstrată | adevărat |
| `artist.sample_ready` | adevărat/fals | proba (clipul de probă al artistului) are starea „gata” | fals |
| `artist.destinations` | listă din `thanks`, `content`, `promo`, în ordinea aceasta | unde merge proba aprobată | `["thanks"]` |
| `artist.sample` | nul sau `{id, status}` | job-ul probei și starea lui, ca telefonul să-i ceară starea reală | `{id: "…", status: "ready"}` |
| `purchase` | nul sau `{barcode, first_name, artist_name, at, clip, premade}` | cea mai nouă cumpărare a acestei rulări a prezentării (mai jos); doar prenumele, niciodată adresa sau restul numelui; `clip` este starea clipului cumpărătorului sau nul; `premade` este adevărat când biletul a primit clipul făcut dinainte | |
| `demo.name` | prenume | prenumele clientului demo din starea prezentării | „Ioana” |
| `demo.clip` | nul sau `{id, status, failure, attached}` | clipul făcut dinainte pentru acest prenume (potrivire după primul cuvânt, fără majuscule și fără diacritice, regula din [35](35-mesaj-artist.md)); `failure` are `code` și `message` când a eșuat; `attached` este adevărat când un bilet l-a primit | |

„Cea mai nouă cumpărare a acestei rulări”: dintre cumpărările în care cumpărătorul a ales un artist, cea mai nouă al cărei moment este cel puțin `epoch`-ul prezentării; dacă `epoch` este gol (prezentarea n-a început niciodată), cea mai nouă dintre toate. O cumpărare de dinaintea începutului rulării nu este „biletul cumpărat în prezentare”.

### 4.4 Valorile ținute în browserul ecranului de scenă și al telefonului

Ele nu trec prin server; sunt specifice browserului.

| Valoare | Unde | Sens |
|---|---|---|
| marcajul „ecran de scenă” | browserul de pe laptop | „1” când browserul urmează telecomanda; altfel absent |
| jetonul aplicat | același browser | `epoch` și `rev` ale ultimei stări aplicate, lipite cu o bară verticală între ele; ca o reîncărcare să nu mute scena din nou |
| jetonul propoziției spuse | același browser | `epoch` și `rev`-ul propoziției, lipite la fel, pentru ultima propoziție dată lui QM; nul = browserul încă nu s-a uitat |
| jetonul comenzii de hartă | același browser | la fel pentru ultima comandă de hartă |
| modul ales pe telefon | browserul telefonului | „remote” sau „prompter” |

Toate sunt în stocarea locală a browserului, cu o copie în memorie dacă stocarea e blocată. Numele cheilor sunt la alegerea constructorului; trebuie doar să nu se amestece între ele.

### 4.5 Scenariul: cei 20 de pași în 7 mișcări

Mișcările (RO / EN): 1 „Cârligul” / „The hook”; 2 „Cine suntem” / „Who we are”; 3 „Dovada” / „The proof”; 4 „Lățimea” / „The breadth”; 5 „Banii” / „The money”; 6 „Încercați voi” / „Try it yourselves”; 7 „Cererea” / „The ask”. Eticheta: „Mișcarea <n> din 7 · <nume>” / „Movement <n> of 7 · <nume>”.

Momentele buclei (RO / EN): `miza` „Miza” / „Stakes”; `intrebarea` „Întrebarea” / „The question”; `falsa-pista` „Falsa pistă” / „Head fake”; `reagatarea` „Reagățarea” / „Re-hook”. Eticheta listei: „Bucla pitch-ului” / „The pitch loop”.

| Nr | Id | Mișcare | În versiunea scurtă | Moment | Ce deschide scena (`href`) | Observații |
|---|---|---|---|---|---|---|
| 1 | `seara` | 1 | da | `miza` | `/prezentare/s/seara` | slide ([36](36-prezentare-ecrane.md)) |
| 2 | `fraza` | 2 | da | `miza` | `/prezentare/s/fraza` | slide |
| 3 | `cinci` | 2 | nu | `intrebarea` | `/prezentare/s/cinci` | slide |
| 4 | `intrarea` | 3 | da | `intrebarea` | `/control?ecran=complet` | are notă; pornește și oprește seara grea |
| 5 | `poarta` | 3 | da | `intrebarea` | `/control?ecran=complet` | notă; propoziție pentru QM |
| 6 | `barul` | 3 | nu | `intrebarea` | `/control?ecran=complet` | notă; două propoziții |
| 7 | `scandalul` | 3 | nu | `intrebarea` | `/control?ecran=complet` | notă; raportul, propoziție, înapoi la hartă |
| 8 | `tranzitia` | 3 | nu | `falsa-pista` | `/control?ecran=complet` | fără butoane |
| 9 | `stratul` | 4 | nu | `falsa-pista` | `/prezentare/s/stratul` | slide; o singură frază |
| 10 | `legatura` | 4 | nu | `falsa-pista` | `/consola/integrare` | [22](22-integrare-ingestie.md) |
| 11 | `artistul` | 5 | nu | `falsa-pista` | `/demo/client` | |
| 12 | `pagina` | 5 | da | `falsa-pista` | `/artist/andru` | notă; selfie; o singură frază; pas al mesajului |
| 13 | `aprobarea` | 5 | da | `falsa-pista` | `/consola/mesaj-artist` | notă; aprobă și trei destinații; pas al mesajului |
| 14 | `roata` | 5 | nu | `falsa-pista` | `/prezentare/s/roata` | slide |
| 15 | `clipul` | 5 | nu | `falsa-pista` | `/campanii/campaign%3Abeach-please-2027-clipuri` | notă; trei butoane |
| 16 | `cumparare` | 5 | da | `reagatarea` | `/magazin` | notă; pas al mesajului |
| 17 | `arata-bilet` | 5 | da | `reagatarea` | `/consola/mesaj-artist` | notă; **deschide biletul cumpărat** în loc de adresă; pas al mesajului |
| 18 | `codurile` | 6 | nu | `reagatarea` | `/qr` | fără butoane |
| 19 | `biletul` | 6 | da | `reagatarea` | `/consola/mesaj-artist` | notă; o singură frază; pas al mesajului |
| 20 | `cererea` | 7 | da | `reagatarea` | `/prezentare/s/cererea` | notă; slide |

Versiunea scurtă are 10 pași: 1, 2, 4, 5, 12, 13, 16, 17, 19, 20. Sunt șase slide-uri: pașii 1, 2, 3, 9, 14, 20 (`seara`, `fraza`, `cinci`, `stratul`, `roata`, `cererea`). Pașii mesajului sunt 12, 13, 16, 17, 19. Numărul de pași din antetul „Pasul <la> din <din>” este totdeauna 20. Pașii nu au aceleași identificatoare ca pașii turului ghidat din [03](03-cadru-limba-tur.md).

Momentul fiecărui pas (coloana „Moment”) și „cât din moment a trecut” (pentru umplerea pistei): `miza` are pașii 1, 2 (0 și 1); `intrebarea` are pașii 3, 4, 5, 6, 7 (0, 0,25, 0,5, 0,75, 1); `falsa-pista` are pașii 8 până la 15 (0 până la 1, în opt trepte egale de 1/7); `reagatarea` are pașii 16 până la 20 (0, 0,25, 0,5, 0,75, 1). Un moment cu un singur pas ar avea 1.

### 4.6 Acțiunile pașilor (butoanele din cardul pasului)

Fiecare acțiune are un id (unic în pas), un fel, o etichetă și o țintă. Etichetele sunt în tabel (RO / EN).

| Pas | Id | Fel | Etichetă RO | Etichetă EN | Țintă |
|---|---|---|---|---|---|
| `intrarea` | `seara-pregatita` | `scenario` | „Pornește seara grea: festival plin, trei probleme” | „Start the hard evening: a full festival, three problems” | scenariul `seara-grea` |
| `intrarea` | `opreste-seara` | `scenario-stop` | „Oprește seara grea” | „Stop the hard evening” | scenariul `seara-grea` |
| `poarta` | `trimite` | `say` | „QM: trei oameni la poarta de nord-vest” | „QM: three people to the northwest gate” | „QM, send three more people from the gates to help at the northwest gate.” |
| `barul` | `intreaba` | `say` | „QM: ce e la barul 6?” | „QM: what is wrong at bar 6?” | „QM, I see an issue at bar six. What is it?” |
| `barul` | `aprovizioneaza` | `say` | „QM: trimite comanda de aprovizionare” | „QM: send the restock order” | „Send the restock order.” |
| `scandalul` | `semn` | `open` | „Deschide semnul de exclamare: raportul de pe teren” | „Open the exclamation mark: the report from the ground” | `/control?ecran=complet&raport=incident` |
| `scandalul` | `securitate` | `say` | „QM: trimite securitatea” | „QM: send security” | „QM, send security.” |
| `scandalul` | `harta` | `open` | „Închide raportul, înapoi la hartă” | „Close the report, back to the map” | `/control?ecran=complet` |
| `pagina` | `selfie` | `selfie` | „Fă un selfie: poza devine portretul artistului” | „Take a selfie: the photo becomes the artist's portrait” | artistul `andru` (panoul din 3.3, fără etichetă de buton) |
| `pagina` | `voce` | `phone` | „Deschide pagina artistului pe acest telefon: poza și vocea” | „Open the artist page on this phone: the photo and the voice” | `/artist/andru` (se deschide pe telefon) |
| `pagina` | `organizator` | `open` | „Arată pagina organizatorului” | „Show the organiser page” | `/consola/mesaj-artist` |
| `pagina` | `artist` | `open` | „Arată pagina artistului” | „Show the artist page” | `/artist/andru` |
| `aprobarea` | `aproba` | `approve` | „Aprobă proba” | „Approve the sample” | artistul `andru` |
| `aprobarea` | `dest-multumire` | `destination` | „Destinație: mesajele de mulțumire pentru cumpărători” | „Destination: thank-you messages for buyers” | `thanks` |
| `aprobarea` | `dest-continut` | `destination` | „Destinație: echipa de conținut” | „Destination: the content team” | `content` |
| `aprobarea` | `dest-promovare` | `destination` | „Destinație: promovare” | „Destination: promotion” | `promo` |
| `clipul` | `explodeaza` | `scenario` | „Pornește „Un clip explodează”” | „Start “A clip takes off”” | scenariul `un-clip-explodeaza` |
| `clipul` | `organizator` | `open` | „Arată clipurile la organizator” | „Show the clips at the organiser” | `/consola/clipuri` |
| `clipul` | `studio` | `open` | „Fă un clip în Studio” | „Make a clip in the Studio” | `/consola/studio/fani/vertical?demo=1` |
| `cumparare` | `magazin` | `open` | „Arată din nou magazinul” | „Show the shop again” | `/magazin` |
| `arata-bilet` | `bilet` | `ticket` | „Arată biletul cumpărat” | „Show the ticket that was bought” | cel mai nou bilet al rulării |
| `arata-bilet` | `organizator` | `open` | „Arată pagina organizatorului” | „Show the organiser page” | `/consola/mesaj-artist` |
| `biletul` | `coduri` | `open` | „Arată din nou codurile QR” | „Show the QR codes again” | `/qr` |
| `biletul` | `bilet` | `ticket` | „Arată biletul cumpărat” | „Show the ticket that was bought” | cel mai nou bilet al rulării |
| `biletul` | `organizator` | `open` | „Arată pagina organizatorului” | „Show the organiser page” | `/consola/mesaj-artist` |

Ceilalți pași (`seara`, `fraza`, `cinci`, `tranzitia`, `stratul`, `legatura`, `artistul`, `roata`, `cumparare` în afară de „Arată din nou magazinul”, `codurile`, `cererea`) nu au alte butoane. Propozițiile pentru QM sunt în engleză, limba în care QM răspunde implicit ([10](10-qm.md)).

**Lista adreselor permise** (singurele pe care scena le poate primi, plus pagina unui bilet): `/control?ecran=complet`, `/control?ecran=complet&raport=incident`, cele șase slide-uri `/prezentare/s/<slide>`, `/consola/integrare`, `/demo/client`, `/artist/andru`, `/consola/mesaj-artist`, `/campanii/campaign%3Abeach-please-2027-clipuri`, `/consola/clipuri`, `/consola/studio/fani/vertical?demo=1`, `/magazin`, `/qr`. Ea se obține din adresele pașilor și din adresele acțiunilor de felul `open`; adăugarea unui pas sau a unei acțiuni noi nu cere altă modificare.

**Adresele din apropiere** (pentru aducerea din timp): pentru un pas și o lungime, adresa pasului următor, apoi a celui dinainte (în lungimea aleasă), apoi adresele acțiunilor `open` ale pasului curent, fără dubluri, în ordinea aceasta. Exemple: de la `fraza`, lungime întreagă: `/prezentare/s/cinci`, `/prezentare/s/seara`; de la `scandalul`: `/control?ecran=complet`, `/control?ecran=complet&raport=incident`.

### 4.7 Textele pașilor (verbatim; „spune” = ce are prezentatorul de spus; „nota” = ce are de apăsat)

Textele sunt în dicționarul aplicației (RO și EN), ca cele din modulele anterioare ([03](03-cadru-limba-tur.md)). Fiecare pas are: titlu, una sau două fraze „spune”, uneori o notă. Mai jos, toate.

**1. `seara`.** RO titlu „Seara grea” · EN „The hard evening”.
- spune 1: „E joi seara, peste 75 de mii de oameni în festival, și trei lucruri merg prost în același timp.” / „It's Thursday night, over 75 thousand people at the festival, and three things go wrong at the same time.”
- spune 2: „Azi, organizatorul află de ele prin stație, cu minute întârziere. La o poartă, câteva minute înseamnă mii de oameni blocați la intrare.” / „Today the organiser hears about them over the radio, minutes late. At a gate, a few minutes means thousands of people stuck outside.”

**2. `fraza`.** „O frază” · „One sentence”.
- spune 1: „Așa că ne-am pus o singură întrebare.” / „So we asked ourselves one question.”
- spune 2: „Poate un singur om să conducă o seară ca asta de pe telefon?” / „Can one person run a night like this from a phone?”

**3. `cinci`.** „Ce am construit” · „What we built”.
- spune 1: „În hackathon am construit cinci părți.” / „In this hackathon we built five parts.”
- spune 2: „Nu vă răspund cu slide-uri. Vă răspund pe viu.” / „I won't answer with slides. I'll answer live.”

**4. `intrarea`.** „Intrarea în camera de control” · „Entering the control room”.
- spune 1: „Asta e seara de adineauri. Datele sunt simulate, comenzile sunt reale.” / „This is that night. The data is simulated, the commands are real.”
- spune 2: „Prima problemă: poarta de nord-vest.” / „First problem: the north-west gate.”
- nota: „Apasă întâi „Pornește seara grea”. Apăsat din nou, o ia de la capăt. La sfârșit, „Oprește seara grea” pune ceasul la loc.” / „Press “Start the hard evening” first. Pressed again, it starts over. At the end, “Stop the hard evening” puts the clock back.”

**5. `poarta`.** „Poarta de nord-vest” · „The northwest gate”.
- spune 1: „Nu am deschis niciun meniu. Am vorbit, iar oamenii au primit sarcina pe telefon.” / „I didn't open a single menu. I spoke, and people got the task on their phones.”
- spune 2: „Una rezolvată. Dar barul 6 rămâne fără stoc.” / „One solved. But bar 6 is running out of stock.”
- nota: „Întâi comanda către QM. Fraza o spui cât merg oamenii pe hartă.” / „First the command to QM. Say the sentence while the people walk on the map.”

**6. `barul`.** „Barul 6” · „Bar 6”.
- spune 1: „QM nu doar execută. Întâi îmi spune ce se întâmplă, apoi face ce îi cer.” / „QM doesn't just obey. First it tells me what is going on, then it does what I ask.”
- spune 2: „Două. A treia problemă nu o vede nicio cameră.” / „Two. The third problem no camera can see.”
- nota: „Întâi întrebarea, apoi comanda de aprovizionare. Notificarea apare sus, pe ecran.” / „First the question, then the restock order. The notice shows at the top of the screen.”

**7. `scandalul`.** „Scandalul” · „The fight”.
- spune 1: „Raportul vine de la un om de pe teren. Echipa ajunge, iar QM spune singur raportul.” / „The report comes from a person on the ground. The team arrives, and QM reads out the report by itself.”
- spune 2: „Trei probleme, două minute, niciun telefon dat. Răspunsul e da.” / „Three problems, two minutes, not one phone call. The answer is yes.”
- nota: „Întâi deschizi raportul, apoi îi ceri lui QM securitatea. Echipa se vede pe hartă și ajunge în mai puțin de un minut. Raportul îl spune QM singur.” / „First open the report, then ask QM for security. The team shows on the map and gets there in under a minute. QM gives the report by itself.”

**8. `tranzitia`.** „Tranziția” · „The transition”.
- spune 1: „Până aici pare o aplicație de operațiuni.” / „So far it looks like an operations app.”
- spune 2: „Dar nu asta vă vindem. Partea care contează pentru voi abia acum începe.” / „But that's not what we're selling you. The part that matters to you starts now.”

**9. `stratul`.** „Stratul” · „The layer”.
- spune 1: „Organizatorul își înscrie evenimentul la voi. De acolo, toată organizarea se face aici: oameni, contracte, logistică, siguranță.” / „The organiser lists the event with you. From there, all the organising happens here: people, contracts, logistics, safety.”

**10. `legatura`.** „Cum se leagă” · „How it connects”.
- spune 1: „Nu vă schimbăm platforma. Ascultăm ce trimite ea.” / „We don't change your platform. We listen to what it sends.”
- spune 2: „Iar ce trimite ea ne spune ceva ce azi nu știe nimeni.” / „And what it sends tells us something nobody knows today.”

**11. `artistul`.** „Artistul preferat” · „The favourite artist”.
- spune 1: „Fiecare cumpărător își alege artistul preferat. Asta e o informație pe care azi nu o are nimeni.” / „Every buyer picks a favourite artist. Nobody has that information today.”
- spune 2: „Cu ea, fiecare bilet vândut poate aduce următorul.” / „With it, every ticket sold can bring in the next one.”

**12. `pagina`.** „Pagina artistului, pe viu” · „The artist's page, live”.
- spune 1: „Nu avem acordul niciunui artist din line-up, așa că artistul sunt eu. Acordul îl dau eu, aici.” / „We don't have the consent of any artist on the line-up, so I am the artist. I give the consent, here.”
- nota: „Apasă „Fă un selfie”: camera telefonului face poza. Dă acordul, trimite poza ca portret și generarea pornește singură: proba pentru organizator și clipul pentru clientul demo. Ecranul de scenă arată pagina artistului. Vocea o poți înregistra de pe pagina artistului, al doilea buton.” / „Press “Take a selfie”: the phone's camera takes the photo. Give the consent, send the photo as the portrait and the generation starts by itself: the sample for the organiser and the clip for the demo client. The stage screen shows the artist page. The voice can be recorded on the artist page, the second button.”

**13. `aprobarea`.** „Organizatorul aprobă” · „The organiser approves”.
- spune 1: „Nimic nu pleacă la fani fără un om care a văzut și a aprobat.” / „Nothing goes out to fans without a person who has seen it and approved it.”
- spune 2: „Și dacă un mesaj poate vinde un bilet, ce pot face zece mii de fani?” / „And if one message can sell a ticket, what can ten thousand fans do?”
- nota: „Pe ecran apare singură notificarea că artistul a trimis materialele. Când proba e gata, apeși „Aprobă proba”, apoi bifezi unde merge. Clipul de probă rulează pe ecranul mare.” / „The notice that the artist sent the material appears on the screen by itself. When the sample is ready, press “Approve the sample”, then tick where it goes. The sample clip plays on the big screen.”

**14. `roata`.** „Roata” · „The flywheel”.
- spune 1: „Organizatorul pune materiale. Fanii le montează în Studio, direct din telefon, și le trimit în campanie.” / „The organiser puts up the footage. Fans edit it in the Studio, right on their phones, and send it to the campaign.”
- spune 2: „Echipa aprobă, fanii postează, iar linkul fiecăruia vinde următoarele bilete.” / „The team approves, fans post, and each of their links sells the next tickets.”

**15. `clipul`.** „Un clip urcă” · „A clip climbs”.
- spune 1: „Un clip din afara topului urcă. Vizualizările sunt simulate, biletele aduse sunt numărate.” / „A clip from outside the top climbs. The views are simulated, the tickets it brings are counted.”
- spune 2: „Până acum ați privit. De aici, e rândul vostru.” / „So far you've watched. From here on, it's your turn.”
- nota: „Pornești clipul de aici. Sala vede clasamentul cum se schimbă. Vizualizările sunt simulate.” / „Start the clip from here. The room sees the leaderboard change. The views are simulated.”

**16. `cumparare`.** „Clientul demo cumpără” · „The demo client buys”.
- spune 1: „Acum sunt clientul. Cumpăr un bilet din magazinul organizatorului, ca oricine.” / „Now I'm the customer. I buy a ticket in the organiser's shop, like anyone would.”
- spune 2: „Uitați-vă ce primesc după plată.” / „Watch what I get after paying.”
- nota: „Pe ecran e magazinul. Pune un bilet în coș și deschide coșul: prenumele e deja completat cu numele clientului demo. Alege artistul Andru, continuă și plătește. Plata e simulată.” / „The shop is on the screen. Put a ticket in the cart and open the cart: the first name is already filled in with the demo client's name. Choose the artist Andru, continue and pay. The payment is simulated.”

**17. `arata-bilet`.** „Arată biletul” · „Show the ticket”.
- spune 1: „Biletul vine cu un mesaj de la artist, pe nume. Generat cu AI, cu acordul lui, aprobat de organizator.” / „The ticket comes with a message from the artist, by name. Generated with AI, with the artist's consent, approved by the organiser.”
- spune 2: „Asta am făcut eu. Acum faceți-o voi.” / „That's what I did. Now you do it.”
- nota: „Ecranul deschide singur biletul cumpărat acum. Dacă prenumele e al clientului demo, clipul pregătit dinainte e deja pe bilet.” / „The screen opens the ticket just bought by itself. If the first name is the demo client's, the clip made ahead is already on the ticket.”

**18. `codurile`.** „Codurile QR” · „The QR codes”.
- spune 1: „Scanați. Unul dintre voi e organizator, unul e client.” / „Scan them. One of you is the organiser, one is a customer.”
- spune 2: „Ce aveți în mână e același sistem pe care l-ați văzut pe ecran.” / „What's in your hands is the same system you just saw on the screen.”

**19. `biletul`.** „Biletul” · „The ticket”.
- spune 1: „Uitați-vă la telefon: biletul și mesajul artistului au ajuns la voi.” / „Look at your phone: the ticket and the artist's message have reached you.”
- nota: „Juratul client cumpără un bilet și îl alege pe artistul demo. Cumpărarea apare aici și la organizator. Clipul vine când îl termină HeyGen. Roagă-l să întoarcă telefonul spre sală.” / „The juror who is the customer buys a ticket and picks the demo artist. The purchase shows here and at the organiser. The clip arrives when HeyGen finishes it. Ask them to turn the phone towards the room.”

**20. `cererea`.** „Fraza și cererea” · „The sentence and the ask”.
- spune 1: „Platforma voastră vinde biletul. Noi avem grijă de tot ce se întâmplă după.” / „Your platform sells the ticket. We take care of everything that happens after.”
- spune 2: „Iar acum, cererea noastră.” / „And now, our ask.”
- nota: „Spui fraza, apoi cererea.” / „Say the sentence, then the ask.”

Numele produsului de pe slide-uri vine dintr-un singur text („Cue Drop”); nicio altă frază din acest modul nu scrie numele produsului.

### 4.8 Datele demo exacte

Tabelele care urmează sunt datele de care depind testele acestui modul, în plus față de datele din [04 Start și „Pornește de la zero”](04-start-reset.md), secțiunea 4.

| Dată | Valoare |
|---|---|
| Starea inițială (după „Pornește de la zero”) | „neînceput” (secțiunea 4.2), `demo_name` „Ioana” |
| Artistul demo | slug `andru`, nume „Andru”, singurul artist de mesaj cu starea „demo” (ceilalți artiști din magazin sunt dezactivați la alegere cu textul „Așteaptă acordul artistului”); detalii în [35](35-mesaj-artist.md) |
| Prenumele clientului demo folosit în teste | implicit „Ioana”; în testul selfie-ului „Ștefania”; un cumpărător cu alt prenume: „Radu” (e-mail `radu.demo@example.test`) |
| Momentele de ceas din testele unitare | 3 decembrie 2026, 18:00:00 UTC (momentul „acum”); la 5 secunde după (momentul „mai târziu”); 5 decembrie 2026, 18:00:00 UTC pentru testele hărții |
| Cod de bare de exemplu al unui bilet | `SC-000123` (adresa `/bilet/SC-000123`) |
| Campania de clipuri a pasului 15 | `campaign:beach-please-2027-clipuri` (adresa o codifică: `/campanii/campaign%3Abeach-please-2027-clipuri`); clasamentul poartă eticheta „Views simulate pentru demo” |
| Seara grea, repere citite de teste | joi, 21:45; ceasul pe scenă între 21:40 și 21:49 în timpul scenariului (`21:4x`); poarta `poarta-1` „Intrarea de nord-vest” cu coadă de 2000 de oameni; barul `bar-6` cu stocul 14% (la întrebare, QM spune 13% sau 14%); raportul de incident la `sector-1` („O persoană în stare de ebrietate a pornit un scandal și deranjează publicul din jur. (simulat)”); echipa de securitate de 5 agenți „Securitate și pază” la „Zona Beach, Please! Stage”; peste 75 000 de oameni în incintă; problemele deschise ale serii: `coada_poarta:poarta-1`, `stoc_scazut:bar-6`, `raport_incident:sector-1`; vezi [37](37-regie-scenarii.md) |
| Dimensiunile ferestrelor din testele de browser | telefon 390 × 844 (cu atingere); scenă 1440 × 900 (în testul selfie-ului 1536 × 960); al treilea browser 1280 × 720 |
| Rolurile de test | proprietar (parola), organizator (cod), client (cu sub-identificator `telecomanda@example.test` în testul de acces), artist (`andru`) |
| Valori respinse ca adrese (testul listei) | adrese cu schemă sau cu `//` la început, `/consola/oameni`, `/control` (fără `?ecran=complet`), `/parola`, `/prezentare/s/altceva`, `/qr?act=x`, `javascript:`-uri, text gol, nul, număr |
| Valori respinse ca pas | `shop`, text gol, nul, număr, obiect |
| Valori respinse ca lungime | „medie” |
| Valori respinse ca coduri de bare | text gol, „a”, `../consola`, `x/y`, `a b c`, `ș-bilet`, `%2e%2e`, 80 de „x” |
| Valori respinse ca comandă de hartă | `fly:altundeva`, număr |
| Prompter, exemplu | frazele „Așa că ne-am pus o singură întrebare.” și „Poate un singur om să conducă o seară ca asta de pe telefon?” |

### 4.9 Forma înregistrărilor scrise (jurnalul)

Fiecare apăsare **cu efect** adaugă o intrare în jurnalul din [02](02-magazie-date.md), secțiunea 4.5, cu: `type` din tabel, `actor` = `owner`, `subject` = `prezentare`, `synthetic` fals, `data` = câmpurile din coloana „Date” plus `label` (eticheta în cuvinte) și `rev` (valoarea `rev` după apăsare).

| Apăsare | `type` | Date în plus | Eticheta |
|---|---|---|---|
| „salt”, „înainte”, „înapoi” | `prezentare.step` | `step` (id), `number` (nr. din 1 până la 20 al pasului nou) | „Telecomanda: pasul <nr> din 20.” (exemplu: „Telecomanda: pasul 4 din 20.”) |
| deschiderea unei adrese (acțiune `open`) | `prezentare.opened` | `href` | „Telecomanda: ecranul de scenă a deschis altă pagină.” |
| deschiderea biletului | `prezentare.opened` | `href` | „Telecomanda: ecranul de scenă a deschis biletul cumpărat.” |
| lungime | `prezentare.length` | `length` | „Telecomanda: versiunea scurtă.” sau „Telecomanda: versiunea întreagă.” |
| propoziție pentru QM | `prezentare.said` | nimic în plus (textul propoziției nu intră în `data`) | „Telecomanda: către QM, „<textul, tăiat la 80 de caractere cu „…” dacă e mai lung>”.” |
| oprire | `prezentare.stopped` | nimic în plus | „Telecomanda: prezentarea s-a oprit.” |
| comandă de hartă | `prezentare.map` | `cmd` | „Telecomanda: harta 3D, „<comanda>”.” |
| numele clientului demo | `prezentare.demo_name` | nimic în plus | „Telecomanda: clientul demo se numește <nume>.” |

Eticheta are forma „Telecomanda: <ceva>.”, fără linie lungă de pauză, fără numele tipului și fără „undefined”. Confirmarea ecranului **nu** scrie nicio intrare. Intrările `prezentare.*` nu devin notificări pentru niciun rol (nici organizator, client, artist, echipă sau post) și nu fac pe nimeni să reîncarce pagina: sunt doar în jurnal.

## 5. Reguli

### 5.1 Reguli numerotate

**TEL-01.** **Doar proprietarul, în trei locuri.** (1) Paginile `/telecomanda`, `/prezentare/ecran` și `/prezentare/s/<slide>` verifică la fiecare cerere dreptul de a vedea „prezentarea” (numai sesiunea parolei; pentru orice rol sau fără sesiune, pagina „nu există”, iar poarta aplicației poate refuza și mai devreme, [01](01-poarta-roluri-qr.md)). (2) Fiecare rută de API verifică sesiunea înainte de orice altceva: fără sesiune 401 „Neautorizat.”, cu un rol 403 „Doar proprietarul poate folosi telecomanda.”, și în aceste două cazuri magazia nu este citită. (3) Fiecare dintre cele trei acțiuni de server (apăsare, buton de pas, generare după selfie) refuză pe oricine nu e proprietarul **înainte** de prima atingere a magaziei, cu textul „Doar proprietarul poate folosi telecomanda.” / EN „Only the owner may use the remote.” Trebuie să existe exact trei astfel de acțiuni.

**TEL-02.** **O singură înregistrare de stare.** Starea prezentării este o înregistrare (secțiunea 4.2) în colecția `prezentare`, cheia `state`. O scrie doar apăsarea de pe telefon și confirmarea ecranului. Un rând lipsă înseamnă „neînceput”.

**TEL-03.** **`rev` crește cu 1 la fiecare schimbare a scenei.** Cresc `rev`-ul: saltul la un pas (chiar și la același pas), „înainte”, „înapoi”, deschiderea unei adrese, deschiderea unui bilet, schimbarea lungimii la una **diferită**, o propoziție pentru QM, o comandă de hartă și oprirea. Nu cresc `rev`-ul: aceeași lungime din nou (nu se schimbă nimic și nu se scrie nimic), schimbarea numelui demo (se schimbă doar `demo_name` și `updated_at`), confirmarea ecranului. Fiecare schimbare pune `updated_at` la momentul apăsării.

**TEL-04.** **`epoch`.** La prima schimbare după pornire sau după resetare `epoch` ia momentul apăsării și apoi nu se mai schimbă (nici la oprire). După resetare starea e „neînceput” (`epoch` gol) iar `rev` o ia de la 1; scena deosebește două stări după perechea (`epoch`, `rev`), așa că un `rev` 1 nou nu e confundat cu cel vechi.

**TEL-05.** **Scenariul are 20 de pași în 7 mișcări**, în ordinea din 4.5, cu identificatori unici care nu coincid cu pașii turului ghidat. Numărul pasului este poziția lui în scenariu, de la 1.

**TEL-06.** **Mersul înainte și înapoi.** Dintr-un pas, „înainte” duce la următorul pas **din lungimea aleasă** și „înapoi” la cel dinainte. Dintr-o stare neîncepută, „înainte” duce la primul pas al lungimii și „înapoi” nu are unde. Dacă lungimea se schimbă cât prezentarea stă pe un pas care nu face parte din versiunea scurtă, vecinii lui sunt cei mai apropiați pași care fac parte din ea (de exemplu, de la `legatura` în versiunea scurtă, înainte duce la `pagina` și înapoi la `poarta`; de la `cinci`, înainte duce la `intrarea`). În versiunea scurtă mersul înainte din neînceput parcurge exact pașii 1, 2, 4, 5, 12, 13, 16, 17, 19, 20. La capete: „Ești la ultimul pas.” / „You are at the last step.” și „Ești la primul pas.” / „You are at the first step.”; nu se schimbă și nu se scrie nimic.

**TEL-07.** **Saltul.** Se poate sări la orice pas, indiferent de lungime (inclusiv la unul din afara versiunii scurte). Un id necunoscut este refuzat cu „Nu a mers. Apasă din nou.” și nu schimbă nimic. Saltul deschide adresa pasului (4.5).

**TEL-08.** **Lungimea.** Valorile sunt `full` și `short`; altă valoare este refuzată cu „Nu a mers. Apasă din nou.” Schimbarea lungimii păstrează pasul și adresa curente. Nota lungimii și comutatorul se schimbă imediat pe telefon (răspuns anticipat, 5.2.9).

**TEL-09.** **Pasul care arată biletul.** Când se intră într-un pas care deschide biletul (17, `arata-bilet`) prin salt, înainte sau înapoi, și există o cumpărare în această rulare a prezentării, adresa devine pagina acelui bilet (`/bilet/<cod>`) în loc de adresa pasului; fără cumpărare rămâne `/consola/mesaj-artist`. Alte pași își păstrează adresa (de exemplu `cumparare` rămâne pe `/magazin`).

**TEL-10.** **Lista adreselor permise.** Acțiunea „deschide” (felul `open`) și orice stare citită din magazie acceptă doar adrese din lista din 4.6 sau pagina unui bilet; orice altceva (adrese cu schemă, cu `//`, ale altor pagini ale aplicației, cu alt parametru) este refuzat cu „Nu a mers. Apasă din nou.” și nu schimbă nimic. Deschiderea unei adrese schimbă adresa fără să schimbe pasul.

**TEL-11.** **Pagina unui bilet.** Scena poate fi trimisă la `/bilet/<cod>` doar dacă codul de bare e format din litere, cifre, punct, liniuță sau liniuță jos, începe cu literă sau cifră și are între 3 și 64 de caractere. Un cod care nu respectă asta (de exemplu `../consola`, `x/y`, cu spații, cu diacritice, cu `%2e%2e`, de 80 de caractere) este refuzat cu „Nimeni nu a cumpărat încă un bilet în prezentarea asta.” / EN „Nobody has bought a ticket in this pitch yet.” O adresă `/bilet/<cod>/locatie` sau orice alt sufix nu este adresă de bilet.

**TEL-12.** **Propoziția pentru QM.** Textul se curăță: spațiile de la capete se taie, orice grup de spații devine un singur spațiu. Gol (sau nu text) după curățare: „Scrie întâi propoziția.” / EN „Type the sentence first.” Mai lung de 400 de caractere (exact 400 e acceptat): „Propoziția e prea lungă. Cel mult 400 de caractere.” / EN „The sentence is too long. 400 characters at most.” Scena e dusă la `/control?ecran=complet` doar dacă nu e deja pe `/control` (orice parametri); dacă e pe `/control`, adresa ei rămâne neschimbată. `say.rev` ia `rev`-ul schimbării.

**TEL-13.** **Comanda de hartă.** Doar cele nouă comenzi din 3.1.4; alta este refuzată cu „Nu a mers. Apasă din nou.” Scena e dusă la Event Control (la fel ca la propoziție); `map.rev` ia `rev`-ul schimbării. Propoziția și comanda de hartă nu se șterg una pe alta.

**TEL-14.** **Oprirea.** Duce starea la „fără pas”: `step_id` nul, `href` gol, `say` nul, `map` nul; lungimea și numele demo se păstrează, `epoch` rămâne. Scena nu e dusă nicăieri: rămâne pe pagina în care e. Dacă nu a început (nu există pas și adresa e goală): „Prezentarea nu a început.” / EN „The pitch has not started.”; butonul „Oprește prezentarea” este oricum dezactivat în acea stare.

**TEL-15.** **Confirmarea ecranului.** Scena trimite `ack_rev` și `epoch`; serverul păstrează confirmarea doar dacă `rev`-ul trimis este număr întreg, mai mare decât `ack_rev`-ul păstrat, cel mult egal cu `rev`-ul stării și `epoch`-ul trimis este cel al stării. Altfel (valoare veche, din viitor, zecimală, text, altă rulare) starea rămâne neschimbată și nu se scrie nimic. Confirmarea nu schimbă `rev`, deci nu provoacă la rândul ei altă confirmare, și nu scrie în jurnal.

**TEL-16.** **O stare stricată citită din magazie.** Orice înregistrare care nu are `rev` număr și `length` valid este tratată ca „neînceput”. Altfel se citește câmp cu câmp: `step_id` care nu e pas valid devine nul; `href` care nu e în lista adreselor sau nu e pagină de bilet devine gol; `say` fără `rev` număr sau `text` text devine nul; `ack_rev`, `updated_at`, `epoch` lipsă devin 0 sau gol; `demo_name` se curăță ca la TEL-17 sau devine „Ioana”; `map` cu comandă necunoscută devine nul; o înregistrare veche, fără `map`, se citește cu `map` nul.

**TEL-17.** **Numele clientului demo.** Din text se ia primul cuvânt (după tăierea spațiilor), se păstrează doar literele (orice limbă), semnele combinate ale literelor, apostroful drept, apostroful curb și liniuța, și se taie la 40 de caractere. Rămas gol (de exemplu „42” sau „  ”): „Scrie un prenume, din litere.” / EN „Type a first name, in letters.” Exemple: „  ștefania popescu ” → „ștefania”; `<b>` → „b”. Același nume (după curățare) nu schimbă nimic și nu scrie nimic. Nu schimbă `rev`, deci scena nu se mișcă. Numele implicit este „Ioana”.

**TEL-18.** **Jurnalul.** Fiecare apăsare cu efect scrie exact o intrare `prezentare.*` (4.9), cu etichetă „Telecomanda: …” în cuvinte. O apăsare refuzată sau fără efect nu scrie nimic: nici starea, nici jurnalul. Confirmarea nu scrie în jurnal. Intrările nu sunt notificări pentru niciun rol.

**TEL-19.** **Citirea nu scrie.** `GET /api/prezentare` și `GET /api/prezentare/fapte` nu modifică nimic în magazie (nici contorul de schimbări), oricât de des sunt apelate. Citirea stării dintr-o magazie fără nimic salvat dă „neînceput”.

**TEL-20.** **Resetul.** „Pornește de la zero” ([04](04-start-reset.md)) șterge înregistrarea (grupa „scenarii”); după reset starea e „neînceput” și intrările `prezentare.*` din jurnal dispar odată cu jurnalul. Colecția `prezentare` e în lista grupei „scenarii”. O apăsare nouă după reset începe cu `rev` 1 și un `epoch` nou.

**TEL-21.** **Un browser devine ecran de scenă numai dacă proprietarul îl marchează.** Marcajul stă doar în acel browser (4.4). Un browser nemarcat nu face **nicio** cerere către `/api/prezentare` și nu desenează nimic din urmăritor (nici cipul, nici bucla); un test numără cererile browserului nemarcat și cere zero.

**TEL-22.** **Cât de des se întreabă.** Ecranul de scenă întreabă la 700 ms **după ce s-a terminat** întrebarea precedentă (nu la intervale fixe), cel mult o întrebare în zbor; întreabă și când fila e ascunsă (altă fereastră e în față). Telefonul întreabă la fel, dar numai cât fila e vizibilă; când fila redevine vizibilă întreabă imediat. O întrebare eșuată (fără răspuns, fără sesiune, eroare de rețea) pune „offline” (cip „nu e conectat”, linie de stare „offline”) până la prima întrebare reușită.

**TEL-23.** **Aplicarea unei stări pe scenă.** Pentru fiecare stare primită, scena calculează jetonul (`epoch` și `rev`). Dacă jetonul diferă de cel aplicat ultima oară: îl memorează și, dacă `href` nu e gol și diferă de adresa curentă (cale și parametri), merge acolo (5.2.3); apoi aduce din timp adresele din apropiere (4.6) a căror cale diferă de a paginii curente. O stare cu `href` gol (neînceput sau oprit) nu mută scena.

**TEL-24.** **Ecranul rămâne al prezentatorului.** Între două apăsări scena nu e mutată: un clic pe laptop nu este niciodată desfăcut. Aceeași stare (același jeton) nu se mai aplică, nici după reîncărcarea paginii (jetonul aplicat e păstrat în browser).

**TEL-25.** **Confirmarea făcută de scenă.** Cât `rev` este mai mare decât `ack_rev` din starea primită și scena nu are deja o confirmare în zbor pentru acel jeton, trimite confirmarea. Dacă un răspuns se pierde, la întrebarea următoare scena o trimite din nou (un singur zbor la un moment dat). Starea „Ecranul a urmat” apare pe telefon doar după ce serverul a primit confirmarea.

**TEL-26.** **Propoziția relayată pe scenă.** Scena dă o propoziție ferestrei lui QM **o singură dată** și numai când pagina curentă este Event Control (calea `/control`, oricare ar fi parametrii). Jetonul propoziției (`epoch` și `say.rev`) se păstrează în browser. Prima dată când scena se uită (jetonul propoziției nu există în browser) propoziția pe care o găsește este „veche”: se notează, nu se trimite. Propoziția oferită și neluată încă (fereastra lui QM se montează după câteva secunde) așteaptă și ajunge la primul care o cere; cine o ia o marchează ca spusă, deci nimeni nu o mai trimite. QM o trimite exact ca pe una tastată ([10](10-qm.md)), deschide panoul și, în timpul răspunsului, nu așteaptă capabilitățile și salutul. O reîncărcare a scenei nu întreabă din nou QM (jetonul e păstrat).

**TEL-27.** **Comanda de hartă pe scenă.** Se tratează la fel ca propoziția: prima găsită la prima uitare este veche și nu se aplică; apoi fiecare comandă nouă (jeton `epoch` și `map.rev`) este oferită o singură dată hărții din Event Control, care o execută cu aceleași mișcări ca butoanele ei ([07](07-harta-3d.md), secțiunea despre comenzile de pe telefon); oferta așteaptă dacă harta nu e încă montată. Spre deosebire de propoziție, comanda e oferită indiferent de pagină.

**TEL-28.** **Pornirea urmăririi uită ce a aplicat o rulare mai veche.** Când proprietarul apasă „Acest ecran urmează telecomanda” (sau „Oprește urmărirea”), browserul șterge jetonul aplicat, jetonul propoziției, jetonul comenzii și orice ofertă în așteptare; deci un ecran proaspăt marcat merge imediat unde e prezentarea acum (dacă a început), dar nu trimite lui QM propoziții vechi și nu face mișcări vechi pe hartă.

**TEL-29.** **Linia de stare a telefonului** (3.1, rândul 4): „offline” dacă telefonul nu ajunge la server; altfel „idle” dacă `rev` este 0; altfel „followed” dacă `ack_rev` ≥ `rev`; altfel „waiting”. Indiciul „Niciun ecran nu urmează telecomanda…” se arată cât `ack_rev` este 0 și telefonul e conectat.

**TEL-30.** **Întrebările telefonului nu strică o apăsare.** O întrebare care a început înainte de o apăsare nu pune stările vechi la loc: un răspuns de întrebare este ignorat dacă între timp a început sau se desfășoară o apăsare; altfel se acceptă doar dacă `epoch` diferă, sau `rev`-ul este mai mare, sau `rev`-ul este egal și `ack_rev` este cel puțin cel curent.

**TEL-31.** **Răspunsul se vede sub deget.** Pentru „înainte”, „înapoi”, „salt” și „lungime”, telefonul calculează pe loc starea probabilă (cu aceleași reguli pure ca serverul) și o desenează imediat; răspunsul serverului o înlocuiește. La o apăsare eșuată starea revine la cea dinaintea apăsării și apare nota de eroare. O excepție (cădere de rețea) dă „Nu a mers. Apasă din nou.”

**TEL-32.** **Bara de jos.** „Înapoi” și „Înainte” sunt mereu în partea de jos a ferestrei, pe același rând, cu înălțimea de 3,75 rem; „Înainte” începe sub trei sferturi din înălțimea ferestrei de 844 px și se termină în fereastră; ambele au cel puțin 56 px înălțime.

**TEL-33.** **Mărimi și nume.** Pe telefon fiecare buton, legătură și câmp vizibil din pagină are cel puțin 44 × 44 px și un nume (text sau `aria-label`); nimic nu depășește lățimea de 390 px.

**TEL-34.** **Butoanele care nu pot face nimic nu se oferă** (3.1.2): aprobă, destinațiile și „Arată biletul” sunt dezactivate până când faptele spun că pot. Un buton `pending` este dezactivat și marcat „urmează”, niciodată prefăcut; datele actuale nu au niciunul.

**TEL-35.** **Faptele artistului.** Telefonul cere `GET /api/prezentare/fapte` numai cât pasul curent este unul al mesajului (12, 13, 16, 17, 19) și numai cât fila e vizibilă: imediat la intrarea în pas, apoi la 2000 ms după ce s-a terminat răspunsul precedent, și iar imediat după fiecare apăsare și după orice schimbare făcută de panoul selfie. După fiecare răspuns, pentru probă și pentru clipul făcut dinainte aflate în starea „în coadă” sau „se procesează”, telefonul cere o dată starea reală a clipului de la ruta din [35](35-mesaj-artist.md) (`GET /api/mesaj-artist/status?clip=<id>`): un clip în lucru avansează doar când cineva îl întreabă; răspunsul nu se folosește, iar o cerere eșuată se repetă la următoarea rundă.

**TEL-36.** **Faptele nu scot date personale.** Pentru cumpărare se trimite doar prenumele (primul cuvânt al numelui), numele artistului ales, codul de bare, momentul, starea clipului și dacă e clipul făcut dinainte; niciodată adresa de e-mail sau restul numelui.

**TEL-37.** **Selfie-ul: acordul îl apasă prezentatorul.** Aplicația nu bifează și nu apasă niciodată acordul. Panoul selfie arată blocul acordului doar când artistul nu are acord; fără acord, o poză poate fi făcută și previzualizată dar nu poate fi trimisă („Fără acord nu se trimite nicio poză.”). Acordul se dă prin același drum ca pe pagina artistului ([35](35-mesaj-artist.md)), cu versiunea curentă a textului, iar o refuzare apare în nota panoului cu textul din dicționarul lui [35](35-mesaj-artist.md) (5.2.5, tabelul de erori).

**TEL-38.** **Selfie-ul: ce se întâmplă după.** Trimiterea poză → portret și generarea ulterioară sunt descrise la 5.2.6 și 5.2.7; generarea pornește singură după portret și după acord dacă portretul exista deja, fără o apăsare în plus.

**TEL-39.** **Prompterul: modul rămâne pe telefon.** Alegerea „Telecomandă” sau „Prompter” se păstrează în browserul telefonului (nu pe server) și supraviețuiește reîncărcării; pagina se desenează întâi în modul „Telecomandă” (ca server) și trece pe „Prompter” imediat după prima desenare dacă alegerea păstrată era aceasta.

**TEL-40.** **Prompterul mic.** Arată toate frazele pasului, prima evidențiată (`data-current`); o atingere pe text evidențiază următoarea, fără să treacă de ultima; fiecare pas nou începe iar de la prima frază; bara buclei sub text.

**TEL-41.** **Prompterul pe tot ecranul** (5.5.3): cuvânt cu cuvânt, cu trei ritmuri; „După voce” doar dacă browserul poate asculta; nu apasă niciodată „Înainte” singur; „Înapoi” și „Înainte” de aici trimit aceleași comenzi ca bara fixă.

**TEL-42.** **Vocea către QM.** Nimic nu pleacă fără apăsarea pe „Trimite lui QM”; propoziția înțeleasă se arată înainte să fie trimisă și poate fi aruncată cu „Încă o dată”. Limba recunoașterii urmează limba interfeței (română: `ro-RO`, engleză: `en-US`).

**TEL-43.** **Bucla.** Cele patru momente (4.5) apar la fel pe telefon (3.1.7, 3.2) și pe scenă (3.5.1). Umplerea unui moment se calculează cu regula 5.5.4.

**TEL-44.** **Bucla pe scenă.** Anunțul mare al momentului apare 2600 ms când prezentarea intră într-un moment diferit de cel de la ultima aplicare, nu la fiecare pas din interiorul lui; bara apare numai în afara Event Control. Nimic din buclă nu primește clicuri și nimic nu se desenează cât pasul e nul.

**TEL-45.** **Butoanele de scenariu.** `scenario` și `scenario-stop` pornesc și opresc scenariile prin aceleași operații ca Regia ([37](37-regie-scenarii.md)); un scenariu care pregătește o stare („Seara grea”) este gata când apăsarea se întoarce și apăsat din nou o ia de la capăt; oricare altul își joacă pașii singur, după ceas. Opririi unui scenariu care nu e pornit îi răspunde „Seara grea nu e pornită.”

**TEL-46.** **Textele.** Fiecare text al unui pas, al unei acțiuni și al celor trei ecrane are variantă RO și EN, cu aceleași chei în ambele limbi; niciun text nu conține linie lungă de pauză; numele produsului de pe slide-uri vine dintr-un singur text („Cue Drop”). Limba urmează limba cererii ([03](03-cadru-limba-tur.md)), iar acțiunile de server răspund în limba cererii.

**TEL-47.** **Mesajele de reușită și de eroare** sunt cele din tabelul de la 5.2.4 și 5.2.5; ele apar în nota barei de jos.

**TEL-48.** **Viteze țintă** (server local, magazie în memorie): de la apăsare la pagina nouă pe scenă sub 2 secunde între două slide-uri (primul salt, de la o pagină la un slide, în cel mult 5 secunde); de la apăsare la răspunsul lui QM în cel mult 5 secunde; răspunsul serverului la fiecare din cele patru propoziții pregătite sub 3 secunde. Când scena afișează harta 3D desenată prin software (browser fără accelerare), marja pentru aceleași mutări este de 45 de secunde.

**TEL-49.** **Consola curată.** În cele două browsere (telefon și scenă) nu trebuie să apară mesaje de eroare în consolă și nicio cerere eșuată, în afara zgomotului cunoscut al desenării 3D și al aducerii din timp.

**TEL-50.** **Codul QR** de la `/prezentare/ecran` codifică doar adresa telecomenzii (3.4), niciodată un jeton, o sesiune sau o parolă.

**TEL-51.** **Cea mai nouă cumpărare a prezentării** (4.3) este cea pe care o deschid „Arată biletul cumpărat” și pasul 17; dacă nu există, butonul spune „Nimeni nu a cumpărat încă un bilet în prezentarea asta.”

**TEL-52.** **Un buton fără efect pe server.** Acțiunea `phone` și `selfie` nu sunt apăsări pe server; dacă cineva totuși le cere serverului, primește „Nu a mers. Apasă din nou.”, la fel ca un id de pas sau de acțiune necunoscut sau o acțiune `pending`.

### 5.2 Fluxuri, pas cu pas

#### 5.2.1 Pornirea și oprirea ecranului de scenă

1. Proprietarul deschide `/prezentare/ecran` pe laptop (3.4). Pagina arată „Acest ecran nu urmează telecomanda.” și butonul „Acest ecran urmează telecomanda”; cipul nu există.
2. Apăsarea pe „Acest ecran urmează telecomanda”: browserul pune marcajul, șterge jetonul aplicat, jetonul propoziției, jetonul comenzii de hartă și orice ofertă în așteptare (TEL-28) și anunță toate părțile paginii. Insigna devine „Acest ecran urmează telecomanda.” (verde), `data-on` pe `stage-setup` devine „true”, butonul devine „Oprește urmărirea”, iar în colț apare cipul „Ecran de scenă · urmează telecomanda”. Scena **nu se mișcă**: încă nu a fost apăsat nimic (starea fără adresă).
3. „Oprește urmărirea” (în pagină sau în cip) șterge marcajul și aceleași jetoane; cipul dispare; scena rămâne unde e.

#### 5.2.2 Întrebările periodice

Pe scenă și pe telefon, `GET /api/prezentare` (secțiunea 5.3). Scena: fără a ține seama dacă fila e ascunsă. Telefon: doar cât fila e vizibilă. În ambele: un singur zbor, apoi pauză de 700 ms, apoi iar; la fiecare răspuns bun, starea e dată mai departe (scenei, 5.2.3; telefonului, TEL-30); la fiecare răspuns care nu e o stare (fără corp, fără `rev` număr, cod diferit de 200) sau la o excepție, „offline”. Răspunsurile nu se păstrează în cache.

#### 5.2.3 Aplicarea unei stări pe scenă

La fiecare stare primită, în ordine:

1. Notează pasul curent, pentru bucla din colț (3.5.1).
2. Dacă jetonul stării diferă de cel aplicat: îl memorează. Dacă `href` nu e gol și diferă de adresa curentă (cale și parametri): (a) dacă **calea** diferă, scena trece la acea pagină prin navigarea obișnuită a aplicației (fără reîncărcare completă); (b) altfel, dacă pagina curentă este Event Control și diferă doar parametrii (harta pe tot ecranul, raportul din teren deschis): scena schimbă adresa fără încărcare nouă și anunță pagina printr-un eveniment intern, iar Event Control își citește vederea (ecran complet, raport) din adresă; harta nu se reîncarcă; (c) în orice alt caz (aceeași cale, altă pagină care își citește parametrii doar la încărcare) scena încarcă adresa din nou. Apoi aduce din timp paginile din apropiere (4.6) a căror cale diferă de a paginii curente.
3. Dacă `rev` > `ack_rev` și nu e deja o confirmare în zbor pentru acest jeton: trimite confirmarea (5.3) și, la sfârșit, eliberează zborul; un răspuns pierdut se reia la următoarea întrebare.
4. Propoziția: jetonul propoziției este `epoch|say.rev` (gol dacă nu există propoziție). Dacă browserul nu are încă niciun jeton al propoziției, îl pune la cel curent și nu trimite nimic. Altfel, dacă există propoziție, jetonul ei diferă de cel păstrat **și** pagina curentă este `/control`, o oferă ferestrei lui QM (TEL-26).
5. Comanda de hartă: la fel, cu jetonul `epoch|map.rev`, dar fără condiția paginii (TEL-27).

#### 5.2.4 O apăsare pe telefon (acțiunea „apăsare”)

Intrare: o comandă dintre `go` (cu id de pas), `next`, `back`, `open` (cu adresă), `ticket` (cu cod de bare), `length` (cu lungimea), `say` (cu text), `stop`, `demo-name` (cu nume), `map` (cu comandă). Pașii serverului, în ordine, într-o singură operație asupra magaziei (două apăsări nu se amestecă):

1. Limba cererii.
2. Dacă nu e proprietarul: răspuns „eroare” cu textul de refuz și fără stare.
3. Aplică comanda asupra stării curente (TEL-03 până la TEL-17). La refuz: răspuns „eroare” cu textul codului **și starea curentă** (ca telefonul să se corecteze).
4. Dacă pasul nou este cel care deschide biletul și comanda e `go`, `next` sau `back`, adresa devine pagina celei mai noi cumpărări a rulării, dacă există (TEL-09).
5. Dacă starea s-a schimbat: o salvează și scrie intrarea de jurnal (4.9).
6. Răspuns „bine” cu starea nouă și, pentru unele comenzi, o linie de arătat.

| Rezultat | Text RO | Text EN |
|---|---|---|
| refuzul proprietarului | „Doar proprietarul poate folosi telecomanda.” | „Only the owner may use the remote.” |
| ultimul / primul pas | „Ești la ultimul pas.” / „Ești la primul pas.” | „You are at the last step.” / „You are at the first step.” |
| propoziție goală / prea lungă | „Scrie întâi propoziția.” / „Propoziția e prea lungă. Cel mult 400 de caractere.” | „Type the sentence first.” / „The sentence is too long. 400 characters at most.” |
| oprire fără început | „Prezentarea nu a început.” | „The pitch has not started.” |
| pas, adresă, lungime sau comandă de hartă necunoscută | „Nu a mers. Apasă din nou.” | „That did not work. Press again.” |
| cod de bilet nevalid | „Nimeni nu a cumpărat încă un bilet în prezentarea asta.” | „Nobody has bought a ticket in this pitch yet.” |
| nume nevalid | „Scrie un prenume, din litere.” | „Type a first name, in letters.” |
| reușită `say` | „Trimis către QM.” | „Sent to QM.” |
| reușită `map` | „Harta a primit comanda.” | „The map got the command.” |
| reușită `demo-name` | „Clientul demo se numește <nume>.” | „The demo client is called <nume>.” |
| reușită pentru `go`, `next`, `back`, `open`, `ticket`, `length`, `stop` | fără linie de arătat | fără linie de arătat |

#### 5.2.5 Butonul unui pas (acțiunea „buton de pas”)

Intrare: id-ul pasului și id-ul acțiunii. În ordine:

1. Limba cererii; dacă nu e proprietarul: „Doar proprietarul poate folosi telecomanda.” înainte de orice.
2. Caută acțiunea. Pas sau acțiune necunoscută, felul `pending`, `phone` sau `selfie` (acestea două se deschid pe telefon sau se fac în panou, nu pe server): „Nu a mers. Apasă din nou.”
3. `approve` și `destination`: cu accesul curent al sesiunii (proprietarul este și el un organizator), prin aceleași verificări ca butoanele paginii organizatorului din [35](35-mesaj-artist.md), deci telefonul aprobă doar o probă gata. La succes, cele două pagini `/consola/mesaj-artist` și `/artist/andru` sunt marcate ca schimbate. Răspunsuri: aprobare: „Proba e aprobată. Merge la mesajele de mulțumire pentru cumpărători.” / EN „The sample is approved. It goes to the thank-you messages for buyers.”; destinație: „<destinația>: bifat.” sau „<destinația>: debifat.” (destinațiile: „Mesajele de mulțumire pentru cumpărători”, „Echipa de conținut”, „Promovare”) / EN „<destinația>: ticked.” / „unticked.” (destinațiile: „Thank-you messages for buyers”, „The content team”, „Promotion”). La refuz: textul de eroare al lui [35](35-mesaj-artist.md) (tabelul de mai jos), cu starea curentă.
4. `scenario-stop`: oprește scenariul; dacă nu era pornit: „Seara grea nu e pornită.” / EN „The hard evening is not on.”; altfel „Seara grea s-a oprit. Ceasul și efectele ei sunt la loc.” / EN „The hard evening has stopped. The clock and its effects are back.”
5. `scenario`: pornește scenariul. La o eroare de pornire, răspunsul este primul mesaj de eroare al scenariului, tradus în limba cererii ([37](37-regie-scenarii.md)). La succes: scenariu care pregătește o stare (Seara grea): textul „Seara grea e pe ecran: joi, 21:45, trei probleme. Totul e simulat.” / EN „The hard evening is on the screen: Thursday, 21:45, three problems. Everything is simulated.” urmat, dacă pornirea a trebuit să schimbe ceva, de unul din: „Am trecut de pe sursa Live pe simulare. La oprire revine Live.” (sursa) / „Am pornit ceasul simulării, care era oprit. La oprire îl opresc la loc.” (ceasul) / „Am trecut de pe sursa Live pe simulare și am pornit ceasul simulării. La oprire le pun la loc pe amândouă.” (amândouă); EN: „I switched from the Live source to the simulation. Stopping puts Live back.” / „I started the simulation clock, which was held. Stopping holds it again.” / „I switched from the Live source to the simulation and started the simulation clock. Stopping puts both back.” Textele se unesc cu un spațiu. Orice alt scenariu: „Scenariul a pornit. Pașii lui se fac singuri.” / EN „The scenario has started. Its steps run by themselves.”
6. `ticket`: cea mai nouă cumpărare a rulării (4.3, fără numele demo); dacă nu există sau codul nu e valid: „Nimeni nu a cumpărat încă un bilet în prezentarea asta.”; altfel deschide pagina biletului prin comanda `ticket` și răspunde „Biletul cumpărat de <prenume> e pe ecran.” / EN „The ticket bought by <prenume> is on the screen.”
7. `open` sau `say`: execută comanda corespunzătoare; reușită: „Trimis către ecran.” / EN „Sent to the screen.” (`open`) sau „Trimis către QM.” (`say`); la refuz, textul codului ca la 5.2.4.

Tabelul erorilor lui [35](35-mesaj-artist.md) afișate de telefon (textul vine din dicționarul lui 35; se reproduc aici cele care pot apărea la aprobare, destinații, acord și generare): „Cue Drop este în modul doar-citire: nimic nu se salvează și nimic nu se generează.” / EN „The stage is in read-only mode: nothing is saved and nothing is generated.”; „Comutatorul „model oprit” e pus: nu se generează nimic până când proprietarul îl scoate.” / EN „The "model off" switch is on: nothing is generated until the owner turns it off.”; „HeyGen nu este legat. Lipsește: <ce lipsește>.” / EN „HeyGen is not connected. Missing: <ce lipsește>.”; „HeyGen a refuzat cererea (<detaliu>).” / EN „HeyGen refused the request (<detaliu>).”; „Fără acordul artistului nu se trimite și nu se generează nimic.” / EN „Without the artist's consent nothing is sent and nothing is generated.”; „Organizatorul nu a aprobat încă mesajul artistului.” / EN „The organiser has not approved the artist's message yet.”; orice alt cod: „Nu a mers (<detaliu sau cod>).” / EN „It did not work (<detaliu sau cod>).”

#### 5.2.6 Trimiterea selfie-ului

1. Prezentatorul alege o poză (camera din față pe telefon); aplicația o micșorează (latura lungă cel mult 1280 px, JPEG calitate 0,86) și o previzualizează (3.3). Dacă nu poate fi citită: nota „Fișierul nu a putut fi citit ca imagine. Alege un JPEG sau un PNG.”
2. „Trimite ca portret” (activ doar cu acord): trimite `POST /api/mesaj-artist/portret?act=andru` cu tipul de conținut `image/jpeg` și corpul pozei, aceeași rută pe care o folosește pagina artistului, cu aceleași limite și aceeași regulă a acordului ([35](35-mesaj-artist.md)). Cât durează, butonul spune „Se trimite…”.
3. Răspunsul e `{ok: true}` sau `{ok: false, code, detail}`. La eroare: nota panoului cu textul din tabelul de la 5.2.5 (la o cădere de rețea: textul codului „HeyGen a refuzat cererea (network).”) și panoul reîmprospătează faptele. La succes: adresa temporară a pozei se eliberează, previzualizarea dispare și pornește generarea (5.2.7).

#### 5.2.7 Generarea după selfie (acțiunea „generează”)

Proprietarul (prezentatorul este artistul) este singurul care o poate cere (TEL-01). Pașii:

1. Se citește starea artistului demo. Dacă este „Lipsește proba” sau „Proba nu a reușit”, se cere întâi **proba pentru organizator** (prin operația din [35](35-mesaj-artist.md), în limba cererii); altfel nu.
2. Se cere **clipul făcut dinainte** pentru prenumele clientului demo din starea prezentării (în limba cererii), prin operația din [35](35-mesaj-artist.md); acolo se verifică acordul, comutatoarele, conectarea la HeyGen și plafonul zilei.
3. Cele două pagini `/consola/mesaj-artist` și `/artist/andru` sunt marcate ca schimbate.
4. Rezultat: dacă cererea clipului a fost refuzată: eroare cu textul codului (tabelul 5.2.5). Dacă proba a fost cerută și refuzată dar clipul a pornit: eroare cu „A pornit generarea clipului pentru <nume>.” urmat de un spațiu și textul erorii probei. Altfel: „Portretul a ajuns. A pornit generarea probei pentru organizator și a clipului pentru <nume>.” (când proba a pornit) sau „Portretul a ajuns. A pornit generarea clipului pentru <nume>.” (când nu a fost nevoie de probă); EN „The portrait arrived. The sample for the organiser and the clip for <nume> are being generated.” / „The portrait arrived. The clip for <nume> is being generated.” / „The clip for <nume> is being generated.” Nota apare în panoul selfie (`selfie-note`), iar faptele se cer din nou imediat.

Butonul „Generează clipul pentru <nume>” (3.3) cere aceeași acțiune. Dacă acordul a fost dat chiar acum și portretul exista deja, generarea pornește singură după acord.

#### 5.2.8 Propoziția relayată și comanda de hartă la capătul scenei (rezumat)

Telefon → server: „apăsare” cu `say` sau `map` (sau butonul pasului cu `say`). Server: scena e dusă la Event Control dacă nu e acolo, `say`/`map` primesc `rev`-ul schimbării. Scenă: la prima întrebare după schimbare vede jetonul nou; dacă e pe `/control`, oferă propoziția; QM o trimite ca tastată și răspunde cu voce; harta execută comanda. Dacă scena e pe altă pagină, ea merge la `/control?ecran=complet` (5.2.3, pasul 2), iar la întrebarea următoare, ajunsă pe `/control`, oferă propoziția.

#### 5.2.9 Telefonul: o apăsare, în ordine

1. Reține starea de dinainte; crește contorul de apăsări; marchează „apăsare în desfășurare” (`data-pending`).
2. Pentru `înainte`, `înapoi`, `salt`, `lungime` calculează și desenează starea probabilă (TEL-31). Șterge nota.
3. Cere serverului acțiunea (5.2.4 sau 5.2.5). La răspuns: „bine” → pune starea de pe server și nota „reușită” (sau nimic, dacă n-are linie); „eroare” → pune starea din răspuns (sau pe cea de dinainte) și nota de eroare.
4. La sfârșit (în orice caz): șterge „apăsare în desfășurare”, crește iar contorul de apăsări și cere imediat faptele (TEL-35).

#### 5.2.10 Selecția stării vizibile a pasului

Cardul pasului arată pasul stării curente; „Pasul <la> din 20” folosește numărul pasului în scenariu. La versiunea scurtă, un pas din afara ei arată avertismentul „Nu face parte din versiunea scurtă”. Lista „Toți pașii” arată cele 20 de rânduri indiferent de lungime.

#### 5.2.11 Vocea către QM

1. La încărcare, pagina află (după prima desenare) dacă browserul are recunoaștere de voce (cea standard sau varianta cu prefix a browserelor Chrome și Safari). Fără ea, în loc de buton: `remote-voice-none`.
2. Apăsarea pe buton (indicator apăsat) începe ascultarea (dacă nu există deja una): limba `ro-RO` pentru interfața în română sau `en-US` pentru engleză, ascultare continuă cu rezultate intermediare. Textul înțeles este tot ce a adunat recunoașterea până acum, lipit și curățat la capete; în timpul ascultării apare sub buton.
3. Ridicarea degetului, anularea apăsării sau ieșirea degetului de pe buton cât ascultă oprește ascultarea. Tastele Enter și Spațiu pornesc, respectiv opresc (nu repetă).
4. La sfârșit: dacă nu s-a înțeles nimic, mesajul „Nu am auzit nimic. Încearcă din nou.” (dacă nu e deja o altă problemă). Dacă s-a înțeles ceva, blocul „Am înțeles” cu „Trimite lui QM” și „Încă o dată”.
5. Erorile de microfon (refuzat, serviciu refuzat) sau o pornire care aruncă o excepție dau „Microfonul nu a pornit. Dă voie microfonului în browser sau scrie fraza.”
6. „Trimite lui QM” trimite „apăsare” cu `say` și golește blocul.

#### 5.2.12 Modul ales pe telefon

Alegerea (`remote` sau `prompter`) se scrie în stocarea locală a telefonului la fiecare schimbare și se citește o dată, după prima desenare (cu o întârziere zero, ca desenarea inițială de pe server să fie identică). Implicit „Telecomandă”.

### 5.3 Rutele de API

Toate răspunsurile au antetul `Cache-Control: no-store`. Toate cer sesiunea proprietarului (TEL-01): fără sesiune 401 `{"error":"Neautorizat."}`; cu un rol 403 `{"error":"Doar proprietarul poate folosi telecomanda."}`; în ambele cazuri magazia nu e atinsă.

| Metodă și cale | Intrare | Ieșire | Coduri |
|---|---|---|---|
| `GET /api/prezentare` | nimic | starea din 4.2 (forma completă), chiar și neîncepută | 200, 401, 403 |
| `POST /api/prezentare` | corp JSON `{ack: număr, epoch: text}` | starea după confirmare (neschimbată dacă confirmarea nu e o noutate, TEL-15) | 200; 400 `{"error":"Cerere greșită."}` pentru corp care nu e JSON, nul, sau `ack` care nu e număr; 401; 403 |
| `GET /api/prezentare/fapte` | nimic | faptele din 4.3 | 200; 404 `{"error":"Artistul demo lipsește."}` când artistul demo nu are profil; 401; 403 |

Acțiunile de server (nu rute HTTP, apelate de pagina `/telecomanda`): „apăsare” (5.2.4), „buton de pas” (5.2.5), „generează după selfie” (5.2.7). Fiecare întoarce fie `{ok: true, state, done}` (cu `done` = linia de arătat, când există), fie `{ok: false, error, state}` (cu `state` = starea curentă, când a fost citită).

### 5.4 Validare, în cuvinte

- **Propoziție:** text; tăiat la capete; spații repetate într-unul; goală → refuz; peste 400 de caractere (după curățare) → refuz; exact 400 → acceptată.
- **Pas:** doar id-urile din 4.5.
- **Lungime:** `full` sau `short`.
- **Adresă (`open`):** exact una din lista din 4.6; nimic altceva, nici măcar cu un parametru în plus.
- **Cod de bilet:** 3 până la 64 de caractere, primul literă sau cifră, restul litere, cifre, punct, liniuță, liniuță jos, fără alt caracter.
- **Nume demo:** secțiunea TEL-17.
- **Comandă de hartă:** doar cele nouă.
- **Confirmare:** TEL-15.
- **Corp POST (confirmare):** JSON obiect cu `ack` număr.

### 5.5 Algoritmi

#### 5.5.1 Vecinul unui pas

Pentru un pas de plecare, o lungime și o direcție (+1 sau −1): dacă plecarea este „fără pas”, direcția +1 dă primul pas al lungimii, iar −1 nu dă nimic. Altfel se pornește de la poziția pasului în lista completă și se merge în direcția cerută până la primul pas care e permis (în lungimea întreagă orice pas; în cea scurtă doar cei din versiunea scurtă); dacă se iese din listă, nu există vecin (capăt).

#### 5.5.2 Deschiderea biletului la intrarea în pas

Imediat după un salt, un „înainte” sau un „înapoi” care a schimbat starea și a ajuns pe un pas care deschide biletul: dacă există o cumpărare a rulării (4.3, cu `epoch`-ul stării noi) și codul ei dă o adresă de bilet validă, adresa stării devine `/bilet/<cod>`; altfel rămâne cea a pasului.

#### 5.5.3 Prompterul pe tot ecranul: ritmurile

Cuvintele: fiecare frază a pasului se desparte la spații; fiecare cuvânt păstrează textul afișat, o cheie de comparare (cheia primului element comparabil: fără diacritice, litere mici, fără semne la capete) și numărul frazei. Poziția `la` începe de la 0.

- **La atingere** (implicit; `playing` oprit): un clic pe text duce la primul cuvânt al frazei următoare; dacă nu mai e nicio frază, la „terminat”.
- **În ritm:** alegerea ritmului îl și pornește; la fiecare 390 ms (cam 155 de cuvinte pe minut) poziția crește cu 1, până la sfârșit; butonul „Pauză” / „Pornește” îl oprește sau îl reia; alegerea altui ritm schimbă `playing`: „La atingere” îl oprește, celelalte îl pornesc.
- **După voce:** vezi 5.5.5.
- Poziția `la` mai mare sau egală cu numărul de cuvinte înseamnă „terminat”: apare „Gata. „Înainte” pentru pasul următor.”
- Cuvântul `la` este ținut în mijlocul ecranului prin derulare.

#### 5.5.4 Umplerea buclei

Pentru pasul curent: dacă e nul, nimic marcat (index −1, 0); altfel momentul lui și poziția lui printre pașii aceluiași moment, de la 0 (primul) la 1 (ultimul); un moment cu un singur pas dă 1 (valorile pe pași, în 4.5). Umplerea unui moment din listă: 1 dacă e înaintea celui curent, cel mai mare dintre 0,12 și poziție dacă e cel curent, 0 dacă e după. Momentele trebuie să vină în ordine pe parcursul celor 20 de pași, fără întoarceri, și toate patru trebuie să apară.

#### 5.5.5 Urmărirea vocii în prompter

1. Cuvintele comparabile ale unui text: se descompune textul normalizat (fără diacritice), se trece în litere mici, se desparte la spații, se taie fiecare bucată la capete de tot ce nu e literă sau cifră, se elimină bucățile goale. (Exemple: „Întrebare, ÎNTREBARE!” → două ori „intrebare”; „telefon?” → „telefon”; „ne-am” rămâne „ne-am”.)
2. Pentru cuvintele auzite într-o rundă și poziția de pornire, se parcurg cuvintele auzite pe rând; pentru fiecare se caută în text, de la poziția curentă, în următoarele **3** cuvinte (poziția curentă și încă două); prima potrivire exactă a cheii mută poziția imediat după ea; dacă nu se potrivește nimic, poziția nu se mișcă. Exemple din test (textul „Așa că ne-am pus o singură întrebare.” și „Poate un singur om să conducă o seară ca asta de pe telefon?”): auzit „asa ca ne-am pus” de la 0 → 4; „asa ne-am” de la 0 → 3 (un cuvânt înghițit e sărit); „telefon” de la 0 → 0 (un cuvânt de mult mai încolo nu e luat drept progres); „banana” de la 3 → 3.
3. Ascultarea este continuă cu rezultate intermediare, în limba interfeței; la fiecare rezultat se iau cuvintele auzite de la indicele de rezultat curent; poziția avansează doar înainte (nu coboară niciodată); la un rezultat final baza de la care se caută crește la maximul dintre bază și noua poziție. Când ascultarea se termină singură, se repornește de la poziția curentă; dacă pornirea e refuzată, linia de stare spune „Microfonul nu e pornit…”. Cât timp ascultă, linia spune „Te ascult: cuvintele se aprind pe măsură ce le spui.”

## 6. Integrări și cazuri limită

### 6.1 Servicii externe și API-uri ale browserului

| Integrare | Folosită pentru | Timp, limite, înlocuire |
|---|---|---|
| Recunoașterea vocii a browserului (API-ul standard sau varianta cu prefix din Chrome și Safari) | butonul „Ține apăsat și vorbește” și ritmul „După voce” al prompterului | ascultare continuă cu rezultate intermediare; `ro-RO` sau `en-US` după limba interfeței; fără API: textul „Browserul acestui telefon nu poate asculta. Scrie fraza mai jos.” și ritmul „După voce” nu apare |
| Camera din față prin intrarea de fișier (atributul de captură „user”, tipul `image/*`) | selfie-ul | pe laptop deschide selectorul de fișiere |
| Pânza (canvas) și decodarea imaginii în browser | micșorarea pozei la cel mult 1280 px pe latura lungă, JPEG cu calitate 0,86 | o poză care nu se decodează: mesajul din 3.3 |
| Stocarea locală a browserului (cu o copie în memorie dacă e blocată) | marcajul „ecran de scenă”, jetoanele aplicate, modul ales pe telefon | cheile sunt la alegerea constructorului (4.4) |
| Istoricul paginii și navigarea aplicației | mutarea scenei: navigare fără încărcare completă, schimbare de adresă fără încărcare pe Event Control (cu un eveniment intern), sau încărcare completă | 5.2.3 |
| Vizibilitatea filei | telefonul oprește întrebările cât fila e ascunsă; scena nu | 5.2.2 |
| Generator de cod QR (o bibliotecă, declarată conform Art. 5.3) | codul de la `/prezentare/ecran`, ca imagine vectorială | codifică doar adresa telecomenzii |
| HeyGen și ruta de stare a clipurilor | doar prin operațiile din [35](35-mesaj-artist.md); acest modul nu le cheamă direct, în afară de cererea de stare a clipului (TEL-35) | plafonul zilei, comutatoarele și conectarea se verifică în [35](35-mesaj-artist.md) |
| Poarta cu parolă | sesiunea proprietarului; variabilele de mediu `SCENA_PASSWORD` și `SCENA_SESSION_SECRET` (doar numele; valorile nu se scriu niciodată în acest dosar) sunt ale modulului [01](01-poarta-roluri-qr.md) | acest modul nu citește alte variabile de mediu |

Funcțiile serverului trebuie să ruleze în aceeași regiune ca magazia de date, ca o apăsare să nu traverseze oceanul; măsurătorile din test (secțiunea 7) sunt făcute cu serverul local și magazia în memorie, iar pe site-ul publicat se adaugă timpul celor două salvări și două citiri ale rândului din magazie.

Intervalele folosite: întrebarea de stare 700 ms după răspunsul precedent; faptele 2000 ms; anunțul momentului 2600 ms; un cuvânt în ritmul prompterului 390 ms.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Telefonul pierde rețeaua | linia de stare „Telefonul nu ajunge la server. Verifică internetul.”; apăsările eșuate dau „Nu a mers. Apasă din nou.” și starea revine; când rețeaua revine, prima întrebare reușită scoate „offline” |
| Scena pierde rețeaua | cipul spune „Ecran de scenă · nu e conectat”; la prima întrebare reușită aplică starea cea mai nouă (jeton nou) |
| Doi proprietari apasă în același timp | apăsările se execută una după alta; fiecare crește `rev` cu 1; ultima câștigă; fiecare telefon își corectează starea la următoarea întrebare |
| Două laptopuri marcate ca ecran de scenă | fiecare urmează telecomanda și își ține jetoanele; **fiecare** ar trimite propoziția relayată propriului QM; se recomandă un singur ecran marcat (nu există protecție) |
| Scena se reîncarcă | nu muta scena din nou și nu trimite iar propoziția (jetoane păstrate); cipul reapare; scena continuă urmărirea |
| Scena nu era pornită când s-a apăsat | la marcare, jetoanele se șterg: scena merge unde e prezentarea acum, dar o propoziție sau o comandă de hartă existente sunt „vechi” și nu se execută |
| O propoziție a fost relayată cât scena era offline | când scena revine, dacă e pe Event Control și jetonul propoziției diferă de cel păstrat, propoziția se trimite o dată, târziu |
| Propoziția ajunge când scena e pe alt site de pagină | scena e dusă la Event Control; propoziția se oferă la prima întrebare după ce ajunge acolo, nu înainte |
| Fereastra lui QM nu e încă montată | propoziția așteaptă și ajunge la fereastră când apare |
| Harta nu e încă montată | comanda de hartă așteaptă și se execută când harta apare |
| Prezentarea se oprește | `step_id`, `href`, `say`, `map` se golesc; scena rămâne unde e; propoziția și comanda se consideră șterse; lungimea și numele demo rămân |
| Resetul rulează pe mijlocul prezentării | starea e „neînceput”; telefonul preia starea nouă pentru că `epoch` diferă; scena rămâne unde e |
| Lungimea se schimbă pe un pas din afara versiunii scurte | pasul rămâne, apare „Nu face parte din versiunea scurtă”; „înainte” duce la cel mai apropiat pas al versiunii scurte |
| Pasul 17 fără nicio cumpărare | scena merge la `/consola/mesaj-artist`; butonul „Arată biletul cumpărat” e dezactivat; textul „Niciun bilet cumpărat încă în prezentarea asta.” |
| O cumpărare din dinaintea prezentării | nu e „biletul cumpărat în prezentare”; contează doar cele de la `epoch` încolo |
| Clipul făcut dinainte a eșuat | rândul `remote-facts-premade` spune „eșuat. Motivul: <motiv>”; butonul „Generează clipul pentru <nume>” e oferit din nou |
| Artistul demo nu are profil | `GET /api/prezentare/fapte` dă 404; secțiunea „Unde s-a ajuns” nu apare |
| Cererea faptelor eșuează | telefonul păstrează ultimele fapte afișate și încearcă la următoarea rundă |
| Artistul retrage acordul în timp ce panoul selfie e deschis | la următoarea rundă de fapte `data-consent` devine „no” și reapare blocul acordului |
| Fără acord, cu poză făcută | poza se previzualizează, „Trimite ca portret” rămâne dezactivat, apare „Fără acord nu se trimite nicio poză.” |
| Poza nu se poate citi | „Fișierul nu a putut fi citit ca imagine. Alege un JPEG sau un PNG.” |
| Microfon refuzat sau browser fără recunoaștere | mesajele din 3.1.10; telefonul rămâne folosibil cu textul scris |
| Stocarea locală e blocată | marcajul de scenă ține doar până la reîncărcarea paginii (copie în memorie); modul de prompter la fel |
| Preferința de mișcare redusă | prompterul derulează instant la cuvântul curent; anunțul buclei și umplerea pistelor nu se animă |
| Browserul scenei e un panou încorporat în peretele Regiei | cipul și bucla nu se desenează |
| Telefon în ecranul „Prompter pe tot ecranul” și pasul se schimbă | dialogul se reface pentru pasul nou, de la primul cuvânt, ritm „La atingere” |
| Interfața e în engleză | textele și nota apar în engleză, dar propozițiile trimise lui QM și „Yes”/„No” rămân în engleză, ca în română |

### 6.3 Precizări (câștigă față de secțiunile anterioare)

1. **Numerele din texte.** Aplicația veche avea trei texte rămase la 18 pași și 8 pași, deși scenariul are 20 de pași și 10 în versiunea scurtă. În depozitul nou textele spun 20 și 10 (așa sunt scrise în acest fișier), la fel ca în [36 Prezentare](36-prezentare-ecrane.md), precizarea 1.
2. **Cât de des se întreabă.** Comentariile și unele texte spun „o dată pe secundă” și „în cam o secundă”; valoarea de implementat este 700 ms după răspunsul precedent (TEL-22).
3. **Un singur ecran de scenă.** Nu există mecanism care să împiedice mai multe browsere marcate; se presupune unul singur.
4. **Propozițiile pregătite sunt în engleză**, chiar dacă interfața e în română: QM răspunde implicit în engleză ([10](10-qm.md)). La fel „Yes” și „No” de la „Da, confirmă” și „Nu, renunță”.
5. **`rev` și numele demo.** Schimbarea numelui nu mută scena; intrarea de jurnal poartă `rev`-ul curent (poate fi 0, dacă prezentarea n-a început).
6. **Numărul pasului din jurnal** este numărul pasului **nou**.
7. **Acțiunea `pending`** există ca tip (buton dezactivat „urmează”), dar niciun pas actual nu o folosește; testele cer zero.
8. **Cheia „Nu am putut citi starea mesajului.”** (EN „The state of the message could not be read.”) există în dicționar dar nu se afișează nicăieri; când faptele eșuează, telefonul păstrează ultimele fapte.
9. **Slide-urile.** Conținutul celor șase slide-uri (textele, aspectul, rutele) este în [36](36-prezentare-ecrane.md); aici contează doar că `/prezentare/s/<slide>` e o pagină a proprietarului și că pașii 1, 2, 3, 9, 14, 20 o deschid. Testele de browser ale acestui modul verifică câteva texte ale slide-urilor: „21:45, joi”, „O coadă de 2000 de oameni la o poartă”, „Un bar aproape gol”, „Un scandal în mulțime”, „Cue Drop”, „Platforma voastră vinde biletul.”, cele cinci cuvinte „Control”, „Organizare”, „Artiști”, „Fani”, „Integrare”, și textul cererii „De completat înainte de prezentare.”.
10. **Pașii cu pagini din alte module** (`/control`, `/consola/*`, `/campanii/*`, `/magazin`, `/qr`, `/artist/andru`, `/bilet/<cod>`, `/demo/client`): ele trebuie doar să existe și să nu arate „404” sau „Pagina nu există”; conținutul lor este în modulele lor.
11. **Mesajul artistului** (acord, portret, voce, probă, aprobare, destinații, clipul făcut dinainte, cumpărarea cu prenume) este în [35](35-mesaj-artist.md); acest modul îl conduce de pe telefon și îl arată în „Unde s-a ajuns”. Scenariile „Seara grea” și „Un clip explodează” sunt în [37](37-regie-scenarii.md) și [08](08-event-control.md).
12. **Ce nu e al acestui modul, deși apare în tabelul de hartă al proiectului.** Meniul „lanternă” al consolei (poziția flăcării și luminozitatea rândurilor) și clientul peretelui Regiei (cadre, evidențieri, pulsuri) au teste unitare proprii, care nu țin de telecomandă; ele se acoperă în modulele consolei și al Regiei. Și rutele punții pentru mesajul artistului (`/api/punte/mesaj`) sunt în [35](35-mesaj-artist.md).
13. **Suprapunere cu [36](36-prezentare-ecrane.md).** Regulile stării prezentării (pașii, lungimea, adresele, confirmarea, jurnalul) sunt descrise complet aici, pentru că telecomanda le folosește; modulul 36 le poate reda pe scurt pentru slide-uri. La o neconcordanță, câștigă acest document pentru tot ce ține de telecomandă și de scena care o urmează.
14. **Aceste precizări câștigă față de secțiunile anterioare.**

## 7. Criterii de acceptare

### 7.1 Grupul de teste «scenariul: 20 de pași în 7 mișcări»

- Dacă citesc lista pașilor, atunci ea are exact 20 de pași, în ordinea: `seara`, `fraza`, `cinci`, `intrarea`, `poarta`, `barul`, `scandalul`, `tranzitia`, `stratul`, `legatura`, `artistul`, `pagina`, `aprobarea`, `roata`, `clipul`, `cumparare`, `arata-bilet`, `codurile`, `biletul`, `cererea`; identificatorii sunt unici și niciunul nu e identificator al turului ghidat din [03](03-cadru-limba-tur.md).
- Dacă citesc mișcările, atunci pașii au mișcările 1, 2, 2, 3, 3, 3, 3, 3, 4, 4, 5, 5, 5, 5, 5, 5, 5, 6, 6, 7, iar fiecare dintre cele șapte mișcări are cel puțin un pas.
- Dacă aleg versiunea scurtă, atunci pașii ei au numerele 1, 2, 4, 5, 12, 13, 16, 17, 19, 20, iar versiunea întreagă are 20.
- Dacă citesc adresele pașilor, atunci pașii 1, 2, 3, 9, 14, 20 deschid cele șase slide-uri, pașii 4 până la 8 deschid `/control?ecran=complet`, pasul 10 `/consola/integrare`, pasul 11 `/demo/client`, pasul 12 `/artist/andru`, pasul 13 `/consola/mesaj-artist`, pasul 15 `/campanii/campaign%3Abeach-please-2027-clipuri`, pasul 16 `/magazin`, pasul 17 `/consola/mesaj-artist` și are marcajul „deschide biletul”, pasul 18 `/qr`.
- Dacă citesc acțiunile, atunci ele au identificatori unici în pas, scenariile numite există, scenariile pornite din pași sunt exact `seara-grea` (pasul 4) și `un-clip-explodeaza` (pasul 15), propozițiile pentru QM sunt exact cele patru din 4.6, niciun pas nu are acțiune „urmează”, singura oprire de scenariu este „Oprește seara grea” de la pasul 4, iar pasul 7 are acțiunile `open`, `say`, `open` în ordinea aceasta.
- Dacă cer adresele din apropiere, atunci de la `scandalul` sunt `/control?ecran=complet` și `/control?ecran=complet&raport=incident`, iar de la `fraza` (lungime întreagă) sunt `/prezentare/s/cinci` și `/prezentare/s/seara`; adresa raportului deschis e în lista celor permise.
- Dacă citesc dicționarul, atunci fiecare text al unui pas, al unei note, al unei acțiuni și al fiecărei mișcări există în română și în engleză, există peste 150 de texte ale modulului, cheile sunt aceleași în ambele limbi, niciun text nu conține linie lungă de pauză, nicio cheie de pas nu aparține unui pas inexistent și nicio cheie de pas sau de acțiune nu rămâne nefolosită.
- Dacă caut numele produsului, atunci vine dintr-un singur text („Cue Drop”, în ambele limbi) și niciun alt text al modulului nu scrie numele vechi al produsului cu majusculă.

### 7.2 Grupul de teste «starea: pași, lungime, rev»

- Dacă starea e „neînceput”, atunci `rev` 0, lungime întreagă, fără pas, fără adresă, fără propoziție, `ack_rev` 0; „înapoi” dă „primul pas”; „înainte” dă `rev` 1, pasul `seara`, adresa `/prezentare/s/seara`, `updated_at` și `epoch` egale cu momentul apăsării; „înapoi” de pe primul pas nu are unde.
- Dacă apăs „înainte” de 20 de ori, atunci parcurg pașii în ordine, `rev` crește 1, 2, …, 20, adresa fiecăruia e cea a pasului, a 21-a apăsare dă „ultimul pas” și „înapoi” de la sfârșit duce la `biletul`.
- Dacă parcurg cu „înainte” versiunea scurtă, atunci obțin pașii 1, 2, 4, 5, 12, 13, 16, 17, 19, 20, iar „înapoi” de la sfârșit duce la `biletul`; de pe `legatura`, vecinii în versiunea scurtă sunt `pagina` (înainte) și `poarta` (înapoi); de pe `cinci`, înainte duce la `intrarea` în ambele lungimi; de pe `fraza`, înainte duce la `cinci` (întreagă) și la `intrarea` (scurtă).
- Dacă sar la `intrarea`, atunci `rev` 1, pasul `intrarea`, adresa `/control?ecran=complet`; dacă sar la `shop`, text gol, nul, 4 sau un obiect, atunci primesc „pas necunoscut” și nu se schimbă nimic.
- Dacă cer aceeași lungime, atunci nu se schimbă nimic; dacă cer „short” de pe `cinci`, atunci `rev` crește, pasul rămâne, `updated_at` ia momentul, `epoch` rămâne; „medie” este refuzată.
- Dacă deschid `/consola/clipuri` din pasul `clipul`, atunci adresa se schimbă și pasul rămâne; dacă încerc `https://example.test/`, `//example.test`, `/consola/oameni`, `/control`, `/parola`, `/prezentare/s/altceva`, `/qr?act=x`, `javascript:alert(1)`, text gol, nul sau 7, atunci sunt refuzate și nu se schimbă nimic; fiecare adresă de pas și de acțiune `open` este permisă și este o cale a acestui site.
- Dacă relaiez „  QM,   send security.  ” din pasul `fraza`, atunci propoziția devine „QM, send security.”, `rev` 2, adresa `/control?ecran=complet`, `say.rev` 2; o a doua propoziție („Yes”) o înlocuiește cu `rev` 3 și adresa rămâne; propoziția goală sau 42 dau „propoziție goală”; 401 de caractere dau „prea lungă”; 400 sunt acceptate.
- Dacă scena confirmă `rev` 1 al unei stări cu `rev` 2, atunci `ack_rev` devine 1; apoi 2 devine 2; din nou 1 sau 2, un `rev` din viitor (3), un `epoch` străin, „2” text sau 1,5 nu schimbă nimic; confirmarea stării „neînceput” cu 0 nu schimbă nimic; jetonul stării este `<epoch>` și `<rev>` lipite cu bară verticală.
- Dacă opresc o stare cu pas, propoziție și lungime scurtă, atunci pasul, adresa și propoziția dispar, `rev` crește, lungimea scurtă rămâne; oprirea stării „neînceput” dă „neînceput”.
- Dacă citesc ca stare `null`, `undefined`, „x”, 3, `{}`, un obiect cu `rev` text sau cu lungime „lunga”, atunci obțin „neînceput”; o stare bună serializată și citită înapoi este identică; un pas „shop” cu adresa `https://example.test/` devine „fără pas, fără adresă”.

### 7.3 Grupul de teste «starea în magazie: jurnal, citire fără scriere, reset»

- Dacă citesc starea dintr-o magazie goală de două ori, atunci primesc „neînceput” și nimic nu s-a scris, nici în jurnal.
- Dacă fac, în ordine, `înainte`, `salt` la `poarta`, `propoziție`, `lungime scurtă`, `înapoi`, `salt` la `clipul`, `deschide /consola/clipuri` și `oprește`, atunci jurnalul are, în ordine, tipurile `prezentare.step`, `prezentare.step`, `prezentare.said`, `prezentare.length`, `prezentare.step`, `prezentare.step`, `prezentare.opened`, `prezentare.stopped`; `rev`-urile din date sunt 1 până la 8; fiecare are actorul `owner`, nesintetic, o etichetă de forma „Telecomanda: …”, fără linie lungă de pauză și fără numele tipului sau „undefined”; prima etichetă este „Telecomanda: pasul 1 din 20.” și a cincea „Telecomanda: pasul 4 din 20.”; starea finală are `rev` 8, fără pas, lungime scurtă.
- Dacă fac apăsări refuzate sau fără efect („înapoi” la început, adresă străină, pas necunoscut, propoziție goală, oprire fără început), atunci nu se scrie nimic; „lungime întreagă” când e deja întreagă se acceptă dar nu scrie nimic.
- Dacă scena confirmă `rev` 1 cu `epoch`-ul bun, atunci `ack_rev` 1 se scrie o dată, fără intrare de jurnal; a doua confirmare, una cu `rev` 9 sau una cu alt `epoch` nu mai scriu nimic.
- Dacă apăs „înainte” și „Yes”, atunci cele două intrări `prezentare.*` nu apar ca notificare pentru niciun rol (organizator, client, artist, echipă, post) și cititorii de „ce e nou” nu văd nicio schimbare.
- Dacă resetez demo-ul după un salt la `aprobarea` și o confirmare, atunci previzualizarea resetului arată un singur rând (grupa „scenarii”, 1 șters, 0 refăcute), starea revine la „neînceput”, intrările `prezentare.*` dispar, iar o nouă apăsare începe cu `rev` 1 și un `epoch` nou, cu alt jeton decât cel de dinainte.

### 7.4 Grupul de teste «acces: doar proprietarul»

- Dacă un organizator, un client, un artist, un membru al echipei sau un post cere `/telecomanda`, `/prezentare/ecran`, `/prezentare/s/seara` sau `/api/prezentare`, atunci poarta nu le lasă să treacă.
- Dacă verific dreptul de a vedea pagina „prezentare”, atunci proprietarul îl are, un organizator și un vizitator fără sesiune nu.
- Dacă citesc cele trei pagini ale modulului, atunci fiecare verifică dreptul de a vedea „prezentarea” înainte de a desena.
- Dacă citesc cele trei acțiuni de server, atunci sunt exact trei, iar fiecare refuză ne-proprietarul înainte de prima atingere a magaziei.
- Dacă un browser nu e marcat ca ecran de scenă, atunci urmăritorul nu desenează nimic, nu face nicio întrebare și nu pornește nicio interogare; întrebările periodice nu rulează; cererile către server citesc mereu fără cache.

### 7.5 Grupul de teste «rutele /api/prezentare»

- Dacă citesc starea fără sesiune, atunci 401; cu sesiune de organizator 403; cu un cookie de proprietar fals 401; în toate trei cazurile magazia nu a fost citită.
- Dacă proprietarul citește starea dintr-o magazie goală, atunci 200, `Cache-Control: no-store` și corpul egal cu starea „neînceput”.
- Dacă proprietarul citește de cinci ori o stare cu pasul `intrarea`, atunci primește de fiecare dată `rev` 1, `step_id` `intrarea`, `href` `/control?ecran=complet`, `ack_rev` 0, iar contorul de schimbări al magaziei nu s-a mișcat.
- Dacă trimit o confirmare fără sesiune, atunci 401; cu organizator 403; cu corp care nu e JSON, cu `ack` text sau cu corp nul 400; nicio operație asupra magaziei nu pornește în aceste cazuri.
- Dacă proprietarul confirmă `rev` 1 cu `epoch`-ul stării, atunci 200, corpul are `rev` 1 și `ack_rev` 1, iar magazia are `ack_rev` 1.
- Dacă citesc faptele fără sesiune, atunci 401; cu organizator 403 și magazia nu e citită; cu proprietarul 200, `no-store`, corpul are starea artistului, destinațiile și cea mai nouă cumpărare (cu prenumele cumpărătorului), iar jurnalul nu primește nicio intrare.

### 7.6 Grupul de teste «harta 3D, din telecomandă»

- Dacă citesc comenzile permise, atunci sunt exact `overview`, `zoom-in`, `zoom-out`, `tour`, `tour-stop`, `follow`, `fly:poarta-1`, `fly:bar-6`, `fly:scena-1`; `fly:altundeva` și 42 dau „comandă de hartă necunoscută”.
- Dacă trimit `tour` dintr-o stare pe `seara`, atunci `rev` crește cu 1, `map` este `{rev: <noul rev>, cmd: "tour"}` și adresa devine `/control?ecran=complet`.
- Dacă trimit `zoom-in` când adresa e deja Event Control, atunci adresa rămâne cea de dinainte.
- Dacă opresc, atunci `map` devine nul; o stare veche fără `map` se citește cu `map` nul; una cu `map` bun se păstrează; una cu `fly:altundeva` are `map` nul.
- Dacă trimit `fly:bar-6` prin magazie, atunci `map.cmd` este `fly:bar-6` și jurnalul are o intrare `prezentare.map`.

### 7.7 Grupul de teste «prompterul urmărește ce spui»

- Dacă despart cele două fraze de exemplu în cuvinte, atunci primul cuvânt este „Așa” cu cheia „asa” în fraza 0, ultimul „telefon?” cu cheia „telefon” în fraza 1, iar fraza 0 are 7 cuvinte.
- Dacă compar „Întrebare, ÎNTREBARE!”, atunci obțin de două ori „intrebare”.
- Dacă aud „asa ca ne-am pus” de la 0, atunci poziția devine 4.
- Dacă aud „asa ne-am” de la 0, atunci poziția devine 3, iar „telefon” de la 0 lasă poziția 0.
- Dacă aud „banana” de la 3, atunci poziția rămâne 3.

### 7.8 Grupul de teste «bucla pitch-ului»

- Dacă citesc momentele, atunci sunt, în ordine, `miza`, `intrebarea`, `falsa-pista`, `reagatarea`; pașii merg numai înainte prin ele (fără întoarceri) și toate patru apar; `seara` este `miza`, `poarta` `intrebarea`, `tranzitia` `falsa-pista`, `cererea` `reagatarea`.
- Dacă cer progresul fără pas, atunci momentul e nul, indexul −1, progresul 0; pentru `seara` momentul `miza` cu indexul 0; pentru `cererea` momentul `reagatarea`, indexul 3 și progresul 1.
- Dacă desenez bara buclei pe pasul `tranzitia` fără anunț, atunci există `stage-loop`, momentul `falsa-pista` are `aria-current="step"` și nu există `stage-loop-title`; cu anunț apar titlul „Falsa pistă” și „3 / 4”; fără bară (pe Event Control) rămâne doar titlul; fără pas nu se desenează nimic.

### 7.9 Grupul de teste «componentele prompterului, hărții și vocii»

- Dacă desenez prompterul mic pe `fraza` cu cele două fraze, atunci apar două `prompter-line`, iar prima are `data-current="true"`.
- Dacă desenez bara buclei pe `poarta`, atunci apar toate cele patru nume („Miza”, „Întrebarea”, „Falsa pistă”, „Reagățarea”) și momentul `intrebarea` e marcat curent; fără pas nu apare niciun `aria-current`.
- Dacă desenez harta, atunci are nouă butoane `remote-map-*`, cu numele „Vedere de ansamblu”, „Apropie”, „Depărtează”, „Tur cinematic”, „Oprește turul”, „Urmărește oamenii trimiși”, „Zboară la poarta de nord-vest”, „Zboară la barul 6”, „Zboară la scena mare”.
- Dacă desenez zona de voce înainte ca pagina să afle ce poate browserul, atunci butonul e dezactivat, spune „Ține apăsat și vorbește” și nu există `remote-voice-send`.

### 7.10 Grupul de teste «telecomanda: pașii 12, 13 și 17»

- Dacă citesc acțiunile mesajului, atunci nu e nimic „urmează”; pasul 12 are, în ordine, `selfie` (felul `selfie`), `voce` (`phone`), `organizator` (`open`), `artist` (`open`); pasul 13 are `aproba` (`approve`) și `dest-multumire`, `dest-continut`, `dest-promovare` (`destination`, cu `thanks`, `content`, `promo`); pasul 19 are `coduri` (`open`), `bilet` (`ticket`), `organizator` (`open`); pasul 17 are `bilet` (`ticket`) și `organizator` (`open`); adresele pașilor 12, 13, 19 sunt `/artist/andru`, `/consola/mesaj-artist`, `/consola/mesaj-artist`; pașii mesajului sunt `pagina`, `aprobarea`, `cumparare`, `arata-bilet`, `biletul`; adresa pasului `cumparare` este `/magazin`.
- Dacă dau adresa unui bilet, atunci `SC-000123` dă `/bilet/SC-000123`; `''`, `a`, `../consola`, `x/y`, `a b c`, `ș-bilet`, `%2e%2e` și 80 de „x” nu dau nicio adresă; `/bilet/SC-000123` este adresă de bilet, `/bilet/SC-000123/locatie` și `/consola` nu.
- Dacă deschid biletul `SC-000123` din pasul `biletul`, atunci adresa devine `/bilet/SC-000123`, pasul rămâne `biletul`, `rev` 2, jurnalul spune „Telecomanda: ecranul de scenă a deschis biletul cumpărat.” și notificarea nu apare la organizator; un cod ca `../regie` dă „niciun bilet”; o stare salvată cu adresă de bilet se păstrează la citire, una cu `/regie` devine adresă goală; deschiderea biletului cu 42 în loc de cod dă „niciun bilet”.
- Dacă cer faptele pentru un artist care nu e demo (`playboi-carti`), atunci primesc nimic; pentru Andru fără nimic: starea „Fără acord”, fără portret, voce, probă, destinații, cumpărare, cu numele demo gol.
- Dacă artistul dă acordul și trimite vocea, atunci faptele spun „Lipsește portretul” și `voice` adevărat; cu portretul și proba gata, „Așteaptă aprobarea organizatorului”, `portrait` și `voice` adevărate, `sample_ready` adevărat, fără destinații; după aprobare, o cumpărare de dinainte de `epoch` nu e „biletul prezentării”, dar cu `epoch` gol e luată; după o cumpărare nouă, `purchase` are codul, prenumele (primul cuvânt), numele artistului, momentul, `clip` nul, `premade` fals, fără adresă de e-mail și fără restul numelui; după pornirea clipului cumpărătorului `clip` devine „în coadă”.
- Dacă cer faptele pe ruta lor, atunci fără sesiune 401, cu organizator 403 și magazia neatinsă, cu proprietarul 200 și `no-store`, cu starea „Aprobat”, destinația `thanks` și cumpărarea; jurnalul nu crește.

### 7.11 Grupul de teste «numele clientului demo și clipul făcut dinainte, pe telecomandă»

- Dacă citesc numele implicit, atunci este „Ioana”, la fel în starea „neînceput”; „  ștefania popescu ” se curăță în „ștefania”; „Ștefania” se salvează cu `rev` 0 și adresă goală; „  ” și „42” dau „nume nevalid”; același nume nu schimbă nimic; o stare cu numele `<b>` se citește „b”, cu numele 7 se citește „Ioana”.
- Dacă salvez „Ștefania” prin magazie, atunci starea are acel nume, jurnalul are exact o intrare `prezentare.demo_name` cu eticheta „Telecomanda: clientul demo se numește Ștefania.”, iar organizatorul nu primește notificare.
- Dacă intru pe `arata-bilet` fără cumpărare, atunci adresa e `/consola/mesaj-artist`; după o cumpărare cu prenumele demo, aceeași intrare dă `/bilet/<cod>`; pasul `cumparare` își păstrează adresa `/magazin`.
- Dacă cer faptele cu numele demo „Ștefania”, atunci `demo.clip` e nul înainte de cerere; după cererea clipului: „în coadă”, apoi „se procesează”, apoi „gata”; cu numele scris „stefania” se găsește același clip; cu „Oana” nu; după o cumpărare cu acest prenume și pornirea clipului cumpărătorului, `demo.clip` e „gata” și atașat, iar `purchase` are `premade` adevărat și `clip` „gata”.

### 7.12 Scenariul de browser 34 «Telecomanda: telefonul conduce, laptopul de pe scenă urmează»

- Dacă un vizitator fără sesiune cere `/api/prezentare` (citire sau confirmare), atunci 401; dacă cere `/telecomanda`, atunci e trimis la `/parola?inapoi=%2Ftelecomanda` și nu apare `remote`.
- Dacă un organizator sau un client cere `/telecomanda`, `/prezentare/ecran` sau `/prezentare/s/seara` fără redirecționare, atunci 403; pe `/api/prezentare` (citire și confirmare) 401.
- Dacă deschid `/start`, atunci `start-remote` duce la `/telecomanda` și `start-stage` la `/prezentare/ecran`.
- Dacă deschid `/telecomanda` din starea de început, atunci titlul pasului este „Prezentarea nu a început”, linia de stare are `data-state` „idle” și indiciul conține „/prezentare/ecran”.
- Dacă pe laptop apăs „Acest ecran urmează telecomanda”, atunci cipul `stage-chip` arată „Ecran de scenă · urmează telecomanda” și `stage-setup` are `data-on` „true”; după 1,5 secunde fără apăsări scena e tot pe `/prezentare/ecran`.
- Dacă pe telefon apăs „Înainte”, atunci în cel mult 5 secunde scena deschide `/prezentare/s/seara`, `data-step` este `seara`, numărătoarea „Pasul 1 din 20”, linia de stare devine „followed” cu textul „Ecranul a urmat”, indiciul dispare, iar cardul pasului conține „Azi, organizatorul află de ele prin stație, cu minute întârziere.”.
- Dacă citesc slide-ul `seara` pe scenă, atunci are `data-slide` „seara”, conține „21:45, joi” și cele trei rânduri, nu are antetul de site, are banda „Demo”, cipul e vizibil, lățimea e 1440 și înălțimea peste 820.
- Dacă sar la `intrarea`, atunci scena deschide `/control?ecran=complet` (până la 45 de secunde cu harta software), numărătoarea e „Pasul 4 din 20”, butonul `pitch-action-seara-pregatita` e activ cu `data-kind` „scenario”, `pitch-action-opreste-seara` are `data-kind` „scenario-stop”, harta (`control-map`) apare și cipul rămâne.
- Dacă sar la `poarta` și apăs butonul `pitch-action-trimite` (care conține propoziția „QM, send three more people from the gates to help at the northwest gate.”), atunci nota spune „Trimis către QM.”, panoul lui QM de pe scenă se deschide singur, `.qm-said` conține exact propoziția, QM răspunde, QM a primit propoziția o singură dată; apoi o propoziție scrisă în `remote-qm-input` („What problems do we have?”) și trimisă cu `remote-qm-send` ajunge la fel (a doua întrebare); după reîncărcarea scenei și 3 secunde, QM nu primește nimic din nou, iar scena rămâne pe `/control?ecran=complet` (cu eventual `&loc=<loc>` adăugat de QM).
- Dacă pe telefon aleg „Scurtă”, atunci `aria-checked` e „true”, pasul `cinci` primește `data-dim`; „Înainte” de pe `fraza` duce la `intrarea` (scena pe `/control?ecran=complet`), „Înapoi” revine la `fraza` (scena pe `/prezentare/s/fraza`); la „Întreagă”, „Înainte” de pe `fraza` duce la `cinci` (scena pe `/prezentare/s/cinci`, cu cuvintele „Control”, „Organizare”, „Artiști”, „Fani”, „Integrare” vizibile).
- Dacă sar pe rând la `stratul`, `legatura`, `pagina`, `aprobarea`, `roata`, `clipul`, `codurile`, `cererea`, atunci scena ajunge, în cel mult 5 secunde, la `/prezentare/s/stratul`, `/consola/integrare`, `/artist/andru`, `/consola/mesaj-artist`, `/prezentare/s/roata`, `/campanii/campaign%3Abeach-please-2027-clipuri`, `/qr`, `/prezentare/s/cererea`, fără text „404” sau „Pagina nu există”; slide-ul cererii (`pitch-ask`) conține „Cererea” și „De completat înainte de prezentare.”; numărătoarea la ultimul pas e „Pasul 20 din 20”; „Înainte” acolo dă nota „Ești la ultimul pas.” și pasul rămâne `cererea`.
- Dacă sar la `biletul` și apăs `pitch-action-coduri`, atunci scena merge întâi la `/consola/mesaj-artist`, apoi la `/qr`, iar `data-step` rămâne `biletul`; niciun buton nu are `data-kind` „pending”; `pitch-action-bilet` are `data-kind` „ticket”, `remote-facts-purchase` spune „Niciun bilet cumpărat încă în prezentarea asta.” și butonul e dezactivat.
- Dacă fac patru salturi între slide-uri (`seara`, `fraza`, `cinci`, `fraza`), atunci, după primul, fiecare ajunge pe scenă în mai puțin de 2 secunde de la apăsare.
- Dacă apăs „Pornește seara grea” (`pitch-action-seara-pregatita`) de la pasul 4, atunci nota spune „Seara grea e pe ecran: joi, 21:45, trei probleme. Totul e simulat.”; o singură notificare „Seara grea e pregătită”, plus una „Scenariu”, apare sub antetul camerei (nu acoperă titlul și butoanele), fără „A pornit, automat” sau „Scenariul s-a terminat”; scena arată `evening-label` „Simulare: seara grea” și `sim-clock` între 21:40 și 21:49; Event Control are coadă de 2000 la `poarta-1`, stoc 14% la `bar-6`, peste 75 000 în incintă, incident la `sector-1`, problemele `coada_poarta:poarta-1`, `stoc_scazut:bar-6`, `raport_incident:sector-1`; apăsat din nou, butonul reia seara cu aceleași valori proprii.
- Dacă după seara grea apăs la pasul 5 `pitch-action-trimite`, atunci QM răspunde că trei oameni „were notified and accepted, a simulated answer”, „from the other gates at Intrarea de nord-vest”, fără „Confirm?” și fără butonul „Da, confirm”; harta arată trei rânduri în `map-dispatches`, fiecare cu „Intrarea de nord-vest”, iar numele din fiecare rând apare în răspuns; Event Control are trei oameni în mers; pânza hărții urmărește grupul (`data-followed` începe cu `poarta-1|`).
- Dacă la pasul 6 apăs „QM: ce e la barul 6?” (`pitch-action-intreaba`), atunci QM răspunde cu stocul („Bar 6 has 13% or 14% of its stock left, enough for about <minute> minutes at the current rate. <n> people are waiting in front.”); apoi `pitch-action-aprovizioneaza` aduce notificarea „Comanda de aprovizionare a fost trimisă” cu „Bar 6: marfa ajunge în cel mult 30 de minute de la aprobare.” și răspunsul „I asked for stock at Bar 6”.
- Dacă la pasul 7 apăs `pitch-action-semn`, atunci adresa scenei devine `/control?ecran=complet&raport=incident` fără reîncărcarea hărții, iar `incident-detail` apare deschis cu textul „O persoană în stare de ebrietate a pornit un scandal și deranjează publicul din jur. (simulat)”, „Vine de la un om de pe teren, nu de la o cameră.”, „Steward” și „simulare”; după `pitch-action-securitate`, QM spune „I asked for 5 people (Securitate și pază) at Zona Beach, Please! Stage.”, echipa merge ~20 de secunde, apoi incidentul se închide singur (`data-state` „closed”), raportul spune „Incident de securitate rezolvat la Zona Beach, Please! Stage. Persoana a fost însoțită la punctul medical. Fără pagube. A intervenit o echipă de 5 agenți de securitate:”, iar QM spune singur „Security incident at Zona Beach, Please! Stage resolved. …”; problema `raport_incident:sector-1` dispare; cele patru propoziții ale scenariului au ajuns la QM o singură dată, în ordine, iar serverul a răspuns la fiecare în sub 3 secunde.
- Dacă apăs `pitch-action-opreste-seara` la pasul 4, atunci nota spune „Seara grea s-a oprit. Ceasul și efectele ei sunt la loc.”, eticheta de simulare dispare, nu mai e seară pornită, nu e incident, nu merge nimeni; apăsat a doua oară spune „Seara grea nu e pornită.”.
- Dacă sar la `pagina`, atunci scena deschide `/artist/andru`; `pitch-action-voce` are `data-kind` „phone” și `href` `/artist/andru`; după ce artistul (alt browser) își retrage acordul, `remote-facts-state` spune „Mesajul artistului Andru: Fără acord.” și `remote-facts-material` conține „Mostra de voce nu a sosit încă.”; la `aprobarea` butoanele `aproba`, `dest-multumire`, `dest-continut`, `dest-promovare` sunt dezactivate; după ce artistul bifează acordul, înregistrează vocea și o trimite, notificarea „Artistul Andru a trimis materialele” apare singură pe scenă („A sosit mostra de voce, <n> secunde.”), `mesaj-material` are `data-voice` „yes”, iar `remote-facts-material` conține „Mostra de voce a sosit.” și starea „Lipsește portretul.”; HeyGen nefiind legat, `aproba` rămâne dezactivat.
- Dacă la `biletul` un jurat cumpără un bilet ca client, atunci organizatorul de pe scenă primește „Bilet nou vândut”, `remote-facts-purchase` spune „Ultimul bilet cumpărat: <prenume>, cu artistul Andru.” (doar prenumele), `remote-facts` are `data-purchase` egal cu codul biletului, `remote-facts-clip` spune „Clipul lui nu a fost cerut: mesajul artistului nu e aprobat pentru cumpărători.”, `ticket-mesaj` al cumpărătorului are `data-kind` „awaiting”; „Arată biletul cumpărat” devine activ, nota spune „Biletul cumpărat de <prenume> e pe ecran.”, scena deschide `/bilet/<cod>` în 5 secunde, banda „Demo” rămâne; `pitch-action-organizator` duce scena înapoi la `/consola/mesaj-artist`.
- Dacă la `clipul` apăs `pitch-action-explodeaza`, atunci nota spune „Scenariul a pornit. Pașii lui se fac singuri.” și clasamentul de pe scenă (cu eticheta „Views simulate pentru demo”) se schimbă în cel mult 15 secunde; `pitch-action-organizator` duce scena la `/consola/clipuri`, unde se vede „Vizualizări simulate pentru demo”.
- Dacă măsor butoanele telefonului, atunci niciunul vizibil nu e mai mic de 44 px și niciunul nu are nume gol; „Înainte” începe sub 75% din înălțimea de 844 px, se termină în fereastră, are cel puțin 56 px înălțime, „Înapoi” e pe același rând; lățimea de derulare a paginii ≤ 390.
- Dacă al treilea browser (nemarcat) stă pe `/start` pe toată durata, atunci rămâne pe `/start`, nu are cip și nu a făcut nicio cerere către `/api/prezentare`; dacă pe scenă apăs `stage-chip-stop`, cipul dispare; un salt la `seara` de pe telefon nu mută scena (după 3 secunde adresa e aceeași), iar linia de stare spune „waiting” cu „Ecranul nu a răspuns încă”; „Oprește prezentarea” duce la „Prezentarea nu a început”.
- Dacă urmăresc consolele celor două browsere pe tot parcursul, atunci nu apare niciun mesaj de eroare (în afara zgomotului WebGL și al aducerii din timp) și nicio cerere eșuată.

### 7.13 Scenariul de browser 35 «Telecomanda: mesajul artistului, de la voce la biletul juratului»

- Dacă pe telefon sar la `pagina`, atunci scena deschide `/artist/andru`; artistul (alt browser) își retrage acordul dacă era dat, iar `remote-facts-state` arată „Mesajul artistului Andru: Fără acord.”; cu acordul bifat și dat, cu portretul trimis prin ruta paginii (răspuns 200 `{ok: true}`) și cu vocea înregistrată și trimisă, pagina de pe scenă arată vocea trimisă, starea „Lipsește proba” (în română), iar `remote-facts-material` spune „Portretul a sosit. Mostra de voce a sosit. Proba nu e gata încă.”
- Dacă artistul pornește proba, atunci starea trece la „Așteaptă aprobarea organizatorului” pe pagina artistului, pe scenă și pe telefon („Mesajul artistului Andru: Așteaptă aprobarea organizatorului.”), notificarea „Proba ta e gata” apare o dată, iar `remote-facts-material` conține „Proba e gata.”
- Dacă sar la `aprobarea`, atunci scena deschide `/consola/mesaj-artist`, cu notificarea „Artistul Andru a trimis materialele.”, `data-portrait` „yes”, `data-voice` „yes”, fără alegerea destinațiilor; înainte de aprobare telefonul oferă doar „Aprobă proba” (activ) și cele trei destinații sunt dezactivate.
- Dacă apăs `pitch-action-aproba`, atunci nota spune „Proba e aprobată. Merge la mesajele de mulțumire pentru cumpărători.”, apare notificarea „Mesajul artistului Andru a fost aprobat”, starea devine „Aprobat”, alegerea destinațiilor arată doar `thanks`, `pitch-action-aproba` se dezactivează și are `data-on` „true”, iar `pitch-action-dest-multumire` are `aria-pressed` „true”.
- Dacă apăs `pitch-action-dest-continut`, atunci nota spune „Echipa de conținut: bifat.”, butonul are `aria-pressed` „true”, căsuța de pe scenă devine bifată, iar `mesaj-team-content` conține „Echipa de conținut: proba aprobată a artistului Andru” și „Nu se publică nicăieri”; `pitch-action-dest-promovare` dă „Promovare: bifat.”, iar alegerea devine `thanks,content,promo`; a doua apăsare dă „Promovare: debifat.”, `aria-pressed` „false” și `mesaj-team-promo` dispare; bifarea făcută pe scenă, în căsuța organizatorului, face butonul de pe telefon `aria-pressed` „true”.
- Dacă sar la `biletul` și un jurat cumpără un bilet cu artistul Andru, atunci `remote-facts-purchase` trece de la „Niciun bilet cumpărat încă în prezentarea asta.” la „Ultimul bilet cumpărat: <prenume>, cu artistul Andru.”, `remote-facts` poartă codul în `data-purchase`, clipul cumpărătorului ajunge „gata” (`mesaj-clip` cu `data-status` „ready” și eticheta „Mesaj generat cu AI, cu acordul artistului”), organizatorul primește „Bilet nou vândut” și „Clipul unui cumpărător e gata” („Mesajul de la Andru a ajuns pe biletul lui.”), `remote-facts-clip` spune „Clipul lui: Gata.”, iar `pitch-action-bilet` pune pe scenă biletul cu clipul (nota „Biletul cumpărat de <prenume> e pe ecran.”).
- Dacă urmăresc consolele și cererile celor patru browsere (telefon, scenă, artist, jurat), atunci nu apare nicio eroare și nicio cerere eșuată, în afara adresei clipului de probă oprite intenționat.

### 7.14 Scenariul de browser 36 «Telecomanda: prima propoziție pentru QM nu așteaptă nimic»

- Dacă oprirea unei prezentări rămase de la alt test o aduce la „Prezentarea nu a început”, apoi pe laptop (harta plată aleasă) apăs „Acest ecran urmează telecomanda”, apoi pe telefon „Înainte”, atunci scena e pe `/prezentare/s/seara` în 5 secunde; un salt la `intrarea` duce scena la `/control?ecran=complet` (harta `control-map` cu `data-mode` „flat”); apoi un salt la `poarta` face linia de stare „followed” în 5 secunde.
- Dacă ținem cererea capabilităților lui QM (`GET /api/qm/ask`) în așteptare, atunci după apăsarea pe `pitch-action-trimite` fereastra lui QM arată propoziția exactă (`.qm-said`) și un răspuns în `qm-answer` în mai puțin de 5 secunde de la apăsare, capabilitățile nu au sosit încă, iar QM a fost întrebat o singură dată cu exact acea propoziție.
- Dacă apoi las capabilitățile să sosească, atunci salutul (`qm-greeting`) nu apare, răspunsul rămâne cel de dinainte, propoziția rămâne aceeași și QM nu e întrebat a doua oară.

### 7.15 Scenariul de browser 40 «Telecomanda: selfie-ul artistului, clipul făcut dinainte și cumpărarea din magazin»

- Dacă înainte de pornire deschid `/telecomanda` (după ce am oprit orice prezentare), atunci cardul `remote-prep` conține „Pregătire”, `remote-demo-name` are valoarea „Ioana” și `remote-demo-save` e dezactivat; după ce scriu „Ștefania” și apăs salvarea, nota spune „Clientul demo se numește Ștefania.”, butonul se dezactivează și, după reîncărcare, câmpul are „Ștefania”.
- Dacă artistul nu are acord și sar la `pagina`, atunci scena deschide `/artist/andru`, pagina de pe scenă spune „Niciun portret trimis.”, `selfie-panel` are `data-consent` „no”, căsuța acordului nu e bifată și „Îmi dau acordul” e dezactivat; intrarea de fișier are atributele de captură „user” și `image/*`.
- Dacă aleg un fișier JPEG, atunci `selfie-preview` apare, `selfie-send` e dezactivat, iar panoul conține „Fără acord nu se trimite nicio poză.”; după ce bifez și apăs „Îmi dau acordul”, `data-consent` devine „yes” și `selfie-send` se activează.
- Dacă apăs `selfie-send`, atunci `selfie-note` spune „Portretul a ajuns. A pornit generarea probei pentru organizator și a clipului pentru Ștefania.”, previzualizarea dispare, pagina artistului de pe scenă spune „Portret trimis la HeyGen pe …”, `remote-facts-premade` ajunge `data-status` „ready” în 30 de secunde cu textul „Clipul pentru Ștefania: gata. Ajunge la cumpărător doar după aprobarea organizatorului.”, iar `remote-facts-material` conține „Portretul a sosit.”
- Dacă sar la `aprobarea` și apăs `pitch-action-aproba`, atunci nota e „Proba e aprobată. Merge la mesajele de mulțumire pentru cumpărători.” și textul clipului devine „Clipul pentru Ștefania: gata.” (fără propoziția despre aprobare).
- Dacă sar la `cumparare`, atunci scena deschide `/magazin`, `remote-facts-demo` spune „Clientul demo: Ștefania.”; punând un bilet în coș și deschizând coșul, câmpul prenume (`#first_name`) are „Ștefania”; ceilalți artiști au alegerea dezactivată cu „Așteaptă acordul artistului”; „Continuă spre plată” fără artist dă eroarea „Alege artistul tău preferat.” (câmpul `err-artist`, [24](24-magazin-cos-plata.md) și [35](35-mesaj-artist.md)) și rămâne pe `/cos`; cu artistul Andru ales, după plata simulată, pagina de plată spune „Mesaj de la Andru pentru Ștefania, pe bilet.”.
- Dacă ajung pe biletul cumpărat, atunci `ticket-mesaj` are `data-status` „ready” imediat, spune „Mesajul a fost pregătit dinainte de artist, pentru prenumele tău.”, `mesaj-clip` e „ready”, eticheta „Mesaj generat cu AI, cu acordul artistului” e vizibilă, iar numărul de generări al zilei (`mesaj-usage` pe pagina artistului) nu s-a schimbat.
- Dacă sar la `arata-bilet`, atunci scena deschide `/bilet/<cod>` al biletului cumpărat, `remote-facts-purchase` spune „Ultimul bilet cumpărat: Ștefania, cu artistul Andru.”, `remote-facts-clip` „Clipul lui: Gata.”, `remote-facts-clip-premade` „Biletul a primit clipul pregătit dinainte.” și clipul de pe scenă e „ready”.
- Dacă un al doilea cumpărător scrie prenumele „Radu” și alege artistul Andru, atunci biletul nu are `ticket-mesaj-prepared`, își primește propriul clip nou (`ready` în 40 de secunde) și numărul de generări al zilei crește; clipul făcut dinainte nu se dă a doua oară.
- Dacă urmăresc consolele și cererile browserelor, atunci nu apare nicio eroare și nicio cerere eșuată, în afara adresei clipului de probă oprite intenționat.

### 7.16 Scenariul de browser 42 «Prompterul de pe telefon»

- Dacă pe telefon (390 × 844, atingere) aleg „Prompter” și sar la `fraza`, atunci titlul pasului este „O frază”, apar două `prompter-line`, prima cu `data-current` „true”, a doua conține „Poate un singur om să conducă o seară ca asta de pe telefon?”, iar în bara buclei momentul `miza` e curent.
- Dacă ating prima frază, atunci a doua devine curentă.
- Dacă apăs „Pe tot ecranul”, atunci `prompter-stage` e vizibil și cuvântul `now` începe cu „Așa”; la ritmul „În ritm” apare, în cel mult 5 secunde, cel puțin un cuvânt `said`; `prompter-play` se poate apăsa; „Ieși” închide dialogul (numărul `prompter-stage` e 0).
- Dacă reîncarc pagina, atunci prompterul mic e tot vizibil (alegerea se păstrează); după „Telecomandă”, prompterul dispare (`prompter` are 0 apariții); prezentarea se oprește la sfârșit.

### 7.17 Scenariul de browser 43 «Telecomanda: harta 3D și vocea către QM»

- Dacă pe laptop activez ecranul de scenă și pe telefon deschid `/telecomanda`, atunci `remote-map-card` e vizibil și apare fie `remote-voice` fie `remote-voice-none`.
- Dacă apăs `remote-map-fly-bar-6`, atunci în cel mult 15 secunde adresa scenei conține `/control?` și `loc=bar-6`; după `remote-map-overview`, adresa nu mai conține `loc=bar-6`.
- Dacă prezentarea a pornit în acest test, atunci la sfârșit este oprită.

## 8. Prompt de construcție

> **Context.** Construiești modulul „Telecomanda de pe telefon și ecranul de scenă” al aplicației Cue Drop, de la zero, într-un depozit nou, la HACKSTAGE (codul scris înainte de eveniment este interzis, Art. 5.2; bibliotecile se declară, Art. 5.3). Citește mai întâi [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md) și acest fișier până la capăt. Există deja modulele: [01 Poarta](01-poarta-roluri-qr.md) (sesiunea proprietarului), [02 Magazia de date](02-magazie-date.md) (colecția `prezentare` și jurnalul), [03 Cadrul](03-cadru-limba-tur.md) (limba, banda „Demo”, lista paginilor cu cadru propriu), [04 Start](04-start-reset.md) (legăturile `start-remote` și `start-stage`, resetul), [08 Event Control](08-event-control.md) și [07 Harta 3D](07-harta-3d.md) (pagina `/control`, harta și comenzile ei), [10 QM](10-qm.md) (fereastra lui QM, care primește propoziția relayată), [35 Mesajul artistului](35-mesaj-artist.md) (acord, portret, probă, aprobare, destinații, clipul făcut dinainte, ruta stării clipurilor, ruta portretului) și [36 Prezentare pe ecrane](36-prezentare-ecrane.md) (slide-urile `/prezentare/s/<slide>`), [37 Regie](37-regie-scenarii.md) (scenariile „Seara grea” și „Un clip explodează”, cu pornirea pregătită și oprirea).
>
> **Ce construiești, în ordine** (fiecare pas cu secțiunea din acest fișier):
> 1. Starea prezentării: înregistrarea din 4.2, funcțiile pure (înainte, înapoi, salt, lungime, deschide, bilet, propoziție, hartă, oprire, nume demo, confirmare, citire sigură) conform TEL-03 până la TEL-17 și 5.5.1; scenariul de 20 de pași din 4.5, acțiunile din 4.6, lista adreselor permise și adresele din apropiere, textele din 4.7 în RO și EN. Scrie testele grupurilor 7.1 și 7.2.
> 2. Stocarea și jurnalul: citirea fără scriere, scrierea cu intrarea `prezentare.*` (4.9, TEL-18 până la TEL-20), confirmarea fără jurnal, resetul. Testele 7.3.
> 3. Rutele de API (5.3) și accesul doar pentru proprietar (TEL-01); acțiunile de server „apăsare” și „buton de pas” (5.2.4, 5.2.5). Testele 7.4 și 7.5.
> 4. Pagina `/telecomanda` (3.1): linia de stare, pregătirea, comutatoarele de mod și lungime, cardul pasului cu butoanele (TEL-34), cardul „Spune-i lui QM”, cardul hărții, lista pașilor, subsolul, bara fixă, răspunsul anticipat și împăcarea cu întrebările (5.2.9, TEL-29 până la TEL-33). Testele 7.9 (componentele) și porțiunile de telefon din 7.12.
> 5. Ecranul de scenă: pagina `/prezentare/ecran` cu comutatorul și codul QR (3.4, TEL-50), marcajul din browser (4.4), urmăritorul din cadrul comun al aplicației, cu cipul, întrebarea la 700 ms, aplicarea stării, confirmarea, propoziția și comanda de hartă oferite o singură dată (5.2.1 până la 5.2.3, TEL-21 până la TEL-28). Leagă fereastra lui QM ([10](10-qm.md)) și harta ([07](07-harta-3d.md)) la cele două oferte. Testele 7.12 (porțiunile de scenă), 7.14 și 7.17.
> 6. Bucla (3.1.7, 3.5.1, TEL-43, TEL-44, 5.5.4) și prompterul (3.1.8, 3.2, 5.5.3, 5.5.5). Testele 7.7, 7.8, 7.16.
> 7. Pașii mesajului artistului: „Unde s-a ajuns” (3.1.9, 4.3, TEL-35, TEL-36), butoanele de aprobare, destinații și bilet, panoul selfie (3.3, 5.2.6, 5.2.7, TEL-37, TEL-38), numele clientului demo (3.1.1, TEL-17). Testele 7.10, 7.11, 7.13, 7.15.
> 8. Vocea către QM (3.1.10, 5.2.11, TEL-42) și butoanele de scenariu (TEL-45). Testele 7.12.
>
> **Reguli care nu se negociază.** Doar proprietarul (TEL-01), în pagini, rute și acțiuni de server, cu verificarea înaintea oricărei atingeri a magaziei. Scena nu poate fi trimisă la nicio adresă în afara listei din 4.6 și a paginii unui bilet (TEL-10, TEL-11). Un browser nemarcat nu face nicio cerere și nu desenează nimic (TEL-21). Aplicația nu apasă niciodată acordul artistului și nu trimite nimic fără apăsarea prezentatorului (TEL-37, TEL-42). `rev` crește exact ca la TEL-03; confirmarea nu scrie în jurnal și nu crește `rev` (TEL-15). Nu rezolva cu date inventate: numerele și textele vin din acest fișier. Fără linie lungă de pauză în texte. Nu scrie și nu afișa valorile secretelor; numele variabilelor de mediu sunt cele din 6.1.
>
> **Gata când** ai scris câte un test pentru fiecare linie din secțiunea 7, cu datele din 4.8 și 4.7, iar toate trec: testele unitare și cele de browser (patru browsere în scenariile 35, două în 34 și 40).

## 9. Prioritate la demo

**Important.** Telecomanda este ceea ce face din prezentare o demonstrație pe viu: telefonul din mâna prezentatorului conduce laptopul din sală. Fără ea, o prezentare se poate face tot, dar de la tastatură; cu ea, demonstrația arată cum un singur om conduce o seară de pe telefon. În același timp, depinde de [10 QM](10-qm.md) (propozițiile), de [35](35-mesaj-artist.md) (pașii cu artistul) și de [36](36-prezentare-ecrane.md) (slide-urile), deci se construiește după ele.

| Nivel | Ce intră | Ore estimate cu AI |
|---|---|---|
| **Minim** | starea și scenariul (4.2, 4.5, TEL-02 până la TEL-08, TEL-14, TEL-15), rutele `GET` și `POST /api/prezentare`, accesul doar pentru proprietar, pagina `/telecomanda` cu linia de stare, pasul, „Ce spui”, „Înapoi”, „Înainte”, lista „Toți pașii”, „Oprește prezentarea”, pagina `/prezentare/ecran` cu comutatorul, urmăritorul cu cip, întrebarea și aplicarea stării, confirmarea; fără QM, fără hartă, fără mesajul artistului | 6 până la 8 |
| **Bun** | tot din Minim, plus lungimea scurtă, jurnalul, cardul „Spune-i lui QM” (scris, „Da”, „Nu”) și propoziția relayată o singură dată (TEL-26), butoanele pașilor `open`, `say` și `scenario` (seara grea), comenzile de hartă, bucla (telefon și scenă), răspunsul anticipat, codul QR, „Unde s-a ajuns” și butoanele de aprobare, destinații și bilet, numele clientului demo | 8 până la 12 |
| **Complet** | tot din Bun, plus prompterul (mic și pe tot ecranul, cu trei ritmuri), vocea către QM, panoul selfie cu generarea clipului făcut dinainte, aducerea din timp a paginilor, toate cazurile limită din 6.2 și cele 17 grupuri din secțiunea 7 | 8 până la 12 |

Estimarea totală pentru „Complet”: aproximativ 22 până la 32 de ore cu AI, din care o treime se duce pe cele cinci scenarii de browser cu mai multe ferestre.
