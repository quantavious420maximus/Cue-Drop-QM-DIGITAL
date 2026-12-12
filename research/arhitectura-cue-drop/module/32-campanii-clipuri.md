# Modulul 32: Campanii de clipuri (Top 10)

Prioritate la demo: **bonus**. Depinde de: [26 Frontrow: contul fanului, misiuni, panoul organizatorului](26-frontrow-nucleu.md). Folosește și: [01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md) (gardă și roluri), [02 Magazia de date](02-magazie-date.md) (colecțiile `campaigns`, `participants`, `accounts`, `clips`, `snapshots`, jurnalul, operațiile GraphQL), [03 Cadrul aplicației](03-cadru-limba-tur.md) (componentele de pagină, limba RO/EN, bara de actualizare live), [04 Start, ghid de testare și „Pornește de la zero”](04-start-reset.md) (faza 2 care semănă campania), [09 Consola: „Ce arde azi”, Creierul](09-consola-semnale-creier.md) (semnalul „clipuri care așteaptă moderarea”), [23 Lansare cu coadă și anti-fraudă](23-lansare-anti-frauda.md) (scorul de risc care ține un participant în afara clasamentului), [24 Magazin de bilete, coș și plată simulată](24-magazin-cos-plata.md) (cupoanele și comenzile din care se numără biletele aduse), [25 Biletul meu și locația cu acord](25-bilet-locatie.md) (cardul campaniei din „Biletul meu”), [28 Frontrow: studioul fanului](28-frontrow-studio-fani.md) (înscrierea din studio), [29 Studio pentru artiști](29-studio-artisti.md) (legarea unui clip aprobat de campanie), [33 Bucla: de la clip la comandă](33-bucla.md) (blocul „Clipuri oficiale, cu linkul tău” de pe pagina participantului), [34 Telecomanda de pe telefon și ecranul de scenă](34-telecomanda.md) (comenzi care deschid aceste pagini), [37 Regie și scenarii demo](37-regie-scenarii.md).

Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).

Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact (varianta engleză, unde există, e dată după „EN”). `<...>` într-un șablon este un loc rezervat, descris în cuvinte. „Citire” înseamnă o interogare a unei platforme sociale despre clipurile unui cont, păstrată ca o înregistrare nouă (un „instantaneu” de vizualizări, aprecieri și comentarii). Numele cu litere mici și liniuță jos (de exemplu `min_views_per_clip`) sunt nume de câmpuri sau de colecții din magazia de date, adică denumiri pe care le alegem noi, nu cod. Codurile de eroare și de motiv în litere mari (de exemplu `MISSING_HASHTAG`) sunt valori de date care apar în răspunsurile API și în înregistrări. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. În acest modul „views” este cuvântul din pagina publică, iar în consolă același lucru se numește „Vizualizări”: copiază fiecare cuvânt exact acolo unde este dat. Orice cifră de vizualizări, orice participant și orice clip din demo sunt inventate și trebuie să fie etichetate ca atare pe ecran.

## 1. Scop

Modulul este „campania de clipuri” a festivalului: organizatorul deschide o campanie, fanii se înscriu, își conectează conturile de pe YouTube, TikTok și Instagram, postează clipuri proprii cu hashtagurile cerute, aplicația citește periodic vizualizările, iar un clasament Top 10 după vizualizări eligibile dă premii pe locuri (experiențe de la festival, nu bani). Un om de la organizator verifică clipurile cu un salt suspect de vizualizări.

Ce face modulul, în ordine:

1. Creează și modifică o campanie: titlu, eveniment, organizator, platforme acceptate, hashtaguri obligatorii, perioadă, prag minim de vizualizări pe clip, premii pe locuri, material-sursă oferit de organizator, starea (ciornă, deschisă, încheiată). Vezi secțiunile 5.2 și 5.3.
2. Înscrie participanți (cu e-mail sau din studio cu un cont Frontrow), cu vârstă minimă 18 ani și acordul de a marca postările drept conținut comercial; fiecare primește un cod personal care este și un cupon-de-urmărire în magazin (nu dă reducere). Vezi 5.4.
3. Conectează conturi sociale (mai multe pe aceeași platformă, un cont aparține unui singur participant) și înregistrează clipuri după link. Vezi 5.5 și 5.6.
4. Citește vizualizările: un furnizor simulat inventează clipuri și cifre pentru TikTok și Instagram (și pentru YouTube când nu există cheie), iar YouTube real (API-ul YouTube Data) se folosește doar când variabila de mediu `YOUTUBE_API_KEY` este setată. Vezi 5.7, 5.8 și 6.1.
5. Aplică regulile de eligibilitate fiecărui clip și semnalează automat salturile de vizualizări fără reacții. Vezi 5.1 (CMP-22 până la CMP-28).
6. Calculează clasamentul pe loc, din citirile păstrate, cu premiile pe locuri, bilete aduse cu codul personal și creșterea de la ultima citire. Vezi 5.9.
7. Arată trei pagini publice (campania, înscrierea, pagina participantului) și o pagină de consolă (`/consola/clipuri`) cu clipurile de verificat, participanții, regulile și campania nouă. Vezi secțiunea 3.
8. Primește o citire programată prin `GET /api/cron/clipuri`, chemată de un planificator extern. Vezi 5.12.
9. Expune aceleași operații prin GraphQL, pentru roluri și pentru QM (vezi 5.13).

### Non-scopuri

- Nu trebuie să postăm nimic pe rețele reale și nu trebuie să citim TikTok sau Instagram real: nu există furnizor real pentru ele. Un furnizor real ar fi un înlocuitor care respectă același contract (vezi 6.1).
- Nu trebuie să dăm puncte pe vizualizări în Frontrow și nu trebuie să plătim nimic: premiile sunt beneficii-exemplu din catalog, marcate „exemplu”, nu oferte reale.
- Nu trebuie ca ceasul aplicației să citească singur: aplicația nu are cronometru propriu. Citirea o face butonul „Citește acum” sau ruta de cron chemată din afară.
- Nu există autentificare pentru fan în pașii de înscriere: identitatea fanului în pagina de înscriere este un parametru din adresa paginii (vezi 6.3). Nu trebuie să construim conturi, parole sau recuperare de cont aici.
- Nu trebuie să legăm automat participantul de un bilet: un participant nou intră cu e-mailul scris de el.
- Nu trebuie să decidem câștigătorii: clasamentul spune cine este în Top 10 și ce premiu îi revine pe loc; acordarea premiului real nu se face în aplicație (acordarea avantajului de demo pentru primii trei, în modulul [33 Bucla](33-bucla.md), este altă hotărâre umană).
- Documentul de propunere „Top 10 clipuri” (prosă) propune un clasament pe „ce aduce clipul” și „cât de bun e”, nu pe vizualizări. Codul și testele clasează după vizualizări eligibile, iar biletele aduse sunt doar informație: aici se construiește varianta din cod (vezi 6.3).

## 2. Cine îl folosește

Regulile de acces sunt în [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și în [01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md). Tabelul de mai jos spune ce rezultă pentru acest modul, așa cum o hotărăsc poarta și paginile.

| Rol | Acces | Ce vede sau face | Limite |
|---|---|---|---|
| Proprietar | toate paginile și toate operațiile | pagina publică, înscrierea, pagina oricărui participant, consola `/consola/clipuri` | nimic refuzat |
| Client (fan, cumpărător) | `/campanii/<id>`, `/campanii/<id>/inscriere`, `/campanii/<id>/participant/<fanId>` și operațiile GraphQL de campanie | vede campania, se înscrie, conectează conturi, înregistrează clipuri, își vede propria pagină | pagina de participant se deschide doar dacă adresa de e-mail din sesiune este cea a fanului; altfel pagina „nu există” (404). `/consola/clipuri`: 403 |
| Organizator | consola `/consola/clipuri`, operațiile GraphQL de administrare | creează campanii, schimbă regulile, apasă „Citește acum”, decide „Păstrează” sau „Scoate” pe clipurile de verificat, vede participanții | paginile publice `/campanii/...` primesc 403 de la poartă pentru sesiunea de organizator (calea nu e în lista lui); linkurile spre ele din consolă se deschid doar pentru proprietar |
| Marketing | nu are pagină în acest modul | clipurile aprobate în Studio se leagă de campanie în modulul [29 Studio pentru artiști](29-studio-artisti.md), iar blocul de pe pagina participantului vine din [33 Bucla](33-bucla.md) | `/consola/clipuri` primește 403 (marketingul deschide doar Studio) |
| Post (departament) | nu are pagină în acest modul | niciuna | `/consola/clipuri` și `/campanii/...`: 403 |
| Artist, Echipă | nu au pagină în acest modul | pagina artistului arată campania (modulul 29) | 403 pe toate rutele acestui modul |
| Planificator extern | `GET /api/cron/clipuri` cu antetul `Authorization: Bearer <CRON_SECRET>` | declanșează o citire a campaniilor deschise | fără secret configurat: 503; secret greșit: 401; ruta nu cere cookie |

Un participant intrat prin studioul Frontrow ([28](28-frontrow-studio-fani.md)) are id-ul `fr:<id fan Frontrow>` și nu are profil în colecția de fani: pagina lui de participant se deschide doar pentru proprietar (și pentru organizator, dacă ar putea ajunge acolo).

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (9), capturate din aplicația de referință:

- [/campanii/[id] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=99-2) · 1440x1432 · pagina 10 Public și altele
- [/campanii/[id]/inscriere · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=100-2) · 1440x900 · pagina 10 Public și altele
- [/campanii/[id]/participant/[fanId] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=101-2) · 1440x1112 · pagina 10 Public și altele
- [/campanii/[id] · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=143-2) · 375x2199 · pagina 10 Public și altele
- [/campanii/[id]/inscriere · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=144-2) · 375x860 · pagina 10 Public și altele
- [/campanii/[id]/participant/[fanId] · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=145-2) · 375x1469 · pagina 10 Public și altele
- [/consola/clipuri · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=33-2) · 1440x1604 · pagina 04 Fani și conținut
- [/consola/clipuri [Campanie nouă] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=195-2) · 1440x1828 · pagina 04 Fani și conținut
- [/consola/clipuri [Reguli și premii] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=194-2) · 1440x2363 · pagina 04 Fani și conținut
<!-- figma-end -->

Titlurile filei de browser au forma „<titlu> · Cue Drop”: „Campanie de clipuri” (EN „Clip campaign”) pentru pagina campaniei, „Înscriere” (EN „Sign-up”) pentru înscriere, „Participant” (EN „Participant”) pentru pagina participantului, „Clipuri” (EN „Clips”) pentru consolă.

Toate cele trei pagini publice se randează pe server, la fiecare cerere (nu sunt păstrate în memorie), pentru că vizualizările și clasamentul se schimbă la fiecare citire. Cât timp pagina se încarcă se vede un schelet de pagină (titlu și câteva rânduri gri). Textele de pe pagini există în RO și EN (dicționar `clipuri`, plus dicționarul `consola` pentru consolă); limba se alege din comutatorul din bara de sus (modulul 03).

### 3.1 `/campanii/<id>`: pagina publică a campaniei

Scop: arată fanului ce premii, ce reguli și ce clasament are campania și îl duce la înscriere. `<id>` este id-ul campaniei codificat în adresă (de exemplu `campaign%3Abeach-please-2027-clipuri`). Lățime de pagină „page”.

De sus în jos:

1. **Bara de actualizare live** (rol client): pastila de prospețime (`data-testid` `live-dot`) din modulul 03; când apar evenimente noi în jurnal, pagina se reîmprospătează.
2. **Antetul campaniei:**
   - eyebrow: numele evenimentului (de exemplu „Beach, Please! 2027”), urmat de o insignă de stare: pentru `live` insignă verde „Campanie deschisă” (EN „Campaign open”); pentru `draft` insignă neutră „Ciornă” (EN „Draft”); pentru `ended` insignă neutră „Încheiată” (EN „Ended”).
   - titlul campaniei ca titlu principal (h1), cu rupere echilibrată a rândurilor.
   - subtitlu: „Taie momentele de la <evenimentul>, postează-le pe conturile tale și urcă în clasament după views.” (EN „Cut the moments of <event>, post them on your own accounts and climb the board by views.”)
   - rândul „Organizator: <nume>” (EN „Organiser: <name>”); după nume nu se pune punct, pentru că numele poate avea propria punctuație.
   - butonul mare „Participă” (EN „Take part”), legătură spre `/campanii/<id>/inscriere`; apare doar dacă starea nu este `ended`. Pe telefon (< 768 px) stă fixat în josul ecranului, pe toată lățimea, deasupra barei de jos; de la 768 px în sus stă în pagină, la stânga, cu lățime după conținut.
3. **Două carduri** (pe două coloane de la lățimea „md” în sus, una sub alta pe telefon):
   - **„Premii”** (EN „Prizes”; h2 cu id `premii`, secțiunea are numele accesibil „Premii”): câte un rând pe premiu, în ordinea locurilor: textul locului cu litere aldine, apoi eticheta premiului, apoi, dacă beneficiul din catalog are `example` adevărat, insigna „exemplu” (EN „example”). Textul locului: un singur loc „Locul 4” (EN „Place 4”); două locuri consecutive „Locurile 5 și 6” (EN „Places 5 and 6”); trei sau mai multe „Locurile 7 până la 9” (EN „Places 7 to 9”). Sub listă: „Premiile marcate „exemplu” nu sunt oferte reale ale organizatorilor.” (EN „Prizes marked "example" are not real offers of the organisers.”)
   - **„Regulile, pe scurt”** (EN „The rules, in short”): listă cu buline, în ordinea de mai jos (RO / EN):
     1. „Postezi clipuri pe conturile tale de <platforme separate prin virgulă>. Poți conecta mai multe conturi, iar views se adună.” / „You post clips on your own <platforms> accounts. You can connect several accounts and the views add up.” Platformele sunt „YouTube”, „TikTok”, „Instagram”, în ordinea din regulile campaniei.
     2. „Fiecare clip are în descriere <#hashtag1 și #hashtag2>.” / „Every clip has <#tag1 and #tag2> in its description.” (hashtagurile cu „#” în față, legate cu „și” / „and”).
     3. „Se iau în calcul clipurile postate de la <data început> până la <data sfârșit>.” / „Clips posted from <date> to <date> count.” Datele în formatul limbii, în fus UTC: „15 noiembrie 2026”, „6 iulie 2027” (EN „15 November 2026”, „6 July 2027”).
     4. „Un clip intră în clasament doar după ce are cel puțin <n> de views.” / „A clip enters the board only once it has at least <n> views.” cu <n> formatat în limba paginii („5.000” în RO, „5,000” în EN).
     5. „Poți participa de la 18 ani.” / „You can take part from the age of 18.”
     6. „Marchezi fiecare postare drept conținut comercial, pentru că există premii. Premiile sunt experiențe la festival, nu bani pe views.” / „You mark every post as commercial content, because there are prizes. The prizes are experiences at the festival, not money for views.”
     7. doar dacă `allow_fan_footage` este adevărat: „Poți folosi și filmările tale de la eveniment.” / „You can also use your own footage from the event.”
4. **„Top 10 după views”** (EN „Top 10 by views”; h2 cu id `top`):
   - rândul „Ultima citire: <când>” (EN „Last reading: <when>”): <când> este data și ora ultimei citiri a oricărui clip al campaniei, în fusul București, de forma „26 noiembrie 2026, 14:00”, sau „încă nu a fost nicio citire” (EN „no reading yet”) înainte de prima citire.
   - lângă el, o insignă galbenă „Views simulate pentru demo” (EN „Views simulated for the demo”), dacă cel puțin un participant din rândurile clasamentului are un cont cu furnizor simulat.
   - dacă nu există niciun rând: textul „Niciun clip nu a trecut încă de prag.” (EN „No clip has passed the threshold yet.”)
   - altfel un tabel cu coloanele „Loc” (EN „Place”), „Nume” (EN „Name”), „Views” (EN „Views”, numeric), „Schimbare” (EN „Change”, numeric), „Clipuri” (EN „Clips”, numeric), „Conturi” (EN „Accounts”, numeric). Un rând: locul (aldin); numele (cu legătură spre `/campanii/<id>/participant/<fanId>` dacă sesiunea are voie să deschidă pagina acelui participant, altfel text simplu); vizualizările eligibile totale; schimbarea: „+<n>” dacă creșterea de la ultima citire este pozitivă, altfel „0”; numărul de clipuri eligibile; numărul de conturi conectate. Cel mult zece rânduri, în ordinea locurilor 1 până la 10. Pe telefon rândul devine un card: înaintea numelui apare „<loc>.” și coloanele „Schimbare”, „Clipuri”, „Conturi” se arată cu etichetă.
   - sub tabel (și sub textul gol): „Participanții sunt inventați. Clasamentul se calculează pe loc, din citirile păstrate.” (EN „The participants are invented. The board is worked out on the spot, from the readings kept.”)
5. **„Materialul de la organizator”** (EN „The organiser's material”; h2 cu id `material`): câte un element pe material: titlul ca legătură spre link-ul materialului, urmat între paranteze de felul: „interviu” (EN „interview”), „moment de pe scenă” (EN „moment on stage”) sau „alt material” (EN „other material”). Fără materiale: „Organizatorul nu a urcat încă material.” (EN „The organiser has not uploaded any material yet.”)

Stări:

| Stare | Ce se vede |
|---|---|
| gol | niciun participant cu vizualizări eligibile: „Niciun clip nu a trecut încă de prag.”; fără materiale: „Organizatorul nu a urcat încă material.”; înainte de prima citire: „încă nu a fost nicio citire” |
| încărcare | scheletul de pagină |
| eroare | id necunoscut: pagina „nu există” (404) |
| telefon (< 768 px) | butonul „Participă” fix jos; cardurile una sub alta; rândurile tabelului devin carduri |
| fără drept | fără sesiune: redirecționare la parolă (modulul 01); organizator, artist, echipă, post, marketing: 403 de la poartă |
| campanie încheiată | insigna „Încheiată”; butonul „Participă” lipsește; clasamentul rămâne vizibil |
| ciornă | insigna „Ciornă”; butonul „Participă” există (o ciornă primește înscrieri) |

### 3.2 `/campanii/<id>/inscriere`: înscrierea în trei pași

Scop: într-o singură pagină, fanul se înscrie (pasul 1), conectează conturi (pasul 2) și înregistrează clipuri după link (pasul 3). Lățime „narrow”. Identitatea fanului după înscriere este parametrul `fan` din adresă: `/campanii/<id>/inscriere?fan=<id fan>`.

Antet comun: firimitură (Breadcrumb) „<titlul campaniei>” (legătură spre `/campanii/<id>`) › „Înscriere în campanie” (EN „Join the campaign”); titlul principal „Înscriere în campanie”.

**Varianta A, campania este încheiată:** în locul formularelor, textul „Campania s-a încheiat.” (EN „The campaign has ended.”) urmat de legătura „Vezi clasamentul” (EN „See the board”) spre `/campanii/<id>`.

**Varianta B, fanul nu e înscris** (fără parametrul `fan`, sau `fan` nu este un participant al campaniei): 

1. Notificare galbenă: „Demo: nu există autentificare. Folosește doar date inventate.” (EN „Demo: there is no sign-in. Use invented data only.”)
2. Card: h2 „Pasul 1 din 3 · Înscrie-te” (EN „Step 1 of 3 · Sign up”); text „Poți participa de la 18 ani. Primești un cod personal, care urmărește biletele aduse de tine și nu dă reducere.” (EN „You can take part from the age of 18. You get a personal code, which tracks the tickets you bring in and gives no discount.”); apoi formularul de înscriere:

| Element | RO | EN | Detalii |
|---|---|---|---|
| Câmp text `display_name` | „Cum să te numim în clasament” | „Your name on the board” | obligatoriu, completare automată „nickname” |
| Câmp `email` | „E-mail” | „Email” | tip e-mail, obligatoriu, substituent „nume@example.test” |
| Câmp numeric `birth_year` | „Anul nașterii (minim 18 ani)” | „Year of birth (minimum age 18)” | tastatură numerică, minim 1900, maxim anul curent, obligatoriu; pe ecran lat lățime maximă de 14 rem |
| Casetă `accepts_label_rule` | „Marchez fiecare postare din campanie drept conținut comercial, pentru că există premii.” | „I mark every post of the campaign as commercial content, because there are prizes.” | nebifată implicit; bifată trimite „on” |
| Buton de trimitere | „Înscrie-mă” | „Sign me up” | mare; pe telefon pe toată lățimea; cât timp se trimite: „Se înscrie…” (EN „Signing up…”) și butonul e dezactivat |
| Zonă de stare (`role` status) | mesajul erorii | | roșu; erorile mai multe sunt lipite cu un spațiu |

   La succes pagina se redirecționează la `/campanii/<id>/inscriere?fan=<id fan>` (varianta C). La eroare formularul rămâne, cu mesajele din 5.4.

**Varianta C, fanul e înscris:**

1. Card „Ești înscris ca” (EN „You are signed up as”): numele (stil de titlu), apoi „Codul tău personal:” (EN „Your personal code:”) urmat de o insignă accent cu codul, apoi, pe același rând, fie „Ești pe locul <loc> cu <views> de views.” (EN „You are in place <rank> with <views> views.”), fie, dacă nu are loc, „Nu ai încă niciun clip eligibil.” (EN „You have no eligible clip yet.”). Dedesubt: „Pune codul în descrierea unui clip de pe YouTube ca să-ți verificăm contul de acolo.” (EN „Put the code in the description of a YouTube clip so that we can verify your account there.”)
2. Card h2 „Pasul 2 din 3 · Conectează-ți conturile” (EN „Step 2 of 3 · Connect your accounts”): dacă există conturi, o listă cu un rând pe cont: „<Platformă> <handle>” și o insignă: cont simulat: neutră „views simulate” (EN „simulated views”); cont real: verde „verificat” (EN „verified”) sau galbenă „neverificat” (EN „not verified”). Apoi formularul de conectare:

| Element | RO | EN | Detalii |
|---|---|---|---|
| Listă `platform` | „Platforma” | „Platform” | opțiuni în ordinea „TikTok”, „Instagram”, „YouTube”; implicit TikTok |
| Câmp `handle` | „Numele contului sau linkul lui” | „The account name or its link” | obligatoriu; substituent „@contul.meu” (EN „@my.account”); când furnizorul real YouTube este activ, substituentul este „@cont sau youtube.com/channel/UC…” |
| Buton | „Conectează contul” | „Connect the account” | fantomă; în curs: „Se conectează…” (EN „Connecting…”) |
| Stare | succes: „Contul <handle> a fost conectat.”; eroare: mesajul primului motiv de refuz | | verde sau roșu |

   Sub formular: „Poți conecta mai multe conturi pe aceeași platformă; views se adună. Un cont poate fi al unui singur participant.” (EN „You can connect several accounts on the same platform; the views add up. An account belongs to one participant only.”)
3. Card h2 „Pasul 3 din 3 · Înregistrează clipurile” (EN „Step 3 of 3 · Register your clips”); text „Clipurile de pe conturile conectate apar și singure la următoarea citire. Aici poți adăuga unul după link.” (EN „Clips on the connected accounts also show up by themselves at the next reading. Here you can add one by its link.”); formularul:

| Element | RO | EN | Detalii |
|---|---|---|---|
| Listă `account_id` | „Contul” | „Account” | obligatorie; opțiuni „<Platformă> <handle>” pentru conturile participantului |
| Câmp `url` | „Linkul clipului” | „Link of the clip” | tip adresă, obligatoriu; substituent „https://www.tiktok.com/@contul.meu/video/…” |
| Buton | „Înregistrează clipul” | „Register the clip” | fantomă; dezactivat dacă nu există niciun cont; în curs: „Se înregistrează…” (EN „Registering…”) |
| Stare | succes: „Clipul a fost înregistrat. Apare în clasament după prima citire, dacă trece de prag.”; eroare: mesajul motivului | | |

   Sub formular, dacă participantul are cel puțin un clip în campanie: „Un clip înregistrat până acum.” sau „<n> clipuri înregistrate până acum.” (EN „One clip registered so far.” / „<n> clips registered so far.”). Numărul include și clipurile descoperite singure la citiri.
4. Butonul-legătură „Pagina ta de participant” (EN „Your participant page”) spre `/campanii/<id>/participant/<id fan>`.

Stări: încărcare: schelet; eroare: id de campanie necunoscut: 404; fără drept: ca la 3.1. Telefon: totul pe o coloană, butoanele de trimitere pe toată lățimea la pasul 1. Notă: mesajele de eroare și de succes ale celor trei formulare sunt în română în ambele limbi (vezi 6.3).

### 3.3 `/campanii/<id>/participant/<fanId>`: pagina participantului

Scop: fanul își vede locul, vizualizările, codul, conturile și clipurile, cu motivul pentru care un clip nu se numără. Lățime „page”. Deschiderea cere dreptul de a vedea pagina acelui participant (vezi secțiunea 2): fără drept, pagina „nu există” (404). Aceeași pagină „nu există” apare pentru o campanie necunoscută sau pentru un fan care nu e participant.

De sus în jos:

1. **Antet:** firimitură „<titlul campaniei>” (legătură) › „<numele participantului>”; titlu principal cu numele; dacă cel puțin un cont al participantului este simulat, insigna galbenă „Views simulate pentru demo” (EN „Views simulated for the demo”).
2. **Trei carduri de cifre:**
   - „Loc în clasament” (EN „Place on the board”): valoarea mare este locul sau „fără loc” (EN „no place”); dacă are premiu: „Premiu: <eticheta premiului>” (EN „Prize: <prize>”); dacă nu are loc: „Niciun clip nu a trecut încă de prag.”
   - „Views eligibile” (EN „Eligible views”): totalul formatat; dedesubt „dintr-un clip” sau „din <n> clipuri” (EN „from one clip” / „from <n> clips”).
   - „Codul personal” (EN „Personal code”): codul, care se selectează întreg dintr-o singură apăsare; dedesubt „Un bilet adus” sau „<n> bilete aduse” (EN „One ticket brought in” / „<n> tickets brought in”; la zero „0 bilete aduse”), apoi „. ” și „Codul doar urmărește biletele, nu dă reducere.” (EN „The code only tracks tickets, it gives no discount.”)
3. **„Conturi conectate”** (EN „Connected accounts”; h2 `conturi`): listă „<Platformă> <handle>” cu aceeași insignă ca la înscriere („views simulate” / „verificat” / „neverificat”).
4. **„Clipurile”** (EN „The clips”; h2 `clipuri`): dacă nu există niciun clip „Niciun clip încă.” (EN „No clip yet.”); altfel un tabel cu coloanele „Clip” (EN „Clip”), „Views” (numeric), „Schimbare” (numeric), „Stare” (EN „State”). Rând: celula „Clip” are legătura spre linkul clipului cu textul „<Platformă> <handle>”, sub ea „postat pe <data>” (EN „posted on <date>”, data în UTC, doar dacă data postării e cunoscută) și, pentru conturi simulate, insigna „simulat” (EN „simulated”); „Views”: „necitit” (EN „not read”) dacă clipul nu are nicio citire, altfel numărul de vizualizări din ultima citire; „Schimbare”: „+<n>” dacă a crescut față de citirea dinainte, altfel „0”; „Stare”: pentru clip eligibil insigna verde „în clasament” (EN „on the board”); altfel insigna galbenă „nu se numără” (EN „does not count”) și o listă cu motivele în română (în EN, motivele cunoscute se traduc, vezi CMP-39). Ordinea rândurilor: cele mai multe vizualizări întâi, la egalitate după id-ul clipului. Pe telefon tabelul arată primele 10 rânduri și butonul „Arată încă <n>” din componenta de tabel (modulul 03).
5. **Blocul Bucla** (`data-testid` `participant-bucla`; secțiunea are numele accesibil „Clipuri oficiale, cu linkul tău”): venit din modulul [33 Bucla](33-bucla.md). Titlul „Clipuri oficiale, cu linkul tău” (EN „Official clips, with your link”) și nota „Clipuri aprobate de un om și legate de campanie. Comenzile care vin prin linkul tău se numără pentru tine. Cei din vârful clasamentului pot primi, dacă un om hotărăște, un avantaj de demo.” (EN „Clips a human approved and tied to the campaign. The orders that come through your link are counted for you. Those at the top of the ranking may get a demo perk, if a human decides.”). Fără clipuri legate de campanie: „Nu e încă niciun clip aprobat legat de această campanie.” (EN „There is no approved clip tied to this campaign yet.”) Pentru fiecare clip legat (`data-clip` cu id-ul clipului): „<artist> · <piesa>”; dacă există link: „Linkul tău: <legătură `/c/<cod>`>” (`data-testid` `my-link`; EN „Your link”) și „Prin linkul tău: <o> deschideri, <c> în coș, <m> comenzi.” (EN „Through your link: <o> opens, <c> in cart, <m> orders.”); dacă nu: butonul „Ia-mi linkul” (EN „Get my link”) care cere linkul (acțiune de server, 5.10); eroarea „Nu s-a putut face linkul.” (EN „The link could not be made.”). Dacă avantajul e acordat: „Avantaj de demo: acces prioritar, acordat de <cine>.” (`data-testid` `my-perk`); dacă e propus: „Ești în vârful clasamentului: un om hotărăște avantajul.” (`data-testid` `my-perk-wait`). Conținutul și regulile acestui bloc sunt ale modulului 33.
6. **Legături de subsol:** „Înapoi la clasament” (EN „Back to the board”) spre `/campanii/<id>`, separator „·”, „Conturi și clipuri” (EN „Accounts and clips”) spre `/campanii/<id>/inscriere?fan=<id fan>`.

Stări:

| Stare | Ce se vede |
|---|---|
| gol | participant fără clipuri: „Niciun clip încă.”; locul „fără loc” cu „Niciun clip nu a trecut încă de prag.” |
| încărcare | scheletul de pagină |
| eroare / fără drept | pagina „nu există” (404) |
| telefon | cardurile de cifre una sub alta; tabelul pe carduri, primele 10 rânduri |
| participant ținut (scor de risc 60 sau mai mult) | locul „fără loc”, fără premiu; clipurile neeligibile primesc în plus motivul „Un om verifică contul înainte ca clipurile să intre în clasament.” (EN „A person checks the account before the clips enter the ranking.”) |

### 3.4 `/consola/clipuri`: panoul organizatorului

Scop: organizatorul vede ce are de verificat, cine participă, citește vizualizările, schimbă regulile și deschide campanii noi. Pagina cere sesiune de organizator sau proprietar (poarta, modulul 01). Parametrul `c` din adresă alege campania (`/consola/clipuri?c=<id>`); fără el sau cu un id necunoscut se alege prima campanie din listă. Intrarea de meniu este „Clipuri” (EN „Clips”), în grupul „Fani și conținut”, între „Studio fani” și „Bucla”.

**Antetul paginii** (componenta de antet din modulul 03): titlul „Clipuri” (EN „Clips”); subtitlul scurt „Campaniile de clipping: clasament, clipuri de verificat, reguli și premii. Participanții și vizualizările din demo sunt inventate.” (EN „Clipping campaigns: leaderboard, clips to review, rules and prizes. Participants and views in the demo are made up.”) cu legătura „Despre această pagină” (EN „About this page”) care desfășoară nota de ajutor; în dreapta, butonul secundar „Campanie nouă” (EN „New campaign”) care sare la ancora `#nou`.

Dacă nu există nicio campanie, pagina arată doar panoul „Campanie nouă” (ca la punctul 6).

**Rândul de patru cifre** (în ordinea aceasta, fiecare cu etichetă, valoare și detaliu):

| Etichetă RO | EN | Valoare | Detaliu RO | Detaliu EN | Legătură |
|---|---|---|---|---|---|
| „De verificat” | „To review” | numărul clipurilor cu moderare `flagged` din campanie | „clipuri cu salt suspect” | „clips with a suspicious jump” | `#verificat` |
| „Participanți” | „Participants” | numărul participanților | „înscriși în campanie” | „signed up for the campaign” | `#participanti` |
| „Vizualizări” | „Views” | suma vizualizărilor eligibile ale tuturor participanților, formatată | „la clipurile eligibile” | „on eligible clips” | nu |
| „Bilete aduse” | „Tickets brought” | suma biletelor aduse de participanți | „cu codurile participanților” | „with participants' codes” | nu |

**Panoul campaniei** (id `campanie`):

1. Titlul panoului: titlul campaniei, urmat de insigna de stare: verde pentru `live` „Deschisă” (EN „Open”), neutră pentru `draft` „Ciornă” (EN „Draft”) și `ended` „Încheiată” (EN „Ended”).
2. Sub titlu: „Ultima citire: <data, ora sau „încă nu a fost nicio citire”> · <legătura „Pagina publică”>” (EN „Last reading: …”, „Public page”), spre `/campanii/<id>`.
3. În colțul panoului: butonul „Citește acum” (EN „Read now”; fantomă; în curs „Se citește…”, EN „Reading…”); după răspuns, mesajul „Am citit <n> clipuri, <n> citiri noi, <n> clipuri noi de verificat.” (EN „Read <n> clips, <n> new readings, <n> new clips to check.”) sau mesajul de eroare.
4. Dacă există mai multe campanii: bară „Campanii:” (EN „Campaigns:”; `nav` cu acest nume accesibil) cu câte o legătură pe campanie (`/consola/clipuri?c=<id>`), cea curentă marcată `aria-current=page`.
5. **„Clipuri de verificat”** (EN „Clips to review”; h3 id `verificat`) cu o insignă numerică (galbenă dacă > 0, verde la 0). Fără clipuri semnalate: „Niciun clip de verificat.” (EN „No clip to review.”) Pentru fiecare clip semnalat, un card (`data-testid` `clip-review`):
   - titlu: „<numele fanului sau „Participant”> · <Platformă> <handle>” (EN „Participant”), insigna galbenă „de verificat” (EN „to review”), iar pentru cont simulat insigna „simulat” (EN „simulated”);
   - linkul clipului (text = adresa);
   - notificare galbenă: „Vizualizările au crescut brusc, fără aprecieri sau comentarii pe măsură. Clipul nu e în clasament până decizi tu.” (EN „Views jumped with no matching likes or comments. The clip is not in the leaderboard until you decide.”);
   - casetă „Vizualizări la fiecare citire:” (EN „Views at each reading:”) cu un rând pe citire, în ordine cronologică: „<data, ora>: <v> vizualizări, <a> aprecieri, <c> comentarii” (EN „<at>: <v> views, <a> likes, <c> comments”);
   - butonul „Scoate” (EN „Remove”; `data-testid` `clip-remove`, roșu) care deschide un dialog de confirmare: titlu „Scoți clipul din clasament?” (EN „Remove the clip from the ranking?”), subtitlu titlul campaniei, corp: aceeași notificare galbenă și „Clipul lui <nume> iese definitiv din clasament. Nu se poate anula.” (EN „The clip of <name> leaves the ranking for good. This cannot be undone.”), butoane „Scoate clipul” (EN „Remove the clip”) și „Renunț” (EN „Cancel”); confirmarea trimite decizia „remove”;
   - butonul „Păstrează” (EN „Keep”) care trimite decizia „clear” imediat, fără dialog.
6. Nu există un buton „Propune momente” funcțional: textele „Propune momente” (EN „Suggest moments”) și „Urmează” (EN „Coming”) există în dicționar, dar nu apar pe ecran.

**Panoul „Participanți”** (id `participanti`; EN „Participants”): titlul cu o insignă numerică; subtitlul „Clasamentul rămâne pe vizualizări. Biletele aduse sunt cele din comenzile făcute cu codul fiecărui participant.” (EN „The leaderboard stays on views. Tickets brought are those in orders made with each participant's code.”); în colț insigna galbenă „Vizualizări simulate pentru demo” (EN „Views simulated for the demo”) dacă cel puțin un participant are cont simulat. Fără participanți: „Nimeni nu s-a înscris încă.” (EN „Nobody has signed up yet.”) Altfel tabel cu coloanele „Loc” (EN „Rank”), „Nume” (EN „Name”), „Cod” (EN „Code”), „Vizualizări” (EN „Views”), „Clipuri” (EN „Clips”), „Conturi” (EN „Accounts”), „Bilete aduse” (EN „Tickets brought”), „Premiu” (EN „Prize”). Rândurile sunt toți participanții, în ordinea de la 5.9 (nu doar Top 10). „Loc” arată numărul sau „fără loc” (EN „unranked”); numele este legătură spre pagina participantului; „Premiu” este eticheta sau gol. Pe ecran îngust tabelul poate fi derulat orizontal (lățime minimă 46 rem de la 40,06 rem în sus). 

**Panoul „Reguli și premii”** (id `reguli`; EN „Rules and prizes”): un `details` închis la început; în el formularul de reguli:

| Element | RO | EN | Detalii |
|---|---|---|---|
| Listă `status` | „Starea” | „Status” | opțiuni „Ciornă”, „Deschisă”, „Încheiată” (EN „Draft”, „Open”, „Ended”) cu valorile `draft`, `live`, `ended`; valoarea curentă preselectată |
| Dată `starts_at` | „De la” | „From” | tip dată, valoarea curentă (primele 10 caractere ale momentului), obligatoriu |
| Dată `ends_at` | „Până la” | „Until” | idem |
| Număr `min_views_per_clip` | „Vizualizări minime pe clip” | „Minimum views per clip” | minim 0, obligatoriu |
| Text `hashtags` | „Hashtaguri obligatorii, separate prin spațiu” | „Required hashtags, separated by spaces” | obligatoriu; valoarea curentă cu hashtagurile legate prin spațiu |
| Casete `platform` | „Platforme acceptate” | „Accepted platforms” | câte o casetă pe „YouTube”, „TikTok”, „Instagram” (în această ordine), bifate cele acceptate |
| Casetă `allow_fan_footage` | „Participanții pot folosi și filmările lor de la eveniment” | „Participants may also use their own footage from the event” | |
| Zonă de text `materials` | „Materialul-sursă, câte unul pe rând: titlu \| link \| interviu, scena sau altul” | „Source material, one per line: title \| link \| interviu (interview), scena (stage) or altul (other)” | 4 rânduri; valoarea curentă: un rând „<titlu> \| <link> \| <fel>” pe material |
| Grup `prizes` | „Premii pe locuri (lasă gol beneficiul ca să scoți un rând)” | „Prizes by place (leave the benefit empty to remove a row)” | un rând pe premiu existent, plus un rând gol la sfârșit (locul = ultimul loc folosit + 1); fiecare rând: număr „De la locul” (EN „From place”, `prize_from`), număr „Până la locul” (EN „Up to place”, `prize_to`), listă „Beneficiul” (EN „The benefit”, `prize_benefit`) cu opțiunea „(niciun premiu)” (EN „(no prize)”) și toate beneficiile magazinului; beneficiile-exemplu au după nume „(exemplu)” (EN „(example)”) |
| Buton | „Salvează regulile” | „Save the rules” | în curs „Se salvează…” (EN „Saving…”) |
| Stare | succes „Regulile și premiile au fost salvate. Clipurile citite au fost verificate din nou.” (EN „The rules and the prizes are saved. The clips already read were checked again.”); erorile, cu textul din 5.3 | | |

**Panoul „Campanie nouă”** (id `nou`; EN „New campaign”): `details` închis; în el:

| Element | RO | EN | Detalii |
|---|---|---|---|
| Text `title` | „Titlul campaniei” | „Campaign title” | obligatoriu |
| Text `event_name` | „Evenimentul” | „The event” | obligatoriu |
| Text `organizer` | „Organizatorul” | „The organiser” | obligatoriu |
| Text `hashtags` | „Hashtaguri obligatorii” | „Required hashtags” | obligatoriu; substituent „Eveniment2027 CueDrop” |
| Dată `starts_at` | „De la” | „From” | obligatoriu |
| Dată `ends_at` | „Până la” | „Until” | obligatoriu |
| Număr `min_views_per_clip` | „Vizualizări minime pe clip” | „Minimum views per clip” | minim 0, valoare implicită 5000, obligatoriu |
| Buton | „Deschide campania” | „Open the campaign” | în curs „Se creează…” (EN „Creating…”) |
| Notă | „Campania nouă pornește cu toate cele trei platforme și cu cele șapte premii de exemplu. Le poți schimba după.” | „A new campaign starts with all three platforms and the seven example prizes. You can change them afterwards.” | |

La succes, pagina se redirecționează la `/consola/clipuri?c=<id nou>`.

Stări ale paginii: încărcare: schelet (antetul se randează separat); eroare la o acțiune: mesaj roșu lângă buton (în limba paginii, vezi 5.2); fără drept: 403 de la poartă; telefon: panourile una sub alta, tabelul de participanți derulabil orizontal, cardurile de clip pe o coloană.

## 4. Date

Modulul scrie în cinci colecții ale magaziei: `campaigns`, `participants`, `accounts`, `clips`, `snapshots` (numele și cheile sunt în [02 Magazia de date](02-magazie-date.md), secțiunea 4; entitățile comune, în [../04-date.md](../04-date.md)). Citește, fără să le scrie, colecțiile `fans`, `coupons`, `benefits`, comenzile și biletele din magazin, și scrie în jurnalul de evenimente. Singura excepție la „fără să scrie”: la înscriere modulul creează sau actualizează un profil în `fans` și înregistrează un cupon în `coupons`.

### 4.1 Campanie (`campaigns`, cheia: id-ul campaniei)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | pentru campaniile create din consolă: `campaign:<uuid>`; campania demo are id fix | `campaign:beach-please-2027-clipuri` |
| `event_name` | text | da | numele evenimentului, tăiat de spații | „Beach, Please! 2027” |
| `organizer` | text | da | numele organizatorului; este și „actorul” evenimentelor de campanie | „Beach, Please!” |
| `title` | text | da | titlul afișat | „Beach, Please! 2027 · Clipuri” |
| `materials` | listă de materiale (4.6) | da, poate fi goală | materialul-sursă al organizatorului | trei materiale |
| `allow_fan_footage` | da/nu | da | participanții pot folosi și filmările lor de la eveniment; implicit nu | da |
| `rules` | grup, vezi mai jos | da | regulile de eligibilitate | |
| `rules.platforms` | listă de platforme (`youtube`, `tiktok`, `instagram`), fără dubluri | da, cel puțin una | platformele acceptate, în ordinea dată | toate trei |
| `rules.hashtags` | listă de texte fără „#” | da, cel puțin unul | hashtagurile obligatorii (toate, nu oricare) | `BeachPlease2027`, `ScenaDemo` |
| `rules.starts_at` | moment ISO în UTC | da | începutul ferestrei de postare (inclusiv) | `2026-11-15T00:00:00.000Z` |
| `rules.ends_at` | moment ISO în UTC | da | sfârșitul ferestrei (inclusiv) | `2027-07-06T23:59:59.999Z` |
| `rules.min_views_per_clip` | număr întreg ≥ 0 | da | pragul de vizualizări al unui clip | 5000 |
| `rules.min_age` | număr, mereu 18 | da | vârsta minimă; nu se poate schimba din interfață | 18 |
| `prizes` | listă de premii (4.6) | da, poate fi goală | premiile pe locuri, sortate după `place_from` | șapte premii |
| `status` | `draft`, `live` sau `ended` | da | starea | `live` |

### 4.2 Participant (`participants`, cheia: `<id campanie>|<id fan>`)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `campaign_id` | text | da | campania | `campaign:beach-please-2027-clipuri` |
| `fan_id` | text | da | `fan:<uuid>` pentru înscriere cu e-mail (sau `fan:demo` pentru fanul demo), `fr:<id Frontrow>` pentru înscriere din studio | `fan:demo` |
| `display_name` | text | da | numele din clasament (pentru înscrierea din studio, cel mult 40 de caractere) | „Fan demo” |
| `code` | text, litere mari și cifre | da | codul personal; este și cheia unui cupon din `coupons` cu proprietar `fan_id`; urmărește biletele, nu dă reducere | `ANDRU27` |
| `joined_at` | moment ISO | da | momentul înscrierii | `2026-11-18T09:00:00.000Z` |
| `accepts_label_rule` | mereu adevărat | da | acordul de marcare a postărilor drept conținut comercial | adevărat |

### 4.3 Cont conectat (`accounts`, cheia: `<platformă>:<id extern>`)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | `<platformă>:<external_id>`; un cont extern nu poate fi stocat de două ori | `tiktok:@raluca.clips` |
| `fan_id` | text | da | proprietarul | `fan:...` |
| `platform` | `youtube`, `tiktok`, `instagram` | da | platforma | `tiktok` |
| `handle` | text | da | cum se vede contul: `@nume` (cu literele scrise de fan) sau, pentru YouTube cu id de canal, id-ul canalului | `@raluca.clips` |
| `external_id` | text | da | `@nume` cu litere mici, sau id-ul canalului (24 de caractere, începe cu „UC”) | `@raluca.clips` |
| `provider` | `simulated` sau `youtube_api` | da | cine citește contul; `youtube_api` doar pentru YouTube când furnizorul real era activ la conectare | `simulated` |
| `verified` | da/nu | da | adevărat din start pentru conturile simulate; fals la început pentru `youtube_api` până când o citire dovedește contul | adevărat |
| `connected_at` | moment ISO | da | | `2026-11-18T09:00:00.000Z` |

### 4.4 Clip (`clips`, cheia: `<id campanie>:<platformă>:<id extern al clipului>`)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text | da | cheia de mai sus | `campaign:beach-please-2027-clipuri:tiktok:sim-tiktok-1iz9nnw-0` |
| `campaign_id` | text | da | | |
| `account_id` | text | da | contul căruia îi aparține | `tiktok:@vlad_boost` |
| `platform` | platformă | da | | `tiktok` |
| `external_id` | text | da | id-ul postării pe platformă (la clipurile inventate: `sim-<platformă>-<hash în baza 36>-<număr>`) | `sim-tiktok-1iz9nnw-0` |
| `url` | text | da | linkul clipului; la înregistrare este cel lipit de fan, după prima citire este cel raportat de platformă | `https://example.test/clip/tiktok/sim-tiktok-1iz9nnw-0` |
| `caption` | text | da | descrierea; gol până la prima citire; la YouTube este titlul, un rând nou și descrierea | „Ce s-a întâmplat pe scenă #BeachPlease2027 #ScenaDemo” |
| `published_at` | moment ISO sau gol | da | gol până la prima citire (clip înregistrat după link) | `2026-11-22T10:00:00.000Z` |
| `owner_ok` | da/nu | da | fals când platforma spune că videoclipul aparține altui cont; adevărat până la prima citire | adevărat |
| `eligibility` | grup `{ok, reasons}` | da | rezultatul regulilor: `ok` și lista motivelor (valori de mai jos) | `{ok: false, reasons: [FLAGGED]}` |
| `moderation` | `none`, `flagged`, `removed` sau `cleared` | da | starea de moderare; la creare `none` | `flagged` |
| `material_id` | text | nu | materialul campaniei din care s-a tăiat clipul, când participantul a spus asta (setat de alte module) | |

Motivele (`reasons`): `MISSING_HASHTAG`, `OUTSIDE_WINDOW`, `PLATFORM_NOT_ALLOWED`, `ACCOUNT_NOT_VERIFIED`, `BELOW_MIN_VIEWS`, `FLAGGED`, `REMOVED_BY_MODERATOR`. Un clip abia creat (fără nicio citire) are `eligibility` egal cu `{ok: false, reasons: [BELOW_MIN_VIEWS]}`.

### 4.5 Citire (`snapshots`, cheia: `<id clip>#<număr de ordine>`, doar se adaugă)

| Câmp | Tip în cuvinte | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `clip_id` | text | da | clipul citit | |
| `at` | moment ISO | da | momentul citirii (nu momentul postării) | `2026-11-26T12:00:00.000Z` |
| `view_count` | număr întreg ≥ 0 | da | vizualizări la acel moment | 86321 |
| `like_count` | număr întreg ≥ 0 | da | aprecieri | 66 |
| `comment_count` | număr întreg ≥ 0 | da | comentarii | 5 |

Numărul de ordine din cheie este numărul citirilor deja păstrate ale clipului plus unu (1, 2, 3...). O citire nu se modifică și nu se șterge niciodată (o resetare a demo-ului golește colecția odată cu restul).

### 4.6 Premiu, material și beneficii

**Premiu** (în `prizes`): `place_from` (întreg ≥ 1), `place_to` (întreg ≥ `place_from`), `benefit_id` (cheia unui beneficiu din catalog), `label` (numele beneficiului la momentul salvării, copiat).

**Material** (în `materials`): `id` (uuid generat la fiecare salvare), `title` (text, tăiat), `url` (text care începe cu „http://” sau „https://”, tăiat), `kind` (`interviu`, `scena` sau `altul`), `slot_id` (opțional: intervalul din program la care se referă materialul; când intervalul se mută, materialul se listează la noul interval; folosit de logistică, modulul [19 Logistică și program](19-logistica-program.md), și pus de faza 4 a pornirii, modulul 04).

**Beneficiile campaniei** (în `benefits`, cele șapte create de modulul de campanie, idempotent): câmpurile `id`, `name`, `kind`, `stock`, `value` (gol), `conditions` (gol), `example` (adevărat); fără `store_code`, deci aparțin magazinului implicit „bp”. Valorile exacte sunt în 4.8.

**Valori citite din alte colecții:** `fans` (profil: `id`, `email`, `display_name`, `city`, `birth_year`, `ticket_barcodes`, `risk_score`, `synthetic`; `risk_score` ≥ 60 ține fanul în afara clasamentului, vezi CMP-33); `coupons` (cod cu litere mari → proprietar); comenzile (`coupon_owner`, `order_number`) și biletele (`order_increment_id`) din magazin.

### 4.7 Ce nu stochează modulul

Nu există colecție de „clasament”: locurile, totalurile, creșterea, biletele aduse și premiile se calculează de fiecare dată din participanți, conturi, clipuri și citiri (secțiunea 5.9).

### 4.8 Datele demo exacte

Semănarea se face o singură dată, în faza 2 a pornirii (vezi [04 Start, ghid de testare și „Pornește de la zero”](04-start-reset.md), secțiunea 4.9, care dă același set; aici este setul complet cu rezultatele generatorului). Este idempotentă: dacă campania cu id-ul demo există, nu face nimic și întoarce „nu”. Toate înregistrările și evenimentele sunt sintetice.

**Campania demo:** id `campaign:beach-please-2027-clipuri`; evenimentul „Beach, Please! 2027”; organizator „Beach, Please!”; titlu „Beach, Please! 2027 · Clipuri”; `allow_fan_footage` adevărat; platforme `youtube`, `tiktok`, `instagram`; hashtaguri `BeachPlease2027`, `ScenaDemo`; fereastra 2026-11-15 până la 2027-07-06 (păstrată ca `2026-11-15T00:00:00.000Z` și `2027-07-06T23:59:59.999Z`); prag 5000; stare `live`; creată la `2026-11-15T09:00:00Z`.

**Materialele din seed** (trei; un al patrulea, „Interviu cu Trupa Nisipul Cântă (exemplu)”, este adăugat de faza 4, vezi modulul 04):

| Titlu | Link | Fel |
|---|---|---|
| „Interviu cu artistul de închidere (exemplu)” | `https://example.test/materiale/interviu-1` | `interviu` |
| „Momentul de pe scena principală (exemplu)” | `https://example.test/materiale/scena-principala` | `scena` |
| „Culise din ziua de montaj (exemplu)” | `https://example.test/materiale/montaj` | `altul` |

**Cele șapte beneficii și premiile pe locuri** (create înainte de campanie; stocul este numărul de câștigători ai premiului):

| Loc | `benefit_id` | Nume (și `label` al premiului) | `kind` | Stoc |
|---|---|---|---|---|
| 1 | `benefit:clipuri:backstage-artist` | Acces backstage și timp cu artistul preferat | `meet_artist` | 1 |
| 2 | `benefit:clipuri:backstage` | Acces backstage | `backstage` | 1 |
| 3 | `benefit:clipuri:vip-group` | Brățări VIP pentru grupul tău | `vip_wristband` | 1 |
| 4 | `benefit:clipuri:upgrade` | Upgrade de bilet | `upgrade` | 1 |
| 5 și 6 | `benefit:clipuri:fast-lane` | Fast lane | `fast_lane` | 2 |
| 7 și 8 | `benefit:clipuri:credit` | Credit pe brățară | `credit` | 2 |
| 9 și 10 | `benefit:clipuri:merch` | Merch | `merch` | 2 |

**Participanții (14), în ordinea înscrierii** (toți la `2026-11-18T09:00:00Z`, cu `accepts_label_rule` adevărat; conturile se conectează în ordinea dată; toate conturile sunt `simulated` și verificate; id-ul contului este `<platformă>:<handle cu litere mici>`):

| # | Nume | E-mail | An | Conturi | Cod |
|---|---|---|---|---|---|
| 1 | Fan demo | fan.demo@example.test | 1993 | tiktok `@andru.demo`, instagram `@andru.demo` | `ANDRU27` (cuponul fanului demo existent, păstrat) |
| 2 | Raluca Moldovan | raluca.moldovan@example.test | 1998 | tiktok `@raluca.clips`, tiktok `@raluca.scena`, tiktok `@raluca.backup`, instagram `@raluca.m` | `RALUC` + 2 cifre |
| 3 | Teodor Barbu | teodor.barbu@example.test | 1996 | tiktok `@teo.festival`, tiktok `@teo.second`, youtube `@teodorbarbu` | `TEODO` + 2 cifre |
| 4 | Alina Stanciu | alina.stanciu@example.test | 2001 | tiktok `@alina.vibes`, tiktok `@alina.archive`, instagram `@alina.stanciu` | `ALINA` + 2 cifre |
| 5 | Vlad Ionescu | vlad.ionescu@example.test | 1999 | tiktok `@vlad_boost` | `VLADI` + 2 cifre |
| 6 | Denisa Marin | denisa.marin@example.test | 2003 | instagram `@denisa.marin`, tiktok `@denisa.m` | `DENIS` + 2 cifre |
| 7 | Radu Petrescu | radu.petrescu@example.test | 1990 | youtube `@radupetrescu` | `RADUP` + 2 cifre |
| 8 | Bianca Toma | bianca.toma@example.test | 2000 | tiktok `@bianca.toma` | `BIANC` + 2 cifre |
| 9 | Cătălin Neagu | catalin.neagu@example.test | 1997 | tiktok `@catalin_notag` | `CATAL` + 2 cifre |
| 10 | Miruna Lazăr | miruna.lazar@example.test | 2002 | instagram `@miruna.lazar` | `MIRUN` + 2 cifre |
| 11 | Ștefan Dobre | stefan.dobre@example.test | 1995 | tiktok `@stefan.dobre` | `STEFA` + 2 cifre |
| 12 | Oana Cristea | oana.cristea@example.test | 1994 | instagram `@oana.cristea`, tiktok `@oana.c` | `OANAC` + 2 cifre |
| 13 | Paul Enache | paul.enache@example.test | 2004 | youtube `@paulenache` | `PAULE` + 2 cifre |
| 14 | Ioana Vasilescu | ioana.vasilescu@example.test | 1996 | tiktok `@ioana.vasilescu` | `IOANA` + 2 cifre |

Fanul demo și Ioana Vasilescu există deja (cumpărători demo); ceilalți doisprezece fani se creează la înscriere, sintetici, cu adrese pe `example.test`. Cifrele codurilor personale nu sunt fixe între porniri (vezi CMP-14); testele nu depind de ele. Trei participanți au două sau trei conturi TikTok (Raluca 3, Teodor 2, Alina 2); niciunul nu are mai mult de trei. Conturile cu `_boost` și `_notag` în nume sunt cele care fac generatorul să inventeze un salt și o etichetă lipsă (5.8).

**Citirile din seed:** trei, la `2026-11-20T12:00:00Z`, `2026-11-23T12:00:00Z` și `2026-11-26T12:00:00Z`, fiecare aplicată pe toate cele 24 de conturi, în ordinea în care au fost conectate, cu generatorul simulat și fără clipuri înregistrate de fani (5.8).

**Rezultatul exact al celor trei citiri** (generatorul din 5.8 trebuie să dea aceleași numere; sunt ancorele testelor):

- 24 de conturi, 74 de clipuri (47 TikTok, 17 Instagram, 10 YouTube), 172 de citiri: 9 clipuri au o citire, 32 au două, 33 au trei (un clip apare doar după ce a fost postat).
- Eligibilitate: 36 de clipuri eligibile; 36 cu doar `BELOW_MIN_VIEWS`; 1 cu `FLAGGED` (singurul semnalat); 1 cu `MISSING_HASHTAG` și `BELOW_MIN_VIEWS` (clipul „notag”).
- Jurnalul: `campaign.created` 1, `campaign.joined` 14, `account.connected` 24, `clip.registered` 74 (toate cu `discovered` adevărat), `clip.snapshot` 172, `clip.flagged` 1.

| Cont | Clipuri | Citiri | Clipuri eligibile | Vizualizări eligibile (ultima citire) |
|---|---|---|---|---|
| `tiktok:@andru.demo` | 2 | 4 | 2 | 39319 |
| `instagram:@andru.demo` | 2 | 5 | 0 | 0 |
| `tiktok:@raluca.clips` | 4 | 8 | 3 | 111880 |
| `tiktok:@raluca.scena` | 3 | 7 | 0 | 0 |
| `tiktok:@raluca.backup` | 2 | 4 | 0 | 0 |
| `instagram:@raluca.m` | 4 | 11 | 2 | 103207 |
| `tiktok:@teo.festival` | 4 | 8 | 0 | 0 |
| `tiktok:@teo.second` | 2 | 5 | 2 | 25580 |
| `youtube:@teodorbarbu` | 2 | 5 | 1 | 8971 |
| `tiktok:@alina.vibes` | 4 | 10 | 4 | 62235 |
| `tiktok:@alina.archive` | 4 | 10 | 3 | 122971 |
| `instagram:@alina.stanciu` | 2 | 6 | 2 | 59230 |
| `tiktok:@vlad_boost` | 4 | 8 | 1 | 8171 |
| `instagram:@denisa.marin` | 3 | 7 | 2 | 35445 |
| `tiktok:@denisa.m` | 3 | 6 | 1 | 30083 |
| `youtube:@radupetrescu` | 4 | 9 | 2 | 48439 |
| `tiktok:@bianca.toma` | 4 | 10 | 3 | 113472 |
| `tiktok:@catalin_notag` | 4 | 10 | 0 | 0 |
| `instagram:@miruna.lazar` | 3 | 8 | 1 | 18211 |
| `tiktok:@stefan.dobre` | 2 | 4 | 2 | 74664 |
| `instagram:@oana.cristea` | 3 | 5 | 2 | 53130 |
| `tiktok:@oana.c` | 2 | 4 | 1 | 6432 |
| `youtube:@paulenache` | 4 | 10 | 1 | 30789 |
| `tiktok:@ioana.vasilescu` | 3 | 8 | 1 | 61506 |

**Clasamentul după cele trei citiri** (ordine și valori exacte; `now` între 2026-11-26T12:00Z și orice moment ulterior, același rezultat; creșterea este câștigul ultimei citiri față de cea dinainte, adunat pe clipurile eligibile cu cel puțin două citiri):

| Loc | Participant | Vizualizări eligibile | Clipuri | Conturi | Creștere | Bilete aduse | Premiu |
|---|---|---|---|---|---|---|---|
| 1 | Alina Stanciu | 244436 | 9 | 3 | 40044 | 0 | Acces backstage și timp cu artistul preferat |
| 2 | Raluca Moldovan | 215087 | 5 | 4 | 23231 | 0 | Acces backstage |
| 3 | Bianca Toma | 113472 | 3 | 1 | 55666 | 0 | Brățări VIP pentru grupul tău |
| 4 | Ștefan Dobre | 74664 | 2 | 1 | 3892 | 0 | Upgrade de bilet |
| 5 | Denisa Marin | 65528 | 3 | 2 | 4570 | 0 | Fast lane |
| 6 | Ioana Vasilescu | 61506 | 1 | 1 | 4548 | 0 | Fast lane |
| 7 | Oana Cristea | 59562 | 3 | 2 | 56172 | 0 | Credit pe brățară |
| 8 | Radu Petrescu | 48439 | 2 | 1 | 25879 | 0 | Credit pe brățară |
| 9 | Fan demo | 39319 | 2 | 2 | 18170 | 4 | Merch |
| 10 | Teodor Barbu | 34551 | 3 | 3 | 8510 | 0 | Merch |
| 11 | Paul Enache | 30789 | 1 | 1 | 3374 | 0 | (fără premiu) |
| 12 | Miruna Lazăr | 18211 | 1 | 1 | 17230 | 0 | (fără premiu) |
| 13 | Vlad Ionescu | 8171 | 1 | 1 | 0 | 0 | (fără premiu) |
| fără loc | Cătălin Neagu | 0 | 0 | 1 | 0 | 0 | (fără premiu) |

Fan demo are 4 bilete aduse pentru că comanda demo `SCN-000002` (4 bilete) a fost plasată cu cuponul `ANDRU27`. Alina Stanciu are 9 clipuri eligibile pe trei conturi; Oana Cristea (loc 7) are cea mai mare creștere, 56172, pentru că două dintre clipurile ei eligibile au fost postate pe 23 noiembrie.

**Clipul semnalat (singurul):** contul `tiktok:@vlad_boost` (participant Vlad Ionescu), clipul cu `external_id` `sim-tiktok-1iz9nnw-0` (id complet `campaign:beach-please-2027-clipuri:tiktok:sim-tiktok-1iz9nnw-0`), `url` `https://example.test/clip/tiktok/sim-tiktok-1iz9nnw-0`, descriere „Ce s-a întâmplat pe scenă #BeachPlease2027 #ScenaDemo”, postat la `2026-11-22T10:00:00.000Z`, `owner_ok` adevărat, `moderation` egal cu `flagged`, `eligibility` egal cu `{ok: false, reasons: [FLAGGED]}`. Are două citiri (nu există citire la 20 noiembrie, clipul nu era încă postat):

| Citire | Moment | Vizualizări | Aprecieri | Comentarii |
|---|---|---|---|---|
| 1 | `2026-11-23T12:00:00.000Z` | 641 | 32 | 2 |
| 2 | `2026-11-26T12:00:00.000Z` | 86321 | 66 | 5 |

Saltul: 86321 este mai mult de trei ori 641, câștigul 85680 este cel puțin 3000, iar creșterea de aprecieri și comentarii (34 plus 3, adică 37) este sub 0,2% din câștig (171,36), deci clipul se semnalează la a treia rulare (26 noiembrie), cu evenimentul `clip.flagged` cu `view_count` 86321. Cifra din clasament a lui Vlad (8171) nu include acest clip. Dacă un om ar apăsa „Păstrează”, clipul ar deveni eligibil (nu mai are alt motiv) și Vlad ar urca la 94492 de vizualizări eligibile (8171 plus 86321).

**Clipul fără etichetă:** contul `tiktok:@catalin_notag`, primul clip al contului (`sim-tiktok-s990yh-0`), postat la `2026-11-22T18:00:00.000Z`, descriere cu doar `#BeachPlease2027`; 370 de vizualizări la 23 noiembrie și 984 la 26: motivele `MISSING_HASHTAG` și `BELOW_MIN_VIEWS`.

**Legături din alte teste de integrare** (de păstrat): Miruna Lazăr are în demo 18211 vizualizări eligibile, locul 12 și 0 bilete aduse, și un clip sub prag pe care testele îl ridică la 20000 sau îl duc la 400000; Ioana Vasilescu are locul 6, iar când un om o ține (scor de risc ≥ 60) ea nu mai are loc și cei de sub ea urcă o poziție (Oana Cristea devine a șasea).

### 4.9 Forma înregistrărilor scrise

Fiecare intrare are `type`, `actor`, `subject`, `data`, `synthetic` (mereu adevărat) și momentul scrierii (forma generală a jurnalului: modulul 02).

| `type` | `actor` | `subject` | `data` | Când |
|---|---|---|---|---|
| `campaign.created` | numele organizatorului | id-ul campaniei | `{title, status}` | la crearea campaniei |
| `campaign.rules_updated` | numele organizatorului campaniei | id-ul campaniei | `{fields: [numele câmpurilor din cerere]}` | la fiecare salvare reușită a regulilor |
| `campaign.joined` | id-ul fanului | id-ul campaniei | `{code}` | la prima înscriere a unui fan (nu se repetă) |
| `account.connected` | id-ul fanului | id-ul campaniei | `{account: <id cont>, provider}` | la conectarea unui cont nou (nu se repetă la reconectare) |
| `clip.registered` | id-ul fanului | id-ul clipului | `{platform, account}`; la clipurile găsite de o citire se adaugă `discovered: adevărat` | la înregistrarea unui clip sau la descoperirea lui |
| `clip.snapshot` | nul | id-ul clipului | `{view_count, like_count, comment_count}` | câte unul pe clip citit, la fiecare citire |
| `clip.flagged` | nul | id-ul clipului | `{view_count}` (ultima citire) | când un clip cu moderare `none` devine suspect |
| `clip.reviewed` | cel care decide (implicit `organizator:demo`) | id-ul clipului | `{decision}` (`clear` sau `remove`) | la decizia unui om |
| `campaign.sync_failed` | nul | id-ul campaniei | `{account: <id cont>, error: <text>}` | când un cont nu poate fi citit |

Notificările derivate din jurnal (modulul 02, lista tipurilor): `clip.snapshot` și `clip.reviewed` sunt „liniștite” (fără notificare); `clip.flagged` produce notificarea „Clip trimis la verificare” cu textul „Vizualizările au crescut brusc, fără aprecieri sau comentarii pe măsură.”, cu legătură spre `/consola/clipuri`.

**Semnalul din „Ce arde azi”** ([09](09-consola-semnale-creier.md)): pentru fiecare campanie cu cel puțin un clip semnalat, un semnal cu id `clipuri:moderare:<id campanie>`, sursa `clipuri`, gravitate 2, titlul „<n> clip așteaptă moderarea” sau „<n> clipuri așteaptă moderarea” (singular pentru n egal cu 1), detaliul „Campania „<titlul>”: clipurile marcate nu intră în clasament până nu le verifică un om.” (EN „<n> clip is waiting for moderation” / „<n> clips are waiting for moderation”; „The campaign "<title>": flagged clips do not enter the ranking until a person checks them.”), fără termen, legătură `/consola/clipuri?c=<id campanie codificat>`. Dispare când nu mai rămâne niciun clip semnalat.

**Operațiile GraphQL** (nume și roluri: modulul 02, secțiunea cu operații): interogările `scena_campaigns`, `scena_campaign` (câmpurile campaniei plus `participant_count`, `last_read_at`, `uses_simulated`), `scena_leaderboard` (cu `limit`, implicit 10), `scena_participant`; mutațiile `scena_createCampaign`, `scena_updateCampaignRules`, `scena_joinCampaign`, `scena_connectAccount`, `scena_registerClip`, `scena_syncCampaign`, `scena_reviewClip`. Mutațiile întorc `user_errors` cu `code` și `message`, nu aruncă erori pentru date greșite.

## 5. Reguli

### 5.1 Reguli numerotate

**CMP-01.** **Câmpurile obligatorii ale unei campanii.** La creare, `title`, `event_name` și `organizer` trebuie să fie nevide după tăierea spațiilor. Mesajele: `TITLE_REQUIRED` „Campania are nevoie de un titlu.”, `EVENT_REQUIRED` „Campania are nevoie de numele evenimentului.”, `ORGANIZER_REQUIRED` „Campania are nevoie de numele organizatorului.” Toate erorile unei cereri se adună și se întorc împreună, în ordinea: titlu, eveniment, organizator, reguli (platforme, hashtaguri, perioadă, prag), premii, materiale. Dacă există cel puțin o eroare nu se creează nimic. Valorile păstrate sunt cele tăiate de spații.

**CMP-02.** **Platformele.** Lista primită se curăță de dubluri (păstrând prima apariție) și de valori în afara `youtube`, `tiktok`, `instagram`. Dacă rămâne goală: `PLATFORMS_REQUIRED` „Alege cel puțin o platformă: YouTube, TikTok sau Instagram.”

**CMP-03.** **Hashtagurile.** Fiecare valoare se taie de spații, i se scot toate „#” de la început, și se păstrează doar dacă este formată numai din litere (orice alfabet), cifre și liniuță jos. Dublurile se elimină fără să țină cont de litere mari și mici, păstrând scrierea primei apariții. Dacă nu rămâne niciunul: `HASHTAGS_REQUIRED` „Campania are nevoie de cel puțin un hashtag obligatoriu.” Consola desparte textul introdus la spațiu, virgulă sau rând nou.

**CMP-04.** **Perioada.** `starts_at` și `ends_at` pot fi o dată simplă de forma an-lună-zi (atunci `starts_at` devine începutul acelei zile în UTC, adică ora 00:00:00.000, iar `ends_at` sfârșitul zilei, 23:59:59.999) sau un moment complet, care se păstrează ca moment ISO în UTC. Un text care nu este o dată validă sau o perioadă în care începutul nu este strict înaintea sfârșitului dă `BAD_PERIOD` „Perioada nu e validă: data de început trebuie să fie înaintea celei de sfârșit.” O perioadă de o singură zi este validă (de la 00:00 la 23:59).

**CMP-05.** **Pragul de vizualizări.** `min_views_per_clip` trebuie să fie un număr întreg, zero sau mai mare; altfel `BAD_MIN_VIEWS` „Pragul de views trebuie să fie un număr întreg, zero sau mai mare.” `min_age` este mereu 18 și nu poate fi schimbat.

**CMP-06.** **Premiile pe locuri.** Fiecare premiu are `place_from`, `place_to` și `benefit_id`. Verificări, în ordine pe fiecare premiu: beneficiul trebuie să existe în catalog (`BENEFIT_NOT_FOUND` „Beneficiul <id> nu există în catalog.”); locurile trebuie să fie numere întregi, `place_from` ≥ 1 și `place_to` ≥ `place_from` (`BAD_PRIZE_PLACES` „Locurile unui premiu trebuie să fie numere întregi, de la 1 în sus, în ordine.”; premiul acesta nu mai intră în verificarea suprapunerii); niciun loc nu poate apărea în două premii (`PRIZE_OVERLAP` „Locul <i> are două premii.”, câte o eroare pentru fiecare loc suprapus). Golurile între premii sunt permise, același beneficiu poate apărea în mai multe premii. Premiile valide se păstrează sortate după `place_from`, cu `label` egal cu numele beneficiului la momentul salvării.

**CMP-07.** **Premiile implicite ale unei campanii noi din consolă.** Cele șapte beneficii ale campaniei, în ordinea din 4.8, primesc locurile consecutive de la 1, fiecare cu atâtea locuri cât are câștigători: locul 1, 2, 3, 4, apoi 5 și 6, 7 și 8, 9 și 10. Campania nouă pornește cu toate cele trei platforme, starea `live`, fără materiale și cu `allow_fan_footage` nebifat.

**CMP-08.** **Materialele.** Un material trebuie să aibă titlu nevid după tăiere, un link care după tăiere începe cu „http://” sau „https://” (fără să conteze literele mari) și un fel dintre `interviu`, `scena`, `altul`; altfel `BAD_MATERIAL` „Un material are nevoie de titlu, de un link care începe cu http și de un tip: interviu, scena sau altul.” (o eroare pe material greșit). La fiecare salvare materialul primește un id nou (uuid); `slot_id` se păstrează doar dacă este dat în cerere. În consolă materialele se scriu câte unul pe rând ca „titlu | link | fel”: părțile se taie de spații, rândurile goale se ignoră, iar un fel lipsă sau necunoscut devine `altul`.

**CMP-09.** **Starea campaniei.** La creare, starea implicită este `live`; din consolă se creează mereu `live`, iar GraphQL acceptă doar `draft` sau `live` (orice altceva dă `live`). La modificare, starea poate fi oricare dintre `draft`, `live`, `ended` (`BAD_STATUS` „Starea campaniei trebuie să fie draft, live sau ended.” pentru altceva), în orice sens. Efecte: `ended` oprește înscrierea (`CAMPAIGN_ENDED` „Campania s-a încheiat.”), ascunde butonul „Participă” și scoate campania din citirea programată; `draft` permite înscrierea, dar scoate campania din citirea programată (doar `live` se citește); butonul „Citește acum” citește campania în orice stare.

**CMP-10.** **Modificarea regulilor.** Câmpurile lipsă din cerere rămân neschimbate; regulile se validează ca întreg, pe valorile îmbinate (CMP-02 până la CMP-06 și CMP-08). Dacă apare orice eroare, nu se schimbă nimic. La succes se salvează campania, se recalculează eligibilitatea tuturor clipurilor ei (CMP-24) și se scrie `campaign.rules_updated`. Un id necunoscut dă `CAMPAIGN_NOT_FOUND` „Campania <id> nu există.”

**CMP-11.** **Vârsta.** `birth_year` trebuie să fie număr întreg între 1900 și anul curent UTC, inclusiv (`BAD_BIRTH_YEAR` „Anul nașterii nu e valid.”). Vârsta se calculează numai din ani: anul curent UTC minus anul nașterii; dacă este sub 18: `UNDERAGE` „Poți participa de la 18 ani.” (numărul vine din regula campaniei). În 2026 un an al nașterii 2008 este acceptat, 2009 este refuzat.

**CMP-12.** **Acordul de marcare.** `accepts_label_rule` trebuie să fie exact adevărat (nu orice valoare trimisă): altfel `LABEL_RULE_REQUIRED` „Trebuie să accepți că marchezi postările drept conținut comercial, pentru că există premii.” Caseta bifată din formular trimite „on”, care se citește ca adevărat.

**CMP-13.** **Înscrierea cu e-mail: ordinea verificărilor.** (1) campania există, altfel `CAMPAIGN_NOT_FOUND`; (2) campania nu este `ended`, altfel `CAMPAIGN_ENDED`; (3) se adună, în ordine: `BAD_EMAIL` „Adresa de e-mail nu e validă.” (după tăiere: fără spații, un singur „@” cu text înainte, iar după el text, un punct și iar text), `NAME_REQUIRED` „Spune-ne cum să te numim în clasament.” (nume nevid după tăiere), apoi erorile de vârstă și de acord (CMP-11, CMP-12). Dacă (3) are erori, nu se scrie nimic (niciun fan, niciun cod). Altfel profilul fanului se caută după e-mail (tăiat, cu litere mici): dacă există, `display_name` (tăiat) și `birth_year` se suprascriu în profil, iar id-ul și e-mailul rămân; dacă nu, se creează `fan:<uuid>` cu `city` gol, `ticket_barcodes` goală, `risk_score` 0, `synthetic` adevărat. Apoi se creează participantul (CMP-15).

**CMP-14.** **Codul personal.** Dacă fanul deține deja un cupon (primul în ordinea înregistrării), acela este codul (se re-înregistrează cu același proprietar). Altfel se generează: (a) literele: numele afișat fără diacritice (descompunere și eliminarea semnelor combinate), cu litere mari, păstrând doar A până la Z, primele cinci, completate la dreapta cu „X” până la cel puțin trei; (b) un număr de pornire: pornind de la 7, pentru fiecare caracter al id-ului fanului, `n = (n × 31 + codul caracterului)` modulo 2 la puterea 32; (c) se încearcă până la 1000 de coduri: litere urmate de două cifre (numărul de pornire modulo 100, completat cu zero la stânga); dacă un cupon cu acel cod există deja, numărul de pornire crește cu 7 plus numărul încercării (de la 0) și se reîncearcă; primul cod liber se ia; (d) dacă toate cele 1000 de încercări eșuează, codul este literele urmate de primele șase cifre dintr-un identificator aleatoriu. Rezultatul are forma „ANA27” și se înregistrează în `coupons` (cu litere mari) cu proprietarul fanului. Codul nu are definiție de valoare: urmărește vânzările, nu scade nimic.

**CMP-15.** **Participantul.** Cheia este `<id campanie>|<id fan>`. Dacă participantul există deja, înscrierea îl întoarce neschimbat (aceeași înregistrare, același cod, fără eveniment nou). Altfel se scrie participantul cu `joined_at` egal cu momentul cererii și evenimentul `campaign.joined`. O a doua înscriere cu același e-mail dar alt nume schimbă numele din profilul fanului, nu pe cel din participant.

**CMP-16.** **Înscrierea din studio (cont Frontrow).** Id-ul fanului Frontrow trebuie să aibă forma „f-” urmată de 1 până la 9 cifre (`BAD_FAN` „Intră mai întâi în Frontrow.”). Se aplică aceleași verificări de campanie (CMP-13 pașii 1 și 2), apoi se adună `NAME_REQUIRED` și erorile de vârstă și de acord. Nu se cere e-mail și nu se creează profil de fan: participantul are `fan_id` egal cu `fr:<id>`, `display_name` tăiat și limitat la 40 de caractere, iar codul se generează ca la CMP-14 (cuponul are proprietarul `fr:<id>`). O a doua înscriere întoarce același participant, cu numele lui inițial.

**CMP-17.** **Conectarea unui cont: ordinea verificărilor.** (1) campania există; (2) platforma este una dintre cele trei (`BAD_PLATFORM` „Platforma trebuie să fie YouTube, TikTok sau Instagram.”); (3) fanul este participant al campaniei (`NOT_PARTICIPANT` „Înscrie-te mai întâi în campanie.”); (4) textul contului se interpretează (CMP-18); (5) dacă contul există deja: la alt fan `ACCOUNT_TAKEN` „Contul acesta e deja conectat de altcineva.”, la același fan se întoarce contul existent, fără eveniment nou. Un cont poate fi conectat și pentru o platformă pe care campania nu o acceptă (clipurile lui vor primi `PLATFORM_NOT_ALLOWED`).

**CMP-18.** **Interpretarea numelui de cont.** Textul se taie de spații; gol dă `BAD_ACCOUNT` „Scrie numele contului sau lipește linkul lui.” Dacă începe cu „http://” sau „https://” este un link: un link care nu se poate citi dă „Linkul nu e valid.”; gazda (fără „www.” sau „m.” de la început) trebuie să fie `youtube.com`, `tiktok.com` sau `instagram.com`, după platforma aleasă, altfel „Linkul nu e de pe <gazda cerută>.”; numele se ia din primul segment al căii, iar pentru YouTube, dacă primul segment este „channel”, din al doilea. Apoi se scoate un „@” de la început. La YouTube, un text de forma id de canal (literele „UC” urmate de exact 22 de caractere din litere, cifre, liniuță și liniuță jos) devine contul cu `handle` și `external_id` egale cu id-ul canalului. La YouTube, când furnizorul real este activ, orice altceva dă „Pentru YouTube lipește linkul canalului, de forma youtube.com/channel/UC…, ca să putem verifica contul.” În rest numele trebuie să aibă 2 până la 40 de caractere din litere latine, cifre, punct, liniuță jos și liniuță, altfel „Numele contului nu e valid.” (toate cu cod `BAD_ACCOUNT`); `handle` devine „@” plus numele așa cum a fost scris, iar `external_id` este „@” plus numele cu litere mici. Id-ul contului este `<platformă>:<external_id>`; deci „@Ana.Pop” și „https://www.tiktok.com/@ana.pop” sunt același cont.

**CMP-19.** **Furnizorul și verificarea contului la conectare.** Un cont YouTube conectat cât furnizorul real este activ (cheie setată) are `provider` egal cu `youtube_api` și `verified` fals; orice alt cont are `provider` egal cu `simulated` și `verified` adevărat. Un cont `youtube_api` devine verificat la prima citire care întoarce un videoclip al acelui canal (`owner_external_id` egal cu `external_id` al contului) a cărui descriere conține codul personal al participantului (fără să conteze literele mari și mici); odată verificat, rămâne verificat.

**CMP-20.** **Înregistrarea unui clip după link: ordinea verificărilor.** (1) campania există; (2) contul există (`ACCOUNT_NOT_FOUND` „Contul nu există. Conectează-l mai întâi.”); (3) proprietarul contului este participant al campaniei (`NOT_PARTICIPANT`); (4) linkul se recunoaște (`BAD_URL` „Linkul nu pare să fie al unui clip de pe YouTube, TikTok sau Instagram.”); (5) platforma linkului este cea a contului (`PLATFORM_MISMATCH` „Clipul e de pe altă platformă decât contul ales.”); (6) nu există deja în campanie un clip cu aceeași platformă și același id extern, al oricărui participant (`DUPLICATE_CLIP` „Clipul acesta e deja înregistrat.”). La succes se creează clipul cu valorile inițiale din 4.4 (adresa tăiată de spații) și se scrie `clip.registered`. Serverul nu verifică dacă contul ales aparține sesiunii care cere.

**CMP-21.** **Recunoașterea linkurilor de clip.** Se acceptă doar „http://” și „https://”; gazda se ia fără „www.” sau „m.” de la început. Forme recunoscute: YouTube prin `youtu.be/<id>` (primul segment), `youtube.com/watch?v=<id>`, `youtube.com/shorts/<id>`, `youtube.com/live/<id>`, unde id-ul are exact 11 caractere din litere, cifre, liniuță și liniuță jos; TikTok prin `tiktok.com/@<cont>/video/<id>` cu id de 6 până la 25 de cifre (primul segment trebuie să înceapă cu „@”); Instagram prin `instagram.com/reel/<id>`, `instagram.com/p/<id>` sau `instagram.com/tv/<id>`, cu id de cel puțin 5 caractere din litere, cifre, liniuță și liniuță jos. Parametrii de interogare și segmentele în plus se ignoră. Orice altceva (alte gazde, `vm.tiktok.com`, un profil fără video, un id de YouTube prea scurt, o gazdă lipită într-un parametru, texte care nu sunt linkuri, `javascript:`) dă „nu e un clip” și deci `BAD_URL`.

**CMP-22.** **Eligibilitatea unui clip.** Se calculează din regulile campaniei, clip, contul lui și citirile lui (în ordine cronologică; „ultima citire” este cea mai recentă). Motivele se adaugă în această ordine: dacă există cel puțin o citire: (a) `PLATFORM_NOT_ALLOWED` când platforma clipului nu e în lista campaniei; (b) `MISSING_HASHTAG` când nu sunt prezente toate hashtagurile obligatorii (CMP-23); (c) `OUTSIDE_WINDOW` când `published_at` lipsește sau nu e între `starts_at` și `ends_at`, ambele inclusiv; (d) `ACCOUNT_NOT_VERIFIED` când contul lipsește, nu e verificat sau `owner_ok` e fals; apoi, indiferent de citiri: (e) `BELOW_MIN_VIEWS` când clipul nu are nicio citire sau ultima citire are mai puține vizualizări decât pragul (exact pragul trece; un clip necitit primește motivul chiar și cu prag 0); (f) `FLAGGED` când moderarea este `flagged`; (g) `REMOVED_BY_MODERATOR` când este `removed`. Moderarea `none` sau `cleared` nu adaugă nimic. Clipul este eligibil (`ok` adevărat) numai dacă lista rămâne goală. Un clip necitit are deci doar `BELOW_MIN_VIEWS` (plus motivele de moderare), pentru că descrierea și data lui nu se știu încă.

**CMP-23.** **Potrivirea hashtagului.** Un hashtag obligatoriu este prezent în descriere când apare ca cuvânt întreg, fără să conteze literele mari și mici (orice alfabet), cu sau fără „#” în față, cu condiția ca nici caracterul de dinainte, nici cel de după să nu fie literă, cifră sau liniuță jos. Prezente: „#beachplease2027 #SCENADEMO”, „beachplease2027 scenademo super”, „Salut! #BeachPlease2027, #ScenaDemo.” Absente: `#BeachPlease20271` pentru `BeachPlease2027`, o descriere goală, o descriere cu doar unul din cele două. Toate hashtagurile obligatorii trebuie să fie prezente.

**CMP-24.** **Recalcularea.** Eligibilitatea tuturor clipurilor unei campanii se recalculează după fiecare lot de citiri, după fiecare salvare reușită a regulilor; pentru un singur clip, după decizia unui om. Valoarea se rescrie doar dacă s-a schimbat. Clasamentul nu stochează nimic: citește eligibilitatea păstrată.

**CMP-25.** **Saltul suspect.** Citirile unui clip se sortează după moment și se compară câte două consecutive: citirea nouă are strict mai mult de trei ori vizualizările celei vechi, câștigul de vizualizări este cel puțin 3000, iar creșterea aprecierilor plus creșterea comentariilor este strict sub 0,2% din câștigul de vizualizări. Dacă măcar o pereche îndeplinește toate trei condițiile, clipul este suspect. Exact trei ori nu este „mai mult de trei ori” (de la 2000 la 6000 nu; de la 2000 la 6001 da). Cu mai puțin de două citiri, niciodată. Exemple: de la 1000 de vizualizări, 50 de aprecieri și 5 comentarii la 90000, 52 și 5: suspect; de la 1000 la 11000 cu 20 de aprecieri: nesuspect (20 este 0,2% din 10000), cu 19: suspect.

**CMP-26.** **Semnalarea.** După fiecare lot de citiri, orice clip al campaniei cu moderarea `none` și istoric suspect trece în `flagged`, se scrie `clip.flagged` și se numără în câmpul `flagged` al rezultatului. Clipurile `flagged`, `cleared` sau `removed` nu se mai ating: un clip „păstrat” de un om nu se semnalează a doua oară nici dacă urmează un nou salt.

**CMP-27.** **Decizia unui om.** `clear` se poate aplica doar unui clip `flagged` (altfel `NOT_FLAGGED` „Clipul nu e semnalat, nu e nimic de păstrat.”) și îl face `cleared`; `remove` se poate aplica oricărui clip și îl face `removed`, definitiv (un clip scos nu mai poate fi păstrat). Un clip necunoscut dă `CLIP_NOT_FOUND` „Clipul nu există.”; o decizie altfel decât `clear` sau `remove` dă `BAD_DECISION` „Decizia trebuie să fie „clear” sau „remove”.” Eligibilitatea clipului se recalculează pe loc și se scrie `clip.reviewed` cu cel care a decis (implicit `organizator:demo`). După `clear` clipul este eligibil dacă nu are alt motiv.

**CMP-28.** **Citirile doar se adaugă.** Fiecare clip citit primește o citire nouă la fiecare lot, cu cheia `<id clip>#<număr de ordine>`; citirile vechi nu se modifică. Două citiri la același moment sunt două citiri. Un clip descoperit (neînregistrat de fan) se creează la prima citire.

**CMP-29.** **Furnizorii disponibili și alegerea lor.** Există mereu câte un furnizor simulat pentru fiecare platformă. Furnizorul real YouTube există doar când variabila de mediu `YOUTUBE_API_KEY` este nevidă după tăiere. Pentru fiecare cont al fiecărui participant se alege furnizorul cu aceeași platformă și același fel ca `provider` al contului. Dacă nu există (de exemplu cheia a fost scoasă după conectare) se scrie `campaign.sync_failed` cu „Niciun furnizor pentru <platformă> (<fel>).” și citirea continuă cu celelalte conturi. Dacă furnizorul aruncă o eroare pentru un cont, mesajul ei se scrie în `campaign.sync_failed` și celelalte conturi se citesc mai departe; rezultatul rămâne de succes.

**CMP-30.** **Totalul unui participant.** Se adună, pentru clipurile eligibile ale conturilor lui, vizualizările din ultima citire de la momentul `now` sau dinainte. Eligibilitatea se ia așa cum e păstrată (calculată din toate citirile), nu recalculată la `now`.

**CMP-31.** **Ordinea și locurile.** Participanții se sortează după total descrescător; la total egal, cel care a atins primul acel total; la egalitate și aici, după nume, cu ordinea alfabetică românească. Locurile se dau de la 1, consecutiv, doar celor cu total mai mare ca zero și neținuți (CMP-33). Ceilalți au locul „gol” (afișat „fără loc”). Participanții fără loc rămân în lista consolei, în poziția dată de sortare. Clasamentul public este lista celor cu loc, tăiată la limită (implicit 10).

**CMP-32.** **Momentul atingerii unui total.** Din citirile clipurilor eligibile ale participantului (cele de la `now` sau dinainte) se adună toate momentele distincte, în ordine; pentru fiecare moment se calculează suma ultimelor citiri ale fiecărui clip de până atunci; primul moment în care suma este cel puțin egală cu totalul final este momentul atingerii. Fără total, valoarea este goală (se sortează înaintea oricărui moment).

**CMP-33.** **Participant ținut.** Un participant al cărui fan are `risk_score` de cel puțin 60 are locul gol și niciun premiu. Rămâne în lista consolei. Când un om scoate fanul din risc (scorul devine 0, modulul 23), locul revine. Participanții din studio (`fr:...`) nu au profil și nu sunt niciodată ținuți.

**CMP-34.** **Premiul unui loc.** Premiul este cel cu `place_from` ≤ loc ≤ `place_to`, primul în ordinea locurilor; locurile fără premiu (de exemplu 11) nu au premiu.

**CMP-35.** **Biletele aduse.** Se numără biletele din comenzile al căror `coupon_owner` este id-ul fanului participantului (nu codul textual al cuponului, ci proprietarul lui): mulțimea numerelor de comandă, apoi biletele al căror `order_increment_id` este în mulțime. O comandă fără cupon nu contează pentru nimeni. Fără comenzi, 0. Biletele aduse nu influențează locul.

**CMP-36.** **Creșterea de la ultima citire.** Pentru fiecare clip eligibil cu cel puțin două citiri (de la `now` sau dinainte), diferența dintre ultima și penultima; suma pe participant. Un clip cu o singură citire adaugă 0. Afișată „+<n>” când este pozitivă, altfel „0”.

**CMP-37.** **Momentul de referință.** Paginile și consola folosesc ceasul real al serverului pentru `now`; doar citirile cu `at` mai mic sau egal cu `now` contează la total și la creștere. Testele pot da un `now` anume. Pagina participantului și textele clipurilor folosesc întotdeauna toate citirile (fără limită de moment).

**CMP-38.** **Pagina participantului: clipurile.** Pentru fiecare clip al conturilor lui: vizualizări, aprecieri și comentarii din ultima citire (0 fără citiri), creșterea (ultima minus penultima, 0 cu mai puțin de două citiri), `eligible`, motivele ca propoziții în română (CMP-39), `moderation`, `held`, `unread` (nicio citire) și `simulated` (contul are `provider` simulat); sortate după vizualizări descrescător, apoi după id. Pagina are locul participantului calculat fără limită de moment (deci și locul 12 sau 13 apare, nu doar Top 10). Un participant ținut are în plus, pe fiecare clip, propoziția de la CMP-39 pentru participant ținut.

**CMP-39.** **Textele motivelor** (în română; în engleză se traduc cele cunoscute):

| Motiv | Text RO | Text EN |
|---|---|---|
| `MISSING_HASHTAG` | „Lipsește un hashtag obligatoriu. Campania cere #<tag1> și #<tag2>.” | „A required hashtag is missing. The campaign asks for #<tag1> and #<tag2>.” |
| `OUTSIDE_WINDOW` | „Clipul nu e postat în perioada campaniei.” | „The clip was not posted during the campaign.” |
| `PLATFORM_NOT_ALLOWED` | „Platforma aceasta nu e acceptată în campanie.” | „This platform is not accepted in the campaign.” |
| `ACCOUNT_NOT_VERIFIED` | „Contul nu e verificat. Pune codul tău personal în descrierea unui clip de pe cont.” | „The account is not verified. Put your personal code in the description of a clip on the account.” |
| `BELOW_MIN_VIEWS`, clip citit | „Sub pragul de <n> de views.” (n cu punct de mii, ca „5.000”) | „Below the threshold of <n> views.” (n cu virgulă, „5,000”) |
| `BELOW_MIN_VIEWS`, clip necitit | „Încă nu a fost citit.” | „It has not been read yet.” |
| `FLAGGED` | „Un om verifică acest clip înainte să intre în clasament.” | „A person checks this clip before it enters the ranking.” |
| `REMOVED_BY_MODERATOR` | „Clipul a fost scos de un moderator.” | „The clip was removed by a moderator.” |
| participant ținut | „Un om verifică contul înainte ca clipurile să intre în clasament.” | „A person checks the account before the clips enter the ranking.” |

Numărul din „Sub pragul de ...” se scrie cu punct ca separator de mii (12000 devine „12.000”), indiferent de limbă, în textul din română.

**CMP-40.** **Formatarea.** Numerele din interfață se formatează după limbă: „5.000” în română, „5,000” în engleză. Datele fără oră sunt în fus UTC pe paginile publice („15 noiembrie 2026”, EN „15 November 2026”); momentul ultimei citiri este în fusul București („26 noiembrie 2026, 14:00”).

**CMP-41.** **Citirea programată.** `GET /api/cron/clipuri` citește o dată fiecare campanie cu starea `live`, cu ceasul real; nimic din aplicație nu o cheamă singur; frecvența o alege cine configurează planificatorul (în proiectul de referință nu este fixată nicio programare pentru această rută). Detalii în 5.12.

**CMP-42.** **Date inventate, etichetate.** Orice ecran care arată un clasament sau vizualizări ale unor conturi simulate trebuie să spună că sunt simulate: „Views simulate pentru demo” pe paginile publice, „Vizualizări simulate pentru demo” în consolă, „views simulate” lângă cont, „simulat” lângă clip. Participanții, e-mailurile (`example.test`), clipurile și cifrele din demo sunt inventate; toate intrările de jurnal ale modulului au `synthetic` adevărat.

**CMP-43.** **Limba mesajelor.** Textele fixe ale paginilor, motivele clipurilor și erorile din consolă (creare și salvare reguli, citire) există în română și engleză. Mesajele de eroare și de succes ale celor trei formulare publice (înscriere, conectare cont, înregistrare clip) sunt scrise în română în ambele limbi, așa cum le întoarce serverul. Erorile de creare din consolă se traduc în engleză când limba paginii este engleza.

**CMP-44.** **Semănarea este idempotentă.** Semănarea campaniei demo nu face nimic dacă campania cu id-ul demo există și întoarce „nu”; o a doua rulare nu schimbă niciun număr (campanii, participanți, conturi, clipuri, citiri, jurnal, beneficii, fani).

**CMP-45.** **Accesul.** Modulul nu adaugă verificări de sesiune în afara celor ale porții (secțiunea 2) și ale paginii participantului. Pagina de înscriere și acțiunile ei folosesc `fan` din adresă ca identitate fără alte verificări (vezi 6.3).

### 5.2 Crearea unei campanii din consolă

1. Organizatorul deschide „Campanie nouă”, completează titlul, evenimentul, organizatorul, hashtagurile (separate prin spațiu), „De la”, „Până la” și pragul (implicit 5000) și apasă „Deschide campania”.
2. Serverul construiește cererea: platformele sunt toate trei, hashtagurile se despart la spații și virgule, pragul este numărul introdus (un câmp gol devine 0), premiile sunt cele implicite (CMP-07), starea `live`, fără materiale.
3. Se rulează validările CMP-01 până la CMP-08. La eroare, mesajele (toate) se afișează lipite cu spațiu lângă buton, în limba paginii, formularul rămâne. La succes se scrie `campaign.created` (actor: numele organizatorului introdus; date: titlu și stare) și pagina se redirecționează la `/consola/clipuri?c=<id nou>`.
4. Cele șapte beneficii ale campaniei trebuie să existe în catalog (le creează semănarea demo; o aplicație reconstruită trebuie să le creeze la pornire, altfel crearea eșuează cu `BENEFIT_NOT_FOUND`).

### 5.3 Salvarea regulilor din consolă

1. Formularul „Reguli și premii” trimite întotdeauna toate câmpurile: starea, platformele bifate (nicio bifă dă `PLATFORMS_REQUIRED`), hashtagurile, datele, pragul, caseta pentru filmări, materialele (CMP-08) și premiile.
2. Premiile: pentru fiecare rând, dacă beneficiul este gol rândul se ignoră; altfel `place_from` este numărul din „De la locul”, iar `place_to` este numărul din „Până la locul” sau, dacă acesta e gol, același cu `place_from`.
3. Se rulează CMP-10. La eroare se afișează mesajele (traduse în engleză când e cazul) și nu se schimbă nimic. La succes: „Regulile și premiile au fost salvate. Clipurile citite au fost verificate din nou.” și paginile `/consola/clipuri` și `/campanii/<id>` se reîmprospătează.
4. Observație: salvarea din consolă trimite materialele doar ca titlu, link și fel; deci materialele primesc id-uri noi și își pierd `slot_id` (vezi 6.3).

### 5.4 Înscrierea (pagina publică)

1. Fanul completează numele, e-mailul, anul nașterii și bifează acordul; apasă „Înscrie-mă”.
2. Serverul rulează CMP-13 până la CMP-15. La eroare: mesajele din toate verificările din pasul (3) se afișează lipite cu un spațiu, în română (de exemplu „Poți participa de la 18 ani. Trebuie să accepți că marchezi postările drept conținut comercial, pentru că există premii.”); pentru campanie necunoscută sau încheiată se afișează singurul mesaj.
3. La succes se reîmprospătează `/campanii/<id>` și se redirecționează la `/campanii/<id>/inscriere?fan=<id fan codificat>`.

### 5.5 Conectarea unui cont (pagina publică)

1. Serverul verifică mai întâi că platforma trimisă este una dintre cele trei; altfel mesajul „Alege platforma.”
2. Află dacă furnizorul real YouTube este activ (cheia setată) și rulează CMP-17 până la CMP-19 pentru `fan` din adresă.
3. Eroare: se afișează mesajul primei erori. Succes: „Contul <handle> a fost conectat.” (și la reconectarea aceluiași cont de același fan) și pagina se reîmprospătează.

### 5.6 Înregistrarea unui clip (pagina publică)

1. Se trimit contul ales și linkul; serverul rulează CMP-20.
2. Eroare: mesajul primei erori. Succes: „Clipul a fost înregistrat. Apare în clasament după prima citire, dacă trece de prag.”; clipul rămâne „necitit” și neeligibil până la următoarea citire, când primește descriere, dată, vizualizări și eligibilitate.

### 5.7 Citirea unei campanii (butonul „Citește acum” și ruta de cron)

Pentru o campanie dată (nu se cere să fie `live` când o cheamă butonul), cu `now` ceasul real:

1. Campania necunoscută dă `CAMPAIGN_NOT_FOUND`.
2. Pentru fiecare participant, în ordinea înscrierii, și pentru fiecare cont al fanului lui (în ordinea conectării): se alege furnizorul (CMP-29); se iau clipurile deja cunoscute ale campaniei pentru acel cont; se cere furnizorului lista clipurilor contului (pentru YouTube real, doar clipurile deja înregistrate; pentru simulat, clipurile inventate plus cele înregistrate). O eroare se scrie în jurnal și nu oprește restul.
3. Se aplică citirile, cont cu cont: (a) dacă un cont `youtube_api` nu era verificat și o citire îl dovedește (CMP-19), devine verificat; (b) pentru fiecare clip întors: id-ul clipului este `<campanie>:<platformă a contului>:<id extern>`; dacă nu există se creează cu valorile inițiale și se scrie `clip.registered` cu `discovered`; dacă există dar aparține altui cont, se sare peste el fără să se numere; altfel clipul își actualizează `url`, `caption`, `published_at` și `owner_ok` (adevărat când proprietarul raportat este chiar contul); se numără; se scrie o citire nouă cu `at` egal cu `now`, cheia cu următorul număr de ordine, și evenimentul `clip.snapshot`.
4. Se rulează semnalarea (CMP-26) pe toate clipurile campaniei.
5. Se recalculează eligibilitatea tuturor clipurilor campaniei (CMP-24).
6. Rezultatul: `clips` (clipuri citite în acest lot, nu doar cele noi), `snapshots` (citiri scrise; egal cu `clips`), `flagged` (clipuri semnalate acum). Butonul afișează „Am citit <clips> clipuri, <snapshots> citiri noi, <flagged> clipuri noi de verificat.”

### 5.8 Generatorul simulat (algoritmul exact)

Generatorul este sincron și pur: aceleași intrări dau mereu aceleași ieșiri; nu folosește rețea și nu folosește ceasul. Un constructor care îl reimplementează exact obține cifrele din 4.8.

**Funcția de amestec (hash) a unui text.** Pornește de la numărul 2166136261. Pentru fiecare unitate de cod UTF-16 a textului, în ordine: valoarea se combină cu SAU EXCLUSIV cu unitatea de cod, apoi se înmulțește cu 16777619 modulo 2 la puterea 32. Rezultatul este un număr fără semn pe 32 de biți.

**Generatorul de numere aleatoare dintr-o sămânță** (de la 0 inclusiv la 1 exclusiv): starea pornește de la sămânță; la fiecare apel: starea crește cu 1831565813 (modulo 2 la puterea 32, văzută ca întreg cu semn pe 32 de biți); `t` ia valoarea produsului pe 32 de biți dintre (starea SAU EXCLUSIV starea deplasată la dreapta cu 15 biți, fără semn) și (1 SAU starea); apoi `t` devine (`t` plus produsul pe 32 de biți dintre (`t` SAU EXCLUSIV `t` deplasat la dreapta cu 7 biți, fără semn) și (61 SAU `t`)) SAU EXCLUSIV `t`; rezultatul este (`t` SAU EXCLUSIV `t` deplasat la dreapta cu 14 biți, fără semn), fără semn, împărțit la 4294967296.

**Curba vizualizărilor.** Pentru un total final F și un număr de ore H de la postare, vizualizările organice sunt F înmulțit cu suma dintre 0,55 ori (1 minus e la puterea minus H pe 40) și 0,45 ori (1 minus e la puterea minus H pe 400), rotunjit la cel mai apropiat întreg (jumătățile în sus). Concluzie: pornire rapidă și coadă lungă, deci citirile ulterioare cresc.

**Constante.** Momentul de pornire al postărilor inventate: `2026-11-16T10:00:00Z`. Sufixele speciale ale numelui de cont (fără să conteze literele mari): `_boost` și `_notag`. Salt: la peste 30 de ore de la postare se adaugă 85000 de vizualizări. Cele patru fraze de descriere, în ordine: „Momentul meu preferat de la festival”, „Cum am simțit scena”, „Backstage, așa cum l-am văzut eu”, „Ce s-a întâmplat pe scenă”. Etichetele: „#BeachPlease2027 #ScenaDemo”, sau doar „#BeachPlease2027” pentru clipul fără etichetă.

**Ce întoarce pentru un cont la momentul `now`** (platformă, cont, lista clipurilor înregistrate de fan pe acel cont):

1. Numărul de clipuri proprii inventate este 2 plus restul împărțirii la 3 al hash-ului lui `external_id` al contului (deci 2, 3 sau 4).
2. Pentru fiecare i de la 0 la acel număr minus 1: id-ul extern este „sim-” plus platforma, „-”, hash-ul lui `external_id` scris în baza 36 cu litere mici, „-”, i. Clipul se generează cu cheia de sămânță „<platformă>:<external_id>:<i>” și indicele i; dacă rezultatul este „nepostat încă”, clipul lipsește din răspuns.
3. Apoi, pentru fiecare clip înregistrat de fan al cărui id extern nu este deja între cele proprii, un clip generat cu cheia „<platformă>:reg:<id extern>” și indicele 99.
4. Ordinea răspunsului: clipurile proprii în ordinea i, apoi cele înregistrate în ordinea dată.

**Generarea unui clip** (sămânța = hash al cheii; generatorul aleatoriu pornit din ea; apelurile se fac în ordinea de mai jos și un apel sărit nu se consumă):

1. `boosted` este adevărat când numele contului (handle) se termină în `_boost` și indicele este 0; `notag` când se termină în `_notag` și indicele este 0.
2. Momentul postării: dacă `boosted`, pornirea plus 6 zile (fără niciun apel aleator); altfel pornirea plus (partea întreagă din 8 ori un apel) zile plus (partea întreagă din 10 ori încă un apel) ore. Deci postările inventate sunt între 16 noiembrie, ora 10, și 23 noiembrie, ora 19.
3. Orele de la postare: (`now` minus momentul postării) în ore; dacă sunt negative, clipul nu există încă și se întoarce „nimic”.
4. Totalul final: dacă `boosted`, 2200 (fără apel); altfel 600 plus 90000 ori cubul unui apel, rotunjit.
5. Vizualizările organice B: curba pentru totalul final și orele de la postare. Vizualizările raportate: B plus 85000 dacă `boosted` și orele sunt cel puțin 30; altfel B.
6. Aprecierile: B ori 0,06 ori (0,6 plus 0,8 ori un apel), rotunjit. Comentariile: B ori 0,004 ori (0,6 plus 0,8 ori un apel), rotunjit. Aprecierile și comentariile urmează doar partea organică, deci un salt cumpărat nu are reacții.
7. Descrierea: fraza cu indicele (partea întreagă din 4 ori un apel), un spațiu, apoi etichetele (cele două, sau doar prima dacă `notag`).
8. Restul câmpurilor: `url` este „https://example.test/clip/<platformă>/<id extern>”; `published_at` este momentul postării ca ISO; `owner_external_id` este `external_id` al contului.

**Verificarea cu valori cunoscute:** pentru `tiktok:@vlad_boost`, clipul 0 (`sim-tiktok-1iz9nnw-0`): la 23 noiembrie ora 12 (26 de ore de la postare, sub 30) 641 de vizualizări, 32 de aprecieri, 2 comentarii; la 26 noiembrie ora 12 (98 de ore) 86321 de vizualizări (1321 organice plus 85000), 66 de aprecieri, 5 comentarii, descrierea „Ce s-a întâmplat pe scenă #BeachPlease2027 #ScenaDemo”. Pentru `tiktok:@andru.demo`, primul clip: 6915 la 23 noiembrie și 9974 la 26 noiembrie, cu 379 de aprecieri și 47 de comentarii la a doua citire (descrierea „Momentul meu preferat de la festival ...”). Pentru `tiktok:@andru.demo` nu există nicio citire la 20 noiembrie (clipurile se postează pe 21 și 22 noiembrie).

**Proprietăți de păstrat** chiar dacă generatorul e altul (cerute de teste): determinist; vizualizările cresc între două citiri la distanță și nu scad niciodată; un clip încă nepostat nu apare; un cont cu `_boost` are un salt de peste trei ori și de peste 3000 de vizualizări cu reacții sub 0,2% din câștig; un cont cu `_notag` are primul clip fără al doilea hashtag; un clip înregistrat prin link primește cifre simulate la prima citire; toate adresele încep cu „https://example.test/”.

### 5.9 Calculul clasamentului (rândurile participanților)

Pentru o campanie și un `now` (sau fără `now`, adică toate citirile):

1. Pentru fiecare participant, în ordinea înscrierii: conturile lui (după `fan_id`); clipurile campaniei ale acelor conturi care sunt eligibile (CMP-22, valoarea păstrată).
2. Pentru fiecare clip eligibil: istoricul citirilor până la `now` inclusiv; ultima citire dă vizualizările adunate la total; dacă există și penultima, diferența se adună la creștere.
3. `tickets_brought` (CMP-35), `held` (CMP-33), `eligible_clips` (numărul clipurilor eligibile), `accounts` (numărul conturilor, indiferent câte au clipuri), momentul atingerii (CMP-32).
4. Sortare (CMP-31), locuri și premii (CMP-31, CMP-34).
5. Rezultatul complet este lista pentru consolă; clasamentul este lista celor cu loc, prima parte de cel mult `limită` rânduri (limita negativă dă listă goală).

Câmpurile unui rând de clasament: `rank`, `fan_id`, `display_name`, `total_views`, `eligible_clips`, `accounts`, `growth_last_sync`, `tickets_brought`, `prize` (text sau gol). Rândul din consolă are în plus `code`, `held`, iar `rank` poate fi gol.

### 5.10 Pagina participantului și linkul propriu

Pagina se construiește din rândul participantului (5.9, fără limită de moment) și din clipurile lui (CMP-38); conturile sunt cele ale fanului. `simulated` este adevărat când cel puțin un cont are furnizor simulat.

Acțiunea „Ia-mi linkul” (acțiune de server a paginii; regulile linkurilor urmărite sunt ale modulului [33 Bucla](33-bucla.md)): primește id-ul fanului și al clipului; refuză cu „Nu s-a putut face linkul.” dacă sesiunea nu are voie să deschidă pagina acelui participant sau dacă linkul nu se poate face (clipul nu e aprobat sau legat de o campanie la care fanul s-a înscris); altfel creează linkul (o singură dată) și reîmprospătează pagina.

### 5.11 Decizia unui om pe clipurile de verificat

1. „Păstrează” trimite `clear`; „Scoate”, după confirmarea din dialog, trimite `remove`. Orice altă valoare a deciziei se tratează ca `clear`.
2. Serverul rulează CMP-27 cu actorul `organizator:demo`; erorile (de exemplu un clip deja păstrat) nu se afișează, pagina doar se reîmprospătează.
3. După decizie, clipul dispare din lista „Clipuri de verificat” (nu mai e `flagged`), cifra „De verificat” scade, iar semnalul „așteaptă moderarea” dispare când nu mai rămâne niciun clip semnalat.

### 5.12 `GET /api/cron/clipuri`

Pași, în ordine:

1. Variabila `CRON_SECRET` se citește și se taie de spații. Dacă este goală: răspuns 503 cu `{"error": "Citirea programată nu este configurată."}`, fără nicio altă acțiune (ruta „cade închisă”).
2. Din antetul `Authorization` se extrage cuvântul „Bearer” (fără să conteze literele mari) urmat de un singur șir fără spații. Dacă lipsește, are altă formă (de exemplu `Basic ...` sau fără „Bearer”) sau nu este egal cu secretul (comparație în timp constant, la hash, deci nu depinde de lungime): răspuns 401 cu `{"error": "Neautorizat."}`.
3. Într-o singură tranzacție asupra magaziei, pentru fiecare campanie cu starea `live`, în ordinea magaziei, se face citirea din 5.7; fiecare rezultat este `{campaign_id, ok, clips, snapshots, flagged, error}`.
4. Separat, curățenie de fișiere ale studioului fanilor (modulul [28](28-frontrow-studio-fani.md)): se listează cheile fișierelor expirate (campanii încheiate de peste 30 de zile), se șterg în afara tranzacției și se notează ca șterse în alta.
5. Erori ale magaziei (de exemplu modul doar-citire) se transformă în răspunsurile cunoscute ale modulului 02; alte erori se propagă.
6. Răspuns 200 cu numere: `campaigns` (câte campanii live s-au citit), `failed` (câte au dat eroare), `clips`, `snapshots`, `flagged` (sumele), `studioFilesRemoved`. Răspunsul nu conține nimic altceva decât aceste numere.

Poarta nu cere cookie pentru `/api/cron/*` (modulul 01): ruta are secretul ei.

### 5.13 Operațiile GraphQL (rezumat; semnăturile complete sunt în modulul 02)

| Operație | Intrări | Ieșire | Roluri |
|---|---|---|---|
| `scena_campaigns` | nimic | lista campaniilor, cu `participant_count`, `last_read_at` (ultima citire sau nul), `uses_simulated` | client, organizator |
| `scena_campaign` | `id` | campania sau nul | client, organizator |
| `scena_leaderboard` | `campaignId`, `limit` (implicit 10) | rândurile clasamentului (5.9) | client, organizator |
| `scena_participant` | `campaignId`, `fanId` | pagina participantului (CMP-38) sau nul | client, organizator |
| `scena_createCampaign` | `input` (aceleași câmpuri ca în 5.2, plus `materials`, `allow_fan_footage`, `prizes`, `status`) | `{campaign, user_errors}` | organizator |
| `scena_updateCampaignRules` | `campaignId`, `input` (patch) | `{campaign, user_errors}` | organizator |
| `scena_joinCampaign` | `campaignId`, `email`, `display_name`, `birth_year`, `accepts_label_rule` | `{participant, user_errors}` | client, organizator |
| `scena_connectAccount` | `campaignId`, `fanId`, `platform`, `handle` | `{account, user_errors}` | client, organizator |
| `scena_registerClip` | `campaignId`, `accountId`, `url` | `{clip, user_errors}` | client, organizator |
| `scena_syncCampaign` | `campaignId` | `{clips, snapshots, flagged, user_errors}` | organizator |
| `scena_reviewClip` | `clipId`, `decision`, `by` | `{clip, user_errors}` | organizator |

Câmpurile gol din intrări se tratează ca absente (nu ca valori). Erorile de date greșite nu aruncă: se întorc în `user_errors` (cu `code` și `message`), iar câmpul rezultat este nul.

## 6. Integrări și cazuri limită

### 6.1 Servicii externe și API-uri

- **YouTube Data API v3** (singura integrare reală). Activă doar când `YOUTUBE_API_KEY` este setată (nevidă după tăiere); cheia rămâne pe server. Se folosește doar `videos.list` cu `part` egal cu `snippet,statistics`, pentru id-urile de videoclip pe care participantul le-a înregistrat prin link, în grupuri de cel mult 50 de id-uri pe cerere, cu cheia în parametrul `key`. Fără clipuri înregistrate pe cont, nu se face nicio cerere. Nu se caută și nu se listează canalul: un videoclip privat sau șters lipsește pur și simplu din răspuns. Câmpurile folosite: `id`, `snippet.title`, `snippet.description`, `snippet.channelId`, `snippet.publishedAt`, `statistics.viewCount`, `statistics.likeCount`, `statistics.commentCount` (numere scrise ca text; lipsă înseamnă 0). Descrierea păstrată este titlul, un rând nou, descrierea; `url` devine `https://www.youtube.com/watch?v=<id>`; `published_at` devine moment ISO în UTC; proprietarul este `channelId`. Un răspuns HTTP fără succes dă eroarea „YouTube API a răspuns cu HTTP <cod>”, iar un răspuns cu altă formă dă o eroare de validare; ambele se scriu în `campaign.sync_failed` pentru contul respectiv. Nu există un termen de așteptare propriu cererii. Fără cheie, conturile YouTube sunt simulate ca toate celelalte.
- **TikTok și Instagram:** nu există furnizor real; toate cifrele sunt inventate. Un furnizor real ar fi un înlocuitor care respectă contractul: are o platformă, un fel (`simulated` sau `youtube_api`; un fel nou ar cere extinderea listei) și o operație „citește clipurile contului” care primește contul, clipurile deja înregistrate pentru el și momentul, și întoarce pentru fiecare clip: `external_id`, `url`, `caption`, `published_at`, `view_count`, `like_count`, `comment_count`, `owner_external_id`.
- **Planificator extern** pentru `GET /api/cron/clipuri` (de exemplu cronul platformei de găzduire, care trimite singur `Authorization: Bearer <CRON_SECRET>`). Variabila de mediu `CRON_SECRET` este numele; valoarea nu apare nicăieri în documentație.
- **Browser:** modulul nu folosește API-uri speciale de browser; formularele sunt formulare obișnuite cu acțiuni de server, cu stare de „în curs”.
- Magazia, jurnalul, cupoanele, comenzile și biletele vin din modulele [02](02-magazie-date.md) și [24](24-magazin-cos-plata.md).

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Campanie fără niciun participant cu vizualizări eligibile | pagina publică: „Niciun clip nu a trecut încă de prag.”; consola: tabel cu participanții, toți „fără loc” |
| Campanie fără nicio citire | „Ultima citire: încă nu a fost nicio citire”; clipurile înregistrate de fani sunt „necitit” |
| Clip înregistrat după link, înainte de prima citire | `published_at` gol, descriere goală, motiv „Încă nu a fost citit.”; nu se numără în nimic |
| Clip înregistrat al cărui moment simulat de postare este în viitor față de `now` | furnizorul simulat nu îl întoarce; rămâne necitit |
| Clip de la o citire cu 0 vizualizări | citirea există (clipul postat chiar la momentul citirii); este sub prag |
| Același clip (platformă și id extern) înregistrat de doi participanți | al doilea primește `DUPLICATE_CLIP` |
| Aceeași postare raportată de furnizor pentru alt cont decât cel care o deține în magazie | se sare peste ea; nu se numără |
| Videoclip YouTube al altui canal pe contul participantului | `owner_ok` fals, `ACCOUNT_NOT_VERIFIED`; contul nu devine verificat |
| Cont `youtube_api` fără codul personal în descriere | rămâne neverificat; clipul are `ACCOUNT_NOT_VERIFIED` |
| Cheia YouTube scoasă după ce un cont `youtube_api` a fost conectat | la citire: `campaign.sync_failed` „Niciun furnizor pentru youtube (youtube_api).”; celelalte conturi se citesc |
| Furnizor care aruncă eroare pentru un cont | `campaign.sync_failed` cu mesajul; restul citirii merge; răspunsul rămâne de succes |
| Salt suspect apoi „Păstrează” | clipul devine `cleared`, eligibil dacă nu are alt motiv; un nou salt nu îl mai semnalează |
| „Scoate” pe un clip | definitiv; „Păstrează” nu mai merge pe el (`NOT_FLAGGED`) |
| Regulile se schimbă (prag mai mare, hashtag nou) | toate clipurile citite se reevaluează pe loc, fără citire nouă |
| Total egal la doi participanți | cel care a atins primul totalul urcă; apoi ordinea alfabetică românească |
| Participant cu scor de risc ≥ 60 | fără loc, fără premiu; ceilalți urcă o poziție; revine când un om îl scoate din risc |
| Loc 11 și mai jos | fără premiu; apare pe pagina participantului, nu în Top 10 |
| Premii cu goluri sau fără beneficiu | locurile fără premiu nu au premiu; un rând de premiu cu beneficiul gol este ignorat de formular |
| Campanie `ended` | fără înscriere, fără buton „Participă”; clasamentul și paginile rămân; nu se mai citește prin cron |
| Campanie `draft` | se poate înscrie și citi manual; nu se citește prin cron |
| An al nașterii în viitor sau înainte de 1900 | `BAD_BIRTH_YEAR` |
| E-mail deja folosit, nume nou | profilul fanului capătă numele nou; participantul existent își păstrează numele și codul |
| Fan cu cupon existent (de exemplu `ANDRU27`) | codul personal este cuponul lui; biletele aduse se numără din comenzile cu acel cupon |
| Participant din studio (`fr:...`) | nu are profil de fan: pagina lui se deschide doar pentru proprietar; nu poate fi ținut |
| `fan` necunoscut în adresa de înscriere | se arată din nou pasul 1 |
| Campanie cu id necunoscut în adresă | 404 |
| Id de campanie cu caractere speciale (de exemplu „:”) | adresa îl codifică (`%3A`); serverul îl decodifică |
| `now` înainte de prima citire (test) | totalurile sunt 0, nimeni nu are loc |
| `limit` negativ la clasament | listă goală |
| `limit` mai mare decât numărul celor cu loc | toți cei cu loc |

### 6.3 Precizări

Aceste precizări câștigă peste orice scriere mai veche din secțiunile anterioare.

1. **Clasament pe vizualizări, nu pe „ce aduce clipul”.** Documentul de propunere „Top 10 clipuri” descrie un clasament care nu ține cont de vizualizări. Codul și testele clasează după vizualizările eligibile; biletele aduse sunt o coloană informativă care nu schimbă ordinea (testul „Andru primul chiar dacă codul doar urmărește” o confirmă). Se construiește varianta din cod.
2. **Premiile din cod diferă de propunere.** Cele șapte premii-exemplu din 4.8 sunt singurele; nu există loc pe loc „Poză cu artistul” sau „General Access Plus”.
3. **Vârsta minimă 18** este reținută în regulile campaniei (`min_age`), nu se poate schimba din interfață, și se compară doar pe ani calendaristici.
4. **Pagina de înscriere nu verifică sesiunea față de `fan`.** Oricine ajunge cu `?fan=<id>` vede pagina și poate conecta conturi și înregistra clipuri pentru acel id (aplicația de demo nu are conturi de fani). Pagina participantului, în schimb, verifică dreptul de vedere (secțiunea 2). La reconstrucție, pagina și acțiunile de înscriere trebuie să lege `fan` de sesiune: un client poate lucra doar pentru propriul profil de fan, iar proprietarul pentru oricare; altfel se răspunde cu refuzul de acces obișnuit. Aplicația veche nu făcea legătura.
5. **Salvarea regulilor din consolă reface materialele** cu id-uri noi și pierde `slot_id` și orice legătură `material_id` a clipurilor cu materialul vechi rămâne atârnând. Este comportamentul observat; nu este acoperit de niciun test. Un constructor poate păstra id-ul și `slot_id` ale materialelor al căror titlu și link nu s-au schimbat, fără să încalce niciun test.
6. **Eligibilitatea nu depinde de `now`.** Un clip a cărui primă citire era sub prag, dar a doua e peste, este eligibil în întregime; dacă `now` este dinaintea celei de-a doua citiri, totalul arată doar prima citire. Pe pagini `now` este mereu ceasul real, deci după ultima citire; diferența contează doar în teste.
7. **„Clipuri” din rândul consolei și din clasament** sunt clipurile eligibile; „Conturi” sunt toate conturile conectate ale fanului, chiar fără clipuri.
8. **Rândurile fără loc și rândurile ținute** rămân în ordinea sortării în lista consolei; un participant ținut cu vizualizări poate apărea între cei cu loc, cu „fără loc”.
9. **Linkurile din consolă și din clasamentul public spre pagina participantului** funcționează numai pentru sesiuni care au voie (proprietar, sau clientul respectiv); pentru organizator poarta răspunde 403 la toate rutele `/campanii/...`. Numele din clasamentul public este legătură doar dacă sesiunea are dreptul de a vedea acea pagină, altfel text simplu.
10. **Cardul din „Biletul meu”** (modulul [25](25-bilet-locatie.md)) citește aceleași rânduri: locul, vizualizările, codul și biletele aduse ale cumpărătorului, sau o invitație „Participă” cu legătură spre `/inscriere` dacă nu e participant.
11. **Ordinea de pornire:** cele șapte beneficii trebuie create înainte de campanie; fanul demo, cuponul `ANDRU27`, cumpărătorii demo și comanda `SCN-000002` (4 bilete cu `ANDRU27`) trebuie să existe înainte ca participanții să se înscrie, ca „bilete aduse” al fanului demo să fie 4 și ca Ioana Vasilescu să fie fanul existent (nu unul nou).
12. **Materialul al patrulea și `material_id`** sunt puse de faza 4 a pornirii (modulul [04](04-start-reset.md), secțiunea 4.9); modulul de față doar păstrează aceste câmpuri.
13. **Cifrele codurilor personale** diferă la fiecare pornire (id-urile fanilor sunt aleatorii); nu se compară în teste.
14. **Nicio programare implicită** nu cheamă ruta de citire programată în proiectul de referință; pentru demo, „Citește acum” este calea.

## 7. Criterii de acceptare

Datele sunt cele din secțiunea 4.8, dacă nu se spune altfel. Testele de unitate folosesc un magazin gol cu cele șapte beneficii ale campaniei și o campanie de probă cu aceleași reguli ca cea demo (platforme toate trei, hashtaguri `BeachPlease2027` și `ScenaDemo`, fereastra 2026-11-15 până la 2027-07-06, prag 5000, premiile implicite), la momentul `2026-11-26T12:00:00Z`; participanții de probă au anul nașterii 1999.

### 7.1 Grupul de teste „campanie”

- Dacă se creează o campanie cu hashtagurile „#BeachPlease2027”, „ ScenaDemo ” și „scenademo”, atunci hashtagurile devin `BeachPlease2027` și `ScenaDemo`, starea este `live`, `starts_at` este `2026-11-15T00:00:00.000Z`, `ends_at` este `2027-07-06T23:59:59.999Z`, `min_age` este 18, primul premiu are eticheta „Acces backstage și timp cu artistul preferat” și jurnalul are un singur `campaign.created`.
- Dacă titlul este doar spații, atunci apare `TITLE_REQUIRED`; dacă lista de platforme e goală, `PLATFORMS_REQUIRED`; dacă lista de hashtaguri e goală, `HASHTAGS_REQUIRED`.
- Dacă data de sfârșit este înaintea celei de început sau data de început este „ieri”, atunci apare `BAD_PERIOD`.
- Dacă pragul este -1, atunci apare `BAD_MIN_VIEWS`.
- Dacă un premiu are un beneficiu inexistent, atunci apare `BENEFIT_NOT_FOUND`; dacă are `place_from` 2 și `place_to` 1, atunci apare `BAD_PRIZE_PLACES`.
- Dacă se schimbă pragul la 10000 și hashtagurile la „Nou”, atunci campania le arată; dacă id-ul campaniei nu există, atunci apare `CAMPAIGN_NOT_FOUND`.

### 7.2 Grupul de teste „înscriere”

- Dacă anul nașterii este 2010 (în 2026), atunci apare `UNDERAGE` și nu se stochează niciun participant; dacă este 2008, atunci înscrierea reușește.
- Dacă acordul de marcare lipsește, atunci apare `LABEL_RULE_REQUIRED` și nu se creează niciun fan.
- Dacă e-mailul este „nu-e-email”, sau numele este doar spații, sau anul nașterii este 1850, atunci înscrierea e refuzată; dacă id-ul campaniei nu există, atunci apare `CAMPAIGN_NOT_FOUND`.
- Dacă doi fani cu același nume se înscriu cu e-mailuri diferite, atunci codurile lor personale diferă, au 4 până la 12 caractere din litere mari și cifre, cuponul fiecăruia există în `coupons` cu proprietarul fanului, profilul păstrează anul 1999 și jurnalul are două `campaign.joined`.
- Dacă același om se înscrie a doua oară, atunci primește același cod, există un singur participant și un singur `campaign.joined`.
- Dacă un fan are deja cuponul `ANDRU27`, atunci rămâne cu id-ul `fan:demo` și codul `ANDRU27`.
- Dacă campania a fost trecută în `ended`, atunci o înscriere dă `CAMPAIGN_ENDED`.

### 7.3 Grupul de teste „conturi conectate”

- Dacă un al doilea participant conectează același cont TikTok (scris ca link `https://www.tiktok.com/@Ana.Pop`), atunci apare `ACCOUNT_TAKEN` și există un singur cont.
- Dacă același fan conectează trei conturi TikTok diferite și apoi unul dintre ele a doua oară, atunci are exact trei conturi TikTok și jurnalul are trei `account.connected`.
- Dacă se conectează un cont YouTube cu furnizorul real inactiv, atunci `provider` este `simulated` și contul este verificat; dacă furnizorul real este activ și se dă doar un nume, atunci apare `BAD_ACCOUNT`; dacă se dă linkul `https://www.youtube.com/channel/UCabcdefghijklmnopqrstuv`, atunci `provider` este `youtube_api`, `verified` este fals și `external_id` este `UCabcdefghijklmnopqrstuv`.
- Dacă fanul nu e participant, atunci apare `NOT_PARTICIPANT`; dacă numele de cont e gol sau linkul e de pe altă gazdă (`https://evil.test/@ana`), atunci apare `BAD_ACCOUNT`; dacă platforma este „myspace”, atunci apare `BAD_PLATFORM`.

### 7.4 Grupul de teste „clipuri înregistrate”

- Dacă se înregistrează linkul `https://www.tiktok.com/@ana/video/7312345678901234567`, atunci clipul are platforma `tiktok`, id extern `7312345678901234567`, `published_at` gol, moderare `none`, `owner_ok` adevărat, nu este eligibil și jurnalul are un `clip.registered`.
- Dacă linkul e `https://example.com/x`, atunci apare `BAD_URL`; dacă același clip se înregistrează a doua oară, atunci apare `DUPLICATE_CLIP`; dacă linkul e de Instagram pe un cont TikTok, atunci apare `PLATFORM_MISMATCH`; dacă contul nu există, atunci apare `ACCOUNT_NOT_FOUND`; dacă alt participant înregistrează același clip pe contul lui, atunci apare `DUPLICATE_CLIP`, iar un clip nou al lui reușește; dacă id-ul campaniei nu există, atunci înregistrarea eșuează.

### 7.5 Grupul de teste „beneficii pentru clipuri”

- Dacă se semănă beneficiile campaniei într-un magazin gol, atunci există șapte, toate cu `example` adevărat, între ele „Acces backstage și timp cu artistul preferat”; o a doua semănare nu adaugă nimic.
- Dacă se cer premiile implicite, atunci acoperă locurile 1 până la 10 exact o dată, în ordine; primele trei etichete sunt „Acces backstage și timp cu artistul preferat”, „Acces backstage”, „Brățări VIP pentru grupul tău”; fiecare premiu trimite la un beneficiu existent.

### 7.6 Grupul de teste „înscrierea din studio”

- Dacă anul nașterii este 2010 (în decembrie 2026), atunci înscrierea din studio dă `UNDERAGE`.
- Dacă acordul lipsește, atunci apare `LABEL_RULE_REQUIRED`; dacă acordul este textul „on” în loc de adevărat, atunci apare tot `LABEL_RULE_REQUIRED`.
- Dacă id-ul Frontrow este „f-1”, atunci participantul are `fan_id` egal cu `fr:f-1`, numele „Ioana”, un cod de cel puțin 4 caractere din litere mari și cifre, și există în colecția de participanți; nu se cere e-mail.
- Dacă aceeași înscriere se repetă cu alt nume, atunci întoarce același cod și numele inițial „Ioana”.
- Dacă id-ul Frontrow este „ioana@example.test”, atunci apare `BAD_FAN`.

### 7.7 Grupul de teste „recunoașterea linkurilor de clip”

- Dacă linkul este `https://www.youtube.com/watch?v=dQw4w9WgXcQ`, `https://youtube.com/watch?feature=share&v=dQw4w9WgXcQ`, `https://youtu.be/dQw4w9WgXcQ?t=3`, `https://www.youtube.com/shorts/dQw4w9WgXcQ` sau `https://m.youtube.com/live/dQw4w9WgXcQ`, atunci rezultatul este YouTube cu id-ul `dQw4w9WgXcQ`.
- Dacă linkul este `https://www.tiktok.com/@ana.pop/video/7312345678901234567?lang=ro`, atunci rezultatul este TikTok cu id-ul `7312345678901234567`.
- Dacă linkul este `https://www.instagram.com/reel/C8aBcD_eFgH/`, `https://instagram.com/p/C8aBcD_eFgH` sau `https://www.instagram.com/tv/C8aBcD_eFgH/`, atunci rezultatul este Instagram (cu id-ul `C8aBcD_eFgH` la primele două).
- Dacă textul este gol, „nu e link”, `https://example.com/watch?v=dQw4w9WgXcQ`, un id YouTube prea scurt, un profil TikTok fără video, `https://vm.tiktok.com/ZMabc/`, o gazdă străină cu un link YouTube în parametru sau `javascript:alert(1)`, atunci rezultatul este „nu e un clip”.

### 7.8 Grupul de teste „clasament”

- Dacă Ana are 7000, Bogdan 30000 și Carmen 12000 de vizualizări pe câte un clip eligibil, atunci clasamentul este Bogdan 30000, Carmen 12000, Ana 7000, cu premiile „Acces backstage și timp cu artistul preferat”, „Acces backstage” și „Brățări VIP pentru grupul tău”; primul rând are 1 clip eligibil, 1 cont și 0 bilete aduse.
- Dacă Ana are trei conturi TikTok cu clipuri de 6000, 7000 și 8000 și Bogdan unul de 15000, atunci Ana este prima cu 21000, 3 clipuri eligibile și 3 conturi, iar Bogdan al doilea cu 15000.
- Dacă un clip are citirile 6000 și apoi 9000, un altul 4000 (sub prag), un al treilea are doar un hashtag din două și 80000, iar un al patrulea e postat pe 1 octombrie 2026 cu 80000, atunci totalul este 9000 și există un singur clip eligibil.
- Dacă un clip are 4000 de vizualizări, atunci clasamentul este gol; după o citire la 5200, clasamentul îl arată cu 5200.
- Dacă un participant are un clip cu 6000 apoi 7500 și altul cu o singură citire de 9000, atunci creșterea de la ultima citire este 1500.
- Dacă doi participanți ajung la 10000, unul după 20 de ore și altul după 30, atunci cel care a ajuns primul este pe locul 1.
- Dacă sunt 12 participanți cu 6000 plus 100 pe rând, atunci clasamentul implicit are 10 rânduri cu locurile 1 până la 10, toate cu premiu; cu limita 3 are 3 rânduri; cu limita 50 are 12, iar al 12-lea nu are premiu.
- Dacă un clip are citiri la 6000 (ora 10) și 20000 (ora 50), atunci cu `now` la 21 noiembrie totalul este 6000, iar cu `now` târziu este 20000.
- Dacă un clip este semnalat, atunci iese din clasament și are doar motivul `FLAGGED`; după „clear” participantul revine în clasament (primul, dacă are cele mai multe vizualizări).

### 7.9 Grupul de teste „biletele aduse”

- Dacă fanul demo (cuponul `ANDRU27`, comanda de 4 bilete) și Dana (o comandă de 2 bilete plasată cu codul ei) au câte un clip eligibil, atunci `tickets_brought` este 4 pentru Andru și 2 pentru Dana, iar ordinea rămâne Andru, Dana (clasamentul rămâne pe vizualizări).

### 7.10 Grupul de teste „pagina participantului”

- Dacă Ana are un clip cu 6000 apoi 7500, unul cu 3000 și unul cu 9000 dar doar un hashtag, atunci pagina are locul 1, totalul 7500, codul ei, 0 bilete aduse, 1 clip eligibil; clipul bun are 7500 de vizualizări, creștere 1500, eligibil; clipul mic are motivul „Sub pragul de 5.000 de views.”; clipul fără etichetă are un motiv cu „hashtag” și „#ScenaDemo”; ordinea clipurilor este fără etichetă (9000), bun (7500), mic (3000).
- Dacă un participant nu are clipuri eligibile, atunci locul este gol, totalul 0 și lista de clipuri goală; dacă fanul sau campania nu există, atunci pagina este nulă.
- Dacă un participant este al 12-lea (în afara Top 10), atunci pagina lui arată locul 12 și niciun premiu.
- Dacă un clip nu a fost citit niciodată, atunci este marcat „necitit” și „simulat” (contul e simulat), are motivul „Încă nu a fost citit.” și pagina participantului este marcată simulată.

### 7.11 Grupul de teste „furnizori”

- Dacă furnizorul simulat este întrebat de două ori despre același cont la același moment, atunci răspunsurile sunt identice, cel puțin două clipuri, toate cu proprietarul contului și adrese care încep cu `https://example.test/`.
- Dacă se citește același cont la 24 și la 27 noiembrie, atunci cel puțin un clip a crescut și niciunul nu a scăzut.
- Dacă se citește la 10 noiembrie, atunci nu există niciun clip.
- Dacă contul se termină în `_boost`, atunci între 23 și 26 noiembrie primul clip crește de peste trei ori, cu peste 3000, iar creșterea de aprecieri și comentarii este sub 0,2% din câștig.
- Dacă contul se termină în `_notag`, atunci primul clip are „beachplease2027” în descriere și nu are „scenademo”.
- Dacă fanul a înregistrat un clip prin link, atunci primește cifre simulate la citire.
- Dacă furnizorul YouTube real primește un clip înregistrat, atunci cere `videos.list` la adresa `https://www.googleapis.com/youtube/v3/videos` cu `part` egal cu `snippet,statistics`, `id` egal cu id-ul videoclipului și `key` egal cu cheia, și întoarce clipul cu descrierea „Beach” plus rând nou plus descrierea, 12345 de vizualizări, 321 de aprecieri, 12 comentarii, proprietar `UCabc` și adresa `https://www.youtube.com/watch?v=dQw4w9WgXcQ`.
- Dacă nu există clipuri înregistrate, atunci nu se face nicio cerere; dacă sunt 120 de clipuri, atunci se fac 3 cereri.
- Dacă răspunsul HTTP este 403, atunci apare o eroare care conține „403”; dacă răspunsul are altă formă, atunci apare o eroare.
- Dacă descrierea conține codul personal (în orice literă) și canalul este cel al contului, atunci contul este verificat; cu alt cod, sau cu alt canal, nu.
- Dacă nu există cheie, atunci furnizorii sunt cele trei simulate; dacă există cheie, atunci apare și `youtube` real (patru furnizori).

### 7.12 Grupul de teste „regulile de eligibilitate”

- Dacă un clip are ambele hashtaguri, este în fereastră, pe platformă permisă, pe cont verificat, cu proprietarul corect și 6000 de vizualizări, atunci este eligibil.
- Dacă descrierea este „#beachplease2027 #SCENADEMO”, sau „beachplease2027 scenademo super”, sau „Salut! #BeachPlease2027, #ScenaDemo.”, atunci hashtagurile se recunosc.
- Dacă lipsește un hashtag, sau există „#BeachPlease20271 #ScenaDemo”, sau descrierea e goală, atunci motivul este `MISSING_HASHTAG`.
- Dacă postarea este la 14 noiembrie 23:59 sau la 7 iulie 2027 00:00 sau data lipsește, atunci motivul este `OUTSIDE_WINDOW`; la 6 iulie 2027 20:00 este în fereastră.
- Dacă platforma nu e acceptată, atunci `PLATFORM_NOT_ALLOWED`; dacă contul e neverificat sau lipsește sau `owner_ok` e fals, atunci `ACCOUNT_NOT_VERIFIED`.
- Dacă vizualizările sunt 4999, atunci `BELOW_MIN_VIEWS`; la 5000 clipul trece.
- Dacă moderarea e `flagged`, atunci `FLAGGED`; `removed`, atunci `REMOVED_BY_MODERATOR`; `cleared`, atunci eligibil.
- Dacă un clip nu are nicio citire (și descrierea și data lipsesc), atunci singurul motiv este `BELOW_MIN_VIEWS`.

### 7.13 Grupul de teste „saltul suspect”

- Dacă vizualizările trec de la 1000 la 90000 cu aprecieri 50 la 52 și comentarii 5 la 5, atunci clipul este suspect.
- Dacă trec de la 1000 la 9000 cu aprecieri de la 50 la 600 și comentarii de la 5 la 60, atunci nu.
- Dacă trec de la 500 la 2400 (triplare, dar câștig sub 3000), atunci nu; de la 20000 la 55000 (câștig mare, dar nu triplare), atunci nu.
- Dacă trec de la 2000 la 6000, atunci nu; la 6001, atunci da.
- Dacă trec de la 1000 la 11000 cu 20 de aprecieri noi, atunci nu; cu 19, atunci da.
- Dacă lista de citiri este goală sau are o singură citire, sau citirile sunt 100, apoi 5000 cu 400 de aprecieri și 40 de comentarii, apoi 5100 cu 410 și 41, atunci nu este suspect.

### 7.14 Grupul de teste „citirea unei campanii”

- Dacă campania nu există, atunci citirea dă `CAMPAIGN_NOT_FOUND`.
- Dacă un furnizor întoarce un clip de 8000 de vizualizări pentru un participant, atunci rezultatul este `{clips: 1, snapshots: 1, flagged: 0}`, clipul are platforma `tiktok`, `published_at` `2026-11-20T10:00:00.000Z`, `owner_ok` adevărat, este eligibil și jurnalul are un `clip.snapshot`.
- Dacă se fac trei citiri (una la același moment cu a doua), atunci clipul are trei citiri (1500, 2000, 2500), prima neschimbată, și un singur clip.
- Dacă un clip are 4000 de vizualizări la prima citire și 6200 la a doua, atunci devine eligibil.
- Dacă pragul se schimbă la 10000, atunci clipul citit cu 6000 are `BELOW_MIN_VIEWS`; dacă apoi hashtagul se schimbă la „AltTag”, atunci motivele sunt `MISSING_HASHTAG` și `BELOW_MIN_VIEWS`.
- Dacă un clip trece de la 1000 la 90000 de vizualizări cu aprecieri aproape neschimbate, atunci este semnalat (rezultatul are `flagged` 1), moderarea este `flagged`, eligibilitatea este `[FLAGGED]` și jurnalul are un `clip.flagged`; o a treia citire nu îl mai semnalează.
- Dacă un om apasă `clear`, atunci clipul devine `cleared` și eligibil, o nouă citire nu îl semnalează; dacă apoi apasă `remove`, atunci motivul devine `REMOVED_BY_MODERATOR`, o citire nouă nu schimbă asta, iar jurnalul are `clip.reviewed` cu deciziile `clear` și `remove` și actorul `organizator:demo`.
- Dacă decizia se cere pe un clip necunoscut, atunci eșuează; pe un clip nesemnalat cu `clear`, atunci `NOT_FLAGGED`; cu altă decizie, atunci `BAD_DECISION`.
- Dacă furnizorul TikTok aruncă „HTTP 500” și cel Instagram răspunde, atunci rezultatul este `{clips: 1, snapshots: 1, flagged: 0}` și jurnalul are un `campaign.sync_failed` cu textul erorii.
- Dacă lipsește furnizorul pentru un cont, atunci rezultatul este `{0, 0, 0}` și jurnalul are un `campaign.sync_failed`.
- Dacă se citește cu furnizorul simulat la 26 noiembrie, atunci apar cel puțin 2 clipuri, toate ale contului și ale campaniei.
- Dacă fanul înregistrase un clip prin link, atunci după citire clipul are `published_at` și o citire.

### 7.15 Grupul de teste „YouTube real, prin citire”

- Dacă canalul este cel conectat și descrierea conține hashtagurile și codul personal, atunci contul devine verificat și clipul eligibil (9000 de vizualizări).
- Dacă descrierea nu conține codul, atunci contul rămâne neverificat și motivul este `ACCOUNT_NOT_VERIFIED`.
- Dacă videoclipul aparține altui canal (chiar cu codul în text), atunci contul rămâne neverificat, `owner_ok` este fals și motivele conțin `ACCOUNT_NOT_VERIFIED`.

### 7.16 Grupul de teste „date demo pentru Clipuri”

- Dacă se pornește cu datele demo, atunci există o campanie `live` cu titlul „Beach, Please! 2027 · Clipuri”, hashtagurile, pragul 5000, fereastra și cel puțin un material; 14 participanți; toți fanii sintetici cu e-mail pe `example.test`; toate conturile simulate; toate intrările `clip.*`, `campaign.*` și `account.connected` sintetice.
- Dacă se numără conturile TikTok pe fan, atunci exact trei fani au două sau trei conturi TikTok și nimeni nu are mai mult de trei.
- Dacă se numără clipurile, atunci cel puțin 5 au `BELOW_MIN_VIEWS`, cel puțin 15 sunt eligibile, exact unul are `MISSING_HASHTAG`, exact unul este semnalat (cu motivul unic `FLAGGED`), niciun clip nu are mai mult de 3 citiri și jurnalul are un `clip.flagged`.
- Dacă se calculează clasamentul la 26 noiembrie 13:00, atunci are zece locuri, toate cu premiu și vizualizări peste zero, în ordine descrescătoare; proprietarul clipului semnalat are sub 20000 de vizualizări (saltul de 85000 nu se numără).
- Dacă se caută fanul `fan:demo`, atunci codul este `ANDRU27`, `tickets_brought` este 4, are loc, iar `coupons` are `ANDRU27` cu proprietarul `fan:demo`.
- Dacă semănarea se rulează a doua oară, atunci întoarce „nu” și nu schimbă nimic.
- Dacă se numără totalurile din 4.8, atunci sunt 74 de clipuri (47, 17, 10), 172 de citiri, 36 eligibile, 36 sub prag, 1 semnalat, 1 cu etichetă lipsă; clasamentul și tabelul pe conturi sunt cele din 4.8.

### 7.17 Grupul de teste de integrare „clipuri și clasament” (legătura 4)

- Dacă Miruna Lazăr are în demo locul 12 cu 18211 de vizualizări și 0 bilete aduse, atunci un clip al ei de sub prag, citit la 20000 de vizualizări cu 1000 de aprecieri, devine eligibil fără să fie semnalat, ea urcă pe locul 10 cu 38211 de vizualizări și semnalul de moderare rămâne cel de dinainte (un singur clip, cel al lui Vlad).
- Dacă cineva cumpără un bilet cu codul ei personal, atunci „bilete aduse” al ei devine 1; dacă altcineva cumpără fără cod, atunci rămâne 1.
- Dacă acel clip este citit la 400000 de vizualizări cu 20 de aprecieri, atunci este semnalat (`flagged` 1), ea rămâne pe locul 12 cu 18211, iar semnalul din „Ce arde azi” devine „2 clipuri așteaptă moderarea”; după „clear” ea este pe locul 1 cu 418211 și semnalul revine la cel de dinainte.

### 7.18 Grupul de teste de integrare „anti-fraudă și clasament” (legătura 2)

- Dacă Ioana Vasilescu are locul 6 și o încercare de cumpărare din lansare este marcată riscantă (scor de risc la cel puțin 60), atunci rândul ei are locul gol și `held` adevărat, nu mai apare în clasamentul cu limită 50, rămâne în lista participanților, cei de sub ea urcă (Oana Cristea devine a șasea) și apare semnalul „Lansare în desfășurare: 1 încercare oprită”.
- Dacă un om o scoate din risc, atunci Ioana revine pe locul 6, cu `held` fals, iar semnalul dispare.

### 7.19 Grupul de teste „ruta cron”

- Dacă `CRON_SECRET` este gol sau doar spații, atunci răspunsul este 503, cu sau fără antet de autorizare.
- Dacă secretul este configurat și antetul lipsește, este „Bearer gresit”, este doar secretul fără „Bearer”, este „Basic <secret>” sau este secretul urmat de alte caractere, atunci răspunsul este 401.
- Dacă antetul este corect, atunci răspunsul este 200 cu exact cheile `campaigns`, `clips`, `failed`, `flagged`, `snapshots`, `studioFilesRemoved`, toate numere, iar `campaigns` este 1 în datele demo.
- Dacă se compară secrete de lungimi diferite, atunci compararea nu depinde de lungime; antetul „Bearer abc” dă `abc`, „bearer abc” tot `abc`, „Bearer” fără șir și lipsa antetului dau nimic.

### 7.20 Grupul de teste „poarta și accesul”

- Dacă o sesiune de client cere `/campanii/x` sau `/campanii/campaign%3Abeach`, atunci poarta o lasă să treacă; dacă o sesiune de organizator cere `/campanii/x`, atunci poarta răspunde 403 (scenariul de browser 14 verifică și `/campanii/campaign%3Abeach-please-2027-clipuri` pentru client).
- Dacă o cerere fără cookie ajunge la `/api/cron/clipuri`, atunci poarta o lasă să treacă (ruta are secretul ei); `/api/cronx` nu este scutită.
- Dacă se citește lista intrărilor de meniu ale consolei, atunci conține „Clipuri” cu adresa `/consola/clipuri`, nemodificată față de versiunile anterioare.

### 7.21 Scenariul de browser 11 („Bucla”, partea cu campania)

- Dacă un fan intră la `/campanii/campaign%3Abeach-please-2027-clipuri/inscriere`, completează „Cum să te numim în clasament” cu „FanE2E”, „E-mail” cu „fan-e2e@example.test”, „Anul nașterii” cu 1995, bifează acordul și apasă „Înscrie-mă”, atunci vede „Ești înscris ca”.
- Dacă apoi apasă „Pagina ta de participant” și „Ia-mi linkul”, atunci în regiunea „Clipuri oficiale, cu linkul tău” apare un link `/c/<cod>`; comenzile făcute prin el apar la fan în rândul din „Bucla” (comportamentul din modulul 33).

### 7.22 Verificări pentru ecranele din secțiunea 3 (scrise din comportamentul ecranelor)

- Dacă pagina campaniei se deschide pentru campania demo, atunci se văd, în ordine, antetul cu insigna „Campanie deschisă”, butonul „Participă”, cardurile „Premii” și „Regulile, pe scurt”, „Top 10 după views” cu zece rânduri, „Materialul de la organizator” cu trei linkuri.
- Dacă limba este engleza, atunci aceleași pagini folosesc textele EN din secțiunea 3 (de exemplu „Take part”, „Top 10 by views”, „The rules, in short”).
- Dacă pe consolă se apasă „Citește acum” a doua oară la un moment ulterior, atunci mesajul spune câte clipuri și citiri noi s-au scris, iar clasamentul din pagina publică se poate reordona.
- Dacă pe consolă se apasă „Scoate” și se confirmă „Scoate clipul”, atunci cardul dispare din „Clipuri de verificat”, iar cifra „De verificat” scade cu 1.
- Dacă pe telefon se deschide pagina campaniei, atunci butonul „Participă” este fix în josul ecranului.

## 8. Prompt de construcție

Lipește textul de mai jos în asistentul AI, împreună cu acest fișier întreg și cu fișierele de bază numite la început.

> Construiește modulul „Campanii de clipuri (Top 10)” al aplicației Cue Drop, exact după fișierul „Modulul 32: Campanii de clipuri (Top 10)”. Aplicația are deja poarta cu roluri (modulul 01), magazia de date cu jurnal de evenimente (modulul 02), cadrul cu componentele de pagină și limba RO/EN (modulul 03), pornirea cu date demo (modulul 04), magazinul cu cupoane, comenzi și bilete (modulul 24) și contul fanului Frontrow (modulul 26). Folosește stack-ul și convențiile din „02-stack-si-conventii”, aspectul din „03-design”, entitățile din „04-date” și regulile de acces din „05-roluri-si-acces”. Nu scrie cod înainte de a citi secțiunea numită la fiecare pas.
>
> Lucrează în ordinea aceasta și oprește-te după fiecare pas ca să rulezi testele din secțiunea 7:
> 1. Date: cele cinci colecții (`campaigns`, `participants`, `accounts`, `clips`, `snapshots`) cu câmpurile din 4.1 până la 4.5, cele șapte beneficii și premiile implicite (4.6, CMP-06, CMP-07).
> 2. Campania: crearea și modificarea regulilor, cu toate validările și mesajele (CMP-01 până la CMP-10, 5.2, 5.3).
> 3. Înscrierea: vârsta, acordul, profilul de fan, codul personal ca cupon, înscrierea din studio (CMP-11 până la CMP-16, 5.4).
> 4. Conturile și clipurile: interpretarea numelui de cont, verificarea, recunoașterea linkurilor, înregistrarea (CMP-17 până la CMP-21, 5.5, 5.6).
> 5. Eligibilitatea, saltul suspect, semnalarea și decizia unui om (CMP-22 până la CMP-28).
> 6. Furnizorii: generatorul simulat EXACT ca în 5.8 (cifrele din 4.8 trebuie să iasă identic), YouTube real doar cu `YOUTUBE_API_KEY` (6.1, CMP-19, CMP-29), citirea unei campanii (5.7).
> 7. Clasamentul și pagina participantului: totalul, ordinea, locurile, premiile, participanții ținuți, biletele aduse, creșterea (5.9, CMP-30 până la CMP-39, 5.10).
> 8. Semănarea demo (4.8), idempotentă; verifică totalurile (74 de clipuri, 172 de citiri, un clip semnalat) și clasamentul de acolo.
> 9. Ecranele din secțiunea 3: pagina campaniei, înscrierea în trei pași, pagina participantului și `/consola/clipuri`, cu toate textele RO și EN, stările și variantele de telefon.
> 10. Ruta `GET /api/cron/clipuri` (5.12), operațiile GraphQL (5.13), intrările de jurnal și semnalul „clipuri care așteaptă moderarea” (4.9), meniul „Clipuri” în consolă.
>
> Reguli nenegociabile: nu apela nicio rețea în afară de YouTube Data API, și doar cu cheie; tot ce vine din generator este inventat și trebuie etichetat „simulat” pe ecran; vizualizările nu dau puncte și nu dau bani, iar clasamentul este pe vizualizări eligibile; un clip semnalat nu intră în clasament până decide un om; citirile doar se adaugă; locurile și totalurile se calculează la cerere, nu se stochează; textele de interfață se copiază exact din secțiunea 3 (cu diacritice cu virgulă, fără linie lungă de pauză); nu scrie nicio valoare de secret în fișiere sau în documentație.
>
> Scrie teste pentru fiecare linie din secțiunea 7, folosind datele din 4.8. Ai terminat când toate testele trec.

## 9. Prioritate la demo

**Bonus.** Campania de clipuri nu este necesară pentru ca demonstrația să stea în picioare, dar este una dintre cele mai ușor de înțeles pentru un juriu: o pagină cu un Top 10 care se mișcă la „Citește acum”, cu un clip care sare brusc și așteaptă un om. Depinde de contul fanului (modulul 26) doar prin legătura de nume și de cuponul fanului demo; blocul de linkuri de pe pagina participantului este al modulului 33.

| Nivel | Ce intră | Timp estimat cu AI |
|---|---|---|
| Minim | colecțiile și semănarea (14 participanți, 24 conturi, 74 de clipuri și 172 de citiri, cu un generator determinist care păstrează proprietățile din 5.8), eligibilitatea (prag, hashtaguri, fereastră), clasamentul cu premii, pagina publică a campaniei, butonul „Citește acum” în consolă, saltul suspect cu „Păstrează” și „Scoate” | 3 ore |
| Bun | înscrierea în trei pași (vârstă, acord, cod personal ca cupon, biletele aduse), conectarea conturilor și înregistrarea clipurilor după link, pagina participantului cu motivele, formularul de reguli și premii, „Campanie nouă”, engleza completă, jurnalul și semnalul din „Ce arde azi” | plus 3 ore |
| Complet | generatorul exact din 5.8 (cifrele din 4.8), YouTube real cu `YOUTUBE_API_KEY` și verificarea contului prin cod, ruta de citire programată, operațiile GraphQL, înscrierea din studio Frontrow, blocul „Clipuri oficiale, cu linkul tău”, regulile pentru participanți ținuți, toate testele din secțiunea 7 | plus 3 ore |
