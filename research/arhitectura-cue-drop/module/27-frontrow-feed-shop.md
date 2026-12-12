# Modulul 27: Frontrow, feedul de linkuri, clasamentul și magazinul de premii

Prioritate la demo: **bonus**. Depinde de: [26 Frontrow: contul fanului, misiuni, panoul organizatorului](26-frontrow-nucleu.md). Folosește și: [01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md) (sesiunea de fan este o sesiune de rol „client”), [02 Magazia de date](02-magazie-date.md) (colecția `frontrow` și colecția `outbox`), [03 Cadrul aplicației](03-cadru-limba-tur.md) (limba RO/EN, componentele de pagină, bara de file), [04 Start, ghid de testare și „Pornește de la zero”](04-start-reset.md) (datele demo Frontrow, secțiunea 4.15), [14 Acreditări, poarta de acces și oamenii de pe teren](14-acreditari-poarta-teren.md) (insigna de demo făcută la aprobarea unui premiu), [22 Integrare și ingestie](22-integrare-ingestie.md) (intenția `grant_ticket`), [24 Magazin de bilete, coș și plată simulată](24-magazin-cos-plata.md) (comenzile din care se vede dacă un fan are bilet).
Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).

Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; unde dicționarul are și varianta engleză, ea este dată după „EN:”. `<...>` într-un șablon este un loc rezervat, descris în cuvinte. Numele cu litere mici și liniuță jos (de exemplu `feed_reply`, `fan_id`) sunt nume de câmpuri, de valori stocate sau de coduri de eroare, adică denumiri pe care le alegem noi; nu sunt cod. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. „Postare de feed” înseamnă o legătură spre o postare de pe TikTok, Instagram sau YouTube; aplicația nu stochează și nu încarcă niciodată conținutul postării. „Fan” este profilul Frontrow al unui om (modulul 26). „Punct” este o unitate din jurnalul de puncte (modulul 26). „Organizator” include proprietarul care acționează ca organizator. Cifrele de la „Datele demo exacte” (secțiunea 4.8) sunt cele din momentul de referință al testelor: marți 1 decembrie 2026, ora 10:00 UTC (12:00 în București, săptămâna ISO 2026-W49). Pe tot parcursul fișierului „modulul 26” este nucleul Frontrow (cont, intrare, misiuni, panoul fanului, coada de aprobare, exportul); acest modul adaugă peste el feedul, clasamentul, magazinul de premii și, în consola organizatorului, filele „Feed” și „Premii” și blocul de bonus din „Rezultate”.

## 1. Scop

Acest modul este partea „ușoară” a Frontrow: fanul nu face un clip, ci primește puncte mici pentru că reacționează la postări, își vede locul și schimbă punctele pe premii.

1. **Feedul** (`/frontrow/feed`): un șir vertical de cărți, câte una pe ecran, fiecare cu un link spre o postare de pe TikTok, Instagram sau YouTube. Sursele sunt postările artiștilor, adăugate de organizator, și postările aprobate ale fanilor de la misiuni (modulul 26). Aplicația nu încorporează nimic de pe rețele: arată numele, rețeaua și textul ținut de noi, iar un buton deschide postarea într-o filă nouă.
2. **Puncte pentru răspuns**: 5 puncte când fanul confirmă că a răspuns la o postare (butonul „Am răspuns”), o singură dată pe postare și pe fan, cel mult 10 postări cu puncte pe zi (50 de puncte), ziua calendaristică fiind cea din București. Peste plafon gestul merge și dă 0 puncte. Verificarea este simulată și spune asta pe ecran.
3. **Legarea simulată a conturilor de rețea** („Leagă contul”): fanul scrie numele contului lui de TikTok, Instagram sau YouTube. Se verifică doar forma numelui; nimic nu iese din aplicație. Fără cont legat pe rețeaua postării, răspunsul este refuzat.
4. **Gestionarea feedului de către organizator** (`/consola/frontrow?vedere=feed`): formular cu artist, link (https, doar de pe cele trei rețele) și text scurt, plus lista postărilor din feed.
5. **Clasamentul** (`/frontrow/clasament`): pe fiecare artist, pe „Săptămâna asta” și „Tot timpul”, primii 20 de fani și locul fanului curent chiar dacă e mai jos. Contează doar punctele câștigate pentru acel artist. **Bonusul de săptămână** (500, 300, 150 de puncte pentru locurile 1, 2 și 3) îl acordă organizatorul, o dată pe artist și pe săptămână, din „Rezultate” în consolă.
6. **Magazinul de premii** (`/frontrow/shop`): patru premii de demo (un tricou care se dă pe loc și trei cereri: bilet la festival, meet and greet, acces backstage). La o cerere punctele sunt blocate până decide organizatorul (fila „Premii” din consolă); aprobarea scade punctele și, pentru bilet, meet and greet și backstage, face o acreditare de demo în Scena; refuzul întoarce punctele și locul de pe stoc. Organizatorul poate marca un premiu „doar pentru posesori de bilet”.

### Non-scopuri

- Nu se postează nimic pe rețele reale și nu se citește nimic de pe ele (nici aprecieri, nici comentarii, nici vizualizări). Like-ul și repostul nu dau puncte și nu se verifică.
- Nu se face autentificare la rețele (OAuth, parolă): „Leagă contul” este un nume scris de fan.
- Nu se încorporează niciun cadru, video, script sau imagine de pe TikTok, Instagram sau YouTube.
- Nu se emite niciun bilet, acces sau obiect real: premiile sunt de demo. Nu se trimite e-mail sau SMS și nu se plătește nimic.
- Organizatorul nu poate modifica sau șterge o postare de feed după ce a adăugat-o (modulul nu are editare sau ștergere).
- Fanii nu pot adăuga postări în feed ei înșiși: o postare de fan apare doar prin aprobarea unei misiuni (modulul 26).
- Nu există like, comentariu sau salvare în aplicație. Liniile vechi de apreciere și comentariu (din versiunea anterioară a feedului) pot exista în jurnalul unei instalări mai vechi și se citesc în continuare, dar nimic nu mai scrie asemenea linii.
- Misiunile, trimiterea dovezii, coada de aprobare a postărilor, vizualizările model, nivelurile, invitațiile, panoul fanului, legarea profilului de contul de client și exporturile CSV sunt în [26 Frontrow](26-frontrow-nucleu.md).
- Panoul artistului (`/artist/<act>/misiuni`) citește aceleași totaluri de feed, dar ecranul lui nu face parte din acest modul.
- Nu se construiește un editor de premii: stocul, prețurile și nivelurile minime sunt cele din datele demo; singurul comutator al organizatorului pe un premiu este „doar pentru posesori de bilet”.

## 2. Cine îl folosește

Rolurile și sesiunile sunt în [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și în [01 Poarta](01-poarta-roluri-qr.md). Un fan este o sesiune de rol „client” al cărei subiect numește profilul Frontrow (nu un e-mail de cumpărător). Un cumpărător conectat cu profil Frontrow legat de cont este tratat ca fan.

| Rol | Acces | Ce vede / face | Limite |
|---|---|---|---|
| Vizitator cu parola de site (proprietarul, fără sesiune de fan) | citire | Vede feedul, clasamentul și magazinul. Fiecare card de feed are butonul „Intră ca fan”; nu poate confirma răspunsuri, lega conturi sau cere premii. În magazin vede cardurile fără butoane și un card „Intră ca fan ca să iei premii.” | Nu primește punctele nimănui. Proprietarul nu este fan. |
| Fan (sesiune „client” cu profil) | feed, clasament, shop, „Panoul meu” | Confirmă răspunsuri („Am răspuns”), leagă conturi simulate, vede clasamentul cu locul lui marcat, ia sau cere premii. | Vede doar propriile cereri și propriile puncte. Nu poate răspunde la propria postare. |
| Cumpărător conectat, fără profil Frontrow | citire | Ca vizitatorul: nu are profil, deci nu poate confirma răspunsuri sau cere premii (acțiunea întoarce „Rolul tău nu poate face asta.”). | Își face profilul pe `/frontrow` (modulul 26). |
| Organizator (și proprietarul ca organizator) | consola `/consola/frontrow` | Adaugă postări în feed, acordă bonusul de săptămână, aprobă sau refuză cereri de premii, pornește sau oprește „doar pentru posesori de bilet”. | Nu poate deschide zona fanului: orice `/frontrow/...` întoarce 403 pentru rolul organizator. Nu poate confirma răspunsuri sau cere premii. |
| Artist (sesiune „artist”) | doar actul lui | Nu are acces la `/frontrow/...` (403) și nici la `/consola/frontrow` (403). Își citește totalurile de feed pe pagina lui (modulul 26). | Nu poate adăuga postări în feed. |
| Echipă, post, alte roluri | niciun acces | 403 pe `/frontrow/...` și pe `/consola/frontrow`. | nu are niciun drum prin poartă |
| Fără nicio sesiune | redirect la pagina de parolă | Ca pentru orice pagină (modulul 01). | nu se vede nimic |

Matricea domeniului, ca regulă unică (vezi FRF-49): vizitatorul fără profil poate doar să vadă feedul, clasamentul, magazinul și misiunile; fanul (rolul „membru”) poate în plus confirma răspunsuri, lega conturi și cere premii; organizatorul poate adăuga postări în feed, acorda bonusul și decide cereri; artistul poate vedea feedul, clasamentul și magazinul prin domeniu, dar nu are drum prin poartă spre paginile fanului.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (6), capturate din aplicația de referință:

- [/frontrow/clasament · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=118-2) · 1440x900 · pagina 07 Frontrow
- [/frontrow/feed · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=117-2) · 1440x900 · pagina 07 Frontrow
- [/frontrow/shop · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=119-2) · 1440x1484 · pagina 07 Frontrow
- [/frontrow/clasament · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=128-2) · 375x812 · pagina 07 Frontrow
- [/frontrow/feed · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=127-2) · 375x812 · pagina 07 Frontrow
- [/frontrow/shop · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=129-2) · 375x1728 · pagina 07 Frontrow
<!-- figma-end -->

Elementele comune ale zonei fanului (antetul Scena, bara de file Frontrow, banda „Demo”) sunt în [26 Frontrow](26-frontrow-nucleu.md) și [03 Cadrul](03-cadru-limba-tur.md). Pe un ecran sub 768 px lățime („telefon”) navigarea Frontrow este bara de file de jos cu cinci locuri; pe ecran lat sunt file tip pastilă sub antet. Fila curentă are `aria-current="page"`. Filele din domeniul acestui modul sunt „Feed” (EN: „Feed”), „Clasament” (EN: „Leaderboard”; pe telefon eticheta scurtă „Clasament”, EN „Board”) și „Shop” (EN: „Shop”). Titlul documentului: „Feed Frontrow” (EN: „Frontrow feed”), „Clasament Frontrow” (EN: „Frontrow leaderboard”), „Shop Frontrow” (EN: „Frontrow shop”), după regula de titluri din modulul 03.

### 3.1 `/frontrow/feed`: feedul

**Scop**: să parcurgi postările una câte una și să primești 5 puncte pentru fiecare răspuns confirmat.

**Parametru**: `?artist=<slug>` (de exemplu `sera-voinic`); un slug necunoscut sau absent înseamnă „Toți artiștii”.

**Structura paginii** (o pagină îngustă, „fără umplutură jos”, a cărei înălțime este exact cât ecranul: vezi FRF-21). De sus în jos:

| Nr. | Element | RO | EN | Poziție | Acțiune / observații | data-testid |
|---|---|---|---|---|---|---|
| 1 | Titlul paginii | „Feed” | „Feed” | Ascuns vizual (doar pentru cititoarele de ecran), titlu de nivel 1 | nimic | |
| 2 | Bara de sus (un rând) | | | Sus | Conține filtrul, contorul zilei (doar pe telefon) și butonul „i” | |
| 2a | Filtru pe artist (file cu derulare orizontală), eticheta grupului „Artist” | „Toți artiștii” apoi numele fiecărui artist, în ordinea artiștilor | „All artists” apoi numele | Stânga barei | Clic: deschide `/frontrow/feed` sau `/frontrow/feed?artist=<slug>`; fila curentă are `aria-current="page"` | |
| 2b | Contorul zilei (doar pentru fan, doar pe telefon, ascuns pentru cititoarele de ecran) | „Azi {n}/10 · {p} p” | „Today {n}/10 · {p} pts” | Dreapta filtrului | `{n}` = postările cu puncte de azi, `{p}` = n × 5. Când n ajunge la 10, culoarea trece în „avertisment” (atributul `data-full`) | |
| 2c | Butonul de informații, text „i”, nume accesibil „Despre feed” | „Despre feed” | „About the feed” | Capătul din dreapta | Clic: deschide o fereastră mică cu textul „Postări ale artiștilor și ale fanilor, de pe TikTok, Instagram și YouTube. Tragi în sus pentru următoarea. Noi doar trimitem la ele: nimic nu se copiază și nimic nu se citește de pe rețele.” (EN: „Posts of the artists and of the fans, from TikTok, Instagram and YouTube. Drag up for the next one. We only link to them: nothing is copied and nothing is read from the networks.”) | |
| 3 | Linia contorului (fan intrat) | „Azi: {n} din 10 postări cu puncte, {p} din 50 de puncte.” și, dacă n este 10 sau mai mult, spațiu și „Ai atins limita de azi. Poți răspunde în continuare, dar fără puncte, până mâine.” | „Today: {n} of 10 posts with points, {p} of 50 points.” și „You reached today's limit. You can keep replying, but with no points until tomorrow.” | Sub bara de sus; pe telefon este ascunsă vizual dar rămâne în pagină pentru cititoare | Se actualizează după fiecare răspuns | `cap-today` |
| 3b | Linia pentru vizitator (fără profil) | „Intră ca fan ca să strângi puncte pentru răspunsuri.” | „Enter as a fan to earn points for replies.” | Același loc | nimic | |
| 4 | Cadrul de derulare | | | Restul înălțimii, până la bara de file | Vezi 3.1.1 | `snapfeed` |
| 5 | Starea goală (nicio postare pentru alegerea făcută) | „Nu sunt postări în feed pentru această alegere.” | „There are no posts in the feed for this choice.” | Centrat vertical în locul cadrului | nimic | |

Titlul „Despre feed” și „i” sunt un singur buton: textul „i” este vizibil, „Despre feed” este numele lui accesibil.

#### 3.1.1 Cadrul de derulare și cardul de postare

Cadrul este o secțiune (rol „regiune”, eticheta „Feed”) care primește focus de la tastatură (se poate ajunge cu Tab; după focus, săgeată jos, Page Down, Page Up și Space derulează câte un card). Are derulare verticală, „snap” obligatoriu pe axa verticală (`y mandatory`), derulare orizontală interzisă. Fiecare card este exact cât cadrul de înalt, se oprește la început („snap align start”, „snap stop always”), iar conținutul lui încape întreg: nimic nu derulează în interiorul unui card. Dacă utilizatorul nu a cerut mișcare redusă, derularea este „smooth”; dacă a cerut, este instantanee.

Fiecare card (id-ul cărții este `post-<id>`, adică `post-p-1` pentru o postare de artist și `post-s-4` pentru postarea unui fan; atributul `data-source` este `artist` sau `fan`). De sus în jos:

| Zonă | Element | RO | EN | Observații | data-testid |
|---|---|---|---|---|---|
| Sus | Insigna rețelei (ton de brand) | „TikTok”, „Instagram” sau „YouTube” | la fel | Rețeaua postării | `post-network` |
| Sus | Eticheta sursei | „Postarea artistului” sau „Postarea unui fan” | „Artist post” sau „A fan's post” | | |
| Sus | Insigna „Date demo” | „Date demo” | „Demo data” | Doar dacă postarea e de demo (postarea unui artist cu semnul demo, sau postarea unui fan demo) | |
| Sus, dreapta | Poziția | „Postarea {n} din {m}” | „Post {n} of {m}” | n începe de la 1, m = numărul cărților afișate | |
| Mijloc | Autorul (titlu mare) | numele artistului (postare de artist) sau „Postat de {nume}” (postare de fan) | numele artistului sau „Posted by {name}” | | |
| Mijloc | Artistul (doar pentru postare de fan) | numele artistului pentru care e misiunea | la fel | rând secundar | |
| Mijloc | Textul ținut de noi | textul postării (artist) sau titlul misiunii (fan), tradus cu glosarul demo în EN | la fel | Cel mult 5 rânduri vizibile (restul se taie) | |
| Jos | Regula | „5 puncte când răspunzi la postare. Dă și like și repost, îl ajută pe artist.” | „5 points when you reply to the post. Like and repost too, it helps the artist.” | Text îngroșat | `post-rule` |
| Jos | Nota regulii | „Verificăm doar răspunsul.” | „We only check the reply.” | | `post-rule-small` |
| Jos | Acțiunea principală (una singură, vezi 3.1.2) | | | | |
| Jos | Linia contului legat | „Cont legat: @{nume}” apoi „ · ” și „legătură simulată în demo: niciun cont real nu e legat, nicio cifră reală nu e citită” | „Linked account: @{handle}” și „link simulated in the demo: no real account is linked, no real figure is read” | Apare doar dacă fanul are cont legat pe rețeaua postării și postarea nu e a lui | `post-linked` |
| Jos | Butonul de deschidere | „Deschide pe {rețea}” (de exemplu „Deschide pe TikTok”) | „Open on {network}” | Este o legătură cu `target="_blank"` și `rel="noopener noreferrer"`; duce la adresa postării. Primar când acțiunea principală este „deschide”; altfel secundar | `post-open` |
| Jos | Formularul „Am răspuns” | buton „Am răspuns” sau, după confirmare, „Răspuns confirmat” (dezactivat) | „I replied” / „Reply confirmed” | Doar pentru fan și doar pentru postări care nu sunt ale lui. Sub buton, textul „verificare simulată în demo” (EN „check simulated in the demo”). Butonul are `aria-pressed` adevărat după confirmare. Lățime plină | |
| Jos | Indiciul de derulare | „Trage în sus pentru următoarea postare.” | „Drag up for the next post.” | Doar pe prima carte și doar dacă sunt cel puțin 2 cărți | |

**Mesajele formularului „Am răspuns”** (în interiorul cardului, sub formular):
- Succes cu puncte (rol „status”): „Răspuns confirmat (verificare simulată în demo). Ai primit 5 puncte (legătură simulată în demo: niciun cont real nu e legat, nicio cifră reală nu e citită).” EN: „Reply confirmed (check simulated in the demo). You got 5 points (link simulated in the demo: no real account is linked, no real figure is read).” Numărul din mesaj este scris cu substantivul „punct/puncte/de puncte” după regula din FRF-47.
- Succes fără puncte (limita zilei atinsă), rol „status”: „Răspuns confirmat (verificare simulată în demo), dar ai atins limita de azi, 10 postări cu puncte: acesta dă 0 puncte (legătură simulată în demo: niciun cont real nu e legat, nicio cifră reală nu e citită).” EN: „Reply confirmed (check simulated in the demo), but you reached today's limit of 10 posts with points: this one gives 0 points (link simulated in the demo: no real account is linked, no real figure is read).”
- Eroare (rol „alert”, ton roșu): textul codului întors de server (vezi 5.8). Mai multe coduri se unesc cu spațiu.

#### 3.1.2 Acțiunea principală a unui card

Un card are o singură acțiune principală, aleasă din starea fanului. Regula de alegere, în ordine:

| Condiție | Acțiune principală | Ce arată cardul în plus |
|---|---|---|
| Nu există sesiune de fan | „Intră ca fan” (EN „Enter as a fan”), legătură mare spre `/frontrow/intra` | Nimic altceva în afară de „Deschide pe …” (secundar) |
| Postarea este a fanului curent | niciuna | Textul „Postarea ta. La propria postare nu primești puncte.” (EN „Your post. You get no points for your own post.”); nu există formular „Am răspuns” și nu apare linia contului legat |
| Fanul a confirmat deja răspunsul | „Răspuns confirmat” (buton „liniștit”, dezactivat) | „Deschide pe …” secundar |
| Fanul are cont legat pe rețeaua postării | „Deschide pe {rețea}” este butonul primar | Linia „Cont legat: ...” și butonul „Am răspuns” (secundar) |
| Fanul nu are cont legat pe rețeaua postării | „Leagă contul” (EN „Link your account”), legătură mare spre `/frontrow/eu#leaga-contul` | Textul „Ca să confirmi un răspuns, leagă mai întâi un cont {rețea}.” (EN „To confirm a reply, link a {network} account first.”), `data-testid` `post-needlink`; „Deschide pe …” secundar; butonul „Am răspuns” rămâne vizibil și, dacă este apăsat, serverul răspunde cu „Leagă mai întâi un cont de pe rețeaua postării (Panoul meu, „Leagă contul”).” |

#### 3.1.3 Stările feedului

| Stare | Ce se vede |
|---|---|
| Gol | „Nu sunt postări în feed pentru această alegere.” (vezi tabelul de la 3.1) |
| Încărcare | Pagina se redă pe server la fiecare cerere (nu se păstrează în cache); în timpul încărcării nu se afișează nimic (fără schelet) |
| Trimitere în curs | Butonul „Am răspuns” este dezactivat și are `aria-busy` |
| Eroare | Mesajul de eroare sub formular, în card (vezi 3.1.1) |
| Telefon (<768 px) | Antetul Scena este ascuns; sus rămâne doar bara de sus, cadrul umple ecranul de la bara de sus până deasupra barei de file (și a benzii „Demo”) fără margini laterale (cărți fără chenar, doar o linie sus); contorul zilei apare ca pastilă în bara de sus; linia contorului devine ascunsă vizual. Cadrul are înălțime mai mare de 75% din ecran, începe sub 72 px și se termină la cel mult (înălțimea ecranului minus 36 px banda „Demo” minus 52 px bara de file); cărțile au aceeași înălțime ca cadrul (cu cel mult 2 px diferență); pagina nu derulează pe orizontală |
| Ecran lat | Antetul Scena rămâne; cadrul are înălțimea rămasă (cel puțin 20 rem); contorul din bară este ascuns, linia contorului este vizibilă |
| Fără drept | Pentru organizator, artist, echipă: 403; fără sesiune: redirect la parolă (modulul 01). Vizitatorul cu parolă vede pagina fără acțiuni |
| Mișcare redusă | Derularea nu este „smooth” |

### 3.2 Blocul „Leagă contul” (pe `/frontrow/eu`, ancora `#leaga-contul`)

Pagina `/frontrow/eu` (panoul fanului) este în [26 Frontrow](26-frontrow-nucleu.md); acest bloc aparține feedului și trebuie construit aici. Titlul secțiunii (nivel 2, cu `id` `leaga-contul`): „Leagă contul” (EN „Link your account”). Cardul (`data-testid` `social-links`), de sus în jos:

| Element | RO | EN | Observații | data-testid |
|---|---|---|---|---|
| Introducere | „Leagă un cont TikTok, Instagram sau YouTube, ca să putem număra răspunsurile și vizualizările. Scrii doar numele contului.” | „Link a TikTok, Instagram or YouTube account so that replies and views can be counted. You only type the account name.” | | |
| Lista conturilor legate | un rând pe cont: „{rețea}: @{nume}” și dedesubt „legătură simulată în demo: niciun cont real nu e legat, nicio cifră reală nu e citită” | „{network}: @{handle}” și „link simulated in the demo: ...” | Lista este în ordinea înregistrărilor; un cont nou al aceleiași rețele înlocuiește vechiul și trece la coadă | `links-list`, fiecare rând `link-<rețea>` (`link-tiktok`, `link-instagram`, `link-youtube`) |
| Starea fără conturi | „Niciun cont legat încă.” | „No account linked yet.” | Înlocuiește lista | `links-none` |
| Avertismentul de simulare (ton „avertisment”) | „legătură simulată în demo: niciun cont real nu e legat, nicio cifră reală nu e citită” | „link simulated in the demo: no real account is linked, no real figure is read” | Deasupra câmpurilor | `link-sim` |
| Alegere rețea (listă), eticheta „Rețeaua” | opțiunile „TikTok”, „Instagram”, „YouTube” (valori `tiktok`, `instagram`, `youtube`), implicit TikTok | „Network” | Câmp `network` | |
| Câmp text „Numele contului” | substituent „numele.tau” | „Account name”, „your.name” | Câmp `handle`; obligatoriu, minim 2 și cel mult 31 de caractere în câmp (31 ca să încapă un „@”), fără completare automată, fără majuscule automate, fără corectură | `link-handle` |
| Nota | „Nu cerem parolă și nu ne conectăm la contul tău.” | „We ask for no password and never connect to your account.” | | |
| Buton | „Leagă contul” | „Link the account” | Trimite formularul | |

Pagina nu trebuie să conțină niciun câmp de parolă și niciun apel către vreo rețea. În cardul formularului există un singur câmp de text (`handle`) în afara listei de rețele.

Mesaje: succes (rol „status”): „Legat în demo: @{nume}. Legătura este simulată: niciun cont real nu e legat.” (EN: „Linked in the demo: @{handle}. The link is simulated: no real account is linked.”); eroare (rol „alert”): textul codului (vezi 5.8): `network_invalid`, `handle_invalid`, `fan_missing`, `not_allowed`.

### 3.3 `/frontrow/clasament`: clasamentul

**Scop**: să vezi cine are cele mai multe puncte pentru un artist, în săptămâna curentă sau în tot timpul.

**Parametri**: `?artist=<slug>` (implicit primul artist; slug necunoscut înseamnă primul artist) și `?perioada=saptamana|total` (implicit „saptamana”; orice altă valoare înseamnă săptămâna).

Pagină îngustă, cu apariție etapizată. De sus în jos:

| Nr. | Element | RO | EN | Observații | data-testid |
|---|---|---|---|---|---|
| 1 | Titlul paginii (nivel 1) cu subtitlu | „Clasament”; „Cei mai activi fani ai fiecărui artist: puncte din postări, vizualizări (model) și răspunsuri în feed.” | „Leaderboard”; „The most active fans of each artist: points from posts, views (model) and replies in the feed.” | | |
| 2 | File de artist (grup „Artist”, derulare orizontală) | numele fiecărui artist, în ordinea artiștilor | la fel | Clic: `/frontrow/clasament?artist=<slug>&perioada=<perioada curentă>`; cel curent are `aria-current="page"`. Apare doar dacă există cel puțin un artist | |
| 3 | File de perioadă (grup cu eticheta „Clasament”) | „Săptămâna asta” și „Tot timpul” | „This week” și „All time” | Clic: `?artist=<slug>&perioada=saptamana` sau `total`. Implicit prima | |
| 4 | Titlul listei (nivel 2) | „Primii 20”, iar pe perioada „Săptămâna asta” se adaugă „ · ” și intervalul de zile al săptămânii, de exemplu „Primii 20 · 30 nov. - 6 dec. 2026” | „Top 20” + „ · 30 Nov - 6 Dec 2026” | Eticheta tehnică a săptămânii (de exemplu „2026-W49”) nu trebuie să apară nicăieri în pagină | |
| 5 | Lista (card) | un rând per fan, de la locul 1: număr, nume, [insigna „Tu”], puncte | | Cel mult 20 de rânduri. Rândul fanului curent are `data-active="true"`, `aria-current="true"` și `data-testid` `my-rank`; celelalte `rank-row`. În rând: numărul locului (`rank-no`), numele (trunchiat dacă nu încape), insigna „Tu” (EN „You”) pentru fanul curent și punctele („{n} puncte”, scris cu regula din FRF-47) | `board` (cardul), `rank-row`, `my-rank`, `rank-no` |
| 6 | Starea goală | „Nimeni nu are încă puncte pe acest clasament.” | „Nobody has points on this board yet.” | Înlocuiește cardul | |
| 7 | Locul fanului dacă e sub primii 20 | un card separat cu rândul lui (același format, `my-rank`) | | Doar dacă fanul e intrat și nu e în listă și are loc | |
| 8 | Fan intrat, fără puncte la acest artist | „Încă nu ai puncte la acest artist.” | „You have no points for this artist yet.” | Doar dacă fanul e intrat, nu e în listă și nu are loc | `no-rank` |
| 9 | Rezumatul locului | „Locul tău: {loc} din {total}” | „Your place: {rank} of {n}” | Apare când fanul are loc (și în listă, și sub ea); {total} este numărul tuturor fanilor cu puncte pe acel clasament | `your-rank` |
| 10 | Nota despre bonus (ton neutru) | „La sfârșitul săptămânii un organizator poate acorda un bonus: locul 1 primește 500 de puncte, locul 2 300, locul 3 150. Bonusul nu schimbă clasamentul.” | „At the end of the week an organiser can grant a bonus: place 1 gets 500 points, place 2 300, place 3 150. The bonus does not change the ranking.” | Mereu vizibilă | |

Stări: gol (rândul 6), încărcare (pagina se redă pe server, fără schelet), telefon (<768 px: fără derulare orizontală), fără drept (403 pentru organizator, artist, echipă; redirect la parolă fără sesiune). Vizitatorul fără profil vede lista, fără insignă „Tu” și fără rândurile 7, 8, 9. Pagina nu trebuie să conțină nicio adresă de e-mail.

### 3.4 `/frontrow/shop`: magazinul de premii

**Scop**: să schimbi punctele pe premii. Merch-ul se dă pe loc; celelalte premii sunt cereri decise de un om.

Pagină îngustă, cu apariție etapizată. De sus în jos:

| Nr. | Element | RO | EN | Observații | data-testid |
|---|---|---|---|---|---|
| 1 | Titlul paginii (nivel 1) cu subtitlu | „Shop”; „Schimbă punctele pe premii. Merch-ul se dă pe loc. Biletul, meet and greet și accesul backstage sunt cereri: le aprobă un om de la label.” | „Shop”; „Swap points for rewards. Merch is given on the spot. The ticket, the meet and greet and the backstage access are requests: a person at the label approves them.” | | |
| 2 | Nota de demo (ton neutru) | „Demo: nu se emite niciun bilet sau acces real. Ce se aprobă apare pe panoul tău ca acreditare de demo.” | „Demo: nothing real is issued. An approved reward shows on your panel as a demo accreditation.” | Mereu vizibilă | |
| 3a | Pentru fan: rând de cifre cu o singură cifră | eticheta „Disponibile pentru cheltuit”, valoarea = punctele disponibile (sold minus punctele blocate, minim 0), detaliul „Puncte: {sold} · {n} blocate pe cereri în așteptare” | „Available to spend”; „Points: {balance} · {n} held on waiting requests” | Numerele au separatorul de mii al limbii („1.210” în RO, „1,210” în EN) | |
| 3b | Pentru vizitator: card | „Intră ca fan ca să iei premii.” și butonul „Intră ca fan” (spre `/frontrow/intra`) | „Enter as a fan to take rewards.”, „Enter as a fan” | | |
| 4 | Lista premiilor (o coloană de carduri) | | | Ordine: întâi premiile pe care fanul le poate lua acum (fără blocaj), apoi cele blocate, fiecare grup în ordinea premiilor. Pentru vizitator nu există blocaje, deci ordinea este cea a premiilor | `reward-<id>` (de exemplu `reward-w-1`) |

**Cardul unui premiu**, de sus în jos:

| Element | RO | EN | Observații | data-testid |
|---|---|---|---|---|
| Insigna tipului | „Merch”, „Bilet”, „Meet and greet”, „Backstage” | „Merch”, „Ticket”, „Meet and greet”, „Backstage” | Ton de brand | |
| Insigna modului | „Se dă pe loc” (ton „ok”) sau „Cerere: o aprobă un om” (ton neutru) | „Given on the spot” / „Request: a person approves” | | |
| Insigna „Date demo” | „Date demo” | „Demo data” | Dacă premiul e de demo | |
| Insigna „Doar cu bilet” (ton „avertisment”) | „Doar cu bilet” | „Ticket holders only” | Doar dacă organizatorul a pornit comutatorul | `ticket-only-tag` |
| Numele | numele premiului (în EN, prin glosarul demo) | | Titlu | |
| Descrierea | descrierea premiului | | Rând secundar | |
| Rândul cu cifre | „{cost} · {stoc} · Nivel minim: {nivel}” | | Costul scris „{n} puncte” (FRF-47), cu `data-testid` `reward-cost`; stocul „{n} pe stoc” (EN „{n} in stock”) sau „Epuizat” (EN „Sold out”), cu `reward-left`; nivelul minim doar dacă există („Nivel minim: Superfan”, EN „Minimum level: Superfan”) | `reward-cost`, `reward-left` |
| Blocajul (doar pentru fan, doar dacă există) | vezi tabelul de mai jos | | Text îngroșat | `blocked` |
| Legătura „Cum îmi leg profilul de un cont cu bilet” | | „How I tie my profile to an account with a ticket” | Doar când blocajul este „ticket_required”; duce la `/frontrow/eu#contul` | |
| Butonul (doar pentru fan) | „Ia acum” (premiu „se dă pe loc”) sau „Cere premiul” (cerere) | „Take it now” / „Request the reward” | Dezactivat și „secundar” dacă există blocaj; altfel primar. Rămâne pe pagină și când e dezactivat, ca răspunsul ultimei acțiuni să nu se piardă | |

**Blocajele afișate** (în ordinea în care se verifică, primul care se aplică se arată):

| Cod blocaj | Text RO | Text EN |
|---|---|---|
| `out_of_stock` | „Epuizat” | „Sold out” |
| `ticket_required` | „Premiul acesta e doar pentru cei care au bilet” | „This reward is only for people who hold a ticket” |
| `level_too_low` | „Ai nevoie de un nivel mai înalt” | „You need a higher level” |
| `already_pending` | „Ai deja o cerere în așteptare” | „You already have a request waiting” |
| `not_enough_points` | „Nu ai destule puncte disponibile” | „You do not have enough available points” |

**Mesajele formularului unui premiu** (sub buton): succes „Gata. Premiul e al tău, iar punctele au ieșit din cont.” (merch; EN „Done. The reward is yours and the points left your account.”) sau „Cererea a plecat. Punctele sunt blocate până decide un organizator; dacă refuză, se întorc.” (cerere; EN „The request is sent. The points are held until an organiser decides; if they refuse, the points come back.”); erori (rol „alert”): textul codului (vezi 5.8).

Stări: gol (nu există premii: lista este goală; în datele demo există mereu 4), încărcare (pagină redată pe server, fără schelet), telefon (<768 px: fără derulare orizontală), fără drept (403 ca la feed). Pentru vizitator nu există butoane și nici blocaje.

### 3.5 `/consola/frontrow?vedere=feed`: gestionarea feedului (organizator)

Consola Frontrow este în [26 Frontrow](26-frontrow-nucleu.md): antet „Frontrow” cu rând de cifre, nota „Vizualizările sunt un model de demo, nu cifre citite de pe o rețea. Se vor lega de cifre reale mai târziu.” și grupul de file. Acest modul adaugă filele „Feed” și „Premii” și blocul de bonus din „Rezultate”. Parametrul `vedere` are valorile `coada`, `misiuni`, `feed`, `rezultate`, `premii`; o valoare necunoscută înseamnă `coada`.

Rândul de file (eticheta grupului „Organizator”, EN „Organiser”), în ordine: „De aprobat” (cu „ ({n})” când sunt postări de aprobat sau propuneri), „Misiuni”, „Feed”, „Rezultate”, „Premii” (cu „ ({n})” când sunt cereri în așteptare). EN: „To approve”, „Missions”, „Feed”, „Results”, „Rewards”. Rândul de cifre din antet are patru cifre: „Postări de aprobat”, „Propuneri de la artiști”, „Misiuni deschise”, „Postări în feed” (numărul postărilor de artist din feed); EN: „Posts to approve”, „Proposals from artists”, „Open missions”, „Posts in the feed”.

Fila „Feed” (container cu `data-testid` `console-feed`), de sus în jos:

| Nr. | Element | RO | EN | Observații | data-testid |
|---|---|---|---|---|---|
| 1 | Introducere | „Postările artiștilor care apar în feedul fanilor: un link de pe TikTok, Instagram sau YouTube, artistul și un text scurt. Rețeaua se alege singură după adresă.” | „The artists' posts that show in the fans' feed: a link on TikTok, Instagram or YouTube, the artist and a short text. The network is worked out from the address.” | | |
| 2 | Titlu de secțiune | „Adaugă o postare” | „Add a post” | | |
| 3 | Cardul formularului | | | | |
| 3a | Alegere „Artist” | numele fiecărui artist; implicit primul | „Artist” | Câmp `artist`, obligatoriu, valoarea este id-ul artistului | |
| 3b | Câmp „Linkul postării (https)” | substituent „https://” | „Link of the post (https)” | Câmp `url`, tip adresă web, obligatoriu, cel mult 500 de caractere, fără completare automată | `feed-url` |
| 3c | Ajutor | „Doar tiktok.com, instagram.com, youtube.com sau youtu.be, și www., m. sau vm. în față.” | „Only tiktok.com, instagram.com, youtube.com or youtu.be, with or without www., m. or vm. in front.” | | |
| 3d | Câmp „Text (cel mult 140 de caractere)” | | „Text (140 characters at most)” | Câmp `caption`, opțional, cel mult 140 de caractere | `feed-caption` |
| 3e | Buton | „Adaugă în feed” | „Add to the feed” | Trimite formularul | |
| 3f | Mesaje | succes (rol „status”): „Postarea e în feed.” (EN „The post is in the feed.”); eroare (rol „alert”): textele din 5.8 | | Mai multe erori se unesc cu spațiu | |
| 4 | Titlu de secțiune | „În feed acum” | „In the feed now” | | |
| 5 | Lista postărilor de artist | un card per postare, cea mai nouă adăugată prima | | Fiecare card: insigna rețelei („TikTok”, „Instagram”, „YouTube”), numele artistului (titlu), insigna „Date demo” dacă e cazul, textul (în EN tradus prin glosarul demo), apoi adresa ca legătură (se deschide în filă nouă, `rel="noopener noreferrer"`, text rupt la nevoie) | `feed-post-row` |
| 6 | Starea goală | „Nicio postare a artiștilor încă.” | „No artist post yet.” | Înlocuiește lista | |

Stări: încărcare (pagina se redă pe server), telefon (formularul și cardurile pe o coloană), fără drept (403 pentru orice rol în afară de organizator și proprietar). La trimitere cu succes, lista se reîmprospătează și include noua postare prima; dacă formularul își golește sau nu câmpurile după trimitere nu se testează.

### 3.6 `/consola/frontrow?vedere=rezultate`: bonusul de clasament și totalurile de feed pe artist

Fila „Rezultate” este în [26 Frontrow](26-frontrow-nucleu.md) (rezultate pe misiune, actualizarea vizualizărilor, exportul). Partea care aparține acestui modul este secțiunea „Pe fiecare artist”. Ea apare sub rezultatele pe misiune. De sus în jos:

| Nr. | Element | RO | EN | data-testid |
|---|---|---|---|---|
| 1 | Titlu de secțiune | „Pe fiecare artist” | „Per artist” | |
| 2 | Explicație | „La sfârșitul unei săptămâni: locul 1 primește 500 de puncte, locul 2 300, locul 3 150. Se acordă o singură dată pe artist și săptămână și intră în jurnal cu locul din acel moment.” | „At the end of a week: place 1 gets 500 points, place 2 300, place 3 150. It is granted once per artist and week and goes into the journal with the place held at that moment.” | |
| 3 | Un card pentru fiecare artist (în ordinea artiștilor) | titlul cardului = numele artistului | | `artist-results-<slug>` (de exemplu `artist-results-sera-voinic`) |
| 3a | Totaluri de feed | subtitlu „Răspunsuri confirmate în feed”; trei cifre: „Postări în feed” (numărul postărilor artistului în feed), „Răspunsuri în feed” cu detaliul „verificare simulată în demo”, „Puncte” (suma punctelor date de aceste răspunsuri) | „Replies confirmed in the feed”; „Posts in the feed”, „Replies in the feed” + „check simulated in the demo”, „Points” | `feed-totals-<slug>` |
| 3b | Un bloc pentru fiecare din două săptămâni: săptămâna curentă și cea dinainte | | | `bonus-<slug>-<cheie săptămână>` (de exemplu `bonus-sera-voinic-2026-W49`) |
| 3b-i | Titlul blocului | „Bonus de clasament, {interval de zile}” (de exemplu „Bonus de clasament, 30 nov. - 6 dec. 2026”), îngroșat; lângă el insigna „Acordat” (ton „ok”) dacă bonusul a fost deja acordat | „Leaderboard bonus, {range}”; „Granted” | |
| 3b-ii | Primii trei ai săptămânii | „Locul {loc}: {nume}, {n puncte}” pe câte un rând; dacă nu e nimeni: „Nimeni nu are încă puncte pe acest clasament.” | „Place {rank}: {name}, {points}”; „Nobody has points on this board yet.” | |
| 3b-iii | Formularul de acordare | butonul „Acordă bonusul” (EN „Grant the bonus”), vizibil doar dacă există cel puțin un fan clasat și bonusul nu a fost acordat | | |
| 4 | Nota | „Răspunsurile se confirmă prin verificare simulată în demo și depind de conturi legate simulat: niciun cont real nu e legat, nicio cifră reală nu e citită.” | „Replies are confirmed by a check simulated in the demo and depend on simulated linked accounts: no real account is linked, no real figure is read.” | |

Formularul de acordare rămâne în pagină și după acordare (fără buton), ca mesajul de succes să se vadă. Mesaje: succes (rol „status”) „Bonus acordat: {n} fani.” (n = numărul liniilor scrise, 1 până la 3; EN „Bonus granted: {n} fans.”); dacă era deja acordat „Bonusul acestei săptămâni era deja acordat. Nu s-a adăugat nimic.” (EN „This week's bonus was already granted. Nothing was added.”); erori: `not_allowed`, `artist_missing`, `week_invalid`, `no_ranking` (5.8). Săptămâna se arată mereu ca intervalul de zile, niciodată ca eticheta tehnică.

### 3.7 `/consola/frontrow?vedere=premii`: cererile de premii (organizator)

Fila „Premii” (EN „Rewards”). De sus în jos:

| Nr. | Element | RO | EN | Observații | data-testid |
|---|---|---|---|---|---|
| 1 | Introducere | „Cererile de premii în așteptare, cea mai veche prima. Aprobarea scade punctele blocate; refuzul le întoarce, cu un motiv pe care fanul îl citește.” | „Reward requests that are waiting, oldest first. Approving takes the held points out of the account; refusing returns them, with a reason the fan reads.” | | |
| 2 | Starea goală | „Nicio cerere de premiu în așteptare.” | „No reward request is waiting.” | | |
| 3 | Un card per cerere în așteptare (cea mai veche prima) | titlul „{nume fan} cere: {premiu}” (EN „{name} asks for: {reward}”); lângă el insigna „Are bilet” (ton de brand) sau „Fără bilet” (ton neutru) (EN „Ticket holder” / „No ticket”); sub el „{cost} · Trimisă {dată}” (EN „Sent {date}”), costul scris „{n} puncte”, data scrisă ca zi calendaristică în limba paginii și în ora din București | | `request-item`, insigna `holder-badge` |
| 3a | Butonul „Aprobă cererea” (EN „Approve the request”) | | Formular cu câmpurile ascunse `request` și `decision` = `approve` | |
| 3b | Rezumatul „Refuză” (EN „Refuse”) care deschide formularul de refuz | | Se deschide la clic; conține câmpul „Motivul refuzului” (EN „Reason for the refusal”, substituent „De ce nu se poate?” / „Why can it not be done?”), zonă de text de 2 rânduri, obligatorie, minim 3 și cel mult 280 de caractere, câmp `reason`, și butonul roșu „Refuză și întoarce punctele” (EN „Refuse and return the points”) | câmp `reason` |
| 3c | Mesaje | succes „Aprobată. Punctele au fost scăzute din cont.” (EN „Approved. The points were taken out of the account.”) sau „Refuzată. Punctele s-au întors la fan.” (EN „Refused. The points went back to the fan.”); erori din 5.8 | | După decizie cererea dispare din listă, deci și mesajul care era în cardul ei |
| 4 | Titlu „Stocul” (EN „Stock”) | | | |
| 5 | Lista stocului (câte un element per premiu) | „{nume}: {n} din {max} pe stoc” (EN „{name}: {n} of {max} in stock”), unde n = unități nefolosite (vezi FRF-33) | | `stock-<id>` (de exemplu `stock-w-4`) |
| 5a | Comutatorul „doar pentru posesori de bilet” | „Doar pentru posesori de bilet: **oprit**” sau „**pornit**” și butonul „Pornește” sau „Oprește” | „Ticket holders only: **off**/**on**”, butoane „Turn on” / „Turn off” | Valoarea curentă are `data-testid` `ticket-only-state-<id>`. Mesaje: „Premiul este acum doar pentru posesori de bilet.” (EN „The reward is now only for ticket holders.”) sau „Premiul poate fi cerut din nou de orice fan.” (EN „Any fan may ask for the reward again.”) | |
| 6 | Nota sub listă | „Oprit: orice fan cu destule puncte poate cere premiul. Pornit: îl poate cere doar un fan al cărui cont de client are bilet.” | „Off: any fan with enough points may ask for the reward. On: only a fan whose client account holds a ticket may.” | | |
| 7 | Titlu „Ultimele decizii” (EN „Latest decisions”) | | | | |
| 8 | Lista ultimelor decizii | un rând: insigna „Are bilet”/„Fără bilet”, numele fanului, „ · ” numele premiului, „ · ” starea („Aprobată” / „Refuzată”; EN „Approved” / „Refused”) și, dacă există, „ · ” motivul | | Cel mult 10, cele mai recente decizii primele; nu apar premiile date pe loc (merch). Dacă nu există decizii, secțiunea este goală | |

Insigna „Are bilet” / „Fără bilet” se calculează din comenzile din magazin (FRF-44), niciodată dintr-un câmp al fanului. Nota „„Are bilet” se calculează din comenzile din magazin ale contului de client legat de fan. Fanul nu îl poate scrie el.” (EN „“Ticket holder” is worked out from the shop orders of the client account tied to the fan. The fan cannot type it.”) este în introducerea consolei (modulul 26).

Stări: încărcare (pagina se redă pe server), fără drept (403 pentru orice rol în afară de organizator și proprietar), telefon (carduri pe o coloană; butoanele de decizie pot trece pe rând nou).

### 3.8 Telefon, limbă și mesaje de eroare

- Toate paginile din acest modul trebuie să nu deruleze pe orizontală la 390 × 844 px, în RO și în EN.
- Nicio pagină nu trebuie să conțină liniuța lungă (caracterul Unicode U+2014) în text vizibil, în nicio limbă.
- Limba paginii vine din setarea de limbă a aplicației (modulul 03). Textele de seed (titluri de misiuni, nume și descrieri de premii, texte de postări) au traducere EN din glosarul din 4.8; orice text scris de organizator sau de fan se afișează neschimbat în ambele limbi.

## 4. Date

Entitățile partajate sunt descrise în [../04-date.md](../04-date.md); numele colecțiilor sunt cele din [02 Magazia de date](02-magazie-date.md), secțiunea 4. Toate câmpurile de mai jos sunt scrise cu litere mici și liniuță jos; momentele sunt text ISO 8601 în UTC (de exemplu `2026-12-01T10:00:00.000Z`).

### 4.1 Colecțiile și cheile

Tot ce ține de Frontrow stă într-o singură colecție, `frontrow`, cu cheia `<fel>:<id>`. Acest modul scrie și citește felurile de mai jos; modulul 26 scrie și restul (`artist`, `fan`, `mission`, `submission`, `referral`, `binding`, `meta`, `reaction`).

| Fel (prefixul cheii) | Cheia completă | Scris de acest modul | Citit de acest modul |
|---|---|---|---|
| `feedpost` | `feedpost:<id>`, de exemplu `feedpost:p-1` | da (postare adăugată de organizator) | da |
| `sociallink` | `sociallink:<fan_id>:<rețea>`, de exemplu `sociallink:f-2:tiktok` | da (contul legat) | da |
| `reply` | `reply:<id>`, de exemplu `reply:rp-1` | da (răspuns confirmat) | da |
| `reward` | `reward:<id>`, de exemplu `reward:w-1` | da (doar comutatorul `ticket_only`; premiile le pornește semănarea) | da |
| `request` | `request:<id>`, de exemplu `request:q-1` | da (cererea de premiu și decizia) | da |
| `journal` | `journal:<id>`, de exemplu `journal:j-4` | da (linii `feed_reply`, `bonus`, `reward_spent`) | da |
| `artist` | `artist:<id>` | nu | da |
| `fan` | `fan:<id>` | nu | da |
| `mission` | `mission:<id>` | nu | da (tipul și artistul postărilor de fan) |
| `submission` | `submission:<id>` | nu | da (postările de fan aprobate din feed) |
| `binding` | `binding:<fan_id>` | nu | da (pentru „Are bilet”) |

În plus, aprobarea unui premiu scrie în alte locuri, descrise în 4.2.

### 4.2 Efectele în afara colecției `frontrow`

| Efect | Colecția | Ce se scrie | Când |
|---|---|---|---|
| Acreditare de demo | înregistrarea oamenilor (modulul 12/14, lista de acreditări) | O acreditare de tip `fan`, cu `by` = `frontrow`, vezi tabelul de mai jos | La aprobarea unei cereri pentru bilet, meet and greet sau backstage, o singură dată pe cerere |
| Intenție de bilet | `outbox` | O intenție `grant_ticket` cu `ref` = id-ul cererii, `detail` = id-ul premiului, `delivery` = `not_sent` (forma este în [02 Magazia de date](02-magazie-date.md)) | La aprobarea unei cereri pentru un premiu de fel `bilet`, o singură dată pe cerere |

Câmpurile pe care acest modul le dă acreditării (restul câmpurilor îl completează mecanismul de acreditări din [14 Acreditări](14-acreditari-poarta-teren.md), inclusiv codul scris `ACR-XXXX-XXXX-XXXX` și codul QR):

| Câmp | Valoare | Sens |
|---|---|---|
| `person_id` | `frontrow:<fan_id>` | Persoana este fanul |
| `invitation_id` | `frontrow:<id cerere>` | Leagă insigna de cerere |
| `post_id` | gol | Nu e legată de un post |
| `type` | `fan` | Tipul insignei |
| `by` | `frontrow` | Cine a emis-o |
| `zones` | vezi tabelul de mai jos, doar zonele pe care terenul le are | Zonele deschise |
| `hours` | vezi tabelul de mai jos | Valabilitatea în ore, de la emitere |
| `frontrow` | `fan_id`, `request_id`, `fan_name`, `reward` (`bilet`, `meet` sau `backstage`) | Marchează insigna drept de Frontrow și o leagă de fan și de cerere |

| Fel de premiu | Zone | Ore de valabilitate |
|---|---|---|
| `bilet` | `perimetru` | 72 |
| `meet` | `perimetru`, `vip-vest` | 6 |
| `backstage` | `perimetru`, `vip-vest` | 72 |
| `merch` | nu face insignă | nu face insignă |

Zonele sunt cele din [06 Structura evenimentului](06-structura-decizii.md); o zonă pe care terenul nu o are este lăsată deoparte (festivalul întreg, `perimetru`, există mereu). Insigna nu este bilet, nu intră în comenzi, venituri, bilete vândute, anti-fraudă sau în cifra de personal.

### 4.3 Postarea de feed (`feedpost`)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text `p-<număr>` | da | Numărul urmează cel mai mare număr existent plus 1 | `p-5` |
| `artist_id` | id de artist | da | Artistul postării | `a-1` |
| `network` | `tiktok`, `instagram` sau `youtube` | da | Se deduce din adresă, nu o alege omul | `tiktok` |
| `url` | adresă https normalizată | da | Adresa postării, așa cum o scrie URL-ul după normalizare (gazda cu litere mici) | `https://www.tiktok.com/@sera.voinic.demo/video/7400000000000000101` |
| `caption` | text, 0 până la 140 de caractere | da (poate fi gol) | Textul ținut de noi, curățat (vezi FRF-18) | `Teaser pentru „Lumini de neon”: ce zici de refren?` |
| `created_at` | moment | da | Când a fost adăugată | `2026-11-30T04:00:00.000Z` |
| `demo` | adevărat sau fals | da | Adevărat doar pentru datele semănate | `true` |

### 4.4 Contul social legat (`sociallink`)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text `<fan_id>:<rețea>` | da | Un singur rând pe fan și pe rețea | `f-2:tiktok` |
| `fan_id` | id de fan | da | | `f-2` |
| `network` | `tiktok`, `instagram`, `youtube` | da | | `tiktok` |
| `handle` | text, 2 până la 30 de caractere, fără @ | da | Numele contului, cu literele cum le-a scris fanul | `mihnea.demo` |
| `at` | moment | da | Când a fost legat sau înlocuit | `2026-12-01T05:00:00.000Z` |
| `simulated` | mereu adevărat | da | Semnul că legătura nu e reală | `true` |

### 4.5 Răspunsul în feed (`reply`)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text `rp-<număr>` | da | Numărul urmează cel mai mare număr existent plus 1 | `rp-1` |
| `post_id` | id de postare de artist (`p-...`) sau id de trimitere de fan aprobată (`s-...`) | da | La ce postare s-a răspuns | `p-1` |
| `fan_id` | id de fan | da | | `f-2` |
| `at` | moment | da | Momentul confirmării | `2026-12-01T07:00:00.000Z` |
| `points` | număr întreg, 5 sau 0 | da | Ce a dat răspunsul | `5` |
| `capped` | adevărat sau fals | da | Adevărat dacă plafonul zilei a redus punctele la 0 | `false` |
| `simulated` | mereu adevărat | da | Verificarea este simulată | `true` |

### 4.6 Premiul (`reward`) și cererea (`request`)

Premiul:

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text `w-<număr>` | da | | `w-2` |
| `kind` | `merch`, `bilet`, `meet` sau `backstage` | da | Felul premiului; ultimele trei fac acreditare | `bilet` |
| `name` | text | da | Numele afișat | `Bilet la festival (demo)` |
| `description` | text | da | Descrierea afișată | vezi 4.8 |
| `cost` | număr întreg pozitiv | da | Prețul în puncte | `800` |
| `stock` | număr întreg | da | Unități în total; ce a rămas se calculează din cereri | `3` |
| `min_level` | `fan`, `superfan`, `crew` sau gol | nu | Nivelul minim | `superfan` |
| `mode` | `auto` sau `cerere` | da | `auto`: se dă pe loc; `cerere`: decide un om | `cerere` |
| `accreditation` | adevărat sau fals | da | Dacă aprobarea face acreditare de demo | `true` |
| `ticket_only` | adevărat sau fals, poate lipsi | nu | Comutatorul organizatorului; lipsa înseamnă oprit | `false` |
| `demo` | adevărat sau fals | da | | `true` |

Cererea:

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text `q-<număr>` | da | Numărul urmează cel mai mare număr existent plus 1 | `q-1` |
| `reward_id` | id de premiu | da | | `w-2` |
| `fan_id` | id de fan | da | | `f-5` |
| `cost` | număr întreg | da | Prețul în momentul cererii | `800` |
| `status` | `in_asteptare`, `aprobata` sau `refuzata` | da | | `in_asteptare` |
| `auto` | adevărat sau fals | da | Adevărat pentru un premiu dat pe loc (merch) | `false` |
| `created_at` | moment | da | | `2026-12-01T10:00:00.000Z` |
| `decided_at` | moment sau gol | da | Gol cât timp așteaptă; la merch este momentul cererii | `null` |
| `reason` | text sau gol | da | Motivul refuzului, scris pentru fan | `Locurile s-au dat deja pe alt criteriu.` |

### 4.7 Linia de jurnal (`journal`), părțile folosite aici

Jurnalul este un registru în care se doar adaugă (modulul 26). Câmpurile unei linii: `id` (`j-<seq>`), `seq` (1, 2, 3 fără goluri), `at`, `fan_id`, `delta` (număr întreg diferit de 0), `reason`, `ref`, `rank` (doar pentru bonus). Perechea (`reason`, `ref`) este unică în tot jurnalul. Soldul unui fan este suma `delta`; punctele câștigate în total sunt suma `delta` pozitive.

| `reason` | `delta` | `ref` | Cine o scrie |
|---|---|---|---|
| `feed_reply` | +5 | id-ul răspunsului (`rp-...`) | „Am răspuns” |
| `bonus` | +500, +300 sau +150 | `<id artist>:<săptămână>:<loc>`, de exemplu `a-1:2026-W49:1` | Bonusul de săptămână; `rank` = locul (1, 2 sau 3) |
| `reward_spent` | minus costul premiului | id-ul cererii (`q-...`) | Un premiu luat pe loc sau o cerere aprobată |
| `submission_approved`, `views`, `referral`, `adjustment`, `like`, `comment` | | | Modulul 26 (sau istoric); aici se citesc doar pentru clasament |

Etichetele cu care panoul fanului (modulul 26) arată aceste linii: `feed_reply` „Răspuns la o postare din feed” (EN „Reply to a post in the feed”), `bonus` „Bonus de clasament, locul {loc}” (EN „Leaderboard bonus, place {rank}”), `reward_spent` „Premiu luat” (EN „Reward taken”).

### 4.8 Datele demo exacte

Datele semănate ale Frontrow (2 artiști, 5 fani, 4 misiuni, 5 trimiteri, 4 postări, 4 premii, 2 legături de cont, 5 conturi sociale, 5 răspunsuri, 8 linii de jurnal) sunt descrise complet în [04 Start, ghid de testare și „Pornește de la zero”](04-start-reset.md), secțiunea 4.15; nu se redefinesc, ci se reiau aici doar cifrele de care depind testele acestui modul. Toate momentele sunt relative la momentul pornirii T. În teste T este `2026-12-01T10:00:00.000Z` (marți, săptămâna 2026-W49, 12:00 la București).

Artiști: `a-1` „Sera Voinic” (slug `sera-voinic`), `a-2` „Matei Zorilă” (slug `matei-zorila`).

Fani (toți cu `demo` adevărat și `code_hash` gol: nu se pot autentifica cu cod; testele deschid sesiuni de fan direct, vezi 6.3):

| id | Nume | Creat | Sold la T | Puncte câștigate în total | Nivel |
|---|---|---|---|---|---|
| `f-1` | „Corina D.” | T − 6 zile | 160 | 160 | Fan |
| `f-2` | „Mihnea T.” | T − 5 zile | 10 | 10 | Fan |
| `f-3` | „Sasha P.” | T − 4 zile | 0 | 0 | Fan |
| `f-4` | „Ilinca R.” | T − 3 zile | 5 | 5 | Fan |
| `f-5` | „Radu M.” | T − 6 zile | 1210 | 1210 | Superfan |

Trimiterile aprobate care apar în feed (restul, `s-2`, `s-3` în așteptare și `s-5` respinsă, nu apar):

| id | Misiune | Artist | Fan | Rețea | Adresă | Decisă la |
|---|---|---|---|---|---|---|
| `s-1` | `m-1` „Fă un TikTok pe sound-ul piesei „Lumini de neon”” | `a-1` | `f-1` | tiktok | `https://www.tiktok.com/@corina.demo/video/7400000000000000001` | T − 3,5 zile |
| `s-4` | `m-2` „Fă un reel cu refrenul din „Lumini de neon”” | `a-1` | `f-1` | instagram | `https://www.instagram.com/p/DEMOcorina4/` | T − 2,5 zile |

Postările artiștilor:

| id | Artist | Rețea | Adresă | Text (RO, verbatim) | Adăugată |
|---|---|---|---|---|---|
| `p-1` | `a-1` | tiktok | `https://www.tiktok.com/@sera.voinic.demo/video/7400000000000000101` | „Teaser pentru „Lumini de neon”: ce zici de refren?” | T − 30 de ore |
| `p-2` | `a-1` | instagram | `https://www.instagram.com/p/DEMOsera102/` | „Din culise, la repetițiile pentru turneu.” | T − 22 de ore |
| `p-3` | `a-2` | tiktok | `https://www.tiktok.com/@matei.zorila.demo/video/7400000000000000103` | „„Ultimul tren” cântat live, într-o sală mică.” | T − 14 ore |
| `p-4` | `a-2` | youtube | `https://www.youtube.com/watch?v=DEMOmatei104` | „Videoclipul pentru „Ultimul tren”. Vezi-l până la capăt.” | T − 6 ore |

Ordinea cărților în feed la T (cea mai nouă prima): `p-4`, `p-3`, `p-2`, `p-1`, `s-4`, `s-1` (șase cărți). Cu filtrul `sera-voinic`: `p-2`, `p-1`, `s-4`, `s-1`. Cu filtrul `matei-zorila`: `p-4`, `p-3`.

Conturi sociale legate la T − 5 ore (toate cu `simulated` adevărat):

| Fan | Rețea | Nume cont |
|---|---|---|
| `f-2` | tiktok | `mihnea.demo` |
| `f-3` | instagram | `sasha.demo` |
| `f-4` | tiktok | `ilinca.demo` |
| `f-5` | tiktok | `radu.demo` |
| `f-5` | instagram | `radu.demo` |

`f-1` nu are niciun cont legat.

Răspunsuri (fiecare dă 5 puncte, `capped` fals) și liniile de jurnal corespunzătoare:

| Răspuns | Fan | Postare | Moment | Linie de jurnal |
|---|---|---|---|---|
| `rp-1` | `f-2` | `p-1` | T − 3 ore | `j-4`, +5, `feed_reply`, ref `rp-1` |
| `rp-2` | `f-2` | `s-1` | T − 2,5 ore | `j-5`, +5, ref `rp-2` |
| `rp-3` | `f-4` | `p-1` | T − 2 ore | `j-6`, +5, ref `rp-3` |
| `rp-4` | `f-5` | `p-1` | T − 1,5 ore | `j-7`, +5, ref `rp-4` |
| `rp-5` | `f-5` | `p-2` | T − 1 oră | `j-8`, +5, ref `rp-5` |

Celelalte linii de jurnal: `j-1` (`f-1`, +100, `submission_approved`, ref `s-1`, la T − 3,5 zile), `j-2` (`f-1`, +60, `submission_approved`, ref `s-4`, la T − 2,5 zile), `j-3` (`f-5`, +1200, `adjustment`, ref `demo-start-f-5`, la T − 6 zile). Primele două linii cad în săptămâna 2026-W48 (28 noiembrie 2026), restul liniilor de punct în 2026-W49 sau înainte.

Premii (patru, toate `demo` adevărat, toate fără `ticket_only`):

| id | Fel | Nume (RO) | Descriere (RO) | Cost | Stoc | Nivel minim | Mod | Acreditare |
|---|---|---|---|---|---|---|---|---|
| `w-1` | `merch` | „Tricou Frontrow (demo)” | „Un tricou cu sigla Frontrow. Se dă pe loc, dacă mai e pe stoc și ai punctele.” | 100 | 8 | fără | `auto` | nu |
| `w-2` | `bilet` | „Bilet la festival (demo)” | „Un loc la un festival al labelului. În demo nu se emite niciun bilet real: apare o acreditare de demo.” | 800 | 3 | `superfan` | `cerere` | da |
| `w-3` | `meet` | „Meet and greet (demo)” | „Zece minute cu artistul, după concert. În demo nu se emite acces real: apare o acreditare de demo.” | 500 | 2 | `superfan` | `cerere` | da |
| `w-4` | `backstage` | „Acces backstage (demo)” | „Acces în culise la un concert. În demo nu se emite acces real: apare o acreditare de demo.” | 600 | 2 | fără | `cerere` | da |

Legături de cont (modulul 26): `f-1` este legat de cumpărătorul demo `ioana.vasilescu@example.test`, `f-3` de `matei.dragan@example.test`; ambii cumpărători au bilet, deci consola arată „Are bilet” pentru `f-1` și `f-3` și „Fără bilet” pentru ceilalți. Nu există nicio cerere de premiu la pornire (coada de premii este goală) și niciun bonus acordat.

Rezultate derivate la T (pe care testele le verifică):

| Mărime | Valoare |
|---|---|
| Clasament `a-1`, tot timpul | loc 1 `f-1` 160, loc 2 `f-2` 10, loc 3 `f-5` 10, loc 4 `f-4` 5 (la egalitate `f-2` înaintea lui `f-5`, fiindcă are numărul mai mic) |
| Clasament `a-1`, săptămâna 2026-W49 | loc 1 `f-2` 10, loc 2 `f-5` 10, loc 3 `f-4` 5 |
| Clasament `a-1`, săptămâna 2026-W48 | doar `f-1`, 160 |
| Clasament `a-2` | gol, în orice perioadă |
| Totaluri feed `a-1` | 2 postări, 5 răspunsuri, 25 de puncte |
| Totaluri feed `a-2` | 2 postări (`p-3`, `p-4`), 0 răspunsuri, 0 puncte |
| Totaluri feed, toți artiștii | 4 postări, 5 răspunsuri, 25 de puncte |
| Bonus `a-1` pentru 2026-W49 | `f-2` +500 (loc 1), `f-5` +300 (loc 2), `f-4` +150 (loc 3); după acordare `f-2` are 510 |
| Bonus `a-1` pentru 2026-W48 | doar `f-1` +500 (loc 1) |
| Bonus `a-2` pentru 2026-W49 | refuzat cu `no_ranking` |
| Punctele disponibile ale lui `f-5` | 1210 (nimic blocat) |
| Rândul „Ranguri” al panoului pentru `f-5` | `a-1`, loc 3 |
| Postări „ale mele” în feed | `s-1` și `s-4` sunt ale lui `f-1` |

### 4.9 Traducerile în engleză ale datelor demo

Textele de seed sunt în română; în limba EN se afișează traducerea de mai jos. Un text care nu este în tabel (scris de un organizator sau de un fan) se afișează neschimbat în ambele limbi. Numele pieselor sunt nume proprii și rămân.

| RO | EN |
|---|---|
| Tricou Frontrow (demo) | Frontrow T-shirt (demo) |
| Un tricou cu sigla Frontrow. Se dă pe loc, dacă mai e pe stoc și ai punctele. | A T-shirt with the Frontrow logo. It is given on the spot, if it is in stock and you have the points. |
| Bilet la festival (demo) | Festival ticket (demo) |
| Un loc la un festival al labelului. În demo nu se emite niciun bilet real: apare o acreditare de demo. | A place at one of the label's festivals. No real ticket is issued in the demo: a demo accreditation appears. |
| Meet and greet (demo) | Meet and greet (demo) |
| Zece minute cu artistul, după concert. În demo nu se emite acces real: apare o acreditare de demo. | Ten minutes with the artist, after the concert. No real access is issued in the demo: a demo accreditation appears. |
| Acces backstage (demo) | Backstage access (demo) |
| Acces în culise la un concert. În demo nu se emite acces real: apare o acreditare de demo. | Access backstage at a concert. No real access is issued in the demo: a demo accreditation appears. |
| Teaser pentru „Lumini de neon”: ce zici de refren? | Teaser for “Lumini de neon”: what do you think of the chorus? |
| Din culise, la repetițiile pentru turneu. | Backstage, at the tour rehearsals. |
| „Ultimul tren” cântat live, într-o sală mică. | “Ultimul tren” played live, in a small hall. |
| Videoclipul pentru „Ultimul tren”. Vezi-l până la capăt. | The video for “Ultimul tren”. Watch it to the end. |
| Fă un TikTok pe sound-ul piesei „Lumini de neon” | Make a TikTok on the sound of the song “Lumini de neon” |
| Fă un reel cu refrenul din „Lumini de neon” | Make a reel with the chorus of “Lumini de neon” |
| Adu un prieten la „Ultimul tren” | Bring a friend to “Ultimul tren” |
| Cântă refrenul din „Ultimul tren” pe scenă | Sing the chorus of “Ultimul tren” on stage |

### 4.10 Forma înregistrărilor scrise

Exemple de înregistrări, cu valori (momentele sunt la T din 4.8):

| Eveniment | Înregistrare scrisă |
|---|---|
| Organizatorul adaugă o postare | `feedpost:p-5` = `id` `p-5`, `artist_id` `a-1`, `network` `tiktok`, `url` `https://vm.tiktok.com/ZMdemoE2E1/`, `caption` `Postare adăugată din consolă`, `created_at` momentul, `demo` fals |
| Fanul leagă un cont | `sociallink:f-2:tiktok` = `id` `f-2:tiktok`, `fan_id` `f-2`, `network` `tiktok`, `handle` `nume.nou`, `at` momentul, `simulated` adevărat (înlocuiește rândul vechi al aceluiași fan și al aceleiași rețele) |
| Fanul confirmă un răspuns (cu puncte) | `reply:rp-6` = `id` `rp-6`, `post_id` `p-2`, `fan_id` `f-2`, `at` momentul, `points` 5, `capped` fals, `simulated` adevărat; plus `journal:j-9` = `fan_id` `f-2`, `delta` 5, `reason` `feed_reply`, `ref` `rp-6` |
| Fanul confirmă un răspuns peste plafon | `reply:rp-7` cu `points` 0 și `capped` adevărat; nicio linie de jurnal |
| Fanul ia merch | `request:q-1` = `reward_id` `w-1`, `fan_id` `f-1`, `cost` 100, `status` `aprobata`, `auto` adevărat, `created_at` și `decided_at` egale cu momentul, `reason` gol; plus o linie de jurnal cu `delta` minus 100, `reason` `reward_spent`, `ref` `q-1` |
| Fanul cere un premiu | `request:q-1` = `reward_id` `w-2`, `fan_id` `f-5`, `cost` 800, `status` `in_asteptare`, `auto` fals, `decided_at` gol; nicio linie de jurnal |
| Organizatorul aprobă | aceeași cerere cu `status` `aprobata`, `decided_at` momentul, `reason` gol; plus linia de jurnal `delta` minus 800, `reason` `reward_spent`, `ref` `q-1`; plus acreditarea (4.2) și, pentru `bilet`, intenția din `outbox` |
| Organizatorul refuză | aceeași cerere cu `status` `refuzata`, `decided_at` momentul, `reason` textul scris; nicio linie de jurnal |
| Organizatorul acordă bonusul | trei linii de jurnal: `delta` 500, 300, 150, `reason` `bonus`, `ref` `a-1:2026-W49:1`, `a-1:2026-W49:2`, `a-1:2026-W49:3`, `rank` 1, 2, 3 |
| Organizatorul pornește comutatorul | `reward:w-4` cu `ticket_only` adevărat; nimic altceva nu se schimbă |

## 5. Reguli

### 5.1 Reguli numerotate

**FRF-01.** **Sursele cărților din feed.** Feedul are două surse. (a) Toate postările de artist adăugate de organizator. (b) Trimiterile de fan cu starea `aprobata` (modulul 26) care îndeplinesc toate condițiile: misiunea lor există și nu este de tipul retras `interactiune` (un răspuns la postarea artistului, nu o postare proprie); rețeaua dedusă din adresa trimiterii este una dintre `tiktok`, `instagram`, `youtube` (o trimitere cu gazda „altul” nu apare). Trimiterile în așteptare sau respinse nu apar niciodată. Feedul nu trebuie să conțină nimic altceva.

**FRF-02.** **Ordinea.** Cărțile sunt ordonate de la cea mai nouă la cea mai veche după momentul lor: pentru o postare de artist, momentul adăugării; pentru o trimitere de fan, momentul deciziei (sau, dacă lipsește, momentul trimiterii). La egalitate de moment, ordinea este cea a id-urilor, crescător, comparate ca text (deci `p-1` înaintea lui `p-2`, `s-1` înaintea lui `s-4`).

**FRF-03.** **Filtrul pe artist.** Filtrul păstrează postările de artist ale artistului ales și trimiterile de fan făcute pentru misiunile lui. Un slug necunoscut sau absent nu filtrează nimic.

**FRF-04.** **Ce poartă o carte.** O carte are exact: id, sursa (`artist` sau `fan`), artistul, autorul (numele artistului pentru o postare de artist, numele fanului pentru o postare de fan), fanul (doar pentru postare de fan), rețeaua, adresa, textul ținut de noi (textul organizatorului sau titlul misiunii), momentul, semnul demo (la postarea unui fan este semnul demo al fanului), dacă postarea este a privitorului și dacă privitorul a confirmat deja un răspuns. Nu are imagini, nu are miniatură, nu are numere de aprecieri, vizualizări sau comentarii, nu are conținutul postării. Pagina nu trebuie să încarce nimic de la TikTok, Instagram sau YouTube (niciun cadru, element video, script, imagine sau foaie de stil de acolo) și nu trebuie să facă nicio cerere de rețea către ele.

**FRF-05.** **Cine vede ce.** Oricine are drum prin poartă spre zona fanului poate citi feedul, clasamentul și magazinul, chiar fără profil. Doar un fan poate confirma răspunsuri, lega conturi sau cere premii. Pentru un privitor fără profil, „postarea mea” și „am răspuns deja” sunt mereu false.

**FRF-06.** **Cinci puncte, o dată pe postare.** Un răspuns confirmat valorează 5 puncte. Același fan poate confirma un singur răspuns pe postare; a doua încercare este refuzată cu codul `already_replied`. Aceeași postare poate fi confirmată de fani diferiți, fiecare o dată. O trimitere de fan aprobată plătește la fel ca o postare de artist (5 puncte).

**FRF-07.** **Plafonul zilei.** Un fan poate primi puncte pentru cel mult 10 postări pe zi calendaristică din București (50 de puncte pe zi). Se numără răspunsurile fanului cu puncte mai mari ca 0 care cad în aceeași zi din București cu momentul confirmării curente. Ziua din București începe la 00:00 și se termină la 24:00 ora Europei/București (ora de iarnă este UTC+2, ora de vară UTC+3; vezi 5.10). Un răspuns care a dat 0 puncte nu se numără la plafon. Plafonul este pe fan: fiecare fan are al lui.

**FRF-08.** **Peste plafon.** Dacă fanul a primit deja puncte pentru 10 postări azi, confirmarea merge în continuare: se înregistrează un răspuns cu `points` 0 și `capped` adevărat, nu se scrie nicio linie de jurnal, iar postarea rămâne „făcută” (nu mai poate fi confirmată a doua oară, nici mâine, și nu plătește mâine). Mesajul de succes spune că răspunsul dă 0 puncte (vezi 3.1.1). La începutul zilei următoare din București contorul revine la zero și următoarea postare nouă dă din nou 5 puncte.

**FRF-09.** **Propria postare.** Fanul nu primește puncte pentru propria postare (trimiterea lui aprobată în feed). Cardul nu are formular „Am răspuns”, iar serverul refuză cu codul `own_post`.

**FRF-10.** **Cont legat necesar.** Răspunsul la o postare cere un cont legat al fanului pe rețeaua postării (TikTok pentru o postare TikTok etc.). Fără el, serverul refuză cu codul `link_missing` și nu se scrie nimic. Cardul spune acest lucru înainte de apăsare (vezi 3.1.2).

**FRF-11.** **Ordinea verificărilor la „Am răspuns”.** Serverul verifică, în această ordine, și se oprește la prima care nu trece: (1) apelantul este un fan (rolul „membru” al domeniului), altfel `not_allowed`; (2) profilul fanului există, altfel `fan_missing`; (3) postarea este în feed pentru acest fan, altfel `post_missing` (inclusiv pentru trimiteri în așteptare, respinse sau cu alt id); (4) postarea nu este a fanului, altfel `own_post`; (5) fanul are cont legat pe rețeaua postării, altfel `link_missing`; (6) fanul nu a confirmat deja postarea, altfel `already_replied`.

**FRF-12.** **O linie de jurnal, doar pentru puncte.** Un răspuns cu puncte scrie exact o linie de jurnal: `feed_reply`, +5, `ref` = id-ul răspunsului. Un răspuns cu 0 puncte nu scrie nicio linie. Sunt exact atâtea linii `feed_reply` câte răspunsuri au dat puncte.

**FRF-13.** **Jurnalul nu plătește de două ori.** Perechea (`reason`, `ref`) este unică în jurnal: o a doua scriere cu aceeași pereche nu adaugă nimic și întoarce linia existentă. Numerele `seq` sunt 1, 2, 3 fără goluri și fără repetări. Soldul unui fan este suma `delta` ale liniilor lui și poate fi reconstruit oricând numai din jurnal.

**FRF-14.** **Forma numelui de cont.** Numele de cont se taie la margini (spațiile de la început și de la sfârșit) și i se scoate un singur „@” de la început. Apoi: pentru TikTok și Instagram are 2 până la 30 de caractere dintre literele A-Z și a-z (fără diacritice), cifre, liniuță jos și punct, începe cu literă, cifră sau liniuță jos și se termină cu literă, cifră sau liniuță jos (deci nu începe și nu se termină cu punct); pentru YouTube se acceptă în plus liniuța, în interior (nu la început și nu la sfârșit). Orice altceva (spații, „/”, „@” în interior, o adresă întreagă, diacritice, mai puțin de 2 sau mai mult de 30 de caractere) este refuzat cu codul `handle_invalid`. Nu se întreabă nicio rețea dacă numele există. Numele se păstrează cu literele cum le-a scris fanul, fără „@”.

**FRF-15.** **Un cont pe rețea.** Un fan are cel mult un cont legat pe fiecare rețea (cheia este fanul și rețeaua). A doua legare pe aceeași rețea înlocuiește numele, iar rândul nou trece la sfârșitul listei. Fanul poate avea până la trei conturi (câte unul pe rețea).

**FRF-16.** **Cine adaugă postări.** Doar organizatorul (și proprietarul ca organizator) adaugă postări de artist. Fanul, artistul și vizitatorul primesc `not_allowed`. Nu există editare sau ștergere a unei postări de feed.

**FRF-17.** **Validarea linkului de feed.** Linkul trebuie să fie o adresă https simplă, pe una dintre gazdele permise, cu o cale proprie. Regulile exacte și codurile de eroare sunt în 5.3.

**FRF-18.** **Textul postării.** Textul se curăță înainte de verificare: orice caracter de control (coduri 0 până la 31 și 127 până la 159) devine spațiu, orice șir de spații (inclusiv rânduri noi și tabulatori) devine un singur spațiu, apoi se taie marginile. Se păstrează orice altceva, inclusiv semne ca „<” și „>” (nu se interpretează ca marcaj). Lungimea maximă este de 140 de caractere (numărate ca simboluri, nu ca octeți) după curățare; peste atât: `caption_long`. Un text gol este permis.

**FRF-19.** **Același link o singură dată.** Dacă adresa normalizată este deja la o postare de artist din feed (la același artist sau la altul), postarea nu se mai adaugă: `post_duplicate`. Verificarea se face doar după ce celelalte verificări au trecut și compară numai cu postările de artist (nu cu trimiterile de fan).

**FRF-20.** **Id și câmpuri la adăugare.** Postarea nouă primește id-ul `p-<n>` cu n = cel mai mare număr de id existent plus 1 (sau 1 dacă nu există nicio postare), rețeaua dedusă din gazdă, adresa normalizată, textul curățat, momentul adăugării și `demo` fals. Ea apare imediat în feedul fanilor (în fruntea listei, fiind cea mai nouă) și în fruntea listei din consolă.

**FRF-21.** **Cadrul feedului.** Pagina feedului este exact cât ecranul (fără derulare a paginii): cadrul de derulare ocupă tot ce rămâne între bara de sus și bara de file; un card încape întreg în el și nimic nu derulează în interiorul unui card. Derularea este verticală cu „snap” obligatoriu, fiecare card este la fel de înalt ca cadrul, se oprește la începutul lui și nu poate fi sărit (un gest nu trece peste o carte). Cadrul se poate parcurge cu tastatura (focus, apoi săgeți și Page Down/Page Up) și are derulare „smooth” numai dacă utilizatorul nu a cerut mișcare redusă. Pe telefon (<768 px) cadrul umple ecranul între bara de sus (sub 72 px de marginea de sus) și bara de file (cu banda „Demo” de 36 px și bara de file de 52 px sub el), fără margini laterale.

**FRF-22.** **Acțiunea principală și contorul.** Fiecare card are o singură acțiune principală, după tabelul din 3.1.2. Contorul zilei arată „Azi: {n} din 10 postări cu puncte, {p} din 50 de puncte” cu n = răspunsurile fanului cu puncte din ziua curentă din București și p = n × 5 (nu numără răspunsurile de 0 puncte); la n de 10 sau mai mult se adaugă propoziția despre limită.

**FRF-23.** **Clasamentul pe artist.** Există un clasament separat pentru fiecare artist. Într-un clasament contează doar punctele câștigate pentru acel artist (vezi FRF-24). Nu există clasament general.

**FRF-24.** **Ce linii de jurnal contează.** Doar liniile cu `delta` pozitiv. O linie aparține unui artist astfel: `feed_reply` aparține artistului postării la care s-a răspuns (artistul postării de artist sau artistul misiunii pentru care s-a făcut trimiterea de fan); `submission_approved` și `views` (modulul 26; `ref` este id-ul trimiterii, eventual urmat de „#” și un sufix) aparțin artistului misiunii trimiterii; liniile vechi `like` și `comment` aparțin artistului misiunii trimiterii la care s-a reacționat. `referral`, `bonus`, `reward_spent` și `adjustment` nu aparțin niciunui artist: nu urcă un loc, deci bonusul nu poate schimba clasamentul. Pentru o perioadă „săptămână”, se iau doar liniile al căror moment (`at`) cade în acea săptămână ISO din București.

**FRF-25.** **Ordinea și locurile.** Fanii cu cel puțin 1 punct se ordonează după puncte, descrescător; la egalitate câștigă fanul mai vechi, adică cel cu numărul din id mai mic (`f-2` înaintea lui `f-5`). Locurile sunt 1, 2, 3, ... fără locuri egale. Numele din rând este numele fanului.

**FRF-26.** **Primii 20 și locul propriu.** Clasamentul afișează primii 20. Fanul curent își vede locul chiar dacă e mai jos, într-un card separat, și linia „Locul tău: {loc} din {total}” (total = toți fanii cu puncte pe acel clasament). Un privitor fără profil sau fără puncte pe clasament nu are loc propriu.

**FRF-27.** **Perioada și artistul implicit.** Perioadele sunt „Săptămâna asta” (săptămâna ISO curentă din București) și „Tot timpul”. Implicit este „Săptămâna asta”; orice valoare a parametrului `perioada` în afară de `total` înseamnă săptămâna. Artistul implicit este primul artist; un slug necunoscut înseamnă primul artist. Titlul listei pe săptămână arată intervalul de zile („30 nov. - 6 dec. 2026”), niciodată eticheta „2026-W49”.

**FRF-28.** **Bonusul de săptămână.** Organizatorul acordă, pentru un artist și o săptămână, 500 de puncte locului 1, 300 locului 2 și 150 locului 3 din clasamentul acelei săptămâni. Fiecare linie se scrie în jurnal cu `reason` `bonus`, `ref` `<id artist>:<săptămână>:<loc>`, `delta` suma și `rank` locul din acel moment. Bonusul se poate acorda o singură dată pe artist și pe săptămână; este disponibil pentru săptămâna curentă și pentru cea dinainte în consolă (serverul acceptă orice săptămână trecută sau curentă).

**FRF-29.** **Bonusul: refuzuri și repetări.** Serverul verifică în ordine: (1) apelantul este organizator, altfel `not_allowed`; (2) artistul există, altfel `artist_missing`; (3) săptămâna are forma `AAAA-Wxx` (de exemplu `2026-W49`, xx de la 01 la 53) și nu este mai târzie decât săptămâna curentă, altfel `week_invalid` (o săptămână viitoare, `2027-W01` când e 2026-W49, sau un text oarecare); (4) dacă există deja linii de bonus pentru acel artist și acea săptămână, răspunsul este un succes cu „era deja acordat” și nu se adaugă nimic, chiar dacă clasamentul s-a schimbat între timp; (5) dacă nimeni nu are puncte în acea săptămână, `no_ranking` (nu se acordă nimic și se poate acorda mai târziu); (6) altfel se scriu liniile pentru primii trei (sau mai puțini, dacă sunt mai puțini clasați). Dacă s-au scris mai puțin de trei linii, bonusul se consideră acordat (nu se completează mai târziu).

**FRF-30.** **Catalogul și ordinea din magazin.** Magazinul arată toate premiile, în ordinea în care sunt înregistrate. Pentru un fan, întâi vin premiile pe care le poate lua acum (fără blocaj), apoi cele blocate, fiecare grup păstrând ordinea premiilor. Pentru vizitator nu se calculează blocaje.

**FRF-31.** **Felurile și modurile de premii.** Un premiu este de fel `merch`, `bilet`, `meet` sau `backstage` și are mod `auto` (se dă pe loc) sau `cerere` (decide un om). În datele demo doar tricoul este `auto`. Bilet, meet and greet și backstage fac acreditare de demo la aprobare; merch nu.

**FRF-32.** **Puncte blocate și disponibile.** Punctele blocate ale unui fan sunt suma costurilor cererilor lui `in_asteptare`. Punctele disponibile sunt soldul minus punctele blocate, dar niciodată mai puțin de 0. Soldul nu se schimbă la o cerere în așteptare; ce e blocat nu se poate cheltui a doua oară. Soldul și punctele câștigate în total nu coboară niciodată sub 0 prin cheltuieli.

**FRF-33.** **Stocul.** Unitățile rămase ale unui premiu = `stock` minus numărul cererilor acelui premiu care nu sunt `refuzata` (cele în așteptare și cele aprobate țin fiecare câte o unitate; un refuz o eliberează), dar niciodată mai puțin de 0. Un premiu necunoscut are 0 unități. Stocul nu trebuie să ajungă negativ nici sub cereri simultane (FRF-45).

**FRF-34.** **Ordinea blocajelor.** Motivele pentru care un fan nu poate lua un premiu se verifică în ordinea: (1) `out_of_stock` dacă nu mai e nicio unitate; (2) `ticket_required` dacă premiul este „doar pentru posesori de bilet” și fanul nu are bilet; (3) `level_too_low` dacă premiul cere un nivel pe care fanul nu l-a atins; (4) `already_pending` dacă fanul are deja o cerere în așteptare pentru același premiu (cel mult una pe premiu); (5) `not_enough_points` dacă punctele disponibile sunt mai mici decât costul. Primul care se aplică este cel afișat și cel întors de server.

**FRF-35.** **Merch pe loc.** La un premiu cu mod `auto` cererea se aprobă în același moment: se scrie cererea cu `status` `aprobata`, `auto` adevărat, `decided_at` egal cu momentul cererii, și o linie de jurnal `reward_spent` cu minus costul, `ref` = id-ul cererii. Stocul scade cu 1.

**FRF-36.** **Cererea.** La un premiu cu mod `cerere` se scrie cererea cu `status` `in_asteptare`, `decided_at` gol, costul din acel moment. Nu se scrie nicio linie de jurnal. Punctele rămân în sold, dar devin blocate; unitatea rămâne ținută. Un fan are cel mult o cerere în așteptare pe premiu, dar poate avea cereri în așteptare la premii diferite dacă punctele disponibile ajung.

**FRF-37.** **Aprobarea.** Organizatorul aprobă o cerere în așteptare: serverul verifică, în ordine, că apelantul este organizator (`not_allowed`), că cererea există (`request_missing`), că nu a fost refuzată deja (`already_decided`) și că fanul are în sold cel puțin costul (`not_enough_points`; se compară cu soldul, nu cu punctele disponibile, deoarece cererea însăși ține punctele). Apoi scrie linia de jurnal `reward_spent` cu minus costul, `ref` = id-ul cererii, și schimbă cererea în `aprobata` cu `decided_at` momentul și motiv gol. Punctele blocate se eliberează în același timp (cererea nu mai e în așteptare).

**FRF-38.** **Refuzul.** Organizatorul refuză o cerere în așteptare cu un motiv scris pentru fan. Cererea devine `refuzata` cu `decided_at` momentul și `reason` textul. Nu se scrie nicio linie de jurnal; punctele blocate se întorc în cele disponibile, iar unitatea se întoarce în stoc. Un refuz pe o cerere deja aprobată sau deja refuzată dă `already_decided`.

**FRF-39.** **Limitele motivului.** Motivul se taie la margini și trebuie să aibă 3 până la 280 de caractere: sub 3 `reject_reason`, peste 280 `reject_reason_long`. Fanul citește motivul pe panoul lui (modulul 26), la cererea refuzată.

**FRF-40.** **Aprobare repetată.** A doua apăsare pe „Aprobă” pentru o cerere deja aprobată nu schimbă nimic: nu se scrie nicio linie nouă, nu se face a doua acreditare, ora deciziei rămâne cea veche, iar interfața afișează tot mesajul de succes. Aprobarea unei cereri refuzate dă `already_decided`.

**FRF-41.** **Acreditarea de demo.** La aprobarea unei cereri pentru un premiu de fel `bilet`, `meet` sau `backstage` se emite, prin mecanismul de acreditări din [14 Acreditări](14-acreditari-poarta-teren.md), o acreditare de tip `fan` cu zonele și orele din 4.2, o singură dată pe cerere (a doua aprobare, o reîncercare după un conflict sau o apăsare dublă găsește insigna existentă, chiar oprită, și nu face alta; o insignă lipsă, de exemplu dintr-o aprobare mai veche, se face la reîncercare). Merch, o cerere în așteptare și un refuz nu fac insignă. Insigna apare pe panoul fanului (modulul 26) cu codul QR și codul scris, iar organizatorul o poate retrage din lista de acreditări (butonul „Retrage” de pe rândul marcat „Frontrow · demo”); retragerea nu întoarce punctele.

**FRF-42.** **Intenția de bilet.** La aprobarea unei cereri pentru un premiu de fel `bilet` se scrie în `outbox` o singură intenție `grant_ticket` (forma în [02 Magazia de date](02-magazie-date.md)); nu se trimite nimic nicăieri. A doua aprobare nu scrie altă intenție. Meet and greet, backstage și merch nu scriu intenție.

**FRF-43.** **Comutatorul „doar pentru posesori de bilet”.** Organizatorul poate porni sau opri comutatorul pe un premiu. Implicit este oprit (și orice premiu care nu are câmpul se comportă ca oprit). Pornit, un fan fără bilet vede pe premiu „Doar cu bilet” și blocajul `ticket_required`, iar serverul refuză cererea cu `ticket_required` fără să țină puncte. Schimbarea comutatorului nu atinge nimic altceva: nici punctele, nici prețul, nici stocul, nici cererile deja făcute (o cerere în așteptare nu se anulează când se pornește comutatorul). Apelul care nu schimbă nimic (comutatorul e deja în starea cerută) reușește fără efect. Doar organizatorul poate schimba comutatorul (`not_allowed` altfel); un premiu necunoscut dă `reward_missing`.

**FRF-44.** **„Are bilet” se calculează din comenzi.** Un fan are bilet dacă profilul lui este legat de un cont de client (modulul 26) și există o comandă a acelui cont (după e-mail, comparat cu litere mici și fără spații la margini) care a produs cel puțin un bilet. Un fan fără cont legat, sau al cărui cont nu a cumpărat nimic, nu are bilet. Un bilet al cărui ordin nu mai există în magazie nu contează. Informația nu se ia niciodată dintr-un câmp al fanului și fanul nu o poate scrie. Același calcul alimentează insigna „Are bilet” / „Fără bilet” din consolă și blocajul din magazin; se face în interiorul aceleiași scrieri serializate pe care se verifică cererea.

**FRF-45.** **Scrieri serializate.** Fiecare acțiune care scrie (răspuns, legare de cont, cerere, decizie, comutator, bonus, postare de feed) se execută într-o singură scriere serializată pe întreaga colecție `frontrow`, citind starea, verificând regulile și scriind rezultatul fără ca altă scriere să intre între timp. Astfel doi fani care cer simultan ultima unitate nu pot trece amândoi: unul primește cererea, celălalt `out_of_stock`; stocul și punctele nu coboară sub zero. Același lucru este valabil pentru răspunsuri simultane la aceeași postare (doar unul trece, celălalt primește `already_replied`).

**FRF-46.** **Confidențialitate.** Adresa de e-mail a unui cumpărător nu apare niciodată în feed, în clasament, în magazin, în consola Frontrow (afară de insigna „Are bilet” / „Fără bilet”) sau în exporturi. Paginile `/frontrow/feed` și `/frontrow/clasament` și panoul artistului nu trebuie să conțină nicio adresă de forma `ceva@example.test`. Legătura cont și profil este ținută separat de fan.

**FRF-47.** **Cum se scrie un număr de puncte.** Orice număr de puncte din interfață se scrie împreună cu substantivul lui, prin regula unică din 5.11 („1 punct”, „2 puncte”, „20 de puncte”, „1 point”, „2 points”). Niciun text nu trebuie să pună un număr în fața unui „puncte” sau „points” fix (ar fi greșit la 1 și la 20). Numerele au separatorul de mii al limbii („1.210” în română, „1,210” în engleză).

**FRF-48.** **Nivelurile.** Nivelul unui fan se calculează din punctele câștigate în total (suma liniilor cu `delta` pozitiv), nu din sold, deci cheltuiala nu coboară nivelul: `fan` de la 0, `superfan` de la 1000, `crew` de la 5000. Un premiu cu nivel minim se poate cere doar de la acel nivel în sus; ordinea nivelurilor este fan, superfan, crew. Un fan cu 800 de puncte câștigate și 800 în sold nu poate cere biletul (`level_too_low`), deși are punctele.

**FRF-49.** **Matricea de acces.** Acțiunile domeniului și cine le poate face: vizitatorul fără profil poate doar vedea (misiuni, feed, clasament, magazin); „membru” (fanul) poate vedea tot ce vede vizitatorul și, în plus, trimite dovezi, vede panoul, confirmă răspunsuri în feed, leagă conturi și cere premii; „organizator” poate vedea, aproba, refuza, crea și închide misiuni, adăuga postări de feed, acorda bonusul, decide cereri de premii și actualiza vizualizările; „artist” poate vedea misiuni, feed, clasament, magazin, zona actului lui și poate propune misiuni, dar nu poate adăuga postări de feed, confirma răspunsuri sau cere premii. Orice încercare a unui rol care nu are dreptul întoarce `not_allowed` din domeniu, iar la poartă paginile din afara drepturilor rolului întorc 403.

**FRF-50.** **Etichete de simulare.** Orice element simulat spune asta pe ecran: legarea contului („legătură simulată în demo: niciun cont real nu e legat, nicio cifră reală nu e citită”), verificarea răspunsului („verificare simulată în demo”), premiile („Demo: nu se emite niciun bilet sau acces real...”), datele inventate (insigna „Date demo”). Aplicația nu trebuie să se prezinte ca o verificare reală a vreunei rețele.

**FRF-51.** **Limbă, liniuță lungă, telefon.** Toate textele au variantă RO și EN. Nicio pagină nu trebuie să conțină liniuța lungă. La lățimea unui telefon (390 px) nicio pagină din acest modul nu trebuie să deruleze pe orizontală, nici în română, nici în engleză.

**FRF-52.** **Resetarea.** „Pornește de la zero” (modulul 04) aduce Frontrow la datele din 4.8: șterge fanii intrați între timp, răspunsurile, conturile legate, cererile, bonusurile și insignele de demo făcute de premii, redă cele 5 răspunsuri, cele 5 conturi sociale, cele 4 postări de artist și cele 4 premii (cu stocul întreg și cu comutatorul oprit). Intențiile din `outbox` se șterg în același grup.

### 5.2 Cum se alcătuiește feedul, pas cu pas

1. Se pornește de la postările de artist, toate, fiecare devenind o carte cu sursa `artist`, autorul numele artistului, textul `caption` și momentul `created_at`.
2. Se adaugă o carte pentru fiecare trimitere de fan aprobată care trece de FRF-01: sursa `fan`, autorul numele fanului, artistul misiunii, textul titlul misiunii, adresa trimiterii, rețeaua dedusă din gazda trimiterii, momentul deciziei (sau al trimiterii dacă lipsește).
3. Pentru fiecare carte se calculează „a mea” (trimiterea aparține fanului curent) și „am răspuns” (există un răspuns al fanului curent la acel id).
4. Dacă este dat filtrul de artist, se păstrează doar cărțile acelui artist.
5. Se ordonează după FRF-02.
6. Pagina afișează cărțile în ordine, numerotate „Postarea {n} din {m}”.

Contorul zilei se calculează separat: numărul răspunsurilor fanului cu puncte pozitive în ziua curentă din București. Punctele rămase pe azi sunt 10 minus acest număr, dar niciodată sub 0.

### 5.3 Validarea unui link de feed

Linkul introdus de organizator se verifică așa (în ordinea dată; prima nepotrivire dă codul):

1. Se taie spațiile de la margini. Gol: `link_empty`.
2. Mai lung de 500 de caractere: `link_long`.
3. Nu se poate citi ca adresă web: `link_invalid`.
4. Schema nu este exact `https`: `feed_link_https` (inclusiv `http`, `ftp`, `javascript`).
5. Are nume de utilizator, parolă sau port: `feed_link_host`.
6. Gazda (cu litere mici) nu se potrivește integral cu una dintre: `tiktok.com`, `instagram.com`, `youtube.com`, fiecare singură sau cu unul dintre prefixele `www.`, `m.`, `vm.`; sau `youtu.be`, singură sau cu `www.` (fără `m.`, fără `vm.`). Potrivirea este pe numele întreg al gazdei: `tiktok.com.example.org`, `eviltiktok.com`, `a.b.tiktok.com`, `www.tiktok.com.evil.io`, `youtube.com.evil.io`, `youtube.co`, `instagr.am`, `m.youtu.be` sunt toate refuzate cu `feed_link_host`.
7. Calea este goală sau doar „/”: `feed_link_path`.

Rețeaua este `tiktok` pentru gazdele TikTok, `instagram` pentru cele Instagram, `youtube` pentru `youtube.com`, `m.youtube.com`, `vm.youtube.com`, `www.youtube.com`, `youtu.be` și `www.youtu.be`. Adresa se păstrează normalizată, așa cum o scrie biblioteca standard de adrese: gazda cu litere mici, schema cu litere mici, calea neschimbată.

| Introdus | Rezultat |
|---|---|
| `https://www.tiktok.com/@x.demo/video/1` | `tiktok`, acceptat |
| `https://tiktok.com/@x.demo/video/1` | `tiktok`, acceptat |
| `https://vm.tiktok.com/ZMdemo1/` | `tiktok`, acceptat |
| `https://m.tiktok.com/v/1` | `tiktok`, acceptat |
| `https://instagram.com/p/DEMOx/`, `https://www.instagram.com/reel/DEMOx/`, `https://m.instagram.com/p/DEMOx/` | `instagram`, acceptat |
| `https://www.youtube.com/watch?v=DEMOx`, `https://m.youtube.com/watch?v=DEMOx`, `https://youtu.be/DEMOx`, `https://www.youtu.be/DEMOx` | `youtube`, acceptat |
| `  HTTPS://WWW.TikTok.COM/@x.demo/video/2  ` | `tiktok`, acceptat, păstrat ca `https://www.tiktok.com/@x.demo/video/2` |
| `http://www.tiktok.com/@x.demo/video/1`, `ftp://www.tiktok.com/x`, `javascript:alert(1)` | `feed_link_https` |
| `https://example.com/@x/video/1`, `https://tiktok.com.example.org/@x/video/1`, `https://eviltiktok.com/@x/video/1`, `https://a.b.tiktok.com/@x/video/1`, `https://www.tiktok.com.evil.io/@x`, `https://youtube.com.evil.io/watch?v=1`, `https://www.youtube.co/watch?v=1`, `https://www.instagr.am/p/x/`, `https://m.youtu.be/x` | `feed_link_host` |
| `https://user:pass@www.tiktok.com/@x/video/1`, `https://www.tiktok.com:8443/@x/video/1` | `feed_link_host` |
| `https://www.tiktok.com/`, `https://www.tiktok.com` | `feed_link_path` |
| (gol) | `link_empty` |
| `nu e un link` | `link_invalid` |

### 5.4 Fluxul „Leagă contul”

Intrare: câmpurile `network` și `handle`. Pași, cu verificările în ordine:
1. Apelantul este o sesiune de client (altfel `not_allowed`).
2. Apelantul este un fan (are profil); altfel `not_allowed` (un cumpărător fără profil sau orice alt rol).
3. Profilul fanului există în date, altfel `fan_missing`.
4. `network` este una dintre `tiktok`, `instagram`, `youtube`, altfel `network_invalid` (de exemplu `facebook`).
5. `handle` trece de FRF-14, altfel `handle_invalid`.
6. Se scrie contul legat (FRF-15) cu `at` = momentul și `simulated` adevărat. Răspuns: succes cu numele păstrat.
Nimic nu iese din aplicație; nu se face nicio cerere către vreo rețea.

### 5.5 Fluxul „Am răspuns”

Intrare: câmpul `post` (id-ul cărții). Pași: sesiune de client (altfel `not_allowed`); apoi verificările din FRF-11 în ordinea dată; apoi: valoarea este 5; punctele date sunt 5 dacă fanul a primit deja puncte pentru mai puțin de 10 postări azi (FRF-07), altfel 0; se creează răspunsul cu id `rp-<n>` (n = maximul existent plus 1), `at` momentul, `points`, `capped` adevărat dacă punctele sunt sub 5, `simulated` adevărat; dacă punctele sunt peste 0 se scrie linia de jurnal `feed_reply` (FRF-12). Răspuns: succes cu numărul de puncte date; interfața arată mesajul cu puncte sau mesajul „0 puncte” (3.1.1). După succes pagina se reîmprospătează (butonul devine „Răspuns confirmat”, contorul zilei crește, panoul fanului arată linia).

### 5.6 Fluxul „Adaugă în feed”

Intrare: `artist` (id), `url`, `caption`. Pași: organizator (altfel `not_allowed`). Se adună toate erorile și se întorc împreună, în ordinea: artist (`mission_artist` dacă artistul nu există), link (5.3), text (`caption_long`). Dacă există vreo eroare, nu se scrie nimic. Dacă adresa normalizată există deja la o postare de artist: `post_duplicate`. Altfel se scrie postarea (FRF-20). Răspuns: succes „Postarea e în feed.”.

### 5.7 Clasamentul și bonusul, algoritm

**Clasament** (artist, perioadă, privitor):
1. Pentru fiecare linie de jurnal cu `delta` pozitiv se află artistul ei (FRF-24); se sar liniile fără artist sau cu alt artist.
2. Pentru perioada „săptămână” se sar liniile al căror moment nu cade în săptămâna cerută (cheia de săptămână a momentului, vezi 5.10).
3. Se adună punctele pe fan.
4. Se păstrează doar fanii cu total mai mare ca 0.
5. Se ordonează după puncte descrescător, apoi după numărul din id crescător.
6. Se numerotează 1, 2, 3, ...
7. Primii 20 formează lista; locul privitorului se caută în lista completă; totalul este numărul tuturor fanilor clasați.

**Bonus** (artist, săptămână): FRF-28 și FRF-29. Clasamentul folosit este cel de „săptămână” pentru acea cheie, luat primii 3. Liniile se scriu în ordinea locurilor 1, 2, 3, fiecare cu `rank` locul, la momentul acordării. Răspunsul spune dacă a fost deja acordat și întoarce liniile scrise sau existente.

### 5.8 Acțiunile, intrările, ieșirile și codurile de eroare

Modulul nu are rute `/api`. Acțiunile sunt trimiteri de formular către server (în aplicația existentă sunt acțiuni de server ale framework-ului; un constructor poate folosi acțiuni de server sau rute POST proprii, cu același contract). Fiecare acțiune întoarce fie succes cu o cheie de mesaj și eventual un număr sau un nume, fie o listă de coduri de eroare pe care pagina o transformă în text. Starea HTTP a răspunsului este 200 în ambele cazuri; refuzul la nivel de pagină este 403 sau redirect (5.12).

| Acțiune | Cine | Intrări | Succes | Erori posibile |
|---|---|---|---|---|
| „Am răspuns” | fan | `post` | mesajul cu puncte (cu `n`) sau mesajul cu 0 puncte | `not_allowed`, `fan_missing`, `post_missing`, `own_post`, `link_missing`, `already_replied` |
| „Leagă contul” | fan | `network`, `handle` | „Legat în demo: @{nume}...” cu numele păstrat | `not_allowed`, `fan_missing`, `network_invalid`, `handle_invalid` |
| „Ia acum” / „Cere premiul” | fan | `reward` | „Gata. Premiul e al tău...” (merch) sau „Cererea a plecat...” | `not_allowed`, `fan_missing`, `reward_missing`, `out_of_stock`, `ticket_required`, `level_too_low`, `already_pending`, `not_enough_points` |
| „Adaugă în feed” | organizator | `artist`, `url`, `caption` | „Postarea e în feed.” | `not_allowed`, `mission_artist`, `link_empty`, `link_long`, `link_invalid`, `feed_link_https`, `feed_link_host`, `feed_link_path`, `caption_long`, `post_duplicate` |
| „Aprobă cererea” / „Refuză și întoarce punctele” | organizator | `request`, `decision` (`approve` sau `refuse`), `reason` (la refuz) | „Aprobată. Punctele au fost scăzute din cont.” sau „Refuzată. Punctele s-au întors la fan.” | `not_allowed`, `request_missing`, `already_decided`, `not_enough_points`, `reject_reason`, `reject_reason_long` |
| Comutatorul „doar pentru posesori de bilet” | organizator | `reward`, `on` (`on` sau `off`) | „Premiul este acum doar pentru posesori de bilet.” sau „Premiul poate fi cerut din nou de orice fan.” | `not_allowed`, `reward_missing` |
| „Acordă bonusul” | organizator | `artist`, `week` | „Bonus acordat: {n} fani.” sau „Bonusul acestei săptămâni era deja acordat. Nu s-a adăugat nimic.” | `not_allowed`, `artist_missing`, `week_invalid`, `no_ranking` |

Prima verificare a oricărei acțiuni a fanului este că sesiunea este de client; prima a oricărei acțiuni a organizatorului este că sesiunea este de organizator sau de proprietar; altfel `not_allowed`.

**Textele codurilor** (se afișează, unite cu un spațiu când sunt mai multe; un cod fără text propriu primește textul general „Nu a mers. Încearcă din nou.” / „That did not work. Try again.”):

| Cod | RO | EN |
|---|---|---|
| `not_allowed` | „Rolul tău nu poate face asta.” | „Your role cannot do this.” |
| `fan_missing` | „Intră mai întâi ca fan.” | „Enter as a fan first.” |
| `post_missing` | „Postarea nu este în feed.” | „This post is not in the feed.” |
| `own_post` | „La propria postare nu primești puncte.” | „You get no points for your own post.” |
| `link_missing` | „Leagă mai întâi un cont de pe rețeaua postării (Panoul meu, „Leagă contul”).” | „Link an account on the post's network first (My panel, “Link your account”).” |
| `already_replied` | „Ai confirmat deja un răspuns la această postare.” | „You already confirmed a reply to this post.” |
| `network_invalid` | „Alege TikTok, Instagram sau YouTube.” | „Choose TikTok, Instagram or YouTube.” |
| `handle_invalid` | „Numele contului are 2 până la 30 de caractere: litere, cifre, puncte sau liniuță jos, fără spații și fără adresă.” | „An account name has 2 to 30 characters: letters, digits, dots or underscores, no spaces and no address.” |
| `mission_artist` | „Alege un artist.” | „Choose an artist.” |
| `link_empty` | „Lipește linkul postării.” | „Paste the link of your post.” |
| `link_long` | „Linkul este prea lung.” | „The link is too long.” |
| `link_invalid` | „Asta nu pare o adresă web. Copiază linkul întreg al postării.” | „That does not look like a web address. Copy the full link of the post.” |
| `feed_link_https` | „Sunt acceptate doar linkuri care încep cu https.” | „Only links that start with https are accepted.” |
| `feed_link_host` | „Linkul trebuie să fie de pe tiktok.com, instagram.com, youtube.com sau youtu.be (și cu www., m. sau vm. în față). Alte adrese nu se primesc.” | „The link must be on tiktok.com, instagram.com, youtube.com or youtu.be (with or without www., m. or vm. in front). Other addresses are not accepted.” |
| `feed_link_path` | „Linkul trebuie să ducă la o postare, nu la prima pagină a rețelei.” | „The link must lead to a post, not to the front page of the network.” |
| `post_duplicate` | „Linkul acesta este deja în feed.” | „This link is already in the feed.” |
| `caption_long` | „Textul postării are cel mult 140 de caractere.” | „The text of a post has 140 characters at most.” |
| `reward_missing` | „Premiul nu există.” | „This reward does not exist.” |
| `out_of_stock` | „Premiul nu mai este pe stoc.” | „This reward is out of stock.” |
| `ticket_required` | „Premiul acesta este doar pentru cei care au bilet.” | „This reward is only for people who hold a ticket.” |
| `level_too_low` | „Nu ai încă nivelul cerut pentru acest premiu.” | „You do not have the level this reward needs yet.” |
| `already_pending` | „Ai deja o cerere în așteptare pentru acest premiu.” | „You already have a request waiting for this reward.” |
| `not_enough_points` | „Nu ai destule puncte disponibile.” | „You do not have enough available points.” |
| `request_missing` | „Cererea nu există.” | „This request does not exist.” |
| `already_decided` | „Pentru această postare s-a hotărât deja.” | „This post has already been decided.” |
| `reject_reason` | „Scrie motivul respingerii, ca fanul să-l poată citi.” | „Write the reason for the rejection, so the fan can read it.” |
| `reject_reason_long` | „Motivul este prea lung.” | „The reason is too long.” |
| `artist_missing` | „Artistul nu există.” | „This artist does not exist.” |
| `week_invalid` | „Alege săptămâna asta sau una dinainte.” | „Choose this week or an earlier one.” |
| `no_ranking` | „Nimeni nu are încă puncte în clasamentul acestei săptămâni.” | „Nobody has points on this week's board yet.” |

Notă: `already_decided` folosește același text și pentru cereri de premii (textul vorbește despre „postare”); se păstrează literă cu literă.

### 5.9 Fluxurile magazinului, pas cu pas

**Cerere sau luare pe loc** (intrare: `reward`): sesiune de client și fan (`not_allowed`); profilul există (`fan_missing`); premiul există (`reward_missing`); blocajele din FRF-34 (primul care se aplică întoarce codul lui; „doar pentru posesori de bilet” folosește răspunsul calculat de FRF-44 în aceeași scriere); apoi: cererea primește id `q-<n>` (n = maximul existent plus 1), `cost` = costul premiului, `status` după mod (FRF-35, FRF-36), `auto` adevărat doar pentru modul `auto`, `created_at` momentul; pentru `auto` se scrie și linia de jurnal. Răspuns: succes cu cheia „Gata...” (auto) sau „Cererea a plecat...” (cerere).

**Decizia unei cereri** (intrare: `request`, `decision`, `reason`): FRF-37 și FRF-38. Pe aprobarea unui premiu cu acreditare, în aceeași operație de scriere, se emit acreditarea (FRF-41) și, pentru bilet, intenția (FRF-42).

**Comutator** (intrare: `reward`, `on`): FRF-43.

**Panoul fanului** (modulul 26) arată cererile fanului, cele mai noi primele, cu starea, motivul refuzului și, la o cerere aprobată cu acreditare, insigna cu codul QR și codul scris, zonele, valabilitatea și starea („Activă”, „Retrasă”, „Expirată”, „Încă nevalabilă”). Textele acestui bloc sunt în modulul 26; acest modul garantează doar datele de care depinde (cererile și insigna).

### 5.10 Zile și săptămâni în ora din București

- Ziua unui moment este data calendaristică a acelui moment în fusul Europe/Bucharest. Ora de iarnă este UTC+2, ora de vară UTC+3. Exemple: `2026-12-01T21:59:00Z` este în ziua 2026-12-01 (23:59 la București); `2026-12-01T22:00:00Z` este în 2026-12-02 (00:00); `2026-07-01T20:59:00Z` este în 2026-07-01; `2026-07-01T21:00:00Z` este în 2026-07-02.
- Săptămâna este săptămâna ISO (de luni până duminică) a ziei din București, scrisă `AAAA-Wxx`, de exemplu `2026-W49`. Joia săptămânii hotărăște anul și numărul. Exemple: `2026-12-01T10:00:00Z` este `2026-W49`; `2026-11-29T20:00:00Z` (duminică seara) este `2026-W48`; `2026-11-29T22:30:00Z` (luni 00:30 la București) este `2026-W49`; `2026-12-31T10:00:00Z` și `2027-01-03T10:00:00Z` sunt `2026-W53`; `2027-01-04T10:00:00Z` este `2027-W01`.
- Săptămâna dinainte a unui moment este săptămâna momentului minus 7 zile (pentru `2026-12-01`: `2026-W48`; pentru `2027-01-05`: `2026-W53`).
- Forma unei chei de săptămână: 4 cifre, liniuță, litera W mare, 2 cifre între 01 și 53. `2026-W00`, `2026-W54`, `2026-49`, `26-W49`, `2026-W4` și un text cu apostrof și cuvinte nu sunt chei.
- Intervalul de zile al unei săptămâni: de la luni până duminică; 4 ianuarie este mereu în săptămâna 1. Se scrie cu lunile abreviate (RO: „ian.”, „feb.”, „mar.”, „apr.”, „mai”, „iun.”, „iul.”, „aug.”, „sept.”, „oct.”, „nov.”, „dec.”; EN: „Jan” până la „Dec”), fără punct final în EN, cu cratimă simplă între capete: „30 nov. - 6 dec. 2026” (EN „30 Nov - 6 Dec 2026”); în aceeași lună luna se scrie o dată („7 - 13 dec. 2026”); peste Anul Nou anul se repetă („28 dec. 2026 - 3 ian. 2027”). O cheie care nu este săptămână se afișează neschimbată.

### 5.11 Cum se scrie un număr de puncte și un număr în general

- Română: exact 1 este „punct”; de la 0 la 19 „puncte”; de la 20 în sus „de puncte”, cu excepția numerelor ale căror ultime două cifre sunt între 1 și 19 (101 puncte, 111 puncte, 119 puncte; dar 100 de puncte, 120 de puncte). Zero este „0 puncte”. Exemple: „0 puncte”, „1 punct”, „2 puncte”, „3 puncte”, „19 puncte”, „20 de puncte”, „21 de puncte”, „99 de puncte”, „100 de puncte”, „101 puncte”, „111 puncte”, „119 puncte”, „120 de puncte”, „500 de puncte”, „1.210 puncte”.
- Engleză: „1 point”, în rest „points” (0, 2, 1,000 și așa mai departe).
- Un număr negativ sau cu zecimale se scrie după mărimea lui rotunjită la întreg (−1 are „punct”, −20 „de puncte”, 2,4 devine „2 puncte”).
- Numărul se scrie cu separatorul de mii al limbii („1.210” în RO, „1,210” în EN). Între număr și substantiv poate fi un spațiu obișnuit sau fără întrerupere; testele normalizează.

### 5.12 Rute, drumuri și acces la poartă

| Rută | Cine are drum | Altfel |
|---|---|---|
| `/frontrow/feed`, `/frontrow/clasament`, `/frontrow/shop` (și celelalte `/frontrow/...`, modulul 26) | sesiune de client (fan sau cumpărător), proprietarul cu parola de site (ca vizitator) | 403 pentru organizator, artist, echipă, post; redirect la pagina de parolă fără nicio sesiune; `/frontrowx` și `/frontrow/../consola` nu sunt în zona fanului |
| `/consola/frontrow` (inclusiv `?vedere=feed`, `rezultate`, `premii`) | organizator, proprietar | 403 pentru client (fan sau cumpărător), artist, echipă, post; redirect la parolă fără sesiune |
| `/artist/<act>/misiuni` | artistul actului, organizator, proprietar | 403 pentru fan și pentru alt act (ecranul este în afara acestui modul) |
| Operații GraphQL cu nume `scena_frontrow...` | nu există operații pentru Frontrow; organizatorul și proprietarul trec ca la orice operație, celelalte roluri sunt refuzate | |

Un artist poate vedea, prin domeniu, feedul, clasamentul și magazinul, dar poarta nu-i deschide paginile fanului (rutele sunt pe lista rolului „client”).

## 6. Integrări și cazuri limită

### 6.1 Integrări și API-uri ale browserului

- **TikTok, Instagram, YouTube**: nicio integrare. Aplicația nu face cereri către ele, nu le încarcă scripturi, cadre, imagini sau foi de stil și nu citește nimic de acolo. Singura legătură este un link `https` care se deschide într-o filă nouă (`target="_blank"`, `rel="noopener noreferrer"`), pe care îl deschide fanul. Dacă rețeaua este blocată sau postarea nu mai există, aplicația nu observă și nu se schimbă nimic.
- **Verificarea răspunsului și legarea contului** sunt simulate în aplicație: nu au timeout, nu au serviciu extern și nu pot eșua din motive de rețea.
- **Fusul orar**: ziua și săptămâna se calculează în fusul „Europe/Bucharest” (API-ul de formatare a datelor și orelor al limbajului, cu fus explicit). Dacă platforma nu are datele de fus, ziua nu se poate calcula; construcția trebuie să folosească o platformă care le are.
- **Formatarea numerelor și a datelor**: API-ul de formatare a numerelor al limbajului (separatorul de mii al limbii) și cel de date (zi calendaristică în limba paginii, în fusul București).
- **CSS**: derulare cu „snap” (`scroll-snap-type`), `overscroll-behavior`, interogarea `prefers-reduced-motion`, interogarea de lățime sub 768 px pentru telefon, unități de înălțime dinamică a ecranului (`dvh`).
- **Variabile de mediu**: sesiunea de fan este o sesiune de rol „client” semnată cu secretul de sesiune al site-ului (`SCENA_SESSION_SECRET`), iar poarta cu parolă folosește `SCENA_PASSWORD` (modulul 01). Acest modul nu adaugă variabile proprii.
- **Mecanismul de acreditări** (modulul 14) și **intenția din `outbox`** (modulul 22) sunt apelate local, în aceeași scriere; nu există apel de rețea.

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Feedul nu are nicio carte pentru filtrul ales | Se vede „Nu sunt postări în feed pentru această alegere.” în locul cadrului; filtrul și contorul rămân |
| Slug de artist necunoscut în `?artist=` la feed | Se tratează ca „Toți artiștii” |
| Slug de artist necunoscut sau absent la clasament | Se alege primul artist; dacă nu există niciun artist, nu se afișează filele de artist, iar lista este goală |
| Trimitere de fan aprobată, dar misiunea ei este de tipul retras `interactiune` | Nu apare în feed; un răspuns la ea dă `post_missing` |
| Trimitere de fan aprobată cu gazda „altul” (nu TikTok, Instagram sau YouTube) | Nu apare în feed; un răspuns la ea dă `post_missing` |
| Trimitere în așteptare sau respinsă | Nu apare în feed; un răspuns la ea dă `post_missing` |
| Fanul apasă „Am răspuns” fără cont legat pe rețea | Eroare `link_missing` în card; nimic nu se scrie |
| Fanul are cont pe TikTok, postarea este pe Instagram | `link_missing` (contul trebuie să fie pe rețeaua postării) |
| Fanul confirmă a doua oară aceeași postare | `already_replied` (butonul este oricum dezactivat); fără puncte noi |
| Două confirmări simultane ale aceluiași fan pe aceeași postare | O singură trece; cealaltă primește `already_replied` |
| A 11-a postare a zilei | Se confirmă cu 0 puncte, mesajul spune „acesta dă 0 puncte”, nu apare linie de jurnal, postarea nu mai poate fi confirmată |
| Răspuns la 23:59 și la 00:01 ora București | Primul se numără în ziua veche, al doilea în ziua nouă (contorul zilei se resetează la miezul nopții de București, nu al UTC; la 22:30 UTC iarna este deja ziua următoare) |
| Propria postare aprobată a fanului | Cardul spune „Postarea ta. La propria postare nu primești puncte.”, fără formular; serverul refuză cu `own_post` |
| Vizitator fără profil | Vede cărțile; fiecare card are „Intră ca fan”; contorul este înlocuit cu „Intră ca fan ca să strângi puncte pentru răspunsuri.” |
| Cumpărător conectat fără profil Frontrow | Se comportă ca vizitator; o acțiune de scriere întoarce `not_allowed` |
| Sesiune de fan care numește un profil care nu mai există (după resetare) | Pagina îl tratează ca un fan fără puncte; acțiunile întorc `fan_missing` |
| Organizator, artist sau echipă pe `/frontrow/feed` | 403 |
| Nume de cont cu „@” la început | Se scoate un singur „@”; `@@ana` rămâne cu un „@” în interior și este refuzat |
| Nume de cont de 31 de caractere, cu diacritice, cu spațiu, cu adresă întreagă | `handle_invalid` |
| Legarea aceleiași rețele a doua oară | Înlocuiește numele; rămâne un singur rând pe rețea |
| Organizator adaugă același link a doua oară (chiar la alt artist) | `post_duplicate` |
| Organizator adaugă un link cu schema scrisă cu majuscule sau cu gazda cu majuscule | Se acceptă; adresa se păstrează normalizată (litere mici la schemă și gazdă) |
| Text de postare cu rânduri noi, tabulatori, marcaj HTML | Rândurile și tabulatorii devin spații simple; marcajul se păstrează ca text și se afișează ca text, nu se interpretează |
| Text de postare gol | Permis; cardul din feed are rândul de text gol |
| Clasament pentru un artist fără puncte | „Nimeni nu are încă puncte pe acest clasament.” |
| Fan intrat cu puncte la artist, sub locul 20 | Apare și sub listă, într-un card separat, cu „Locul tău: {loc} din {total}” |
| Fan intrat fără puncte la artist | „Încă nu ai puncte la acest artist.”; fără „Locul tău” |
| Egalitate de puncte în clasament | Câștigă fanul cu numărul din id mai mic; locurile rămân 1, 2, 3 (fără locuri egale) |
| Bonus acordat de două ori pentru aceeași săptămână | A doua oară nu se adaugă nimic și mesajul spune că era deja acordat |
| Bonus după ce clasamentul s-a schimbat | Nu se plătește a doua oară; rămân liniile vechi |
| Bonus pentru o săptămână cu un singur fan clasat | Se scrie o singură linie (500); săptămâna se consideră acordată |
| Bonus pentru săptămâna viitoare sau cu cheie greșită | `week_invalid` |
| Bonus pentru un artist fără puncte în acea săptămână | `no_ranking`; se poate acorda mai târziu |
| Bonusul și clasamentul | Bonusul nu schimbă niciun loc (nu e linie care contează la clasament) |
| Premiu epuizat | „Epuizat” în card și pe butonul dezactivat; serverul întoarce `out_of_stock` |
| Doi fani cer ultima unitate în același timp | Doar unul reușește; celălalt primește `out_of_stock`; stocul nu devine negativ |
| Fan cu puncte, dar sub nivelul cerut | `level_too_low`, deși punctele ajung |
| Fan cu cerere în așteptare cere încă o dată același premiu | `already_pending` |
| Cerere în așteptare care ține punctele; fanul vrea alt premiu | Se compară cu punctele disponibile (sold minus blocate); dacă nu ajung, `not_enough_points` |
| Organizatorul aprobă și fanul nu mai are punctele în sold | `not_enough_points` (serverul compară cu soldul) |
| Organizatorul aprobă a doua oară | Nu se schimbă nimic; mesajul de succes apare iar |
| Organizatorul refuză o cerere deja aprobată sau deja refuzată | `already_decided` |
| Motiv de refuz de 2 caractere sau de 281 | `reject_reason` respectiv `reject_reason_long` |
| Comutatorul „doar pentru posesori de bilet” pornit cu cereri deja în așteptare | Cererile rămân; cererile noi ale celor fără bilet sunt refuzate cu `ticket_required` |
| Fanul nu are bilet, dar are cont legat fără comenzi | Fără bilet |
| Fanul fără cont legat | Fără bilet |
| Lista de acreditări este plină la aprobare | Aprobarea reușește fără insignă; o a doua apăsare pe „Aprobă” face insigna lipsă |
| Insigna retrasă de organizator | Poarta o refuză; punctele nu se întorc; o a doua aprobare nu o face din nou |
| Instalare mai veche, cu linii vechi `like` și `comment` în jurnal și cu misiuni `interactiune` | Se încarcă fără eroare; liniile vechi se citesc și contează în clasament la artistul misiunii; noul feed funcționează deasupra lor (un răspuns nou scrie o singură linie nouă) |
| Instalare mai veche fără premii, fără postări de feed sau fără legături de cont | La pornire primește doar ce lipsește (premiile, cele 4 postări de artist dacă artiștii demo sunt încă acolo, cele 2 legături), restul rămâne neatins |
| Pornește de la zero | Vezi FRF-52 |
| Pagina de feed deschisă pe un ecran foarte scurt | Cadrul are înălțimea minimă de 20 rem (pe ecran lat) |
| Utilizator cu mișcare redusă | Fără derulare „smooth” |

### 6.3 Precizări

Precizările de mai jos răspund la ce ar trebui altfel ghicit. **Unde o precizare contrazice o secțiune anterioară, are prioritate precizarea.**

1. **Un singur feed pentru toți.** Cărțile nu depind de fan (în afară de „a mea” și „am răspuns”). Nu există recomandări, nu există personalizare.
2. **Id-urile cărților.** Pentru postarea unui artist id-ul cărții este id-ul postării (`p-...`); pentru postarea unui fan este id-ul trimiterii (`s-...`). Aceste id-uri sunt cele trimise la „Am răspuns” și cele din `data-testid` (`post-p-1`, `post-s-4`).
3. **Demo fanii nu au cod.** Cei 5 fani demo nu se pot autentifica cu cod. Testele deschid sesiuni de fan numind direct profilul (o sesiune de rol „client” al cărei subiect este „frontrow:” urmat de id-ul fanului, `f-1`, `f-2` și așa mai departe, vezi [01 Poarta](01-poarta-roluri-qr.md) și [26 Frontrow](26-frontrow-nucleu.md)). Un constructor trebuie să ofere această cale (sau una echivalentă) în mediul de test, fără să o expună ca intrare publică.
4. **Fanii noi.** Un fan nou intrat (modulul 26) pornește cu 0 puncte și fără conturi legate; el trebuie să lege un cont înainte să poată răspunde la o postare.
5. **Contorul zilei.** Numără răspunsurile cu puncte ale zilei curente din București; răspunsurile de 0 puncte nu se numără. Mesajul de limită apare când n este 10 sau mai mult.
6. **Textul din card în EN.** Textul unei postări de artist și titlul unei misiuni se traduc prin glosarul demo (4.9) doar dacă sunt exact textele de seed; altfel rămân cum au fost scrise.
7. **Cadrul feedului nu se măsoară în script.** Înălțimea cadrului vine din aranjarea paginii (pagina are exact înălțimea ecranului, cadrul ia restul); nu trebuie folosit cod de măsurare care să seteze înălțimea. Corpul paginii nu derulează pe pagina feedului.
8. **Ce înseamnă „o singură acțiune principală”.** O carte poate avea mai multe butoane, dar un singur buton plin (primar). Butonul „Am răspuns” nu este niciodată primar.
9. **Acțiunea „Deschide pe {rețea}”** este o legătură, nu un buton de formular, și nu scrie nimic în aplicație. „Am răspuns” este un formular separat.
10. **Cifra din antetul consolei „Postări în feed”** numără doar postările de artist (nu și trimiterile de fan din feed).
11. **Ordinea listelor din consolă.** Lista „În feed acum” este în ordinea inversă a adăugării. Coada „Premii” este cea mai veche cerere întâi. „Ultimele decizii” este cea mai recentă decizie întâi, cel mult 10, fără premiile date pe loc.
12. **Insigna „Are bilet” din consolă** are `data-testid` `holder-badge` și apare la titlul fiecărei cereri și la fiecare rând din „Ultimele decizii”.
13. **Numărul „n fani” din mesajul de bonus** este numărul liniilor scrise (1 până la 3), nu al celor care au mai primit bonus deja.
14. **Clasamentul citește jurnalul, nu cifre salvate.** Nu există un tabel de clasament scris separat; el se recalculează din jurnal la fiecare afișare. De aceea o linie de punct nu trebuie să fie ștearsă sau rescrisă.
15. **Liniile `views`, `submission_approved`, `referral`, `adjustment`** vin din modulul 26; acest modul doar le citește (clasamentul) sau le ocolește. Un constructor care nu are încă modulul 26 poate testa clasamentul scriind direct linii în jurnal.
16. **Postările de artist nu au aprobare.** Odată adăugate, sunt în feed imediat.
17. **Nicio postare nu poate fi ștearsă din interfață.** Pentru a o scoate din demo se folosește „Pornește de la zero”.
18. **Rândul de cifre „Disponibile pentru cheltuit”** arată punctele disponibile ca număr simplu cu separator de mii, fără substantiv.
19. **Stocul din consolă** (`{n} din {max}`) folosește același calcul ca magazinul (FRF-33); după o cerere în așteptare stocul din consolă scade cu 1, iar după refuz revine.
20. **Insigna din „Panoul meu”** este emisă de mecanismul modulului 14; textele ei de pe panoul fanului sunt în modulul 26 (între ele „Acreditare de demo din Frontrow” și „Nu este un bilet sau un acces real. Este o acreditare de demo din Cue Drop: arat-o la poarta de demo. Nu intră în comenzi, venituri sau cifrele de bilete.”).
21. **Nu există rute `/api` în acest modul.** Dacă echipa alege rute POST pentru acțiuni, acestea trebuie să aibă același contract ca în 5.8 și aceleași verificări de rol.
22. **Autorul unei cărți de fan este numele fanului**, nu adresa lui de e-mail și nu id-ul lui.
23. **Eticheta tehnică a săptămânii** („2026-W49”) este permisă doar în cheile de date și în `data-testid` (`bonus-<slug>-<cheie>`); nu apare în text vizibil.

## 7. Criterii de acceptare

Datele de test sunt din 4.8 (momentul de referință T). „Seed” înseamnă datele demo din 4.8. Testele de domeniu folosesc ca „fan nou” un fan intrat prin aplicație cu 0 puncte și cu câte un cont simulat pe fiecare rețea, și ca „organizator” o sesiune de organizator.

### 7.1 Grupul de teste „feed” (lista de linkuri, postarea artistului, legarea contului, răspunsul, plafonul)

- Dacă se citește feedul din seed, atunci conține exact `p-1`, `p-2`, `p-3`, `p-4`, `s-1`, `s-4`, în ordinea momentelor, cea mai nouă prima.
- Dacă se filtrează pe `a-2`, atunci rămân `p-3` și `p-4`; pe `a-1` rămân `p-1`, `p-2`, `s-1`, `s-4`.
- Dacă o trimitere este în așteptare (`s-2`, `s-3`) sau respinsă (`s-5`), atunci nu apare în feed.
- Dacă se citește cartea `p-1`, atunci are sursa `artist`, rețeaua `tiktok`, autorul „Sera Voinic”, semnul demo și o adresă care începe cu `https://www.tiktok.com/@sera.voinic.demo/`.
- Dacă se citește cartea `s-1`, atunci are sursa `fan`, rețeaua `tiktok`, autorul „Corina D.”.
- Dacă se citește o carte, atunci are exact câmpurile: artist, moment, autor, demo, fan, id, a mea, am răspuns, rețea, sursă, adresă, text; nu are imagini, numere sau comentarii.
- Dacă misiunea unei trimiteri este de tipul retras `interactiune`, atunci trimiterea nu e carte.
- Dacă gazda unei trimiteri este „altul”, atunci trimiterea nu e carte.
- Dacă privitorul este `f-1`, atunci `s-1` este „a mea”; dacă privitorul este `f-2`, atunci `p-1` are „am răspuns” adevărat și `p-2` fals; dacă nu există privitor, atunci nicio carte nu este „a mea” sau cu „am răspuns”.
- Dacă organizatorul adaugă linkuri valide (cele 12 forme din 5.3, inclusiv cu spații și majuscule la margini), atunci rețeaua se deduce din gazdă, iar adresa stocată începe cu `https://`.
- Dacă organizatorul adaugă un link din lista refuzată din 5.3, atunci eroarea este exact codul din tabel (de exemplu `feed_link_https` pentru `http://...`, `ftp://...` și `javascript:alert(1)`; `feed_link_host` pentru gazde străine, pentru nume de utilizator și parolă și pentru port; `feed_link_path` pentru calea goală; `link_empty` pentru text gol; `link_invalid` pentru „nu e un link”).
- Dacă artistul nu există, atunci `mission_artist`; dacă textul are 141 de caractere, atunci `caption_long`.
- Dacă organizatorul adaugă a doua oară aceeași adresă (chiar la alt artist), atunci `post_duplicate`.
- Dacă textul este „  una\n\ndoua\t <b>trei</b>  ”, atunci se păstrează ca „una doua <b>trei</b>”.
- Dacă se adaugă a cincea postare, atunci id-ul este `p-5` și apare prima în feed.
- Dacă adăugarea este făcută de nimeni, de fan sau de artist, atunci `not_allowed`.
- Dacă un fan leagă un cont cu numele „  @Ana_Maria.demo ”, atunci numele păstrat este „Ana_Maria.demo”, cu `simulated` adevărat.
- Dacă numele este gol, „a”, „ana maria”, o adresă întreagă, „.ana”, „ana.”, 31 de caractere, „ană”, „ana/ro” sau „ana@x.com”, atunci `handle_invalid`.
- Dacă numele este „canal-demo”, atunci este valid pentru YouTube și invalid pentru TikTok.
- Dacă rețeaua este „facebook”, atunci `network_invalid`.
- Dacă fanul leagă a doua oară TikTok cu alt nume, atunci rămâne un singur rând TikTok, cu numele nou, iar fanul are în continuare 3 conturi.
- Dacă legarea o face un vizitator sau un organizator, atunci `not_allowed`; dacă o face un fan inexistent, atunci `fan_missing`.
- Dacă un fan nou confirmă un răspuns la `p-1`, atunci primește 5 puncte, răspunsul are `capped` fals, `simulated` adevărat, iar jurnalul lui are exact o linie `feed_reply` +5.
- Dacă același fan confirmă din nou `p-1`, atunci `already_replied` și soldul rămâne 5; dacă confirmă `p-2` sau `s-1`, atunci primește iar 5.
- Dacă fanul nu are cont pe rețeaua postării, atunci `link_missing` și soldul rămâne 0; după ce leagă TikTok, `p-1` dă 5, iar `p-2` (Instagram) dă `link_missing`.
- Dacă `f-1` răspunde la `s-1`, atunci `own_post`.
- Dacă postarea este `s-2`, `s-3`, `s-5`, `p-99` sau „nu-exista”, atunci `post_missing`.
- Dacă răspunde un vizitator, un organizator sau un artist, atunci `not_allowed`; dacă răspunde un fan inexistent, atunci `fan_missing`.
- Dacă se citește configurația, atunci 5 puncte pe răspuns, 10 postări pe zi, 50 de puncte pe zi.
- Dacă un fan confirmă 10 postări în aceeași zi, atunci are 50 de puncte, 10 postări cu puncte azi și 0 rămase.
- Dacă confirmă a 11-a, atunci reușește cu 0 puncte, `capped` adevărat, cu un răspuns în plus și fără linie nouă de jurnal, iar soldul rămâne 50.
- Dacă a 11-a postare a fost confirmată cu 0 puncte, atunci nici peste 24 de ore nu mai poate fi confirmată (`already_replied`).
- Dacă momentul este 22:30 UTC în aceeași zi de iarnă, atunci este deja ziua următoare la București și fanul are din nou 10 postări disponibile, iar a 11-a postare dă 5 puncte.
- Dacă alt fan (`f-3`, cu cont TikTok legat) confirmă după ce primul a atins plafonul, atunci primește 5; plafonul este pe fan.
- Dacă se citesc totalurile din seed, atunci `p-1` și `s-1` aparțin lui `a-1`, `p-3` lui `a-2`, un id necunoscut nu aparține nimănui; totalul `a-1` este 2 postări, 5 răspunsuri, 25 de puncte; `a-2` 2 postări, 0, 0; toți artiștii 4 postări, 5 răspunsuri, 25 de puncte.

### 7.2 Grupul de teste „leaderboard” (clasament și bonus)

- Dacă se clasează `a-1` tot timpul, atunci ordinea este `f-1` 160, `f-2` 10, `f-5` 10, `f-4` 5, cu locurile 1, 2, 3, 4; `a-2` este gol.
- Dacă se clasează `a-1` în săptămâna 2026-W49, atunci `f-2` 10, `f-5` 10, `f-4` 5; în 2026-W48 doar `f-1`.
- Dacă doi fani au 10 puncte, atunci `f-2` este înaintea lui `f-5`.
- Dacă 25 de fani noi răspund o dată la `s-1`, atunci lista are 20 de rânduri, totalul este 29, fanul `f-124` are locul peste 20, `f-1` are locul 1, un vizitator nu are loc propriu și un fan inexistent nu are loc propriu.
- Dacă se acordă bonusul, atunci clasamentul săptămânii rămâne identic (bonusul nu urcă niciun loc).
- Dacă organizatorul acordă bonusul `a-1` pentru 2026-W49, atunci liniile sunt `f-2` +500 (loc 1), `f-5` +300 (loc 2), `f-4` +150 (loc 3), cu `reason` `bonus` și `ref` `a-1:2026-W49:<loc>`; `f-2` ajunge la 510; jurnalul rămâne consecvent.
- Dacă se acordă a doua oară același bonus, atunci nu se adaugă nimic, starea rămâne aceeași și sunt tot 3 linii.
- Dacă între timp `f-4` urcă în fruntea clasamentului, atunci un nou apel tot nu plătește și liniile rămân `f-2`, `f-5`, `f-4`.
- Dacă se cere bonusul `a-2` pentru W49, atunci `no_ranking`; dacă se cere `a-1` pentru W48, atunci doar `f-1` primește 500.
- Dacă bonusul este cerut de vizitator, fan sau artist, atunci `not_allowed`.
- Dacă săptămâna este 2026-W50, 2027-W01 sau „azi”, atunci `week_invalid`; dacă artistul este `a-9`, atunci `artist_missing`.
- Dacă o instalare veche are linii `like` și `comment`, atunci ele se citesc la clasament la artistul misiunii (de exemplu `f-1` 100 și `f-2` 4).

### 7.3 Grupul de teste „rewards” (magazin)

- Dacă se citește magazinul din seed, atunci sunt patru premii: `merch` (auto, fără acreditare), `bilet`, `meet`, `backstage` (cerere, cu acreditare), toate demo, cu stocul întreg și fără blocaje.
- Dacă `f-1` (160 de puncte) ia tricoul, atunci cererea este `aprobata`, `auto` adevărat, `decided_at` egal cu momentul, soldul este 60, ultima linie de jurnal este −100 `reward_spent` cu `ref` = id-ul cererii, stocul lui `w-1` scade la 7.
- Dacă `f-2` (10 puncte) vrea tricoul, atunci `not_enough_points`; `f-1` cere backstage (600), `not_enough_points`; după ce a luat tricoul și are 60, un al doilea tricou dă `not_enough_points`; soldul rămâne 60.
- Dacă `f-5` (1210 puncte, Superfan) cere biletul (800), atunci cererea este `in_asteptare`, soldul rămâne 1210, blocatul este 800, disponibilul 410; backstage și meet and greet nu încap (`not_enough_points`), iar tricoul încape; după tricou disponibilul este 310 și soldul 1110.
- Dacă organizatorul aprobă cererea, atunci soldul este 410, blocatul 0 și ultima linie este −800 `reward_spent` cu `ref` = id-ul cererii.
- Dacă aprobă a doua oară, atunci „era deja aprobată”, starea nu se schimbă și soldul rămâne 410; un refuz după aprobare dă `already_decided`.
- Dacă organizatorul refuză cererea pentru meet and greet cu motivul „Locurile s-au dat deja pe alt criteriu.”, atunci cererea este `refuzata` cu acel motiv, soldul rămâne 1210, blocatul 0, disponibilul 1210, stocul revine la 2, jurnalul nu are linie nouă; o aprobare ulterioară dă `already_decided`.
- Dacă motivul este „ no ” (după tăiere 2 caractere), atunci `reject_reason`; dacă are 281 de caractere, atunci `reject_reason_long`.
- Dacă stocul unui premiu este 2 și doi fani cer, iar al treilea cere, atunci al treilea primește `out_of_stock`, iar stocul este 0.
- Dacă stocul tricoului este 1 și `f-1` îl ia, atunci `f-2` (cu puncte) primește `out_of_stock` și stocul unui premiu necunoscut este 0.
- Dacă `f-3` are 800 de puncte câștigate, atunci biletul și meet and greet dau `level_too_low` (încă Fan), iar backstage (fără nivel minim) reușește; după ce `f-5` a luat tricoul (și a cheltuit), nivelul lui rămâne Superfan și poate cere biletul.
- Dacă `f-5` cere de două ori meet and greet, atunci a doua oară `already_pending`; un premiu inexistent dă `reward_missing`.
- Dacă cere un vizitator, un organizator sau un artist, atunci `not_allowed`; dacă decide un fan, un vizitator sau un artist, atunci `not_allowed`; un fan inexistent dă `fan_missing`; o cerere inexistentă dă `request_missing`.
- Dacă o cerere pentru bilet sau meet and greet este aprobată, atunci rândul ei arată acreditare de demo; înainte de aprobare nu; merch nu arată niciodată.
- Dacă fanul cere meet and greet și apoi backstage (la momente diferite), atunci coada de cereri în așteptare le arată în ordinea cererilor.
- Dacă un fan intrat prin aplicație (0 puncte) cere tricoul, atunci `not_enough_points` și disponibilul este 0.

### 7.4 Grupul de teste „holder-and-rule” („Are bilet” și premiu doar cu bilet)

- Dacă se citesc fanii din seed, atunci `f-1` și `f-3` au bilet (legați de cumpărători cu bilet), ceilalți nu.
- Dacă profilul este legat de un cont care a cumpărat un bilet, atunci are bilet; un cont fără comenzi nu are; un profil nelegat nu are niciodată.
- Dacă un bilet are comanda ștearsă din magazie, atunci nu contează; eticheta urmează comenzile, nu un câmp al fanului.
- Dacă o comandă a fost făcută cu un nume, atunci numele sugerat la primul pas este numele de pe comandă, iar dacă numele este doar începutul adresei de e-mail, nu se sugerează nimic.
- Dacă se citesc premiile din seed, atunci niciunul nu cere bilet; cererile merg ca înainte și un fan fără bilet poate cere backstage.
- Dacă doar organizatorul pornește comutatorul pe `w-4`, atunci premiul capătă `ticket_only` adevărat și nimic altceva; repetarea aceleiași valori nu schimbă starea; oprirea îl pune pe fals; un fan, un artist sau un vizitator primesc `not_allowed`; `w-99` dă `reward_missing`.
- Dacă comutatorul este pornit și fanul nu are bilet, atunci `ticket_required`, nu se ține niciun punct și lista de cereri rămâne neschimbată; magazinul arată blocajul `ticket_required` doar la `w-4`, nu la `w-3`.
- Dacă fanul are bilet, atunci cererea trece (stare în așteptare, cost 600).
- Dacă o cerere era deja în așteptare când s-a pornit comutatorul, atunci rămâne, iar prețurile și stocul nu se schimbă.
- Dacă se exportă rezultatele, atunci coloana „Au bilet” (da sau nu) este în ambele fișiere, pentru aceiași fani în aceeași ordine, și niciodată adresa de e-mail (testele exportului sunt în modulul 26).

### 7.5 Grupul de teste „accreditation” (aprobarea unui premiu face o insignă de demo)

- Dacă se aprobă biletul, atunci apare o insignă `fan` doar pe zona `perimetru`, valabilă 72 de ore, cu `frontrow` conținând fanul, cererea și `bilet`, cu cod de forma `ACR-XXXX-XXXX-XXXX` și numele fanului.
- Dacă se aprobă backstage, atunci zonele sunt `perimetru` și `vip-vest`, valabilitate 72 de ore.
- Dacă se aprobă meet and greet, atunci aceleași două zone, valabilitate 6 ore.
- Dacă premiul este tricoul, dacă cererea este în așteptare sau dacă a fost refuzată, atunci nu se face nicio insignă; la fel dacă insigna s-ar cere pentru o cerere care nu aparține fanului numit.
- Dacă se aprobă a doua oară, atunci nu se face a doua insignă, starea acreditărilor nu se schimbă și nu apare nicio linie nouă în jurnalul de evenimente.
- Dacă insigna lipsește (o scriere eșuată), atunci a doua aprobare o face; dacă insigna a fost oprită, atunci o aprobare nouă nu o aduce înapoi.
- Dacă aceeași fană cere și aprobă două premii, atunci are două insigne, una pentru fiecare.
- Dacă insigna de backstage este scanată la poartă în `perimetru` și `vip-vest`, atunci este acceptată (de tip `fan`); într-un sector este refuzată cu „zonă nepermisă”; după o intrare, o a doua intrare dă „deja înăuntru” și ieșirea cu litere mici reușește.
- Dacă biletul este scanat în `perimetru`, atunci este acceptat; în `vip-vest`, refuzat cu „zonă nepermisă”.
- Dacă meet and greet este scanat la 2 ore, atunci este acceptat; la 7 ore, refuzat ca „expirat”.
- Dacă organizatorul retrage insigna, atunci poarta o refuză ca „retrasă”, starea ei devine „retrasă”, retragerea a doua oară nu schimbă nimic și există o singură intrare de jurnal „acreditari.revoked” cu motiv `frontrow`.
- Dacă se încearcă retragerea unei insigne de personal sau a unui id necunoscut, atunci nu se retrage nimic.
- Dacă o insignă de personal este scanată, atunci urmează în continuare persoana ei (excepția Frontrow nu o lărgește).
- Dacă insigna Frontrow este scanată cu succes, atunci nu se trimite niciun eveniment la ingestie și cifrele de personal nu se mișcă.
- Dacă organizatorul deschide lista de acreditări, atunci insigna are numele fanului, tipul `fan`, postul „fan Frontrow (demo)” și starea „activă”; un șef de departament nu o vede; exportul CSV conține „fan Frontrow (demo)” și nu conține codul insignei.
- Dacă se aprobă biletul, atunci se schimbă doar colecțiile `frontrow`, `oameni`, `outbox` și `counters`; comenzile, coșurile, biletele, fanii magazinului, încercările, regulile de risc, cupoanele, ratele, facturile și bugetele rămân neatinse.
- Dacă se caută codul insignei printre biletele magazinului, atunci nu există.
- Dacă insigna se emite, atunci numărul de personal din Event Control nu se schimbă.
- Dacă se previzualizează resetarea după două aprobări, atunci numără 2 acreditări Frontrow și grupurile „frontrow” și „oameni” au rânduri de șters; după resetare nu mai există acreditări, codul vechi este necunoscut, iar cererile lui `f-5` sunt șterse; o instalare proaspătă numără 0, iar rezumatul listei se schimbă după emiterea unei insigne.

### 7.6 Grupurile de teste „access” și „access-wiring” (cine poate ce)

- Dacă se verifică fiecare dintre cele 21 de acțiuni, atunci vizitatorul, fanul, artistul și organizatorul au exact drepturile din FRF-49 (pentru feed: vizitator, fan, artist, organizator pot vedea; doar fanul poate confirma răspunsuri și lega conturi; doar organizatorul adaugă postări; pentru clasament și magazin: toți văd; doar organizatorul acordă bonus și decide cereri; doar fanul cere premii).
- Dacă un fan intră pe `/frontrow`, `/frontrow/intra`, `/frontrow/misiuni`, `/frontrow/misiuni/m-1`, `/frontrow/eu`, atunci are drum; la fel un cumpărător; organizatorul, artistul și echipa nu au.
- Dacă se încearcă `/frontrowx` sau `/frontrow/../consola`, atunci nu sunt în zona fanului.
- Dacă un fan încearcă `/consola/frontrow`, `/consola`, `/eu`, `/control`, `/artist/sera-voinic/misiuni` sau `/qr`, atunci nu are drum (403 la poartă).
- Dacă organizatorul încearcă `/consola/frontrow`, atunci are drum; pe `/frontrow` și pe `/artist/sera-voinic/misiuni` nu are.
- Dacă artistul „sera-voinic” încearcă propriul act, atunci are drum; pe actul „matei-zorila” și pe „sera-voinic-bis” nu are; pe `/consola/frontrow` și `/frontrow` nu are.
- Dacă se verifică paginile: pagina consolei Frontrow este a organizatorului și a proprietarului; fan, cumpărător, artist și echipă nu o văd, nici fără sesiune.
- Dacă se cheamă o operație `scena_frontrow...`, atunci proprietarul și organizatorul trec, celelalte roluri sunt refuzate.
- Dacă fanul cere `/frontrow/eu` la poartă, atunci trece; pe `/consola/frontrow` primește „forbidden”; organizatorul pe consolă trece; fără sesiune se face redirect la parolă.
- Dacă un fan citește trimiterile altora, atunci vede doar pe ale lui; organizatorul le vede pe toate; artistul prin acest drum nu vede nimic; un artist poate intra doar în actul lui.

### 7.7 Grupurile de teste „periods” și „points-and-weeks” (zile, săptămâni, puncte)

- Dacă momentul este `2026-12-01T21:59:00Z`, atunci ziua este 2026-12-01; la `22:00:00Z` ziua este 2026-12-02; vara, `2026-07-01T20:59:00Z` este 2026-07-01 și `21:00:00Z` este 2026-07-02.
- Dacă momentul este `2026-12-01T10:00:00Z`, atunci săptămâna este 2026-W49; duminică seara `2026-11-29T20:00:00Z` este 2026-W48; luni la 00:30 București `2026-11-29T22:30:00Z` este 2026-W49; `2026-12-31T10:00:00Z` și `2027-01-03T10:00:00Z` sunt 2026-W53; `2027-01-04T10:00:00Z` este 2027-W01.
- Dacă momentul este `2026-12-01T10:00:00Z`, atunci săptămâna dinainte este 2026-W48; pentru `2027-01-05T10:00:00Z` este 2026-W53.
- Dacă o cheie este `2026-W49`, atunci este validă; `2026-W00`, `2026-W54`, `2026-49`, `26-W49`, `2026-W4` și un text cu apostrof nu sunt valide.
- Dacă se scrie numărul de puncte în română, atunci 0 este „0 puncte”, 1 „1 punct”, 2 și 3 „puncte”, 19 „19 puncte”, 20 „20 de puncte”, 21 „21 de puncte”, 99 „99 de puncte”, 100 „100 de puncte”, 101 „101 puncte”, 111 „111 puncte”, 119 „119 puncte”, 120 „120 de puncte”, 500 „500 de puncte”.
- Dacă se scrie în engleză, atunci 0 „0 points”, 1 „1 point”, 2 „2 points”, 1000 „1,000 points”.
- Dacă numărul este negativ sau cu zecimale, atunci −1 se termină în „punct”, −20 în „de puncte”, 2,4 devine „2 puncte”.
- Dacă se traduce „Răspuns confirmat” cu 1, 5 și 20 de puncte, atunci se citește „Ai primit 1 punct”, „Ai primit 5 puncte”, „Ai primit 20 de puncte” (și în engleză „1 point”, „5 points”); „Locul 2 din 9, cu 21 de puncte”; costul 120 devine „120 de puncte”.
- Dacă se caută în dicționarul Frontrow, atunci niciun text nu pune un număr direct în fața unui „puncte” sau „points” fix.
- Dacă se scrie săptămâna 2026-W49, atunci este „30 nov. - 6 dec. 2026” (EN „30 Nov - 6 Dec 2026”) și intervalul este de la 2026-11-30 la 2026-12-06; 2026-W50 este „7 - 13 dec. 2026”; 2026-W53 este „28 dec. 2026 - 3 ian. 2027” (intervalul 2026-12-28 până la 2027-01-03); 2027-W01 este „4 - 10 ian. 2027”.
- Dacă se parcurg toate zilele a doi ani, atunci fiecare zi cade în intervalul propriei săptămâni, care începe luni și se termină duminică.
- Dacă se scrie o săptămână, atunci nu conține nicio liniuță lungă sau medie, iar o cheie care nu e săptămână (de exemplu „azi”) se întoarce neschimbată, iar „2026-W54” nu are interval.
- Dacă se afișează formularul „Acordă bonusul” înainte de acordare, atunci are butonul; după acordare formularul rămâne în pagină (cu câmpul `week`) fără buton.

### 7.8 Grupurile de teste „engagement-store”, „legacy-state” și „queries” (stocare și instalări vechi)

- Dacă se pornește semănarea, atunci apar premiile `w-1` până la `w-4`, nicio reacție veche, postările `p-1` până la `p-4`, conturi sociale doar simulate, cel puțin 5 răspunsuri, nicio cerere și niciun referral, jurnalul este consecvent și există `f-5`.
- Dacă se scriu postări de feed, conturi, răspunsuri, cereri, referral-uri și bonusuri, atunci fiecare ia cheia ei (`feedpost:`, `sociallink:`, `reply:`, `request:`, `journal:`...) și se scrie doar ce s-a schimbat.
- Dacă o instalare are premii lipsă, atunci primește premiile și nimic altceva.
- Dacă se face resetarea, atunci reacțiile noi, cererile, bonusurile și referral-urile dispar și revin rândurile de pornire.
- Dacă se construiește panoul lui `f-5` după o cerere de bilet, atunci soldul este 1210, blocatul 800, disponibilul 410, o cerere, rangul în `a-1` este 3 și liniile recente sunt `feed_reply`, `feed_reply`, `adjustment`; pentru `f-1` rangul este 1 cu 160 de puncte și două linii care vorbesc despre „Fă un TikTok...” și „Fă un reel c...”; o linie de răspuns spune a cui a fost postarea și ce text ținem despre ea.
- Dacă un fan are 24 de răspunsuri, atunci panoul arată cel mult 20 de linii, cele mai noi primele.
- Dacă doi fani cer simultan ultima unitate prin coada de scrieri, atunci doar unul reușește, ceilalți primesc `out_of_stock`; stocul este 0 și cererea reușită se poate refuza.
- Dacă o instalare de dinainte de 1 decembrie are reacții și misiuni `interactiune`, atunci se încarcă fără eroare, părțile noi sunt goale, cele vechi sunt toate acolo, iar semănarea nu rescrie nimic.
- Dacă se citește o astfel de instalare, atunci feedul are o singură carte (`s-1`), o legare și o confirmare scriu doar rânduri noi (`reply:<id>`, `journal:j-4`), iar rândurile `reaction:` vechi rămân la număr.
- Dacă panoul unui fan vechi este construit, atunci liniile `comment` și `like` rămân lizibile cu „a cui postare” și „pentru ce misiune”.

### 7.9 Scenariul de browser 18 („Frontrow: feed, clasament, shop, invitații”), partea acestui modul

- Dacă un fan nou intră, deschide feedul și nu are puncte, atunci linia contorului spune „Azi: 0 din 10 postări cu puncte, 0 din 50 de puncte.”.
- Dacă fanul deschide `post-s-1`, atunci linkul „Deschide pe TikTok” duce la o adresă `tiktok.com`, insigna spune „TikTok”, regula spune „5 puncte când răspunzi la postare. Dă și like și repost, îl ajută pe artist.” și nota „Verificăm doar răspunsul.”.
- Dacă fanul se uită după „apreciază”, „comentariu” sau „salvează”, atunci nu există nicio asemenea acțiune și niciun câmp `text`.
- Dacă fanul apasă „Am răspuns” fără cont legat, atunci vede în card „Leagă mai întâi un cont de pe rețeaua postării (Panoul meu, „Leagă contul”).” și are 0 puncte pe panou.
- Dacă fanul leagă TikTok și Instagram, atunci vede „Legat în demo: @...”, apoi răspunde la `s-1`: cardul spune „verificare simulată în demo” și „5 puncte”, contorul devine „Azi: 1 din 10 postări cu puncte, 5 din 50 de puncte.” și butonul devine „Răspuns confirmat”, dezactivat.
- Dacă răspunde și la `p-1`, `p-2`, `s-4`, atunci contorul este „4 din 10, 20 din 50”, panoul are 20 de puncte, prima linie de jurnal spune „Răspuns la o postare din feed” și sunt cel mult 20 de linii.
- Dacă fanul filtrează pe `matei-zorila`, atunci apare `post-p-3` și nu `post-s-1`; pe `sera-voinic`, invers.
- Dacă fanul deschide misiunile, atunci tipul „interacțiune” nu apare nicăieri.
- Dacă fanul deschide clasamentul pe `sera-voinic` și `saptamana`, atunci rândul lui este marcat (`my-rank`), locul este 1, 2 sau 3 (locul depinde de ziua săptămânii în care rulează testul, dar este mereu unul care primește bonus), „Locul tău” este vizibil, lista nu depășește 20 de rânduri, titlul arată intervalul de zile al săptămânii și nu eticheta „2026-W..”; pe `total` rândul lui este tot marcat.
- Dacă organizatorul deschide „Rezultate” și apasă „Acordă bonusul” pentru artist și săptămâna curentă, atunci apare „Acordat”, mesajul „Bonus acordat: {n} fani.” rămâne în pagină, săptămâna apare ca interval de zile și nu ca etichetă tehnică; după reîncărcare butonul nu mai există.
- Dacă fanul revine pe panou, atunci punctele sunt 20 plus bonusul locului lui (500, 300 sau 150) și prima linie spune „Bonus de clasament, locul {n}” cu „+{bonus}”.
- Dacă `f-1` deschide feedul, atunci pe `post-s-1` și `post-s-4` vede „Postarea ta...” și niciun buton „Am răspuns”.
- Dacă `f-2` deschide feedul, atunci pe `post-p-1` butonul este „Răspuns confirmat” dezactivat, iar pe `post-p-3` „Am răspuns” este activ.
- Dacă vizitatorul (parola de site, fără profil) deschide feedul, atunci vede `post-s-1`, nu vede niciun „Am răspuns” și vede „Intră ca fan”.
- Dacă fanul `f-5` deschide magazinul, atunci vede nota de demo, cele patru carduri `reward-w-1` până la `reward-w-4` și „Disponibile pentru cheltuit” cu „1.210”.
- Dacă `f-5` apasă „Ia acum” la tricou, atunci vede „Gata. Premiul e al tău, iar punctele au ieșit din cont.”, disponibilul este „1.110”, iar stocul tricoului scade cu 1.
- Dacă `f-5` apasă „Cere premiul” la backstage, atunci vede „Cererea a plecat...”, disponibilul este „510”, cardul spune „Ai deja o cerere în așteptare”, biletul spune „Nu ai destule puncte disponibile” și butonul lui este dezactivat; pe panou Blocate sunt 600, Disponibile 510, Puncte 1.110, iar cererea are starea „În așteptare” fără insignă.
- Dacă organizatorul aprobă cererea de backstage din „Premii”, atunci cererea dispare din listă; pe panou Blocate este 0 și Puncte 510, starea este „Aprobată”, apar „Acreditare de demo din Frontrow” cu nota, codul QR, un cod `ACR-XXXX-XXXX-XXXX`, starea „Activă” și zona „Zona VIP vest”.
- Dacă `f-5` cere meet and greet (500) și rămâne cu 10 disponibile, iar organizatorul îl refuză cu „Toate locurile s-au dat pe alt criteriu.”, atunci cererea dispare din coadă, panoul are Blocate 0 și Puncte 510, cererea apare „Refuzată” cu motivul, iar magazinul arată disponibile 510.
- Dacă `f-5` este pe telefon sau în română, atunci consola și panoul nu conțin liniuța lungă și nu apar erori în consola browserului în afară de cererile de pre-încărcare întoarse cu 403.
- Dacă un fan nou (0 puncte) deschide magazinul, atunci cele patru butoane sunt dezactivate și biletul arată un blocaj.
- Dacă un fan deschide la 390 × 844 px feedul, clasamentul, magazinul și panoul, atunci niciuna nu derulează pe orizontală; în engleză titlurile sunt „Feed”, „Leaderboard” și „Shop”, textele nu au liniuță lungă, iar tricoul se numește „Frontrow T-shirt (demo)” și nota de demo este cea englezească.
- Dacă organizatorul deschide `?vedere=premii`, atunci pagina are titlu de nivel 1 și nu conține liniuța lungă.

### 7.10 Scenariul de browser 31 („Frontrow: feedul de linkuri, răspuns cu 5 puncte, contul legat”)

- Dacă un fan deschide feedul pe telefon (390 × 844), atunci cadrul `snapfeed` este vizibil, pagina nu derulează pe orizontală, derularea este `y mandatory`, `overflow-y` este `auto`, cadrul nu derulează lateral, alinierea cărților este „start”, există cel puțin 6 cărți, fiecare este la fel de înaltă ca cadrul (cel mult 2 px diferență).
- Dacă se măsoară cadrul, atunci înălțimea lui este peste 75% din ecran, începe sub 72 px și se termină deasupra benzii „Demo” și a barei de file, umplând restul ecranului (cu cel mult 12 px diferență); bara de file `frontrow-tabbar` este vizibilă.
- Dacă se măsoară cărțile, atunci conținutul fiecăreia încape în înălțimea ei, deci nimic nu derulează în interiorul unui card.
- Dacă utilizatorul nu a cerut mișcare redusă, atunci derularea este „smooth”; dacă a cerut-o, este „auto”.
- Dacă fanul dă focus cadrului și apasă Page Down, atunci cadrul derulează cel puțin o înălțime de card și a doua carte este vizibilă (cel puțin 90%); Page Up îl aduce înapoi la început; Tab de pe butonul „Deschide pe...” trece mai departe fără erori în consolă.
- Dacă pagina este în engleză, atunci regula este „5 points when you reply to the post. Like and repost too, it helps the artist.”, nota „We only check the reply.”, nu există liniuță lungă și pagina nu derulează pe orizontală.
- Dacă se deschide `post-p-1`, atunci linkul „Deschide pe” are `target="_blank"`, `rel` conține `noopener` și `noreferrer`, adresa începe cu `https://www.tiktok.com/@sera.voinic.demo/`, insigna spune „TikTok”, cardul conține „Sera Voinic” și „Teaser pentru”.
- Dacă se caută în pagină, atunci nu există `iframe`, `video`, `embed` sau `object`, nicio resursă încărcată (script, foaie de stil, imagine) nu are gazdă TikTok, Instagram sau YouTube.
- Dacă organizatorul adaugă din consolă un link `https://example.com/postare`, `https://tiktok.com.example.org/@x/video/1` sau `https://eviltiktok.com/@x/video/1`, atunci formularul arată `feed_link_host`; pentru `http://www.tiktok.com/@x.demo/video/1` arată `feed_link_https`; numărul postărilor din listă rămâne neschimbat.
- Dacă adaugă `https://vm.tiktok.com/ZMdemoE2E1/` cu textul „Postare adăugată din consolă”, atunci vede „Postarea e în feed.”, lista are o postare în plus, prima conține textul și insigna „TikTok”; adăugarea aceluiași link încă o dată arată `post_duplicate`.
- Dacă un fan deschide feedul, atunci vede exact o carte `post-p-` cu textul „Postare adăugată din consolă”.
- Dacă organizatorul deschide formularul de misiuni, atunci câmpul `type` are doar valorile `creare` și `invitatie`; la fel în formularul artistului, iar o valoare `interactiune` trimisă pe ocolite este refuzată cu textul „Alege tipul misiunii.” (partea de misiuni este în modulul 26).
- Dacă un fan nou deschide „Leagă contul”, atunci vede avertismentul „legătură simulată în demo: niciun cont real nu e legat, nicio cifră reală nu e citită”, niciun câmp de parolă, un singur câmp de text în formular și „Niciun cont legat încă.”.
- Dacă fanul trimite „https://www.tiktok.com/@ana”, „ana maria” sau „a”, atunci vede „Numele contului are 2 până la 30 de caractere...”, iar pagina nu face nicio cerere către TikTok, Instagram sau YouTube.
- Dacă trimite „@ana.demo”, atunci vede „Legat în demo: @ana.demo...”, lista arată „@ana.demo” și „legătură simulată în demo...” sub `link-tiktok`.
- Dacă fanul deschide feedul după legare, atunci `post-p-1` arată `post-linked` cu eticheta de simulare, iar `post-p-2` (Instagram) arată `post-needlink` cu „Ca să confirmi un răspuns, leagă mai întâi un cont Instagram.”.
- Dacă fanul apasă „Am răspuns” la `p-1`, atunci cardul arată „verificare simulată în demo” și eticheta „legătură simulată în demo...”; la `p-2` arată „Leagă mai întâi un cont de pe rețeaua postării...”.
- Dacă fanul face 10 răspunsuri cu puncte pe TikTok și apoi al 11-lea, atunci primul spune „5 puncte”, după al 10-lea contorul spune „Azi: 10 din 10 postări cu puncte, 50 din 50 de puncte.” și „Ai atins limita de azi...”, al 11-lea spune „0 puncte”, contorul rămâne la 10 și 50, panoul are 50 de puncte, prima linie este „Răspuns la o postare din feed” cu „+5” și sunt exact 10 linii `feed_reply`.
- Dacă organizatorul deschide „Rezultate”, atunci `feed-totals-sera-voinic` conține „Răspunsuri în feed” și nota despre verificarea simulată este vizibilă; artistul „sera-voinic” vede „Răspunsuri în feed” și lista `artist-feed-posts` pe pagina lui (ecranul artistului este în afara acestui modul).

### 7.11 Scenariul de browser 22 („Frontrow: cont”), partea acestui modul

- Dacă un fan cu cont legat deschide feedul sau clasamentul (și pe total), atunci în text nu apare nicio adresă de forma `ceva@example.test`.
- Dacă organizatorul pornește comutatorul pe `w-4` din `stock-w-4`, atunci starea se schimbă din „oprit” în „pornit” și apare „Premiul este acum doar pentru posesori de bilet.”.
- Dacă un fan fără bilet deschide magazinul, atunci `reward-w-4` arată insigna „Doar cu bilet” (`ticket-only-tag`), blocajul „Premiul acesta e doar pentru cei care au bilet” (`blocked`) și butonul dezactivat; pe 390 px nu derulează orizontal.
- Dacă același fan își leagă profilul de un cont care are bilet, atunci blocajul `ticket_required` dispare de pe `reward-w-4`.

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește modulul „Frontrow: feed, clasament, magazin” al aplicației Cue Drop, exact după fișierul „Modulul 27”. Aplicația are deja poarta cu roluri (modulul 01), magazia de date cu colecția `frontrow` și jurnalul de evenimente (modulul 02), cadrul cu limba RO/EN și bara de file (modulul 03), semănarea și „Pornește de la zero” (modulul 04), mecanismul de acreditări (modulul 14), intenția din `outbox` (modulul 22), comenzile din magazin (modulul 24) și nucleul Frontrow cu contul fanului, misiunile, panoul fanului, jurnalul de puncte și consola Frontrow (modulul 26). Folosește stack-ul și convențiile din „02-stack-si-conventii”, aspectul din „03-design”, entitățile din „04-date” și regulile de acces din „05-roluri-si-acces”.
>
> Lucrează în ordinea aceasta și oprește-te după fiecare pas ca să rulezi testele:
> 1. **Date** (secțiunea 4): adaugă în colecția `frontrow` felurile `feedpost`, `sociallink`, `reply`, `reward`, `request` și felul de linii de jurnal `feed_reply`, `bonus`, `reward_spent`, cu câmpurile din 4.3 până la 4.7. Adaugă la semănare datele din 4.8 (postările `p-1` până la `p-4`, cele 5 conturi sociale, cele 5 răspunsuri cu liniile de jurnal `j-4` până la `j-8`, premiile `w-1` până la `w-4`) și traducerile din 4.9.
> 2. **Domeniul fără ecrane** (secțiunea 5): scrie funcțiile pure pentru feed (5.2, FRF-01 până la FRF-05), validarea linkului (5.3, FRF-17 până la FRF-20), legarea contului (5.4, FRF-14, FRF-15), răspunsul cu plafon (5.5, FRF-06 până la FRF-13), ziua și săptămâna în ora din București (5.10), clasamentul și bonusul (5.7, FRF-23 până la FRF-29), magazinul (5.9, FRF-30 până la FRF-44), nivelurile (FRF-48), matricea de acces (FRF-49) și scrierea serializată (FRF-45). Scrie regula de scriere a numărului de puncte (5.11, FRF-47). Scrie testele din secțiunile 7.1 până la 7.7 înainte de ecrane.
> 3. **Acțiunile** (5.8): șapte acțiuni cu verificările de rol în ordinea dată, codurile de eroare și textele din tabel; aprobarea unui premiu cu bilet, meet and greet sau backstage emite acreditarea (FRF-41, 4.2) și, pentru bilet, intenția `grant_ticket` (FRF-42).
> 4. **Ecranul feedului** `/frontrow/feed` (3.1): cărțile cu o singură acțiune principală (3.1.2), cadrul cu „snap” și măsurătorile din FRF-21, contorul zilei, filtrul pe artist, formularul „Am răspuns”, stările (3.1.3). Adaugă blocul „Leagă contul” din 3.2 pe panoul fanului (modulul 26). Pagina nu trebuie să încarce nimic de pe rețele.
> 5. **Clasamentul** `/frontrow/clasament` (3.3) și **magazinul** `/frontrow/shop` (3.4), cu toate textele, blocajele și mesajele.
> 6. **Consola**: fila „Feed” (3.5), blocul „Pe fiecare artist” cu bonusul în „Rezultate” (3.6) și fila „Premii” cu stocul, comutatorul și ultimele decizii (3.7). Verifică accesul la poartă (5.12): organizatorul și proprietarul pe consolă, fanul și cumpărătorul pe `/frontrow/...`, 403 pentru celelalte roluri.
> 7. **Limbă și telefon** (3.8, FRF-51): toate textele în RO și EN, fără liniuță lungă, fără derulare orizontală la 390 × 844.
> 8. **Resetarea** (FRF-52): „Pornește de la zero” readuce Frontrow la 4.8.
>
> Reguli nenegociabile: nu se încarcă, nu se încorporează și nu se citește nimic de la TikTok, Instagram sau YouTube; toate simulările sunt etichetate pe ecran (FRF-50); punctele nu se plătesc de două ori (FRF-13); un premiu nu depășește stocul și un fan nu cheltuiește sub zero (FRF-32, FRF-33, FRF-45); „Are bilet” se calculează din comenzi, niciodată din fan (FRF-44); adresa de e-mail nu apare în feed, clasament, magazin sau consola Frontrow (FRF-46); fiecare număr de puncte se scrie cu substantivul lui (FRF-47); ziua și săptămâna sunt cele din București (FRF-07, 5.10); textele din 3 și 5.8 se copiază exact.
>
> Scrie teste pentru fiecare linie din secțiunea 7, folosind datele din 4.8. Ești gata când toate testele trec.

## 9. Prioritate la demo

**Bonus.** Feedul, clasamentul și magazinul de premii fac demonstrația Frontrow să arate completă (un fan care primește puncte pentru reacții, își vede locul și schimbă punctele pe un acces backstage care apare la poartă), dar demonstrația principală (poarta, Event Control, QM) stă în picioare fără ele. Se construiește după modulul 26 și doar dacă rămâne timp.

Dacă timpul este scurt, ordinea de tăiere (de la ce se păstrează sigur la ce se lasă):

| Nivel | Ce intră | Timp estimat cu AI |
|---|---|---|
| Minim | Feedul cu cărți (FRF-01 până la FRF-05, FRF-21), legarea simulată a contului (FRF-14, FRF-15), „Am răspuns” cu 5 puncte, o dată pe postare, cu plafonul de 10 pe zi și contorul (FRF-06 până la FRF-13), formularul consolei pentru postări cu validarea linkului (FRF-17 până la FRF-20), magazinul cu tricoul pe loc și cererile cu puncte blocate (FRF-30 până la FRF-36), aprobarea și refuzul în fila „Premii” (FRF-37 până la FRF-40) | 3 ore |
| Bun | Clasamentul pe artist cu „Săptămâna asta” și „Tot timpul”, locul propriu și bonusul de săptămână (FRF-23 până la FRF-29), acreditarea de demo și intenția de bilet la aprobare (FRF-41, FRF-42), nivelurile minime (FRF-48), textele complete RO și EN, stările pe telefon | plus 2 ore |
| Complet | Comutatorul „doar pentru posesori de bilet” cu calculul din comenzi (FRF-43, FRF-44), cadrul cu „snap” măsurat pe telefon, tastatură și mișcare redusă (FRF-21), compatibilitatea cu instalările vechi (7.8), traducerile datelor demo (4.9), toate cele 171 de verificări din secțiunea 7 | plus 2 ore |
