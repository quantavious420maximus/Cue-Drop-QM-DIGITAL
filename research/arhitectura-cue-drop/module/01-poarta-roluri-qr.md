# Modulul 01: Poarta cu parolă, roluri, coduri QR și siguranța site-ului

Prioritate la demo: **obligatoriu**. Depinde de: nimic (poarta, parola și sesiunile de rol merg singure; doar pagina `/qr`, epoca codurilor și lista linkurilor de post citesc magazia, deci folosesc [02 Magazia de date](02-magazie-date.md) imediat ce ea există). Folosește și: [02 Magazia de date](02-magazie-date.md) (contorul epocii codurilor, jurnalul, lista linkurilor de post), [03 Cadrul aplicației](03-cadru-limba-tur.md) (antetul și meniul după rol, limba, pagina „nu există”), [04 Start și resetare](04-start-reset.md) (pagina `/start` și „Pornește de la zero”), [05 Evenimente](05-evenimente.md) (linkurile unui eveniment pregătit), [12 Oameni](12-oameni.md) (invitațiile care fac un om „activ” la prima intrare), [14 Acreditări, poartă și oameni pe teren](14-acreditari-poarta-teren.md) (pagina `/eu` a unui post), [24 Magazin, coș și plată simulată](24-magazin-cos-plata.md) (butonul de trecere de la platformă și pagina `/demo/client`), [37 Regie și scenarii](37-regie-scenarii.md) (pagina de stare și comutatoarele, doar ale proprietarului).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).
Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact, cu varianta engleză alături acolo unde dicționarul are una. `<...>` într-un șablon este un loc rezervat, descris în cuvinte. Numele cu litere mici și liniuță jos (de exemplu `scena_acces`, `qr_epoch`) sunt nume de cookie-uri, de câmpuri, de chei de date sau de operații, adică denumiri pe care le alegem noi; nu sunt cod. Numele cu litere mari (de exemplu `SCENA_PASSWORD`) sunt nume de variabile de mediu; valorile lor nu se scriu nicăieri. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. „Proprietarul” este omul care știe parola site-ului; „rol” este o sesiune fără parolă, făcută dintr-un cod QR sau dintr-un link semnat. Tot ce este în acest fișier se construiește de la zero la eveniment; nimic nu se copiază din depozitul vechi.

## 1. Scop

Modulul este poarta aplicației: decide, la fiecare cerere, cine intră, cu ce rol și pe ce căi. Fără el nu intră nimeni, iar rolurile (client, artist, organizator, echipă, post, marketing) definesc toate demonstrațiile. Face șapte lucruri:

1. **Poarta cu parolă** pe tot site-ul și pe toate rutele `/api`: pagina `/parola`, formularul `POST /parola/intra`, cookie-ul semnat al proprietarului (7 zile), trimiterea înapoi la pagina cerută.
2. **Sesiunile de rol** semnate (cookie de 12 ore), care deschid doar căile rolului: client, artist, organizator, echipă, post, marketing. Un rol care cere o cale care nu e a lui primește 403 pe pagini și 401 pe rutele de date.
3. **Codurile QR și linkurile semnate** `GET /intra/<jeton>`: pagina `/qr` desenează coduri pe rol, coduri pe post și linkuri de telefon cu expirare și oprire; „Coduri noi” face inutilizabile toate codurile vechi.
4. **Trecerea clientului de la platformă** `POST /intra/platforma`: un client deja logat pe platforma organizatorului ajunge în aplicație printr-un singur jeton semnat, de un minut, care merge o singură dată, fără parolă și fără formular de login în aplicație.
5. **Matricea de acces**: ce rol deschide ce prefix de cale, ce pagină verifică singură sesiunea, ce acțiune de server o verifică, ce operație GraphQL e permisă fiecărui rol.
6. **Limita de încercări** la parolă (5 greșeli în 10 minute pe adresă) și antetele de siguranță pe orice răspuns.
7. **Cumpărătorul sintetic**: generatorul de cumpărători inventați (nume, adresă pe `example.test`) pe care îl folosește pagina `/demo/client` a clientului QR.

Modulul dă și tabelul complet al rolurilor cu pagina de pornire a fiecăruia (secțiunea 4.4), pe care le folosesc toate celelalte module.

### Non-scopuri

- Nu există conturi, înregistrare, resetare de parolă, „ține-mă minte”, autentificare cu Google sau Apple, e-mail sau SMS de verificare. Există o singură parolă pentru tot site-ul.
- Nu există sesiuni revocabile pe server (în afară de linkurile de post oprite) și nici listă de sesiuni active. Un cookie bun rămâne bun până expiră, cu excepția cazului în care se schimbă secretul sesiunilor.
- Nu există OIDC. Trecerea de la platformă este un singur jeton semnat cu cheie simetrică.
- Nu există limită de cereri pe ruta `/intra/platforma` și nici pe `/intra/<jeton>`. Limita de încercări există doar la parolă (și, în alte module, la întrebările către model).
- Nu există HSTS, CORS sau alte antete în afară de cele din secțiunea 5.10. Aplicația nu răspunde cu antete CORS nimănui.
- Limitatorul nu este distribuit: fiecare instanță de server numără pentru ea. Pe găzduirea demo limita este aproximativă și acesta este comportamentul cerut.
- Comutatoarele de urgență (secțiunea „Stare” a regiei) nu sunt citite de poartă. Poarta nu se oprește, nu se deschide și nu schimbă nimic când un comutator este pornit. Singurele legături sunt: pagina de stare și pagina de prezentare sunt numai ale proprietarului (regula POA-42), iar două rute de mașini sunt scutite de parolă (regula POA-04) și își verifică singure cheia, care poate lipsi.
- Nu se stochează parola, nici în clar, nici ca amprentă. Se compară cu valoarea din mediu.
- Antetul, meniul pe telefon și limba sunt ale modulului [03](03-cadru-limba-tur.md). Acest modul dă doar regula „un rol primește în antet numai legături pe care le poate deschide” (regula POA-21).

## 2. Cine îl folosește

Matricea completă a permisiunilor este în [../05-roluri-si-acces.md](../05-roluri-si-acces.md). Pentru poartă:

| Sesiune | Cum intră | Acces | Ce vede sau face | Limite |
|---|---|---|---|---|
| Fără sesiune | nu a intrat | doar `/parola`, `/parola/intra`, `/intra/...`, rutele de mașini (cron, ingest, punte) | formularul de parolă; pe orice altă pagină este trimis la `/parola`, pe orice rută `/api` primește 401 | 5 parole greșite în 10 minute pe adresă blochează adresa |
| Proprietar | parola | tot, fără excepție | toate paginile, inclusiv peretele regiei, pagina de stare, prezentarea; poate face orice acțiune și orice operație GraphQL; deschide și editorul GraphQL | cookie de 7 zile |
| Client | codul QR „Client”, sau trecerea de la platformă | `/demo/client`, `/magazin`, `/cos`, `/plata-simulata`, `/comanda`, `/bilet`, `/campanii`, `/program`, `/lansare`, `/c`, `/frontrow`, `/api/studio` | cumpără și își vede biletul; alege și întreabă doar pe biletul cumpărătorului din sesiune | cookie de 12 ore; nu deschide consola, `/qr`, `/regie`, `/echipa`, `/eu`, `/start` |
| Artist | codul QR „Artist” (poartă actul) | doar `/artist/<act>` al lui | își vede programul și raportează doar pentru actul lui | cookie de 12 ore; fără actul din sesiune nu deschide nimic |
| Organizator | codul QR „Organizator” | `/control`, `/consola`, `/echipa`, `/regie`, `/qr`, `/program`, `/c`, `/api/studio` | consola, QR, regia, echipa, programul; prin GraphQL toate operațiile consolei | nu deschide magazinul, coșul, `/bilet`, `/comanda`, `/artist`, `/demo/client`, `/eu`, `/start`; trece de poartă la peretele regiei, dar pagina îl refuză cu mesaj |
| Echipă | codul QR „Echipă” | doar `/echipa` | preia și termină sarcinile echipei | cookie de 12 ore |
| Post | codul unui post, linkul de telefon al unui post, linkul unei invitații | `/control` (doar partea postului), `/eu`, casa departamentului lui, constructorul de organigramă, Oameni, Acreditări, Poartă, Studio, Bucla, Jackpot, Montaj, paginile de bani (fiecare pagină mai verifică încă o dată dreptul) | Event Control pentru ce ține de post; pagina de telefon `/eu` | un link oprit sau expirat taie sesiunea la următoarea cerere |
| Marketing | codul QR „Marketing” (de pe setările studioului echipei) | `/consola/studio` și tot ce e sub el, `/api/studio` | studioul echipei și aprobarea clipurilor fanilor | nicio operație GraphQL nu este a lui |

Rolul „post” nu intră singur: are nevoie de un post real din structură în sesiune (secțiunea 4.2).

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (3), capturate din aplicația de referință:

- [/parola · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=87-2) · 1440x900 · pagina 10 Public și altele
- [/parola · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=150-2) · 375x812 · pagina 10 Public și altele
- [/qr · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=70-2) · 1440x900 · pagina 06 Instrumente
<!-- figma-end -->

Rutele acestui modul sunt: `/parola` (pagină), `/qr` (pagină), `/parola/intra` (doar POST, fără ecran), `/intra/<jeton>` (doar GET, fără ecran: redirecționează sau arată o pagină scurtă de refuz) și `/intra/platforma` (doar POST, fără ecran). Pagina „nu există” (3.4) este ecranul pe care îl văd rolurile când deschid o pagină care nu e a lor, după ce poarta le-a lăsat să treacă.

### 3.1 `/parola`: cardul de parolă

Scop: singura pagină pe care o vede cineva fără sesiune. Nu spune ce este site-ul. Este un card calm, în mijlocul ecranului, cu un singur câmp. Titlul filei browserului este „Acces” (fără sufixul „· Cue Drop”), descrierea „Acces cu parolă.”. Banda demo din partea de jos a ecranului vine din cadrul aplicației ([03](03-cadru-limba-tur.md)): „Demo HACKSTAGE · nu este magazinul oficial” / EN „HACKSTAGE demo · not the official shop”. Pagina nu are antet, meniu, comutator de limbă sau alte legături. Limba este cea din cookie-ul `scena_lang` (română implicit).

Parametrii de adresă: `inapoi` (calea la care se întoarce omul după intrare; se trece prin regula POA-28; implicit „/”) și `eroare` (orice valoare nevidă înseamnă „arată eroarea”). Pagina trebuie să se poată trimite și fără JavaScript: este un formular HTML obișnuit.

De sus în jos, în cardul de lățime maximă 24 rem (pe telefon ocupă toată lățimea disponibilă, cu margine laterală obișnuită), aliniat la stânga:

| # | Element | Text RO | Text EN | Acțiune | data-testid / id |
|---|---|---|---|---|---|
| 1 | Cadrul paginii (main) | n/a | n/a | n/a | `signin` |
| 2 | Pătrat de marcă 2,5 rem cu colțuri rotunjite (12 px), decorativ | n/a | n/a | n/a | n/a (ascuns cititoarelor de ecran) |
| 3 | Supratitlu | „Acces demo” | „Demo access” | n/a | n/a |
| 4 | Titlu (h1) | „Bine ai venit.” | „Welcome.” | n/a | n/a |
| 5 | Subtitlu | „Introdu parola de demo.” | „Enter the demo password.” | n/a | n/a |
| 6 | Etichetă a câmpului | „Parolă” | „Password” | legată de câmp | n/a |
| 7 | Câmp de parolă: nume `parola`, tip parolă, obligatoriu, cel mult 200 de caractere, completare automată „parola curentă”; fără focus automat | n/a | n/a | Enter în câmp trimite formularul | n/a |
| 8 | Câmp ascuns `inapoi` cu calea de întoarcere | n/a | n/a | n/a | n/a |
| 9 | Mesaj de eroare, doar dacă `eroare` este nevid: element cu rolul „alert”, ton roșu, id `parola-eroare`; câmpul primește `aria-invalid` și `aria-describedby` spre acest id | „Parola nu este cea bună.” | „That is not the password.” | n/a | id `parola-eroare` |
| 10 | Buton de trimitere, mărime mare | „Intră” | „Enter” | trimite `POST /parola/intra` | n/a |

Starea „gol”: cardul fără eroare. Starea „încărcare”: în timp ce parametrii de adresă se citesc, pagina arată același card (fără eroare, cu `inapoi` = „/”), deci formularul este disponibil de la prima desenare. Starea „eroare”: cardul cu mesajul de la rândul 9; câmpul este gol (parola nu se păstrează). Starea „blocat”: nu are ecran propriu; răspunsul 429 este pagina scurtă din 3.2. Starea „telefon” (sub 768 px): același card pe toată lățimea, butonul pe toată lățimea cardului, câmpul cu tastatura de parolă a sistemului. Starea „fără drept”: nu există; pagina este deschisă oricui. Starea „deja intrat”: pagina nu redirecționează un om care are deja sesiune; se desenează la fel.

Nu trebuie să existe pe pagină: câmp de e-mail, buton „Intră cu Google”, buton „Intră cu Apple”, casetă „Ține-mă minte” sau „Ține minte”, link „Am uitat parola”. Textul paginii nu trebuie să conțină nicio liniuță lungă de pauză (nici „em dash”, nici „en dash”): filtrul de stil al proiectului.

### 3.2 Răspunsurile scurte, fără pagină a aplicației

Câteva răspunsuri nu sunt pagini ale aplicației (nu încarcă foaia de stil, nu depind de limbă, cu excepția celor ale trecerii de la platformă). Sunt un document HTML mic, cu aceeași înfățișare: fundal închis, un card de lățime maximă 26 rem cu colțuri rotunjite și umbră, pătratul de marcă albastru de 2,5 rem, titlul (h1, 1,5 rem), un paragraf cenușiu și, fix în josul ecranului, banda demo „Demo HACKSTAGE · nu este magazinul oficial” (în română). Documentul are `lang` = limba paginii, `meta robots` = „noindex”, titlul filei „Acces · Cue Drop”, viewport adaptat telefonului. Paleta trebuie să fie exact cea din fișierul de culori al sistemului de design ([../03-design.md](../03-design.md)): fundal `#141b24`, suprafață `#202a35`, text `#f2f5fa`, text secundar `#a4b3c5`, contur `#384758`, marcă `#00b8eb`; un test compară fiecare valoare cu fișierul de culori.

Răspunsurile acestui tip:

| Situație | Stare HTTP | Titlu (h1) | Paragraf | Antete speciale |
|---|---|---|---|---|
| Prea multe parole greșite (`POST /parola/intra`) | 429 | „Prea multe încercări” | „Încearcă din nou peste zece minute.” | `Retry-After: 600` |
| Cod QR expirat, stricat sau cu semnătură greșită (`GET /intra/<jeton>`) | 403 | „Codul nu mai e valabil” | „Codul a expirat sau nu e corect. Cere organizatorului să arate ecranul cu codurile și scanează-l din nou.” | fără cookie |
| Cod din epoca veche (după „Coduri noi”) | 403 | „Codul a fost schimbat” | „Organizatorul a cerut coduri noi, iar cel vechi nu mai deschide nimic. Scanează codul de pe ecran.” | fără cookie |
| Link de post oprit, expirat sau necunoscut | 403 | „Linkul nu mai e valabil” | „Linkul a fost oprit sau a expirat. Cere șefului tău un cod nou.” | fără cookie |

Aceste patru pagini sunt mereu în română (nu citesc limba). Antetele lor: `X-Robots-Tag: noindex, nofollow` și `Cache-Control: no-store`.

Refuzurile trecerii de la platformă (`/intra/platforma`) sunt același tip de pagină, dar în limba din `scena_lang`, cu antetele de la regula POA-34 plus `Referrer-Policy: no-referrer` și `X-Content-Type-Options: nosniff`:

| Fel | Stare | Titlu RO | Paragraf RO | Titlu EN | Paragraf EN |
|---|---|---|---|---|---|
| Nevalid | 403 | „Trecerea nu este validă” | „Linkul de trecere nu are o semnătură bună sau nu este pentru Cue Drop. Intră din nou din contul platformei.” | „The hand-off is not valid” | „The hand-off link has no good signature or is not meant for Cue Drop. Enter again from the platform account.” |
| Expirat | 403 | „Trecerea a expirat” | „Linkul de trecere ține un minut. Intră din nou din contul platformei.” | „The hand-off has expired” | „A hand-off link lasts one minute. Enter again from the platform account.” |
| Folosit deja | 403 | „Trecerea a fost folosită deja” | „Un link de trecere merge o singură dată. Intră din nou din contul platformei ca să primești unul nou.” | „The hand-off was already used” | „A hand-off link works once. Enter again from the platform account to get a new one.” |
| Cont necunoscut | 403 | „Cue Drop nu cunoaște contul” | „Platforma a recunoscut contul, dar Cue Drop nu are nicio comandă pentru el. În demo, contul trebuie să fi cumpărat în magazinul stand-in.” | „Cue Drop does not know the account” | „The platform recognised the account, but Cue Drop has no order for it. In the demo, the account must have bought in the stand-in shop.” |
| Nepornit | 503 | „Trecerea nu este pornită” | „Acest server nu are cheia pentru trecerea de la platformă, deci nu primește nimic. Nu există o variantă fără semnătură.” | „The hand-off is not switched on” | „This server has no key for the hand-off from the platform, so it accepts nothing. There is no unsigned way in.” |
| Indisponibil | 503 | „Nu se poate acum” | „Cue Drop nu poate salva trecerea în acest moment. Încearcă din nou; dacă linkul nu mai merge, intră din nou din contul platformei.” | „Not possible right now” | „Cue Drop cannot save the hand-off at the moment. Try again; if the link no longer works, enter again from the platform account.” |
| Metodă greșită (GET) | 405, cu `Allow: POST` | „Trecerea se face dintr-un formular” | „Linkul de trecere nu se deschide din bara de adrese. Platforma îl trimite dintr-un formular, ca să nu rămână în istoricul browserului.” | „The hand-off is made from a form” | „A hand-off link does not open from the address bar. The platform sends it from a form, so it never stays in the browser history.” |

Răspunsurile porții (proxy-ul), care nu sunt pagini HTML:

| Situație | Stare | Corp | Tip |
|---|---|---|---|
| Rol pe o pagină care nu e a lui | 403 | „Rolul tău nu are acces la această pagină.” | text simplu, UTF-8 |
| Cerere `/api` fără sesiune, sau rol pe o rută `/api` care nu e a lui | 401 | obiect JSON cu cheia `error`: „Neautorizat. Intră mai întâi cu parola.” | JSON |
| Producție fără parolă sau fără secret bun | 503 | „Site-ul nu este configurat. Cere ajutor asistentului care l-a pus online.” | text simplu, UTF-8 |
| Pagină fără sesiune | 307 spre `/parola` (sau `/parola?inapoi=<cale>`) | fără corp | redirecționare |

Rutele `POST /parola/intra`, `GET /intra/<jeton>` când nu există secret și `/qr` (mesajul de configurare) au propriul text „Site-ul nu este configurat.” (503, text simplu) sau, pe `/qr`, mesajul din 3.3.

### 3.3 `/qr`: „Coduri pentru public”

Scop: organizatorul (sau proprietarul) arată pe proiector codurile pe care publicul le scanează cu telefonul. Titlul filei: „Coduri QR” / EN „QR codes” (+ „ · Cue Drop”). Intrarea din meniul uneltelor se numește „Coduri QR” (cheia `nav.qr`), între „Regie” și „Echipa”. Pagina este în cadrul consolei (zona „qr”, cu margini), cere organizatorul sau proprietarul și este desenată la fiecare cerere (codurile sunt semnate pentru momentul desenării).

Antet de pagină: titlu „Coduri pentru public” / EN „Codes for the audience”; subtitlu (prima frază vizibilă, restul pliat sub „Despre această pagină” / EN „About this page”): „Scanează cu telefonul. Fiecare își deschide pagina lui. Toate datele sunt de test.” / EN „Scan with a phone. Each person opens their own page. All data is test data.”

Conținutul, de sus în jos:

| # | Zonă | Conținut | Text RO | Text EN | Acțiune | data-testid / id |
|---|---|---|---|---|---|---|
| 1 | Filele de pe telefon (vizibile doar sub 768 px) | rând de legături-ancoră cu etichetă „Coduri” (aria) | „Coduri” (aria); filele: „Client”, „Artist”, „Organizator”, „Echipă”, „Posturi”, „Actul artistului” | „Codes”; „Client”, „Artist”, „Organiser”, „Team”, „Posts”, „The artist's act” | derulează la secțiune | n/a |
| 2 | Cele patru coduri pe rol | grilă: 1 coloană pe telefon, 2 coloane de la 640 px, 4 de la 1280 px, în ordinea Client, Artist, Organizator, Echipă. Fiecare card centrat: titlul rolului (h2), codul QR (SVG, fundal alb, lățime maximă 15 rem, rol „img”), o frază (subtitlu), iar la Artist o linie în plus „Act: <nume act>” | titluri: „Client”, „Artist”, „Organizator”, „Echipă”; aria codului: „Cod QR pentru <nume rol>” | „Client”, „Artist”, „Organiser”, „Team”; „QR code for <role name>”; „Act: <act name>” | n/a | id `cod-client`, `cod-artist`, `cod-organizator`, `cod-echipa` |
| 3 | Secțiunea pliabilă „Event Control pe departament” | titlu RO / EN: „Event Control pe departament” / „Event Control by department”; în dreapta numărul de linkuri active, doar dacă e mai mare ca 0; este deschisă când e ales un departament sau există linkuri active | vezi 3.3.1 | vezi 3.3.1 | n/a | id titlu `posturi` |
| 4 | Secțiunea pliabilă „Pentru cine joacă artistul” | titlu „Pentru cine joacă artistul” / „Who the artist plays for”; în dreapta numele actului ales; nota „Alege actul din cod. Ecranul se reîncarcă și codul Artist se schimbă.” / „Pick the act of the code. The screen reloads and the Artist code changes.”; filele cu actele | vezi 3.3.2 | vezi 3.3.2 | clic pe un act reîncarcă pagina cu `?act=<act>` | id titlu `alt` |
| 5 | Secțiunea pliabilă „Coduri noi” | rând liniștit cu nota și butonul | nota: „Codurile de acum nu mai deschid nimic după apăsare, deci pozele făcute ecranului nu mai merg. Cine a intrat deja rămâne intrat, până la 12 ore.”; buton „Coduri noi” | nota EN: „The current codes open nothing after the press, so pictures taken of the screen stop working. Whoever is already in stays in, for up to 12 hours.”; buton „New codes” | deschide dialogul de confirmare (3.3.3) | `qr-new` |

Cele patru carduri au aceeași mărime, iar ordinea lor este mereu Client, Artist, Organizator, Echipă. Codul Marketing nu este pe această pagină (este pe setările studioului echipei, modulul [29](29-studio-artisti.md)); codul de post are rândul 3.

Frazele de sub cele patru coduri (verbatim):

| Rol | RO | EN |
|---|---|---|
| Client | „Cumperi un bilet de test și vezi „Biletul meu” cum se schimbă.” | „You buy a test ticket and watch "My ticket" change.” |
| Artist | „Ești artistul: îți vezi programul și anunți organizatorul că întârzii sau nu mai poți ajunge.” | „You are the artist: you see your programme and tell the organiser you are late or cannot come.” |
| Organizator | „Ești organizatorul: vezi „Ce arde azi”, hotărăști și trimiți la echipă.” | „You are the organiser: you see "What burns today", decide and send it to the team.” |
| Echipă | „Ești în echipă: primești sarcinile și le marchezi ca preluate sau gata.” | „You are on the team: you get the tasks and mark them as taken or done.” |
| Post | „Ești un post al structurii: vezi Event Control numai pentru ce ține de tine.” | „You are a post of the structure: you see Event Control only for what is yours.” |
| Marketing | „Ești în echipa de marketing: faci clipuri în studio și aprobi clipurile fanilor.” | „You are on the marketing team: you make clips in the studio and approve the fans' clips.” |

#### 3.3.1 Secțiunea „Event Control pe departament”

În interior, de sus în jos:

| # | Element | Text RO | Text EN | Acțiune | data-testid |
|---|---|---|---|---|---|
| 1 | Notă | „Un cod legat de un post deschide Event Control doar pentru ce ține de postul acela. Trei sunt gata pentru prezentare.” | „A code tied to a post opens Event Control only for what belongs to that post. Three are ready for the presentation.” | n/a | n/a |
| 2 | Trei plăci cu coduri gata, pe 3 coloane de la 768 px: pentru posturile cu titlul exact „Director general”, „Crowd Safety Manager”, „Bar Operations Director” (se omit cele care nu există în structură). Placa: titlul postului (h3), numele deținătorului (dacă deținătorul este inventat, urmat de „(date de test)” / „(test data)”), codul QR (rol „img”, lățime maximă 14 rem) | aria codului: „Cod QR pentru <titlu post>” | „QR code for <post title>” | n/a | n/a |
| 3 | Formular de alegere (metodă GET, rol „search”): etichetă „Departament” / „Department”, listă de departamente sortate după cod, fiecare „<cod> · <nume>”, cu prima opțiune goală „Alege un departament” / „Pick a department”; buton fantomă „Arată posturile” / „Show the posts” | n/a | n/a | trimite `?dep=<id>` | n/a |
| 4 | Doar dacă a fost ales un departament valid: coloană stângă cu lista posturilor departamentului (listă cu aria „Posturile departamentului <nume>” / „The posts of the department <name>”, înălțime maximă 18 rem cu derulare), fiecare rând fiind legătura `/qr?dep=<id>&post=<id>` cu titlul postului (cel ales este îngroșat), urmat de „<deținător>, <locul de muncă>” | n/a | n/a | clic alege postul | n/a |
| 5 | Doar dacă e ales un post (explicit prin `post`, sau, când e ales doar departamentul, postul cu nivelul „șef departament”): placa din dreapta (16 rem lățime pe ecran lat) cu titlul postului, codul QR al postului (valabil 6 ore de la desenare), apoi formularul de linkuri: etichetă „Telefonul postului: expiră” / „The post's phone: expires”, listă cu opțiunile „La sfârșitul turei” / „At the end of the shift” (implicit, valoare „tura”), „Peste o oră” / „In one hour” (1), „Peste 4 ore” / „In 4 hours” (4), „Peste 12 ore” / „In 12 hours” (12); buton „Fă link pentru telefon” / „Make a link for the phone” | n/a | n/a | trimite acțiunea „fă link” (5.6) | formular `issue-link-form`, buton `issue-link` |
| 6 | Blocul „Linkuri de telefon active” (aria „Linkuri active” / „Active links”): titlu „Linkuri de telefon active” / „Active phone links”; fără linkuri: „Niciun link activ. Alege un post mai sus și fă unul: deschide pagina lui de pe telefon (/eu).” / „No active link. Pick a post above and make one: it opens the post's page on a phone (/eu).”; cu linkuri: grilă pe 3 coloane (de la 768 px), cel mult 12 carduri | n/a | n/a | n/a | bloc `active-links`, card `link-card` |
| 7 | Cardul unui link: titlul postului (h4), „<deținător>, <departament>”, codul QR (aria „Cod QR pentru telefonul postului <titlu>” / „QR code for the phone of the post <title>”, lățime maximă 12 rem), „Expiră la <HH:MM>” / „Expires at <HH:MM>” urmat de „ · ” și „văzut în jurul orei <HH:MM>” / „seen around <HH:MM>” sau „încă nedeschis” / „not opened yet”; buton pericol „Oprește linkul” / „Stop the link” | n/a | n/a | oprește linkul (5.6) | buton `revoke-link` |
| 8 | Sub grilă, doar dacă există linkuri oprite sau expirate: „Un link oprit sau expirat nu mai deschide nimic.” (exact unul) / „{n} linkuri oprite sau expirate nu mai deschid nimic.” | EN: „One stopped or expired link no longer opens anything.” / „{n} stopped or expired links no longer open anything.” | n/a | n/a | n/a |

Orele „<HH:MM>” sunt ora Bucureștiului, 24 de ore, două cifre pentru oră și minut. Un link este „activ” dacă nu e pe lista celor oprite și expirarea lui este în viitor. Ordinea cardurilor: cele active primele, apoi după data emiterii, cele mai noi întâi; se desenează cel mult 12 active.

#### 3.3.2 Secțiunea „Pentru cine joacă artistul”

Filele (o legătură pe act) sunt actele programului, o dată fiecare, în ordinea primei lor apariții în program, plus artistul demo al „Mesajului artistului” cu eticheta „<nume> (artistul demo)” / „<name> (the demo artist)”, de exemplu „Andru (artistul demo)”. Actul ales implicit este actul slotului mutabil din datele demo (4.9), altfel primul act. Actul din `?act=<act>` este folosit doar dacă este o valoare din listă; altfel se folosește implicitul. Cardul „Artist” de sus poartă actul ales și linia „Act: <nume>”.

#### 3.3.3 Dialogul „Coduri noi”

Butonul „Coduri noi” (variantă „distructivă”) nu trimite formularul direct: deschide un dialog cu focusul pe butonul sigur. Titlu „Faci coduri noi?” / „Make new codes?”; text „Toate codurile QR de acum, și cele tipărite sau pozate, nu mai deschid nimic. Cine a intrat deja rămâne intrat, până la 12 ore. Nu se poate anula.” / „Every current QR code, printed or photographed ones included, stops opening anything. Whoever is already in stays in, for up to 12 hours. This cannot be undone.”; butoane „Renunț” / „Cancel” (închide, focusul revine pe buton) și „Fă coduri noi” / „Make new codes” (trimite formularul). Fără JavaScript, butonul trimite formularul direct.

#### 3.3.4 Stările paginii `/qr`

| Stare | Ce se vede |
|---|---|
| Încărcare | cadrul consolei cu antetul paginii și un schelet de pagină în locul conținutului |
| Neconfigurat (fără secret al sesiunilor) | în locul conținutului, paragraful roșu „Site-ul nu e configurat, deci nu se pot face coduri.” / „The site is not configured, so no codes can be made.” |
| Gol (fără linkuri active) | blocul „Linkuri de telefon active” cu mesajul „Niciun link activ...” (3.3.1, rândul 6) |
| Telefon (sub 768 px) | filele-ancoră din rândul 1; cardurile pe o coloană; planșa de departament pe o coloană |
| Fără drept | un rol care nu e organizator primește 403 de la poartă („Rolul tău nu are acces la această pagină.”); fără sesiune: redirecționare la `/parola?inapoi=%2Fqr` |
| Departament sau post necunoscut în adresă | se tratează ca neales (nu e eroare) |

### 3.4 Pagina „Pagina nu există”

Scop: răspunsul pentru o adresă care nu corespunde nici unei pagini și pentru orice pagină apelată de o sesiune care nu are dreptul la ea (după ce poarta a lăsat-o să treacă). Spune același lucru pentru „nu există” și „nu e a ta”, ca să nu confirme că o pagină sau un departament al altcuiva există. Titlul filei: „Pagina nu există” / EN „Page not found” (+ „ · Cue Drop”).

| # | Element | Text RO | Text EN | Acțiune | data-testid |
|---|---|---|---|---|---|
| 1 | Cadru de pagină îngustă, centrat vertical, cu un card centrat | n/a | n/a | n/a | `not-found` |
| 2 | Supratitlu | „Eroare 404” | „Error 404” | n/a | n/a |
| 3 | Titlu (h1) | „Pagina nu există” | „Page not found” | n/a | n/a |
| 4 | Text (lățime maximă 34 de caractere) | „Adresa nu există sau nu e deschisă pentru rolul tău.” | „This address does not exist, or it is not open to your role.” | n/a | n/a |
| 5 | Buton-legătură: pentru un rol, duce la pagina de pornire a rolului (4.4), cu eticheta „Înapoi la pagina ta” / „Back to your page”; pentru proprietar (sau fără sesiune) duce la `/start` cu aceeași etichetă | „Înapoi la pagina ta” | „Back to your page” | navighează | `not-found-home` |

Varianta din consolă (pagini sub `/consola`): același conținut, dar în cadrul consolei (meniul rămâne) și, pentru proprietar, butonul duce la `/control` cu eticheta „Înapoi la Event Control” / „Back to Event Control”; un rol vede tot butonul spre pagina lui de pornire cu „Înapoi la pagina ta”. Există și etichetele „Înapoi la Jackpot UGC” / „Back to Jackpot UGC” pentru paginile Jackpot ([31](31-jackpot-ugc.md)). Pagina trebuie să fie a aplicației, în limba cookie-ului `scena_lang`; nu trebuie să apară textul implicit al framework-ului („This page could not be found”, un „404” gol). O adresă care nu există deloc răspunde cu starea 404; o pagină care apelează „nu există” după ce cadrul ei a fost deja trimis (verificare de sesiune în pagină) rămâne cu starea 200, iar conținutul este cel de mai sus.

Starea „fără drept” a unui departament sau a unei pagini de bani pentru un post fără drept este exact această pagină (regula POA-40). Peretele regiei are un caz separat: un organizator care îl deschide primește mesajul „Peretele cere sesiunea cu parola” / EN „The wall needs the password session” în locul peretelui (modulul [37](37-regie-scenarii.md)).

### 3.5 Rutele fără ecran

| Rută | Metodă | Ce face (detalii în secțiunea 5) |
|---|---|---|
| `/parola/intra` | POST | verifică parola și pune cookie-ul; mereu răspunde cu o redirecționare 303 (sau 429 / 503) |
| `/intra/<jeton>` | GET | verifică jetonul QR, pune cookie-ul de rol, redirecționează 303 spre pagina rolului (sau pagină scurtă 403 / text 503) |
| `/intra/platforma` | POST | verifică jetonul de trecere, pune cookie-ul de client, redirecționează 303 (sau pagină scurtă 403 / 405 / 503) |

## 4. Date

Entitățile partajate (magazia, jurnalul, posturile, departamentele, comenzile) sunt descrise în [../04-date.md](../04-date.md). Aici sunt doar ce citește și scrie poarta. Poarta în sine nu are tabele: tot ce ține de identitate stă în cookie-uri semnate, iar în magazie sunt doar patru lucruri mici (4.5).

### 4.1 Sesiunea proprietarului (cookie `scena_acces`)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| nume cookie | text fix | da | `scena_acces` | `scena_acces` |
| valoare | „<expirare>.<semnătură>” | da | expirarea ca număr întreg de secunde de la 1 ianuarie 1970 (UTC), un punct, semnătura HMAC-SHA256 în base64url fără completare, calculată peste cuvântul „sesiune”, o bară verticală și expirarea (ca text) | `1795000000.AbC...` (semnătura are 43 de caractere) |
| durată | 7 zile = 604 800 secunde | da | expirarea = ora emiterii + 604 800 | n/a |
| atribute | `httpOnly`, `sameSite=lax`, calea „/”, `maxAge` = 604 800, `secure` doar în producție | da | n/a | n/a |

### 4.2 Sesiunea de rol (cookie `scena_rol`) și afirmația de rol

Afirmația (claim) are două câmpuri:

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| role | unul din: `client`, `artist`, `organizator`, `echipa`, `post`, `marketing` | da | rolul sesiunii | `artist` |
| sub | text de 1 până la 200 de caractere din: litere latine mari și mici, cifre, liniuță jos, liniuță; „-” înseamnă „fără subiect” | da | subiectul rolului, vezi tabelul de mai jos | `trupa-nisipul-canta` |

Ce poartă `sub` la fiecare rol:

| Rol | Valoarea lui `sub` | Cum se citește |
|---|---|---|
| client | „-” (încă fără cumpărător), sau e-mailul cumpărătorului, curățat de spații la capete și cu litere mici, codificat base64url (fără completare) | decodare base64url; un client cu „-” nu deține niciun bilet |
| artist | identificatorul actului (numele actului fără diacritice, cu litere mici, grupurile de caractere care nu sunt litere sau cifre înlocuite cu o liniuță, fără liniuțe la capete), de exemplu `trupa-nisipul-canta` | un artist cu „-” nu deschide nimic |
| organizator | „-” | n/a |
| echipa | „-” | n/a |
| marketing | „-” | n/a |
| post | base64url al identificatorului postului (ex. `47a.1.1.1`, care are puncte, deci nu poate sta ca atare în jeton); dacă sesiunea a intrat printr-un link făcut pe `/qr`, textul codificat este „<id post>|<id link>” (bara verticală între ele) | primul segment după bară = postul, al doilea = linkul; un post cu „-” nu deschide nimic |

Cookie-ul: nume `scena_rol`; valoare „<rol>.<sub>.<expirare>.<semnătură>” (patru segmente separate prin punct); semnătura este HMAC-SHA256 în base64url fără completare peste cuvântul „rol”, bara verticală și primele trei segmente exact cum apar în cookie. Durată: 12 ore = 43 200 secunde de la emitere; aceleași atribute ca la 4.1, cu `maxAge` = 43 200. Cheia de semnare este secretul sesiunilor (4.7).

### 4.3 Jetonul de intrare (ce conține un cod QR)

Adresa din cod: „<adresa site-ului>/intra/<jeton>”. Jetonul are cinci segmente separate prin punct: „<rol>.<sub>.<epocă>.<expirare>.<semnătură>”.

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| rol | unul din cele 6 | da | rolul pe care îl dă codul | `organizator` |
| sub | ca la 4.2 | da | „-” dacă rolul nu are subiect | `-` |
| epocă | număr întreg | da | numărul „epocii” codurilor în momentul desenării; „Coduri noi” îl crește | `0` |
| expirare | secunde de la 1 ianuarie 1970 | da | momentul după care codul nu mai merge: la un cod desenat pe `/qr`, ora desenării + 6 ore (21 600 s); la un link de post, expirarea linkului | `1795021600` |
| semnătură | HMAC-SHA256, base64url fără completare | da | peste cuvântul „intrare”, bara verticală și primele patru segmente exact cum apar | n/a |

Prefixele „parola”, „sesiune”, „rol”, „intrare” și „platforma” (acesta din urmă la 4.6) sunt anume diferite, ca un jeton de un fel să nu poată ține loc de unul de alt fel (un jeton de intrare nu e cookie de rol și invers).

### 4.4 Rolurile și pagina de pornire (tabelul complet)

Aceasta este lista completă a identităților pe care le cunoaște aplicația: proprietarul (sesiunea parolei) și cele șase roluri. „Pornire” este locul în care aterizează omul după ce intră și unde duce butonul „Înapoi la pagina ta” (3.4) și sigla din antet.

| Identitate | Etichetă RO / EN | Cum intră | Subiect | Pagina de pornire | Poate deschide (rezumat; lista exactă la 4.8) | Cine îl face |
|---|---|---|---|---|---|---|
| Proprietar | Proprietar / Owner | parola, formularul de la `/parola` | n/a | după parolă: pagina cerută (`inapoi`) dacă există, altfel `/magazin`; dacă omul a ales, pe pagina `/start`, să vadă întâi pagina de start, atunci `/start`. Sigla duce la „/” | tot | oricine știe parola |
| client | Client / Client | codul QR „Client”; trecerea de la platformă; cumpărarea de pe `/demo/client` (care pune cumpărătorul în sesiune) | „-” sau cumpărătorul | `/demo/client` | magazin, coș, plată simulată, comenzile și biletele cumpărătorului, campanii, program, lansare, Frontrow, linkurile urmărite `/c/...` | oricine scanează |
| artist | Artist / Artist | codul QR „Artist” (poartă actul ales pe `/qr`) | actul | `/artist/<act>` | doar pagina actului lui | oricine scanează |
| organizator | Organizator / Organiser | codul QR „Organizator” | „-” | `/control` | consola, echipa, regia, QR, programul | oricine scanează |
| echipa | Echipă / Team | codul QR „Echipă” | „-” | `/echipa` | doar `/echipa` | oricine scanează |
| post | Post / Post | codul unui post, linkul de telefon al unui post, linkul unei invitații | postul (și linkul) | pagina de pornire: cu link `/eu` (telefonul postului), cu link al unui eveniment pregătit `/eu/eveniment`, fără link `/control`; aterizarea după scanare: casa departamentului, `/consola/departament/<id departament>`, când postul are un departament pornit (POA-15) | Event Control pentru partea postului, `/eu`, casa departamentului, constructor, Oameni, Acreditări, Poartă, Studio, Bucla, Jackpot, bani | cine are codul sau linkul |
| marketing | Marketing / Marketing | codul QR „Marketing” de pe setările studioului echipei | „-” | `/consola/studio/fani` | `/consola/studio`, `/api/studio` | cine are codul |

Pentru post există două lucruri diferite: pagina de pornire (sigla din antet, „Înapoi la pagina ta”), din POA-14, și locul unde aterizează omul imediat după scanare, din POA-15. Pentru toate celelalte roluri cele două sunt același loc.

### 4.5 Ce se păstrează în magazie

| Cheie sau colecție | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| contorul `qr_epoch` (în colecția de contoare) | număr întreg, lipsa înseamnă 0 | nu | epoca curentă a codurilor; „Coduri noi” îl crește cu 1; jetoanele de intrare cu altă epocă sunt refuzate | `0`, apoi `1` |
| contorul `demo_clients` (în colecția de contoare) | număr întreg, lipsa înseamnă 0 | nu | câți cumpărători sintetici s-au făcut; următorul cumpărător este cel cu numărul acesta plus 1 | `0` |
| colecția `handoff_seen` | un rând pe jeton de trecere folosit | nu | rândul: `id` (emitentul, două puncte, `jti`), `exp` (expirarea jetonului, secunde), `seen_at` (momentul folosirii, text ISO); nu poartă nimic despre client; rândurile al căror jeton nu ar mai putea trece oricum se șterg | `demo-platform:aaaa...`, `1800000060`, `2027-...Z` |
| lista de linkuri de post `links` și lista de oprite `revoked` (în starea „teren”, a se vedea [14](14-acreditari-poarta-teren.md)) | liste | nu | linkurile făcute pe `/qr` și identificatorii celor oprite | vezi tabelul de mai jos |

Un link de post:

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| id | text „link-” urmat de un număr din contorul comun al stării „teren” (cu cel puțin patru cifre); pentru un eveniment pregătit are în față identificatorul evenimentului, de exemplu `ev1-link-0004` | da | identificatorul linkului | `link-0004` |
| post_id | text | da | postul pentru care a fost făcut | `47a.1.1.1` |
| issued_at | moment ISO | da | când a fost făcut | `2027-07-08T10:00:00.000Z` |
| expires_at | moment ISO | da | când nu mai merge | `2027-07-08T15:00:00.000Z` |
| issued_by | text | da | cine l-a făcut; de pe `/qr` mereu `organizator:demo` | `organizator:demo` |
| last_seen_at | moment ISO sau gol | da | ultima dată când pagina `/eu` a fost deschisă prin link (scrisă de modulul 14; aici doar se citește) | `null` |

Citite (nu scrise) de poartă: posturile și departamentele (pentru casa postului și pentru lista de pe `/qr`), invitațiile din Oameni (pentru „activ” la prima intrare), comenzile (pentru a găsi cumpărătorul unui `customer_ref`), produsul biletului de o zi (pentru cumpărătorul sintetic). Toate din [04-date.md](../04-date.md).

### 4.6 Jetonul de trecere de la platformă

Forma: „<emitent>.<conținut>.<semnătură>” (trei segmente, punct între ele). Emitentul apare în clar și alege cheia. Conținutul este un obiect JSON, codificat base64url fără completare, cu exact aceste șapte câmpuri (nici mai multe, nici mai puține):

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| v | număr întreg | da | versiunea; trebuie să fie exact 1 | `1` |
| iss | text | da | emitentul; trebuie să fie același cu cel din fața jetonului | `demo-platform` |
| aud | text | da | publicul; trebuie să fie exact `scena` (litere mici) | `scena` |
| sub | text | da | clientul ca `customer_ref`: un șir de 32 până la 64 de cifre hexazecimale cu litere mici, o amprentă opacă făcută de platformă, niciodată e-mail sau nume | 64 de cifre hex |
| iat | număr întreg | da | când a fost făcut, secunde | `1800000000` |
| exp | număr întreg | da | când expiră, secunde; `exp` minus `iat` trebuie să fie între 1 și 60 | `1800000060` |
| jti | text de 16 până la 64 de caractere din litere, cifre, liniuță jos, liniuță | da | o valoare pe jeton; folosită ca să nu meargă de două ori | `aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa` |

Semnătura: HMAC-SHA256 în base64url fără completare, cu cheia emitentului, peste cuvântul „platforma”, bara verticală, emitentul, un punct și conținutul exact cum e în jeton. Emitentul are 2 până la 32 de caractere: începe cu o literă mică sau o cifră, apoi litere mici, cifre sau liniuțe. Cheile emitenților vin din `SCENA_ISSUER_KEYS` (4.7); cheia nu este cheia sesiunilor.

`customer_ref` al magazinului stand-in: amprenta SHA-256 (hexazecimală, 64 de caractere, litere mici) a textului „scena-stand-in|” urmat de e-mailul cumpărătorului curățat de spații la capete și cu litere mici. Este făcută și citită de modulul [24](24-magazin-cos-plata.md); aici contează doar forma.

### 4.7 Variabile de mediu (doar numele; valorile nu se scriu nicăieri)

| Nume | Ce face | Obligatorie? |
|---|---|---|
| `SCENA_PASSWORD` | parola site-ului, pe tot site-ul și pe toate rutele `/api`; se curăță de spații la capete | da în producție; fără ea, în producție, site-ul răspunde 503; în dezvoltare, fără ea, poarta este oprită |
| `SCENA_SESSION_SECRET` | cheia cu care se semnează cookie-urile, jetoanele de intrare și (derivat) biletele de coadă; cel puțin 16 caractere, aleatoare; se curăță de spații la capete | da în producție (cel puțin 16); în dezvoltare, dacă lipsește dar există parola, se derivă din parolă |
| `NODE_ENV` | nu se setează de mână; „production” aprinde regulile stricte | n/a |
| `SCENA_ISSUER_KEYS` | emitenții care pot face trecerea de la platformă: un obiect JSON cu numele emitentului la cheia lui (cel puțin 32 de caractere) | da în producție, doar pentru trecerea de la platformă |
| `CRON_SECRET`, `SCENA_INGEST_KEYS`, `SCENA_BRIDGE_KEY` | secretele rutelor de mașini scutite de parolă (regula POA-04); le citesc rutele lor, nu poarta | nu pentru poartă |

### 4.8 Matricea de acces pe căi (exactă)

O cale „se află sub” un prefix dacă este chiar prefixul sau începe cu prefixul urmat de „/”. Exemplu: `/cos` deschide `/cos` și `/cos/x`, dar nu `/costum`. Calea se normalizează înainte (regula POA-05).

**Căi deschise oricărui rol (pe lângă cele proprii):** exact `/api/graphql` (fiecare operație se verifică apoi, secțiunea 5.8); tot ce se află sub `/api/regie`, `/api/qm`, `/api/brief`, `/api/raport`, `/api/jackpot`, `/api/mesaj-artist` (fiecare rută își verifică apoi rolul și poate răspunde 403); orice cale care începe cu `/brand/` (sigla și imaginile magazinului); orice cale care începe cu `/studio/` (cele trei imagini abstracte ale unei scanări de studio).

**Căi proprii, pe rol:**

| Rol | Prefixe (cu „sub”) și căi exacte |
|---|---|
| client | `/c`, `/demo/client`, `/magazin`, `/cos`, `/plata-simulata`, `/comanda`, `/bilet`, `/campanii`, `/program`, `/lansare`, `/frontrow`, `/api/studio` |
| artist | numai `/artist/<sub>` (subiectul din sesiune) și tot ce se află sub el; un `sub` „-” nu deschide nimic; `/artist/<sub>-extra` și `/artist/alt-act` sunt refuzate |
| organizator | `/c`, `/control`, `/consola`, `/echipa`, `/regie`, `/qr`, `/program`, `/api/studio` |
| echipa | `/echipa` |
| marketing | `/consola/studio`, `/api/studio` |
| post (cu `sub` diferit de „-”) | sub `/control`; sub `/eu`; exact `/consola/structura/constructor`; exact `/consola/oameni`; `/consola/oameni/<un singur segment>`; `/consola/contracte/<un singur segment>`; exact `/consola/acreditari`; exact `/consola/poarta`; `/consola/departament/<un singur segment>`; exact `/consola/studio`; exact `/consola/studio/fani`; sub `/api/studio/creatie`; sub `/api/studio/blob`; exact `/consola/bucla`; exact `/consola/studio/jackpot`; exact `/consola/studio/jackpot/montaj`; `/consola/studio/jackpot/clip/<un singur segment>`; sub `/consola/venituri`, `/consola/parteneri`, `/consola/raport`, `/consola/export` |

„Un singur segment” înseamnă un text nevid, fără „/” în el. Orice alt prefix este refuzat. Proprietarul nu trece prin această matrice: trece peste tot.

Casele rolurilor trebuie să fie deschise rolului însuși (este o verificare de test, vezi 7.19).

### 4.9 Datele demo exacte

Acestea sunt valorile de care depind testele modulului.

**Ceasuri și secrete de test.** Testele folosesc: o dată fixă pentru porți, 26 noiembrie 2026, ora 12:00 UTC (în secunde: 1 795 694 400); un secret al sesiunilor de test de cel puțin 16 caractere (același în toate testele unui fișier, altul pentru „altă cheie”); o parolă de test inventată (nu parola reală); o cheie de emitent de test de cel puțin 32 de caractere (și una „străină”); ora 1 800 000 000 (în secunde) ca moment al jetoanelor de trecere. Valorile concrete le alegi tu; nu folosi niciodată parola sau secretele reale.

**Programul demo și actele.** Cele 9 sloturi ale programului demo (4 scene, 3 zile) dau 9 acte; identificatorul lor este numele fără diacritice, cu litere mici și liniuțe:

| Act | Identificator (sub) | Slot |
|---|---|---|
| Formația Ceasul Verde | `formatia-ceasul-verde` | 7 iulie 2027, 19:00 |
| Duo Umbrela Roșie | `duo-umbrela-rosie` | 7 iulie 2027, 20:00 |
| Orchestra Pietrelor Vii | `orchestra-pietrelor-vii` | 7 iulie 2027, 21:00 |
| Colectivul Dealul cu Ceață | `colectivul-dealul-cu-ceata` | 8 iulie 2027, 19:00 |
| Valurile de Hârtie | `valurile-de-hartie` | 8 iulie 2027, 20:30 |
| Trupa Nisipul Cântă | `trupa-nisipul-canta` | 8 iulie 2027, 21:30 (slotul mutabil; actul ales implicit pe `/qr`) |
| Fanfara Lunii Plate | `fanfara-lunii-plate` | 9 iulie 2027, 19:30 |
| Selectorul Pătrățel | `selectorul-patratel` | 9 iulie 2027, 21:00 |
| Cvartetul Vulpea Albastră | `cvartetul-vulpea-albastra` | 9 iulie 2027, 22:00 |

Pe lângă ele, `/qr` arată artistul demo al „Mesajului artistului”: identificator `andru`, nume „Andru”, eticheta „Andru (artistul demo)” în română și „Andru (the demo artist)” în engleză. Programul este modulul [19](19-logistica-program.md).

**Afirmații folosite în teste și în scenariile de browser:**

| Nume | Rol | sub |
|---|---|---|
| client fără cumpărător | client | „-” |
| client cu cumpărător | client | base64url al `matrice@example.test` (sau al altui e-mail de test) |
| artist | artist | `trupa-nisipul-canta` (unitar), `duo-umbrela-rosie` (browser) |
| organizator | organizator | „-” |
| echipă | echipa | „-” |
| post | post | base64url al identificatorului unui post, de exemplu al textului „DG” (identificatorul nu trebuie să existe pentru testele de cale) sau al lui „F2” (un post real din structura demo, pentru scenariul „nu există”) |
| post cu link | post | base64url al textului „<id post>|<id link>”, de exemplu cu postul `23a.1.1.1` și linkul `link-1` |
| marketing | marketing | „-” |

**Căi de probă pe rol** (din testele de matrice; „da” = trece de poartă, „nu” = 403 pe pagini, 401 pe `/api`):

| Rol | Da | Nu |
|---|---|---|
| client | `/magazin`, `/cos`, `/plata-simulata`, `/bilet/ABC123`, `/demo/client`, `/campanii/campaign%3Abeach-please-2027-clipuri`, `/program`, `/lansare`, `/c/abcdef`, `/api/graphql`, `/brand/logo.svg`, `/comanda/SCN-000001` | `/consola`, `/consola/oameni`, `/consola/integrare`, `/control`, `/echipa`, `/regie`, `/qr`, `/artist/duo-umbrela-rosie`, `/eu`, `/start`, `/`, `/bilete` |
| artist (duo-umbrela-rosie) | `/artist/duo-umbrela-rosie`, `/artist/duo-umbrela-rosie/orice`, `/api/graphql`, `/studio/scan-demo-1.svg` | `/artist/alt-act`, `/artist`, `/magazin`, `/consola/studio`, `/control`, `/echipa`, `/qr`, `/eu`, `/artist/duo-umbrela-rosie-extra` |
| echipă | `/echipa`, `/echipa/orice`, `/api/graphql`, `/api/qm/ask` | `/control`, `/consola`, `/magazin`, `/artist/duo-umbrela-rosie`, `/qr`, `/regie`, `/eu` |
| organizator | `/control`, `/consola/oameni`, `/consola/juridic`, `/consola/integrare`, `/echipa`, `/regie`, `/qr`, `/program`, `/c/abcdef`, `/api/graphql`, `/api/regie/emitator`, `/consola/incident/abc` | `/magazin`, `/cos`, `/bilet/ABC123`, `/artist/duo-umbrela-rosie`, `/demo/client`, `/eu`, `/campanii/x`, `/`, `/bilete` |
| post (Director general) | `/control`, `/eu`, `/eu/acreditare`, `/consola/structura/constructor`, `/consola/oameni`, `/consola/acreditari`, `/consola/poarta`, `/consola/departament/dep-01`, `/consola/studio`, `/consola/studio/jackpot`, `/consola/studio/jackpot/montaj`, `/consola/studio/jackpot/clip/clip-0001`, `/consola/bucla`, `/consola/venituri`, `/api/graphql`, `/api/jackpot/captions`, `/consola/oameni/64a.3.1.1`, `/consola/contracte/ctr-033` | `/magazin`, `/cos`, `/consola`, `/consola/juridic`, `/consola/integrare`, `/consola/lansare`, `/consola/evenimente`, `/consola/departament/dep-01/x`, `/consola/structura`, `/regie`, `/qr`, `/artist/duo-umbrela-rosie`, `/echipa`, `/start`, `/consola/oameni/64a.3/altceva`, `/consola/contracte`, `/consola/salarizare`, `/consola/creierul` |

Căi cu puncte (toate refuzate unui client): `/magazin/%2e%2e/consola`, `/magazin/%2E%2E/control`, `/magazin/..%2fconsola`, `/consola/../bilet/x`.

**Cele trei posturi gata pe `/qr`:** posturile cu titlul exact „Director general”, „Crowd Safety Manager” și „Bar Operations Director” din structura demo ([06](06-structura-decizii.md)); dacă există mai multe cu același titlu, cel de la locul de muncă „central”, altfel primul găsit.

**Cumpărătorii sintetici.** Prenume (20, în ordine): Andrei, Maria, Ioan, Elena, Mihai, Ana, Vlad, Sorina, Radu, Teodora, Cezar, Irina, Bogdan, Laura, Sergiu, Daria, Tudor, Raisa, Matei, Ilinca. Nume de familie (14, în ordine): Popa, Ionescu, Georgescu, Stan, Dumitru, Rusu, Munteanu, Matei, Serban, Lungu, Preda, Avram, Pavel, Toma. Cumpărătorul cu numărul n (n începe de la 1): prenumele cu indicele „(n minus 1) modulo 20”, numele de familie cu indicele „(partea întreagă din (n minus 1) împărțit la 20, plus n minus 1) modulo 14” (indici de la 0); e-mailul este „<prenume fără diacritice, litere mici>.<nume fără diacritice, litere mici>.<n>@example.test”.

| n | Nume | E-mail |
|---|---|---|
| 1 | Andrei Popa | `andrei.popa.1@example.test` |
| 2 | Maria Ionescu | `maria.ionescu.2@example.test` |
| 3 | Ioan Georgescu | `ioan.georgescu.3@example.test` |
| 21 | Andrei Matei | `andrei.matei.21@example.test` |
| 41 | Andrei Popa | `andrei.popa.41@example.test` |

**Biletul de o zi.** Produsul biletului de o zi are identificatorul de produs `PROGRAM_TEST_BILET_ZI_0708`, valabil pe 8 iulie 2027 (data de început a dreptului de acces `2027-07-08`); vine din datele demo ale programului ([19](19-logistica-program.md)); modulul 01 doar îl cumpără.

**Moment de test pentru linkuri.** Pentru testele linkurilor de post: un moment „acum” fix, un link care expiră la „acum + 1 oră”, un moment „în interior” la „acum + 30 de minute” și unul „după” la „acum + 61 de minute”.

### 4.10 Forma înregistrărilor scrise

Evenimente de jurnal (câmpurile comune ale oricărui eveniment de jurnal: `type`, `actor`, `subject`, `data`, `synthetic`, momentul; vezi [../04-date.md](../04-date.md)):

| type | actor | subject | data | synthetic | Când |
|---|---|---|---|---|---|
| `qr.rotated` | `organizator:demo` (mereu acest text, chiar dacă apasă proprietarul) | `qr` | `epoch` = noua epocă | da | la „Coduri noi” |
| `teren.link_issued` | gol | `link:<id link>` | `link_id`, `post_id`, `by` (`organizator:demo`) | da | la „Fă link pentru telefon” |
| `teren.link_revoked` | gol | `link:<id link>` | `link_id`, `post_id`, `by` (`organizator:demo`) | da | la „Oprește linkul” |
| `oameni.invitation_accepted` | gol | `person:<id persoană>` | `person_id`, `invitation_id`, `link_id` | da | la prima intrare printr-un link de invitație (scris de modulul 12) |

Trecerea de la platformă nu scrie în jurnalul de evenimente. Scrie doar un rând de avertizare în jurnalul serverului, pentru fiecare refuz: un obiect cu două chei, `evt` = „handoff” și `refused` = un singur cuvânt-motiv (de exemplu `bad_signature`, `expired`, `used`, `unknown`, `not_configured`, `media_type`, `too_large`, `get`, `store`). Rândul nu trebuie să conțină niciodată jetonul, `customer_ref`, e-mailul, cheia emitentului sau secretul sesiunilor.

## 5. Reguli

### 5.1 Reguli numerotate

**POA-01.** **Două feluri de identitate.** Aplicația cunoaște proprietarul (cookie-ul `scena_acces`, 4.1) și cele șase roluri (cookie-ul `scena_rol`, 4.2). Pot exista amândouă în același browser; când amândouă sunt bune, proprietarul are prioritate, în poartă și în acțiuni. Un rol nu devine niciodată proprietar și nu poate face ceva rezervat proprietarului.

**POA-02.** **Cele trei moduri ale porții.** Parola și secretul se citesc din mediu și se curăță de spații la capete. În producție (`NODE_ENV` = „production”): poarta este „pornită” numai dacă parola este nevidă și secretul are cel puțin 16 caractere; altfel este „stricată” și tot site-ul răspunde 503 (regula POA-03). În orice alt mediu (dezvoltare, test, nesetat): fără parolă poarta este „oprită” (oricine intră și este proprietar); cu parolă este „pornită”, cu secretul din mediu dacă există (orice lungime), altfel cu un secret derivat din parolă (potrivit doar pentru un laptop). Secretul pentru rolurile fără parolă, când poarta este oprită, este o valoare fixă de dezvoltare; când poarta este stricată nu există secret și nu se poate semna nimic.

**POA-03.** **Ordinea deciziei porții.** Pentru fiecare cerere (în afară de fișierele statice ale framework-ului, imaginile optimizate și `/favicon.ico`, care nu trec prin poartă): (1) poarta stricată: 503 pentru tot, inclusiv `/parola`, cron, ingest, `/intra/...`, chiar și cu un cookie bun dintr-o configurare veche; (2) poarta oprită sau calea scutită (POA-04): se permite; (3) cookie-ul parolei bun: se permite pe orice cale; (4) cookie de rol bun: dacă rolul are calea (POA-05, 4.8) se permite, altfel 401 pe rutele `/api` și 403 pe pagini, nu redirecționare; (5) altfel: 401 pe `/api`, iar pe pagini redirecționare la `/parola`. Un cookie de rol expirat, stricat sau semnat cu altă cheie se tratează ca și cum nu ar exista (pasul 5). La „se permite”, cererea merge mai departe cu un antet de cerere în plus, `x-scena-path`, care conține calea cerută, ca cadrele care înconjoară o pagină fără să știe care este să poată afla calea.

**POA-04.** **Căile scutite de cookie.** Exact acestea: `/parola` și tot ce se află sub el; orice cale care începe cu `/_next/`; `/favicon.ico`; `/api/cron` și tot ce se află sub el (secretul `CRON_SECRET`, trimis ca „Authorization: Bearer <secret>”: fără secret configurat ruta răspunde 503 și nu face nimic, cu secret greșit sau antet greșit 401); `/api/ingest` și tot ce se află sub el (cheia fiecărui producător de evenimente: fără cheie 401, fără chei configurate 503; [22](22-integrare-ingestie.md)); orice cale care începe cu `/intra/` (jetonul din ea este acreditarea); și cele două rute ale punții „Mesajul artistului”: exact `/api/punte/mesaj`, sau `/api/punte/mesaj/<un singur segment format numai din litere, cifre și liniuțe>`, nimic altceva (nici „/” la final, nici „..”, nici „%2e%2e”, nici punct și virgulă, nici un segment în plus); ele cer cheia `SCENA_BRIDGE_KEY` (cel puțin 16 caractere; lipsă sau scurtă: rutele răspund 404; [35](35-mesaj-artist.md)). Nu sunt scutite: `/parolaX`, `/api/cronx`, `/api/ingestx`, `/api/ingest-x/events`, `/api/punte`, `/api/punte/altceva`, `/intra` (fără bară și fără jeton).

**POA-05.** **Normalizarea căii pentru roluri.** Pentru verificarea căilor unui rol, calea se decodează o dată (decodare de adresă), apoi se taie „/” de la final (calea goală devine „/”). Dacă decodarea eșuează, calea este refuzată. Orice segment egal cu „.” sau „..” și orice caracter nul fac calea refuzată (nu se rezolvă „..” spre altă cale: se refuză). Verificarea are loc pe forma decodată, deci „%2e%2e” și „..%2f” sunt refuzate.

**POA-06.** **Răspunsurile porții.** Textele și stările sunt cele din 3.2. Redirecționarea către `/parola` este temporară (307). Dacă pagina cerută nu este „/”, redirecționarea poartă calea cerută, cu parametrii ei de adresă, codificată în parametrul `inapoi`; pentru „/” redirecționarea este simplu `/parola`. Redirecționările și răspunsurile 401, 403, 503 ale porții poartă antetele din POA-34.

**POA-07.** **Cookie-ul parolei.** Valoarea este „<expirare>.<semnătură>” (4.1). Este bun doar dacă: există; are un punct care nu este primul caracter (se desparte la primul punct); expirarea este număr întreg sigur; semnătura recalculată pentru acea expirare este egală cu cea primită (comparare pe toată lungimea, fără oprire la prima diferență); și expirarea este strict mai mare decât momentul de acum. Semnătura se verifică întâi și complet, ca un cookie expirat dar autentic și unul fals să urmeze același drum.

**POA-08.** **Compararea parolei.** Parola dată și parola așteptată se transformă fiecare printr-o semnătură cu secretul sesiunilor (peste cuvântul „parola”, bara verticală și textul), iar rezultatele se compară pe toată lungimea, fără oprire la prima diferență, deci timpul nu depinde nici de lungimea parolei, nici de unde diferă. Serverul ia din câmp cel mult primele 200 de caractere. O parolă goală sau de 5 000 de caractere este refuzată la fel ca una greșită.

**POA-09.** **Cookie-ul de rol.** Valoarea are exact patru segmente (4.2). Este bun doar dacă rolul este unul din cele șase, `sub` respectă forma din 4.2, expirarea este întreg sigur, semnătura se potrivește (cu cuvântul „rol”, nu „intrare”) și expirarea este strict în viitor. Rezultatul este afirmația (rol, `sub`).

**POA-10.** **Jetonul de intrare.** Este bun doar dacă are exact cinci segmente, rolul este valid, `sub` este valid, epoca și expirarea sunt întregi sigure, semnătura se potrivește (cu cuvântul „intrare”) și expirarea este strict în viitor. Epoca din jeton este cea cu care a fost semnat; ruta o compară apoi cu epoca de acum (POA-16). Un jeton cu un caracter adăugat la sfârșit, cu rolul schimbat, cu actul schimbat, cu epoca schimbată de mână sau cu viața prelungită este refuzat.

**POA-11.** **Separarea semnăturilor.** Cele cinci feluri de semnătură au prefixe diferite („parola”, „sesiune”, „rol”, „intrare”, „platforma”). Un jeton de intrare nu poate fi folosit ca cookie de rol, iar un cookie de rol nu poate fi folosit ca jeton de intrare. Cheia de trecere a unui emitent nu este cheia sesiunilor: un emitent poate semna o trecere și nimic altceva.

**POA-12.** **Expirarea este strictă.** O valoare care expiră „chiar acum” (expirare egală cu momentul verificării) este expirată. Aceasta se aplică la cookie-ul parolei, cookie-ul de rol, jetonul de intrare și (cu regula POA-31) jetonul de trecere.

**POA-13.** **Subiectul pe rol.** Un client ține în sesiune cumpărătorul lui (e-mailul curățat și cu litere mici, codificat), un artist ține actul, un post ține postul (și linkul). Un client fără cumpărător („-”) nu deține niciun bilet și nu poate alege, întreba sau citi nimic care ține de un bilet. Valorile concrete sunt la 4.2.

**POA-14.** **Pagina de pornire a fiecărui rol** este cea din tabelul 4.4: client `/demo/client`; artist `/artist/<act>`; organizator `/control`; echipă `/echipa`; marketing `/consola/studio/fani`; post: cu link al unui eveniment pregătit (identificator de link de forma „ev<număr>-link-<număr>”) `/eu/eveniment`, cu orice alt link `/eu`, fără link `/control`. Aceeași pagină este ținta siglei din antet și a butonului „Înapoi la pagina ta”.

**POA-15.** **Unde aterizează un post după scanare.** Un post care intră printr-un link de pe `/qr`, printr-o invitație din Oameni sau printr-un cod vechi de post aterizează pe casa departamentului lui, `/consola/departament/<id departament, codificat pentru adresă>`, oricare ar fi nivelul lui (șef, șef de echipă, post de teren). Pentru invitatul unui eveniment pregătit, postul și departamentul se citesc în structura acelui eveniment. Dacă postul nu are departament (directorii direcțiilor), dacă nu e în magazie, dacă departamentul este oprit, sau dacă evenimentul linkului nu mai există, aterizarea este pagina de pornire din POA-14. Celelalte roluri aterizează pe pagina lor de pornire.

**POA-16.** **Epoca codurilor și „Coduri noi”.** Contorul `qr_epoch` începe de la 0 (lipsa înseamnă 0). Fiecare cod desenat poartă epoca de la desenare. „Coduri noi” crește epoca cu 1 și scrie un eveniment de jurnal (4.10). De atunci orice jeton cu altă epocă este refuzat cu pagina „Codul a fost schimbat” (403, fără cookie), inclusiv fotografiile de pe ecran; un cod desenat după apăsare funcționează. Cine a intrat deja rămâne intrat până la 12 ore. Linkurile de post rămân pe listă; codurile lor se redesenează cu epoca nouă la fiecare deschidere a paginii `/qr`.

**POA-17.** **Linkurile de post.** Un link are o expirare de cel puțin un minut în viitor și cel mult 48 de ore de acum; altfel se refuză cu „Expirarea trebuie să fie peste cel puțin un minut.” sau „Un link ține cel mult 48 de ore.”; un post inexistent se refuză cu „Postul nu există.”. Din meniul de pe `/qr`: „La sfârșitul turei” (implicit), 1, 4 sau 12 ore; o valoare numerică în afara intervalului (0, 48] sau neînțeleasă cade pe sfârșitul turei. Sfârșitul turei este următoarea oră de sfârșit a turei postului, citită în ora UTC: tura A la 15:00, B la 23:00, C la 07:00, oricare alta (birou) la 18:00; dacă momentul este la mai puțin de 30 de minute, se trece la ziua următoare; cel mult 14 ore de acum. Lista ține cel mult 200 de linkuri pentru evenimentul demo (1 000 pentru un eveniment pregătit); la fiecare link nou se scot linkurile expirate de mai bine de o zi, iar din cele rămase se păstrează cele mai noi 200 (respectiv 1 000) dinaintea celui nou; invitațiile din Oameni sunt refuzate de modulul 12 când lista este plină, ca să nu cadă un link viu. Oprirea unui link îl pune pe lista celor oprite (o singură dată) și scrie jurnal; un link necunoscut dă „Linkul nu există.”. Un link este „viu” numai dacă este pe listă, nu este oprit, expirarea lui este în viitor și postul din sesiune este postul linkului.

**POA-18.** **Un link oprit sau expirat taie sesiunea la următoarea cerere de pagină sau operație**, nu la poartă: poarta verifică doar căile, în timp ce paginile (verificarea de vizualizare), acțiunile de server, operațiile GraphQL ale postului și domeniul „Event Control” cer ca linkul să fie viu. O sesiune de post făcută dintr-un cod care nu a trecut printr-un link (cod vechi de post) nu are link de verificat și rămâne bună până expiră cookie-ul.

**POA-19.** **Limita de încercări la parolă.** Cel mult 5 parole greșite în ultimele 10 minute pe adresă; a șasea cerere, chiar cu parola bună, primește 429 (3.2). O intrare reușită șterge greșelile adresei. Detalii în 5.9.

**POA-20.** **Cheia unei limite pe sesiune.** Limitele care numără pe sesiune (întrebările către model, turele QM) folosesc: pentru proprietar „owner:<etichetă>”, pentru un rol „<rol>:<sub>:<etichetă>”, unde eticheta este primele 16 caractere hexazecimale ale amprentei SHA-256 a valorii cookie-ului (nu se păstrează nicăieri și nu se poate reconstitui), iar fără cookie (dezvoltare fără poartă) „nocookie”; fără sesiune cheia este „anonim”. Doi oameni cu aceeași parolă, sau două scanări ale aceluiași cod, nu mai împart un singur plafon.

**POA-21.** **Antetul după rol.** Fiecare rol primește în antet numai legături pe care poarta lui le deschide: sigla duce la pagina de pornire a rolului (proprietarul și vizitatorul fără sesiune: „/”); „Start” (`/start`) doar proprietarul; legătura spre consolă (`/control`) doar proprietarul și organizatorul; „Contul meu”: proprietarul `/bilete`, clientul cel mai nou bilet al cumpărătorului (`/bilet/<cod>`) sau `/demo/client` cât nu are bilet, ceilalți niciuna. Un test verifică fiecare adresă din antet față de lista de căi a rolului. Modulul [03](03-cadru-limba-tur.md) desenează antetul.

**POA-22.** **Rutele comune oricărui rol** (4.8): `/api/graphql` și rutele de date ale lui QM, brief, raport, jackpot, regie, mesajul artistului, plus `/brand/` și `/studio/`. Poarta le lasă să treacă; fiecare le verifică apoi singură rolul.

**POA-23.** **Fiecare pagină cu datele unei persoane sau ale unui rol își verifică singură sesiunea** (5.7): la început cheamă verificarea de vizualizare și, dacă ea nu trece, răspunde cu pagina „nu există” (POA-40). Matricea căilor este primul strat; verificarea paginii este al doilea.

**POA-24.** **Fiecare acțiune de server își verifică sesiunea** înainte să scrie (5.7), cu aceeași regulă ca pagina ei.

**POA-25.** **Fără poartă, tot ce e „proprietar”.** Cu poarta oprită (dezvoltare fără parolă) orice cerere este proprietarul: paginile, acțiunile și operațiile GraphQL.

**POA-26.** **GraphQL se verifică pe operație.** Proprietarul poate rula orice. Un rol poate rula numai operațiile jobului lui (5.8); un document care nu se poate citi este refuzat pentru un rol (403, „Cererea nu poate fi citită.”); fără sesiune 401 („Neautorizat.”).

**POA-27.** **O operație nu se poate ascunde.** Verificarea citește câmpurile de rădăcină ale fiecărei operații din document, cu argumentele (variabilele completate), inclusiv când sunt scrise cu alias, în fragment, în fragment inline sau într-o operație cu nume. O operație interzisă ascunsă în alias sau fragment este refuzată; câmpul `__typename` este mereu permis.

**POA-28.** **Întoarcerea sigură după parolă.** O cale de întoarcere este bună numai dacă începe cu „/”, nu începe cu „//”, nu conține „\”, nu începe cu `/parola` (nici `/parola/intra`) și nu conține caractere de control (cod sub 32). Altfel este înlocuită cu „/”. Adrese întregi (`https://evil.example`), adrese fără bară la început („consola”), valoarea goală sau lipsă dau „/”. Ținta este oricum un traseu pe acest site: nu se acceptă niciodată o adresă întreagă.

**POA-29.** **Unde ajunge proprietarul după parolă.** Dacă `inapoi` este altceva decât „/”, la acea cale. Altfel, la `/start` dacă browserul are cookie-ul `scena_start` cu valoarea „start” (pus de pagina de start când omul alege să o vadă prima; [04](04-start-reset.md)), altfel la `/magazin` (ușa din față a prezentării: magazinul de bilete).

**POA-30.** **Trecerea de la platformă: o singură formă de intrare.** Numai `POST /intra/platforma`, cu un formular obișnuit (tip de conținut „application/x-www-form-urlencoded”), câmpul `jeton` (jetonul din 4.6) și, opțional, `inapoi` (calea unde să aterizeze). Jetonul nu se ia niciodată dintr-o adresă. Fără cheia emitentului sau fără secretul sesiunilor ruta nu primește nimic: nu există o cale fără semnătură.

**POA-31.** **Verificarea jetonului de trecere, în ordine.** (1) nicio cheie de emitent configurată: „nepornit”; (2) jeton lipsă, gol sau mai lung de 1 024 de caractere: „nevalid”; (3) nu are exact trei segmente, sau emitentul, conținutul ori semnătura nu au forma permisă (emitent: 2 până la 32 de caractere, literă mică sau cifră la început, apoi litere mici, cifre, liniuță; conținut și semnătură: 1 până la 700 de caractere din alfabetul base64url): „nevalid”; (4) semnătura se calculează mereu, cu cheia emitentului sau, dacă emitentul nu e cunoscut, cu o cheie falsă (aceeași muncă, ca timpul să nu spună ce emitenți există), în timp constant, înaintea citirii conținutului; emitent necunoscut sau semnătură greșită: „nevalid”; (5) conținutul decodat nu este JSON: „nevalid”; nu este obiect, nu are exact cele șapte câmpuri din 4.6: „nevalid”; `v` diferit de 1: „nevalid”; `aud` diferit de `scena`: „nevalid”; `iss` diferit de emitentul din fața jetonului: „nevalid”; `sub` fără forma din 4.6 sau `jti` fără forma din 4.6: „nevalid”; `iat` sau `exp` neîntregi: „nevalid”; (6) `exp` mai mic sau egal cu `iat`, sau `exp` minus `iat` peste 60: „nevalid”; (7) `iat` mai mare ca „acum + 5 secunde”: „nevalid”; (8) `exp` mai mic sau egal cu „acum”: „expirat”. Un jeton cu `exp` = `iat` + 60 este bun în secundele de la `iat` minus 5 până la `exp` minus 1 inclusiv. Un emitent care semnează un jeton de zece minute este refuzat: durata o hotărăște aplicația, nu emitentul. Din fața utilizatorului, toate refuzurile în afară de „expirat” și „nepornit” arată pagina „Trecerea nu este validă” (nu se spune ce parte a fost greșită).

**POA-32.** **Un jeton merge o singură dată.** După ce toate celelalte verificări au trecut (inclusiv găsirea clientului), într-o singură lucrare pe magazie, jetonul se notează ca folosit (emitentul și `jti`, expirarea, momentul, nimic despre client); o a doua folosire este refuzată cu „Trecerea a fost folosită deja”. Un jeton refuzat pentru alt motiv nu se consumă. La fiecare notare se șterg rândurile al căror jeton ar fi oricum expirat (expirarea plus 5 secunde mai mică decât acum). „Pornește de la zero” ([04](04-start-reset.md)) nu șterge ce s-a folosit: un link folosit nu redevine bun după o resetare.

**POA-33.** **Ruta de trecere, pas cu pas** (5.5). Limite: corpul cel mult 4 096 de caractere (se verifică și lungimea declarată, și lungimea reală a textului); alt tip de conținut este refuzat ca „nevalid”. Ținta de după intrare: calea din `inapoi` dacă trece prin regula POA-28 și dacă ținta, ca adresă pe același site, este deschisă unui client conform 4.8; altfel `/demo/client`. O țintă cu „..”, cu „\”, cu schemă („javascript:”, „data:”), cu „//” sau pe alt site, sau către consolă, regie sau `/control`, duce la `/demo/client`.

**POA-34.** **Antete pe orice răspuns.** Toate răspunsurile aplicației poartă: `X-Robots-Tag: noindex, nofollow`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Content-Security-Policy: frame-ancestors 'self'` (numai aplicația își poate încadra paginile, cum face peretele regiei; nu există `X-Frame-Options`). Răspunsurile porții și ale rutelor de intrare adaugă `Cache-Control: no-store` și `X-Robots-Tag: noindex, nofollow`; răspunsurile porții adaugă și `X-Content-Type-Options: nosniff`. Ruta de trecere adaugă `Referrer-Policy: no-referrer`. Nu se adaugă antete CORS nicăieri.

**POA-35.** **Paginile scurte de răspuns** (3.2) sunt un singur document HTML fără foaie de stil externă, cu culorile din fișierul de culori, cu banda demo, `noindex`, și nu depind de limbă (în afară de cele ale trecerii de la platformă, care citesc cookie-ul `scena_lang`).

**POA-36.** **Un refuz nu spune ce a fost greșit.** Niciun răspuns de refuz nu spune ce parte a unui jeton sau a unei parole a fost greșită, doar cazurile pe care omul le poate rezolva (expirat, folosit deja, cont necunoscut, nepornit). Mesajul „Parola nu este cea bună.” nu spune nimic despre lungimea parolei.

**POA-37.** **Jurnalul refuzurilor de trecere.** Fiecare refuz al trecerii scrie un rând de avertizare în jurnalul serverului (4.10) cu un cuvânt-motiv; nu scrie jetonul, `customer_ref`, e-mailul, cheia sau secretul.

**POA-38.** **Parametrul de perete nu contează.** Semnul `?in=perete` (pus de peretele regiei pe paginile încadrate) nu schimbă nicio decizie de acces. Nicio piesă de acces (poartă, sesiune, verificări, jetoane, matricea de căi, ruta de intrare) nu citește parametrii de adresă în afară de calea întoarcerii după parolă.

**POA-39.** **Cumpărătorul sintetic.** Un vizitator nou de pe `/demo/client` primește un cumpărător inventat, cu numele și adresa din 4.9, un bilet de o zi și o comandă marcate sintetice; nu se încasează nimic (5.11).

**POA-40.** **„Nu există” este la fel pentru „nu e al tău”.** O pagină a altui departament, o pagină de bani fără drept, un bilet al altcuiva și o adresă inexistentă arată aceeași pagină (3.4); ea nu confirmă niciodată că resursa există. Pagina este a aplicației, în limba cookie-ului.

**POA-41.** **Secretele nu apar nicăieri.** Parola, secretul sesiunilor, cheile emitenților, cheile punții, cheile de ingest și secretul cron nu apar în niciun răspuns, în niciun antet, în niciun mesaj de eroare, în niciun jurnal, în nicio pagină și în niciun fișier al depozitului.

**POA-42.** **Pagini numai ale proprietarului.** Pagina de stare a regiei și comutatoarele (`/regie/stare`), pagina de prezentare și telecomanda ei, și peretele regiei (`/regie/perete`, cu operația GraphQL `scena_wall`) sunt numai ale proprietarului (sesiunea parolei), nu ale organizatorului: codul organizatorului se arată pe proiector, iar peretele încadrează pagini ale tuturor rolurilor, pe care un organizator nu le poate deschide împreună. Organizatorul care deschide peretele primește mesajul „Peretele cere sesiunea cu parola” (EN „The wall needs the password session”), înaintea oricărei încadrări.

**POA-43.** **Secretele de mașini se compară în timp constant.** Compararea secretului cron sau a cheilor se face prin amprenta SHA-256 a ambelor părți, comparată pe toată lungimea, deci lungimea nu se vede. „Authorization: Bearer <token>” se citește cu schema „Bearer” fără a ține seama de litere mari sau mici, cu exact un token fără spații; „Bearer” singur, „Bearer ” cu spațiu și nimic după, o valoare fără schemă și o altă schemă („Basic”) nu dau token.

**POA-44.** **Desenarea codurilor.** Codul se desenează pe server, ca SVG, cu nivel de corecție „M” (medie), margine 1, modulele închise `#04121a` pe fundal alb `#ffffff` (se citește de cameră pe proiector), cu textul „<adresa site-ului>/intra/<jeton>”. Adresa site-ului se ia din antetul `x-forwarded-host` dacă există, altfel din `host`, altfel „localhost:3000”; schema din `x-forwarded-proto`, altfel „http” dacă gazda începe cu „localhost”, altfel „https”. Codurile unui rol, ale unui post și ale unui link sunt semnate pentru momentul desenării: 6 ore de la desenare pentru primele două, expirarea linkului pentru al treilea.

**POA-45.** **Acțiunile de pe `/qr` nu arată erori.** Cele trei acțiuni (coduri noi, fă link, oprește link) nu întorc nimic omului: dacă sesiunea nu este organizator sau proprietar nu fac nimic; dacă o regulă din POA-17 refuză, pagina se redesenează fără link nou. Fiecare acțiune care schimbă ceva reîmprospătează pagina `/qr`.

**POA-46.** **Sesiunea clientului se poate înnoi cu cumpărătorul ei.** Când un client (sesiune de rol) cumpără un bilet pe `/demo/client` ([24](24-magazin-cos-plata.md)), cookie-ul de rol se semnează din nou, cu același rol „client”, același secret, aceleași atribute și o viață nouă de 12 ore, dar cu `sub` = cumpărătorul. Un proprietar care cumpără nu primește cookie de rol.

**POA-47.** **Nimeni nu aterizează pe o pagină pe care nu o poate deschide.** Pagina de pornire a fiecărui rol (4.4) trebuie să treacă de poarta acelui rol (verificat de un test pentru clientul fără și cu cumpărător, artist, echipă, organizator și postul cu și fără link).

### 5.2 Decizia porții, pas cu pas

Intrare: calea, parametrii de adresă, cookie-ul parolei, cookie-ul de rol, mediul, ceasul.

| Pas | Condiție | Rezultat |
|---|---|---|
| 1 | Poarta este stricată (POA-02) | 503: „Site-ul nu este configurat. Cere ajutor asistentului care l-a pus online.” |
| 2 | Poarta este oprită, sau calea este scutită (POA-04) | se permite |
| 3 | Cookie-ul parolei este bun (POA-07) | se permite |
| 4 | Cookie-ul de rol este bun (POA-09) și rolul are calea (POA-05, 4.8) | se permite |
| 5 | Cookie-ul de rol este bun, dar rolul nu are calea | `/api`: 401 JSON; pagină: 403 text |
| 6 | Fără sesiune bună, calea este `/api` sau sub el | 401 JSON „Neautorizat. Intră mai întâi cu parola.” |
| 7 | Fără sesiune bună, pagină | 307 la `/parola` (cu `inapoi` dacă nu e „/”) |

Exemple: fără cookie, `/` duce la `/parola`; `/consola/juridic?x=1` duce la `/parola?inapoi=%2Fconsola%2Fjuridic%3Fx%3D1`; `/api/graphql`, `/api/altceva` și `/api` dau 401. Cu un client valid, `/magazin` trece, `/consola` și `/` dau 403, `/api/altceva` dă 401, `/api/cron/clipuri` trece (scutit). Cu cookie de rol strâmb alături, parola deschide tot.

Aceeași decizie, cu sau fără `?in=perete`, este identică pentru parolă, pentru fiecare rol și fără sesiune (POA-38).

### 5.3 Formularul de parolă: `POST /parola/intra`

Corp: formular (multipart sau urlencoded) cu `parola` (text) și `inapoi` (calea). Ordinea pașilor:

| Pas | Verificare | Rezultat |
|---|---|---|
| 1 | Poarta stricată | 503, text simplu „Site-ul nu este configurat.”, cu antetele `X-Robots-Tag` și `Cache-Control: no-store` |
| 2 | Corpul nu se poate citi ca formular | se tratează ca formular gol (`inapoi` devine „/”, parola goală) |
| 3 | `inapoi` trece prin POA-28 | calea sau „/” |
| 4 | Poarta oprită (dezvoltare fără parolă) | 303 la `inapoi`, fără cookie |
| 5 | Adresa clientului (primul din `x-forwarded-for`, curățat de spații; altfel `x-real-ip` curățat; altfel „necunoscut”) este blocată (5.9) | 429, pagina „Prea multe încercări” (3.2), `Retry-After: 600`, fără cookie, indiferent dacă parola e bună |
| 6 | Parola (primele 200 de caractere) nu se potrivește (POA-08) | se înregistrează o greșeală pe adresă; 303 la `/parola?eroare=1` (cu `&inapoi=<cale>` dacă `inapoi` nu e „/”), fără cookie |
| 7 | Parola se potrivește | greșelile adresei se șterg; 303 la locul din POA-29; cookie `scena_acces` cu viață de 7 zile |

Toate răspunsurile poartă `X-Robots-Tag` și `Cache-Control: no-store`. Redirecționările sunt construite din adresa cererii (aceeași gazdă). Un „inapoi” de pe alt site este ignorat (redirecționarea rămâne pe site).

### 5.4 Intrarea cu cod: `GET /intra/<jeton>`

| Pas | Verificare | Rezultat |
|---|---|---|
| 1 | Nu există secret al sesiunilor (poarta stricată) | 503 text simplu „Site-ul nu este configurat.” cu `X-Robots-Tag` și `Cache-Control: no-store` |
| 2 | Jetonul nu este bun (POA-10) | 403, pagina „Codul nu mai e valabil”, fără cookie |
| 3 | Epoca din jeton ≠ epoca de acum (POA-16) | 403, pagina „Codul a fost schimbat”, fără cookie |
| 4 | Jetonul poartă un link de post (rol „post” cu `sub` cu „|<link>”): se caută linkul în lista potrivită (a evenimentului demo, sau a evenimentului pregătit din identificatorul linkului); linkul trebuie să existe, să nu fie oprit, să nu fie expirat, iar postul din sesiune să fie postul linkului | altfel 403, pagina „Linkul nu mai e valabil”, fără cookie |
| 5 | Linkul este al unei invitații din Oameni care încă nu a fost acceptată | invitația se marchează „acceptată”, persoana devine „activă”, se scrie evenimentul de jurnal (modulul [12](12-oameni.md)); orice eroare aici se ignoră, omul intră oricum și invitația se preia la următoarea intrare; a doua intrare și orice link care nu e invitație nu scriu nimic |
| 6 | Totul bun | 303 la locul din POA-14 sau POA-15 și cookie `scena_rol` cu rolul și `sub`-ul din jeton, viață de 12 ore (4.2) |

Antete: `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store`. Cookie-ul poartă exact rolul și `sub`-ul din jeton, nu altceva. Nu se scrie nimic în jurnal la o intrare obișnuită.

### 5.5 Trecerea de la platformă: `POST /intra/platforma`

| Pas | Verificare | Rezultat |
|---|---|---|
| 0 | `GET` (sau orice metodă în afară de POST) | 405 cu `Allow: POST`, pagina „Trecerea se face dintr-un formular”, fără cookie |
| 1 | Nu există secret al sesiunilor sau nu există nicio cheie de emitent valabilă (cheile mai scurte de 32 de caractere, numele de emitent greșite, tipurile greșite de valoare și un `SCENA_ISSUER_KEYS` care nu e obiect JSON se ignoră; lipsa tuturor înseamnă nicio cheie) | 503, pagina „Trecerea nu este pornită” |
| 2 | Tipul de conținut nu începe cu „application/x-www-form-urlencoded” (fără a ține seama de litere mari) | 403, „Trecerea nu este validă” (motiv: tip de conținut) |
| 3 | Lungimea declarată sau reală a corpului depășește 4 096 | 403, „Trecerea nu este validă” (motiv: prea mare) |
| 4 | Verificarea jetonului din câmpul `jeton` (POA-31) | nepornit: 503; expirat: 403 „Trecerea a expirat”; orice altceva: 403 „Trecerea nu este validă” |
| 5 | Într-o singură lucrare pe magazie: se caută clientul cu `customer_ref` = `sub` printre comenzile magazinului stand-in (clientul este cel al cărui e-mail curățat dă acea amprentă) | nu există: 403 „Cue Drop nu cunoaște contul”, jetonul nu se consumă |
| 6 | În aceeași lucrare, ultimul: jetonul se notează ca folosit (POA-32) | deja folosit: 403 „Trecerea a fost folosită deja” |
| 7 | Magazia nu poate fi citită sau salvată | 503 „Nu se poate acum” |
| 8 | Totul bun | 303 la țintă (POA-33) cu cookie `scena_rol` cu rolul client și `sub` = e-mailul clientului codificat, viață de 12 ore, `httpOnly`, `sameSite=lax`, `secure` în producție |

Antete pe orice răspuns al rutei: `X-Robots-Tag: noindex, nofollow`, `Cache-Control: no-store`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`. Limba paginilor de refuz este a cookie-ului `scena_lang`. Un refuz nu pune niciodată cookie. Cheia emitentului și secretul sesiunilor nu apar în niciun răspuns, antet sau jurnal (POA-41).

Partea emitentului (în demo, magazinul stand-in, modulul [24](24-magazin-cos-plata.md)): acțiunea „Intră în Cue Drop din contul platformei (simulat)” de pe pagina unei comenzi face jetonul cu emitentul `demo-platform`, cu viața maximă de 60 de secunde și un `jti` nou. Poate fi apăsată de proprietar sau de clientul cumpărătorului acelei comenzi. Pentru oricine altcineva (alt client, organizator, fără sesiune) răspunde „Comanda aceasta nu este a sesiunii tale.” / EN „This order does not belong to your session.”; comandă inexistentă: „Comanda aceasta nu există.” / „This order does not exist.”; fără cheie de emitent: „Trecerea nu este pornită pe acest server: lipsește cheia emitentului (SCENA_ISSUER_KEYS).” / „The hand-off is not switched on on this server: the issuer key (SCENA_ISSUER_KEYS) is missing.”. Jetonul poartă `customer_ref` al cumpărătorului, niciodată e-mailul, iar ținta cerută este pagina biletului (`/bilet/<cod>`). Butonul și nota lui: „Intră în Cue Drop din contul platformei (simulat)” / „Enter Cue Drop from the platform account (simulated)”; în timpul trimiterii „Se trece în Cue Drop…” / „Handing over to Cue Drop…”; nota „Simulat: aici magazinul stand-in semnează trecerea, cum ar face platforma voastră. Linkul ține un minut și merge o singură dată. Cue Drop nu primește nicio parolă.” / „Simulated: here the stand-in shop signs the hand-off, as your platform would. The link lasts one minute and works once. Cue Drop receives no password.”. Jetonul merge în formularul trimis de pagină (metoda POST), nu într-o adresă; adresa nu poartă nici e-mailul.

### 5.6 Acțiunile de pe `/qr`

Toate trei sunt acțiuni de server care cer organizatorul sau proprietarul (POA-24, POA-45) și reîmprospătează `/qr`. Actorul scris în jurnal este mereu `organizator:demo`.

| Acțiune | Intrare | Ce face |
|---|---|---|
| Coduri noi | niciuna | crește `qr_epoch` cu 1, scrie `qr.rotated` (4.10) |
| Fă link pentru telefon | `post` (id), `expira` („tura”, „1”, „4” sau „12”) | calculează expirarea: dacă `expira` este un număr mai mare ca 0 și cel mult 48, acum + acel număr de ore; altfel sfârșitul turei postului (POA-17); face linkul (POA-17), scrie `teren.link_issued` |
| Oprește linkul | `id` (id link) | pune linkul pe lista celor oprite, scrie `teren.link_revoked` |

### 5.7 Cine este apelantul, ce pagină și ce acțiune

**Identitatea apelantului** se află așa: poarta oprită: proprietar; poarta stricată: nimeni; cookie-ul parolei bun: proprietar; altfel cookie-ul de rol bun (cu secretul din POA-02): rol; altfel nimeni. (Ca și în poartă, proprietarul are prioritate.) O pagină care este despre intrarea unui om invitat poate citi rolul din cookie chiar dacă proprietarul este și el logat.

**Acțiunile de server** folosesc aceste verificări; cea care refuză întoarce un obiect cu o singură cheie, `error`, al cărei text este „Rolul tău nu are voie să facă asta.” (codul intern al refuzului este `NEAUTORIZAT`):

| Verificare | Trece | Folosită de |
|---|---|---|
| „numai aceste roluri” | proprietarul și rolurile listate | acțiunile organizatorului (regie, coduri, structură, decizii, facturi, contracte, stoc, incident, punct): numai organizator; sarcinile echipei: echipă sau organizator |
| „numai proprietar” | doar sesiunea parolei, nu și organizatorul: unele lucruri nu trebuie să fie în mâna oricui scanează un cod | acțiunile „Pornește de la zero” și „Adu înapoi” ([04](04-start-reset.md)), acțiunile telecomenzii de prezentare ([34](34-telecomanda.md)), unele acțiuni ale regiei ([37](37-regie-scenarii.md)) |
| „numai al biletului” | proprietarul; un client al cărui cumpărător deține biletul (e-mail egal, fără a ține seama de litere mari sau spații) | pagina biletului, alegerea fanului |
| „numai actul acesta” | proprietarul; un artist al cărui `sub` este actul | acțiunile paginii artistului |
| `/demo/client` | proprietarul sau un client | cumpărarea biletului de o zi |

**Paginile** folosesc „poate vedea”: întrebarea „poate această sesiune să deschidă această pagină?”; un „nu” înseamnă pagina „nu există” (POA-40). Mai întâi: fără sesiune niciun răspuns pozitiv; proprietarul deschide tot (în afara cazurilor `stare`, `prezentare`, `wall`, unde răspunsul este pozitiv doar pentru proprietar, vezi tabelul); pentru un rol, dacă sesiunea a intrat printr-un link de post și linkul nu mai este viu, niciun răspuns pozitiv. Apoi, după pagină:

| Pagina („scope”) | Cine poate (în afara proprietarului) | Rute care o folosesc |
|---|---|---|
| artist | organizator; un artist numai pentru actul din sesiune | `/artist/<act>` |
| ticket | organizator; clientul care deține biletul | `/bilet/<cod>` |
| order | organizator; clientul cu e-mailul comenzii | `/comanda/<număr>` |
| participant | organizator; clientul cu e-mailul fanului | `/campanii/<id>/participant/<id fan>` |
| team | echipă, organizator | `/echipa` |
| studio-echipa | marketing, organizator | studioul echipei |
| studio-setari | organizator | setările studioului echipei |
| regie, qr, incident, harta | organizator | `/regie`, `/qr`, `/consola/incident/<id>`, `/consola/semnale`, `/consola/punct/<id>`, `/consola/post/<id>`, `/consola/structura`, `/consola/decizii`, `/consola/firme`, `/consola/contracte`, `/consola/facturi`, `/consola/bugete`, `/consola/stoc`, `/consola/salarizare` |
| control | organizator; un post al cărui id există în structură | `/control` |
| eu | un post al cărui id există în structură (nu și organizatorul) | `/eu` |
| bani | organizator; un post al unui șef de finanțe (sau director peste unul): domeniul banilor din vederea postului; un post de teren, un șef de echipă sau alt șef nu | `/consola/venituri`, `/consola/parteneri`, `/consola/raport` |
| oameni | organizator; un post cu domeniu de oameni (șef de departament sau director de direcție, fiecare cu partea lui) | `/consola/oameni` |
| poarta | organizator; un post care stă la un loc de muncă de tip „poartă” | `/consola/poarta` |
| departament | organizator; un post al cărui departament este cel cerut (șef, șef de echipă, post simplu), iar pentru un director, departamentele direcției lui | `/consola/departament/<id>` |
| bucla | organizator; un post din departamentul „Social și creatori” | `/consola/bucla` |
| frontrow | numai organizator | consola Frontrow a organizatorului |
| mesaj | numai organizator (niciodată artistul) | aprobarea mesajului artistului |
| stare, prezentare, wall | numai proprietarul | `/regie/stare`, telecomanda și ecranul de scenă, `/regie/perete` |

Fiecare pagină listată cheamă verificarea la început; un test citește fișierele paginilor și cere acest lucru (7.12). Detaliile fiecărui „domeniu” (finanțe, oameni, departament, poartă) sunt ale modulelor [12](12-oameni.md), [13](13-departamente-echipa.md), [14](14-acreditari-poarta-teren.md), [16](16-facturi-bugete-stoc-salarizare.md) și [17](17-venituri-parteneri-raport.md); aici contează doar că verificarea există și că răspunsul negativ este „nu există”.

**Verificarea evenimentelor live** (citirea „live” a unui rol): fără sesiune „Nu ești autentificat.”; rol necunoscut „Rol necunoscut.”; proprietarul poate cere orice rol; un rol poate cere numai propriul rol („Rolul tău nu poate citi evenimentele altui rol.”); un artist numai actul lui („Artistul poate citi doar evenimentele actului lui.”); un client fără subiect este permis (fără subiect), iar cu subiect (un cod de bilet) numai dacă îl deține („Biletul acesta nu e al tău.”); celelalte roluri sunt permise fără subiect. O sesiune de organizator citește mereu evenimentele organizatorului, oriunde se uită.

### 5.8 Garda operațiilor GraphQL

Pentru fiecare cerere, după ce poarta a lăsat-o să treacă, se află identitatea (5.7) și se citesc câmpurile de rădăcină ale documentului (POA-27). Pentru fiecare câmp, în ordine:

1. Fără sesiune: 401 „Neautorizat.” Proprietarul: permis, oricare. Un document care nu se poate citi: 403 „Cererea nu poate fi citită.”.
2. `scena_wall`: refuzată oricărui rol, organizatorul inclus (peretele este al proprietarului).
3. Organizatorul: permis, cu excepția operațiilor locației unui participant (`scena_locMe`, `scena_locSetConsent`, `scena_locAddFriend`, `scena_locRemoveFriend`, `scena_locSimOutside`) și a scrierilor de artist din studio (`scena_studioConsent`, `scena_studioScan`, `scena_studioWithdraw`), care nu sunt ale lui (nu are bilet, nu are act).
4. Marketing: nicio operație (lucrează numai prin rutele studioului).
5. Client, artist, echipă, post: operația trebuie să fie în lista rolului:

| Rol | Operațiile permise |
|---|---|
| client | `currentStoreProducts`, `storeConfig`, `eps_cart`, `installmentOptionsForCart`, `eps_createEmptyCart`, `eps_addProductsToCart`, `eps_updateCartItems`, `eps_removeItemFromCart`, `eps_setGuestEmailOnCart`, `eps_applyCouponToCart`, `setInstallmentsOnCart`, `eps_placeRedirectPaymentOrder`, `scena_campaigns`, `scena_campaign`, `scena_leaderboard`, `scena_participant`, `scena_joinCampaign`, `scena_connectAccount`, `scena_registerClip`, `scena_launch`, `scena_queueStatus`, `scena_joinQueue`, `scena_programme`, `scena_live`, `scena_ask`, `scena_notifications`, `scena_chooseFanOption`, `scena_locMe`, `scena_locSetConsent`, `scena_locAddFriend`, `scena_locRemoveFriend`, `scena_locSimOutside`, `scena_announcements`, `scena_announcementShown` |
| artist | `scena_live`, `scena_programme`, `scena_reportFromArtist`, `scena_studioArtist`, `scena_studioConsent`, `scena_studioScan`, `scena_studioWithdraw` |
| echipa | `scena_live`, `scena_teamTasks`, `scena_takeTeamTask`, `scena_finishTeamTask` |
| post | `scena_live`, `scena_control`, `scena_orgNode`, `scena_zone`, `scena_takeControlAction`, `scena_settleControl`, `scena_controlDay`, `scena_issueReplay`, `scena_acceptForecast`, `scena_department`, `scena_post`, `scena_finPanel`, `scena_finance`, `scena_threads`, `scena_thread`, `scena_messageTargets`, `scena_handoffs`, `scena_sendMessage`, `scena_markThreadRead`, `scena_markAllRead`, `scena_createHandoff`, `scena_assignTask`, `scena_advanceHandoff`, `scena_eu`, `scena_euHeartbeat`, `scena_euAnswer`, `scena_euArrive`, `scena_euReport`, `scena_dispatchProposal`, `scena_settleDispatch`, `scena_entryLinks`, `scena_issueLink`, `scena_revokeLink`, operațiile studioului (`scena_studioModels`, `scena_studioClips`, `scena_studioRequestClip`, `scena_studioSendClip`, `scena_studioDecideClip`, `scena_studioScheduleClip`, `scena_studioAttachClip`), operațiile de evacuare (`scena_evacuationPlan`, `scena_evacuationAsk`, `scena_evacuationConfirm`, `scena_evacuationEndAsk`, `scena_evacuationEndConfirm`, `scena_setDensityThresholds`), `scena_incidentRows`, `scena_incidentLog` |

6. Restricții pe argumente (după ce operația a trecut de listă); orice abatere este 403 „Rolul „<rol>” nu poate apela „<operație>”.”:
   - `scena_live`: argumentul `role` trebuie să fie rolul sesiunii; la artist `subject` trebuie să fie actul din sesiune; la client `subject`, dacă este nevid, trebuie să fie un cod de bilet al cumpărătorului din sesiune.
   - `scena_announcements` cu `barcode` nevid: numai clientul cu cumpărător în sesiune care deține biletul.
   - operațiile cu cod de bilet (`scena_ask`, `scena_notifications`, `scena_chooseFanOption`, `scena_locMe`, `scena_locSetConsent`, `scena_locAddFriend`, `scena_locRemoveFriend`, `scena_locSimOutside`): numai un client cu cumpărător în sesiune care deține biletul din argumentul `barcode`.
   - `scena_studioArtist`, `scena_studioConsent`, `scena_studioScan`, `scena_studioWithdraw` și `scena_reportFromArtist`: argumentul `act` trebuie să fie actul din sesiune.
   - operațiile studioului la un post: necesită ca postul să fie „creator” de conținut (`scena_studioRequestClip`, `scena_studioSendClip`), „șeful Social Media” (`scena_studioDecideClip`, `scena_studioScheduleClip`, `scena_studioAttachClip`) sau oricare din cei doi (`scena_studioModels`, `scena_studioClips`).
   - operațiile de evacuare și `scena_setDensityThresholds` la un post: numai dacă postul este un șef de siguranță (poate porni sau încheia evacuarea).
   - la un post, restul argumentelor cer „domeniul” sesiunii (partea de organizație a postului), calculat de modulul [08](08-event-control.md)/[13](13-departamente-echipa.md); fără domeniu (de exemplu link oprit) orice operație a postului este refuzată. Reguli: `scena_orgNode` numai pentru `kind` „start” sau un nod din domeniu; `scena_department` și `scena_post` numai pentru id din domeniu; `scena_takeControlAction`: `byPostId` = postul sesiunii și `issueKey` în domeniu; `scena_acceptForecast`: `byPostId` = postul sesiunii și `alertKey` text; `scena_issueReplay` și `scena_settleControl`: cheia problemei în domeniu; `scena_finPanel`: nivelul „zone” sau un loc de muncă din domeniu; `scena_threads` cu `box`: tipul și identificatorul cutiei în domeniu; `scena_thread`, `scena_markThreadRead`: firul în domeniu; `scena_handoffs`: departamentul în domeniu; `scena_sendMessage`: `fromPostId` = postul sesiunii și, dacă are `threadId`, firul în domeniu; `scena_createHandoff`, `scena_assignTask`: `fromPostId` = postul sesiunii; `scena_advanceHandoff`: `byPostId` = postul sesiunii și predarea vizibilă; `scena_dispatchProposal`: `requestId` text; `scena_issueLink`: `postId` în domeniu; `scena_control` cu `focus` nevid: locul de muncă în domeniu.

Cererea GraphQL în sine (modulul [02](02-magazie-date.md)): numai JSON la POST (altfel 415), cel mult 1 000 000 de octeți (declarat sau real, altfel 413), o singură operație (altfel 400), interogare nevidă (altfel 400), mutațiile numai prin POST (GET 405), fără antete CORS nici la OPTIONS, fără sesiune 401 „Neautorizat. Intră mai întâi cu parola sau cu un cod.”, fără interogare (pagina editorului) numai proprietarul (altfel 403, „Rolul tău nu are voie să facă asta.”). Verificarea de acces și execuția citesc aceeași cerere (corpul se citește o dată și cererea se reconstruiește din valoarea citită).

### 5.9 Limitatorul de încercări

Structură: pentru fiecare cheie (adresa clientului), o listă de momente ale greșelilor, în memoria instanței. Parametri: cel mult 5 greșeli, fereastră de 10 minute (600 000 ms). Funcționare:

1. „Este blocată?” scoate din listă momentele mai vechi sau egale cu fereastra (o greșeală dispare când „acum minus momentul” ajunge la 600 000 ms, nu înainte) și întoarce adevărat dacă au rămas cel puțin 5 (sau valoarea cerută explicit).
2. „Greșeală” adaugă momentul curent (după aceeași curățare). Când sunt peste 5 000 de chei, se curăță toate cheile de greșelile expirate.
3. „Șterge” elimină cheia.
4. O cheie fără greșeli în fereastră nu ocupă memorie.

Exemple: 4 greșeli la T, T+1, T+2, T+3 nu blochează; a cincea (T+5) blochează de la T+6; la T+600 000 minus 1 adresa este încă blocată; la T+4+600 000 (când și ultima greșeală, de la T+4, a ieșit din fereastră) este liberă. Altă adresă nu este atinsă. O intrare reușită șterge adresa. Același limitator, cu alți parametri (max și fereastră), servește la limitele de model (POA-20, 6.3).

### 5.10 Antete

Vezi POA-34. Configurația cere antetele pe orice cale (prefix „/” și tot ce urmează). Un test cere: lista are un singur rând de reguli, nu conține `X-Frame-Options`, valoarea lui `Content-Security-Policy` este exact „frame-ancestors 'self'”, iar `X-Robots-Tag` = „noindex, nofollow”, `X-Content-Type-Options` = „nosniff”, `Referrer-Policy` = „strict-origin-when-cross-origin”.

### 5.11 Cumpărătorul sintetic

Folosit de `/demo/client` ([24](24-magazin-cos-plata.md)) și de alte module care au nevoie de un cumpărător nou fără formular.

1. „Cine e următorul” se poate afla fără a-l face: este cumpărătorul cu numărul „contor + 1”, calculat după formula din 4.9, fără a crește contorul `demo_clients`.
2. „Fă următorul” crește contorul `demo_clients` cu 1 și întoarce acel cumpărător. Contorul este în magazie, deci vizitatori simultani (pe care magazia îi servește unul după altul) primesc fiecare altul: nume, adrese, bilete și profiluri diferite. Pentru 40 de cumpărători, cele 40 de adrese și cele 40 de bilete sunt distincte, iar numele diferite sunt mai mult de 20 (numele pot semăna, adresele nu).
3. „Cumpără un bilet pentru produsul <sku>” (cu oraș opțional): dacă produsul nu există, eroare `NO_TICKET_PRODUCT` „Produsul <sku> nu există.”; altfel face cumpărătorul următor, un coș nou, adaugă o bucată din produs, pune e-mailul de oaspete, plasează comanda prin aceleași funcții ca magazinul (nu se încasează nimic: plata este simulată), apoi creează sau actualizează fanul (e-mail, nume afișat = numele cumpărătorului, oraș dacă a fost dat); biletul se caută după e-mail și produs; dacă nu apare, eroare `NO_TICKET` „Comanda a fost plasată, dar biletul nu a apărut.”. Orice eșec dintr-un pas întoarce acel eșec (contorul rămâne crescut).
4. „Cumpără biletul de o zi”: dacă produsul biletului de o zi nu există, eroare `NO_DAY_TICKET` „Biletul de o zi nu există. Cere să se pornească de la zero.”; altfel ca la punctul 3 pentru acel produs. Biletul, comanda și fanul rezultate sunt marcați sintetici; biletul este pentru 8 iulie 2027; stocul produsului scade cu 1 per cumpărător; cu stoc 0, cumpărarea eșuează cu o eroare în română (nu cu o excepție).
5. „Biletul de o zi al unui cumpărător”: biletul acelui e-mail pentru produsul de o zi, sau nimic.

### 5.12 Algoritmi: semnare, codificare, comparare

1. **HMAC.** Semnătura este HMAC-SHA256 cu cheia în octeți UTF-8 și mesajul în octeți UTF-8, apoi codificată base64url (alfabetul URL-sigur: „-” în loc de „+”, „_” în loc de „/”, fără „=” la final). Se folosește doar API-ul de criptografie al platformei web, ca același cod să meargă în poartă, în rute și în teste.
2. **Comparare în timp constant.** Două șiruri de octeți sunt egale dacă diferența cumulată dintre lungimi și, pentru fiecare poziție până la lungimea cea mai mare (octeții lipsă se tratează ca 0), diferența bit cu bit cumulată este 0. Se parcurge mereu toată lungimea cea mai mare.
3. **Decodare base64url.** Se înlocuiesc „-” și „_”, se completează cu „=” până la multiplu de 4, se decodează; o valoare invalidă dă „nimic”, nu eroare. Textul rezultat este UTF-8.
4. **Subiectul clientului:** e-mailul curățat de spații la capete și cu litere mici, în octeți UTF-8, base64url. **Subiectul postului:** base64url al textului „<id post>” sau „<id post>|<id link>”.
5. **Citirea cookie-ului dintr-un antet „Cookie”:** se desparte după „;”, fiecare element după primul „=”, numele se curăță de spații, valoarea se curăță și se decodează ca adresă; primul nume potrivit câștigă.
6. **Secretul comparat pentru mașini:** amprenta SHA-256 a ambelor valori, comparată în timp constant (POA-43).

### 5.13 Rutele acestui modul (rezumat)

| Metodă și rută | Intrare | Ieșire | Coduri |
|---|---|---|---|
| POST `/parola/intra` | formular: `parola`, `inapoi` | redirecționare 303; cookie `scena_acces` la succes | 303, 429, 503 (5.3) |
| GET `/parola` | adresă: `eroare`, `inapoi` | pagina cardului (3.1) | 200 |
| GET `/intra/<jeton>` | jeton în adresă | redirecționare 303 cu cookie `scena_rol`, sau pagină scurtă | 303, 403, 503 (5.4) |
| POST `/intra/platforma` | formular urlencoded: `jeton`, opțional `inapoi` | redirecționare 303 cu cookie `scena_rol` (client), sau pagină scurtă | 303, 403, 405, 503 (5.5) |
| GET `/qr` | adresă: `dep`, `post`, `act` | pagina „Coduri pentru public” (3.3) | 200, 403 (rol fără drept), 307 (fără sesiune), 404 (pagina „nu există”) |
| acțiune „Coduri noi”, „Fă link”, „Oprește linkul” | 5.6 | pagina `/qr` reîmprospătată | fără mesaj de eroare |

## 6. Integrări și cazuri limită

### 6.1 Integrări externe și API-uri ale browserului

| Ce | Cum se folosește | Variabile de mediu | Rezervă |
|---|---|---|---|
| Criptografia platformei web (HMAC-SHA256, SHA-256) | semnarea și verificarea tuturor cookie-urilor și jetoanelor; același cod rulează în poartă, în rute și în teste | `SCENA_SESSION_SECRET`, `SCENA_ISSUER_KEYS` | nu există; fără secret poarta este stricată (producție) sau oprită (dezvoltare) |
| Cookie-uri HTTP | `scena_acces` (7 zile) și `scena_rol` (12 ore); modulul mai citește `scena_lang` și `scena_start`, care aparțin altor module | n/a | un browser fără cookie-uri nu poate intra: după parolă este trimis la pagina cerută, care îl trimite iar la `/parola` |
| Bibliotecă de coduri QR | desenează SVG pe server (POA-44); se declară în lista de biblioteci din [../02-stack-si-conventii.md](../02-stack-si-conventii.md) (Art. 5.3) | n/a | dacă desenarea eșuează pentru un link, cardul linkului nu are cod; pagina nu cade |
| Bibliotecă de citire a documentelor GraphQL | doar pentru verificarea pe operație (5.8); se declară la fel | n/a | un document care nu se poate citi este refuzat pentru un rol |
| Antetele de proxy `x-forwarded-for`, `x-real-ip`, `x-forwarded-host`, `x-forwarded-proto`, `host` | adresa clientului pentru limită și adresa site-ului pentru coduri | n/a | „necunoscut” (un singur coș comun) respectiv „localhost:3000” |
| Găzduire | variabilele de mediu se pun în panoul găzduirii; `NODE_ENV` îl pune platforma | toate cele din 4.7 | n/a |
| Serviciile de mașini (cron, ingest, punte) | își au cheia lor, nu parola | `CRON_SECRET`, `SCENA_INGEST_KEYS`, `SCENA_BRIDGE_KEY` | lipsa cheii: 503, 503, 404 |

Nu există apeluri către servicii externe în acest modul și nicio cheie plătită; tot ce ține de poartă merge fără internet.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Cerere fără sesiune la `/` | 307 la `/parola` (fără `inapoi`) |
| Cerere fără sesiune la `/consola/juridic?x=1` | 307 la `/parola?inapoi=%2Fconsola%2Fjuridic%3Fx%3D1` |
| `inapoi` este `//evil.example`, `https://evil.example`, `/\evil.example`, `/parola`, `/parola/intra`, `consola`, gol sau conține un salt de linie | se înlocuiește cu „/”; omul ajunge pe prima pagină implicită (POA-29) |
| Parola are 5 000 de caractere | doar primele 200 se compară; refuzată ca o parolă greșită; fără eroare de server |
| 5 parole greșite, a șasea corectă | 429 „Prea multe încercări”, fără cookie |
| Parola corectă după ce limita a expirat | intră; limita se șterge |
| Două adrese diferite greșesc | numără separat |
| Cookie-ul parolei expiră chiar în secunda curentă | este expirat; se redirecționează la `/parola` |
| Cookie de rol cu rolul schimbat de mână („organizator” înlocuit cu „client” în text) | semnătura nu se mai potrivește; tratat ca lipsă |
| Cookie de rol semnat cu altă cheie, expirat sau „organizator.-.99999999999.abcdef” | tratat ca lipsă: pagina duce la `/parola` (307) |
| Jeton de intrare cu un caracter adăugat la sfârșit, cu rolul schimbat sau cu epoca schimbată de mână | 403 „Codul nu mai e valabil” |
| Jeton de intrare expirat cu 5 secunde | 403 „Codul nu mai e valabil”, fără cookie |
| Jeton de intrare dintr-o epocă veche | 403 „Codul a fost schimbat” |
| `/intra` fără bară și fără jeton, fără sesiune | 307 la `/parola?inapoi=%2Fintra` |
| `/intra/<orice>` fără sesiune | trece de poartă; ruta decide (POA-04) |
| Un rol cere o pagină a altui rol | 403 text „Rolul tău nu are acces la această pagină.”; o rută `/api` a altui rol: 401 JSON |
| Un artist cere pagina altui act, sau un prefix al lui („…-extra”), sau un traseu cu „..” | refuzat (403) |
| Un client cere `/magazin/%2e%2e/consola` | 403 (segment cu puncte) |
| Un post cu `sub` „-” sau un artist cu `sub` „-” | nu deschide nimic |
| Un client al cărui `sub` nu se poate decoda | este tratat ca fără cumpărător |
| Un link de post este oprit în timp ce omul are pagina deschisă | următoarea cerere de pagină sau operație este refuzată (pagina „nu există” / operație refuzată); poarta lasă calea să treacă (POA-18) |
| Link de post expirat | 403 „Linkul nu mai e valabil” la intrare; pagini refuzate după |
| Cod de post (fără link) după „Coduri noi” | refuzat pentru epoca veche |
| „Coduri noi” apăsat de un rol care nu e organizator | nu se întâmplă nimic (acțiunea refuză tăcut) |
| `/qr?dep=<necunoscut>` | se tratează ca neales |
| `/qr?act=<necunoscut>` | actul implicit |
| Fără secret al sesiunilor, `/qr` | mesajul „Site-ul nu e configurat, deci nu se pot face coduri.” |
| Producție fără parolă sau cu secret scurt | 503 pe tot, `/parola` inclusiv; rutele `/intra` dau 503 text simplu |
| Dezvoltare fără parolă | nicio poartă; `POST /parola/intra` redirecționează la `inapoi` fără cookie |
| Trecere: jeton cu `exp` − `iat` = 61 | refuzat (nevalid) |
| Trecere: jeton cu `iat` în viitor cu 6 secunde | refuzat (nevalid); cu 5 secunde, bun |
| Trecere: jeton la 59 de secunde după emitere, la 60 | la 59 bun, la 60 „expirat” |
| Trecere: același `jti` de la alt emitent | alt jeton (cheia de notare conține emitentul) |
| Trecere: `customer_ref` necunoscut | „Cue Drop nu cunoaște contul”; jetonul nu se consumă |
| Trecere: `SCENA_ISSUER_KEYS` gol, `{}`, text care nu e JSON, `[]`, un șir, sau cu chei scurte | nicio cheie: 503, cu orice jeton |
| Trecere: `inapoi` = `https://evil.test/`, `//evil.test/x`, `/\evil.test`, `javascript:alert(1)`, `data:text/html,x`, `http://scena.test.evil.test/`, `/consola/integrare`, `/control`, `/regie`, `/../consola`, `/bilet/../consola`, un salt de linie sau un caracter nul | 303 la `/demo/client` |
| Trecere: corp JSON | 403 „Trecerea nu este validă”, fără cookie |
| Trecere: corp de peste 4 096 de caractere | 403 „Trecerea nu este validă”, fără cookie |
| Trecere: „Pornește de la zero” după folosire | jetonul rămâne folosit |
| Cumpărător sintetic, 40 deodată | 40 de e-mailuri distincte, 40 de bilete distincte, stoc minus 40 |
| Biletul de o zi lipsește sau stocul e 0 | eroare în română, nu excepție |
| Pagina „nu există” apelată după ce cadrul paginii a plecat | starea rămâne 200, conținutul este pagina din 3.4 |
| Telefon | cardul de parolă și cardurile `/qr` pe o coloană; `/qr` cu file-ancoră sus |
| Mai multe instanțe de server | limita de parole este aproximativă; documentat |

### 6.3 Precizări (au prioritate față de secțiunile de mai sus și față de documentele mai vechi)

1. **Unde ajunge proprietarul după parolă.** Documentele vechi spun „la `/start`”. Codul și testele spun: `/magazin`, afară de cazul în care a cerut altă pagină sau a ales pe `/start` să vadă întâi pagina de start (POA-29).
2. **Cookie-ul de rol are 12 ore, codul de pe ecran 6 ore.** Un cod desenat la ora 10:00 nu mai merge la 16:00 (și nu mai merge de loc după „Coduri noi”), dar cine a intrat la 15:59 rămâne intrat până la 03:59. Un link de post are expirarea lui; cookie-ul de rol rămâne de 12 ore, dar sesiunea moare când linkul nu mai e viu (POA-18).
3. **Parola ține 7 zile, rolul 12 ore.** Nu se reînnoiește la fiecare cerere (nu există reînnoire glisantă).
4. **Poarta vede doar calea; pagina vede persoana.** Matricea 4.8 este primul strat și hotărăște 403 sau 401. Al doilea strat (verificarea de vizualizare, POA-23) hotărăște „nu există” pentru un lucru care nu e al sesiunii și poate fi mai larg sau mai îngust decât primul: de exemplu verificarea de vizualizare a paginii unui bilet lasă organizatorul să-l vadă, dar calea `/bilet/...` nu este deschisă organizatorului de poartă; rămâne în vigoare cea mai restrictivă dintre cele două.
5. **Organizatorul nu are `/start`, `/magazin`, `/bilete`, `/`.** Le deschide doar proprietarul. `/regie/perete` trece de poartă pentru organizator, dar pagina îl refuză cu mesaj. Turul „Prezentare în 5 minute” se poate parcurge întreg doar cu parola.
6. **Codul „Marketing” nu este pe `/qr`.** Este pe setările studioului echipei ([29](29-studio-artisti.md)), semnat cu aceeași epocă, aceeași viață de 6 ore și aceeași cheie.
7. **Actorul din jurnal la „Coduri noi” și la linkuri este mereu `organizator:demo`**, chiar dacă le face proprietarul.
8. **Cele patru pagini scurte de refuz ale codurilor sunt mereu în română**, și titlul filei lor este „Acces · Cue Drop”; paginile trecerii de la platformă urmează limba din cookie.
9. **Proxy-ul și rutele au texte 503 diferite**: proxy-ul spune „Site-ul nu este configurat. Cere ajutor asistentului care l-a pus online.”, iar `POST /parola/intra` și `GET /intra/<jeton>` spun doar „Site-ul nu este configurat.”. Proxy-ul este întâiul pe cale, deci cu poarta stricată omul vede de fapt textul lung.
10. **Redirecționările porții sunt 307, ale formularelor și ale intrărilor 303.**
11. **Numele operațiilor GraphQL din 5.8 sunt cele ale modulelor lor.** Când un modul definește o operație nouă pentru un rol, o adaugă la lista rolului din 5.8; o operație care nu e pe lista rolului este refuzată. Numele se păstrează exact, pentru că le apelează interfețele.
12. **Rezolvatorii refuză și ei singuri.** Dincolo de garda pe operație, rezolvatorii operațiilor sensibile (decizia unui incident, comenzile regiei, raportul artistului, structura, peretele) verifică din nou sesiunea și, pentru un rol fără drept, întorc o listă de erori cu codul `NEAUTORIZAT` (mutații) sau o valoare goală (citiri), fără excepție și fără schimbări. Mesajul textual al acestui cod este „Rolul tău nu are voie să facă asta.”.
13. **Sesiunea clientului ține încă e-mailul cumpărătorului, nu `customer_ref`.** Acesta este un compromis cunoscut al demonstrației; platforma reală ar migra la `customer_ref`.
14. **Nu există reînnoire a sesiunii de rol la fiecare cerere** și nici deconectare; se închide browserul sau se așteaptă 12 ore. Nu există buton „Ieși”. Proprietarul se poate „deconecta” ștergând cookie-ul din browser.
15. **Testele browserului semnează cookie-uri de rol cu secretul propriu al rulării**, pentru a nu trece prin codul QR; aceeași semnare este folosită de aplicație. Parola și secretul rulării vin din mediul runnerului (`E2E_PASSWORD`, `E2E_SESSION_SECRET`, `E2E_BASE_URL`) și nu se tipăresc niciodată.
16. **Locul de muncă „central”** din regula celor trei posturi gata (4.9) este locul de muncă al clădirii de comandă din structura demo; aceste trei coduri sunt valabile 6 ore.
17. **Modulul 01 se construiește primul.** Până există magazia ([02](02-magazie-date.md)), contorul epocii și lista de linkuri pot sta într-o structură în memorie cu aceeași formă (4.5); nimic din poartă, cookie-uri, trecere sau garda de operații nu depinde de magazie.

## 7. Criterii de acceptare

Datele de test sunt cele din 4.9. „Cu poarta pornită” înseamnă mediul de producție cu o parolă de test și un secret de test de cel puțin 16 caractere; ceasul este 26 noiembrie 2026, 12:00 UTC, dacă nu se spune altfel.

### 7.1 Grupul de teste „poarta cu parolă: decizia”
- Dacă o cerere de pagină vine fără cookie, atunci poarta redirecționează la `/parola`; pentru `/` simplu `/parola`, pentru `/consola/juridic?x=1` `/parola?inapoi=` urmat de calea cu parametri, codificată.
- Dacă o cerere `/api/graphql`, `/api/altceva` sau `/api` vine fără cookie, atunci răspunsul este „neautorizat” (401).
- Dacă cookie-ul parolei este semnat și neexpirat, atunci cererile la `/`, `/consola`, `/api/graphql` și `/bilet/abc` sunt permise.
- Dacă cookie-ul are semnătura schimbată, este semnat cu alt secret, are expirarea mărită cu semnătura veche, este expirat cu o secundă, expiră chiar acum, este „gunoi”, „.abc”, „<expirare>.” fără semnătură, „NaN.abc” sau gol, atunci poarta îl tratează ca lipsă (redirecționare pe pagini, 401 pe `/api/graphql`).
- Dacă se cer `/parola`, `/parola/intra`, `/api/cron/clipuri`, `/_next/static/x.js` sau `/favicon.ico` fără cookie, atunci sunt permise; `/parolaX` și `/api/cronx` nu sunt scutite, iar `/api/cronx` fără cookie dă 401.
- Dacă producția nu are parolă, sau are parolă dar nu secret, sau secret dar nu parolă, sau parola e doar spații, sau secretul are mai puțin de 16 caractere, atunci `/`, `/api/graphql`, `/parola`, `/api/cron/clipuri` și `/consola` dau toate „indisponibil” (503), chiar și cu un cookie autentic dintr-o configurare veche.
- Dacă mediul este de dezvoltare, de test sau gol, fără parolă, atunci poarta este oprită și `/` și `/api/graphql` sunt permise.
- Dacă dezvoltarea are parolă dar nu secret, atunci poarta este pornită (cu secret derivat): `/` redirecționează, `/api/x` dă 401, iar un cookie semnat cu secretul derivat este acceptat.
- Dacă o cale este `/api/graphql`, `/api` sau `/api/x`, atunci este rută de date; `/apitest` și `/` nu sunt.

### 7.2 Grupul de teste „parola și cookie-ul”
- Dacă parola dată este egală cu cea așteptată, atunci compararea trece; cu un caracter lipsă, cu parola goală sau cu 5 000 de caractere, nu trece.
- Dacă două șiruri de octeți sunt egale, diferă într-un octet, diferă ca lungime sau sunt amândouă goale, atunci compararea în timp constant dă: egale, diferite, diferite, egale.
- Dacă un cookie semnat cu expirare „acum + 10” se verifică la „acum”, atunci este bun; la „acum + 10” este expirat; cu alt secret nu este bun; nedefinit nu este bun.
- Dacă întoarcerea după parolă este `/consola/juridic?x=1`, atunci rămâne ca atare; dacă este `//evil.example`, `https://evil.example`, `/\evil.example`, `/parola`, `/parola/intra`, `consola`, goală, nulă, nedefinită sau cu un salt de linie, atunci devine „/”.

### 7.3 Grupul de teste „limita de încercări”
- Dacă o adresă face 4 greșeli apoi a cincea, atunci nu este blocată înainte de a cincea și este blocată după ea (fereastra de 10 minute).
- Dacă o adresă are 5 greșeli, atunci altă adresă nu este blocată; la 10 minute minus o milisecundă prima este încă blocată; când trece momentul celei mai recente greșeli plus 10 minute, este liberă.
- Dacă o adresă are 4 greșeli și apoi intră cu succes (adresa se șterge), atunci o greșeală nouă nu o blochează.
- Dacă antetul `x-forwarded-for` are „9.9.9.9, 10.0.0.1”, atunci adresa este „9.9.9.9”; dacă are doar `x-real-ip` „8.8.8.8”, atunci „8.8.8.8”; fără niciunul, „necunoscut”.

### 7.4 Grupul de teste „formularul de parolă”
- Dacă se trimite parola bună cu `inapoi` = `/consola`, atunci răspunsul este 303 la `/consola`, cu un cookie semnat, `httpOnly`, `secure` (în producție) și `sameSite=lax`, valid.
- Dacă `inapoi` este `//evil.example`, atunci redirecționarea rămâne pe gazda site-ului.
- Dacă parola este greșită, atunci răspunsul este 303 la `/parola?eroare=1` (cu adresa completă de pe gazda cererii), fără cookie.
- Dacă o adresă face 5 greșeli, atunci a șasea cerere, chiar cu parola bună, primește 429 cu `Retry-After: 600`, fără cookie, cu pagina care conține banda „Demo HACKSTAGE”; o altă adresă cu parola bună primește 303.
- Dacă producția nu e configurată, atunci formularul dă 503; dacă dezvoltarea nu are parolă, atunci dă 303 fără cookie.

### 7.5 Grupul de teste „pagina de parolă: interfața” și „pagina de răspuns fără stil”
- Dacă se desenează cardul cu `back` = `/consola`, atunci formularul are metoda POST, ținta `/parola/intra`, câmpul `parola` de tip parolă, obligatoriu, cu cel mult 200 de caractere și completare „parola curentă”, și câmpul ascuns `inapoi` cu valoarea `/consola`.
- Dacă se desenează cardul fără eroare, atunci nu e inert, conține „Acces demo”, „Bine ai venit.”, „Parolă”, „Intră” și nu conține câmp de e-mail, Apple, Google sau „Ține minte”; nu are element cu rolul „alert”.
- Dacă se desenează cu eroare, atunci apare paragraful cu id `parola-eroare`, rol „alert”, cu „Parola nu este cea bună.”.
- Dacă se citesc fișierele paginii de parolă, atunci nu conțin liniuțe lungi de pauză.
- Dacă se citesc culorile paginii de răspuns, atunci fiecare valoare se găsește în fișierul de culori al sistemului de design.
- Dacă se desenează pagina de răspuns cu un titlu și un text, atunci conține titlul de nivel 1, textul, banda demo, meta „robots” = „noindex” și nicio liniuță lungă de pauză.

### 7.6 Grupul de teste „poarta cu cookie de rol”
- Dacă un client valid cere `/magazin`, atunci trece; `/consola` și `/` dau 403; `/api/altceva` dă 401; `/api/cron/clipuri` trece (scutit).
- Dacă fiecare din client, artist, echipă, organizator încearcă pagina proprie a fiecărui alt rol (client `/bilet/X`, artist `/artist/trupa-nisipul-canta`, echipă `/echipa`, organizator `/qr`), atunci primește 403; excepție: organizatorul pe `/echipa` trece.
- Dacă cookie-ul de rol este expirat, expirat chiar acum, cu ultimele două caractere schimbate, semnat cu altă cheie, cu rolul schimbat, „gunoi” sau gol, atunci `/magazin` redirecționează la `/parola?inapoi=%2Fmagazin` și `/api/graphql` dă 401.
- Dacă există cookie-ul parolei și alături un cookie de rol strâmb, atunci toate căile din listă sunt permise.
- Dacă se cere `/intra/client.-.0.1.abc` fără cookie, atunci poarta permite; `/intra` fără jeton redirecționează la `/parola?inapoi=%2Fintra`.
- Dacă producția nu are parolă sau secret, atunci `/magazin` cu un cookie de rol și `/intra/x` dau 503.

### 7.7 Grupul de teste „căile fiecărui rol”
- Dacă se încearcă fiecare cale din lista de probă a fiecărui rol (client, artist, echipă, organizator; plus postul și marketing din matricea de browser), atunci cele ale rolului sunt permise și toate celelalte din lista tuturor căilor sunt refuzate.
- Dacă un artist cere pagina altui act, un prefix al actului lui („…-extra”), un traseu cu „..”, sau are `sub` „-”, atunci este refuzat; un client care cere `/consola/../bilet/x` este refuzat.
- Dacă se cer paginile de pornire ale rolurilor, atunci sunt: client `/demo/client`, artist `/artist/trupa-nisipul-canta`, organizator `/control`, echipă `/echipa`.
- Dacă un post cere `/consola/oameni/64a.3.1.1` și `/consola/contracte/ctr-033`, atunci trece; dacă cere `/consola/oameni/64a.3/altceva`, `/consola/contracte`, `/consola/salarizare` sau `/consola/creierul`, atunci este refuzat. Clientul, artistul și echipa nu deschid niciuna din paginile de dosar; organizatorul le deschide.

### 7.8 Grupul de teste „jetoanele de rol”
- Dacă un jeton de artist cu epoca 3 se semnează și se verifică în timpul valabilității, atunci se citește înapoi cu rolul, actul și epoca 3.
- Dacă jetonul este verificat chiar la expirare, mult după, cu altă cheie, cu expirarea schimbată, cu rolul schimbat, cu actul schimbat, cu epoca schimbată de mână, cu un caracter în plus sau este „”, „gunoi”, „a.b.c.d.e”, „...” sau nedefinit, atunci este refuzat.
- Dacă un jeton de intrare se dă ca cookie de rol sau invers, atunci este refuzat; cookie-ul de rol propriu este bun până la expirare și refuzat după.
- Dacă un client are în sesiune e-mailul „Ana.Test@Example.test”, atunci cumpărătorul citit este „ana.test@example.test”; fără subiect („-”) sau la alt rol, cumpărătorul este nimic.

### 7.9 Grupul de teste „codurile QR”
- Dacă se fac codurile unei epoci, atunci sunt patru, în ordinea client, artist, organizator, echipă; al doilea segment al jetonului artistului este actul dat; fiecare are o frază de peste 20 de caractere.
- Dacă se desenează un cod QR pentru o adresă, atunci rezultatul este un SVG complet.
- Dacă se deschide un cod bun al fiecărui rol (client, artist `trupa-nisipul-canta`, organizator, echipă), atunci răspunsul este 303 la `/demo/client`, `/artist/trupa-nisipul-canta`, `/control`, `/echipa`; cookie-ul este `httpOnly` și `secure`, iar valoarea se verifică la rolul și subiectul cerute.
- Dacă codul este expirat cu 5 secunde, este „gunoi” sau are un caracter în plus, atunci răspunsul este 403 și nu pune cookie.
- Dacă se deschide un cod, se cer „Coduri noi”, apoi se deschide din nou același cod, atunci a doua oară este 403; un cod semnat cu epoca nouă dă 303.
- Dacă producția nu are parolă, atunci ruta de intrare dă 503.

### 7.10 Grupurile de teste „cine are voie la acțiuni” și „cine deschide ce pagină”
- Dacă acțiunea cere organizatorul, atunci numai proprietarul și organizatorul trec; fără sesiune nimeni; dacă cere echipă sau organizator, atunci trec echipa, organizatorul și proprietarul.
- Dacă nu se cere niciun rol, atunci proprietarul trece, fără sesiune nu.
- Dacă nu există sesiune, atunci nicio pagină nu se deschide.
- Dacă sesiunea este a proprietarului, atunci toate paginile din listă se deschid.
- Dacă sesiunea este a organizatorului, atunci se deschid pagina oricărui artist, orice bilet, orice comandă, orice participant, echipa, regia, QR și incidentul.
- Dacă sesiunea este a unui artist, atunci se deschide doar pagina actului lui; fără act, nimic.
- Dacă sesiunea este a unui client cu cumpărător, atunci se deschid doar biletul, comanda și participantul cumpărătorului; fără cumpărător, nimic.
- Dacă sesiunea este a echipei, atunci se deschide doar pagina echipei.

### 7.11 Grupul de teste „GraphQL pe operație”, „verificarea live” și gardele rezolvatorilor
- Dacă nu există sesiune, atunci orice operație dă 401; proprietarul poate rula orice mutație.
- Dacă un client, un artist sau o echipă apelează mutațiile consolei (mutarea unui slot, schimbarea unei reguli, pornirea lansării, decizia unui incident, pornirea unui scenariu) sau citirea cazurilor de suport și a documentelor, atunci sunt refuzate; organizatorul le poate apela.
- Dacă operația este ascunsă în alias, în fragment, în fragment inline, sau textul nu este GraphQL ori este gol, atunci este refuzată pentru client; `{ __typename currentStoreProducts { sku } }` este permisă.
- Dacă un client cere citirea live cu rolul „organizator”, atunci este refuzat, inclusiv când rolul vine dintr-o variabilă; cu rolul „client” este permis; un artist cu rolul „client” este refuzat; echipa cu „echipa” este permisă, cu „organizator” refuzată.
- Dacă un artist citește sau raportează pentru actul lui, atunci este permis; pentru alt act sau fără act, refuzat; clientul nu poate raporta.
- Dacă un client citește, alege sau întreabă pe biletul cumpărătorului lui, atunci este permis; pe biletul altcuiva, pe un cod inexistent, fără cumpărător sau ca artist, refuzat; citirea live fără subiect este permisă clientului.
- Dacă echipa preia sau termină o sarcină, atunci este permis; clientul și artistul sunt refuzați.
- Dacă un client cere citirea live pentru organizator, un artist pentru alt act, un client pentru biletul altcuiva sau cineva fără sesiune, atunci verificarea întoarce un refuz; proprietarul poate cere orice rol valid, dar nu un rol necunoscut.
- Dacă aceleași cereri ajung la rezolvator prin motorul GraphQL, atunci răspunsul nu are excepție, are evenimentele goale, `seq` 0 și un mesaj de eroare; organizatorul primește evenimente și nicio eroare.
- Dacă se apelează operația peretelui (și în fragment sau în operație cu nume), atunci este refuzată fiecărui rol, organizatorul inclus (403), cu 401 fără sesiune; proprietarul trece; peretele nu răspunde nimănui în afară de proprietar nici dacă cererea ar ajunge la rezolvator.
- Dacă operațiile structurii și ale hărții sunt apelate de client, artist sau echipă, atunci 403; fără sesiune 401; organizatorul și proprietarul trec; nici ascunse în alias sau fragment; rezolvatorii refuză singuri și nu schimbă nimic.
- Dacă comenzile regiei (pornire, pasul următor, oprire, lista scenariilor, scenariul curent) sunt apelate de client, artist, echipă sau fără sesiune, atunci întorc `NEAUTORIZAT` sau listă goală, fără excepție și fără schimbări; organizatorul și proprietarul le pot folosi.
- Dacă decizia unui incident este cerută de client, artist, echipă sau fără sesiune, atunci rezultatul este `NEAUTORIZAT`, nimeni nu este anunțat, raportul rămâne „nou” și nu se creează sarcini; organizatorul și proprietarul pot hotărî; anunțul și opțiunile nu se citesc de alte roluri.
- Dacă un client alege pentru biletul cumpărătorului lui, atunci este permis, pentru al altuia nu; echipa și organizatorul preiau sarcinile echipei, clientul și artistul nu.
- Dacă raportul vine de la artistul altui act, de la client sau fără sesiune, atunci este refuzat și nu se scrie nimic; artistul actului și proprietarul pot raporta.

### 7.12 Grupul de teste „paginile și acțiunile își verifică sesiunea”
- Dacă se citesc fișierele paginilor cu date ale unei persoane sau ale unui rol (artist, bilet, comandă, participant, echipă, regie, perete, incident, control, semnale, punct, departament, post, structură, decizii, firme, contracte, facturi, bugete, stoc, salarizare, venituri, parteneri, raport), atunci fiecare cheamă verificarea de vizualizare cu pagina potrivită.
- Dacă se citește pagina `/qr`, atunci cheamă verificarea de vizualizare în pagină, nu doar în matricea de căi.
- Dacă se citesc fișierele acțiunilor de server (artist, incident, echipă, qr, alegerea biletului, `/demo/client`, regie, acțiunile paginii de resetare, punct, structură, decizii, facturi, contracte, stoc), atunci fiecare cheamă verificarea corespunzătoare (artist, organizator, echipă sau organizator, biletul, client, proprietar).

### 7.13 Grupul de teste „antete și încadrare”
- Dacă se citește configurația antetelor, atunci există o singură regulă, pe orice cale; nu conține `X-Frame-Options`; `Content-Security-Policy` este exact „frame-ancestors 'self'”.
- Dacă se citesc celelalte antete, atunci `X-Robots-Tag` este „noindex, nofollow”, `X-Content-Type-Options` „nosniff”, `Referrer-Policy` „strict-origin-when-cross-origin”.
- Dacă se apelează ruta GraphQL cu JSON obișnuit, atunci răspunde; nu pune antete CORS nici la OPTIONS, nici la POST; un POST care nu e JSON dă 415 fără să execute mutația; o cerere de peste 1 000 000 de octeți, declarată sau nu, dă 413; o mutație prin GET dă 405; o eroare neașteptată nu iese ca text brut cu cale de fișier; mai multe operații într-o cerere dau 400; o cerere fără interogare dă 400.
- Dacă producția nu are `SCENA_QUEUE_SECRET` și nici `SCENA_SESSION_SECRET`, atunci secretul biletelor de coadă nu cade pe cel public de dezvoltare: aruncă o eroare; cu secretul sesiunilor este derivat de 64 de caractere, diferit de cel de dezvoltare; cu `SCENA_QUEUE_SECRET` propriu se folosește acela; un bilet semnat cu secretul de dezvoltare nu se verifică în producție.
- Dacă un document este mai mare decât limita de text, atunci este refuzat cu codul `DOCUMENT_TOO_LARGE` și nu se salvează nimic.

### 7.14 Grupul de teste „semnul de perete nu contează”
- Dacă se adaugă semnul `?in=perete` la o adresă, atunci apare o singură dată și restul adresei se păstrează (inclusiv `#`); semnul este recunoscut doar cu valoarea „perete”.
- Dacă aceeași sesiune cere aceeași pagină cu și fără semn, atunci verificarea de vizualizare dă același răspuns pentru fiecare sesiune și pagină.
- Dacă poarta decide pentru parolă, client, artist, organizator, echipă sau fără sesiune pe `/regie/perete`, `/regie`, `/consola`, `/artist/trupa-nisipul-canta`, `/echipa`, `/program`, `/bilet/abc`, `/api/graphql`, atunci decizia este aceeași cu sau fără semn.
- Dacă se citesc fișierele de acces (poarta, sesiunea, verificările, jetoanele, matricea, operațiile, ruta de intrare), atunci niciunul nu citește semnul sau parametrii de adresă.

### 7.15 Grupul de teste „scutiri: ingest, punte, cron”
- Dacă se cer `/api/ingest/events`, `/api/ingest/health`, `/api/ingest/reference` fără cookie, atunci poarta permite; `/api/ingestx`, `/api/ingest-x/events`, `/api/regie/emitator`, `/api/graphql`, `/consola/surse` nu sunt scutite; `/api/ingestx` și `/api/regie/emitator` dau 401.
- Dacă producția nu are parola configurată, atunci nici ingest nu se servește (503).
- Dacă se cer `/api/punte/mesaj` și `/api/punte/mesaj/3f0c8a5e-0000-4000-8000-000000000000` fără cookie, atunci poarta permite.
- Dacă se cer vecinii (`/api/punte`, `/api/punte/`, `/api/punte/altceva`, `/api/punte/mesaj/`, `/api/punte/mesaj/a/b`, `/api/punte/mesajx`, `/api/punte/mesaj/..`, `/api/punte/mesaj/..%2Fgraphql`, `/api/punte/mesaj/%2e%2e`, `/api/punte/mesaj/a;b`), atunci niciunul nu este scutit și nu este permis; `/api/punte/altceva` dă 401.
- Dacă ruta cron nu are `CRON_SECRET` (gol, spații), atunci dă 503 și nu face nimic, și fără antet; cu secret greșit, fără antet, cu secretul fără „Bearer”, cu „Basic” sau cu secretul urmat de alte caractere dă 401; cu secretul bun dă 200 și un obiect cu numai numere (cheile `campaigns`, `clips`, `failed`, `flagged`, `snapshots`, `studioFilesRemoved`).
- Dacă se compară secrete, atunci „a” și „a” sunt egale, „a” și „b” nu, „a” și „aa” nu; „Bearer abc” și „bearer abc” dau „abc”, „Bearer” și nul dau nimic.

### 7.16 Grupul de teste „trecerea de la platformă: jetonul”
- Dacă un emitent semnează un jeton bun, atunci verificarea îl primește cu exact câmpurile semnate; are exact cele șapte câmpuri, `exp` minus `iat` = 60, `aud` = `scena`, `v` = 1.
- Dacă se decodează jetonul, atunci conține exact câmpurile `v` = 1, `iss` = `demo-platform`, `aud` = `scena`, `sub` = 64 de cifre hex, `iat`, `exp` = `iat` + 60 și `jti`, și niciun e-mail sau nume.
- Dacă semnătura are un caracter schimbat, e cu cheia altcuiva, e tăiată sau lipsește, atunci este „semnătură greșită”; dacă `customer_ref` este schimbat în conținut, la fel.
- Dacă `sub` este un e-mail, „ZZZ”, are 31 sau 66 de caractere, are litere mari sau este gol, atunci „revendicări greșite”, chiar semnat corect.
- Dacă verificarea are loc la `iat + 59`, atunci jetonul este bun; la `iat + 60` și mai târziu „expirat”; la `iat − 6` „încă nevalid”; la `iat − 5` bun; un jeton cu `exp` = `iat + 600` sau cu `exp` = `iat` este „prea lung”.
- Dacă `aud` este „alta-aplicatie” sau „Scena”, atunci „audiență greșită”; `v` = 2 sau 0 „versiune neacceptată”; `v` = „1” text „revendicări greșite”.
- Dacă lipsește `jti`, se adaugă un câmp `email`, `jti` este „scurt”, conținutul este o listă sau `iss` din conținut diferă de cel din fața jetonului, atunci refuzat („revendicări greșite” respectiv „emitent nepotrivit”).
- Dacă emitentul nu este printre cele cunoscute, chiar cu semnătură corectă cu o cheie pe care aplicația nu o are, atunci „emitent necunoscut”.
- Dacă jetonul este nedefinit, nul, gol, „gunoi”, „a.b”, „a.b.c.d”, „demo-platform..”, „Demo Platform.x.y” sau de peste 1 024 de caractere, atunci „malformat”.
- Dacă `SCENA_ISSUER_KEYS` lipsește, e gol, e spații, nu e JSON, e „[]”, e un șir între ghilimele sau e „{}”, atunci nu există nicio cheie și verificarea dă „nepornit”.
- Dacă o cheie are 31 de caractere, un nume de emitent este „Nume Rau” sau o valoare este un număr, atunci acea intrare este ignorată; rămâne `demo-platform` cu cheia lui.
- Dacă același jeton se folosește de două ori, atunci a doua oară este refuzată; alt `jti` trece; același `jti` la alt emitent trece.
- Dacă se notează un jeton, atunci în magazie rămâne un rând cu `id` = emitent și `jti`, `exp` și momentul folosirii, fără `customer_ref`; după ce trec expirarea și 5 secunde, rândul se șterge la următoarea notare.
- Dacă se face „Pornește de la zero” după folosirea unui jeton, atunci acel jeton rămâne folosit.

### 7.17 Grupul de teste „trecerea de la platformă: ruta”
- Dacă un jeton bun, pentru un cumpărător cu comandă, se trimite cu `inapoi` = `/bilet/<cod>`, atunci răspunsul este 303 la acel bilet, cu cookie `httpOnly`, `secure`, `sameSite=lax`, valoarea verificându-se ca (client, e-mailul cumpărătorului codificat), și `Cache-Control: no-store`.
- Dacă nu se dă `inapoi`, atunci 303 la `/demo/client`.
- Dacă `inapoi` este orice țintă din 6.2 (adresă întreagă, „//”, „\”, „javascript:”, „data:”, gazdă care doar începe la fel, `/consola/integrare`, `/control`, `/regie`, `/../consola`, `/bilet/../consola`, caracter nul), atunci 303 pe același site la `/demo/client`.
- Dacă același jeton se trimite a doua oară, atunci 403 fără cookie, cu titlul „Trecerea a fost folosită deja” și `lang="ro"`; cu limba „en” titlul englezesc și `lang="en"`, fără textul românesc.
- Dacă semnătura are un caracter schimbat, cheia e străină, jetonul e expirat (emis acum 120 de secunde), este „gunoi” sau gol, atunci 403 fără cookie; cel expirat arată „Trecerea a expirat”; jetonul bun trimis după aceste refuzuri încă merge (nu a fost consumat).
- Dacă `customer_ref` nu există în magazie, atunci 403 „Cue Drop nu cunoaște contul”, fără cookie, iar jetonul nu e notat ca folosit.
- Dacă într-un jeton se pune `customer_ref` al altui cumpărător, atunci 403 fără cookie.
- Dacă `SCENA_ISSUER_KEYS` este gol, „{}”, nu e JSON sau are o cheie scurtă, atunci 503 „Trecerea nu este pornită”, fără cookie, cu orice jeton; dacă lipsește secretul sesiunilor, 503.
- Dacă se examinează răspunsurile, antetele și rândul de jurnal, atunci nu conțin cheia emitentului, secretul sesiunilor, jetonul, `customer_ref` sau e-mailul; jurnalul are cel puțin un rând de refuz.
- Dacă ruta primește GET, atunci 405 cu `Allow: POST`, fără cookie.
- Dacă ruta primește JSON în loc de formular, sau un formular cu 5 000 de caractere în plus, atunci 403, fără cookie.

### 7.18 Grupul de teste „trecerea de la platformă: acțiunea stand-in”
- Dacă proprietarul cere jetonul pentru o comandă existentă, atunci primește un jeton bun pentru `customer_ref` al cumpărătorului, cu `iss` = `demo-platform`, `aud` = `scena`, și cu ținta pagina biletului; jetonul nu conține e-mailul.
- Dacă clientul cumpărătorului cere jetonul, atunci îl primește; clientul altui cumpărător, o sesiune de organizator și cineva fără sesiune primesc „Comanda aceasta nu este a sesiunii tale.”.
- Dacă comanda nu există, atunci „Comanda aceasta nu există.”; dacă lipsește cheia emitentului, atunci „Trecerea nu este pornită pe acest server: lipsește cheia emitentului (SCENA_ISSUER_KEYS).”; în ambele cazuri nu se semnează nimic.

### 7.19 Grupurile de teste „antetul după rol” și „paginile de dosar”
- Dacă se construiesc legăturile antetului pentru client fără cumpărător, client cu cumpărător, artist, echipă, organizator, post fără link și post cu link, cu și fără un cod de bilet, atunci cel puțin o adresă există și fiecare trece de poarta acelui rol.
- Dacă se construiesc legăturile antetului pentru orice rol, atunci pagina „Start” este nulă și nici „/”, nici `/bilete` nu apar; proprietarul păstrează sigla spre „/”, „Start” spre `/start`, consola spre `/control` și contul spre `/bilete`.
- Dacă un cumpărător are bilet, atunci „Contul meu” duce la `/bilet/<cod>`; fără bilet la `/demo/client`; un artist nu are „Contul meu”.
- Dacă un post cere dosarul unei persoane, atunci îl deschide, împreună cu pagina unui contract; nu deschide nimic de sub ele, nici lista contractelor, salarizarea sau Creierul; clientul, artistul și echipa nu le deschid, organizatorul da.

### 7.20 Grupul de teste „cumpărătorul sintetic”
- Dacă un vizitator nou cumpără biletul de o zi, atunci cumpărătorul are e-mail de forma „prenume.nume.număr@example.test”, biletul este al produsului de o zi, valabil pe 2027-07-08 și marcat sintetic, fanul are numele cumpărătorului și este sintetic, comanda este sintetică și biletul se regăsește după e-mail.
- Dacă 40 de vizitatori cumpără deodată, atunci toate cele 40 reușesc, cu 40 de e-mailuri distincte, 40 de bilete distincte, peste 20 de nume distincte, stocul scade cu 40 și fiecare are exact un bilet.
- Dacă produsul de o zi lipsește (magazie goală), atunci eroarea are codul `NO_DAY_TICKET`; dacă stocul este 0, atunci cumpărarea eșuează fără excepție.

### 7.21 Scenariul de browser 01 „Poarta cu parolă și limba”
- Dacă un vizitator fără sesiune cere `/magazin`, atunci ajunge la o adresă care se potrivește cu `/parola?inapoi=%2Fmagazin`, iar `/api/raport` fără sesiune dă 401.
- Dacă se trimite o parolă greșită, atunci adresa devine `/parola?eroare=1`, câmpul `parola` este vizibil, elementul `#parola-eroare` are textul „Parola nu este cea bună.”, iar `/start` încă duce la `/parola`.
- Dacă se trimite parola corectă, atunci omul ajunge la `/magazin` cu un titlu de nivel 1 vizibil; după ștergerea cookie-urilor, `/magazin` duce iar la formular și, cu parola trimisă prin tasta Enter în câmp, înapoi la `/magazin`.
- Dacă omul este intrat, pe `/start` titlul este „De aici începe prezentarea”; după schimbarea limbii pe EN titlul devine „Start the presentation here”, rămâne la reîncărcare, pe `/magazin` titlul este „Tickets”, butonul EN este marcat ales pe orice pagină; după revenirea pe RO titlul revine.

### 7.22 Scenariul de browser 14 „Matricea de acces”
- Dacă un context de browser are doar cookie-ul de rol al unui client (cu cumpărător), artist (`duo-umbrela-rosie`), echipă, organizator sau post (Director general), atunci fiecare cale „da” din 4.9 nu este blocată (nu 403 pe pagini, nu 401 pe `/api`), fiecare cale „nu” dă 403 pe pagini și 401 pe `/api`, iar lista de căi a domeniului spune la fel ca browserul.
- Dacă proprietarul (parola) cere `/start`, `/magazin`, `/consola/juridic`, `/control`, `/qr`, `/artist/duo-umbrela-rosie`, `/eu`, atunci niciuna nu este blocată.
- Dacă un context fără cookie cere `/start`, `/magazin`, `/consola/juridic`, `/control`, atunci primește 307 spre `/parola`; `/api/graphql` și `/api/raport` dau 401; `/parola` dă 200; `/api/ingest/health` fără cheie dă 401 (de la rută, nu o redirecționare).
- Dacă un cookie de rol este fals, expirat, semnat cu altă cheie, cu rolul schimbat („organizator” înlocuit cu „client”) sau „organizator.-.99999999999.abcdef”, atunci `/control` duce la `/parola` (307); un cookie bun lasă `/control` să treacă.
- Dacă un client cere `/magazin/%2e%2e/consola`, `/magazin/%2E%2E/control` sau `/magazin/..%2fconsola`, atunci primește 403.
- Dacă un post fără drept (post `F2`) deschide `/consola/departament/dep-01` sau `/consola/venituri` în română sau engleză, atunci pagina arată elementul `not-found` cu titlul „Pagina nu există” / „Page not found”, textul „Adresa nu există sau nu e deschisă pentru rolul tău.” / „This address does not exist, or it is not open to your role.”, butonul `not-found-home` cu „Înapoi la pagina ta” / „Back to your page” care duce la `/control`; pagina nu conține „This page could not be found”, nici „404” singur pe un rând, nici „Direcția generală”.
- Dacă proprietarul cere `/nu-exista-asa-ceva`, atunci primește starea 404 cu aceeași pagină și butonul `not-found-home` duce la `/start`.

### 7.23 Scenariul de browser 28 „Trecerea clientului de la platformă”, partea acestui modul
- Dacă un cumpărător apasă pe pagina comenzii butonul „Intră în Cue Drop din contul platformei (simulat)”, atunci formularul se trimite prin POST la `/intra/platforma` cu câmpurile `jeton` (trei segmente) și `inapoi` = `/bilet/<cod>`, adresa trimisă nu are parametri, nicio adresă vizitată nu conține jetonul sau e-mailul, conținutul decodat al jetonului nu conține „@”, browserul ajunge pe pagina biletului și are un cookie `httpOnly` care se verifică ca (client, e-mailul codificat); consola browserului nu are erori.
- Dacă același link se trimite a doua oară, atunci este refuzat, în română și în engleză, iar un GET pe rută nu face nimic.
- Dacă pagina comenzii este în engleză, atunci butonul și nota sunt în engleză.

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește modulul 01 al aplicației Cue Drop, „Poarta cu parolă, roluri, coduri QR și siguranța site-ului”, exact după fișierul „Modulul 01”. Este primul modul: nu depinde de niciun altul. Pagina `/qr`, epoca codurilor și lista linkurilor de post au nevoie de magazia de date (modulul 02); până ea există, ține contorul epocii (secțiunea 4.5) și lista de linkuri într-o structură în memorie cu aceeași formă, iar când apare magazia, mută-le acolo fără să schimbi nicio regulă. Folosește stack-ul și convențiile din „02-stack-si-conventii”, aspectul din „03-design” (culorile paginilor scurte de răspuns), entitățile din „04-date” și matricea din „05-roluri-si-acces”; declară în lista de biblioteci cele două biblioteci noi (desenarea codurilor QR, citirea documentelor GraphQL) conform Art. 5.3.
>
> Lucrează în ordinea aceasta și oprește-te după fiecare pas ca să rulezi testele:
>
> 1. **Semnarea și jetoanele** (secțiunile 4.1 până la 4.3, 5.12 și regulile POA-07 până la POA-13): HMAC-SHA256 cu criptografia platformei web, base64url fără completare, compararea în timp constant, cele cinci prefixe diferite, expirarea strictă. Scrie testele din 7.2 și 7.8.
> 2. **Configurarea și decizia porții** (POA-02 până la POA-06, secțiunea 5.2): modurile „oprită”, „pornită”, „stricată”; căile scutite exact ca în POA-04; răspunsurile din 3.2 (307, 401, 403, 503); antetul de cerere cu calea. Scrie testele din 7.1 și 7.6.
> 3. **Matricea de căi pe rol** (secțiunea 4.8, POA-05, POA-22, POA-14, POA-15, POA-47): normalizarea căii (decodare, fără „/” la final, segmente cu puncte refuzate), prefixele fiecărui rol, casele rolurilor. Scrie testele din 7.7 și 7.19.
> 4. **Pagina `/parola` și formularul** (secțiunile 3.1 și 5.3, POA-08, POA-19, POA-28, POA-29, secțiunea 5.9): cardul cu textele RO și EN exact cum sunt date, `POST /parola/intra`, limitatorul de încercări în memorie (5 greșeli în 10 minute pe adresă), cele patru stări de răspuns. Scrie testele din 7.2 până la 7.5.
> 5. **Intrarea cu cod QR** (secțiunea 5.4, POA-10, POA-15 până la POA-18): `GET /intra/<jeton>` cu verificările în ordinea din tabel, paginile scurte de refuz din 3.2, cookie-ul de rol de 12 ore, casa departamentului pentru posturi. Scrie testele din 7.9.
> 6. **Verificările de sesiune** (secțiunea 5.7, POA-23, POA-24, POA-40, POA-42, pagina din 3.4): identitatea apelantului, verificarea „poate vedea” pe pagini cu tabelul de scopuri, verificările pentru acțiuni, pagina „nu există”, cheia limitelor pe sesiune (POA-20). Scrie testele din 7.10, 7.12 și părțile paginii „nu există” din 7.22.
> 7. **Garda operațiilor GraphQL** (secțiunea 5.8, POA-26, POA-27): citirea câmpurilor de rădăcină (alias, fragment, fragment inline), listele pe rol, restricțiile pe argumente, verificarea citirii live. Scrie testele din 7.11.
> 8. **Pagina `/qr`** (secțiunea 3.3, POA-16, POA-17, POA-44, POA-45, secțiunea 5.6): patru coduri, trei posturi gata, alegerea departamentului și a postului, linkurile de telefon cu expirare și oprire, actul artistului, „Coduri noi” cu dialogul de confirmare. Folosește datele din 4.9.
> 9. **Antetele** (secțiunea 5.10, POA-34, POA-35, POA-38) și **scutirile de mașini** (7.13 până la 7.15).
> 10. **Trecerea de la platformă** (secțiunile 4.6 și 5.5, POA-30 până la POA-33, POA-36, POA-37) și **cumpărătorul sintetic** (secțiunea 5.11, POA-39, POA-46). Scrie testele din 7.16 până la 7.18 și 7.20, apoi scenariile de browser din 7.21 până la 7.23.
>
> Când o regulă pare neclară, caută întâi în secțiunea 6.3 („Precizări”): acolo sunt răspunsurile verificate, iar ele au prioritate.
>
> Reguli care nu se negociază: nicio parolă, cheie sau secret în cod, în răspunsuri, în jurnale sau în fișiere (POA-41); parola nu se stochează; semnăturile se compară în timp constant; un refuz nu spune ce parte a fost greșită (POA-36); poarta nu depinde de niciun parametru de adresă în afară de calea întoarcerii (POA-38); o pagină care nu e a sesiunii arată pagina „nu există”, nu „e al altcuiva” (POA-40); un rol nu devine niciodată proprietar (POA-01); nu pune liniuțe lungi de pauză în niciun text de interfață; textele RO și EN se copiază exact din fișier.
>
> Scrie teste automate pentru fiecare propoziție „Dacă …, atunci …” din secțiunea 7, folosind exact datele din 4.9. Modulul e gata când toate trec, iar scenariile de browser din 7.21 până la 7.23 merg în browser.

## 9. Prioritate la demo

**Obligatoriu.** Fără poartă nu intră nimeni în aplicație, iar rolurile și codurile QR sunt ceea ce permite juriului să se vadă „ca client”, „ca artist”, „ca organizator”, „ca post” scanând un cod de pe proiector. Toate celelalte module presupun rolurile și tabelul de pornire din 4.4.

Dacă timpul e scurt, ordinea de tăiere (de la ce se păstrează sigur la ce se lasă):

| Nivel | Ce intră | Timp estimat cu AI |
|---|---|---|
| Minim (obligatoriu) | semnarea (parolă, rol, jeton de intrare), decizia porții cu căile scutite, matricea de căi pe rol, `/parola` cu formularul, cookie-ul de rol, `GET /intra/<jeton>` cu cele trei refuzuri, pagina „nu există”, verificările de pagină și de acțiune, antetele de bază, o pagină `/qr` cu cele patru coduri și „Coduri noi” | 3 ore |
| Bun (important) | limitatorul de încercări cu 429, garda operațiilor GraphQL pe rol și argumente, codurile de post cu linkuri de telefon (expirare, oprire, casa departamentului), cele trei posturi gata și alegerea de departament, actul artistului, dialogul de confirmare, cookie-ul clientului cu cumpărătorul, cumpărătorul sintetic | plus 2 ore |
| Complet (bonus) | trecerea clientului de la platformă (jeton de un minut, o singură folosire, paginile de refuz în RO și EN), toate testele din 7, scenariile de browser 01, 14 și 28, paginile scurte de răspuns cu culorile verificate față de sistemul de design, verificarea antetului după rol pentru fiecare rol | plus 2 ore |
