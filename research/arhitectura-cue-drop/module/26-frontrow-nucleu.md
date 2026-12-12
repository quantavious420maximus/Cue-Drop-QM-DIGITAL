# Modulul 26: Frontrow, contul fanului, misiuni, panoul organizatorului

Prioritate la demo: **important**. Depinde de: [01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md), [02 Magazia de date](02-magazie-date.md), [24 Magazin de bilete, coș și plată simulată](24-magazin-cos-plata.md) (cumpărătorul, comenzile și biletele din care se vede „Are bilet”). Folosește și: [04 Start, ghid de testare și „Pornește de la zero”](04-start-reset.md) (datele demo și resetarea), [03 Cadrul aplicației](03-cadru-limba-tur.md) (limba RO/EN, componentele de pagină, turul ghidat), [12 Oameni și acces](12-oameni.md) și [14 Acreditări, poarta de acces și oamenii de pe teren](14-acreditari-poarta-teren.md) (acreditările de demo făcute de premiile aprobate), [25 Biletul meu și locația cu acord](25-bilet-locatie.md) (cardul Frontrow de pe pagina biletului), [27 Frontrow: feed, clasament și shop](27-frontrow-feed-shop.md) (feedul cu răspuns la 5 puncte, clasamentul, shop-ul), [28 Frontrow: studioul fanului](28-frontrow-studio-fani.md), [29 Studio pentru artiști](29-studio-artisti.md) (zona artistului, unde artistul propune misiuni), [32 Campanii de clipuri](32-campanii-clipuri.md), [17 Venituri, parteneri și raportul de după eveniment](17-venituri-parteneri-raport.md).

Fișiere de bază de citit înainte: [../02-stack-si-conventii.md](../02-stack-si-conventii.md), [../03-design.md](../03-design.md), [../04-date.md](../04-date.md), [../05-roluri-si-acces.md](../05-roluri-si-acces.md), [../06-integrari.md](../06-integrari.md).

Cum se citește: textele dintre ghilimele „ ” sunt texte de interfață și se copiază exact; unde dicționarul are și varianta englezească, ea urmează după bara oblică sau în rândul „EN”. `<...>` într-un șablon este un loc rezervat, descris în cuvinte. „Misiunea” este o sarcină dată de label pentru un artist; „dovada” este linkul unei postări făcute de fan pe contul lui, în afara aplicației; „jurnalul de puncte” este lista de linii, doar adăugate, din care se calculează orice sold. Numele cu litere mici și liniuță jos (de pildă `base_points`, `de_aprobat`) sunt denumiri de câmpuri sau de valori pe care le alegem noi; nu sunt cod. Atributele `data-testid` sunt date ca să poată fi scrise aceleași teste automate. Numerele de la „Reguli” sunt singura sursă pentru cifre: pragurile, plafoanele și limitele stau într-un singur loc din aplicație (secțiunea 5.7) și nu se repetă ca valori libere.

## 1. Scop

Frontrow este aplicația fanilor a labelului, în aceeași aplicație Cue Drop. Acest modul este nucleul ei: contul fanului, misiunile cu puncte, aprobarea de către organizator și rezultatele. Ce face:

1. **Intrarea fanului fără e-mail și fără parolă.** Un fan își spune numele și primește pe loc un cod de 16 caractere, arătat o singură dată (în aplicație rămâne doar amprenta lui). Cu codul revine. Un cumpărător de bilet intră fără cod, cu contul lui de client: își alege doar un nume de fan.
2. **Un om, un cont.** Un profil Frontrow se leagă de cel mult un cont de client (e-mailul cumpărătorului), iar un cont are cel mult un profil. Legarea nu mută și nu pierde nimic. De aici se știe, din comenzile din magazin, dacă un fan „Are bilet”.
3. **Misiuni.** Organizatorul creează misiuni pentru un artist (tip „creare” sau „invitație”, termen, puncte de bază). Un artist poate propune o misiune pentru actul lui, pe care organizatorul o deschide sau o refuză. Tipul „interacțiune” a fost scos (1 decembrie): rămâne doar ca istoric.
4. **Dovada și aprobarea.** Fanul postează singur, pe contul lui, și lipește linkul. Organizatorul aprobă (punctele de bază intră în jurnal o singură dată) sau respinge cu un motiv pe care fanul îl citește.
5. **Motorul de puncte.** Jurnalul de puncte, doar adăugat; sold, puncte strânse în timp, puncte blocate și disponibile; nivelurile Fan, Superfan, Crew; puncte din vizualizări (un MODEL de demo, nu o măsurătoare) cu plafon pe postare; 150 de puncte pentru cine invită un prieten.
6. **Panoul fanului** (`/frontrow/eu`): puncte, nivel, conturile sociale legate (simulat), contul și biletele, postările lui, misiunile deschise pentru el, cererile de premii, locul în clasamente, linkul de invitație, de unde vin punctele.
7. **Consola Frontrow a organizatorului** (`/consola/frontrow`): coada de aprobare și propunerile artiștilor, misiunile (creare, închidere), feedul (adăugarea postărilor artiștilor), rezultatele cu export CSV pe misiune și pe artist, cererile de premii.

Feedul, clasamentul și shop-ul au modulul lor: [27 Frontrow: feed, clasament și shop](27-frontrow-feed-shop.md). Studioul fanului este în [28 Frontrow: studioul fanului](28-frontrow-studio-fani.md). Aici apar doar locurile în care panoul și consola le găzduiesc.

### Non-scopuri

- Nu se citește nicio rețea socială: nu se postează nimic în numele fanului, nu se cheamă niciun API TikTok, Instagram sau YouTube; vizualizările sunt un MODEL calculat, marcat „MODEL” peste tot unde apar.
- Căile „Cu AI” și „Clipuri tăiate automat” ale unei misiuni de creare se arată, dar nu se pot alege și nu primesc dovezi (vin în tranșa următoare).
- Nu se trimite e-mail, nu există parolă de fan, nu există „am uitat codul”: un cod pierdut înseamnă un profil nou cu un nume nou.
- Nu se editează și nu se șterg misiuni, trimiteri, fani sau linii de jurnal; o decizie luată (aprobare, respingere, refuz) nu se anulează.
- Nu există ajustare manuală a punctelor din interfață; singura linie „ajustare” este cea de pornire din datele demo.
- Nu se emite niciun bilet sau acces real: ce produc premiile aprobate este o acreditare de demo (regulile ei sunt în [27](27-frontrow-feed-shop.md) și [14](14-acreditari-poarta-teren.md)).
- Nu se plătește nimic în bani; punctele nu au valoare în lei.
- Nu se arată niciodată e-mailul unui cumpărător în feed, clasament, fișiere sau consolă; panoul propriu îl arată doar mascat.
- Zona artistului (`/artist/<act>/misiuni`) este descrisă în [29 Studio pentru artiști](29-studio-artisti.md); aici sunt doar regulile de domeniu ale propunerii (secțiunea 5.5).

## 2. Cine îl folosește

Detaliile despre roluri, cookie-uri și poarta de acces sunt în [../05-roluri-si-acces.md](../05-roluri-si-acces.md) și [01 Poarta cu parolă, roluri, coduri QR](01-poarta-roluri-qr.md).

| Rol | Acces | Ce vede și ce face | Limite |
|---|---|---|---|
| Vizitator fără sesiune | redirecționare la pagina cu parolă a aplicației (ca la orice pagină) | nimic din Frontrow înainte de parolă | după parolă (proprietar) vede zona fanului ca „proprietar” |
| Fan cu cod | sesiune de rol „client” al cărei subiect numește profilul (`frontrow:<id fan>`, codificat base64url), 12 ore | tot ce ține de zona fanilor: misiuni, panou, trimite dovezi, răspunde în feed, cere premii | nu deschide consola, `/eu`, `/control`, zona artistului; nu are bilet, comandă sau participant (subiectul nu e niciodată un e-mail) |
| Cumpărător de bilet (client cu e-mail) | sesiune de rol „client” cu cumpărătorul în subiect | intră în Frontrow cu contul, fără cod, după ce își alege un nume; fanul lui este profilul legat de e-mailul lui | un cumpărător fără profil nu este fan până nu apasă „Intră în Frontrow” (panoul îi cere să intre) |
| Artist (sesiune „artist”, subiectul = slug-ul actului) | doar zona actului lui, `/artist/<act>/misiuni` | vede misiunile și postările aprobate ale actului lui, propune misiuni | primește 403 pe `/frontrow`, `/frontrow/eu`, `/consola/frontrow`, pe exportul de rezultate și pe actul altuia |
| Organizator (sesiune „organizator”) | `/consola/frontrow` și exportul `frontrow` | aprobă și respinge postări, deschide sau refuză propuneri, creează și închide misiuni, adaugă postări în feed, actualizează vizualizările, descarcă CSV, decide cereri de premii | primește 403 pe zona fanilor (nu este fan); nu poate propune ca artist |
| Proprietar (sesiunea cu parolă) | tot ce poate organizatorul și, în plus, poate deschide zona fanilor | acționează ca organizator în consolă; în zona fanilor poate intra ca fan cu un nume și un cod | proprietarul nu este un fan: panoul lui cere intrarea |
| Echipă, post, marketing | niciun drum în Frontrow | | 403 |

Regula de acces la pagini: rolul „client” deschide `/frontrow` și tot ce începe cu `/frontrow/` (nu `/frontrowx`, nu `/frontrow/../consola`); rolul „organizator” deschide `/consola/frontrow`; rolul „artist” deschide `/artist/<slug propriu>` și `/artist/<slug propriu>/misiuni`. Orice altă pagină a altui rol primește 403 cu textul din modulul 01 („Rolul tău nu are acces la această pagină.”). Pagina consolei Frontrow pentru un rol care ar trece de poartă, dar nu are dreptul de pagină, se comportă ca o pagină inexistentă.

## 3. Ecrane

<!-- figma-start -->
Figma: fișierul proiectului (https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB). Cadrele acestui modul (12), capturate din aplicația de referință:

- [/frontrow · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=114-2) · 1440x900 · pagina 07 Frontrow
- [/frontrow/eu · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=120-2) · 1440x2655 · pagina 07 Frontrow
- [/frontrow/intra cod · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=113-2) · 1440x900 · pagina 07 Frontrow
- [/frontrow/intra · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=112-2) · 1440x900 · pagina 07 Frontrow
- [/frontrow/misiuni · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=115-2) · 1440x900 · pagina 07 Frontrow
- [/frontrow/misiuni/[id] · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=116-2) · 1440x968 · pagina 07 Frontrow
- [/frontrow · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=124-2) · 375x859 · pagina 07 Frontrow
- [/frontrow/eu · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=130-2) · 375x3195 · pagina 07 Frontrow
- [/frontrow/intra · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=123-2) · 375x812 · pagina 07 Frontrow
- [/frontrow/misiuni · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=125-2) · 375x873 · pagina 07 Frontrow
- [/frontrow/misiuni/[id] · mobile](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=126-2) · 375x1152 · pagina 07 Frontrow
- [/consola/frontrow · desktop](https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB?node-id=35-2) · 1440x1113 · pagina 04 Fani și conținut
<!-- figma-end -->

Toate textele de mai jos există în ambele limbi; limba o alege omul din cadru ([03](03-cadru-limba-tur.md)), implicit RO. Titlul filei browserului este „<titlu> · Cue Drop”, cu titlurile: „Frontrow”, „Intră ca fan” (EN „Enter as a fan”), „Misiuni” („Missions”), „Misiune” („Mission”), „Panoul meu” („My panel”). Un număr de puncte se scrie mereu cu substantivul lui (vezi regula FR-55): „1 punct”, „2 puncte”, „20 de puncte”, „1 point”, „20 points”. Datele se scriu ca „8 iulie 2026” / „8 July 2026”, în ora Bucureștiului.

Datele demo (artiști, fani, misiuni, premii, postări) poartă eticheta „Date demo” / „Demo data” unde apar în carduri.

### 3.0 Cadrul zonei fanilor (navigarea)

Aceeași bară apare deasupra fiecărei pagini `/frontrow...` (în afară de `/consola/frontrow`, care are meniul consolei). Se citește pentru fiecare cerere dacă omul este fan („a intrat”): un fan cu cod, sau un cumpărător al cărui cont are un profil legat.

- **Ecran lat:** pastile sub antet, `nav` cu eticheta „Frontrow”: „Frontrow” (marcată curentă pe `/frontrow` și `/frontrow/intra`), „Misiuni” / „Missions”, „Feed” / „Feed”, „Studio” / „Studio”, „Clasament” / „Leaderboard”, „Shop” / „Shop”; ultima pastilă, „Panoul meu” / „My panel” (curentă doar pe `/frontrow/eu`), apare numai pentru cine a intrat. Cine nu a intrat nu vede nicio pastilă care duce la o pagină ce cere intrarea.
- **Telefon (sub 768 px):** bara de jos (`data-testid="frontrow-tabbar"`, atributul `data-entered` prezent când omul a intrat), cu icoană și text, în ordinea: „Misiuni”, „Feed”, „Studio”, „Clasament” (EN „Board”), „Shop”, apoi „Eu” / „Me” (către `/frontrow/eu`) pentru cine a intrat sau „Intră” / „Enter” (către `/frontrow`, curentă pe `/frontrow` și `/frontrow/intra`) pentru ceilalți. Fila curentă se recunoaște după prefixul adresei (misiuni, feed, studio, clasament, shop); panoul doar la adresa exactă. Pastilele de pe ecranul lat și bara de pe telefon nu se arată în același timp.
- Fiecare filă are `aria-current="page"` când este curentă.

### 3.1 `/frontrow`, pagina de început

Scop: trei fraze despre ce este Frontrow, apoi intrarea. Lățime îngustă, elementele apar pe rând.

De sus în jos:

1. Titlu h1: „Frontrow este aplicația fanilor” / EN „Frontrow is the app for fans” (fraza „Frontrow este aplicația fanilor.” fără punctul final).
2. Două rânduri de subtitlu: „Un label dă misiuni pentru un artist: fă un clip, adu un prieten. În feed răspunzi la postările artiștilor și strângi puncte.” / EN „A label sets missions for an artist: make a clip, bring a friend. In the feed you reply to the artists' posts and earn points.”; „Tu le faci, strângi puncte și urci de la Fan la Superfan și Crew.” / EN „You complete them, earn points and climb from Fan to Superfan to Crew.”
3. Două butoane mari: primar „Intră ca fan” / „Enter as a fan” (duce la `/frontrow/intra`, iar pentru un cumpărător cu sesiune duce la `/frontrow#cont`); secundar „Vezi misiunile” / „See the missions” (duce la `/frontrow/misiuni`).
4. **Secțiunea contului (doar pentru un cumpărător cu sesiune de client; `data-testid="account-step"`).** Dacă contul lui are deja un profil, pagina nu se desenează: redirecționare spre `/frontrow/eu`. Altfel:
   - cardul „oferta de legare” (`data-testid="link-offer"`), doar dacă acest browser a intrat înainte cu un cod ca un profil nelegat și omul nu a spus „Nu acum”: titlul „Ai deja puncte Frontrow în acest browser” / „You already have Frontrow points in this browser”; textul „Profilul „<nume>” are <n puncte>. Îl poți lega de contul tău: nu se mută și nu se pierde nimic, punctele, misiunile și premiile rămân la același profil.” / EN „The profile “<name>” has <n points>. You can tie it to your account: nothing moves and nothing is lost, the points, missions and rewards stay on the same profile.”; buton mare „Leagă punctele de contul tău” / „Link your points to your account”; buton liniștit „Nu acum” / „Not now” (formular separat, fără câmpuri);
   - cardul pasului unic: h2 (id `cont`) „Un singur pas: numele tău de fan” / „One step: your fan name”; „Numele apare în feed și în clasament. Adresa ta de e-mail nu apare niciodată. Nu ai nevoie de alt cod: intri cu contul tău de client.” / EN „The name appears in the feed and the leaderboard. Your e-mail address never does. You need no other code: you come in with your client account.”; „Ești conectat ca <e-mail mascat>.” / „You are signed in as <masked e-mail>.” (forma mascată: prima literă, trei steluțe, domeniul, de pildă „a***@example.test”); câmpul „Numele afișat” / „Display name” (`name="name"`, obligatoriu, 2 până la 40 de caractere, `autocomplete` poreclă, `data-testid="profile-name"`, precompletat cu numele de pe comanda cumpărătorului, vezi FR-47); buton mare „Intră în Frontrow” / „Enter Frontrow”;
   - cardul codului vechi (`data-testid="link-code"`): h2 „Ai un cod mai vechi?” / „Do you have an older code?”; „Dacă ai intrat altă dată cu un nume și un cod, scrie codul aici ca să legi punctele de contul tău. Un cont are un singur profil.” / EN „If you entered before with a name and a code, type the code here to tie your points to your account. An account has one profile.”; câmpul „Codul tău” / „Your code” (`name="code"`, obligatoriu, fără completare automată, litere mari, fără corectură, substituent „ABCD-EFGH-JKLM-NPQR”); buton secundar mare „Leagă cu codul” / „Link with the code”.
5. h2 „Cum merge” / „How it works” și un card cu listă ordonată de trei pași, fiecare cu cerc numerotat, titlu și text: 1 „Alegi o misiune” („Pick a mission”), „Fiecare are un artist, o piesă, un termen și puncte.” / „Each one has an artist, a song, a deadline and points.”; 2 „Postezi tu, lipești linkul” („Post it yourself, paste the link”), „Postezi pe contul tău, în afara aplicației. Noi nu postăm nimic în numele tău.” / „You post on your own account, outside the app. We never post anything in your name.”; 3 „Primești puncte” („Earn points”), „Organizatorul aprobă postarea și punctele intră în contul tău.” / „The organiser approves the post and the points land in your account.”
6. Paragraf: „Poți face misiuni, răspunde la postări în feed, urca în clasament și schimba punctele pe premii. Tot ce vezi aici este demo.” / EN „You can do missions, reply to posts in the feed, climb the leaderboard and swap points for rewards. Everything you see here is a demo.”

Stări: **fără sesiune de cumpărător** (fan cu cod sau vizitator): fără secțiunea contului. **Eroare** la un formular: sub formular, un Notice roșu cu `role="alert"` care conține textele codurilor întoarse, despărțite prin spațiu (vezi 5.9). **Succes:** formularul „Intră în Frontrow” și „Leagă punctele...” duc la `/frontrow/eu`. **Telefon:** o coloană; nicio derulare pe orizontală la 390 px. **Fără drept:** orice rol în afară de client și proprietar primește 403.

### 3.2 `/frontrow/intra`, intrarea fanului cu nume și cod

Scop: un nume și un cod făcut pe loc, sau codul unei vizite anterioare. (Nu este `/intra/<jeton>`, care este intrarea cu cod QR a rolurilor din modulul 01.)

Un cumpărător cu sesiune de client este trimis la `/frontrow` (nu are nevoie de un al doilea cod și nu este delogat din magazin).

De sus în jos:

1. Antet: titlu „Intră ca fan” / „Enter as a fan”, subtitlu „Nu cerem e-mail și nu ai parolă. Îți spui numele, primești un cod pe loc și cu el revii.” / EN „No e-mail and no password. Tell us your name, get a code on the spot, and use it to come back.”
2. Dacă browserul a trecut prin linkul de invitație al unui prieten (cookie de invitație, 5.4): bandă de ton „brand” (`data-testid="invited"`): „Ai venit prin invitația unui prieten. După prima ta postare aprobată, el primește 150 de puncte.” / EN „You came in through a friend's invitation. After your first approved post, they get 150 points.”
3. Card cu formularul de intrare: câmpul „Cum te numești?” / „What is your name?” (`name="name"`, obligatoriu, 2 până la 40, substituent „Prenumele sau o poreclă” / „First name or a nickname”), buton mare „Intră” / „Enter”.
4. h2 „Ai deja un cod?” / „Already have a code?” și card cu formularul de revenire: câmpul „Codul tău” / „Your code” (`name="code"`, obligatoriu, substituent „ABCD-EFGH-JKLM-NPQR”, litere mari automat, fără corectură), buton secundar mare „Revin” / „Come back”.

După o intrare reușită, formularul de nume dispare și apare blocul codului (`data-testid="entry-code"`): titlu „Salvează-ți codul” / „Save your code”; text „Acesta este codul tău. Îl vezi o singură dată și nu îl păstrăm în clar. Fără el nu mai poți intra a doua oară: notează-l sau fă o captură de ecran.” / EN „This is your code. You see it once and we do not keep it in clear. Without it you cannot come back: write it down or take a screenshot.”; codul în patru grupe de patru caractere (de pildă „ABCD-EFGH-JKLM-NPQR”), pe un card, text mare cu spațiere, selectabil dintr-un clic, `aria-live="polite"`; buton mare „Am salvat codul, continuă” / „I saved the code, continue” care duce la `/frontrow/eu`. Codul nu apare în adresă și nu se mai poate reafișa după o reîncărcare.

Erori (Notice roșu, `role="alert"`, sub formularul respectiv): nume prea scurt sau lung: „Numele are nevoie de 2 până la 40 de caractere.” / „The name needs 2 to 40 characters.”; cod necunoscut (și orice cod greșit, de orice formă): „Nu găsim acest cod. Verifică-l sau intră cu un nume nou.” / „We cannot find this code. Check it, or enter with a new name.”; prea multe încercări: „Prea multe încercări greșite. Încearcă din nou peste câteva minute.” / „Too many wrong tries. Try again in a few minutes.”; sesiune de alt rol: „Ești conectat cu alt rol. Folosește parola de proprietar sau o fereastră nouă ca să intri ca fan.” / „You are signed in with another role. Use the owner password or a new window to enter as a fan.”; orice altă eroare: „Nu a mers. Încearcă din nou.” / „That did not work. Try again.” Un cod corect duce direct la `/frontrow/eu` (redirecționare), fără mesaj.

Telefon: o coloană, fără derulare pe orizontală. Fără drept: ca la 3.1.

### 3.3 `/frontrow/misiuni`, lista misiunilor

Public pentru oricine are voie în zona fanilor (nu cere intrarea). Antet: „Misiuni” / „Missions”, subtitlu „Alege una, fă-o în afara aplicației și lipește linkul postării.” / EN „Pick one, do it outside the app and paste the link of your post.” Sub antet, câte un card de misiune pentru fiecare misiune cu verificarea „aprobata” (nu se văd propunerile, nici cele refuzate), în ordinea din FR-17. Fiecare card este un link spre `/frontrow/misiuni/<id>`.

**Cardul de misiune** (folosit și de panou și de consolă; în consolă nu este link și poate avea subsol cu acțiuni): rând de sus: insigna stării (tonuri: deschisă verde, închisă și expirată neutre, propusă galben, refuzată roșu, scoasă neutră) cu textul „Deschisă” / „Open”, „Închisă” / „Closed”, „Expirată” / „Expired”, „Propusă” / „Proposed”, „Refuzată” / „Declined”, „Scoasă” / „Retired”; insigna tipului (ton brand): „Creare” / „Create”, „Interacțiune” / „React”, „Invitație” / „Invite”; insigna „Date demo” când artistul sau misiunea este demo; la dreapta, punctele de bază ca „<n puncte>” (nu pentru o misiune scoasă). Rândul al doilea: titlul misiunii (în EN, titlurile din datele demo se traduc din glosarul din FR-55) și, dacă are link, o săgeată. Rândul al treilea: „Artist: <nume>” + „ · <piesa>” (dacă există) + „ · Termen: <data>” (EN „Deadline: <date>”). Pentru o misiune scoasă: „Acest tip de misiune a fost scos: interacțiunea ușoară stă acum în feed. Misiunea rămâne aici ca istoric și nu mai primește dovezi.” / EN „This type of mission was taken out: light interaction now lives in the feed. The mission stays here as history and takes no more proofs.”

Stări: **gol:** card gol cu titlul „Nu sunt misiuni deocamdată.” / „There are no missions yet.” **Telefon:** carduri una sub alta, fără derulare pe orizontală. **Fără drept:** ca la 3.1.

### 3.4 `/frontrow/misiuni/[id]`, o misiune și trimiterea dovezii

Dacă `id` nu este al unei misiuni cu verificarea „aprobata”, pagina este „nu există” (404): propunerile și refuzurile nu au pagină pentru fani.

De sus în jos:

1. Firimituri: „Misiuni” (link la lista) › titlul misiunii.
2. Antet: titlul misiunii, subtitlu = descrierea (ambele traduse în EN pentru datele demo).
3. Meta: insigna stării, insigna tipului, „Date demo” dacă e cazul; apoi o linie „Artist: <nume> · <piesa> · Termen: <data> · <n puncte>” (EN „Deadline: <date>”; fără puncte la o misiune scoasă); la scoasă, nota de la cardul de misiune.
4. h2 (id `trimite`) „Trimite dovada” / „Send the proof”, apoi **exact una** dintre variante, în ordinea aceasta:
   - misiunea nu este deschisă (închisă, expirată, scoasă): bandă galbenă „Misiunea nu mai primește dovezi.” / „This mission no longer takes proofs.”;
   - omul nu a intrat ca fan: card cu „Intră ca fan ca să trimiți dovada.” / „Enter as a fan to send your proof.” și buton mare „Intră ca fan” către `/frontrow/intra`;
   - fanul are deja o trimitere activă la misiune (în așteptare sau aprobată): card cu „Dovada ta pentru această misiune” / „Your proof for this mission”, insigna stării trimiterii („De aprobat” galben / EN „Waiting”, „Aprobată” verde / „Approved”, „Respinsă” roșu / „Rejected”; o respinsă nu blochează, deci nu apare aici), insigna rețelei („TikTok”, „Instagram”, „YouTube”, „Alt site” / EN „Other site”) cu linkul „Deschide postarea” / „Open the post” (se deschide într-o filă nouă, fără trimiterea referrer-ului și cu `nofollow`), și, dacă așteaptă: „Dovada a intrat la aprobare. Primești punctele când organizatorul o aprobă.” / EN „Your proof is waiting for approval. You get the points when the organiser approves it.”;
   - altfel: cardul formularului (componenta de trimitere, mai jos).
5. După card, doar dacă misiunea e deschisă, omul e fan, nu are trimitere și misiunea are o singură cale: insigna neutră „Conținut propriu” / „Your own content”.

**Formularul de trimitere.** Dacă misiunea are mai multe căi: fieldset cu legenda „Cum o faci” / „How to do it”; câte un radio pentru fiecare cale (nume `way-picker`): „Conținut propriu” (cu textul „Îl filmezi sau îl faci singur, postezi pe contul tău și lipești linkul.” / EN „You film or make it yourself, post it on your own account and paste the link.”), „Cu AI” / „With AI” („Aplicația îți propune un text, o idee și un montaj.” / „The app suggests a text, an idea and an edit.”), „Clipuri tăiate automat” / „Clips cut automatically” („Aplicația taie momente din videoclipul oficial al artistului.” / „The app cuts moments from the artist's official video.”). Căile care nu sunt gata sunt dezactivate și au insigna „Vine în tranșa următoare” / „Comes in the next tranche”. Textul căii alese se arată sub ea. Selecția inițială este prima cale gata. Dacă măcar o cale nu e gata, un paragraf (`data-testid="soon-note"`): „Această cale nu este gata. Nu există încă niciun text sau montaj generat și nu afișăm nimic inventat. Poți face misiunea chiar acum cu conținut propriu.” / EN „This way is not ready. There is no generated text or edit yet and we show nothing made up. You can do the mission right now with your own content.”

Dacă calea aleasă este gata (singura gata este „propriu”): formular cu câmpurile ascunse `mission` (id-ul misiunii) și `way`; câmpul „Linkul postării” / „Link of the post” (`name="link"`, tip url, tastatură url, obligatoriu, cel mult 500 de caractere, fără completare automată, substituent „https://www.tiktok.com/@numele-tau/video/...” / EN „https://www.tiktok.com/@your-name/video/...”); două rânduri de ajutor: „Acceptăm linkuri de la orice site; le marcăm pe cele de TikTok, Instagram și YouTube.” / EN „Links from any site are accepted; we mark the ones from TikTok, Instagram and YouTube.” și „Postezi tu, pe contul tău. Aplicația nu postează nimic în numele tău.” / EN „You post it yourself, on your own account. The app never posts anything in your name.”; o bară lipită jos (pe telefon rămâne deasupra barei de file) cu butonul mare „Trimite dovada” / „Send the proof”, dezactivat cât rulează acțiunea. Succes: bandă verde `role="status"` cu „Dovada a intrat la aprobare. Primești punctele când organizatorul o aprobă.”; pagina se reîncarcă și arată cardul „Dovada ta pentru această misiune”.

Erori (Notice roșu `role="alert"`): „Lipește linkul postării.” / „Paste the link of your post.”; „Linkul este prea lung.” / „The link is too long.”; „Asta nu pare o adresă web. Copiază linkul întreg al postării.” / EN „That does not look like a web address. Copy the full link of the post.”; „Sunt acceptate doar linkuri care încep cu http sau https.” / EN „Only links that start with http or https are accepted.”; „Misiunea nu mai primește dovezi.”; „Calea aleasă nu este permisă la această misiune.” / „The chosen way is not allowed for this mission.”; „Această cale vine în tranșa următoare. Folosește conținut propriu.” / „This way comes in the next tranche. Use your own content.”; „Ai trimis deja o dovadă la această misiune.” / „You already sent a proof for this mission.”; „Intră mai întâi ca fan.” / „Enter as a fan first.”; „Rolul tău nu poate face asta.” / „Your role cannot do this.”; „Misiunea nu există.” / „This mission does not exist.” Ordinea verificărilor este în 5.4.

Telefon: o coloană, butonul de trimitere în bara de jos, fără derulare pe orizontală.

### 3.5 `/frontrow/eu`, panoul fanului

Scop: tot ce are fanul într-un loc. Lățime îngustă. Se recitesc toate datele la fiecare cerere.

**Fără fan** (omul nu a intrat, sau este proprietar, sau un cumpărător fără profil): antet „Panoul meu”, subtitlu „Intră ca fan ca să-ți vezi panoul.” / EN „Enter as a fan to see your panel.” și butonul mare „Intră ca fan” către `/frontrow/intra`. (Un rol de personal, artist sau organizator primește 403 înainte de pagină.)

**Cu fan**, de sus în jos:

1. Antet h1 „Salut, <nume>” / „Hi, <name>”, subtitlu „Panoul meu” / „My panel”.
2. Patru plăci de cifre (un rând): „Puncte” / „Points” (soldul; detaliu „Soldul tău, din jurnalul de puncte” / „Your balance, from the points journal”), „Nivel” / „Level” (Fan, Superfan sau Crew; detaliu „Puncte strânse: <n>” / „Points earned: <n>”), „Blocate” / „Held” (detaliu „Puncte promise unor cereri de premii în așteptare” / „Points promised to reward requests that are waiting”), „Disponibile” / „Available” (detaliu „Sold minus blocate: ce poți cheltui acum” / „Balance minus held: what you can spend now”). Numerele au separatorul de mii al limbii.
3. Card de progres: bară de progres (eticheta „Nivel”, valoare = raportul din FR-31), apoi (`data-testid="to-next"`) „Încă <n puncte> până la <Nivel>” / EN „<n points> more to <Level>” sau, la nivelul cel mai înalt, „Ești la cel mai înalt nivel.” / „You are at the highest level.”; și „Nivelul se ține după ele, nu după sold” / „Your level follows these, not the balance”.
4. h2 (id `leaga-contul`) „Leagă contul” / „Link your account” și card (`data-testid="social-links"`): „Leagă un cont TikTok, Instagram sau YouTube, ca să putem număra răspunsurile și vizualizările. Scrii doar numele contului.” / EN „Link a TikTok, Instagram or YouTube account, so we can count the replies and views. You only type the account name.”; fără conturi: „Niciun cont legat încă.” / „No account linked yet.” (`data-testid="links-none"`); cu conturi: listă (`links-list`) cu câte un rând `data-testid="link-<tiktok|instagram|youtube>"`: „<Rețea>: @<mâner>” și „legătură simulată în demo: niciun cont real nu e legat, nicio cifră reală nu e citită” / EN „simulated link in the demo: no real account is linked, no real figure is read”; apoi formularul „Leagă contul” (rețea, mâner, buton), a cărui regulă este în [27](27-frontrow-feed-shop.md).
5. h2 (id `contul`) „Contul tău” / „Your account” și card (`data-testid="account"`):
   - **legat:** insigna verde „Legat de contul de client” / „Tied to your client account” și insigna „Are bilet” / „Ticket holder” (ton brand) sau „Fără bilet” / „No ticket” (neutră) (`data-testid="account-holder"`); „Profilul tău Frontrow este legat de contul de client <e-mail mascat>.” / EN „Your Frontrow profile is tied to the client account <masked e-mail>.” (`data-testid="account-mail"`); „Punctele, misiunile și premiile sunt ale acestui cont. Adresa de e-mail nu apare niciodată în feed, în clasament sau în fișierele organizatorului.” / EN „Points, missions and rewards belong to this account. The e-mail address never appears in the feed, the leaderboard or the organiser files.” Dacă contul are bilete și cel care privește este chiar cumpărătorul legat: listă (`account-tickets`) cu linkuri „Biletul meu: <nume> (<cod de bare>)” / EN „My ticket: <name> (<barcode>)” către `/bilet/<cod de bare>`; dacă are bilete dar privește un fan cu cod: „Biletele contului: <n>. Intră în contul de client ca să le deschizi.” / EN „Tickets on the account: <n>. Sign in to the client account to open them.”; fără bilete: „Contul nu are încă niciun bilet. Fără bilet poți face misiuni, dar unele premii cer bilet.” / EN „The account has no ticket yet. Without one you can do missions, but some rewards ask for a ticket.” și linkul „Mergi la contul de client” / „Go to the client account” către `/demo/client`. Dacă browserul a intrat și cu un cod ca alt profil nelegat: bandă galbenă (`data-testid="two-profiles"`): „În acest browser ai intrat și cu un cod, ca „<nume>” (<n puncte>). Contul tău are deja profilul de mai sus, iar un cont are un singur profil. Punctele celor două nu se unesc și nu se pierd: fiecare rămâne la profilul lui. Profilul vechi se deschide în continuare cu codul lui, într-o fereastră separată.” / EN „In this browser you also entered with a code, as “<name>” (<n points>). Your account already has the profile above, and an account has one profile. The points of the two are not merged and not lost: each stays on its own profile. The old profile still opens with its code, in a separate window.”
   - **nelegat:** insigna neutră „Nelegat de un cont de client” / „Not tied to a client account”; „Intri cu codul tău, iar profilul nu este legat de un cont de client.” / EN „You come in with your code, and the profile is not tied to a client account.”; (`data-testid="account-howto"`) „Ca să legi punctele de un cont: cumperi un bilet (sau intri ca client) în același browser, apoi deschizi Frontrow și alegi „Leagă punctele de contul tău”. Nu se mută și nu se pierde nimic.” / EN „To tie your points to an account: buy a ticket (or sign in as a client) in the same browser, then open Frontrow and choose “Link your points to your account”. Nothing moves and nothing is lost.”; buton secundar „Mergi la contul de client”.
6. h2 „Postările mele” / „My posts”: gol: starea goală „Nu ai trimis nimic încă. Alege o misiune și începe.” / „You have not sent anything yet. Pick a mission and start.” cu butonul „Misiuni” către `/frontrow/misiuni`; altfel un card pe trimitere, cea mai nouă prima: insigna stării, insigna artistului, titlul misiunii, insigna rețelei și „Deschide postarea”; la respinsă, bandă roșie „Motiv: <motivul>” / „Reason: <reason>”; la aprobată: „Vizualizări: <n sau “-”>” cu insigna „MODEL” (cu explicația „Vizualizările sunt un model de demo, nu cifre citite de pe o rețea. Se vor lega de cifre reale mai târziu.” / EN „Views are a demo model, not numbers read from a network. They will be tied to real numbers later.”) și „ · Puncte aduse: <n>” / „Points earned: <n>” (puncte de bază plus puncte din vizualizări ale acelei trimiteri); data trimiterii. Dacă există măcar una aprobată, sub listă apare explicația despre MODEL.
7. h2 „Misiuni deschise pentru tine” / „Open missions for you”: carduri de misiune (link) pentru misiunile deschise la care fanul nu are trimitere activă; gol: „Ai trimis la toate misiunile deschise.” / „You have sent a proof to every open mission.”
8. h2 (id `cereri`) „Cererile mele de premii” / „My reward requests”: gol: starea goală „Nu ai cerut niciun premiu încă.” / „You have not asked for a reward yet.” cu butonul „Vezi shop-ul” / „See the shop”; altfel (`data-testid="requests"`) câte un card `request-<id>` cu insigna („Primit pe loc” pentru auto; altfel „În așteptare” / „Waiting”, „Aprobată” / „Approved”, „Refuzată” / „Refused”), suma („<n puncte> blocate” / „held”, „cheltuite” / „spent”, „întoarse” / „returned”), numele premiului, motivul refuzului („Motiv: ...”) și, la premiile aprobate care deschid acces, acreditarea de demo (`demo-accreditation`) sau nota „Acreditarea de demo nu a fost emisă pentru această cerere.” (`demo-accreditation-none`). Regulile cererilor și ale acreditării sunt în [27](27-frontrow-feed-shop.md) și [14](14-acreditari-poarta-teren.md).
9. h2 „Locul meu în clasamente” / „My place on the leaderboards”: gol: „Nu ai încă puncte la niciun artist.” / „You have no points for any artist yet.”; altfel card (`data-testid="ranks"`) cu câte un rând pe artist la care are puncte: „<Artist>: Locul <r> din <n>, cu <p puncte>” / EN „<Artist>: Place <r> of <n>, with <p points>” (clasamentul total al artistului, vezi [27](27-frontrow-feed-shop.md)).
10. h2 „Linkul tău de invitație” / „Your invitation link” și card (`data-testid="referral"`): adresa completă `<origine>/frontrow/r/<cod>` (`data-testid="ref-link"`, selectabilă); butonul secundar „Copiază linkul” / „Copy the link” (`data-testid="ref-copy"`) care, după o copiere reușită, scrie „Copiat” / „Copied” pe buton și „Linkul a fost copiat.” / „The link was copied.” (`data-testid="ref-copy-status"`, `role="status"`) timp de 4 secunde; dacă browserul refuză clipboardul, linkul se selectează și rândul spune „Nu am putut copia. Linkul e selectat: copiază-l manual.” / EN „It could not be copied. The link is selected: copy it by hand.”; „Trimite-l unui prieten. Când intră prin el și primește prima postare aprobată, tu primești 150 de puncte, o singură dată pentru fiecare prieten. Nu te poți invita singur.” / EN „Send it to a friend. When they come in through it and get their first approved post, you get 150 points, once for each friend. You cannot invite yourself.”; (`data-testid="ref-count"`) „Prieteni intrați prin link: <n>. Cu prima postare aprobată: <m>.” / EN „Friends who came in through the link: <n>. With a first approved post: <m>.” Origine = gazda paginii (antetele `x-forwarded-host` sau `host`; schema `x-forwarded-proto`, altfel `http` pentru gazde locale și `https` în rest).
11. h2 „De unde vin punctele” / „Where my points come from” cu „Ultimele 20 de înregistrări din jurnalul de puncte. Orice punct vine dintr-o înregistrare.” / EN „The latest 20 entries of the points journal. Every point comes from an entry.”; gol: „Încă nicio înregistrare.” / „No entries yet.”; altfel card (`data-testid="journal"`) cu rânduri `journal-line`, cele mai noi primele (ordinea după număr de secvență descrescător), fiecare cu: motivul („Postare aprobată” / „Approved post”, „Vizualizări (model)”, „Puncte de pornire demo”, „Apreciere în feedul de dinainte”, „Comentariu în feedul de dinainte”, „Răspuns la o postare din feed”, „Bonus de clasament, locul <r>”, „Prieten invitat”, „Premiu luat”), sub el „<artist> · <titlul misiunii sau al postării sau al premiului> · <numele fanului/prietenului>” (doar părțile care există), data, iar la dreapta delta cu semn: „+<n>” (ton pozitiv) sau „-<n>” (ton negativ).
12. Dacă profilul are cod (nu e legat prin cont): card „Intrarea ta” / „Your entry”: „Ți l-am arătat o singură dată, la intrare, și nu îl păstrăm în clar. Dacă l-ai pierdut, intră din nou cu un nume nou.” / EN „We showed it once, at entry, and we do not keep it in clear. If you lost it, enter again with a new name.”
13. Formular „Ieși” (`data-testid="leave"`, buton liniștit): „Ieși” / „Sign out” pentru un fan cu cod; „Înapoi la contul de client” / „Back to the client account” pentru un cumpărător (cu nota „Rămâi conectat la contul tău de client. Data viitoare Frontrow se deschide direct.” / EN „You stay signed in to your client account. Next time Frontrow opens directly.”).

Telefon: o coloană, acreditarea (QR și cod) se citește la 390 px fără derulare pe orizontală. Limba schimbă etichetele; textele datelor demo se traduc prin glosar (FR-55).

### 3.6 `/consola/frontrow`, consola organizatorului

Pagina este pentru organizator și proprietar (altfel „nu există”, vezi secțiunea 2). Se citește cu filtrul `vedere` din adresă: `coada` (implicit), `misiuni`, `feed`, `rezultate`, `premii`; o valoare necunoscută înseamnă `coada`. Fiecare filă este o adresă (`/consola/frontrow?vedere=<fila>`), fără stare ascunsă.

Antet: „Frontrow”, subtitlu = prima frază „Coada de aprobare, misiunile și rezultatele.” / EN „The approval queue, the missions and the results.”, urmată de o parte pliată „Despre această pagină” / „About this page” care conține a doua frază „Fanii, artiștii și misiunile sunt inventate, pentru demo.” / EN „The fans, artists and missions are invented, for the demo.” și nota „„Are bilet” se calculează din comenzile din magazin ale contului de client legat de fan. Fanul nu îl poate scrie el.” / EN „“Ticket holder” is worked out from the shop orders of the client account tied to the fan. The fan cannot type it.”; în dreapta antetului, butonul secundar „Misiune nouă” / „New mission” către `?vedere=misiuni`.

Sub antet: rând de patru cifre (numere, nu linkuri): „Postări de aprobat” / „Posts to approve” (numărul trimiterilor în așteptare), „Propuneri de la artiști” / „Proposals from artists” (numărul propunerilor în așteptare), „Misiuni deschise” / „Open missions”, „Postări în feed” / „Posts in the feed”. Apoi o notă permanentă: „Vizualizările sunt un model de demo, nu cifre citite de pe o rețea. Se vor lega de cifre reale mai târziu.” Apoi filele (cu eticheta „Organizator” / „Organiser”): „De aprobat” / „To approve” (cu „ (<n>)” când suma trimiterilor și a propunerilor în așteptare este mai mare ca 0), „Misiuni” / „Missions”, „Feed” / „Feed”, „Rezultate” / „Results”, „Premii” / „Rewards” (cu „ (<n>)” când sunt cereri în așteptare); fila curentă are `aria-current="page"`.

#### 3.6.1 Fila „De aprobat” (`coada`)

Elementul rădăcină al filei are atributul `data-tour="frontrow"` (ancora pasului „Frontrow” din turul ghidat), iar `data-tour-empty="true"` când nu e nicio trimitere și nicio propunere. Conținut:

1. Rând: „Cea mai veche postare e prima. Aprobarea scrie punctele de bază o singură dată.” / EN „The oldest post comes first. Approving writes the base points once.”
2. Gol: starea goală „Nicio postare de aprobat.” / „No posts waiting for approval.” Altfel, câte un card `data-testid="queue-item"` pentru fiecare trimitere „de_aprobat”, cele mai vechi primele: numele fanului, insigna „Are bilet” / „Fără bilet” (`data-testid="holder-badge"`), titlul misiunii și „ · <Artist>”, insigna rețelei și „Deschide postarea”, „Trimisă <data>” / „Sent <date>”, apoi rândul de decizie: butonul „Aprobă” / „Approve” (trimite imediat) și un „Respinge” / „Reject” care deschide un câmp „Motivul respingerii” / „Reason for the rejection” (zonă de text, 2 rânduri, obligatoriu, 3 până la 280 de caractere, substituent „Ce trebuie schimbat?” / „What needs to change?”) și butonul destructiv „Respinge postarea” / „Reject the post”. Succes: „Aprobată. Punctele au intrat în jurnal.” / EN „Approved. The points are in the journal.” sau „Respinsă. Fanul vede motivul.” / „Rejected. The fan sees the reason.”; după reîncărcare cardul dispare din coadă.
3. h2 „Propuneri de la artiști” / „Proposals from artists”; gol: „Nicio propunere de aprobat.” / „No proposals to approve.”; altfel pentru fiecare propunere (cele mai vechi primele) un bloc `data-testid="proposal"` cu cardul de misiune (stare „Propusă”) și în subsol butoanele „Deschide misiunea” / „Open the mission” (aprobă propunerea) și „Refuză” / „Decline”. Aceste două acțiuni nu afișează mesaj; la reîncărcare propunerea dispare din listă.

#### 3.6.2 Fila „Misiuni” (`misiuni`)

1. h2 „Misiune nouă” / „New mission” și un card cu formularul de creare. Câmpuri, în ordine: „Artist” / „Artist” (listă cu toți artiștii, prima selectată), „Titlu” / „Title” (obligatoriu, 3 până la 80), „Descriere” / „Description” (zonă de text, 3 rânduri, cel mult 500), „Piesa” / „Song” (cel mult 80), pe un rând cu două coloane: „Termen (ultima zi)” / „Deadline (last day)” (dată, obligatoriu, nu mai devreme de ziua de azi după UTC) și „Puncte de bază” / „Base points” (număr întreg, 1 până la 1000, pas 1, implicit 100); „Tip” / „Type” (listă: „Creare” / „Create” implicit, „Invitație” / „Invite”; tipul „Interacțiune” nu este în listă); fieldset „Căi permise (doar la creare)” / „Allowed ways (creation only)” cu trei căsuțe „Conținut propriu” (bifată implicit), „Cu AI”, „Clipuri tăiate automat”; buton mare „Creează misiunea” / „Create the mission”. Succes: bandă verde „Misiunea a fost creată.” / „The mission was created.” Erori (roșu, `role="alert"`, toate la un loc): „Titlul are nevoie de 3 până la 80 de caractere.” / „The title needs 3 to 80 characters.”, „Descrierea este prea lungă.”, „Numele piesei este prea lung.”, „Alege un artist.”, „Alege tipul misiunii.”, „Termenul trebuie să fie o zi din viitor.” / „The deadline must be a day in the future.”, „Punctele de bază: un număr întreg de la 1 la 1000.” / „Base points: a whole number from 1 to 1000.”, „Alege cel puțin o cale de a face misiunea.” / „Allow at least one way of doing the mission.”, „Rolul tău nu poate face asta.”
2. h2 „Misiunile” / „The missions”: pentru fiecare misiune aprobată (ordinea din FR-17) cardul de misiune (fără link); dacă este „Deschisă”, dedesubt butonul secundar mic „Închide misiunea” / „Close the mission” (fără mesaj; după reîncărcare cardul arată „Închisă”).
3. h2 „Zona fiecărui artist” / „The area of each artist”: listă de linkuri „Deschide zona lui <nume>” / „Open the area of <name>” către `/artist/<slug>/misiuni` ([29](29-studio-artisti.md)).

#### 3.6.3 Fila „Feed” (`feed`, `data-testid="console-feed"`)

Postările artiștilor care apar în feedul fanilor; regulile adăugării (https, gazde permise, cel mult 140 de caractere, linkuri duplicate refuzate) sunt în [27 Frontrow: feed, clasament și shop](27-frontrow-feed-shop.md). Aici: textul „Postările artiștilor care apar în feedul fanilor: un link de pe TikTok, Instagram sau YouTube, artistul și un text scurt. Rețeaua se alege singură după adresă.”; h2 „Adaugă o postare” / „Add a post”; formular cu „Artist” (listă), „Linkul postării (https)” (`data-testid="feed-url"`, tip url, obligatoriu, cel mult 500), ajutorul „Doar tiktok.com, instagram.com, youtube.com sau youtu.be, și www., m. sau vm. în față.”, „Text (cel mult 140 de caractere)” (`data-testid="feed-caption"`), butonul „Adaugă în feed” / „Add to the feed”; succes „Postarea e în feed.” / „The post is in the feed.”; h2 „În feed acum” / „In the feed now” cu rânduri `data-testid="feed-post-row"` (cele mai noi primele): insigna rețelei, numele artistului, „Date demo” dacă e demo, textul, linkul (filă nouă); gol: „Nicio postare a artiștilor încă.” / „No artist post yet.”

#### 3.6.4 Fila „Rezultate” (`rezultate`)

1. „Pe fiecare misiune. Vizualizările sunt un model de demo.” / EN „Per mission. Views are a demo model.”
2. Pentru fiecare misiune aprobată (ordinea din FR-17, nu cea a stării): titlul; rândul „Cei mai activi fani:” / „Most active fans:” (`data-testid="result-fans"`) cu până la trei fani, fiecare `data-testid="result-fan"`: „<nume> · <puncte>” și insigna „Are bilet” / „Fără bilet”, sau „Încă niciun punct dat.” / „No points given yet.”; patru plăci: „Postări” / „Posts” (toate trimiterile), „Aprobate” / „Approved” (cu detaliul „<n> de aprobat · <m> respinse” / EN „<n> waiting · <m> rejected”, cu litere mici după etichetă), „Vizualizări (model)” / „Views (model)” (suma vizualizărilor modelului pentru trimiterile aprobate, cu detaliul „MODEL”), „Răspunsuri în feed” / „Replies in the feed” (cu detaliul „verificare simulată în demo” / „check simulated in the demo”).
3. h2 „Pe fiecare artist” / „Per artist” și textul „La sfârșitul unei săptămâni: locul 1 primește 500 de puncte, locul 2 300, locul 3 150. Se acordă o singură dată pe artist și săptămână și intră în jurnal cu locul din acel moment.” / EN „At the end of a week: place 1 gets 500 points, place 2 300, place 3 150. It is granted once per artist and week and goes into the journal with the place held at that moment.”; pentru fiecare artist un card `data-testid="artist-results-<slug>"` cu: numele, blocul `feed-totals-<slug>` (plăci: „Postări în feed”, „Răspunsuri în feed”, „Puncte”) și, pentru săptămâna curentă și cea dinainte, un bloc `bonus-<slug>-<cheie săptămână>` cu primii trei din săptămână și butonul „Acordă bonusul” / „Grant the bonus”. Acest bloc (bonusul de clasament) este descris în [27](27-frontrow-feed-shop.md); aici se păstrează doar locul lui în pagină. Chei de săptămână: `2026-W49` etc. (FR-56); săptămâna se scrie ca interval („30 nov. - 6 dec. 2026” / EN „30 Nov - 6 Dec 2026”).
4. Nota „Răspunsurile se confirmă prin verificare simulată în demo și depind de conturi legate simulat: niciun cont real nu e legat, nicio cifră reală nu e citită.” / EN „Replies are confirmed by a check simulated in the demo and depend on simulated linked accounts: no real account is linked, no real figure is read.”
5. Formular „Actualizează vizualizările (model)” / „Update the views (model)” (buton secundar) cu nota „Aduce numărul model la ora de acum și scrie în jurnal punctele câștigate din vizualizări, cu plafon pe postare.” / EN „Brings the model number up to now and writes the points earned from views to the journal, with the cap per post.” Succes: „Gata. Puncte noi din vizualizări: <n>.” / EN „Done. New points from views: <n>.”
6. Cardul de export (`data-testid="frontrow-csv"`): h2 „Exportă rezultatele” / „Export the results”; „Un fișier CSV pentru Excel, cu postări, aprobate, vizualizări, puncte date, cei mai activi fani și, pentru ei, dacă au bilet (da sau nu). Vizualizările sunt un model, iar datele sunt de demo: fiecare rând o spune.” / EN „A CSV file for Excel, with posts, approved, views, points given, the most active fans and, for them, whether they hold a ticket (yes or no). The views are a model and the data is demo: every row says so.”; două linkuri de descărcare: „Descarcă CSV: pe misiune” / „Download CSV: per mission” (`data-testid="frontrow-csv-pe-misiune"`, către `/consola/export/frontrow/pe-misiune`) și „Descarcă CSV: pe artist” / „Download CSV: per artist” (`data-testid="frontrow-csv-pe-artist"`, către `/consola/export/frontrow/pe-artist`), amândouă cu atributul de descărcare. Formatul exact este în 5.8.

#### 3.6.5 Fila „Premii” (`premii`)

Cererile de premii și stocul; regulile sunt în [27](27-frontrow-feed-shop.md). Pagina așază: textul „Cererile de premii în așteptare, cea mai veche prima. Aprobarea scade punctele blocate; refuzul le întoarce, cu un motiv pe care fanul îl citește.”; gol „Nicio cerere de premiu în așteptare.” sau carduri `request-item` cu „<fan> cere: <premiu>”, insigna „Are bilet”, costul și data, butoanele „Aprobă cererea” și „Refuză”; h2 „Stocul” cu rânduri `stock-<id premiu>` („<premiu>: <n> din <max> pe stoc”) și comutatorul „Doar pentru posesori de bilet”; h2 „Ultimele decizii” cu ultimele 10 cereri decise (fără cele primite pe loc).

Stări comune ale consolei: **încărcare:** schelet de pagină. **Telefon:** filele derulează lateral; cardurile una sub alta; fără derulare a paginii pe orizontală. **Fără drept:** „nu există” (404) pentru un rol care nu are dreptul de pagină. **Engleză:** nicio linie lungă (nicio liniuță lungă) în text (testat).

### 3.7 `/frontrow/r/<cod>`, linkul personal de invitație (rută, fără ecran)

Rută GET care răspunde mereu cu o redirecționare 303 către `/frontrow/intra`, cu antetul `Cache-Control: no-store`. Dacă `<cod>`, după normalizare (litere mari, doar litere și cifre), are exact 7 caractere și aparține unui fan, pune cookie-ul de invitație (5.4); altfel nu pune nimic (nu se spune dacă un cod există).

### 3.8 Cardul Frontrow din paginile clientului

Pe `/demo/client` ([24](24-magazin-cos-plata.md)) și pe pagina biletului ([25](25-bilet-locatie.md), doar pentru o sesiune cu cumpărător) stă un card `data-testid="client-frontrow"`, în patru forme:

| Situație | Conținut |
|---|---|
| Fan cu profil (cumpărător cu profil legat sau fan cu cod) | titlul „Frontrow: punctele tale” / „Frontrow: your points”; doar pentru un cumpărător: insigna „Are bilet” (brand) sau „Fără bilet” (neutră); `data-testid="client-frontrow-points"`: „<n puncte> · nivel <Nivel>” / EN „<n points> · level <Level>”; butoanele secundare „Vezi misiunile” (către `/frontrow/misiuni`), „Panoul meu Frontrow” (către `/frontrow/eu`) și, dacă are cel puțin o acreditare de demo, „Acreditarea ta Frontrow” (`data-testid="client-frontrow-accred"`, către `/frontrow/eu#cereri`) |
| Cumpărător fără profil | titlul „Frontrow: misiuni pentru fani, cu puncte”; „Fără alt cod: alegi un nume de fan și faci prima misiune. Punctele rămân legate de contul tău de client.”; dacă acest browser a intrat înainte cu un cod (și oferta nu a fost refuzată): „Ai puncte Frontrow mai vechi în acest browser. Poți să le legi de contul tău.” (`data-testid="client-frontrow-offer"`) și butonul „Leagă punctele de contul tău”; altfel butonul „Deschide Frontrow” către `/frontrow` |
| Altă sesiune (vizitator, sau orice sesiune care nu este fan și nu este cumpărător) | titlul „Frontrow: misiuni pentru fani, cu puncte”; „Intri cu un nume, primești un cod de o singură folosire, faci misiuni pentru artiști și aduni puncte pentru premii. Totul e demo: nu se postează nimic pe rețele reale.” și butonul „Deschide Frontrow” |
| Pagina biletului, sesiune fără cumpărător | nu se desenează nimic |

Cardul se desenează după fanul sesiunii, indiferent de calea de intrare: un fan cu cod și un cumpărător cu profil legat văd aceeași formă „cu profil”, fără insignă de bilet pentru fanul cu cod.

## 4. Date

Toate înregistrările Frontrow stau într-o singură colecție, `frontrow` (modulul [02](02-magazie-date.md), nr. 68), în rânduri cu cheia `<fel>:<id>`, plus un singur rând `meta`. Felurile de rânduri: `artist`, `fan`, `mission`, `submission`, `journal`, `reaction` (istoric), `feedpost`, `sociallink`, `reply`, `reward`, `request`, `referral`, `binding`, `meta`. Colecția `outbox` (intențiile către platformă) este scrisă de decizia unui premiu-bilet (vezi [27](27-frontrow-feed-shop.md) și [02](02-magazie-date.md)). Câmpurile se scriu în snake_case în magazie. Valorile momentelor sunt instante ISO 8601 în UTC (de pildă „2026-12-01T10:00:00.000Z”). Entitățile comune (cumpărători, comenzi, bilete) sunt în [../04-date.md](../04-date.md).

Regula de scriere (FR-60): o funcție de domeniu primește starea întreagă și întoarce o stare nouă; în magazie se scriu numai rândurile schimbate, după id; nimic nu se șterge, o înregistrare doar se adaugă sau se înlocuiește.

### 4.1 `artist`

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text `a-<număr>` | da | cheia rândului: `artist:a-1` | `a-1` |
| `slug` | text | da | adresa zonei artistului, `/artist/<slug>`; este și subiectul sesiunii de artist | `sera-voinic` |
| `name` | text | da | numele afișat | „Sera Voinic” |
| `demo` | adevărat/fals | da | date inventate, se marchează „Date demo” | adevărat |

### 4.2 `fan`

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text `f-<număr>` | da | id-ul fanului; următorul se ia ca „cel mai mare număr existent + 1” | `f-6` |
| `name` | text, 2 până la 40 de caractere după normalizare | da | numele afișat în feed, clasamente, consolă; nu este unic și nu se caută niciodată | „Corina D.” |
| `code_hash` | text hexazecimal de 64 de caractere, sau gol | da | amprenta SHA-256 a codului de intrare (FR-39); gol pentru fanii demo și pentru profilurile făcute prin cont: ei nu pot fi deschiși cu cod | `9f2c...` (64 de caractere) |
| `created_at` | instantă | da | momentul intrării; intră în codul linkului de invitație (FR-34) | „2026-12-01T10:00:00.000Z” |
| `demo` | adevărat/fals | da | fals pentru fanii reali | fals |

### 4.3 `mission`

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text `m-<număr>` | da | id-ul misiunii | `m-5` |
| `artist_id` | text | da | actul pentru care e misiunea | `a-1` |
| `title` | text, 3 până la 80 (după tăierea spațiilor) | da | titlul | „Un clip nou” |
| `description` | text, cel mult 500 | da (poate fi gol) | descrierea | „” |
| `song` | text, cel mult 80 | da (poate fi gol) | piesa | „Lumini de neon” |
| `deadline` | instantă | da | de la acest moment misiunea nu mai primește dovezi; din formular = 23:59 în ora Bucureștiului a zilei alese | „2026-12-13T21:59:00.000Z” |
| `base_points` | număr întreg 1 până la 1000 | da | punctele scrise la aprobarea unei postări | 100 |
| `type` | `creare`, `invitatie` sau (doar istoric) `interactiune` | da | tipul | `creare` |
| `ways` | listă din `propriu`, `ai`, `clipuri` | da | căile permise fanului; mereu `["propriu"]` pentru `invitatie` | `["propriu","ai"]` |
| `created_at` | instantă | da | momentul creării | |
| `closed_at` | instantă sau nul | da | setat când organizatorul o închide; primul moment rămâne | nul |
| `review` | `propusa`, `aprobata`, `refuzata` | da | `propusa`: propusă de artist, nedecisă, nu se arată fanilor; `aprobata`: deschisă fanilor (până la închidere sau termen); `refuzata`: refuzată | `aprobata` |
| `proposed_by` | `organizator` sau `artist` | da | cine a făcut-o | `organizator` |
| `demo` | adevărat/fals | da | | fals |

### 4.4 `submission`

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text `s-<număr>` | da | id-ul trimiterii | `s-6` |
| `mission_id` | text | da | misiunea | `m-1` |
| `fan_id` | text | da | fanul | `f-6` |
| `link` | text, adresa normalizată | da | linkul dovezii, cel mult 500 de caractere la intrare; doar http sau https | „https://www.tiktok.com/@ana/video/1” |
| `host` | `tiktok`, `instagram`, `youtube`, `altul` | da | rețeaua după gazdă (FR-20) | `tiktok` |
| `way` | `propriu`, `ai`, `clipuri` | da | calea; în prezent doar `propriu` se poate trimite | `propriu` |
| `status` | `de_aprobat`, `aprobata`, `respinsa` | da | starea | `de_aprobat` |
| `reject_reason` | text 3 până la 280, sau nul | da | motivul respingerii, citit de fan | „Linkul nu duce la o postare publică.” |
| `created_at` | instantă | da | trimiterea | |
| `decided_at` | instantă sau nul | da | decizia | nul |
| `decided_by` | `organizator` sau nul | da | rolul care a decis (nu se păstrează nume) | `organizator` |
| `views` | număr întreg sau nul | da | vizualizările MODEL ale unei postări aprobate; nul până la aprobare | 8774 |
| `views_at` | instantă sau nul | da | momentul la care s-a calculat `views` | |
| `views_source` | `model` sau nul | da | mereu `model` în această versiune | `model` |

### 4.5 `journal` (jurnalul de puncte, doar adăugat)

| Câmp | Tip | Obligatoriu | Sens | Exemplu |
|---|---|---|---|---|
| `id` | text `j-<seq>` | da | | `j-9` |
| `seq` | număr întreg | da | 1, 2, 3 ... fără goluri și fără repetări; următorul = ultimul + 1 | 9 |
| `at` | instantă | da | momentul liniei | |
| `fan_id` | text | da | cui îi aparține | `f-2` |
| `delta` | număr întreg diferit de zero | da | punctele adăugate (pozitiv) sau scăzute (negativ) | 100 |
| `reason` | `submission_approved`, `views`, `adjustment`, `like`, `comment`, `feed_reply`, `bonus`, `referral`, `reward_spent` | da | motivul; `like` și `comment` sunt istorie (nu se mai scriu); `feed_reply`, `bonus`, `reward_spent` sunt scrise de [27](27-frontrow-feed-shop.md) | `submission_approved` |
| `ref` | text nevid | da | de unde vin punctele: id-ul trimiterii (`s-2`), `s-1#<total vizualizări>`, id-ul prietenului (`f-6`), id-ul unei cereri; împreună cu `reason` este unic | `s-2` |
| `rank` | număr întreg | nu | doar la `bonus`: locul din clasament în momentul acordării | 1 |

### 4.6 `referral`, `binding`, `meta`

| Rând | Câmp | Tip | Obligatoriu | Sens |
|---|---|---|---|---|
| `referral` (cheia `referral:<id prieten>`) | `id` | text | da | id-ul prietenului; un prieten are cel mult un invitator (primul) |
| | `inviter_id` | text | da | cine l-a invitat |
| | `at` | instantă | da | momentul intrării prin link |
| | `paid_at` | instantă sau nul | da | setat când prima postare aprobată a prietenului a plătit invitatorul |
| `binding` (cheia `binding:<id fan>`) | `fan_id` | text | da | profilul |
| | `email` | text, litere mici | da | e-mailul cumpărătorului legat; nu iese niciodată din panoul propriu și nu apare în feed, clasament, fișiere sau consolă; panoul propriu îl arată mascat |
| | `at` | instantă | da | momentul legării |
| `meta` (cheia `meta`) | `seeded_at` | instantă | da | momentul pornirii datelor demo (T) |
| | `entry_attempts` | pereche `{start, count}` (milisecunde de la 1970, număr) | da | încercările greșite de intrare cu cod, la nivelul întregii aplicații, în fereastra curentă; se scrie doar la o greșeală |

Rândurile `reward`, `request`, `feedpost`, `sociallink`, `reply`, `reaction` sunt definite în [27](27-frontrow-feed-shop.md); aici contează doar că `request` ține punctele blocate (FR-28) și că `reply` și `reaction` intră în „puncte date” din exporturi (FR-57).

### 4.7 Cookie-uri și stare în browser

| Nume | Conținut | Durată | Rost |
|---|---|---|---|
| sesiunea de rol (modulul [01](01-poarta-roluri-qr.md), `scena_rol`) | rol „client”, subiect = `frontrow:<id fan>` în base64url (fan cu cod) sau cumpărătorul | 12 ore | cine este omul |
| `scena_fr_fan` | `<id fan>.<primele 12 caractere ale lui code_hash>.<expirare>.<semnătură>` | 30 de zile | ce profil cu cod a avut acest browser (pentru oferta de legare); numai pentru profiluri cu cod și nelegate |
| `scena_fr_leaga_nu` | `1` | 30 de zile | oferta de legare a fost refuzată cu „Nu acum” |
| `scena_fr_incercari` | `<start>.<număr>.<expirare>.<semnătură>` | 1 oră | încercările greșite ale acestei sesiuni (nu poate fi resetat de browser) |
| `scena_fr_invitat` | codul de 7 caractere al invitatorului | 7 zile | cine l-a invitat pe prietenul care a deschis linkul personal; se folosește o singură dată |

Cookie-urile sunt `HttpOnly`, `SameSite=Lax`, cale `/`, `Secure` în producție. Semnătura este HMAC-SHA-256 cu cheia sesiunii (variabila de mediu `SCENA_SESSION_SECRET`, modulul [01](01-poarta-roluri-qr.md)), codificată base64url, calculată peste textul „frontrow-fan|<cap>” respectiv „frontrow-tries|<cap>”, unde <cap> este textul fără semnătură. Fără cheie de sesiune configurată, intrarea fanului întoarce eroarea generală.

### 4.8 Forme derivate (nu se stochează)

| Vedere | Ce conține | Cum se calculează |
|---|---|---|
| Panoul fanului | profilul, sold, „blocate”, „disponibile”, cererile, rezumatul invitațiilor, locurile în clasamente, ultimele 20 de linii, puncte strânse, progres, trimiterile, misiunile deschise pentru el | FR-28, FR-31, FR-50 |
| Rezultatul unei misiuni | numărul trimiterilor, aprobate, în așteptare, respinse, suma vizualizărilor MODEL ale celor aprobate, răspunsurile din feed la trimiterile ei și punctele lor | FR-52 |
| Coada de aprobare | trimiterile în așteptare, cele mai vechi primele | FR-22 |
| Linia „de unde vin punctele” | linia de jurnal + artistul, un text despre sursă (titlul misiunii, textul postării, numele premiului) și numele fanului sau prietenului | FR-50 |

### 4.9 Datele demo exacte

Seed-ul complet al Frontrow (2 artiști, 5 fani, 4 misiuni, 5 trimiteri, jurnalul, 4 postări de feed, 5 conturi sociale simulate, 5 răspunsuri, 4 premii, 2 legături la cumpărători, 45 de rânduri în colecție) este descris în [04 Start, ghid de testare și „Pornește de la zero”](04-start-reset.md), secțiunea 4.15. Nu se redefinește aici. Ce este în plus și de care depind testele acestui modul:

**Ceasul testelor** (în continuare „momentul de test”): 2026-12-01 la 10:00 UTC (în București 12:00, săptămâna ISO `2026-W49`). Momentele seed-ului sunt relative la acest moment T (la pornire: ora serverului).

**Soldurile după seed** (suma tuturor liniilor, jurnal `j-1` până la `j-8`): `f-1` 160 (100 din `s-1` plus 60 din `s-4`), `f-2` 10, `f-3` 0, `f-4` 5, `f-5` 1210 (1200 de pornire plus 10 din două răspunsuri în feed). Ordinea liniilor: `j-1` (`f-1`, +100, `submission_approved`, `s-1`), `j-2` (`f-1`, +60, `submission_approved`, `s-4`), `j-3` (`f-5`, +1200, `adjustment`, `demo-start-f-5`), apoi `j-4` până la `j-8`, câte +5 `feed_reply`, în ordinea: `f-2` la `p-1`, `f-2` la `s-1`, `f-4` la `p-1`, `f-5` la `p-1`, `f-5` la `p-2`. Nivelurile: `f-1` Fan (progres: încă 840 de puncte până la Superfan), `f-5` Superfan (1210 puncte strânse).

**Vizualizările MODEL ale trimiterilor aprobate în seed** (calculate la momentul T, decizia fiind la T-3,5 zile pentru `s-1` și T-2,5 zile pentru `s-4`): `s-1` are mărimea 9716 și, după 84 de ore, 8774 de vizualizări; `s-4` are mărimea 12859 și, după 60 de ore, 10430. Punctele lor din vizualizări (80 pentru `s-1`, 100 pentru `s-4`) nu sunt în jurnal până nu se apasă „Actualizează vizualizările (model)”. Mărimile celorlalte trimiteri (folosite dacă sunt aprobate mai târziu): `s-2` 6573, `s-3` 12954, `s-5` 3240. După 72 de ore în plus, `s-1` are 9588 de vizualizări (90 de puncte), `s-4` are 12530 (120).

**Cozi și ordini:** coada de aprobare după seed: `s-2` (T-1 zi), apoi `s-3` (T-12 ore). Propunerile în așteptare: `m-4`. Misiunile aprobate (cele din lista fanilor și din rezultate): `m-1`, `m-2`, `m-3`. Fanii cu bilet (din comenzile cumpărătorilor demo): `f-1` da, `f-2` nu, `f-3` da, `f-4` nu, `f-5` nu. Pentru fanul `f-1`, misiunile deschise la care nu a trimis: doar `m-3`. Dacă ceasul se mută cu 13 zile, lista fanilor este `m-3` deschisă, `m-2` expirată, `m-1` expirată (în această ordine).

**Id-urile următoare după seed:** misiune `m-5`, trimitere `s-6`, fan `f-6`, linie de jurnal `j-9`.

**Alte repere:**
- Fanul `f-4` a fost respins la `m-3` („Linkul nu duce la o postare publică.”), deci poate trimite din nou la `m-3`.
- Cumpărătorii demo legați de seed: `f-1` cu `ioana.vasilescu@example.test`, `f-3` cu `matei.dragan@example.test`; numele sugerat pentru primul pas al lui Ioana este „Ioana Vasilescu”, pentru un e-mail necunoscut este gol.
- Codul linkului de invitație depinde de `id` și de `created_at`, deci de momentul pornirii; are mereu 7 caractere din alfabetul de 32. Exemplu: fanul `f-1` creat la „2026-12-01T10:00:00.000Z” are codul `VDW686K`.
- Mărimile de mai sus nu depind de ceas: sunt funcții de id.

### 4.10 Forma înregistrărilor scrise

| Acțiune | Ce se scrie | Valori |
|---|---|---|
| Intrare nouă | un `fan` | `code_hash` = amprenta codului; `demo` fals; `created_at` = acum; codul în clar nu se scrie nicăieri |
| Intrare prin link de invitație | `fan` + `referral` în aceeași scriere | `referral.id` = fanul nou, `inviter_id` = fanul din cod, `paid_at` nul |
| Pas de cont (cumpărător) | `fan` cu `code_hash` gol + `binding` | `binding.email` = e-mailul în litere mici, tăiat |
| Legare | un `binding` | numai legătura; nu se atinge `fan`, jurnalul, trimiterile |
| Creare misiune | un `mission` | `review` `aprobata`, `proposed_by` `organizator`, `closed_at` nul, `demo` fals |
| Propunere de artist | un `mission` | `review` `propusa`, `proposed_by` `artist`, `artist_id` = actul sesiunii |
| Trimitere | un `submission` | `status` `de_aprobat`, `views` nul, `decided_*` nule |
| Aprobare | `submission` înlocuit + o linie `journal` (+ eventual una `referral`) | `status` `aprobata`, `decided_at` = acum, `decided_by` `organizator`, `views` = 0 (model calculat la acum), `views_at` = acum, `views_source` `model`; linia: `delta` = `base_points`, `reason` `submission_approved`, `ref` = id-ul trimiterii |
| Respingere | `submission` înlocuit | `status` `respinsa`, `reject_reason` = motivul tăiat |
| Actualizare vizualizări | `submission` înlocuite (`views`, `views_at`) + linii `journal` | linia: `reason` `views`, `ref` `<id trimitere>#<total puncte din vizualizări>`, `delta` = diferența |
| Plata invitației | o linie `journal` + `referral` înlocuit | `reason` `referral`, `ref` = id-ul prietenului, `delta` 150, `fan_id` = invitatorul; `paid_at` = acum |

## 5. Reguli

### 5.1 Reguli numerotate

**FR-01.** **Zonele și drumurile.** Zona fanilor este `/frontrow` și tot ce începe cu `/frontrow/` (misiuni, panou, intrare, feed, clasament, shop, studio, ruta de invitație). Ea este numai a rolului „client” (cu proprietarul, care trece pe oriunde). Consola Frontrow este `/consola/frontrow`, numai a organizatorului (cu proprietarul). Zona artistului este `/artist/<slug>` și `/artist/<slug>/misiuni`, numai a artistului cu acel slug (cu organizatorul și proprietarul, care o văd). Un rol pe o pagină care nu este a lui primește 403 de la poartă; fără sesiune, redirecționare la pagina cu parolă ([01](01-poarta-roluri-qr.md)). Un drum care nu este exact `/frontrow` sau nu începe cu `/frontrow/` (de pildă `/frontrowx`) nu este al zonei fanilor. Lanțul `/frontrow/../consola` nu trebuie să treacă.

**FR-02.** **Cine este fan.** Un fan este o sesiune de rol „client” care se rezolvă la un profil Frontrow pe una din două căi: (a) sesiunea are subiectul `frontrow:<id fan>` (codificat base64url; id-ul trebuie să fie de forma `f-` urmat de 1 până la 9 cifre), caz în care fanul este acel profil; (b) sesiunea are ca subiect e-mailul unui cumpărător (un text cu `@` și punct după el, care nu începe cu `frontrow:`), caz în care fanul este profilul legat de acel e-mail, dacă există. Orice altă sesiune (personal, artist, organizator, post, marketing, client fără cumpărător, cumpărător fără profil, proprietarul) nu este fan. Subiectul unui fan nu este niciodată un e-mail, deci un fan cu cod nu poate fi proprietarul unui bilet, al unei comenzi sau al unui participant.

**FR-03.** **Matricea drepturilor.** Domeniul are 21 de acțiuni și o singură funcție care răspunde „are voie / nu”. Rolurile de domeniu sunt „membru” (fanul), „artist” și „organizator” (care moderează: aprobă și respinge). Matricea, pe acțiune, cu coloanele: nimeni (fără sesiune) / membru / artist / organizator:

| Acțiune | nimeni | membru | artist | organizator |
|---|---|---|---|---|
| citește misiuni | da | da | da | da |
| trimite dovadă | nu | da | nu | nu |
| vede panoul propriu | nu | da | nu | nu |
| vede coada de aprobare | nu | nu | nu | da |
| decide o trimitere (aprobă, respinge) | nu | nu | nu | da |
| vede rezultatele | nu | nu | nu | da |
| actualizează vizualizările | nu | nu | nu | da |
| creează misiune | nu | nu | nu | da |
| închide misiune | nu | nu | nu | da |
| decide o propunere | nu | nu | nu | da |
| propune misiune | nu | nu | da | nu |
| vede zona unui artist | nu | nu | da | da |
| vede feedul, clasamentele, shop-ul | da | da | da | da |
| răspunde în feed, leagă un cont | nu | da | nu | nu |
| adaugă postare în feed, acordă bonus, decide o cerere de premiu | nu | nu | nu | da |
| cere un premiu | nu | da | nu | nu |

Un fan își vede numai trimiterile lui; organizatorul le vede pe toate; artistul nu citește trimiteri prin această ușă, ci prin panoul actului lui (FR-65). Un artist intră doar în zona actului lui; organizatorul în orice act; un artist fără act (sesiune fără subiect) în niciunul.

**FR-04.** **Organizatorul și proprietarul.** Organizatorul este rolul „organizator” sau proprietarul (sesiunea cu parolă). Nu este fan. Proprietarul poate deschide zona fanilor ca să o încerce, dar pentru a face acțiuni de fan trebuie să intre ca fan (FR-37) sau să aibă un profil.

**FR-05.** **Ce văd fanii din misiuni.** Fanii (și oricine citește) văd numai misiunile cu `review` `aprobata`. O propunere (`propusa`) sau o refuzată (`refuzata`) nu apare nici în listă, nici ca pagină (404). O misiune aprobată cu tipul scos apare ca „Scoasă”, doar ca istoric (FR-08).

**FR-06.** **Limitele câmpurilor unei misiuni.** Titlul, după tăierea spațiilor de la capete, are 3 până la 80 de caractere. Descrierea, tăiată, cel mult 500. Piesa, tăiată, cel mult 80. Punctele de bază sunt un număr întreg de la 1 la 1000. Artistul trebuie să existe. Tipul trebuie să fie `creare` sau `invitatie`. Termenul trebuie să fie o instantă valabilă strict în viitor. Căile (doar la `creare`): cel puțin una din `propriu`, `ai`, `clipuri`; ce nu este în listă se ignoră; la `invitatie` căile sunt mereu `["propriu"]`, orice s-ar fi trimis. Toate greșelile unui formular se adună și se întorc deodată, în ordinea: titlu, descriere, piesă, artist, tip, termen, puncte, căi.

**FR-07.** **Tipuri.** Tipurile pe care le poate alege un om sunt exact `creare` și `invitatie` (în această ordine). `creare`: fanul postează un conținut propriu despre piesă. `invitatie`: fanul recomandă piesa unui prieten și pune linkul postării.

**FR-08.** **Tipul „interacțiune” este scos.** Tipul `interactiune` (apreciază, comentează) a fost scos la 1 decembrie: interacțiunea ușoară a trecut în feed ([27](27-frontrow-feed-shop.md)), misiunile sunt pentru efort. Nimeni nu îl poate crea sau propune (eroarea de tip „Alege tipul misiunii.”, cod `mission_type`); nu este în lista formularului. O misiune veche de acest tip, aflată în magazie, se încarcă fără greșeală și are starea „scoasă”: apare în listă (după cele deschise) cu nota de scoatere, fără puncte afișate, nu primește dovezi (eroarea `mission_not_open`), nu are propunere în coada organizatorului, nu se poate deschide dacă era propunere (eroarea „Acest tip de misiune a fost scos.”, cod `mission_retired`) dar se poate refuza. O trimitere veche la o astfel de misiune se poate încă aproba sau respinge, dar aprobarea nu scrie puncte (FR-26). În exporturi tipul se scrie „interacțiune” și starea „scoasă”. Valoarea rămâne în tipul de date doar ca o magazie veche să se încarce.

**FR-09.** **Căile.** `propriu` este singura cale gata în această versiune. `ai` și `clipuri` sunt afișate, dezactivate, cu „Vine în tranșa următoare”; o dovadă cu una din ele este refuzată cu `way_not_ready`. O cale care nu este în lista misiunii este refuzată cu `way_not_allowed`. Un `way` necunoscut trimis de formular se citește ca `propriu`.

**FR-10.** **Starea unei misiuni** (se calculează la fiecare citire, în ordinea aceasta, prima care se potrivește): `refuzata` dă „refuzată”; tipul `interactiune` dă „scoasă”; `propusa` dă „propusă”; `closed_at` setat dă „închisă”; ceasul de acum mai mare sau egal cu termenul dă „expirată”; altfel „deschisă”. O misiune închisă manual rămâne „închisă” chiar dacă termenul trece. La egalitate exactă cu termenul misiunea este deja „expirată”: cu o milisecundă înainte este „deschisă”.

**FR-11.** **Termenul din formular.** Omul alege o zi (dată calendaristică). Termenul stocat este 23:59 în ora Bucureștiului a acelei zile (UTC+2 iarna, UTC+3 vara), ca instantă. Exemple: 2026-12-13 devine „2026-12-13T21:59:00.000Z”; 2026-07-10 devine „2026-07-10T20:59:00.000Z”. Offsetul se alege prin încercare: cel care, aplicat, dă exact ziua și minutul 23:59 în București. Un text care nu este `AAAA-LL-ZZ` valid (gol, `13/12/2026`, `2026-13-40`) dă eroarea `mission_deadline`. Câmpul de dată din formular are ca minim ziua de azi după UTC; regula adevărată este ca termenul stocat să fie strict în viitor (altfel `mission_deadline`).

**FR-12.** **Id-urile.** Fiecare fel își numără singur id-ul: prefix, liniuță, „cel mai mare număr existent + 1” (din id-urile existente care au număr întreg după prefix; dacă nu există niciunul, 1). Misiuni `m-`, trimiteri `s-`, fani `f-`, cereri `q-` (modulul 27). Id-urile nu se refolosesc, deoarece nimic nu se șterge.

**FR-13.** **Crearea unei misiuni** (organizator). Rezultatul: `review` `aprobata`, `proposed_by` `organizator`, `closed_at` nul, `demo` fals, `created_at` acum, `deadline` din FR-11. Nu o poate face fanul, artistul sau cineva fără sesiune (`not_allowed`).

**FR-14.** **Închiderea unei misiuni** (organizator). Setează `closed_at` la momentul apelului; o a doua închidere nu schimbă nimic (rămâne primul moment). Pentru un id necunoscut: `mission_missing`; pentru alt rol: `not_allowed`. Domeniul nu verifică starea (se poate închide și una expirată sau propusă); interfața oferă butonul doar pentru misiunile „deschise”.

**FR-15.** **Propunerea unui artist.** O face numai un artist care are un act (`artist_id` în actor). Misiunea se scrie pentru actul lui, oricare ar fi fost artistul din formular; `review` `propusa`, `proposed_by` `artist`; aceleași limite ca la FR-06. Nu se arată fanilor și nu primește dovezi până la decizie. Alt rol sau un artist fără act: `not_allowed`.

**FR-16.** **Decizia asupra unei propuneri** (organizator). Aprobarea setează `review` `aprobata`; refuzul `refuzata`. Ordinea verificărilor: drept (`not_allowed`), propunerea există (`mission_missing`), este încă `propusa` (altfel `already_decided`), tipul nu este cel scos la aprobare (`mission_retired`), termenul este încă în viitor la aprobare (`mission_deadline`). Se poate refuza o propunere cu termenul trecut și una de tipul scos.

**FR-17.** **Ordinea listelor de misiuni.** Lista fanilor, lista și „Misiunile” din consolă și panoul unui artist: întâi misiunile „deschise”, apoi toate celelalte; în fiecare grup, termenul cel mai apropiat primul (comparație pe textul ISO al termenului). Propunerile din coadă: cele mai vechi după `created_at` primele. Rezultatele (ecran și CSV): ordinea în care au fost create misiunile aprobate. „Misiuni deschise pentru tine” (panou): misiunile deschise la care fanul nu are o trimitere activă, în ordinea listei fanilor.

**FR-18.** **Trimiterea unei dovezi** (fan), verificările în ordine, prima care pică oprește: (1) acțiunea o poate face doar membrul (`not_allowed`); (2) fanul există (`fan_missing`); (3) misiunea există (`mission_missing`); (4) misiunea este „deschisă” (`mission_not_open`); (5) calea este în lista misiunii (`way_not_allowed`); (6) calea este gata (`way_not_ready`); (7) fanul nu are deja o trimitere activă la misiune (`already_submitted`); (8) linkul este valid (FR-19). Rezultatul: `status` `de_aprobat`, `way` ales, `views`, `views_at`, `views_source`, `decided_at`, `decided_by`, `reject_reason` nule, id nou.

**FR-19.** **Linkul unei dovezi.** Se taie spațiile de la capete. Gol: `link_empty`. Mai lung de 500 de caractere: `link_long`. Nu se poate citi ca adresă web (de pildă „hello”, „not a link”): `link_invalid`. Alt protocol decât http sau https (`javascript:`, `ftp:`, `data:`): `link_scheme`. Cu nume de utilizator sau parolă în adresă: `link_invalid`. Gazdă fără punct (de pildă `localhost`): `link_invalid`. Se păstrează adresa normalizată de cititorul de adrese (de pildă adaugă „/” după gazdă). Este singura formă care se desenează vreodată ca link în pagină (filă nouă, fără referrer, `nofollow`).

**FR-20.** **Rețeaua unei dovezi.** Gazda se compară în litere mici, fără prefixul `www.`: `tiktok.com` (și subdomeniile, de pildă `vm.tiktok.com`) dă „tiktok”; `instagram.com`, `instagr.am` și subdomeniile dau „instagram”; `youtube.com`, `youtu.be` și subdomeniile (`m.youtube.com`) dau „youtube”; orice altceva „altul” (demo-ul primește orice gazdă). Potrivirea este pe gazda întreagă sau pe sufix după punct: `nottiktok.com` și `tiktok.com.evil.example` sunt „altul”.

**FR-21.** **O singură trimitere activă.** Un fan are cel mult o trimitere „de_aprobat” sau „aprobata” pe o misiune. Una „respinsa” eliberează locul (poate trimite din nou). O trimitere activă la altă misiune nu stă în cale. Un alt fan nu ocupă locul.

**FR-22.** **Coada de aprobare.** Toate trimiterile „de_aprobat”, cele mai vechi după `created_at` primele. Fiecare rând arată fanul, eticheta de bilet, misiunea și artistul, rețeaua cu linkul, data trimiterii. Eticheta „Are bilet” se calculează (FR-46), nu o scrie fanul.

**FR-23.** **Aprobarea** (organizator). Dacă trimiterea este deja „aprobata”, rezultatul este același și nu se adaugă nimic (semnalat intern „deja aprobată”). Dacă este „respinsa”: `already_decided` (text „Pentru această postare s-a hotărât deja.”). Altfel: se scrie în jurnal o linie `submission_approved` cu `delta` = punctele de bază ale misiunii și `ref` = id-ul trimiterii (FR-26 pentru tipul scos), apoi trimiterea devine „aprobata” cu `decided_at` acum, `decided_by` `organizator`, `reject_reason` nul, `views` = vizualizările MODEL calculate la momentul acesta (adică 0, FR-32), `views_at` acum, `views_source` `model`; apoi se verifică plata invitației (FR-36). Dacă linia de jurnal ar fi duplicat (aceeași pereche motiv-referință), nu se adaugă și nu se dublează punctele. Trimiterea inexistentă: `submission_missing`; misiunea ei dispărută: `mission_missing`; alt rol: `not_allowed`.

**FR-24.** **Respingerea** (organizator). Motivul se taie; mai scurt de 3 caractere (inclusiv gol): `reject_reason`; mai lung de 280: `reject_reason_long`. Dacă trimiterea nu mai este „de_aprobat”: `already_decided`, cu textul „Pentru această postare s-a hotărât deja.” (în domeniu, textul intern spune dacă era aprobată sau respinsă; fanul vede textul din dicționar). Rezultat: `status` `respinsa`, `reject_reason` = motivul tăiat, `decided_at` acum, `decided_by` `organizator`. Nu se scriu puncte. Ordinea verificărilor la respingere: drept, trimitere, misiune, apoi starea, apoi motivul (starea contează înaintea motivului).

**FR-25.** **Deciziile sunt definitive.** O trimitere aprobată nu se respinge, una respinsă nu se aprobă, o propunere decisă nu se mai decide. Se poate aproba o trimitere în așteptare după ce misiunea ei s-a închis sau a expirat.

**FR-26.** **Puncte la aprobare.** Punctele scrise sunt `base_points` ale misiunii, cu o excepție: o trimitere la o misiune de tipul scos primește 0, adică nu se scrie nicio linie (nici de bază, nici din vizualizări, FR-33). Trimiterea tot devine „aprobata”.

**FR-27.** **Jurnalul de puncte.** Este doar adăugat. O linie are `fan_id` nevid, `delta` întreg diferit de zero, `reason` nevid, `ref` nevid după tăiere (erori: `journal_fan` „Fan missing.”, `journal_delta` „Points must be a whole number other than zero.”, `journal_reason` „Every entry needs a reason.”, `journal_ref` „Every entry needs a reference.”, în această ordine). Perechea (`reason`, `ref`) este unică: o a doua scriere cu aceeași pereche nu adaugă nimic și întoarce linia existentă. `seq` = 1 pentru prima linie, apoi ultimul `seq` + 1; `id` = `j-<seq>`; `at` acum. Jurnalul este „consecvent” dacă `seq` merge 1, 2, 3 fără goluri și nicio pereche nu se repetă. Orice sold se poate reface numai din jurnal.

**FR-28.** **Sold, puncte strânse, blocate, disponibile.** Sold = suma tuturor `delta` ale fanului (pozitive și negative). Puncte strânse (lifetime) = suma doar a `delta` pozitive; după ele se ține nivelul, deci cheltuiala nu coboară nivelul. Blocate = suma costurilor cererilor de premii ale fanului aflate „in_asteptare”. Disponibile = sold minus blocate, nu mai puțin de 0. „Puncte aduse” de o trimitere = suma liniilor fanului a căror `ref` este id-ul trimiterii sau începe cu `<id>#`.

**FR-29.** **Nivelurile.** Pe baza punctelor strânse: sub 1000 „Fan”; de la 1000 inclusiv „Superfan”; de la 5000 inclusiv „Crew”. Pragurile sunt configurabile într-un singur loc (5.7).

**FR-30.** **Puncte din vizualizări.** Pentru o postare aprobată: câte 10 puncte pentru fiecare 1000 de vizualizări întregi, dar cel mult 200 de puncte pe postare (plafonul se atinge la 20 000 de vizualizări). Un număr negativ, zero sau nenumeric dă 0. Exemple: 0 dă 0; 999 dă 0; 1000 dă 10; 2999 dă 20; 12 000 dă 120; 20 000 dă 200; 5 000 000 dă 200. (Cu o configurație de 4 puncte la mie și plafon 15: 5000 dă 15, 2000 dă 8.)

**FR-31.** **Progresul spre nivelul următor.** Pentru puncte strânse `p`: nivelul curent din FR-29, nivelul următor (Fan duce la Superfan, Superfan la Crew, Crew la nimic). La Crew: `puncte_lipsă` 0 și `raport` 1. Altfel: `puncte_lipsă` = prag_următor minus `p` (cel puțin 0) și `raport` = (`p` minus prag_curent) împărțit la (prag_următor minus prag_curent), strâns între 0 și 1. Exemple: 0 dă Fan, următorul Superfan, lipsesc 1000, raport 0; 250 dă lipsesc 750, 0,25; 1000 dă Superfan, următorul Crew, lipsesc 4000, raport 0; 3000 dă lipsesc 2000, raport 0,5; 9000 dă Crew, 0, 1. Un fan cu 160 de puncte: lipsesc 840.

**FR-32.** **Vizualizările MODEL ale unei postări.** Nu se citește nicio rețea. Mărimea postării este 2000 plus (amprenta FNV-1a pe 32 de biți a textului id-ului trimiterii, modulo 16000). Vizualizările = rotunjirea la întreg a lui mărime × (1 minus e la puterea minus ore/36), unde `ore` sunt orele întregi sau fracționare trecute de la momentul aprobării până la „acum”, nu mai puțin de 0. Deci cresc spre mărime, nu scad niciodată, sunt 0 în momentul aprobării și 0 dacă „acum” este înaintea aprobării. Același id și aceleași momente dau mereu același număr. Amprenta FNV-1a: pornire 2166136261; pentru fiecare unitate de text (cod UTF-16) se face XOR cu ea și se înmulțește cu 16777619, păstrând 32 de biți fără semn.

**FR-33.** **Actualizarea vizualizărilor** (organizator). Pentru fiecare trimitere „aprobata” cu `decided_at`: `views` noi = maximul dintre `views` memorate (sau 0) și vizualizările MODEL de la `decided_at` până acum; total puncte din vizualizări = FR-30 pe `views` noi (0 dacă misiunea este de tipul scos); deja scrise = suma liniilor `views` ale fanului a căror `ref` începe cu `<id trimitere>#`; diferența = total minus deja scrise. Dacă diferența este pozitivă se scrie o linie `views` cu `ref` = `<id trimitere>#<total>`, `delta` = diferența. Indiferent de diferență, trimiterea primește `views` noi, `views_at` acum, `views_source` `model`. Rezultatul spune câte puncte noi s-au scris în total. A doua rulare în același moment nu adaugă nimic și nu schimbă jurnalul. Trimiterile în așteptare sau respinse nu se ating. Numai organizatorul poate (`not_allowed` altfel).

**FR-34.** **Codul linkului de invitație.** Fiecare fan are, fără să se stocheze, un cod de 7 caractere din alfabetul de 32 (FR-37), calculat din id și `created_at` (algoritmul în 5.7). Nu este secret: spune doar cine a invitat. Codurile fanilor din seed sunt toate diferite între ele. La căutare codul se normalizează (litere mari, doar litere și cifre) și trebuie să aibă exact 7 caractere.

**FR-35.** **Înregistrarea unui prieten invitat.** Se face în aceeași scriere cu intrarea. Se refuză, cu codurile din paranteze, dacă: prietenul nu există (`fan_missing`); codul nu aparține nimănui (`ref_unknown`); invitatorul este chiar prietenul (`ref_self`); prietenul are deja un invitator, primul rămâne și un al doilea link nu schimbă nimic (`ref_already`); prietenul are deja o postare aprobată, deci nu este nou (`ref_not_new`). La intrarea unui fan nou, o astfel de refuzare nu oprește intrarea: fanul intră fără invitator. Nu se plătește nimic la înregistrare.

**FR-36.** **Plata invitației.** Se verifică la fiecare aprobare. Invitatorul primește 150 de puncte (linie `referral`, `ref` = id-ul prietenului), o singură dată pentru fiecare prieten, dacă: există un `referral` cu acest prieten care nu are `paid_at`; invitatorul nu este prietenul și există; prietenul are acum exact o trimitere aprobată (prima). Apoi `paid_at` = acum. A doua postare aprobată a aceluiași prieten nu plătește nimic. O respingere nu plătește; o aprobare ulterioară plătește. Dacă scrierea liniei ar eșua, starea rămâne neschimbată; o linie care ar fi duplicat nu adaugă puncte, dar `paid_at` se setează. Rezumatul unui invitator: codul lui, câți prieteni au intrat prin link, câți au plătit, puncte = plătiți × 150.

**FR-37.** **Codul de intrare.** 16 caractere din alfabetul de 32: `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (fără 0, 1, I, O), 5 biți fiecare, adică 80 de biți, arătate în patru grupe de patru despărțite prin liniuță (`ABCD-EFGH-JKLM-NPQR`). Se iau 16 octeți aleatori din sursa criptografică și, pentru fiecare, cei mai puțini 5 biți aleg litera (nicio părtinire: 256 se împarte la 32). Un test cu octeții 0 până la 15 trebuie să dea `ABCD-EFGH-JKLM-NPQR`; cu toți octeții 255 dă `9999-9999-9999-9999`. În 1000 de generări nu se repetă niciun cod.

**FR-38.** **Numele unui fan.** Spațiile din interior se strâng la unul, cele de la capete se taie. Trebuie să aibă 2 până la 40 de caractere (altfel `name_invalid`). Numele nu sunt unice și nu se caută: două intrări cu același nume fac doi fani cu coduri diferite, iar aplicația nu spune niciodată dacă un nume există.

**FR-39.** **Amprenta codului și căutarea.** Codul tastat se normalizează (litere mari, se păstrează doar A-Z și 0-9; liniuțele și spațiile dispar, se acceptă orice literă mică sau mare). Se păstrează numai amprenta: SHA-256, în hexazecimal, peste textul `frontrow-entry-v1|` urmat de codul normalizat. Codul în clar nu intră în stare, în jurnal sau în răspunsuri ulterioare. Căutarea cere exact 16 caractere normalizate (altfel nimeni), compară amprenta cu a fiecărui fan care are `code_hash` nevid, în timp constant (fără ieșire la prima diferență, fără să oprească la primul găsit), deci timpul nu spune cât de aproape a fost un cod.

**FR-40.** **Limitele pentru coduri greșite.** O încercare greșită (cod prea scurt, negăsit, cu sau fără un nume existent, oricum) se termină la fel („Nu găsim acest cod. Verifică-l sau intră cu un nume nou.”) și se numără o dată pentru sesiune și o dată pentru toată aplicația. Sesiunea: cel mult 5 greșeli în 10 minute. Aplicația: cel mult 30 în 1 minut, indiferent de cookie-uri. Fereastra unui contor începe la prima greșeală și expiră după durata ei; un contor expirat se citește ca gol. Un apelant blocat (sesiune la 5 sau aplicație la 30) este refuzat înaintea verificării codului (chiar și pentru codul corect), cu „Prea multe încercări greșite. Încearcă din nou peste câteva minute.”, fără să se mai numere nimic. Un cod corect golește greșelile sesiunii (cookie șters) și nu atinge contorul aplicației. După 10 minute (și după 1 minut pentru contorul aplicației) se poate încerca din nou. Secunde până la deblocare = cel puțin 1, rotunjit în sus din timpul rămas al ferestrei.

**FR-41.** **Cookie-ul încercărilor.** Conține fereastra sesiunii, semnată (4.7), ca browserul să nu și-o poată reseta sau falsifica. Un cookie lipsă, stricat, cu semnătură greșită, cu cheie schimbată, cu număr schimbat sau expirat se citește ca fereastră goală. Valabil 1 oră de la scriere. Când numărul greșelilor este 0 (după un cod corect) cookie-ul se șterge.

**FR-42.** **Cookie-ul profilului amintit.** Spune ce profil cu cod a avut browserul, ca oferta de legare să poată fi făcută o dată după ce cumpărătorul intră cu contul care înlocuiește sesiunea fanului. Conține id-ul, primele 12 caractere ale amprentei codului (leagă cookie-ul de acest profil: după o resetare același id poate fi al altcuiva și atunci cookie-ul nu numește pe nimeni), expirarea (30 de zile) și semnătura. Se acceptă numai dacă: semnătura și forma sunt bune, nu a expirat, profilul există și are cod (un fan demo, fără cod, nu se oferă niciodată), amprenta se potrivește, iar profilul nu este deja legat de un cont. Nu scrie nimic: legarea cere clientul autentificat și un buton.

**FR-43.** **Legarea unui profil de un cont de client.** Este o înregistrare `binding` aparte, ca niciun view al unui fan să nu poată purta un e-mail. Se face numai dintr-o sesiune de cumpărător (e-mail valid, nu `frontrow:...`; altfel `client_missing`). E-mailul se normalizează (tăiat, litere mici). Verificările, în ordine: profilul există (`fan_missing`); profilul are deja legătură: cu același e-mail nu schimbă nimic (`changed` fals), cu altul `fan_bound`; contul are deja un profil: `client_has_profile`; altfel se scrie legătura. Refuzurile nu scriu nimic. Legarea nu mută și nu pierde: nici `fan`, nici jurnalul, trimiterile, cererile, invitațiile, premiile nu se ating. Un profil legat se poate în continuare deschide cu codul lui (dacă are). Doi cumpărători diferiți nu pot lua același profil: al doilea primește `fan_bound`. Dacă ambele părți au profil cu puncte, se refuză (`client_has_profile`) și nimic nu se unește sau se pierde.

**FR-44.** **Primul pas al unui cumpărător.** Dacă contul are deja un profil, se întoarce acela și nu se scrie nimic, oricare nume s-ar fi trimis. Altfel numele se normalizează (FR-38; altfel `name_invalid`) și se face un profil cu `code_hash` gol (nu are cod: singura lui cale este contul), `demo` fals, legat imediat. A doua vizită cu alt nume dă același profil.

**FR-45.** **E-mailul nu iese.** Panoul propriu arată e-mailul numai mascat: prima literă a părții locale, `***`, `@` și domeniul (de pildă „a***@example.test”). Nicio pagină publică (feed, clasamente, panoul artistului, pagina de intrare), nicio consolă și niciun fișier nu conține adresa în clar. Testele cer ca textul principal al paginilor să nu conțină nicio adresă `...@example.test` în afara formei mascate.

**FR-46.** **„Are bilet”.** Se calculează din comenzile din magazin, niciodată din ce scrie fanul: profilul trebuie să fie legat de un cont, iar o comandă a acelui e-mail (comparat normalizat) trebuie să fi produs cel puțin un bilet al aceluiași e-mail. Un profil nelegat, un cont fără comenzi sau o comandă ștearsă din magazie nu dau bilet. Biletele unui cont se ordonează după codul de bare. În seed: `f-1` și `f-3` au bilet, ceilalți nu.

**FR-47.** **Numele sugerat.** Numele de pe comanda cumpărătorului (din înregistrarea lui de fan a magazinului), cel mult 40 de caractere, afară de cazul în care este doar începutul adresei de e-mail (ce scrie magazinul când nu a primit un nume), caz în care este gol și omul scrie. E-mailul se compară normalizat. Exemplu: „ioana.vasilescu@example.test” dă „Ioana Vasilescu”; un e-mail necunoscut dă gol.

**FR-48.** **Sesiunea fanului, ieșirea.** Intrarea reușită cu cod pune sesiunea de client cu subiectul fanului (12 ore) și cookie-ul profilului amintit, și șterge cookie-ul „Nu acum”. „Ieși” pentru un fan cu cod șterge sesiunea, cookie-ul profilului și cookie-ul „Nu acum” și duce la `/frontrow`. Pentru un cumpărător, „Înapoi la contul de client” nu delogează nimic (profilul este legat de cont și este acolo la următoarea vizită) și duce la `/demo/client`. O sesiune de personal, artist sau organizator nu este atinsă niciodată de „Ieși”.

**FR-49.** **Cine nu intră cu cod.** Un cumpărător cu sesiune nu folosește un al doilea cod: formularele de intrare și revenire cu cod întorc „Ești conectat cu un cont de client. Frontrow se deschide cu acest cont, fără alt cod.” (`use_account`), iar `/frontrow/intra` îl trimite la `/frontrow`. O sesiune de alt rol decât client (și decât proprietar) primește `staff_session`. Un cumpărător care intră ca fan nu este delogat din magazin.

**FR-50.** **Ce conține panoul.** Pentru un fan: profilul; sold, blocate, disponibile; cererile lui (cele mai noi primele, după dată și apoi id descrescător); rezumatul invitațiilor (cu cod calculat chiar dacă nu există rând); locul în fiecare clasament total al unui artist la care are puncte (loc, din câți, puncte); ultimele 20 de linii de jurnal, cele mai noi primele după `seq`; puncte strânse și progres; trimiterile lui, cea mai nouă prima după `created_at`, fiecare cu punctele aduse și cu punctele din vizualizări (vizualizările convertite cu FR-30, 0 dacă `views` este nul); misiunile deschise pentru el (FR-17). La fiecare linie de jurnal: pentru `submission_approved` și `views`, titlul misiunii și artistul ei; pentru `like` și `comment` (istoric), numele fanului căruia i-a aparținut postarea, titlul misiunii, artistul; pentru `feed_reply`, autorul postării din feed și textul ei, artistul postării; pentru `referral`, numele prietenului; pentru `bonus`, artistul (partea dinaintea primului „:” din `ref`) și săptămâna (a doua parte); pentru `reward_spent`, numele premiului; pentru `adjustment` nimic (motivul „Puncte de pornire demo” spune tot). Un id de fan necunoscut nu are panou (pagina cere intrarea).

**FR-51.** **Consola: cifre, file, ordine.** Cifrele din rând: numărul trimiterilor „de_aprobat”; numărul propunerilor (misiuni `propusa` care nu sunt de tipul scos); numărul misiunilor aprobate „deschise”; numărul postărilor din feed. Eticheta filei „De aprobat” poartă suma primelor două, cea a „Premii” numărul cererilor în așteptare, doar când sunt mai mari ca 0. Fiecare acțiune a organizatorului, la succes, reîmprospătează consola, zona fanilor, zona artistului și lista de acreditări.

**FR-52.** **Rezultate și cei mai activi fani.** Rezultatul unei misiuni aprobate: trimiteri (toate), aprobate, în așteptare, respinse, suma vizualizărilor MODEL ale celor aprobate (`views` nul numără 0), răspunsurile din feed date trimiterilor ei și suma punctelor lor. „Puncte date” per misiune = suma liniilor cu `delta` pozitiv atribuite acelei misiuni: `submission_approved` și `views` după `ref` (partea dinaintea lui `#`), `like` și `comment` după reacția la care trimit, `feed_reply` după postarea la care s-a răspuns dacă aceasta este o trimitere; bonusurile, invitațiile, cheltuielile și ajustările nu se atribuie nicio misiune. Primii trei fani ai unei misiuni: după puncte descrescător, la egalitate fanul mai vechi (numărul mai mic din id) primul; numele lipsă cade pe id. Lista celor mai activi fani din consolă și coloana din fișier sunt aceeași listă, în aceeași ordine.

**FR-53.** **Accesul la export.** Un singur drum: `GET /consola/export/frontrow/<tabel>`, cu `<tabel>` `pe-misiune` sau `pe-artist` (potrivire exactă; orice altceva dă 404 „Tabelul nu există.”). Îl primesc cei care pot deschide pagina consolei Frontrow (organizator, proprietar); oricine altcineva primește 403 cu textul „Neautorizat.” și niciun octet din rezultate (un artist nu primește fișierul și corpul nu conține „Misiune;”). Toate răspunsurile au `Cache-Control: no-store` și `X-Content-Type-Options: nosniff`.

**FR-54.** **Formatul fișierelor.** UTF-8 cu BOM la început (octeții `EF BB BF`, apoi diacriticele întregi); separatorul de câmp este `;`; fiecare linie, antetul și ultima, se termină cu CRLF; numerele sunt cifre cu virgulă zecimală (nu apar fracții în aceste fișiere); un câmp nul este gol; un text care conține `;` sau `"` sau are spații la capete se pune între ghilimele cu ghilimelele duplicate (`Salut; "lume"` devine `"Salut; ""lume"""`); sfârșiturile de linie dintr-un text se înlocuiesc cu spațiu; un text care ar putea fi rulat de o foaie de calcul ca formulă primește un apostrof în față (FR-58). Numele fișierului: `scena-frontrow-<tabel>.csv`; tipul `text/csv; charset=utf-8`; `Content-Disposition: attachment; filename="..."`. Fiecare rând al ambelor fișiere repetă nota: „Date demo: fani, postări și vizualizări de test. Vizualizările sunt un model, nu o măsurătoare din vreo rețea.” Antetul coloanei de vizualizări spune „MODEL”. Nicio adresă de e-mail nu apare în fișiere, doar „da” sau „nu” pentru bilet.

**FR-55.** **Limba, numere, puncte, glosar.** Un număr de puncte se scrie cu substantivul lui, prin același ajutor în ambele limbi: română: exact 1 este „punct”; de la 0 la 19 „puncte”; de la 20 în sus se pune „de” („de puncte”) cu excepția numerelor ale căror ultime două cifre sunt de la 1 la 19 (101, 111, 119 sunt „puncte”; 100 și 120 sunt „de puncte”); engleză: 1 „point”, altfel „points”; un număr negativ se citește după mărime; un număr nerotund se rotunjește întâi. Exemple RO: 0 puncte, 1 punct, 2 puncte, 19 puncte, 20 de puncte, 21 de puncte, 99 de puncte, 100 de puncte, 101 puncte, 119 puncte, 120 de puncte, 500 de puncte; EN: 1,000 points. Numerele au separatorul de mii al limbii. Nu se pune niciodată un număr direct înaintea unui „puncte” sau „points” fix. Textele datelor demo (titluri și descrieri de misiuni, nume și descrieri de premii, textele postărilor artiștilor, motivul unei respingeri din seed) au traducere engleză în glosar; un text scris de un om se întoarce neschimbat; în română textul este el însuși. Toate traducerile au engleza diferită de română (cu excepția „Meet and greet (demo)”). Dicționarul are exact aceleași chei în ambele limbi, niciuna goală.

**FR-56.** **Ziua și săptămâna Bucureștiului.** Ziua Frontrow merge de la miezul nopții la miezul nopții ora Bucureștiului, nu a UTC: 2026-12-01T21:59:00Z este încă 2026-12-01, 22:00:00Z este 2026-12-02; vara 20:59:00Z este încă ziua aceea, 21:00:00Z este următoarea. Săptămâna este ISO, de luni până duminică, numită `AAAA-Www` (de pildă `2026-W49`), după ziua Bucureștiului: 2026-11-29T20:00:00Z este `2026-W48` (duminică seara), 2026-11-29T22:30:00Z este `2026-W49` (luni 00:30), 2026-12-31 și 2027-01-03 sunt `2026-W53`, 2027-01-04 este `2027-W01`. Săptămâna dinaintea lui 2026-12-01 este `2026-W48`; a lui 2027-01-05 este `2026-W53`. Cheia valabilă are forma an de 4 cifre, `-W`, două cifre de la 01 la 53. Intervalul unei săptămâni (luni, duminică) se află pornind de la 4 ianuarie, care este mereu în săptămâna 1. Se scrie „30 nov. - 6 dec. 2026” (luna o dată dacă săptămâna stă într-una; anul repetat la trecerea anului), cu liniuță simplă.

**FR-57.** **Fișierul „pe misiune”.** Un rând pentru fiecare misiune cu `review` `aprobata` (și deci niciun rând pentru propuneri sau refuzate), în ordinea creării. Coloane, în ordine (16): `Misiune` (titlul, protejat); `Artist` (numele, protejat); `Tip` (`creare`, `interacțiune`, `invitație`); `Stare` (`deschisă`, `închisă`, `expirată`, `propusă`, `refuzată`, `scoasă`, după ceasul de acum); `Termen` (primele 10 caractere ale termenului ISO, adică ziua `AAAA-LL-ZZ`); `Postări`; `Aprobate`; `De aprobat`; `Respinse`; `Vizualizări (MODEL, nu măsurate)`; `Puncte date`; `Cei mai activi fani` (până la 3, „<nume> (<puncte> p)” despărțiți prin „, ”, gol dacă nimeni); `Au bilet (aceiași fani, da/nu)` („<nume> (da)” sau „(nu)”, aceiași fani, aceeași ordine); `Nota`; `Răspunsuri în feed (verificare simulată)`; `Puncte din răspunsuri în feed`. Ultimele două coloane, adăugate la 1 decembrie, vin după `Nota`; cele vechi își păstrează numele și locul. Fără nicio postare, rândurile au zerouri, nu cifre inventate.

**FR-58.** **Fișierul „pe artist”.** Un rând pentru fiecare artist (în ordinea artiștilor). Coloane (15): `Artist` (protejat); `Misiuni aprobate` (câte misiuni aprobate are); `Postări`, `Aprobate`, `De aprobat`, `Respinse` (sume pe misiunile lui); `Vizualizări (MODEL, nu măsurate)` (suma); `Puncte date (din misiuni)` (suma „punctelor date” ale misiunilor lui); `Bonus de săptămână acordat` (suma liniilor `bonus` ale căror `ref` începe cu `<id artist>:`); `Cei mai activi fani` (primii 3 din clasamentul total al artistului, același format ca mai sus; contează numai punctele câștigate pentru acest artist, iar bonusul nu intră); `Au bilet (aceiași fani, da/nu)`; `Nota`; `Răspunsuri în feed (verificare simulată)` și `Puncte din răspunsuri în feed` (totalurile de feed ale artistului, [27](27-frontrow-feed-shop.md)); `Postări ale artistului în feed`. **Protecția formulelor:** orice text introdus de un om (nume de fan, titlu, nume de artist, lista fanilor) care începe cu `=`, `+`, `-` sau `@`, sau cu tab sau retur de car, primește un apostrof în față, inclusiv `-1+1` (cifre după minus nu fac textul inofensiv). Un câmp numeric nu se protejează.

**FR-59.** **Scrieri una câte una.** O funcție citește starea, poate aștepta amprenta unui cod și o scrie înapoi; două cereri nu trebuie să fie în același timp între „citit” și „scris”. Toate scrierile Frontrow trec printr-o coadă în serverul aplicației (cu magazia la distanță, fiecare scriere se reface la conflict de versiune). Două cereri simultane pentru ultima unitate de stoc: doar una o ia ([27](27-frontrow-feed-shop.md)).

**FR-60.** **Persistența.** O singură colecție `frontrow`; citirea adună rândurile după fel și sortează jurnalul după `seq` și postările de feed după `created_at`, apoi id. O scriere atinge numai rândurile al căror obiect s-a schimbat; nimic nu se șterge. O magazie veche (dinaintea feedului, fără postări de artiști, conturi legate, răspunsuri) se citește fără greșeală: părțile noi sunt goale, cele vechi toate prezente; forma stării este recunoscută dacă are tablourile ei vechi. Pornirea datelor pe o magazie care deja are Frontrow nu rescrie niciun rând: adaugă doar ce lipsește (premiile, cele patru postări dacă nu există niciuna și artiștii demo sunt încă acolo, cele două legături dacă nu există nicio legătură și fanii demo și cumpărătorii sunt liberi), iar a doua oară nu adaugă nimic. Pornirea pe o magazie goală încarcă seed-ul complet ([04](04-start-reset.md)).

**FR-61.** **Resetarea.** „Pornește de la zero” șterge rândurile `frontrow` și `outbox` (grupa „Frontrow: artiști, fani, misiuni, postări și jurnalul de puncte” / EN „Frontrow: artists, fans, missions, posts and the points journal”) și le repune pe cele de pornire; fanii creați de oameni, jurnalul nou, legăturile noi, cererile, invitațiile, bonusurile dispar; se păstrează cele două legături ale seed-ului (`f-1` și `f-3`). Un fan nou după resetare primește din nou `f-6`.

**FR-62.** **Etichete obligatorii.** Orice cifră de vizualizări poartă „MODEL”; datele inventate poartă „Date demo”; legătura conturilor sociale și răspunsurile din feed spun „simulat” în demo. Textele de interfață și cele din seed nu au linie lungă (liniuță lungă) în nicio limbă, în nicio pagină a zonei (testat pe `/frontrow`, `/frontrow/intra`, `/frontrow/misiuni`, `/frontrow/eu` și consolă), nici în fișiere, nici în notă.

**FR-63.** **Textele de eroare.** Un cod de eroare de domeniu se arată prin textul cheii `fr.err.<cod>` din dicționar (5.9); un cod fără text propriu se arată cu „Nu a mers. Încearcă din nou.” / „That did not work. Try again.” Mai multe coduri într-un răspuns se arată în același Notice, textele despărțite printr-un spațiu. Formularele nu afișează textul intern englezesc al domeniului.

**FR-64.** **Cifrele, într-un singur loc.** Toate cifrele de mai jos se țin într-un singur obiect de configurare, nu ca valori libere în cod (5.7).

**FR-65.** **Panoul unui act.** Pentru un artist: misiunile actului (toate: și propuse, și refuzate), ordonate ca la FR-17; postările aprobate făcute pentru act, cea mai recent decisă prima; totaluri: postări (toate trimiterile la misiunile lui), aprobate, suma vizualizărilor MODEL, răspunsurile din feed la postările actului și la trimiterile fanilor pentru el, postările lui din feed; postările lui din feed, cea mai nouă prima. Trimiterile în așteptare sau respinse rămân la organizator. Un artist nu vede nimic al altui act (nici misiuni, nici nume, nici postări).

### 5.2 Intrarea și ieșirea fanului

**5.2.1 Intrare nouă (acțiune de formular la `/frontrow/intra`, câmp `name`).** Pași, în ordine:

1. Rolul trebuie să fie client sau proprietar; altfel răspuns cu eroarea `staff_session`, fără alte scrieri.
2. Dacă sesiunea are un cumpărător: `use_account`.
3. Fără cheie de sesiune configurată (variabila de mediu `SCENA_SESSION_SECRET` sau absența parolei în dezvoltare): `generic`.
4. Se citește cookie-ul de invitație (cod de 7 caractere, dacă este).
5. Într-o singură scriere serializată: se validează numele (FR-38), se face codul (FR-37), se face fanul (id nou, `code_hash`, `created_at` acum, `demo` fals); dacă există invitație se încearcă `referral` (FR-35); o refuzare a invitației nu oprește intrarea.
6. Dacă numele e greșit: răspuns cu `name_invalid`.
7. Se pune sesiunea fanului (FR-48); dacă nu se poate: `generic`.
8. Dacă exista invitație, cookie-ul ei se șterge (și când înregistrarea a fost refuzată).
9. Se reîmprospătează paginile; răspunsul conține codul în clar, o singură dată.

**5.2.2 Revenire cu cod (acțiune la `/frontrow/intra`, câmp `code`).** Pași: (1) la fel ca 5.2.1 pașii 1 și 2; (2) se citește fereastra sesiunii din cookie (FR-41); (3) într-o scriere serializată se rulează încercarea (FR-40); starea cu contorul aplicației actualizat se scrie și când a fost o greșeală; (4) se scrie cookie-ul încercărilor (șters dacă numărul este 0); (5) blocat: `too_many`; fără fan: `code_unknown`; (6) fan găsit: se pune sesiunea (FR-48); dacă nu se poate: `generic`; (7) redirecționare la `/frontrow/eu`.

**5.2.3 Ieșire.** Formular fără câmpuri la `/frontrow/eu`; FR-48.

### 5.3 Contul de client și legarea

**5.3.1 Primul pas (`/frontrow`, câmp `name`).** Trebuie să fie sesiune de client cu cumpărător (altfel `client_missing`). Se rulează FR-44 într-o scriere serializată. Eroare: coduri. Succes: redirecționare la `/frontrow/eu`.

**5.3.2 Legarea unui profil vechi (`/frontrow`, câmp `code`, gol sau completat).** Trebuie să fie sesiune de client cu cumpărător (`client_missing`). Dacă `code` este gol: se citește cookie-ul profilului amintit (FR-42); fără profil valid: `no_remembered` („Nu mai știm profilul vechi din acest browser. Scrie codul lui mai jos.”); cu profil: legare (FR-43). Dacă `code` este completat: se aplică limitele din FR-40 (aceleași contoare), greșit sau blocat dă `code_unknown` sau `too_many`; un cod bun duce la legarea acelui profil în propria lui scriere (numărul greșelilor se golește). Refuzurile legării întorc `fan_bound` sau `client_has_profile`. Succes: se șterg cookie-urile profilului amintit și „Nu acum”, redirecționare la `/frontrow/eu`.

**5.3.3 „Nu acum”.** Doar pentru un cumpărător: pune cookie-ul „Nu acum” (30 de zile) și duce la `/frontrow`. Profilul rămâne cum era și se poate lega oricând cu codul lui. Oferta nu se mai face în acest browser, nici pe pagina clientului.

**5.3.4 Panoul și mai multe profiluri.** Dacă browserul a intrat și cu un cod ca un profil nelegat, iar contul cumpărătorului are deja alt profil (FR-43), panoul arată banda galbenă `two-profiles`; punctele celor două nu se unesc și nu se pierd, iar profilul vechi se deschide cu codul într-o fereastră separată (sesiune separată).

### 5.4 Trimiterea dovezii și invitația prin link

**5.4.1 Trimiterea (acțiune la pagina misiunii; câmpuri `mission`, `way`, `link`).** (1) Trebuie sesiune de client sau proprietar (`not_allowed`). (2) Fanul se află din sesiune (FR-02) și se rulează FR-18 într-o scriere serializată. (3) Eroare: codurile. Succes: bandă „Dovada a intrat la aprobare...”, paginile se reîmprospătează.

**5.4.2 Linkul personal (`GET /frontrow/r/<cod>`).** Intrare: codul din cale. Pași: se normalizează; se verifică (FR-34); se răspunde 303 la `/frontrow/intra` cu `Cache-Control: no-store`; dacă codul este al unui fan, se pune cookie-ul de invitație (`scena_fr_invitat`, 7 zile, `HttpOnly`, `SameSite=Lax`, `Secure` în producție). Pagina `/frontrow/intra` arată banda „Ai venit prin invitația unui prieten...” cât timp cookie-ul există. Cookie-ul se folosește o singură dată, la prima intrare nouă (5.2.1).

### 5.5 Acțiunile organizatorului

Toate se fac din consolă, cer rolul „organizator” sau proprietarul și, în domeniu, același drept (FR-03); altfel răspunsul este `not_allowed` („Rolul tău nu poate face asta.”) și nu se scrie nimic.

| Acțiune | Câmpuri | Rezultat vizibil |
|---|---|---|
| Creează misiune | `artist`, `title`, `description`, `song`, `deadline` (zi), `points`, `type`, `ways` (zero sau mai multe) | succes „Misiunea a fost creată.”; erori colectate (FR-06); `points` gol sau text devine eroarea de puncte; termen invalid, `mission_deadline` |
| Închide misiune | `mission` | fără mesaj; cardul arată „Închisă” |
| Decide propunere | `mission`, `decision` (`approve` = deschide; orice altceva = refuză) | fără mesaj; propunerea iese din coadă; erorile (`already_decided`, `mission_deadline`, `mission_retired`) nu se arată, doar nu se schimbă nimic |
| Decide trimitere | `submission`, `decision` (`approve`; orice altceva = respinge cu `reason`) | „Aprobată. Punctele au intrat în jurnal.” sau „Respinsă. Fanul vede motivul.”; erori colectate |
| Actualizează vizualizările | niciunul | „Gata. Puncte noi din vizualizări: <n>.” |
| Postare în feed, bonus de clasament, decizie la cerere de premiu, comutator „doar cu bilet” | | [27](27-frontrow-feed-shop.md) |

Decizia unei cereri de premiu aprobate poate scrie și o acreditare de demo în înregistrarea oamenilor (modulele [12](12-oameni.md) și [14](14-acreditari-poarta-teren.md)) și, pentru un bilet de festival, o intenție în `outbox`; refuzul întoarce punctele; acestea sunt în [27](27-frontrow-feed-shop.md).

### 5.6 Rute și acțiuni

| Metodă și cale | Intrare | Ieșire | Coduri |
|---|---|---|---|
| `GET /frontrow/r/<cod>` | codul în cale | 303 la `/frontrow/intra`, `Cache-Control: no-store`, eventual cookie de invitație | niciun cod de eroare; cod necunoscut dă tot 303, fără cookie |
| `GET /consola/export/frontrow/<tabel>` | `pe-misiune` sau `pe-artist` | fișierul CSV (FR-54) | 200; 403 „Neautorizat.”; 404 „Tabelul nu există.” |
| Pagini `GET` | `/frontrow`, `/frontrow/intra`, `/frontrow/eu`, `/frontrow/misiuni`, `/frontrow/misiuni/<id>`, `/consola/frontrow?vedere=<fila>` | HTML | 403 pentru rol greșit (poarta); 404 pentru misiune neaprobată sau inexistentă și pentru consolă fără drept de pagină |
| Acțiuni de fan | intrare (`name`), revenire (`code`), ieșire, pas de cont (`name`), legare (`code`), „Nu acum”, trimitere (`mission`, `way`, `link`) | succes: codul o dată, notificare sau redirecționare; eroare: lista de coduri | coduri din 5.9 |
| Acțiuni de organizator | 5.5 | notificare sau fără mesaj | `not_allowed` și cele din 5.9 |

Acțiunile pot fi implementate ca rute POST sau ca acțiuni de server, dar trebuie să păstreze aceleași câmpuri, aceeași ordine de verificări și aceleași coduri. Fiecare acțiune reușită reîmprospătează afișarea paginilor afectate.

### 5.7 Cifrele motorului de puncte (configurare, într-un singur loc)

| Cifră | Valoare |
|---|---|
| Puncte pe 1000 de vizualizări întregi | 10 |
| Plafon de puncte din vizualizări pe o postare | 200 |
| Prag Superfan (puncte strânse) | 1000 |
| Prag Crew | 5000 |
| Puncte de bază ale unei misiuni | 1 până la 1000 |
| Titlu misiune | 3 până la 80 de caractere |
| Descriere | cel mult 500 |
| Piesă | cel mult 80 |
| Link de dovadă | cel mult 500 |
| Nume de fan | 2 până la 40 |
| Motiv de respingere | 3 până la 280 |
| Puncte pentru invitație | 150 (o dată pe prieten) |
| Răspuns în feed | 5 puncte, o dată pe fan și postare, cel mult 10 postări cu puncte pe fan pe zi București (deci cel mult 50 de puncte pe zi); depășirea dă 0 puncte; apreciere și repostare nu dau nimic ([27](27-frontrow-feed-shop.md)) |
| Text postare feed; mâner cont | cel mult 140 de caractere; 2 până la 30 ([27](27-frontrow-feed-shop.md)) |
| Bonus de săptămână, locurile 1, 2, 3 | 500, 300, 150 (numai organizatorul le acordă) |
| Câți fani arată un clasament | 20 |
| Motivul unui refuz de premiu | 3 până la 280 |
| Cod de intrare | 16 caractere, 4 grupe de 4 |
| Cod de invitație | 7 caractere |
| Greșeli de cod pe sesiune | 5 în 10 minute |
| Greșeli de cod în toată aplicația | 30 într-un minut |
| Sesiune de client | 12 ore |
| Cookie profil amintit, „Nu acum” | 30 de zile |
| Cookie încercări | 1 oră |
| Cookie invitație | 7 zile |
| Linii „de unde vin punctele” | 20 |
| Primii fani pe rând de export | 3 |
| Acces dat de un premiu aprobat | bilet: zona „perimetru”, 72 de ore; meet and greet: „perimetru” și „vip-vest”, 6 ore; backstage: „perimetru” și „vip-vest”, 72 de ore (merchandise nu dă acces) |
| Model de vizualizări | mărime 2000 + (amprentă modulo 16000); constanta de timp 36 de ore |

**Algoritmul codului de invitație (FR-34).** Fie `h` amprenta FNV-1a (FR-32) a textului `frontrow-ref-v1|<id fan>|<created_at>`. Pentru poziția `i` de la 0 la 6: se adaugă litera de index `h` modulo 32 (cei mai mici 5 biți) din alfabetul de 32; apoi, dacă `i` este 3, `h` devine amprenta FNV-1a a textului `<cele 4 litere deja scrise>|<id fan>`; altfel `h` se deplasează cu 5 biți la dreapta (fără semn). Rezultatul are 7 litere.

**Alfabetul de 32:** `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`.

### 5.8 Exportul CSV, pas cu pas

1. Se verifică dreptul (FR-53): fără drept, 403 „Neautorizat.”, apoi tabelul (404 „Tabelul nu există.”).
2. Se citește starea Frontrow și harta „fan are bilet” (FR-46) într-o singură trecere.
3. Se construiește antetul și rândurile (FR-57, FR-58) cu ceasul serverului pentru coloana `Stare`.
4. Se aplică FR-54 la fiecare câmp, în ordine: număr cu virgulă; text cu înlocuire de linii, apostrof dacă începe cu `=`, `+`, `@`, tab, sau cu `-` urmat de ceva ce nu este cifră; ghilimele dacă are `;`, `"` sau spații la capete. (Textele protejate din FR-58 au deja apostrof, așa că nu primesc un al doilea.)
5. Se întoarce corpul cu BOM, cu CRLF la fiecare linie, cu antetele din FR-54.

Un fișier pentru o instalare fără nicio postare este tot valid: antet și rânduri cu zerouri.

### 5.9 Codurile de eroare și textele lor

| Cod | RO | EN |
|---|---|---|
| `generic` (și orice cod necunoscut) | Nu a mers. Încearcă din nou. | That did not work. Try again. |
| `not_allowed` | Rolul tău nu poate face asta. | Your role cannot do this. |
| `staff_session` | Ești conectat cu alt rol. Folosește parola de proprietar sau o fereastră nouă ca să intri ca fan. | You are signed in with another role. Use the owner password or a new window to enter as a fan. |
| `use_account` | Ești conectat cu un cont de client. Frontrow se deschide cu acest cont, fără alt cod. | You are signed in with a client account. Frontrow opens with this account, with no other code. |
| `client_missing` | Intră mai întâi ca client (cumpără un bilet). | Sign in as a client first (buy a ticket). |
| `fan_bound` | Profilul acesta este deja legat de alt cont de client. Un profil are un singur cont. | This profile is already tied to another client account. A profile has one account. |
| `client_has_profile` | Contul tău de client are deja un profil Frontrow. Un cont are un singur profil: punctele celor două nu se unesc și nu se pierd, fiecare rămâne la profilul lui. Rămâi pe profilul legat de cont; cel vechi se poate folosi în continuare cu codul lui, într-o fereastră separată. | Your client account already has a Frontrow profile. An account has one profile: the points of the two are not merged and not lost, each stays on its own profile. Stay on the profile tied to the account; the old one can still be used with its code, in a separate window. |
| `no_remembered` | Nu mai știm profilul vechi din acest browser. Scrie codul lui mai jos. | We no longer know the old profile of this browser. Type its code below. |
| `fan_missing` | Intră mai întâi ca fan. | Enter as a fan first. |
| `name_invalid` | Numele are nevoie de 2 până la 40 de caractere. | The name needs 2 to 40 characters. |
| `code_unknown` | Nu găsim acest cod. Verifică-l sau intră cu un nume nou. | We cannot find this code. Check it, or enter with a new name. |
| `too_many` | Prea multe încercări greșite. Încearcă din nou peste câteva minute. | Too many wrong tries. Try again in a few minutes. |
| `link_empty` | Lipește linkul postării. | Paste the link of your post. |
| `link_long` | Linkul este prea lung. | The link is too long. |
| `link_invalid` | Asta nu pare o adresă web. Copiază linkul întreg al postării. | That does not look like a web address. Copy the full link of the post. |
| `link_scheme` | Sunt acceptate doar linkuri care încep cu http sau https. | Only links that start with http or https are accepted. |
| `mission_title` | Titlul are nevoie de 3 până la 80 de caractere. | The title needs 3 to 80 characters. |
| `mission_description` | Descrierea este prea lungă. | The description is too long. |
| `mission_song` | Numele piesei este prea lung. | The song name is too long. |
| `mission_artist` | Alege un artist. | Choose an artist. |
| `mission_type` | Alege tipul misiunii. | Choose the mission type. |
| `mission_deadline` | Termenul trebuie să fie o zi din viitor. | The deadline must be a day in the future. |
| `mission_points` | Punctele de bază: un număr întreg de la 1 la 1000. | Base points: a whole number from 1 to 1000. |
| `mission_ways` | Alege cel puțin o cale de a face misiunea. | Allow at least one way of doing the mission. |
| `mission_missing` | Misiunea nu există. | This mission does not exist. |
| `mission_not_open` | Misiunea nu mai primește dovezi. | This mission no longer takes proofs. |
| `mission_retired` | Acest tip de misiune a fost scos. | This type of mission was taken out. |
| `way_not_allowed` | Calea aleasă nu este permisă la această misiune. | The chosen way is not allowed for this mission. |
| `way_not_ready` | Această cale vine în tranșa următoare. Folosește conținut propriu. | This way comes in the next tranche. Use your own content. |
| `already_submitted` | Ai trimis deja o dovadă la această misiune. | You already sent a proof for this mission. |
| `submission_missing` | Postarea nu există. | This post does not exist. |
| `already_decided` | Pentru această postare s-a hotărât deja. | This post has already been decided. |
| `reject_reason` | Scrie motivul respingerii, ca fanul să-l poată citi. | Write the reason for the rejection, so the fan can read it. |
| `reject_reason_long` | Motivul este prea lung. | The reason is too long. |
| `ref_unknown`, `ref_self`, `ref_already`, `ref_not_new`, `journal_*` | fără text de fan propriu: se arată textul general | (nu ajung la fan: invitația refuzată nu oprește intrarea, iar jurnalul nu este scris din formulare) |

Codurile de la feed, clasament și shop (`post_missing`, `out_of_stock`, `level_too_low`, `already_pending`, `not_enough_points`, `reward_missing`, `request_missing`, `artist_missing`, `week_invalid`, `no_ranking`, `own_post`, `link_missing`, `already_replied`, `feed_link_https`, `feed_link_host`, `feed_link_path`, `post_duplicate`, `caption_long`, `network_invalid`, `handle_invalid`, `ticket_required`) au textele în [27](27-frontrow-feed-shop.md).
### Diagrama fluxului unei misiuni

```mermaid
flowchart LR
  ORG[Organizatorul creează misiunea] --> LIST[/frontrow/misiuni/]
  FAN[Fanul intră cu biletul] --> LIST
  LIST --> SUB[Fanul trimite dovada]
  SUB --> QUEUE[Coada de aprobare din consolă]
  QUEUE -- aprobă --> PTS[Puncte în soldul fanului]
  QUEUE -- refuză --> REF[Refuz cu motiv]
  PTS --> RANK[Clasament și magazinul de premii]
  PTS --> CSV[Rezultate și export CSV]
```



## 6. Integrări și cazuri limită

### 6.1 Servicii externe și API-uri de browser

- **Nicio rețea socială nu este apelată.** TikTok, Instagram și YouTube sunt doar nume de gazde în linkuri; nu se încarcă, nu se încorporează, nu se citește nicio cifră. Vizualizările sunt un model calculat (FR-32). Legarea contului este simulată (nu se verifică decât forma numelui, [27](27-frontrow-feed-shop.md)).
- **Variabile de mediu (numai nume):** `SCENA_SESSION_SECRET` (cheia cu care se semnează sesiunile de rol și cookie-urile Frontrow; fără ea, în afara producției și fără parolă, se folosește o cheie fixă de dezvoltare, iar într-un site neconfigurat intrarea fanului întoarce eroarea generală) și `SCENA_PASSWORD` (parola proprietarului, [01](01-poarta-roluri-qr.md)). Nicio variabilă nouă nu este cerută de acest modul.
- **API-uri de browser:** `navigator.clipboard.writeText` (butonul „Copiază linkul”; dacă browserul refuză, linkul se selectează și un rând de stare spune asta); Web Crypto (`crypto.getRandomValues` pentru codul de intrare, SHA-256 pentru amprentă, HMAC-SHA-256 pentru cookie-uri); `Intl` pentru date și numere în ora Bucureștiului și limba paginii.
- **Cod QR:** acreditarea de demo din panou se desenează cu un QR generat pe server (modulul [14](14-acreditari-poarta-teren.md)); în acest modul contează doar că panoul o arată.
- **Timeouts:** nu există apeluri externe, deci nici timeout-uri. Singurele durate sunt cele din 5.7 (ferestre de încercări, valabilități de cookie).
- **Magazia:** toate scrierile merg prin magazia unică ([02](02-magazie-date.md)), serializate (FR-59).

### 6.2 Cazuri limită

| Caz | Ce se întâmplă |
|---|---|
| Un fan aprobat de două ori (două clicuri, două ferestre) | a doua aprobare întoarce același rezultat, nu adaugă nicio linie și nu schimbă `decided_at` |
| Aprobare după ce misiunea a expirat sau a fost închisă | se poate; punctele se scriu normal |
| Fan care trimite la o misiune, apoi este respins, apoi trimite iar | permis; a doua trimitere este una nouă, id nou |
| Două trimiteri simultane ale aceluiași fan la aceeași misiune | scrierile sunt serializate: prima reușește, a doua primește `already_submitted` |
| Trimitere la o misiune a cărei termen e exact acum | misiunea este „expirată” de la milisecunda termenului: `mission_not_open` |
| Misiune de tip „interacțiune” în magazia veche | „Scoasă”, fără puncte afișate, fără dovezi, aprobarea unei trimiteri vechi nu scrie puncte, propunerea veche se poate doar refuza |
| Propunere aprobată după termen | `mission_deadline`; se poate refuza |
| Propunere decisă a doua oară | `already_decided` |
| Termen ales în trecut sau azi la o oră care a trecut | ziua de azi la 23:59 București este în viitor și se acceptă; ziua de ieri dă `mission_deadline` |
| Zi fără sens în formular (`2026-13-40`, gol) | `mission_deadline` |
| Formular de misiune cu puncte goale sau literă | eroarea de puncte |
| Formular de misiune cu tip necunoscut | `mission_type` |
| Cod de intrare tastat cu litere mici, spații, liniuțe sau cu `_` | se normalizează (doar A-Z și 0-9 contează) |
| Cod de 16 caractere care nu există | `code_unknown`, o greșeală numărată |
| Același nume intrat de două ori | doi fani, coduri diferite; nu se spune niciodată că numele exista |
| Sesiune blocată, cod corect | refuz `too_many`, fără să se verifice codul și fără să se mai numere |
| Cookie-ul încercărilor șters, falsificat sau expirat | fereastră goală pentru sesiune; contorul aplicației rămâne |
| Fan demo (fără cod) | nu poate fi deschis cu niciun cod, nici cu șirul gol |
| Cumpărător fără profil intră pe `/frontrow/eu` | panoul cere intrarea (butonul „Intră ca fan”), fără 403 |
| Cumpărător cu profil legat vizitează `/frontrow` | redirecționare la `/frontrow/eu` |
| Cumpărător cu profil și, în același browser, un profil vechi cu cod | pagina arată banda `two-profiles`; nimic nu se unește |
| Două conturi încearcă același profil vechi | al doilea primește `fan_bound`; apoi își face profilul lui |
| Legare repetată a aceleiași perechi | nu schimbă nimic |
| Cod de invitație necunoscut sau de 7 caractere greșite | redirecționare tot 303, fără cookie |
| Invitat care își folosește propriul link | `ref_self`, intră fără invitator |
| Prieten cu invitator deja | primul rămâne |
| Prieten care are deja o postare aprobată | nu mai este nou (`ref_not_new`) |
| Invitatorul dispărut din magazie | nu se plătește nimic |
| A doua postare aprobată a prietenului | nu plătește a doua oară |
| Actualizare de vizualizări rulată de două ori | a doua adaugă 0 puncte |
| Actualizare la 400 de zile după aprobare | punctele din vizualizări nu depășesc 200 pe postare |
| Postare în așteptare sau respinsă la actualizare | nu se atinge: `views` rămâne nul |
| Fan cu 1000 de puncte strânse exact | Superfan; cu 999 încă Fan |
| Fan care cheltuiește puncte | soldul scade, nivelul nu |
| `views` nul într-o trimitere aprobată (date vechi) | se arată „-” și se tratează ca 0 la conversie |
| Nume de fan sau titlu care începe cu `=`, `+`, `-`, `@` în CSV | primește apostrof; `-1+1` la fel |
| Nume cu `;` sau ghilimele în CSV | câmp între ghilimele, ghilimelele duplicate |
| Export fără nicio postare | antet și rânduri cu zerouri, nu cifre inventate |
| Export cerut de artist, fan, anonim | niciun octet din rezultate; nu 200 |
| Tabel necunoscut la export | 404 „Tabelul nu există.” |
| Linkul de dovadă cu `javascript:` sau `data:` | `link_scheme`; nu se stochează și nu se desenează |
| Linkul de dovadă cu parolă în adresă, fără punct în gazdă, 600 de caractere | `link_invalid`, `link_invalid`, `link_long` |
| Gazdă `tiktok.com.evil.example` sau `nottiktok.com` | „Alt site” |
| `/frontrow/misiuni/<id>` pentru o propunere sau un id necunoscut | 404 |
| `?vedere=` necunoscut pe consolă | se deschide „De aprobat” |
| Un rol de personal sau artist pe orice pagină `/frontrow` | 403 de la poartă |
| Browser fără clipboard | linkul se selectează, rândul spune „Nu am putut copia...” |
| Magazie veche fără postări de feed, conturi legate sau răspunsuri | se încarcă; părțile noi sunt goale |
| Jurnal cu `seq` care sare sau cu o pereche repetată | nu este „consecvent”; aplicația nu trebuie să scrie niciodată un astfel de jurnal |
| Resetare | fanii noi, jurnalul nou, legările noi dispar; revin cei 5 fani, cele 4 misiuni și legările `f-1`, `f-3` |

### 6.3 Precizări

Precizările de mai jos câștigă în fața oricărei alte secțiuni.

1. **Tipul „interacțiune” nu se oferă nimănui.** Nu apare în listele de alegere, nu poate fi creat sau propus, nu primește dovezi. Rămâne doar ca să încarce o magazie veche și ca istoric.
2. **Aprobarea unei trimiteri la o misiune scoasă este permisă, dar nu scrie puncte.** Invitația: o astfel de aprobare numără ca prima postare aprobată a prietenului (poate plăti invitația).
3. **„Termen” înseamnă ultima zi, la 23:59 ora Bucureștiului.** În fișierul „pe misiune” coloana „Termen” arată doar ziua `AAAA-LL-ZZ`, din textul ISO în UTC al termenului (pentru 23:59 București aceeași zi).
4. **Eticheta „Are bilet” nu o scrie nimeni.** Se calculează la fiecare citire din comenzile magazinului. Un export fără harta de bilete (apel intern fără ea) scrie „nu” la toți; ruta de export trece mereu harta reală.
5. **Zona fanilor nu are o rută de date publică pentru fani**: tot ce face un fan trece prin acțiuni de formular cu sesiunea lui. Un nou API nu este cerut.
6. **După un cod greșit, mesajul este același pentru orice cod greșit** (nu se spune dacă un nume sau un cod „aproape corect” există).
7. **Pagina `/frontrow/intra` nu arată codul decât imediat după intrare.** Dacă fanul reîncarcă, formularul de nume revine și codul nu mai poate fi reafișat.
8. **Cardul din paginile clientului** (secțiunea 3.8) este desenat de acest modul, dar așezat de [24](24-magazin-cos-plata.md) și [25](25-bilet-locatie.md).
9. **Acțiunile „Închide misiunea” și „Deschide misiunea”/„Refuză” nu au mesaj de succes sau de eroare** în interfață; rezultatul se vede prin reîncărcarea listei. Erorile lor de domeniu nu se arată. Un builder poate adăuga mesaje, dar nu trebuie să schimbe regulile.
10. **Câmpurile formularului de misiune** nu sunt specificate dacă se golesc după succes; poate să le golească sau nu.
11. **Zona artistului** (`/artist/<act>/misiuni`) folosește funcțiile de domeniu din FR-15, FR-16 și FR-65; ecranul ei se descrie în [29](29-studio-artisti.md).
12. **Studioul fanului** (`/frontrow/studio`, `/frontrow/studio/<șablon>`) este în [28](28-frontrow-studio-fani.md); în bara de navigare apare ca filă „Studio” între „Feed” și „Clasament”.
13. **Campaniile de clipuri** ([32](32-campanii-clipuri.md)) nu citesc punctele Frontrow și nu le scriu; un fan nu primește puncte de acolo.
14. **Rezultatele și raportul de după eveniment** ([17](17-venituri-parteneri-raport.md)) pot citi cifrele de aici (postări, puncte date), dar numai prin funcțiile de citire din FR-52.

## 7. Criterii de acceptare

Toate liniile se verifică cu datele din secțiunea 4.9 (seed-ul din [04](04-start-reset.md), secțiunea 4.15) și cu ceasul testelor, „momentul de test”, adică 2026-12-01T10:00:00Z. Un test care nu spune altfel pornește de la seed-ul curat.

### 7.1 Grupul de teste «starea misiunii după ceas»

1. Dacă o misiune aprobată are termenul 2026-12-10T00:00:00Z și ceasul este 2026-12-09T23:59:59.999Z, atunci starea este „deschisă”.
2. Dacă ceasul este exact 2026-12-10T00:00:00Z sau mai târziu (2027-01-01), atunci starea este „expirată”.
3. Dacă misiunea are `closed_at` setat, atunci starea este „închisă” oricare ar fi ceasul, înainte sau după termen.

### 7.2 Grupul de teste «crearea, închiderea și propunerea unei misiuni»

4. Dacă organizatorul creează o misiune pentru `a-1` cu titlul „Un clip nou”, 80 de puncte, tip creare, căile propriu și ai, atunci misiunea are id `m-5`, `review` aprobata, `proposed_by` organizator, `closed_at` nul, `demo` fals, și sunt 5 misiuni în stare.
5. Dacă un fan, un artist sau nimeni încearcă să creeze, atunci rezultatul este `not_allowed` în toate cele trei cazuri.
6. Dacă titlul este „ a ” (un caracter după tăiere), artistul este „nope”, termenul este chiar acum, punctele 0 și căile goale, atunci se întorc deodată `mission_artist`, `mission_deadline`, `mission_points`, `mission_title`, `mission_ways`.
7. Dacă punctele sunt 1,5 sau 5000, atunci `mission_points`; dacă termenul este „tomorrow”, atunci `mission_deadline`.
8. Dacă tipul este invitație și s-au trimis căile ai și clipuri, atunci căile memorate sunt doar propriu.
9. Dacă se cere tipul „interacțiune” la creare sau la propunere, atunci `mission_type`; lista de tipuri alese de oameni este exact creare, invitație.
10. Dacă organizatorul închide `m-1` la momentul de test și o închide din nou 5 ore mai târziu, atunci `closed_at` rămâne momentul de test.
11. Dacă altcineva decât organizatorul închide, atunci `not_allowed`; dacă misiunea `m-99` nu există, atunci `mission_missing`.
12. Dacă artistul `a-2` propune o misiune (chiar dacă formularul spune `a-1`), atunci misiunea este pentru `a-2`, `review` propusa, `proposed_by` artist, starea este „propusă” și este ultima din listă.
13. Dacă propune un organizator, un fan, nimeni sau un artist fără act, atunci `not_allowed`; dacă titlul propunerii este gol, atunci `mission_title`.
14. Dacă organizatorul aprobă o propunere, atunci este „deschisă”; dacă o refuză, atunci este „refuzată”.
15. Dacă un artist sau un fan încearcă să decidă, atunci `not_allowed`; dacă propunerea este deja decisă, atunci `already_decided`; dacă se aprobă la 5 zile după ce termenul a trecut, atunci `mission_deadline`; dacă id-ul nu există, atunci `mission_missing`.

### 7.3 Grupul de teste «trimiteri și decizii»

16. Dacă un fan nou trimite la `m-1` linkul `https://www.tiktok.com/@ana/video/1` cu calea propriu, atunci trimiterea este `de_aprobat`, `host` tiktok, `views` nul, `reject_reason` nul, iar numărul trimiterilor crește cu 1.
17. Dacă același fan mai trimite o dată la `m-1`, atunci `already_submitted`; la `m-3` poate; și după ce prima este aprobată tot `already_submitted`.
18. Dacă `f-4` (respins la `m-3` în seed) trimite din nou la `m-3`, atunci reușește.
19. Dacă un fan nou trimite la `m-1` când `f-1` are deja acolo o trimitere, atunci reușește (locul altuia nu contează).
20. Dacă linkul este `javascript:alert(1)`, atunci `link_scheme`; dacă este „hello”, atunci `link_invalid`.
21. Dacă ceasul este 13 zile mai târziu sau misiunea a fost închisă, atunci `mission_not_open`.
22. Dacă calea este ai sau clipuri la `m-1`, atunci `way_not_ready`; dacă este ai la `m-2` (care permite doar propriu), atunci `way_not_allowed`.
23. Dacă actorul este nimeni sau organizator, atunci `not_allowed`; dacă fanul este `f-404`, atunci `fan_missing`; dacă misiunea este `m-99`, atunci `mission_missing`.
24. Dacă organizatorul aprobă `s-2` (a lui `f-2`), atunci soldul lui `f-2` trece de la 10 la 110, trimiterea are `decided_by` organizator și `views_source` model, iar ultima linie de jurnal este `f-2`, +100, `submission_approved`, `s-2`.
25. Dacă `s-2` este aprobată a doua oară (3 ore mai târziu), atunci rezultatul spune „deja aprobată”, jurnalul rămâne identic, `decided_at` rămâne momentul de test și jurnalul este consecvent.
26. Dacă aprobă un artist, un membru sau nimeni, atunci `not_allowed`.
27. Dacă organizatorul respinge `s-3` cu motivul „  Clipul nu folosește piesa.  ”, atunci `status` respinsa, motiv „Clipul nu folosește piesa.” (tăiat), jurnalul neschimbat.
28. Dacă motivul este gol sau doar spații, atunci `reject_reason`; dacă are 300 de caractere, atunci `reject_reason_long`.
29. Dacă se respinge `s-1` (aprobată) sau se aprobă/respinge `s-5` (respinsă), atunci `already_decided`; dacă `s-99`, atunci `submission_missing`.
30. Dacă `m-1` a fost închisă și organizatorul aprobă `s-2` cinci ore mai târziu, atunci aprobarea reușește.

### 7.4 Grupul de teste «vizualizări și puncte din ele»

31. Dacă organizatorul actualizează vizualizările la 3 zile după seed, atunci se adaugă puncte (mai mult de 0); a doua rulare în același moment adaugă 0 și lasă jurnalul identic.
32. Dacă ceasul este 400 de zile mai târziu, atunci punctele din vizualizări ale lui `s-1` sunt egale cu conversia vizualizărilor lui și nu depășesc 200; jurnalul rămâne consecvent.
33. Dacă se actualizează la 30 de zile după seed, atunci `s-2` și `s-5` rămân cu `views` nul, iar liniile lui `f-2` sunt doar cele două `feed_reply`.
34. Dacă actualizează un fan sau nimeni, atunci `not_allowed`.
35. Dacă vizualizările sunt 0, 999, 1000, 2999, 12 000, atunci punctele sunt 0, 0, 10, 20, 120; la 20 000 și la 5 000 000 sunt 200; la -5 și nenumeric sunt 0; cu configurația 4 puncte la mie și plafon 15, 5000 dă 15 și 2000 dă 8.
36. Dacă se calculează vizualizările MODEL ale lui `s-1` la două momente cu 10 ore și 100 de ore după aprobare, atunci același apel dă același număr, numărul nu scade, este 0 la momentul aprobării și 0 dacă aprobarea este în viitor.
37. Dacă se calculează pentru `s-1` după 84 de ore, atunci rezultatul este 8774 (mărimea 9716); pentru `s-4` după 60 de ore, 10430 (mărimea 12859).

### 7.5 Grupul de teste «nivelurile»

38. Dacă punctele strânse sunt 0, 999, 1000, 4999, 5000, atunci nivelurile sunt Fan, Fan, Superfan, Superfan, Crew; cu praguri 1 și 2, 1 punct dă Superfan.
39. Dacă punctele strânse sunt 0, atunci progres: Fan, următorul Superfan, lipsesc 1000, raport 0; la 250: 750 și 0,25; la 1000: Superfan, următorul Crew, 4000, 0; la 3000: 2000 și 0,5; la 9000: Crew, fără următor, 0, raport 1.

### 7.6 Grupul de teste «jurnalul de puncte»

40. Dacă se adaugă +100 (`submission_approved`, `s-1`), +40 (`views`, `s-1#40`), -60 (`adjustment`), apoi +7 pentru alt fan, atunci soldul primului este 80, punctele strânse 140, al doilea 7, un fan necunoscut 0.
41. Dacă se adaugă o linie, atunci lista primită nu se schimbă (se întoarce una nouă).
42. Dacă se adaugă aceeași pereche motiv-referință a doua oară, atunci jurnalul rămâne cu o linie și linia întoarsă este cea veche.
43. Dacă `delta` este 0 sau 1,5, atunci `journal_delta`; referința este „  ”, atunci `journal_ref`; motivul gol, atunci `journal_reason`; fanul gol, atunci `journal_fan`.
44. Dacă se reface soldul numai din jurnal (+10 și +20 pe doi fani și -3 pe primul), atunci 7 și 20; un jurnal în ordine inversă sau cu `seq` repetat nu este consecvent.
45. Dacă se numără ce a adus o trimitere (+100 `s-1`, +30 `s-1#30`, +500 `s-10`), atunci `s-1` a adus 130, fără a amesteca `s-10`.

### 7.7 Grupul de teste «proba: linkul»

46. Dacă linkul este ` https://www.tiktok.com/@ana/video/123 ` (cu spații), atunci este acceptat, rețeaua tiktok; `https://instagram.com/reel/abc/` dă instagram; `https://youtu.be/xyz` și `https://m.youtube.com/watch?v=1` dau youtube; `http://blog.example.org/post` dă „altul”.
47. Dacă gazda este `nottiktok.com` sau `tiktok.com.evil.example`, atunci „altul”; `vm.tiktok.com` dă tiktok.
48. Dacă linkul este gol, „not a link”, `javascript:alert(1)`, `ftp://files.example.com/a`, `data:text/html,hi`, `https://user:pass@example.com/`, `https://localhost/post`, un link de 600 de caractere, atunci codurile sunt, în ordine, `link_empty`, `link_invalid`, `link_scheme`, `link_scheme`, `link_scheme`, `link_invalid`, `link_invalid`, `link_long`.

### 7.8 Grupul de teste «drepturile»

49. Dacă se întreabă matricea pentru fiecare dintre cele 21 de acțiuni, atunci răspunsurile pentru nimeni, membru, artist, organizator sunt cele din FR-03; sunt exact 21 de acțiuni.
50. Dacă un membru `f-1` privește trimiteri, atunci le vede doar pe ale lui `f-1`; organizatorul pe toate; artistul și nimeni pe niciuna.
51. Dacă un artist cu actul `a-1` cere zona lui `a-1`, atunci da; `a-2`, nu; artist fără act, nu; organizatorul orice act; un membru sau nimeni, niciun act.

### 7.9 Grupul de teste «Frontrow în listele de acces ale aplicației»

52. Dacă sesiunea este a fanului `f-5` sau a unui cumpărător, atunci rolul client deschide `/frontrow`, `/frontrow/intra`, `/frontrow/misiuni`, `/frontrow/misiuni/m-1`, `/frontrow/eu`; artistul, organizatorul și echipa nu; `/frontrowx` și `/frontrow/../consola` nu.
53. Dacă sesiunea este a unui fan, atunci nu deschide `/consola/frontrow`, `/consola`, `/eu`, `/control`, `/artist/sera-voinic/misiuni`, `/qr`.
54. Dacă este organizator, atunci deschide `/consola/frontrow`, nu deschide `/artist/sera-voinic/misiuni` și nici `/frontrow`.
55. Dacă este artistul `sera-voinic`, atunci deschide `/artist/sera-voinic` și `/artist/sera-voinic/misiuni`, nu `/artist/matei-zorila/misiuni`, nu `/artist/sera-voinic-bis/misiuni`, nu `/consola/frontrow`, nu `/frontrow`.
56. Dacă se întreabă dreptul de pagină „frontrow”, atunci proprietarul și organizatorul au drept; fanul, cumpărătorul, artistul, echipa și nimeni nu; pagina de artist: artistul `sera-voinic` pentru `sera-voinic` da, pentru `matei-zorila` nu; fanul nu; organizatorul orice act.
57. Dacă se trimite o operație GraphQL cu un nume `scena_frontrow...`, atunci proprietarul și organizatorul trec ca la orice operație; fan, cumpărător, artist, echipă sunt refuzați.
58. Dacă un fan cere `/frontrow/eu` la poartă, atunci „permite”; `/consola/frontrow`, „interzis”; organizatorul la `/consola/frontrow`, „permite”; artistul `sera-voinic` la `/artist/sera-voinic/misiuni`, „permite”, la `/artist/matei-zorila/misiuni`, „interzis”; un vizitator fără sesiune la `/frontrow`, redirecționare.

### 7.10 Grupul de teste «sesiunea fanului»

59. Dacă sesiunea este de client cu subiectul `frontrow:f-7`, atunci fanul este `f-7`, iar actorul este `{membru, f-7}`; un cumpărător cu e-mail, un client fără cumpărător, un artist cu subiect `frontrow:f-7`, un subiect `frontrow:../etc`, `frontrow:` gol sau nimeni nu sunt fan.
60. Dacă se codifică subiectul fanului, atunci conține doar litere, cifre, `_` și `-` și decodificat nu conține `@`.
61. Dacă se întreabă cine este organizator, atunci proprietarul și rolul organizator; nu clientul, artistul, echipa, nimeni.
62. Dacă sesiunea este artist cu slug-ul actului, atunci actorul este artist cu id-ul actului; cu slug-ul altui act, nimeni; fără subiect, nimeni; un client cu acel slug, nimeni; organizatorul și proprietarul sunt organizator pentru orice act, chiar fără act.
63. Dacă cineva cere să propună, atunci doar artistul actului respectiv poate; nici proprietarul, nici organizatorul, nici artistul altui act.
64. Dacă se semnează fereastra de încercări `{start 123, count 3}`, atunci verificarea cu aceeași cheie o întoarce; cu altă cheie, cu un număr schimbat în text, cu text strâmb, fără valoare sau după 3601 de secunde, întoarce fereastra goală.

### 7.11 Grupul de teste «codul de intrare și revenirea»

65. Dacă se face un cod, atunci are forma 4 grupe de 4 din alfabetul de 32, 16 caractere fără liniuțe; cu octeții 0 până la 15 dă `ABCD-EFGH-JKLM-NPQR`; cu octeți 0, 32, 64... dă 16 de A; cu toți 255 dă `9999-9999-9999-9999`; 1000 de coduri sunt toate diferite.
66. Dacă se tastează ` abcd efgh-jklm_npqr `, atunci se normalizează la `ABCDEFGHJKLMNPQR`.
67. Dacă intră „  Ana   Nouă ”, atunci numele este „Ana Nouă”, `code_hash` are 64 de caractere hexazecimale și este amprenta codului, iar în starea serializată nu apare nici codul, nici forma lui normalizată; soldul este 0.
68. Dacă numele are 1 sau 41 de caractere (după tăiere), atunci `name_invalid`.
69. Dacă se caută fanul după cod (cu litere mici și spații), atunci se găsește; `ABCD-EFGH-JKLM-NPQR` (fals), șirul gol și „short” nu găsesc pe nimeni; toți fanii demo au `code_hash` gol.
70. Dacă „Corina D.” intră a doua oară, atunci id și cod diferite; trei încercări greșite (cod negăsit pentru un nume existent, pentru unul inexistent, text care nu e cod) se termină la fel: fără fan, nu blocat, greșelile sesiunii 1, ale aplicației 1.
71. Dacă codul este corect cu 3 greșeli în sesiune, atunci intră, greșelile sesiunii revin la gol și starea nu se schimbă.
72. Dacă sesiunea are 5 greșeli în fereastră, atunci și codul corect este refuzat ca blocat, starea nu se schimbă, iar secundele până la deblocare sunt mai mari ca 0.
73. Dacă fereastra de 10 minute a trecut (la 11 minute), atunci codul corect intră.
74. Dacă aplicația are 30 de greșeli în ultimul minut, atunci orice apelant este blocat; după 61 de secunde nu mai este.
75. Dacă se numără cinci greșeli în fereastră și se verifică la sfârșitul ferestrei, atunci blocarea a trecut; un contor gol nu este blocat.

### 7.12 Grupul de teste «legarea cu un cont de client»

76. Dacă un profil vechi este legat de `andrei.popa.1@example.test`, atunci se scrie numai legătura (`fan_id`, `email`, `at`); `fans`, jurnalul, trimiterile, cererile, invitațiile, premiile, reacțiile rămân aceleași obiecte; contul găsește profilul și în litere mari.
77. Dacă aceeași pereche se cere din nou (cu spații și litere mari), atunci `changed` fals și starea este aceeași.
78. Dacă un profil legat vrea alt cont, atunci `fan_bound`; dacă alt profil vrea un cont care are deja unul, atunci `client_has_profile`; refuzurile nu scriu nimic.
79. Dacă profilul este `f-999`, atunci `fan_missing`; dacă e-mailul este gol, `frontrow:f-1`, „not-an-address” sau „-”, atunci `client_missing`.
80. Dacă ambele părți au puncte (70 și 30) și se încearcă legarea, atunci `client_has_profile`; soldurile rămân 70 și 30; contul rămâne la profilul lui; profilul vechi rămâne nelegat.
81. Dacă un profil legat se deschide cu codul lui, atunci se găsește; sesiunea cu subiectul fanului și cea cu e-mailul cumpărătorului dau același fan.
82. Dacă un cumpărător face primul pas cu „  Andrei   P.  ”, atunci numele este „Andrei P.”, fără cod, `demo` fals, legat; a doua vizită cu alt nume dă același profil și nu scrie nimic.
83. Dacă numele este „A” sau 41 de caractere, atunci `name_invalid`; dacă subiectul este `frontrow:f-2`, atunci `client_missing`; un profil fără cod nu se găsește cu niciun cod.
84. Dacă un cumpărător cu profil, altul fără profil, un client fără cumpărător, un organizator, un artist, un post sau o echipă cu același subiect, nimeni, atunci doar primul este membru.
85. Dacă se cere e-mailul din sesiunea `  Andrei.Popa.1@Example.Test `, atunci rezultatul este `andrei.popa.1@example.test`; dintr-un subiect de fan sau dintr-un rol de artist, nul; „Andrei.Popa.1@example.test” mascat este `a***@example.test`.
86. Dacă se privesc feedul, clasamentele, panourile artiștilor, panoul fanului și lista fanilor, atunci niciun text nu conține o adresă de e-mail sau vreun e-mail legat.
87. Dacă se scriu legări în magazie, atunci legăturile seed-ului sunt `f-1:ioana.vasilescu@example.test` și `f-3:matei.dragan@example.test`; după o legare nouă sunt 3; după reset, 2, iar legarea nouă a dispărut.

### 7.13 Grupul de teste «invitații»

88. Dacă se calculează codul de invitație al fiecărui fan din seed, atunci fiecare are 7 caractere din alfabetul de 32, toate sunt diferite, fiecare găsește chiar fanul lui (și cu litere mici), `AAAAAAA` și șirul gol nu găsesc pe nimeni.
89. Dacă prietenul intră prin linkul lui `f-2`, trimite și este aprobat, atunci înainte de aprobare `f-2` are 10 puncte și rezumatul 1 prieten, 0 plătiți; după, 160, ultima linie `f-2`, +150, `referral`, `ref` = id-ul prietenului, `paid_at` setat, rezumatul 1, 1, 150.
90. Dacă a doua postare a aceluiași prieten este aprobată, atunci rămâne o singură linie `referral` și `f-2` rămâne la 160; o nouă aprobare a primei postări spune „deja aprobată”.
91. Dacă prima postare este respinsă, atunci nu se plătește; o postare ulterioară aprobată plătește pe `f-2`.
92. Dacă `f-2` își folosește propriul cod, atunci `ref_self` și nu se scrie nimic.
93. Dacă prietenul are un invitator și folosește alt link, atunci `ref_already`; la aprobare plătește doar primul; al doilea invitator rămâne la 0.
94. Dacă codul este `ZZZZZZZ`, atunci `ref_unknown`; dacă fanul este `f-404`, atunci `fan_missing`; dacă prietenul este `f-1` (cu postări aprobate), atunci `ref_not_new`.
95. Dacă invitatorul din `referral` este `f-404`, atunci aprobarea nu scrie nicio linie `referral`.
96. Dacă `m-2` este de tipul scos, atunci o dovadă nouă la ea dă `mission_not_open`; o trimitere veche se poate aproba, devine aprobată și soldul rămâne 0, jurnalul neschimbat.

### 7.14 Grupul de teste «exportul CSV»

97. Dacă se cer tabelele, atunci lista este exact `pe-misiune` și `pe-artist`; `pe-fani` și nimic nu sunt tabele.
98. Dacă se citește „pe misiune”, atunci primele 14 coloane sunt, în ordine, Misiune, Artist, Tip, Stare, Termen, Postări, Aprobate, De aprobat, Respinse, „Vizualizări (MODEL, nu măsurate)”, Puncte date, Cei mai activi fani, „Au bilet (aceiași fani, da/nu)”, Nota; apoi „Răspunsuri în feed (verificare simulată)” și „Puncte din răspunsuri în feed”; rândul lui `m-1` are în ele 1 și 5.
99. Dacă se citește „pe artist”, atunci primele 12 coloane sunt Artist, Misiuni aprobate, Postări, Aprobate, De aprobat, Respinse, „Vizualizări (MODEL, nu măsurate)”, „Puncte date (din misiuni)”, „Bonus de săptămână acordat”, Cei mai activi fani, „Au bilet (aceiași fani, da/nu)”, Nota; apoi cele două coloane de feed și „Postări ale artistului în feed”; Sera Voinic are 5, 25, 2; Matei Zorilă 0, 0, 2.
100. Dacă se ia fișierul „pe misiune”, atunci numele este `scena-frontrow-pe-misiune.csv`, primul caracter este BOM (octeții `EF BB BF`), se termină cu CRLF și conține „Postări” și începutul lui „Zorilă”.
101. Dacă se numără rândurile „pe misiune” în seed, atunci sunt 3 (propunerea `m-4` nu este rezultat); rândul lui `m-1` are Postări 3, Aprobate 1, De aprobat 2, vizualizările din rezultatele de pe ecran, Stare „deschisă”, Tip „creare”.
102. Dacă se citesc punctele date la `m-1`, atunci sunt 105 (100 din `s-1` plus 5 din răspunsul lui `f-2` la `s-1`), iar cei mai activi fani încep cu „Corina D. (100 p)” și sunt cel mult 3; la `m-2` sunt 60.
103. Dacă se citește „pe artist” în seed, atunci sunt 2 rânduri; Sera Voinic: 2 misiuni, 4 postări, 2 aprobate, bonus 0; Matei: 1 postare, 1 respinsă, 0 puncte, fără fani.
104. Dacă se citesc ambele fișiere, atunci antetul are o coloană cu „MODEL”, există coloana „Nota” și fiecare rând are nota exactă „Date demo: fani, postări și vizualizări de test. Vizualizările sunt un model, nu o măsurătoare din vreo rețea.”, fără liniuță lungă sau scurtă.
105. Dacă numele de fan sunt `=1+1` și `-2+3`, titlul unei misiuni `@cmd|"/c calc"!A1` și un artist `+Matei`, atunci niciun câmp nu începe cu `=`, `+`, `@`, tab sau `-` urmat de nu-cifră (după ghilimele de deschidere), fișierul conține `'=1+1` și `'@cmd`, iar la un nume `-2+3` primul câmp începe cu apostrof.
106. Dacă un titlu este `Salut; "lume"`, atunci fișierul conține `"Salut; ""lume"""`.
107. Dacă nu există nicio postare, jurnal sau reacție, atunci cele 3 rânduri au `0` la Postări, Aprobate, Vizualizări, Puncte date și gol la fani.
108. Dacă se dă harta de bilete a seed-ului, atunci coloana „Au bilet” este imediat după „Cei mai activi fani”, cu aceiași fani în aceeași ordine, iar „pe misiune” conține „Corina D. (da)”; fără hartă, nu conține „(da)”; nicio adresă de e-mail și nu „ioana.vasilescu” nu apar.

### 7.15 Grupul de teste «timp și săptămâni»

109. Dacă ziua de 2026-12-13 este aleasă ca termen, atunci termenul este 2026-12-13T21:59:00.000Z; 2026-07-10 dă 2026-07-10T20:59:00.000Z; un text gol, `13/12/2026`, `2026-13-40` dau nul.
110. Dacă momentul este 2026-12-01T21:59:00Z, atunci ziua este 2026-12-01; 22:00:00Z dă 2026-12-02; vara 20:59:00Z dă 2026-07-01 și 21:00:00Z dă 2026-07-02.
111. Dacă momentul este 2026-12-01T10:00:00Z, atunci săptămâna este `2026-W49`; 2026-11-29T20:00:00Z dă `2026-W48`; 2026-11-29T22:30:00Z dă `2026-W49`; 2026-12-31 și 2027-01-03 dau `2026-W53`; 2027-01-04 dă `2027-W01`.
112. Dacă se cere săptămâna dinainte, atunci pentru 2026-12-01 este `2026-W48`, pentru 2027-01-05 este `2026-W53`.
113. Dacă se verifică forma cheii, atunci `2026-W49` este bună; `2026-W00`, `2026-W54`, `2026-49`, `26-W49`, `2026-W4` și un text cu apostrof și SQL nu sunt.
114. Dacă se scrie săptămâna 2026-W49 ca interval, atunci „30 nov. - 6 dec. 2026”; o săptămână în aceeași lună numește luna o dată; una care trece anul repetă anul; fiecare zi din doi ani cade în intervalul cheii ei, de luni până duminică; nu apare nicio liniuță lungă și o cheie care nu e săptămână se întoarce neschimbată.

### 7.16 Grupul de teste «punctele, la singular și plural»

115. Dacă se scriu 0, 1, 2, 3, 19, 20, 21, 99, 100, 101, 111, 119, 120, 500 de puncte în română, atunci: „0 puncte”, „1 punct”, „2 puncte”, „3 puncte”, „19 puncte”, „20 de puncte”, „21 de puncte”, „99 de puncte”, „100 de puncte”, „101 puncte”, „111 puncte”, „119 puncte”, „120 de puncte”, „500 de puncte”.
116. Dacă se scriu 0, 1, 2, 1000 în engleză, atunci „0 points”, „1 point”, „2 points”, „1,000 points”; -1 în română se termină cu „punct”, -20 cu „de puncte”, 2,4 dă „2 puncte”.
117. Dacă textele din dicționar cu număr de puncte se traduc cu 1, 5 și 20, atunci „Ai primit 1 punct”, „5 puncte”, „20 de puncte”; „Încă 1 punct până la Superfan”; „Locul 2 din 9, cu 21 de puncte”; în engleză „You got 1 point” și „5 points”; niciun text nu pune un număr direct înaintea unui „puncte” sau „points” fix.

### 7.17 Grupul de teste «datele demo, interogările și magazia»

118. Dacă se construiește seed-ul, atunci are 2 artiști, 3 misiuni aprobate și 1 propusă, cel puțin 3 fani, toți artiștii, fanii și misiunile cu `demo` adevărat; jurnalul este consecvent; soldurile sunt `f-1` 160, `f-2` 10, `f-4` 5, `f-5` 1210; termenele sunt toate în viitor; niciun text nu conține liniuță lungă.
119. Dacă se construiește panoul lui `f-1`, atunci sold 160, puncte strânse 160, progres Fan spre Superfan cu 840 de puncte lipsă, trimiterile `s-4` apoi `s-1`, `s-1` a adus 100, misiunile deschise pentru el doar `m-3`; un fan necunoscut nu are panou.
120. Dacă se cer misiunile fanilor, atunci `m-4` nu este în ele; propunerile conțin doar `m-4`; rezultatele nu conțin `m-4`.
121. Dacă ceasul este cu 13 zile mai târziu, atunci lista este `m-3` deschisă, `m-2` expirată, `m-1` expirată.
122. Dacă se cere coada, atunci `s-2`, `s-3` (cea mai veche prima).
123. Dacă se cer rezultatele lui `m-1`, atunci 3 trimiteri, 1 aprobată, 2 de aprobat, 0 respinse, vizualizări mai mari ca 0.
124. Dacă se pornește magazia, atunci colecția are 45 de rânduri, 2 artiști, 4 misiuni, 5 trimiteri, jurnal consecvent, solduri ca mai sus; după ce un fan nou intră, 6 fani; după reset, fanii sunt „Corina D.”, „Mihnea T.”, „Sasha P.”, „Ilinca R.”, „Radu M.”.
125. Dacă se scrie o intrare nouă, atunci se adaugă un singur rând, rândurile vechi rămân aceleași obiecte, ordinea fanilor este seed-ul apoi „Nou”; o a doua scriere a aceleiași stări nu adaugă nimic.
126. Dacă se aprobă `s-2` și se scrie și o fereastră de încercări `{start 5, count 2}`, atunci jurnalul are seq 1 până la 9 și `entry_attempts` este `{start 5, count 2}`; seed-ul nou are `{0, 0}`.
127. Dacă un fan nou intră și `s-2` este aprobată, atunci previzualizarea resetării are, în grupa Frontrow, cel puțin 3 șterse și cel puțin 1 refăcută, și nicio grupă „altele”; înainte de orice schimbare grupa nu apare.
128. Dacă se repornesc datele a doua oară peste o zi, atunci numărul de rânduri rămâne.
129. Dacă se citește panoul artistului `a-1`, atunci misiunile sale sunt `m-1`, `m-2`; postările aprobate `s-1`, `s-4`; totaluri: postări 4, aprobate 2, vizualizări peste 0. Pentru `a-2`: nicio postare aprobată, misiunile `m-3` deschisă și `m-4` propusă, totaluri `{postări 1, aprobate 0, vizualizări 0, răspunsuri în feed 0, postări în feed 2}`, postările de feed `p-4` apoi `p-3`; un artist necunoscut nu are panou; un slug necunoscut nu dă artist, `sera-voinic` dă `a-1`.
130. Dacă se compară cheile dicționarului, atunci română și engleză au exact aceleași chei, niciun text nu este gol, niciun text nu are liniuță lungă.

### 7.18 Grupul de teste «Are bilet, profilul amintit»

131. Dacă se calculează harta pentru seed, atunci `f-1` da, `f-2` nu, `f-3` da, `f-4` nu, `f-5` nu.
132. Dacă o persoană cumpără un bilet demo și își face profil, atunci profilul are bilet; un cont fără comenzi nu; un profil nelegat nu; un id necunoscut nu; biletele se caută și cu e-mailul în litere mari.
133. Dacă comanda este ștearsă din magazie, atunci „Are bilet” devine nu, deși legătura rămâne.
134. Dacă se cere numele sugerat, atunci „ioana.vasilescu@example.test” (și în litere mari) dă „Ioana Vasilescu”; „necunoscut@example.test” dă gol.
135. Dacă se semnează cookie-ul profilului amintit pentru un profil cu cod, atunci se recunoaște; cu un caracter în plus, cu altă cheie, după 31 de zile, lipsă, după ce profilul a fost legat, sau după o resetare în care același id este al altcuiva, nu numește pe nimeni; un fan demo fără cod nu se oferă niciodată.
136. Dacă se iau primii fani ai lui `m-1`, atunci „Corina D.”, „Mihnea T.”; pentru `m-999` lista este goală.

### 7.19 Grupul de teste «magazia scrisă înainte de 1 decembrie»

137. Dacă se citește o magazie veche (fără postări de feed, conturi, răspunsuri; cu o misiune de tip scos și reacții vechi), atunci se încarcă fără greșeală, părțile noi sunt goale, cele vechi prezente, jurnalul consecvent, forma stării este recunoscută fără tablourile noi.
138. Dacă se pornesc datele peste o magazie veche, atunci niciun rând vechi nu se rescrie; se adaugă doar premii, legări la cumpărătorii demo și cele patru postări de feed (`p-1` la `p-4`); a doua rulare nu adaugă nimic.
139. Dacă o misiune veche este de tipul scos, atunci apare ca „scoasă”, după cele deschise, nu e în „misiuni deschise pentru tine”, o dovadă nouă dă `mission_not_open`, propunerea veche nu e în coadă, deschiderea ei dă `mission_retired`, refuzul ei reușește, o creare nouă de acest tip dă `mission_type`.
140. Dacă un fan avea aprecieri și comentarii vechi, atunci panoul le arată (sold 4, linii „comentariu” 3 și „apreciere” 1, cu numele autorului și titlul misiunii), iar clasamentul artistului le numără.
141. Dacă se exportă o magazie veche, atunci coloanele vechi rămân la locul lor, „Nota” nu este ultima, tipul „interacțiune” și starea „scoasă” se scriu, iar la `m-1` punctele date sunt 104 (100 plus 1 plus 3).
142. Dacă un fan leagă un cont și răspunde în feed peste o magazie veche, atunci se adaugă o linie nouă (seq 4, +5, `feed_reply`), cele vechi rămân; în magazie apar doar rândurile noi; reacțiile vechi (3) rămân.

### 7.20 Grupul de teste «glosarul datelor demo»

143. Dacă se iau toate titlurile și descrierile misiunilor, motivul din seed, numele și descrierile premiilor, textele postărilor de feed, atunci fiecare are traducere engleză diferită de română (cu excepția „Meet and greet (demo)”), în română textul rămâne neschimbat, în engleză nu are liniuță lungă, iar un text scris de om („Fă un duet cu mine”) rămâne neschimbat.
144. Dacă se cer cheile „nav.frontrow” și „rs.g.frontrow”, atunci există, nevide, în ambele limbi.

### 7.21 Scenariul de browser 17, «Frontrow: misiuni cu puncte, în aceeași aplicație»

145. Dacă un fan intră cu un nume pe `/frontrow/intra`, atunci apare blocul `entry-code` cu un cod de patru grupe de patru; după „Am salvat codul, continuă” este pe `/frontrow/eu`, titlul h1 conține numele, iar „Puncte” arată 0.
146. Dacă fanul deschide prima misiune, atunci „Cu AI” și „Clipuri tăiate automat” sunt dezactivate și „Conținut propriu” este bifat; după ce lipește un link și apasă „Trimite dovada”, apare „Dovada a intrat la aprobare...”.
147. Dacă organizatorul (sesiune de rol, nu parolă) deschide `/consola/frontrow`, atunci găsește un `queue-item` cu numele fanului; după „Aprobă” rândul dispare; fila „Rezultate” arată „MODEL” și nota despre vizualizări.
148. Dacă fanul deschide `/frontrow/eu`, atunci „Puncte” arată 100 și nota despre vizualizări este vizibilă.
149. Dacă artistul `sera-voinic` deschide `/artist/sera-voinic/misiuni`, atunci vede numele fanului, misiunea lui și nimic din celălalt act (nici „Matei Zorilă”, nici „Adu un prieten”); după ce trimite o propunere, apare „Propunerea a plecat la organizator.”.
150. Dacă fanul deschide lista, atunci propunerea nu apare; organizatorul o găsește într-un `proposal`, apasă „Deschide misiunea”, propunerea dispare din coadă și acum apare fanului.
151. Dacă organizatorul deschide meniul consolei, grupul „Fani și conținut” și link-ul „Frontrow”, atunci ajunge la `/consola/frontrow`; consola browserului nu arată erori (în afara prefetch-urilor 403 ale rolului).
152. Dacă artistul `matei-zorila` cere pagina lui, atunci 200 și nu vede „Sera Voinic” sau „Lumini de neon”; cere `/artist/sera-voinic/misiuni`, `/artist/sera-voinic`, `/frontrow`, `/consola/frontrow`, `/frontrow/eu`, atunci 403 pentru fiecare; `/artist/matei-zorila` duce la `/artist/matei-zorila/misiuni`.
153. Dacă o sesiune de fan al seed-ului (`f-1`) deschide `/frontrow/eu`, atunci vede „Corina D.”; `/consola/frontrow`, `/consola`, `/eu`, `/control`, `/artist/sera-voinic/misiuni` dau 403; fanul trimite la „Adu un prieten” un link Instagram și vede „Dovada a intrat la aprobare...”; un cumpărător fără profil pe `/frontrow/eu` vede linkul „Intră ca fan”.
154. Dacă se tastează cinci coduri greșite (`AAAA-BBBB-CCCC-DDDD`, `x`, `ABCD-EFGH-JKLM-NPQR`, `2222-3333-4444-5555`, `ZZZZ-ZZZZ-ZZZZ-ZZZZ`) la „Revin”, atunci fiecare arată „Nu găsim acest cod...”; al șaselea arată „Prea multe încercări greșite...”.
155. Dacă limba este engleză, atunci `/frontrow/misiuni` are h1 „Missions” și „Make a TikTok on the sound of the song” (nu românescul); pagina unei misiuni fără intrare spune „Enter as a fan to send your proof.”; `/frontrow`, `/frontrow/intra`, `/frontrow/misiuni`, `/frontrow/eu` nu au liniuță lungă; `/frontrow/eu` spune „Enter as a fan to see your panel.”; consola arată „Views are a demo model...” fără liniuță lungă.
156. Dacă viewport-ul este 390 × 844, atunci `/frontrow`, `/frontrow/intra`, `/frontrow/misiuni`, `/frontrow/eu` nu derulează pe orizontală.

### 7.22 Scenariul de browser 20, «Frontrow: exportul rezultatelor»

157. Dacă organizatorul deschide „Rezultate” și apasă „Descarcă CSV: pe misiune”, atunci fișierul se numește `scena-frontrow-pe-misiune.csv`, începe cu `EF BB BF`, conține „Fă un TikTok pe sound-ul piesei”, „Sera Voinic”, „Vizualizări (MODEL, nu măsurate)”, „Date demo” și nicio liniuță lungă.
158. Dacă apasă „Descarcă CSV: pe artist”, atunci fișierul se numește `scena-frontrow-pe-artist.csv`, conține „Matei Zorilă” și „MODEL”.
159. Dacă se cere `/consola/export/frontrow/pe-misiune` cu sesiunea organizatorului, atunci 200, tip `text/csv` și `attachment`; `/consola/export/frontrow/nu-exista` dă 404; în consolă nu apar erori (în afară de „Failed to load resource”).
160. Dacă artistul cere exportul, atunci tipul nu este `text/csv`, corpul nu conține „Misiune;” și starea nu este 200.
161. Dacă un cumpărător deschide `/demo/client`, atunci vede cardul `client-frontrow` cu „Frontrow: misiuni pentru fani, cu puncte”; „Deschide Frontrow” duce la `/frontrow`, unde „Intră ca fan” este vizibil.
162. Dacă proprietarul urmează `start-link-frontrow` din `/start`, în ambele limbi, atunci ajunge la `/consola/frontrow` și link-ul „Rezultate” / „Results” este vizibil.

### 7.23 Scenariul de browser 22, «Frontrow: o persoană, un cont»

163. Dacă un client nou cumpără biletul, atunci cardul `client-frontrow` de pe pagina lui conține „Fără alt cod: alegi un nume de fan și faci prima misiune. Punctele rămân legate de contul tău de client.”
164. Dacă cumpărătorul deschide `/frontrow/intra`, atunci este trimis la `/frontrow`; `account-step` arată e-mailul mascat, câmpul `profile-name` este precompletat cu mai mult de 3 caractere și pagina nu derulează pe orizontală.
165. Dacă își alege un nume și apasă „Intră în Frontrow”, atunci ajunge pe `/frontrow/eu` cu numele în h1 și fără bloc `entry-code`; cardul `account` arată e-mail mascat, „Are bilet”, un link `account-tickets` către `/bilet/<cod>`; textul principal nu conține nicio adresă în clar.
166. Dacă deschide din nou `/frontrow`, atunci este trimis la `/frontrow/eu`; trimite o dovadă doar cu contul.
167. Dacă organizatorul deschide coada, atunci rândul lui are `holder-badge` „Are bilet” și pagina nu are adrese; după „Aprobă”, rândul dispare.
168. Dacă cumpărătorul deschide `/demo/client` și pagina biletului, atunci `client-frontrow-points` conține 100 și „Vezi misiunile” duce la `/frontrow/misiuni`.
169. Dacă se cer `/frontrow/feed`, `/frontrow/clasament`, `/frontrow/clasament?perioada=total`, `/artist/sera-voinic/misiuni` și cele două CSV, atunci niciun răspuns cu 200 nu conține o adresă `...@example.test`; fișierele conțin „Au bilet” și cel puțin un „(da)” sau „(nu)”.
170. Dacă cumpărătorul apasă `leave`, atunci ajunge la `/demo/client`, biletul său rămâne deschis (200) și `/frontrow/eu` îl arată din nou cu același nume.
171. Dacă un fan de modă veche intră cu nume și cod, atunci panoul arată „Nelegat de un cont de client” și `account-howto`; după ce organizatorul îl aprobă, are 100 de puncte; `holder-badge` din coadă arată „Fără bilet”.
172. Dacă același browser cumpără un bilet, atunci cardul clientului arată `client-frontrow-offer`; pe `/frontrow` apare `link-offer` cu numele și 100; „Leagă punctele de contul tău” duce la `/frontrow/eu` cu același nume și 100 de puncte, „Are bilet” și fără cereri.
173. Dacă un al doilea cont încearcă același cod în `link-code`, atunci `fan_bound`; apoi își face profilul lui și următoarea vizită îl duce direct la `/frontrow/eu`.
174. Dacă consola arată „Rezultate”, atunci `result-fans` și ambele etichete „Are bilet” și „Fără bilet” sunt vizibile.
175. Dacă în același browser un cont cu profil are și un profil vechi, după „Nu acum”, atunci oferta nu mai apare nici pe `/frontrow`, nici pe pagina clientului; după ce își face profilul, `two-profiles` conține numele vechi și 100; profilul vechi se deschide cu codul într-o fereastră nouă, cu 100 de puncte și „Nelegat”.
176. Dacă sesiunea este de organizator sau de artist, atunci `/frontrow`, `/frontrow/intra` și `/frontrow/eu` dau 403.

### 7.24 Scenariul de browser 21, «Frontrow: acreditarea la poartă» (partea panoului)

177. Dacă fanul `f-5` (pe telefon, 390 × 844) deschide `/frontrow/eu`, atunci în cererea „Acces backstage” `demo-accreditation` arată codul `accred-code` de forma `ACR-XXXX-XXXX-XXXX` și QR-ul, fără derulare pe orizontală; după ce organizatorul retrage acreditarea ([14](14-acreditari-poarta-teren.md)), același card arată starea „Retrasă” și „Organizatorul a retras această acreditare. Poarta o refuză.”, cu același cod. Restul scenariului (poarta, consola de acreditări) se verifică în modulele [14](14-acreditari-poarta-teren.md) și [27](27-frontrow-feed-shop.md).

Scenariile 18 (feed și shop) și 31 (linkuri de feed) se verifică în [27](27-frontrow-feed-shop.md).

## 8. Prompt de construcție

> Construiește modulul **26 Frontrow nucleu** al aplicației Cue Drop, de la zero, fără cod mai vechi. Module deja existente: 01 (poarta, rolurile și sesiunile, cu cookie-ul de rol semnat și rolurile client, artist, organizator, proprietar), 02 (magazia unică de date, colecția `frontrow` și `outbox`), 03 (cadrul, limba RO/EN, componentele de pagină), 04 (datele demo și resetarea), 24 (magazinul, cumpărătorii, comenzile și biletele). Urmează fișierele de bază `../02-stack-si-conventii.md`, `../03-design.md`, `../04-date.md`, `../05-roluri-si-acces.md`, `../06-integrari.md`.
>
> Pași, în ordine (fiecare se termină cu teste verzi):
> 1. **Datele și magazia** (secțiunea 4.1 până la 4.7 și 4.10): stare cu artiști, fani, misiuni, trimiteri, jurnal, legături, referral, meta; citire și scriere în colecția `frontrow` (rânduri `<fel>:<id>`, numai rândurile schimbate, nimic șters); datele demo din secțiunea 4.9 și [04](04-start-reset.md) secțiunea 4.15; seed-ul care nu rescrie nimic pe o magazie existentă (FR-60, FR-61).
> 2. **Motorul de puncte** (FR-27 până la FR-33, 5.7): jurnal doar adăugat cu pereche unică, solduri, puncte strânse, blocate și disponibile, niveluri, conversia vizualizărilor, modelul determinist de vizualizări (FNV-1a), actualizarea vizualizărilor.
> 3. **Drepturile și sesiunile** (FR-01 până la FR-04, 2, 4.7): matricea celor 21 de acțiuni, fanul ca sesiune de client (cu cod sau cu cont), organizatorul, artistul; drumurile pe roluri și poarta de acces.
> 4. **Intrarea fanului** (FR-37 până la FR-42, FR-48, FR-49, secțiunea 5.2): cod de 16 caractere cu alfabet de 32, amprentă SHA-256, limite 5 pe 10 minute și 30 pe minut, cookie-uri semnate, intrare, revenire, ieșire; ecranele 3.2 și 3.1.
> 5. **Contul de client** (FR-43 până la FR-47, secțiunea 5.3): profil prin cont, legare 1 la 1, ofertă de legare o dată, „Are bilet” din comenzi; ecranul 3.1 (partea de cont), cardul 3.8.
> 6. **Misiunile** (FR-05 până la FR-17, secțiunile 3.3, 3.4, 5.5): creare, închidere, propunere, decizie, stări, termen la 23:59 ora Bucureștiului, tipul „interacțiune” scos.
> 7. **Dovezile și deciziile** (FR-18 până la FR-26, FR-34 până la FR-36, secțiunea 5.4): link validat, rețea, o singură trimitere activă, aprobare unică, respingere cu motiv, invitații și plata de 150 de puncte, ruta `/frontrow/r/<cod>`.
> 8. **Panoul fanului** (secțiunea 3.5, FR-28, FR-31, FR-50) și **consola organizatorului** (secțiunea 3.6, FR-51, FR-52); locurile blocurilor din modulul 27 (feed, bonus, premii) se lasă ca spații descrise, se completează cu modulul 27.
> 9. **Exportul CSV** (FR-53 până la FR-58, secțiunile 3.6.4 și 5.8): `;`, BOM, CRLF, apostrof pentru formule, coloanele exacte, nota pe fiecare rând, accesul.
> 10. **Limba și timpul** (FR-55, FR-56, 5.9): puncte la singular și plural, glosarul datelor demo, aceleași chei RO și EN, zi și săptămână ale Bucureștiului; fără liniuță lungă.
>
> Reguli care nu se negociază: nicio rețea socială nu este apelată, vizualizările sunt MODEL și se spune; punctele nu se scriu decât prin jurnalul doar adăugat; aprobarea scrie punctele o singură dată; e-mailul unui cumpărător nu iese din panoul lui (mascat) și nu apare în fișiere; codul de intrare se arată o singură dată și nu se păstrează în clar; mesajul la un cod greșit este același pentru orice cod; cifrele stau într-un singur loc de configurare; textele din secțiunea 3 se copiază exact; nu se scrie nicio liniuță lungă.
>
> Scrie teste pentru fiecare linie din secțiunea 7, cu datele din secțiunea 4.9; ai terminat când toate trec.

## 9. Prioritate la demo

Prioritate: **important**. Frontrow este partea de public implicat a demonstrației (fanul face o misiune, organizatorul aprobă, punctele apar) și ține cheia a trei povești: contul fanului legat de bilet, aprobarea din consolă și exportul de rezultate cu „Are bilet” (da/nu). Nu este obligatoriu pentru un demo minim, dar fără el lipsește bucla fan-label. Feedul, clasamentul și shop-ul (modulul 27) și studioul (28) se construiesc doar peste acest nucleu.

| Nivel | Ce intră | Ore estimate cu AI |
|---|---|---|
| Minim | datele și magazia (4.1 la 4.5, 4.9), jurnalul și motorul de puncte fără vizualizări (FR-27 la FR-29), intrarea cu nume și cod fără limite (5.2 simplificat), lista și pagina misiunii cu trimiterea dovezii (3.3, 3.4), coada de aprobare din consolă cu „Aprobă” și „Respinge” (3.6.1), panoul cu puncte și postări (3.5, puncte, nivel, postări) | 10 până la 14 |
| Bun | tot ce e la Minim, plus: limitele pentru coduri greșite și cookie-urile semnate (FR-40, FR-41), contul de client, legarea, oferta, „Are bilet” (FR-43 la FR-47, 3.1 contul, 3.8), creare, închidere și propunere de misiuni cu termen la 23:59 București (FR-05 la FR-17, 3.6.2), invitațiile (FR-34 la FR-36, 3.7), vizualizările MODEL și actualizarea lor, fila „Rezultate” și exportul CSV complet (3.6.4, 5.8), cele două limbi pentru toate textele | 22 până la 28 |
| Complet | tot ce e la Bun, plus: tipul „interacțiune” scos și încărcarea magaziei vechi (FR-08, FR-60), profilul amintit și oferta o singură dată (FR-42), glosarul pentru datele demo (FR-55), zilele și săptămânile Bucureștiului (FR-56), panoul artistului (FR-65), toate liniile din secțiunea 7 ca teste automate (vitest) și cele patru scenarii de browser, verificare pe telefon la 390 px, blocurile de la modulul 27 integrate în panou și consolă | 34 până la 42 |
