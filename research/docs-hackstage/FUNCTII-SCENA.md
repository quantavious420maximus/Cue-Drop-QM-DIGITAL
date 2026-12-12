# Scena: ce face fiecare funcție și cum merge

Document pentru Andru, scris din cod (nu din nume de fișiere). Fiecare afirmație vine din codul din `app/src`, din fișierele de date din `app/seed` sau din textele ecranelor. Unde nu am putut stabili ceva din cod, scrie "nu am putut stabili din cod".

**Actualizat: 2 decembrie 2026.** Față de varianta din 1 decembrie, documentul ține cont de curățenia de interfață făcută în șapte valuri: meniul și paginile pe telefon, antetul după rol, întrebările de confirmare și paginile care vorbesc acum și engleză. Niciun calcul și nicio cale nu s-au schimbat; s-a schimbat cum arată și cum se ajunge la ele. Rezumatul e la 2.7, iar amănuntele sunt la fiecare secțiune.

Cum citești etichetele din fiecare bloc:

- **Real** = calculat sau numărat de aplicație din acțiuni făcute de oameni în ea, sau citit din pagina publică a organizatorilor.
- **Model** = simulat sau estimat (o formulă care inventează cifre plauzibile).
- **Demo** = oameni, firme, plăți, documente inventate.

Numele ecranelor și ale butoanelor sunt cele din dicționarul aplicației, ca să le găsești pe ecran.

---

## 1. Pe scurt

- Scena e un strat peste platforma de bilete a unui organizator de festival (aici, "Beach, Please!"). Nu înlocuiește platforma de bilete: o completează cu organizare și cu engagement.
- **Partea 1, bilete:** un magazin de demo cu catalogul real al organizatorilor, coș, plată simulată, pagina "Biletul meu", un asistent care răspunde la întrebări despre bilet, plată în rate, sala de așteptare și scorul anti-fraudă la lansări.
- **Partea 2, organizare:** structura festivalului (12 direcții, 84 de departamente, 959 de posturi, din organigrama primită de la tine pe 26.11.2026), oameni și invitații, acreditări, cititorul de la poartă, evenimente noi în cinci pași, casa fiecărui departament, mesaje și cereri între departamente, firme, contracte, facturi, stoc, bugete, juridic, suport și Event Control (harta cu cifrele zilei, QM vocal, evacuare).
- **Partea 3, engagement:** artistul dă acordul și trimite trei imagini, apare un model simulat, echipa de conținut face clipuri verticale (idei scrise de Claude sau de un generator local, sau montaj video făcut în browser), șeful Social Media aprobă, fiecare clip aprobat primește un link urmărit spre magazin, iar tabloul Bucla numără ce a venit prin el. La final, **Frontrow**: fanii fac misiuni pentru artiști, trimit linkul postării lor, un om aprobă, iar fanul primește puncte pe care le schimbă pe premii de demo (secțiunea 18b).
- **Cine o folosește:** Proprietarul (parola, adică tu), Organizatorul, Clientul (cumpărătorul), Artistul, Echipa și Postul (un om legat de un post din organigramă: șef de departament, director de direcție, șef de echipă sau post de teren). Fiecare își vede doar partea lui.
- **Ce NU e:** nu încasează bani, nu trimite e-mailuri sau SMS-uri, nu postează nimic pe rețele sociale.

---

## 2. Cum intri și ce rol ai

### 2.1 Poarta cu parolă

**Ce face** Pune o parolă pe tot site-ul și pe toate rutele `/api` (cu trei excepții de mai jos).

**Cum funcționează**
1. Deschizi orice adresă fără sesiune: ești trimis la `/parola`.
2. Scrii parola și apeși butonul de intrare. Formularul trimite la `/parola/intra`.
3. Serverul compară parola fără să depindă de lungimea ei. După 5 parole greșite de la aceeași adresă în 10 minute primești mesajul "Prea multe încercări" (429, "Încearcă din nou peste zece minute").
4. Dacă parola e bună, primești un cookie semnat, valabil 7 zile. Ești dus la `/start`, cu excepția cazului în care ai cerut o altă pagină sau ai ales "Nu o mai arăta prima".
5. Cu parolă ești **Proprietar**: poți deschide orice pagină.

**Cine o vede** Toți.

**Real/model/demo** Real (mecanism de securitate). Parola însăși nu o citesc și nu o scriu aici.

**Unde** `/parola`, `/parola/intra`.

**Limite**
- În producție, fără `SCENA_PASSWORD` și o cheie de sesiune de cel puțin 16 caractere, site-ul răspunde 503 ("Site-ul nu este configurat").
- În dezvoltare, fără parolă, poarta e oprită și oricine intră.
- Limita de 5 încercări e ținută în memoria fiecărei instanțe a serverului, deci pe Vercel e doar aproximativă (spune și README).
- Excepții de la parolă: `/api/cron/*` (are secretul lui), `/api/ingest/*` (cheia fiecărui producător de evenimente) `/intra/<jeton>` (jetonul din QR e credențialul) și `/intra/platforma` (jetonul semnat de la platformă e credențialul, vezi 2.3b).

### 2.2 Rolurile și ce vede fiecare

Regulile sunt în `domain/acces/paths.ts` și `domain/acces/access.ts`.

| Rol | Cum intră | Unde aterizează | Ce poate deschide |
|---|---|---|---|
| Proprietar | parola | `/start` | tot, inclusiv Peretele regiei și editorul GraphQL |
| Client | QR "Client" | `/demo/client` | `/demo/client`, `/magazin`, `/cos`, `/plata-simulata`, `/comanda/...`, `/bilet/...`, `/campanii/...`, `/program`, `/lansare`, `/c/...`, `/frontrow/...` |
| Artist | QR "Artist" (poartă numele actului) | `/artist/<act>` | doar pagina actului lui |
| Organizator | QR "Organizator" | `/control` | `/control`, `/consola/...`, `/echipa`, `/regie`, `/qr`, `/program`, `/c/...` |
| Echipă | QR "Echipă" | `/echipa` | doar `/echipa` |
| Post | QR sau link legat de un post | casa departamentului lui (`/consola/departament/<id>`); dacă nu există, `/control` sau `/eu` | `/control` (doar partea postului), `/eu`, casa departamentului lui, constructorul de organigramă, Oameni, Acreditări, Poartă, Studio, Bucla, Jackpot, Montaj și paginile de bani (fiecare pagină mai verifică încă o dată dacă postul are voie) |

Lucruri care reies din cod și te pot surprinde:
- Rolul **Organizator** nu are în lista lui `/start`, `/magazin`, `/bilete` și nici pagina principală `/`. Pe acestea le deschide doar Proprietarul. `/regie/perete` trece de poartă pentru Organizator, dar pagina îl refuză cu un mesaj (peretele cere sesiunea cu parola). Turul "Prezentare în 5 minute" începe cu `/magazin` și apoi `/demo/bilet` (care răspunde 404 oricui nu e Proprietar), deci turul complet se poate parcurge doar cu parola. Asta e dedus din listele de căi; nu am rulat.
- Un rol care încearcă o pagină care nu e a lui primește 403 ("Rolul tău nu are acces la această pagină"); pe `/api` primește 401.
- Biletul tău ("Biletul meu") îl vede doar cumpărătorul lui (și Organizatorul). Pagina "Locația mea" a unui bilet nu o vede nici Organizatorul, doar cumpărătorul (sau Proprietarul).
- Antetul ține acum cont de rol: fiecare rol primește doar legături pe care le poate deschide, deci nu mai apeși din antet pe o pagină care îți răspunde 403 (vezi 2.7).

### 2.3 Link-uri semnate `/intra/<jeton>` (coduri QR)

**Ce face** Un cod QR sau un link care te lasă să intri cu un rol, fără parolă.

**Cum funcționează**
1. Organizatorul deschide `/qr`. Pagina desenează câte un cod pentru Client, Artist, Organizator, Echipă, trei coduri gata pentru prezentare (Director general, Crowd Safety Manager, Bar Operations Director) și un selector de departament și post.
2. Jetonul din cod conține rolul, un identificator (actul artistului, sau postul), "epoca", expirarea și o semnătură. Un cod desenat pe `/qr` e bun 6 ore de la desenare.
3. Cine scanează ajunge la `/intra/<jeton>`. Serverul verifică semnătura, expirarea și epoca. Dacă e bun, pune un cookie de rol valabil 12 ore și te duce pe pagina rolului.
4. Butonul **Coduri noi** ridică epoca: toate codurile vechi (și pozele făcute ecranului) nu mai deschid nimic. Cine a intrat deja rămâne intrat până la 12 ore. Pentru că pasul nu se poate desface, butonul întreabă întâi: un dialog "Faci coduri noi?" spune exact ce se întâmplă, cu "Renunț" și "Fă coduri noi". Abia a doua apăsare schimbă codurile.
5. Pentru un post poți face un **link de telefon**: alegi un departament, un post, apoi "Telefonul postului: expiră" (la sfârșitul turei, peste o oră, 4 ore sau 12 ore) și apeși "Fă link pentru telefon". Linkul apare în "Linkuri de telefon active", cu "Oprește linkul". Un link oprit sau expirat (se verifică la fiecare pagină) taie imediat sesiunea.
6. Un link făcut dintr-o invitație (pagina Oameni) la prima intrare face omul "activ".

**Cine o vede** `/qr` îl deschide Organizatorul și Proprietarul. Scanarea o poate face oricine are codul.

**Real/model/demo** Real (mecanism). Oamenii de pe posturi sunt demo (nume inventate).

**Unde** `/qr`, `/intra/<jeton>`.

**Limite**
- Trebuie să existe cheia de sesiune; fără ea `/qr` spune "Site-ul nu e configurat, deci nu se pot face coduri".
- Lista de linkuri active ține cel mult 200 de linkuri pentru evenimentul de demo; un eveniment pregătit are loc mai mult (1000).
- Nu se trimite nimic nimănui: linkul se copiază sau se arată ca QR.

### 2.3b Trecerea clientului de la platformă `/intra/platforma`

**Ce face** Un client care este deja logat pe platforma organizatorilor ajunge în Scena printr-un singur link semnat, de scurtă durată și de o singură folosire, și primește o sesiune de client. Scena nu are parolă, formular de login sau cont propriu pentru el. Nu este OIDC.

**Cum funcționează**
1. Platforma (în demo, magazinul stand-in) face un jeton `<emitent>.<conținut>.<semnătură>`: conținutul are exact `v` (1), `iss`, `aud` (`scena`), `sub` (clientul, ca `customer_ref`, un hash opac, niciodată e-mail sau nume), `iat`, `exp` și `jti`. Semnătura este HMAC-SHA256 cu cheia emitentului. Jetonul ține cel mult 60 de secunde.
2. Pagina platformei îl trimite cu un formular `POST /intra/platforma` (câmpurile `jeton` și, opțional, `inapoi`: o cale a site-ului, nu o adresă). Jetonul nu apare niciodată într-o adresă; un `GET` pe rută răspunde 405.
3. Scena verifică semnătura înainte de orice altceva, în timp constant, apoi emitentul, versiunea, audiența și ora. Apoi, într-o singură lucrare pe magazie, caută clientul cu acel `customer_ref` și notează jetonul ca folosit (emitentul, `jti` și expirarea, nimic despre client). Un jeton folosit a doua oară este refuzat; un jeton refuzat din alt motiv nu se consumă.
4. Un jeton bun pune cookie-ul de sesiune de client (12 ore, `httpOnly`, `sameSite=lax`, `secure` în producție) și răspunde 303 spre pagina cerută (doar o cale a site-ului pe care un client o poate deschide, altfel pagina clientului).
5. Sesiunea este cea a cumpărătorului din stand-in (aceeași ca după "Cumpără biletul"): biletele, comenzile și profilul Frontrow legat de el se atașează la ea ca la orice client. Ținta se păstrează doar dacă este o cale a site-ului; orice adresă întreagă sau altă țintă duce la pagina clientului.
6. Butonul **Intră în Scena din contul platformei (simulat)** este pe pagina `/comanda/<număr>` din magazin, sub eticheta "Stand-in de demo". Îl poate apăsa Proprietarul sau clientul cumpărătorului acelei comenzi. Apăsarea cere jetonul de la stand-in, iar pagina îl trimite în formular.
7. Refuzurile (semnătură, expirare, folosit deja, cont necunoscut, fără cheie) sunt pagini scurte în română sau în engleză, după limba aleasă, fără să spună ce parte a jetonului a fost greșită.

**Cheia** `SCENA_ISSUER_KEYS`: un obiect JSON, numele emitentului la cheia lui (cel puțin 32 de caractere). Nu este cheia sesiunilor. Cheia nu se scrie în jurnal, nu apare în răspunsuri și nu are valoare implicită: fără ea ruta răspunde 503 și nu există nicio cale fără semnătură; butonul din magazin spune că trecerea nu e pornită.

**Cine o vede** Oricine are un jeton bun; butonul din magazin îl văd cei care văd comanda.

**Real/model/demo** Real (mecanism, semnătură, folosire unică). Emitentul `demo-platform` este magazinul stand-in, pe același server: nicio platformă reală nu a semnat un jeton.

**Unde** `/intra/platforma`, `/comanda/<număr>`, `src/domain/acces/handoff.ts`, `docs/CONTRACT-INTEGRARE.md` secțiunea 15.

**Limite**
- Sesiunea ține încă adresa de e-mail a cumpărătorului, nu `customer_ref` (migrarea e după concurs); Scena cunoaște clientul doar dacă are o comandă în stand-in.
- Cheie simetrică; fără OIDC, fără sesiuni revocabile, fără limită de cereri pe rută.
- Căile vechi de intrare (cod QR `/intra/<jeton>`, `/demo/client`, codul fanului Frontrow) merg neschimbate.

### 2.4 Comutatorul de limbă

**Ce face** Schimbă interfața între română (implicit) și engleză.

**Cum** Butonul RO / EN. Pe paginile cu antet e în bara de sus; antetul magazinului îl are și el acum. În consolă, pe telefon, e în foaia "Mai mult" a barei de jos (2.7), iar în Event Control, acolo unde nu există meniu lateral, e în meniul "…" din antet. Alegerea stă într-un cookie (`scena_lang`) citit pe server, deci prima afișare e deja în limba aleasă. Dicționarul are o parte engleză pentru fiecare cheie românească (verificat la compilare). Textele pe care le construiește domeniul trec prin glosare.

**Ce vorbește acum și engleză** (pagini care înainte aveau texte doar în română): conturile (firme, contracte, facturi, bugete, stoc, salarizare) și Recomandările; paginile de structură, constructorul de organigramă și ciorna de structură, inclusiv mesajele constructorului (ce a făcut o schimbare, ce au găsit verificările, ce blochează o ștergere sau o aplicare); pagina unui post, dosarul persoanei, pagina unui punct de lucru și registrul deciziilor; jurnalul de incident, "Ce arde azi", incidentul artistului și jurnalul QM; Suport, Surse de date, Creierul (cu numele fiecărui câmp din catalog, în ambele limbi, fără chei brute) și Mesaje; pagina `/qr`; pagina campaniei, înscrierea, pagina participantului (cu motivele pentru care un clip nu contează) și pagina clientului de demo; pagina "Locația mea" a biletului; pagina de detaliu a unui contract (cu termenele numite în engleză).

**Real/model/demo** Real.

**Limite** Documentele din Juridic (regulamente) rămân în română; asistentul de bilet "răspunde din documente în română" (spune textul ecranului), deci întrebările rapide rămân în română. Răspunsul poate fi rescris în engleză de Claude dacă există cheie.

### 2.5 Banda "Demo" și "Pornește de la zero"

**Banda de demo** Un rând discret fixat jos pe pagini: "Demo HACKSTAGE · nu este magazinul oficial". E ascunsă în ferestrele Peretelui regiei.

**Pornește de la zero** (butonul din `/start`, `/regie`, Peretele regiei și pagina principală `/`):
1. Primul clic citește lista exactă a ce s-ar șterge și ce ar reveni (pe grupuri: comenzi, întrebări și reguli, campanii, Studio, Bucla, evenimente pregătite, oameni, structură, Event Control, logistică, bani, mesaje, scenarii, contoare). Pe listă apare și rândul „Comutatoarele din Regie (nu se ating)”.
2. "Am citit lista, mai departe" duce la ultima confirmare: "Resetarea nu se poate desface". Textul spune acum, în plus, că înainte de ștergere se face o copie a datelor de acum.
   Dacă fanii din Frontrow au primit insigne de demo, lista spune și câte sunt (linia "Din cele de mai sus, N acreditări de demo ..."); ele se șterg odată cu datele Frontrow.
3. "Da, pornește de la zero" face **mai întâi o copie de siguranță** a datelor de acum (se păstrează ultimele 3, cele mai vechi se șterg singure) și abia apoi resetează. Dacă copia nu se poate face, nu se șterge nimic și apare mesajul „Copia de siguranță nu s-a putut face, deci nu s-a șters nimic”. Dacă datele s-au schimbat între timp, nu se întâmplă nimic și ți se cere să citești lista din nou. Jurnalul se golește și primește o singură linie, cu numele „proprietar”.
4. Se păstrează: parola, catalogul și prețurile, programul, structura și oamenii inventați de la început, limba, preferința paginii de start, **comutatoarele de urgență** și limba lui QM (vezi 2.6).

**„Adu înapoi”** (butonul de lângă „Pornește de la zero”): readuce ultima copie de siguranță, adică datele de dinainte de ultima resetare. Primul clic arată ce se înlocuiește: cât are acum aplicația (înregistrări și linii de jurnal), cât are copia și când a fost făcută. Spune clar că tot ce s-a făcut după acel moment se pierde. „Da, adu înapoi copia” o face și scrie o linie în jurnal. Dacă între timp s-a făcut o altă copie, nu se întâmplă nimic și trebuie să citești din nou. Dacă nu există nicio copie, butonul o spune. Comutatoarele rămân cum erau.

**Cine** Doar Proprietarul, adică cel care a intrat cu parola. Un cod de organizator (cel de pe proiector) nu poate nici să pornească de la zero, nici să aducă înapoi: primește mesajul „Doar proprietarul, cel care a intrat cu parola, poate face asta”. Verificarea se face pe server, nu doar prin ascunderea butoanelor. (Înainte putea și organizatorul.)

**Important** Datele sunt **o singură stare comună**: un fișier local în dezvoltare, un singur rând în Supabase online. Tot ce face cineva (o comandă, o aprobare, un reset) se vede la toți cei care folosesc aceeași instanță, în același timp.

**Limite** README spune: "bun pentru o demonstrație cu puțini utilizatori, nu pentru trafic mare". Dacă două persoane scriu simultan, a doua cerere se reia o dată, apoi dă eroare clară.

### 2.6 Comutatoare de urgență și pagina de stare

**Ce face** Cinci comutatoare pe care Proprietarul le apasă dacă pe scenă ceva nu merge, plus o pagină care arată ce merge și ce nu. Se schimbă pe loc, fără o nouă instalare, și la toate instanțele serverului (se citesc din datele comune).

**Unde** `/regie/stare` („Starea scenei”), legătura din `/regie`. În antetul Event Control apare un mic indicator „Stare” (verde, galben sau roșu), vizibil doar Proprietarului; un clic duce la pagina de stare.

**Cele cinci comutatoare**
1. **Fără model (Claude)**: nimic nu mai cheamă modelul. QM, asistentul de bilet, „Ce arde azi”, ofertele și citirea documentelor răspund din reguli și spun pe ecran că răspunsul vine fără model.
2. **Fără vocea ElevenLabs**: QM vorbește cu vocea browserului. Nu se mai trimite nimic la ElevenLabs.
3. **Fără emițătorul de evenimente**: emițătorul demo se oprește și nu mai poate fi pornit.
4. **Ceasul simulării oprit**: ora simulată stă pe loc. Când îl dezactivezi, merge mai departe de unde a rămas, nu de unde a ajuns ora reală.
5. **Doar citire**: nimeni în afară de Proprietar nu mai poate schimba nimic. Orice modificare făcută de un organizator, un post sau un client e refuzată (și ce a apucat să scrie nu rămâne). Pe toate paginile apare un banner care o spune. Citirea merge ca de obicei.

**Ce arată pagina de stare** Culoarea generală (verde: totul merge; galben: un comutator e activ sau un serviciu are probleme; roșu: datele nu răspund sau e doar-citire), unde sunt păstrate datele și cât de mari sunt, ultima scriere, dacă există cheile (doar „setată” sau „lipsă”, niciodată cheia), ultima reușită și ultima cădere a modelului și a vocii cu felul erorii, câte apeluri la model în ultima oră, emițătorul, comutatoarele active (cine și când), copiile de siguranță (ultimele 3) și setarea „QM vorbește” și **ceasul de pe ecranele Live** (ce oră arată ecranele, ce oră e în București și cât de în urmă sunt: pe ora reală ecranele citesc ora UTC, deci arată 12:00 când în București e 14:00 iarna și 15:00 vara; spune și dacă ceasul demo e mutat sau oprit). Nu conține chei, texte trimise sau nume de oameni.

**Jurnalul vechi** Pe instalarea cu Supabase, pagina de stare mai arată un rând „Jurnalul vechi”: „tot jurnalul e încă în rândul de date” (așa e până trece de 5500 de intrări), „N intrări vechi sunt păstrate în tabelul scena_journal” sau, dacă tabelul nu există ori nu răspunde, un avertisment galben care spune că jurnalul rămâne în rând și nu se pierde nimic. Paginile arată aceleași intrări; pe instalarea cu fișier sau în memorie rândul nu apare.

**Cine** Doar Proprietarul. Organizatorul și orice alt rol primesc „refuzat”, pe pagină și la fiecare comutator, iar fără sesiune nu se vede nimic. Fiecare schimbare se scrie în jurnal cu numele „proprietar”.

**Alt rând de date** Variabila `SCENA_STORE_ROW` (opțională) pune scena de pe scenă și cea de pentru juriu în rânduri separate ale aceluiași tabel. Doar litere mici, cifre, `-` și `_`, cel mult 32; orice altceva dă o eroare clară, nu o trecere pe alt rând.

**Limite** Cifrele de pe pagina de stare sunt ale instanței la care ești conectat; alte instanțe își țin ale lor. Indicatorul din antet nu citește datele la fiecare apăsare, deci se poate să întârzie câteva secunde.

### 2.7 Antetul după rol, meniul pe telefon și întrebările de confirmare

**Ce face** Fiecare rol vede în antet doar legături pe care le poate deschide. Pe telefon, meniul stă într-o bară de file fixată în josul ecranului, deasupra benzii "Demo". Pașii care nu se pot desface întreabă întâi.

**Cum funcționează**
1. **Antetul ține cont de rol.** Sigla "Scena" duce la pagina de pornire a rolului tău (de exemplu `/control` pentru Organizator, `/demo/client` pentru Client), nu la pagina principală, pe care o deschide doar Proprietarul. Legătura "Start" o vede doar Proprietarul. Legătura "Consola" apare doar pentru cine are meniul consolei (Proprietarul și Organizatorul). Un test automat trece prin fiecare rol și verifică fiecare adresă din antet față de lista de căi a rolului.
2. **În magazin**, butonul "Contul meu" îl duce pe Proprietar la lista comenzilor de test (`/bilete`), iar pe un Client la cel mai nou bilet al lui (sau la `/demo/client`, cât nu are niciunul). Un rol fără pagină de cont nu vede butonul deloc.
3. **Consola pe telefon** (sub 768 de pixeli lățime): în locul meniului lateral, o bară cu **patru file**: "Event Control", "Ce arde azi", "Mesaje" și "Mai mult". "Mai mult" ridică de jos o foaie cu tot meniul: aceleași cinci grupuri ca pe ecran lat (21b), uneltele (Start, Regie, Coduri QR, Echipa, Program) și limba. Fila paginii pe care ești e marcată; pe orice altă pagină e marcat "Mai mult". Foaia se închide la schimbarea paginii, la Esc sau la o atingere în afara ei.
4. **Frontrow pe telefon**: o bară cu **cinci file**: "Misiuni", "Feed", "Clasament", "Shop" și "Eu" (panoul fanului). Cât nu ai intrat, a cincea filă este "Intră" și duce la pagina de început, ca nicio filă să nu deschidă o pagină care îți cere întâi să intri. Pe ecran lat aceleași locuri sunt un rând de legături sub antet; "Panoul meu" apare acolo doar pentru cine a intrat.
5. **Tabelele pe telefon** se citesc ca o listă de rânduri pe două linii, cu butonul "Arată restul rândurilor" și câmpul "Caută în tabel".
6. **Întrebare înainte de un pas care nu se poate desface.** "Încheie" la un contract (11.3), "Scoate" la un clip (17.1) și "Coduri noi" la QR (2.3) deschid întâi un dialog care spune într-o propoziție ce se întâmplă, cu "Renunț" și butonul de confirmare. Dacă browserul nu rulează scripturi, butonul trimite direct, ca înainte.
7. **Indicatorul din colț** spune doar dacă ecranul se actualizează ("se actualizează"); devine roșu când legătura s-a pierdut.

**Cine** Toate rolurile, fiecare cu ale lui.

**Real/model/demo** Real (navigare și aspect). Nicio cale și nicio regulă de acces nu s-au schimbat.

**Unde** Antetul: `src/lib/header-links.ts`. Bara consolei: `src/components/ds/app-sidebar.tsx`. Bara Frontrow: `src/components/frontrow/nav.tsx`.

**Limite** Am verificat aceste lucruri în cod și pe capturi de ecran făcute la lățime de telefon. Nu am putut stabili dacă le-a încercat cineva pe un telefon real.

---

## 3. Magazin și bilete

### 3.1 Magazinul de demo

**Ce face** Arată biletele și cazările din catalogul organizatorilor și te lasă să le pui în coș.

**Cum funcționează**
1. Deschizi `/magazin`. Vezi secțiunile "Bilete" și "Cazare", fiecare produs cu preț, taxă de rezervare, "rate" dacă are, "stoc redus" dacă e sub 25 și butonul de adăugare.
2. "Adaugă în coș" pune 1 bucată. Dacă nu ai coș, se face unul (cookie `scena_cart`, 7 zile). Se verifică stocul și că produsul are preț.
3. `/magazin?magazin=<cod>` arată magazinul unui alt organizator, publicat din Lansare (vezi 4.3). Un cod fără produse spune că nu există.
4. **Cum arată acum.** Ce se poate cumpăra stă primul, sub formă de carduri; pe telefon sunt câte **două pe rând**, cu numele pe cel mult două linii și taxa de rezervare pe rândul ei. Produsele care nu se pot cumpăra sunt strânse sub un singur rând, "Indisponibile acum: N", pe care îl deschizi dacă vrei să le vezi. Explicația lungă de sus s-a strâns sub "De unde vin datele". Sub titlu, legăturile "Bilete" și "Cazare" sar la secțiunea lor.
5. **Coșul din antet** e un buton rotund cu un cărucior. Cât e gol, e discret; din clipa în care ai ceva în coș devine plin (colorat) și arată numărul de bucăți. Lângă el stau "Contul meu" (vezi 2.7) și comutatorul de limbă.

**Cine o vede** Proprietar, Client.

**Real/model/demo**
- Real: catalogul (26 de linii) și prețurile, citite pe 26.11.2026 de pe `tickets.beach-please.ro`. Stocul mic (camping, cabane) e cel citit.
- Model/demo: stocul care în catalog era un număr placeholder (peste 100000) e înlocuit cu 500 și marcat sintetic. Biletele "Party" din 19.11.2026 au stoc 0 și apar ca indisponibile.
- Demo: toți cumpărătorii.

**Unde** `/magazin`.

**Limite** Catalogul e un instantaneu din 26 noiembrie, nu se reîmprospătează singur. Produsele "Adrian Norocel" nu au preț și nu se pot cumpăra. Dacă lipsește un eveniment, magazinul se uită la cod, nu la dată.

### 3.2 Coșul

**Ce face** Aici schimbi cantitățile, aplici un cod și alegi ratele.

**Cum**
1. `/cos` arată liniile cu "buc." și un stepper de cantitate (sub 1 șterge linia, peste stoc dă eroare).
2. "Cod de cupon" aplică un cod demo și **scade din total**. Codurile sunt făcute pentru demonstrație (nu sunt oferte reale) și sunt arătate sub câmp, sub rândul "Coduri demo de încercat", pe care îl deschizi: `ANDRU27` (10%), `SCENA20` (20%, primele 25 de comenzi), `BONUS50` (50 de lei). Reducerea se scade din subtotal, nu din taxa de rezervare, și nu coboară niciodată sub zero. Un singur cupon pe comandă: un cod nou îl înlocuiește pe cel vechi. Un cod necunoscut, expirat sau epuizat dă un mesaj clar și nu schimbă nimic. Totalul redus se vede în coș, la plata simulată, pe confirmare, în comandă și în cifrele de venit; ratele se calculează din totalul redus.
3. Panoul "Total" arată subtotalul, taxa de rezervare și totalul. Taxa de platformă și taxa de rate sunt mereu 0 în cod.
4. Completezi e-mailul (format verificat), bifezi opțional marketingul (se scrie în jurnal) și alegi plata integrală sau în rate.
5. **Ratele** apar doar dacă *toate* produsele din coș permit rate. Numărul maxim e cel mai mic dintre produse, iar data ultimei rate nu trebuie să treacă de limita produsului. Prima rată e suma împărțită, plus restul; ratele cad lunar de azi încolo.
6. "Continuă spre plată" te duce la `/plata-simulata`. Pe telefon, totalul și acest buton rămân fixate în josul ecranului, ca să nu derulezi după ele.
7. O eroare a coșului e adusă în față și anunțată și cititoarelor de ecran; un cod de cupon refuzat te lasă cu cursorul în câmpul codului.

**Cine** Proprietar, Client.

**Real/model/demo** Real (calculele). Demo (e-mailul pe care îl scrii e al tău).

**Limite** E-mailul cerut nu primește nimic. Nu am găsit în cod o expirare a coșului.

### 3.3 Plata simulată și comanda

**Ce face** Transformă coșul în comandă, fără să încaseze nimic.

**Cum**
1. `/plata-simulata` arată comanda, banda "Plată simulată · nu se încasează nimic" și, dacă ai ales rate, prima rată de plătit acum.
2. Apeși butonul de plată. Aplicația reverifică stocul și ratele, apoi:
   - dă comenzii un număr de forma `SCN-000001`,
   - scade stocul,
   - pentru fiecare bilet din coș face un bilet cu cod de 16 caractere (termenul de check-in și de personalizare = cu 30 de zile înainte de începutul accesului; taxa de check-in 75 lei),
   - leagă biletele de cumpărător ("fan") și, la rate, face un plan de rate cu prima rată plătită.
3. Ești dus la `/comanda/<număr>`, cu totalul, biletele și butonul "Biletul meu". O a doua apăsare pe plată duce la aceeași comandă (nu face două).
4. Dacă comanda a venit printr-un link urmărit de clip, pagina o spune ("via clip").

**Cine** Proprietar, Client (comanda o vede doar cumpărătorul ei și Organizatorul).

**Real/model/demo** Real (numerotarea, stocul, biletele, planul de rate). Model: plata. Demo: cumpărătorii.

**Unde** `/plata-simulata`, `/comanda/<număr>`.

**Limite** Nu există câmpuri de card. Mesajul "Biletele ajung la {e-mail}" nu e urmat de nicio trimitere: nu există în aplicație nicio bibliotecă de e-mail sau SMS. Următoarele rate se plătesc din pagina biletului (vezi 3.4), tot simulat.

### 3.4 "Biletul meu"

**Ce face** Pagina unui bilet: detalii, rate, locație, asistent, oferte, anunțuri.

**Cum** (de sus în jos)
1. Banner de anunțuri de la organizator (vezi 9.7) și bara LIVE (se reîntreabă singură la 2 secunde dacă s-a schimbat ceva).
2. Dacă artistul a schimbat programul și biletul e pe ziua respectivă, apare un card cu alegerea: "altă zi", "un beneficiu" sau "o cerere de rambursare" (vezi 19.2).
3. Carduri de "Am înțeles" pentru mutări de program.
4. Cardul biletului. Întâi codul: codul QR și codul scris, cu rândul "Arată codul la poartă. Poarta primește și codul scris de mână." Imediat sub el, singurul buton plin al paginii, **Descarcă biletul**: apasă și apare "Descărcare simulată. În demo nu se generează un fișier." Apoi detaliile: comanda, termenul de personalizare, check-in, termenul de check-in, taxa de check-in.
5. "Rate" dacă există un plan: câte sunt plătite, cât s-a plătit și cât a rămas, următoarea rată și data ei, "restantă" dacă a trecut. Butonul "Plătește rata" (simulat, nu se încasează nimic) apare doar pentru cumpărătorul biletului și plătește următoarea rată; la ultima rată planul se arată ca plătit integral și butonul dispare.
6. **"Mai mult pentru tine"**: restul, ca rânduri secundare, în această ordine:
    - "Locația mea în festival", un rând care deschide pagina de locație (vezi 9.9);
    - **Frontrow** (doar pentru cumpărătorul biletului): un card mic cu punctele tale, nivelul, legătura spre misiuni și, dacă un premiu a făcut o acreditare, legătura spre ea. Dacă nu ai încă profil Frontrow, cardul spune cum începi cu contul tău (vezi 18b, punctul 17);
    - slotul de campanie (clipurile fanului).
7. "Îți lipsește": până la 3 oferte (vezi 14).
8. "Întreabă ceva despre bilet" (vezi 13).
9. Jos, drumul înapoi: cumpărătorul are "Înapoi la comandă" (comanda biletului lui), iar Proprietarul are o legătură spre lista biletelor de test.

**Cine** Cumpărătorul, Organizatorul, Proprietarul.

**Real/model/demo** Real: termenele, ratele, ofertele, regulile citite. Demo: persoana și biletul.

**Unde** `/bilet/<cod>`; `/bilete` e lista tuturor comenzilor și biletelor de test (doar Proprietar).

**Limite** Nu se generează PDF și nu se trimite nimic.

### 3.5 Clientul de demo și biletul unei zile

**Ce face** Un drum scurt pentru cine scanează QR-ul "Client": cumpără biletul de test și vede "Biletul meu".

**Cum**
1. `/demo/client` (titlul paginii e acum "Biletul de o zi"; înainte era "Ești client"): un card cu biletul de o zi, 8 iulie 2027, marcat Demo. Pagina vorbește și engleză.
2. "Cumpără biletul (plată simulată)": se face un cumpărător inventat (adresă `example.test`) și un bilet de test; sesiunea reține cumpărătorul (poate citi doar despre biletul lui).
3. Dacă ai deja bilet, te duce la el. A doua apăsare nu face un al doilea cumpărător.
4. Sub cardul biletului stă cardul **Frontrow**: cu profil, arată punctele, nivelul și drumul spre misiuni și spre panou; fără profil, te trimite să intri în Frontrow cu acest cont, fără alt cod.
5. `/demo/bilet` e o scurtătură pentru Proprietar spre biletul primului cumpărător demo (303); oricine altcineva primește 404. Turul și pagina Start o folosesc.

**Real/model/demo** Demo (cumpărătorul), real (biletul se leagă de program).

**Unde** `/demo/client`, `/demo/bilet`.

### 3.6 Lista de bilete de test

`/bilete`: toate comenzile de test cu cumpărătorul, e-mailul, totalul, planul de rate și linkurile spre bilete. Doar Proprietar. Date demo.

### 3.7 Pagina principală "Ghid de testare"

**Ce face** `/` e un ghid pas cu pas pentru cine testează: ce să faci, ce să vezi, link spre fiecare ecran, plus ordinea de prezentare a scenariilor (cu linkuri spre Perete) și butonul "Pornește de la zero".

**Cine** Proprietar (nu e în lista altor roluri).

**Real/model/demo** Texte fixe; linkurile spre bilete și campanii sunt citite din date.

---

## 4. Lansare și anti-fraudă

### 4.1 Sala de așteptare

**Ce face** La o lansare cu mulți cumpărători, îi trece pe rând în magazin.

**Cum**
1. Cât timp nicio lansare nu e pornită, `/lansare` spune "Nicio lansare nu e în desfășurare acum" și trimite la magazin.
2. Când organizatorul pornește o lansare, pagina te pune la coadă, arată "Locul tău", "Mai sunt N persoane înaintea ta" sau "Ești următorul" și se actualizează la fiecare 3 secunde.
3. Când îți vine rândul primești un jeton de intrare valabil 10 minute și ești trimis în magazin.
4. Dacă scorul comenzii a fost mare, ești mutat în "Coada de verificare" ("N-ai greșit nimic: verificăm unele comenzi mai atent...").
5. Cât lansarea e pornită, magazinul cere jetonul pentru "adaugă în coș" și pentru plată (mesajul "Intră întâi în sala de așteptare").

**Cine** Client, Proprietar. Coada avansează doar cât timp cineva ține o pagină deschisă (nu există cronometre pe server).

**Real/model/demo** Real (coada se calculează pe loc). Demo (oamenii din coadă în simulare).

**Unde** `/lansare`.

**Limite** Rândul e "demonstrativ" (spune textul ecranului). Fără o pagină deschisă, coada stă pe loc.

### 4.2 Anti-fraudă

**Ce face** Pune un scor de risc fiecărei încercări de cumpărare, din reguli pe care le poți citi, și decide: trece, verificare suplimentară sau coadă lentă. Un om poate debloca.

**Cum funcționează**
1. În `/consola/anti-frauda` ("Anti-fraudă") apeși **Pornește lansarea** și alegi "Persoane admise la fiecare 3 secunde". Cât e pornită, apar "Admite acum" (un pas la cerere) și "Oprește lansarea".
2. Fiecare încercare de plată e scorată (0 până la 100) adunând punctele regulilor care se aplică. Regulile de pornire:
   - Cumpărare prea rapidă (coș trimis în sub 8 secunde): 35 de puncte.
   - Mai multe coșuri de pe același dispozitiv (peste 3 în 10 minute): 30.
   - Același card pe mai multe adrese (peste 2): 30.
   - Adrese de e-mail asemănătoare (puncte, partea după "+", cifre la final; peste 2 cumpărători): 25.
   - Peste limita de bilete pe persoană (6, sau regula confirmată "tickets.limit" din Juridic): 40.
   - Codul propriu folosit de cumpărător: 20.
3. Praguri de pornire: de la 40 "verificare suplimentară", de la 70 "coadă lentă". Organizatorul poate schimba punctele, numerele și pragurile ("Regulile de risc", "Salvează", "Salvează pragurile"); schimbările intră în jurnal.
4. "Verificare suplimentară" înseamnă un cod de 6 cifre arătat pe ecran la plată (nu se trimite nicăieri). "Coadă lentă" mută sesiunea la coada de verificare (câte un om din ea la al treilea pas).
5. Tabelul "Încercări oprite" arată cumpărătorul mascat (`a***@example.test`), scorul, decizia, motivele cu regula în cuvinte, starea și butonul **Deblochează** (scorul revine la 0, încercările vechi nu mai contează, omul primește din nou oferte și loc în clasament).
6. "Rețele de conturi": grupuri de cel puțin 3 cumpărători legați printr-un dispozitiv, un card sau adrese asemănătoare; valorile sunt mascate. Aplicația doar le grupează și le explică.
7. "Simulează o lansare": introduci "Oameni", "Boți" și "Sămânță" (cel mult 2000 din fiecare); oameni și boți inventați trec prin aceleași funcții ca un cumpărător real, marcați "Boți simulați de noi".
8. Legătura spre sala de așteptare (`/lansare`) stă acum în antetul paginii, separat de butoanele lansării. O listă fără nimic în ea (nicio încercare oprită, nicio rețea) e un singur rând, nu un tabel gol.

**Cine** Organizatorul și Proprietarul (pagina e în consolă). Cumpărătorul vede doar efectul.

**Real/model/demo**
- Real: scorarea, deciziile, pragurile, rețelele, statisticile (numărate din jurnal de la pornirea lansării).
- Model: boții și oamenii din simulare. Orice încercare cu eticheta "simulat".
- Demo: cumpărătorii.

**Unde** `/consola/anti-frauda`.

**Limite**
- În magazinul de demo nu există câmp de card, iar amprenta cardului e mereu goală (`null` în `buyerContext`), deci regula cardului nu se poate declanșa decât în simulare.
- Ticketele "limită pe persoană" citesc regula confirmată din Juridic, altfel 6.
- Claude, dacă există cheie, poate rescrie propoziția unei rețele, dar nu dă scorul și nu blochează pe nimeni (e doar în interogarea GraphQL; pagina arată propoziția deterministă).
- Nimeni nu e blocat definitiv de un automat (spune textul ecranului).

### 4.3 Lansare într-o zi (organizator nou)

**Ce face** Un organizator nou lipește regulamentul, lista de bilete și lista de produse; Scena pregătește un magazin, regulile și lista de contradicții. Nu publică nimic până nu confirmă un om.

**Cum**
1. `/consola/lansare` ("Lansare într-o zi"). "Încarcă exemplul" umple trei texte cu "Festivalul Dealul Verde 2027" (organizator inventat, cu o contradicție în regulament și o linie greșită în lista de bilete).
2. Completezi Organizator, Eveniment, "Codul magazinului", Regulamentul, "Lista de bilete" (format `nume; preț RON; taxă RON; stoc; zile; rate maxime; data de început`) și "Lista de produse" (`nume; tip; preț RON; stoc`, tip: transport, cazare, fast_lane, merch; poate rămâne goală). Etichetele câmpurilor sunt acum scurte, iar formatul stă ca indiciu sub fiecare câmp. "Încarcă exemplul" e un buton discret lângă cel adevărat, "Pregătește lansarea".
3. "Pregătește lansarea": liniile greșite sunt listate cu numărul lor; din regulament se extrag reguli (cu Claude dacă există cheie, altfel cu un extractor de tipare); fiecare regulă păstrează propoziția-sursă și trebuie să fie într-adevăr în text.
4. "Verificare înainte de publicare": patru lucruri (reguli de confirmat, contradicții, linii corectate, limita de bilete). "Confirmă" sau "Respinge această regulă".
5. "Publică" pune biletele și produsele în catalog sub noul cod de magazin și păstrează limita de bilete ca regulă confirmată. Până la confirmare, butonul spune "Nu poți publica încă".
6. "Deschide magazinul nou" duce la `/magazin?magazin=<cod>`.

**Cine** Organizatorul și Proprietarul.

**Real/model/demo** Real: extragerea, contradicțiile, lista de verificare. Demo: exemplul, iar produsele "exemplu" (autocar etc.) sunt marcate sintetice la publicare. Magazinul default nu se atinge (codurile `bp` și `program-test` sunt rezervate).

**Unde** `/consola/lansare`.

**Limite** Aplicarea e pe loc, fără utilizator real: actorul din jurnal e fix "organizator:demo".

---

## 5. Oameni, posturi, invitații

### 5.1 Pagina "Oameni"

**Ce face** Lista tuturor celor care lucrează la eveniment: adaugi oameni de mână sau dintr-un CSV, îi pui pe posturi, îi inviți, le retragi accesul.

**Cum funcționează**
1. `/consola/oameni`. Pagina este lista. Sus: un singur buton, **Adaugă oameni**, legătura "Descarcă lista de oameni (CSV)" și șapte cifre (Oameni, Fără post, Pe post, Invitați, Activi, Retrași, Posturi libere).
2. Filtre: căutare, departament, stare (fără post, pe post, invitat, activ, retras; pe evenimentul de demo și "demo" pentru titularii inventați). Lista e paginată.
3. **Adaugă oameni** deschide o foaie peste pagină, cu două feluri de a adăuga, alese dintr-un comutator: "Un om" sau "Din fișier CSV". Formularul pentru un om și importul CSV nu mai stau pe pagină; sunt amândouă în această foaie, iar pagina rămâne lista.
    - **Un om**: nume, e-mail, telefon, firmă, post (cod sau titlu, în raza ta). Trec aceleași verificări ca la CSV.
4. **Din fișier CSV** (în aceeași foaie): lipești sau încarci un tabel; antetul decide ce e fiecare coloană (separatorul `,` `;` sau tab); "Previzualizare" arată fiecare rând și de ce ar fi refuzat (nume lipsă, e-mail greșit, post necunoscut sau în afara razei...). Nu se scrie nimic până nu confirmi; la confirmare, rândurile se verifică din nou și se scriu doar cele care încă trec. Un exemplu de CSV (șefii fiecărui departament, plus un rând greșit intenționat) se poate descărca.
5. Pe fiecare rând: "Pune pe un post" (sau mută), "Invită", "Retrage accesul".
6. **Invită**: alegi valabilitatea (cel mult 48 de ore) și tipul de acreditare (staff, artist, partener, presă). Se face un link semnat spre postul omului, același mecanism ca la `/qr`, plus o acreditare (vezi 6.1). Linkul se copiază sau se arată ca cod QR (pe pagină ies cel mult câteva coduri o dată). Nu se trimite niciun e-mail sau SMS.
7. Prima intrare prin link face persoana "activă"; stările invitației sunt "trimisă", "acceptată", "expirată", "revocată". Un om cu invitație în curs nu primește alta: oprește-o întâi.
8. "Retrage accesul" oprește invitațiile, eliberează postul și retrage acreditarea; omul rămâne în listă ca "retras".

**Cine o vede** Organizatorul și Proprietarul (tot), șeful unui departament (oamenii departamentului), un director de direcție (departamentele direcției). Șeful de echipă, postul de teren și celelalte roluri primesc 404.

**Real/model/demo** Real: oamenii pe care îi aduci tu, invitațiile, stările. Demo: cei 959 de titulari inventați ai organigramei (apar doar cu "Arată și titularii inventați"; nume generate, un nume diferit pentru fiecare post, până la 1600 de nume).

**Unde** `/consola/oameni`; export CSV `/consola/export/oameni/oameni`.

**Limite** Cel mult 1500 de oameni (constanta `MAX_PEOPLE`). Un import are cel mult 500 de rânduri. Nu există trimitere de invitații.

### 5.2 Structura și constructorul de organigramă

**Ce face** `/consola/structura` arată organizația; constructorul o schimbă.

**Cum funcționează**
1. "Structura": explorator pe niveluri (direcție, departament, subdepartament, echipă, post), cu "De tură acum" (după programul turelor), înlocuitor, angajator și "Lanțul de comandă". Organizatorul poate opri sau porni un departament (un departament oprit nu mai are casă).
2. **Constructor** (`/consola/structura/constructor`): editezi organigrama activă cu operații pe care le poți desface: "Adaugă" (departament, subdepartament, post), "Mută" (prin tragere), "Șterge", "Adaugă scenă". Fiecare schimbare intră în jurnal cu numele tău. Ștergerea se oprește dacă ceva încă arată spre ce ștergi (un om de tură acum, un om trimis de Event Control, o problemă deschisă, o predare deschisă, o factură neplătită, un contract, mesaje) și îți spune ce. Există "Anulează" și "Refă" (până la 20 de pași).
3. **Șabloane**: "Eveniment nou din șablon". Cinci șabloane: Festival 100k+, Festival mediu 20k, Concert în arenă, Seară de muzică clasică în amfiteatru, Conferință. Acum se aleg dintr-un singur formular: sub "Tipul de eveniment", fiecare șablon e un card cu un buton rotund de bifat (se alege unul singur; primul e bifat de la început), cu numele, descrierea și mărimea lui. Dedesubt e un singur câmp de nume și un singur buton, "Fă ciorna" (înainte fiecare șablon avea câmpul și butonul lui). "Fă ciorna" creează o ciornă (șablonul și lista schimbărilor tale). Pagina ciornei (`/consola/structura/constructor/ciorna/<id>`) o editează, o compară cu structura activă și o previzualizează.
4. **Aplică**: butonul "Aplică pe evenimentul activ" e singurul buton plin al paginii ciornei; pe telefon rămâne fixat în josul ecranului, deasupra barei de file, iar ce arată el e adus în vedere. Previzualizarea arată ce s-ar adăuga, șterge și redenumi; confirmarea se leagă de acea previzualizare (o amprentă). Aplicarea înlocuiește structura activă și ține una singură "Structura anterioară", cu "Revino la structura anterioară" (doar dacă între timp nu s-a mai schimbat structura).
5. Un șef de departament deschide constructorul, dar poate edita doar sub departamentul lui.
6. **Pe telefon și în engleză.** Arborele constructorului nu mai lățește pagina. Pe un ecran tactil, acțiunile unui rând apar pe o a doua linie, sub rândul pe care l-ai atins ultima dată. "Adaugă scenă" e un buton secundar. Paginile de structură, constructorul și ciorna vorbesc și engleză, inclusiv mesajele: ce a făcut o schimbare, ce au găsit verificările, ce blochează o ștergere sau o aplicare, iar în jurnalul constructorului "proprietar" și "organizator" apar traduse.

**Cine** Organizatorul, Proprietarul (tot); șeful de departament (doar a lui).

**Real/model/demo** Real: structura (din organigrama ta: 12 direcții, 84 de departamente, 168 de subdepartamente, 959 de posturi, 48 de locuri de lucru). Demo: titularii.

**Unde** `/consola/structura`, `/consola/structura/constructor`, `/consola/structura/constructor/ciorna/<id>`.

**Limite** Pe lângă limitele de mai sus, comutatorul „Fără model” (2.6) oprește toate apelurile dintr-o apăsare. Raportul din 27.11 spunea că aplicarea unei ciorne peste evenimentul activ nu era construită; în cod acum există `applyDraft` și `revertApply`, dar nu am putut stabili din cod dacă un om le-a încercat. Un șef de departament în constructor a fost listat acolo ca neverificat de un om.

### 5.3 Dosarul persoanei (un dosar pentru fiecare titular de post)

**Ce face** Fiecare dintre cei 959 de titulari ai posturilor are un dosar de angajat, cu date inventate, ca să poți întreba (și pe pagină, și prin QM) orice despre om: când s-a născut, când a fost angajat, ce contract are și când a fost semnat, cine îi e șef direct, ce telefon și ce e-mail de serviciu are, pe ce se bazează plata lui.

**Cum funcționează**
1. `/consola/oameni/<codul postului>` (de exemplu `/consola/oameni/64a.3`). Pe pagina unui post (`/consola/post/<cod>`) apare linkul "Dosarul persoanei".
2. Pagina are patru părți: **Post și loc de muncă** (post, departament, direcție, loc, tură, angajator, înlocuitor), **Angajare și contract** (șeful direct, tipul de angajare, data angajării, numărul contractului de muncă, data semnării, începutul și sfârșitul, telefonul și e-mailul de serviciu), **Date personale** (data nașterii) și **Plată** (baza de plată din contract). Pe fiecare pagină scrie că datele sunt de demo, inventate.
3. **Tipuri de angajare**: normă întreagă, jumătate de normă, sezonier, sau contractor prin firmă. Cine lucrează printr-o firmă furnizoare (de exemplu cei de la blocurile sanitare, ale firmei Sanitar Demo Șase) nu are contract de muncă cu organizatorul: dosarul arată firma și contractul comercial al firmei care îl acoperă (număr și data semnării). Contractele sezoniere au dată de sfârșit; cele pe normă întreagă și jumătate de normă nu au (durată nedeterminată).
4. **De unde vin datele**: se calculează din codul postului, mereu la fel (aceeași dată de naștere, aceeași dată de angajare, aceleași numere la fiecare pornire și după "Pornește de la zero"); nu se scriu în stocare. Vârstele sunt de adulți și se potrivesc cu nivelul postului. Numerele contractelor de muncă arată `CIM-2026-00012`. E-mailurile sunt pe `example.test`, un domeniu rezervat pentru teste, care nu poate ajunge la o căsuță reală; telefoanele sunt scrise "tel. demo 0123".
5. **Baza de plată** nu e o a doua sursă de adevăr: e tariful pe oră din ciorna de salarizare (11.5), același număr, cu sporul de noapte unde e cazul.
6. **Ce nu se ține, în mod intenționat**: CNP sau alt număr de identitate, adresa de acasă, date despre sănătate sau despre familie. Scrie pe pagină, iar QM spune același lucru dacă îl întrebi.

**Cine o vede** (regula e aceeași pentru pagină și pentru QM, hotărâtă pe server, înregistrare cu înregistrare): Proprietarul și Organizatorul văd tot. Șeful unui departament sau directorul unei direcții vede oamenii din partea lui: postul, locul, tura, șeful direct, tipul și data angajării, contractul, telefonul și e-mailul de serviciu, dar **nu** data nașterii și **nu** plata. Șeful de echipă și postul de teren nu văd nimic din dosarul altcuiva (pagina dă 404). Un om din afara părții tale nu există pentru tine: pagina dă 404, QM spune "nu ține de partea ta".

**Real/model/demo** Totul e demo, inventat și calculat. Nu există date reale ale vreunei persoane.

**Unde** `/consola/oameni/<cod post>`; linkul din `/consola/post/<cod>`.

**Limite** Dosarul e al titularului inventat al postului; un om adus de organizator pe pagina "Oameni" nu are dosar cu naștere și contract (nu există astfel de date pentru el). Contractul de muncă e doar un număr, niște date și o bază de plată: nu există text de contract.

---

## 6. Acreditări și poartă

### 6.1 Acreditările

**Ce face** Fiecare om invitat pe un post primește o insignă digitală: cod, tip, zone permise, valabilitate.

**Cum funcționează**
1. Insigna se face odată cu invitația (pagina Oameni): cod `ACR-XXXX-XXXX-XXXX` (12 caractere aleatoare, 60 de biți, fără litere confundabile), tip (Staff, Artist, Partener, Presă).
2. Zonele și valabilitatea vin din regula tipului. Implicit: festivalul întreg ("perimetru"), zona locului de muncă al postului (dacă regula cere) și, la Artist, în plus zona "vip-vest"; valabilitate 72 de ore. Se schimbă la "Regulile acreditărilor" (zone, "Adaugă și zona locului de muncă", valabilitate între 1 și 720 de ore). Regula se aplică acreditărilor de acum încolo; cele deja făcute rămân.
3. `/consola/acreditari` arată tabelul (persoană, tip, post, zone, valabilă până, stare, înăuntru, ultimele 4 caractere ale codului), cifre (Acreditări, Active, Înăuntru, Retrase sau expirate) și "Descarcă tabelul (CSV)" fără coduri întregi.
4. "Acreditări lipsă": pentru cei invitați înainte să existe acreditările, "Emite acreditările lipsă" (o singură dată; lista ține cel mult 2500).
5. Omul își vede insigna la `/eu/acreditare` ("Acreditarea mea"): cod QR, tip, zone, valabilitate, "ești înăuntru/afară".
6. **Insigna unui fan din Frontrow** (tipul "Fan Frontrow"). Când organizatorul aprobă un premiu de tip bilet, meet and greet sau backstage, aplicația face o insignă de demo pentru fanul acela, cu același cod `ACR-XXXX-XXXX-XXXX`, prin aceeași funcție care face insignele de staff. Nu are post, nici invitație, nici om în lista Oameni. Zonele și valabilitatea vin din premiu, nu din regulile tipurilor: **bilet** deschide doar festivalul întreg ("perimetru"), 72 de ore; **backstage** deschide festivalul și zona "vip-vest" (zona pe care o are și insigna de Artist), 72 de ore; **meet and greet** deschide aceleași două zone, dar doar **6 ore** de la aprobare (Scena nu are o zonă separată pentru întâlnirea cu artistul, deci diferența e doar timpul). Merch-ul nu face nicio insignă. Aprobarea apăsată de două ori, sau reluată după o eroare, nu face a doua insignă. Un refuz nu face nimic.
7. În tabel, insigna Frontrow are eticheta "Frontrow · demo" și numele fanului, iar Organizatorul și Proprietarul au pe rând butonul "Retrage". Cele patru cifre de deasupra (Acreditări, Active, Înăuntru, Retrase sau expirate) numără doar insignele de staff; insignele Frontrow sunt numărate pe o linie separată. Un șef de departament nu le vede. Exportul CSV le trece ca "fan Frontrow (demo)", fără codul întreg.

**Cine** Tabelul: Organizatorul, Proprietarul, șeful de departament (partea lui). Regulile: doar Organizatorul și Proprietarul. "Acreditarea mea": postul legat de insignă.

**Real/model/demo** Real (emitere, stări). Demo (persoanele). Insigna nu deschide nimic în afara aplicației. Insigna unui fan Frontrow e de demo și o spune pe fiecare ecran unde apare; nu e un bilet și nu intră în comenzi, venituri, bilete vândute sau cifrele de anti-fraudă.

**Unde** `/consola/acreditari`, `/eu/acreditare`, `/frontrow/eu` (insigna fanului); export `/consola/export/oameni/acreditari`.

### 6.2 Cititorul de la poartă

**Ce face** Un singur cititor pentru bilet, pentru insigna de staff și pentru insigna de demo a unui fan din Frontrow.

**Cum funcționează**
1. `/consola/poarta` ("Poartă"). Alegi poarta, zona în care intră și sensul (Intrare sau Ieșire), scrii sau scanezi codul și apeși "Validează". Cât câmpul e gol, lângă buton scrie de ce nu poți valida: "Scrie sau scanează un cod ca să îl poți valida."
2. Serverul verifică în ordine: codul există (bilet sau acreditare), poarta există, zona există; apoi pentru insignă: retrasă, încă nevalabilă, expirată, zonă nepermisă, deja înăuntru, nu figurează înăuntru la ieșire; pentru bilet: biletul nu dă voie în zona aceea (un bilet "General Access" nu intră în zonele VIP; VIP, Ultra VIP, Golden Circle și combinațiile da), deja înăuntru, nu figurează înăuntru la ieșire.
3. Răspunsul e "Permis" (cu tipul și zona) sau "Refuzat" (cu motivul). Pentru staff apare și numele și postul, ca paznicul să le compare cu fața. Pentru insigna unui fan Frontrow apare eticheta "Frontrow · demo" și "Fan: <numele fanului>", iar regulile de mai sus sunt aceleași (retrasă, expirată, zonă nepermisă, deja înăuntru). Singura diferență: insigna unui fan nu are om în lista Oameni, deci nu se verifică postul.
4. O citire bună schimbă starea (înăuntru/afară) și trimite un eveniment prin ruta de ingestie ca producătorul `porti`: scanare de participant sau, separat, scanare de staff. Dacă ingestia nu poate primi evenimentul, răspunsul rămâne valabil, iar ecranul spune "evenimentul nu a ajuns la ingestie". O citire bună a insignei unui fan Frontrow schimbă starea ei (înăuntru/afară), dar **nu trimite niciun eveniment** la ingestie, ca să nu miște nicio cifră de staff sau de public.
5. "Ultimele citiri din această sesiune" arată istoricul sesiunii.

**Cine** Organizatorul, Proprietarul și un post care stă la o poartă. Nimeni altcineva.

**Real/model/demo** Real: validarea. Demo: biletele și insignele.

**Unde** `/consola/poarta`.

**Limite**
- Starea "înăuntru" a biletului se ține doar în aplicația de demo; platforma de bilete nu e atinsă (spune textul ecranului).
- Personalul nu intră în cifrele publicului din Event Control, iar insignele Frontrow nu intră nici în cifra de staff.
- Scanarea cu camera nu e în cititor: scrii sau lipești codul (câmpul spune "cod de bilet sau ACR-...").
- Camera la scanarea artistului (alt ecran, vezi 15) nu a fost încercată de un om, după raportul din 27.11.

---

## 7. Evenimente noi

**Ce face** Pregătești un eveniment nou, separat de cel de demo, în cinci pași.

**Cum funcționează**
1. `/consola/evenimente` ("Evenimente") listează evenimentele (cel mult 3 în pregătire) cu "Gata de lucru" sau "N posturi goale · N oameni care n-au intrat · N departamente fără șef". "Treci în acest eveniment" alege evenimentul în care lucrezi (cookie); paginile Oameni, Acreditări, Evenimente și casa departamentului se uită apoi în el.
2. `/consola/evenimente/nou`, pasul 1 din 5, **Eveniment**: nume, zile de început și sfârșit, loc ("Creează evenimentul").
3. Pasul 2, **Șablon**: unul din cele cinci șabloane; toate posturile încep goale (titularii inventați nu trec). Nu se mai poate schimba după ce sunt oameni pe posturi.
4. Pasul 3, **Oameni**: adaugi oameni de mână sau din CSV (aceeași pagină ca la 5.1, în eveniment).
5. Pasul 4, **Invitații**: "Invită pe toți cei de pe post fără invitație" (24 sau 48 de ore). Fiecare invitație e un link semnat, de copiat sau de arătat ca QR.
6. Pasul 5, **Verificare**: "Gata de lucru": posturi goale, oameni care n-au intrat, departamente fără șef; se poate descărca lista. "Termină pregătirea" doar notează că pașii au fost parcurși; evenimentul rămâne "În pregătire".
7. `/consola/evenimente/<id>` e pagina evenimentului cu cei cinci pași; pasul la care ești e evidențiat. `/consola/evenimente/<id>/structura` lasă să redenumești, ștergi (posturi fără om) sau adaugi un post, cu previzualizare și "Anulează". Dacă evenimentul nu are încă un șablon, pagina de structură are butonul "Alege șablonul", care te duce la pasul 2.
8. Cine intră prin invitația unui eveniment pregătit ajunge la `/eu/eveniment`: numele evenimentului, data, postul lui, departamentul, șeful, responsabilitatea și o notă; sau la casa departamentului lui în acel eveniment.

**Cine** Organizatorul și Proprietarul (pașii și structura); cei invitați (`/eu/eveniment`).

**Real/model/demo** Real: structura, oamenii, invitațiile, verificarea. Demo: orice nume introdus în exemplu.

**Unde** `/consola/evenimente`, `/consola/evenimente/nou`, `/consola/evenimente/<id>`, `/consola/evenimente/<id>/structura`, `/eu/eveniment`.

**Limite** Un eveniment pregătit are structura, oamenii și invitațiile lui; cererile, problemele, sarcinile, bugetul și stocul sunt ale evenimentului de demo și nu apar pentru el (spune casa departamentului: "Ce există doar în evenimentul de demo"). Nu se trimite nicio invitație. Tabelul de roluri nu lasă un Organizator să deschidă `/start` sau magazinul, deci un Organizator nu poate "vedea ca un client" fără alt QR.

---

## 8. Casa departamentului și cererile între departamente

### 8.1 Casa departamentului

**Ce face** O pagină pentru fiecare departament: oamenii lui, ce are de făcut azi, cererile primite și trimise, problemele, sarcinile, bugetul și stocul.

**Cum funcționează**
1. `/consola/departament/<id>` (de exemplu `dep-74`, "Social și creatori"). Blocuri: șeful, "Ce ai de făcut azi" (produse sub pragul de stoc, posturi fără om...), "Oamenii departamentului", "Cereri primite", "Cereri trimise", "Probleme deschise", "Sarcini deschise", "Bugetul departamentului", "Stocul departamentului", detalii. Fiecare tabel se poate descărca (oameni, cereri, probleme, sarcini, stoc, buget), cu sursa cifrei trecută pe fiecare rând.
2. **Trimite o cerere**: alegi departamentul, scrii "Ce ceri" (de exemplu "zece oameni la poarta 2"), un termen, detalii, "Trimite cererea". Cererea ajunge la șeful departamentului ales și apare și în Mesaje.
3. Șeful departamentului primitor mută cererea: **Primește**, **Închide** (făcută) sau **Refuză** (cu motiv). Stările sunt trimisă, acceptată, făcută, refuzată. Dacă departamentul nu are șef, Organizatorul mută în numele celui mai înalt post rămas, iar jurnalul notează că a fost un înlocuitor.
4. Pentru "Social și creatori", casa arată și clipurile de aprobat (aceleași ca în Studio) și ce au adus linkurile (vezi 18).

**Cine** Organizatorul și Proprietarul (toate); un post își vede casa departamentului lui, iar directorul de direcție pe cele ale direcției. Șeful, șeful de echipă și postul de execuție o văd la fel; doar șeful primitor mută cereri.

**Real/model/demo** Real: oamenii, cererile, stările. Cifre din Event Control (probleme, stoc): model sau live, cu sursa pe fiecare rând. Sume de buget: demo. Oameni: demo.

**Unde** `/consola/departament/<id>`; export `/consola/export/departament/<tabel>?dep=<id>`.

### 8.2 Mesaje și predări

**Ce face** Conversații între posturi și departamente, plus predări (cereri cu termen) și sarcini date unui post.

**Cum funcționează**
1. `/consola/mesaje` ("Mesaje și predări") arată firele (threads) și predările deschise. Același sertar există în `/control`. Sus alegi cutia unui departament sau a unui post dintr-o listă: **alegerea se aplică pe loc**, fără un al doilea buton (butonul "Deschide cutia" mai apare doar dacă browserul nu rulează scripturi). Cât niciun fir nu e deschis, în panoul firului scrie "Niciun fir deschis" și ce ai de făcut: alegi un fir din listă, iar deschiderea îl marchează citit doar pentru acea cutie. Pe telefon, panoul gol nu se mai desenează deloc: lista e pagina până deschizi un fir, iar firul deschis e adus în vedere și nu depășește lățimea telefonului.
2. Scrii ca postul tău (Organizatorul și Proprietarul numesc postul ca care scriu), către un departament sau un post, cu subiect opțional, cel mult 10 mențiuni, alese dintr-o listă de cel mult 80 de posturi și un obiect legat (un bilet, o problemă...) doar dacă ai voie să-l deschizi tu.
3. Textul rămâne text simplu: fără markdown, fără link-uri interpretate. Cel mult 2000 de caractere.
4. O **predare** către un departament are termen și 4 stări: primită, în lucru, închisă, refuzată (cu motiv); mută doar destinatarul și doar în ordine. O **sarcină** către un post o confirmă doar acel post. Fiecare pas e un mesaj în fir și o linie în jurnal.
5. Un om vede firele care îl numesc pe el sau departamentul lui; șeful vede ale departamentului; Organizatorul și Proprietarul le văd pe toate.

**Cine** Organizatorul, Proprietarul, posturile (în `/control`).

**Real/model/demo** Real: mecanismul. Demo: conversațiile de pornire.

**Unde** `/consola/mesaje`, sertarul din `/control`.

**Limite** Nu se trimite nimic în afara aplicației.

---

## 9. Event Control (harta, QM vocal, timp, evacuare, Simulare/Live)

### 9.1 Ecranul și harta

**Ce face** Camera de comandă a festivalului. `/consola` trimite aici (redirecționează la `/control`, păstrând `punct` și `dep` din adresă).

**Cum funcționează**
1. `/control`: sus bara cu cifre ("Intrați", "În incintă", "Cea mai aglomerată zonă", "Probleme deschise", "Oameni de tură"), la mijloc harta 3D (cu variantă plată) pe toată lățimea, în dreapta "Ce cere atenție", jos cronologia. Un buton pune harta pe tot ecranul (`?ecran=complet`, tasta F, Esc iese).
2. Nivelurile: Festival, Zonă, Obiectiv. Un clic pe o zonă o încadrează și întunecă restul; zonele sunt sectoarele, Food Corner, VIP, camping, parcări, heliport, stația de autocare, drop-off. Fiecare scenă arată "acum: Artist" sau "urmează HH:MM · Artist".
3. Panoul unui loc arată oamenii de tură (cine e acolo, cine îl înlocuiește), lanțul de comandă, stocul, programul zilei, firmele și contractele de acolo, probleme.
4. Comutatorul "Heatmap locație" arată celulele cu cel puțin 20 de oameni care și-au dat acordul (vezi 9.9).
5. Datele se reîntreabă la 3 secunde; ecranul nu scrie nimic singur.
6. **Antetul, pe un rând.** De unde vin cifrele se spune o singură dată: cine poate schimba sursa vede comutatorul Simulare / Live (galben-portocaliu cât e pe simulare); toți ceilalți văd o etichetă. Ceasul arată ora, ziua și, ca etichete mici, ce fel de ceas e (de exemplu demo sau reluare). Urmează butoanele de mesaje, "Siguranță" (sau "Evacuare", pentru cine o poate porni) și "Anunț participanți", apoi meniul "…" ("Mai multe: brief, surse, ceas demo, limbă"), în care stau "Brief de tură", "Surse", butonul turului, ceasul demo și, unde nu există meniu lateral, limba.
7. **Pe telefon** antetul nu mai rămâne lipit sus, comenzile hărții și cursorul de timp trec pe mai multe rânduri, QM se deschide ca o foaie de jos, iar panoul de anunț e o fereastră peste pagină; lângă butonul lui de trimitere, cât e inactiv, scrie de ce ("Scrie un titlu și un text ca să poți trimite.").

**Ce are harta**
- 48 de locuri de lucru: central, 4 sectoare, 6 scene, 4 porți, 4 puncte de informare, 8 baruri, 10 standuri, 8 blocuri sanitare, 3 magazine (din organigramă).
- Pragurile problemelor: sector aglomerat de la 85% (important) și 95% (urgent); coadă la poartă de la 400 și 900 de oameni; stoc sub 20% și 10%; bloc sanitar indisponibil.
- Capacități și ritmuri din cod: sector 24.000 de oameni, scena 1: 34.000, scenele 2 până la 6: 14.000, 26.000, 6.000, 3.000, 3.000; porțile lasă 120, 100, 100, 60 pe minut.

**Cine** Organizatorul și Proprietarul văd tot; un post vede partea lui (departament, subdepartament, punctul lui, direcția). O problemă a altui departament de la locurile tale apare doar ca linie estompată. Proprietarul poate privi ecranul "ca un post" (`?ca=<post>`), doar ca să îngusteze.

**Real/model/demo**
- **Model:** toate numerele (public, intrări, cozi, stoc, bar, locație) vin dintr-o simulare; antetul o spune (comutatorul Simulare / Live sau eticheta de sursă, vezi punctul 6). Zi: 82.000 de oameni la ziua cea mai aglomerată, porțile 14:00 până la 06:00 (porțile nu au ore publicate; apare "oră de demo").
- **Real:** programul (134 de seturi din 8 până la 12 iulie 2026, luat din presă; sfârșiturile sunt estimate, marcate "estimat"), faptele publice din panoul unei zone (de exemplu "aprox. 21 hectare", operatorul campingului) cu sursa lor, structura, lanțurile de răspuns, deciziile luate de oameni.
- **Real și model împreună:** simularea e condusă de programul real (o scenă se umple în 30 de minute înainte de set și se golește în 20 după).

**Unde** `/control`.

**Limite** Raportul din 27.11 spune că oamenii trimiși de QM care merg pe hartă nu i-a privit nimeni și că aspectul, ritmul animațiilor, mersul oamenilor nu se verifică în teste. Coada la porți nu reacționează la mutarea mulțimii între scene (aceeași sursă). Heatmap-ul arată uniform în zilele liniștite.

### 9.2 Simulare / Live

**Ce face** Comutatorul "Sursă date" din antet alege dintre "Simulare" și "Live". E un singur comutator, în locul etichetei și al comutatorului de dinainte.

**Cum** În Simulare, orice moment al zilei se calculează dintr-o funcție pură. În Live, cifrele se numără din evenimentele primite (vezi 10). Dacă lipsesc evenimente, ecranul spune "fără date" după 120 de secunde (valoare schimbabilă). Cifrele amestecate sunt etichetate "date live, în parte estimate".

**Cine** Organizatorul și Proprietarul schimbă sursa (e o setare comună tuturor celor care privesc).

**Real/model/demo** Live este real doar cu producători reali; aici evenimentele le inventează emițătorul demo din Regie.

### 9.3 Timpul: ceasul demo, cursorul și prognoza

**Ce face** Te lasă să vezi alt moment și ce urmează.

**Cum funcționează**
1. **Ceasul demo**: alegi una din cele 5 zile (miercuri 8 până duminică 12 iulie) sau "Ora reală"; momentul simulat intră în ziua aleasă și curge în ritmul ceasului real. Se schimbă pentru toți.
2. **Cursorul de timp** (`?t=`, `?viteza=` 1, 10 sau 60): o linie de la 12:00 la 06:00 cu seturile ca bare, problemele ca semne, "acum" ca linie și prognoza mai deschisă la dreapta. Tragi capul; nu scrie nimic și nu mută ceasul altora. Cât ecranul privește altă oră, acțiunile sunt blocate, până apeși **"Lucrează de aici"** pe banda "Vizualizezi 17:30 · nu e acum". Butonul face din momentul privit prezentul: mută ceasul demo acolo (pentru toată lumea, cu un rând în jurnal), scoate cursorul din adresă și toate butoanele merg. Îl văd doar Organizatorul și Proprietarul, doar cu sursa pe Simulare. În Live trecutul e istorie înregistrată și rămâne blocat. Dacă ceasul simulării e oprit din Regie, mutarea e refuzată cu un mesaj.
3. **Prognoza**: la +15, +30 și +60 de minute pe sector, poartă și bar, cu bandă joasă și înaltă și "estimare". E o tendință pe ultimele 20 de minute plus atracția scenelor din program; nu citește viitorul simulării.
4. **"Urmează"**: alerte albastre pentru ce trece de prag în ora următoare, cu acțiunea recomandată și cei mai apropiați oameni liberi. "Acceptă" scrie decizia ("la recomandarea prognozei").
5. **Redarea unei probleme**: "Redă" rulează cursorul de la câteva minute înainte de apariție până la rezolvare, la 30 sau 60 de ori viteza.
6. În Live nu există viitor: cursorul nu trece de "acum".

**Cine** Cursorul îl folosește oricine vede Event Control; ceasul demo și sursa doar Organizatorul și Proprietarul.

**Real/model/demo** Model (prognoza e un calcul, "marcată ca atare").

### 9.4 Probleme și decizii

**Ce face** Transformă o cifră peste prag într-o problemă, arată cine decide și lasă un om să acționeze.

**Cum funcționează**
1. Problema apare când o cifră trece de prag. Are un **lanț**: cine a observat, cine răspunde, cine se coordonează, cine decide, cine e informat, scos din organigramă.
2. Cardul problemei propune acțiuni (de exemplu trimite oameni din crowd management, cere reaprovizionare, redu volumul).
3. Apeși una din "Acțiuni" și se scrie o decizie: propusă de postul care a observat, hotărâtă de postul din lanț (altfel refuz), un efect mic în simulare (oamenii trimiși merg pe hartă, un șuvoi se micșorează, se deschide un culoar), sarcini pentru cei trimiși și linii în jurnal.
4. Problema se rezolvă singură când cifrele coboară sub prag; atunci sarcinile celor trimiși se închid.
5. Cererea către un om trimis (`/eu`) e **reală** dacă postul are pagina `/eu` deschisă în ultimele 90 de secunde (răspunde cu "Am primit, plec" sau "Nu pot", la timp 60 de secunde implicit); altfel e **simulată** și răspunde ceasul după 2 până la 4 secunde, marcat simulat. După 2 refuzuri sau tăceri, șeful departamentului omului e anunțat, iar propunerea pentru următorul om apare, dar nu pleacă singură.
6. Fila "Financiar" a problemelor are facturi restante și bugete depășite (sursa: Financiar).

**Cine** Organizatorul și Proprietarul (toate); postul care decide, în partea lui.

**Real/model/demo** Real: lanțul, decizia, sarcinile, jurnalul. Model: efectul asupra cifrelor. Demo: oamenii.

### 9.5 QM, asistentul vocal

**Ce face** Un asistent din colțul hărții. Îl întrebi sau îi dai comenzi, în română sau engleză, scris sau vorbit, și răspunde **în engleză**, în text și cu voce (Proprietarul poate trece răspunsurile pe română, vezi mai jos). Știe tot ce ține aplicația și execută comenzile tale în simulare, arătându-le pe hartă. Tot ce spune despre oameni, bani și firme este demo.

**Cum funcționează**
1. Deschizi bula „QM”. Scrii în „Scrie ce vrei să știi sau să fac” sau vorbești cu microfonul. Apăsare lungă: vorbești cât ții apăsat. Apăsare scurtă: ascultă până la 60 de secunde, se oprește singur după aproximativ 2 secunde de liniște sau când apeși din nou. Vezi un cronometru și o bară de nivel cât ascultă. (Înainte se oprea la 20 de secunde și la prima pauză a browserului; acum limita e 60 de secunde, iar înregistrarea trimisă la ElevenLabs poate avea cel mult 4 MB.)
2. **Limba răspunsurilor**: implicit engleză, oricare ar fi limba în care ai scris sau ai vorbit și oricare ar fi limba site-ului. Poți întreba în română sau în engleză, QM te înțelege în ambele (microfonul serverului recunoaște singur limba, nu mai e forțat pe română). Proprietarul schimbă limba din „QM vorbește: English / Română” de pe pagina `/regie/stare`; schimbarea se scrie în jurnal și rămâne și după „Pornește de la zero”. La prima deschidere a ferestrei QM spune o singură dată un salut după ora simulată (de exemplu „Good afternoon. All systems are online.”): „All systems are online” doar dacă toate verificările din pagina de stare sunt verzi, altfel spune într-o propoziție ce nu merge.
3. Cu cheie Anthropic răspunde Claude (`claude-sonnet-5-5`), cu unelte; fără cheie răspunde un motor local cu fraze fixe, la fel de bun la tot ce e de mai jos. Fiecare număr din răspuns trebuie să vină dintr-o unealtă.
4. **Ce poate citi** (aceleași reguli de acces ca paginile; nu arată unui rol mai mult decât pagina lui): oameni și posturi (nume, funcție, loc, tură, șef), structura (direcții, departamente, echipe), salarii (doar organizator și proprietar, mereu „demo”, din ciorna de salarizare), ture și „Sunt la post”, invitații și acreditări, firme, contracte (număr, data semnării, cine a semnat de ambele părți, stare, perioadă, clauze, sume demo), facturi, bugete, stoc și livrări (ultima livrare, cine a cerut, cine a aprobat), logistică, programul, decizii, ultimele evenimente, vânzări de bilete, juridic, suport, anti-fraudă, clipuri și Bucla, Frontrow, mesaje, predări, probleme, densitate, prognoză. Când nu are ceva, spune exact ce nu are și ce poate arăta în loc. Întrebările care continuă („și cine e șeful lor?”, „care dintre ele expiră luna asta?”) merg pe răspunsul dinainte.
5. **Ce poate face** (în Simulare, ordinul tău câștigă chiar dacă cifrele spun că nu e nevoie; QM spune într-o propoziție ce arată cifrele, apoi face): trimite oameni la orice loc (poartă, scenă, bar, stand, bloc sanitar, sector, zone ca Food Corner sau camping, sau „poarta de lângă scena 2”), după departament, rol sau nume, cu un scop scris liber; mută oameni între două locuri; întărește un loc până la o oră; recheamă oamenii la posturile lor; anulează ultima comandă; cere reaprovizionare; trimite mesaje și predări; reduce volumul, deschide sau închide o trecere, face anunțuri, pornește sau încheie evacuarea (acestea cer „Da”). În Live rămâne regula strictă: nu redirecționează oameni deja trimiși în altă parte.
6. **Ecranul pe altă oră**: dacă dai o comandă cât privești alt moment, în Simulare, ca Organizator sau Proprietar, QM face din acel moment prezentul (mută ceasul demo acolo), răspunde "Am făcut din 17:30 prezentul." și lucrează comanda pe starea de acolo. Comenzile grele și cele date mai multe odată cer în continuare un singur "Da". Oamenii trimiși se văd apoi mergând pe hartă. Pentru celelalte roluri, în Live, sau când ceasul simulării e oprit din Regie, rămâne regula veche: QM aduce ecranul la "acum", recalculează pe starea de acum și cere un "Da" (în cazul ceasului oprit nu spune motivul). "Înapoi" sau "back" singure aduc ecranul la acum. Întrebările care doar citesc alt moment nu mută ceasul. Și pe o pagină deschisă cu `?t=` în adresă, primul mesaj spune deja unde se uită ecranul.
7. **Mai multe cereri într-un mesaj**: „trimite o echipă la barul 6, și o echipă care să aprovizioneze la blocul sanitar 5, și spune-mi cine se ocupă de lumini la scena Beach, Please” se împarte în două comenzi și o întrebare. Întrebarea primește răspuns pe loc, comenzile apar numerotate pe un singur ecran: „Da” le face pe toate odată, „da, fără a doua” scoate una. Dacă o parte nu se poate, QM spune care și de ce (și după „Da”), iar celelalte se fac. Cu cheie Anthropic merge la fel: frazele confirmării sunt mereu cele ale aplicației, nu ce spune modelul (care ar putea spune „gata” înainte de „Da”), iar o propunere a unei camere din același mesaj intră ca ultimul punct al listei. O singură comandă (cu o întrebare sau cu o cameră) se face pe loc și se spune în același răspuns.
8. **Camere simulate**: orice întrebare despre mulțime („unde se adună oamenii la blocul sanitar 6”, „cât de aglomerat e”, „e coadă la poarta 2”) primește răspunsul unei camere simulate: „Accesez camera C-14, unghiul 197 de grade…”, cu tiparul (adunare concentrică, coadă, trecere blocată, șuvoi, liber), o estimare cu marjă, tendința și dacă e peste prag, apoi o singură propunere pe care o confirmi cu „Da” sau o respingi cu „Nu”. Nu există nicio imagine: se vede doar un desen schematic și conul camerei pe hartă. Fiecare răspuns poartă eticheta „cameră simulată”. Când estimarea e lângă zero, QM spune „nimeni” sau „aproape nimeni” (niciodată „aproximativ 0” sau un interval care ar începe sub 2). QM nu caută, nu urmărește și nu descrie persoane; refuză și oferă numărul de oameni. Marcajele camerelor se pornesc din bula QM (bifa „Camere”), sunt oprite la început, și apar la fel pe harta plată și pe cea 3D (acolo ca stâlpi mici cu un con, desenate în două apeluri pentru toate camerele). Conul camerei despre care vorbește QM se vede pe ambele hărți cât timp răspunsul e pe ecran, cu eticheta „cameră simulată” și numărul camerei, și dispare la următorul răspuns care nu e despre o cameră. Momentele aglomerate se văd doar cu ceasul demo mutat: de exemplu joi 9 iulie la 17:30 coada de la intrarea de nord-vest e peste prag și QM propune stewarzi; la ora implicită zona e goală și camera spune „nimeni” sau nu propune nimic.
9. **Vocea**: tot răspunsul se citește, propoziție cu propoziție, și refuzurile, întrebările înapoi și confirmările. Orele, codurile (de exemplu ACR-0042) și abrevierile se scriu ca să sune natural. O întrebare nouă sau „Mut” oprește vocea pe loc. Dacă vocea ElevenLabs nu răspunde, vocea browserului citește tot, iar în fereastra QM apare o avertizare clară. **Vocea în engleză**: ElevenLabs, vocea „Daniel” (voce masculină britanică), modelul `eleven_multilingual_v2`; în română rămâne vocea „Andrei” cu modelul rapid. Vocea de rezervă a browserului este tot în engleză cât timp QM răspunde în engleză. **Cum se citesc valorile cu voce tare**: textul de pe ecran rămâne cum e, dar ce se rostește se scrie în cuvinte, ca să nu sune ca un cititor de cifre. De exemplu „0,50 L” se aude „zero point five liters”, „17:30” se aude „five thirty P M”, „57%” se aude „fifty-seven percent”, „880.000 lei” se aude „eight hundred eighty thousand lei”, „Bar 6” se aude „Bar six”, „ACR-0042” se aude „A C R forty-two”, iar „30 noiembrie 2026” se aude „November thirtieth, twenty twenty-six”. Simbolurile (±, ~, →, ×) se rostesc ca „about”, „to”, „times”. Nu rămâne nicio cifră necitită în ce se rostește.
10. **Jurnal**: fiecare schimb se păstrează (ultimele 500, cele mai vechi se șterg): moment, rolul sau funcția (niciodată adresa de e-mail), întrebarea, răspunsul, uneltele, rezultatul (răspuns, acțiune, refuz cu motiv, fără date) și limba. Un răspuns care conține date personale (o dată de naștere, un contract de muncă, o plată, un telefon, un e-mail) poartă marcajul „date personale”, pe pagină și în CSV, lângă cine a întrebat. Pagina `/consola/qm` (organizator și proprietar) le listează, filtrează „Fără răspuns” (filtrul e acum o pereche de file) și descarcă CSV; vorbește și engleză; spune că întrebările se păstrează. „Pornește de la zero” îl golește.
11. **Creierul** (`/consola/creierul`, organizator și proprietar): o căutare în tot ce știe aplicația, legat (oameni, posturi, locuri, firme, contracte, facturi, bugete, documente, cazuri, stoc, transporturi, acte), cu fiecare câmp din catalogul lui QM, numit ca în catalog, în română sau în engleză după limba aleasă (nu mai apare nicio cheie brută), și un export zip pentru Obsidian: o notă pe entitate, cu legături `[[…]]`, marcaj demo; salariile și datele personale ale oamenilor (nașterea, contractul de muncă, telefonul, e-mailul) apar doar în sesiunea și în exportul proprietarului, nu în ale organizatorului. QM folosește același index ca să știe cui să trimită fiecare comandă (lumini la lumini, curățenie la curățenie) și îl numește pe șef.
12. **Dosarele și orice câmp al oricărei înregistrări**: QM răspunde la întrebări despre fiecare câmp pe care îl ține aplicația, pentru fiecare fel de înregistrare: persoană (data nașterii, data angajării, contractul de muncă și data semnării, tipul, baza de plată, telefon, e-mail, șef direct), post, departament (câți angajați, fondul de salarii), echipă, direcție, firmă, contract comercial (număr, data semnării, cine a semnat pentru organizator și pentru firmă), factură, buget, linie de salarizare, document juridic, caz de suport, produs din stoc, transport. Exemple: „Când s-a născut Paula de la blocul sanitar 3?”, „Ce contract are Nelu Scânteieru și când a fost semnat?”, „Cine a semnat contractul cu firma Sanitar Demo Șase și la ce dată?”, „Numărul contractului cu Curat Demo Cinci”, „Când a fost angajat X?”, „Cine sunt oamenii de la blocul sanitar 3 și ce contracte au?”, „Câți angajați are departamentul Toalete și care e fondul de salarii?”, „Ce contracte expiră luna asta?”. Pentru contractele unei firme (sau ale tuturor) QM citește primele două și spune cifrele: „Citesc primele 2; celelalte 4 nu le citesc” și ce poți cere pentru restul (numărul sau obiectul unuia, sau doar cele semnate, nesemnate sau care expiră luna asta); firma se numește o singură dată în față, nu la fiecare contract. Limita (2) e o constantă din cod, `CONTRACTS_READ_OUT`, iar propoziția folosește aceeași constantă. Un om se găsește după nume, după o parte din nume, după post sau după loc; „omul de la blocul sanitar 3” (fără nume) înseamnă oamenii de acolo. Răspunsul pentru un loc are o singură numărătoare („3 persoane la Bloc sanitar 3 (1 de tură acum)”, aceeași cifră de tură pe care o dă „cine e de tură la…”), spune **o singură dată** ce au toți în comun (contractul comercial al firmei și data semnării, ca să nu se repete pentru fiecare) și apoi doar ce diferă: data nașterii a fiecăruia. Cel mult patru nume pe răspuns; dacă sunt mai mulți, QM spune câți sunt și cere locul, departamentul sau un nume. Dacă se potrivesc mai mulți, QM întreabă care dintre ei, iar răspunsul tău ("cea de la blocul sanitar 3") îl alege. Întrebările care continuă („și când a fost angajată?”, „și cine l-a semnat?”) merg pe omul sau contractul de mai înainte. Cine lucrează printr-o firmă primește contractul comercial al firmei. Datele se spun ca date, numerele contractelor pe grupe, banii în cuvinte, telefoanele cifră cu cifră. CNP, adresă de acasă, sănătate, familie: QM spune că aplicația nu le ține.
13. **Ce vede fiecare rol din dosare** (aceeași regulă ca pe pagini, înregistrare cu înregistrare): Proprietarul și Organizatorul văd tot. Un șef de departament sau un director vede oamenii din partea lui, fără data nașterii și fără plată, și conturile departamentului lui; Financiar vede toate contractele, facturile și bugetele. Un post de teren nu primește nimic din datele altui om (nici telefon, nici contract, nici naștere, nici plată). Ce nu e voie, QM spune cine poate vedea și nu caută ocolișuri.

**Cine** Proprietarul, Organizatorul, un post (în partea lui). Clientul, artistul și echipa primesc 403.

**Real/model/demo** Cifrele sunt simulate, camerele sunt simulate, oamenii sunt demo. Nimic nu iese din aplicație (niciun SMS, apel sau e-mail real).

**Unde** Bula „QM” din `/control`; rute `/api/qm/ask`, `/api/qm/voce`, `/api/qm/asculta`, `/api/qm/cameras`; pagini `/consola/qm`, `/consola/creierul`.

**Limite** Cel mult 30 de ture pe sesiune (60 pentru Proprietar, ca să încapă repetițiile dinainte de prezentare) și 30 pe adresă IP, la 10 minute. Fiecare sesiune are contorul ei: parola și fiecare cod au sesiuni separate, deci două persoane nu își mănâncă una alteia limita. QM nu cheamă modelul cât timp datele sunt blocate de o altă operație, și cu comutatorul „Fără model” sau „Fără vocea ElevenLabs” (2.6) răspunde din reguli sau cu vocea browserului. Ce nu face: nu trimite nimic în afara aplicației, nu urmărește persoane, nu are imagini. Mersul oamenilor se vede pe ambele hărți: cine e trimis, mutat, rechemat sau redirecționat pleacă de la post (locul lui rămâne arătat ca gol, un cerc punctat), merge pe aceleași alei, în același ritm ca pe harta 3D (aceeași fereastră de timp, aceeași ordine mai rapidă pentru problemele cele mai grave), și ajunge în inelul destinației. Pe harta plată are o linie subțire pe traseu și o etichetă mică (numele, sau numărul de oameni, destinația și secundele rămase); mai multe echipe odată au etichete separate. Poziția se calculează din ora serverului (ceasul browserului plus decalajul cursorului de timp: 1x, 10x, 60x, pauză și mutarea cursorului o mișcă la fel ca pe 3D), nu dintr-un ceas propriu. Cu „mai puțină mișcare” bifat în sistem, marcajul nu alunecă: stă pe loc și sare în 5 pași egali de timp de la plecare la sosire, iar eticheta se actualizează de două ori pe secundă. Microfonul și vocea nu au fost încercate de un om în această rundă.

### 9.6 Siguranță: evacuare și praguri de densitate

**Ce face** Calculează un plan de evacuare pentru o zonă și, doar cu două confirmări, o pornește (sau doar exersează); arată densitatea pe sector.

**Cum funcționează**
1. Butonul "Siguranță" din `/control` deschide panoul: "Mod Evacuare" cu zona, motivul (Exercițiu, Incendiu sau fum, Furtună puternică, Amenințare de securitate, Aglomerație periculoasă, Alt motiv) și "Arată planul".
2. Planul: câți oameni, minute estimate, porțile care se deschid, traseele (lungime estimată, minute de mers, câți pe minut lasă poarta), echipele care se mută (crowd management ghidează fluxul, securitate deschide și ține ieșirile) și cei mai apropiați oameni liberi. Oamenii vin din simulare sau din Live.
3. **Începe**: primul pas cere "Confirm evacuarea" (sau "Confirm exercițiul"); jetonul de confirmare e valabil 2 minute, doar pentru sesiunea aceea, o singură dată. Abia atunci se scriu decizia, anunțul, cererile către oameni, starea și jurnalul.
4. **Încheie**: tot cu doi pași; oamenii trimiși se întorc, cererile se opresc, anunțul se retrage.
5. Un exercițiu se poate rula accelerat, pentru demo, iar fiecare ecran spune "exercițiu".
6. "Densitate pe sector": persoane pe m² din suprafața estimată a sectorului, cu pragurile de pornire atenție 1,8, acțiune 1,9 și oprire intrări 2,05 persoane pe m² (valori de demo; limita absolută la 4); le poți muta în limite, iar fiecare schimbare intră în jurnal.

**Cine** Proprietarul, Organizatorul, șeful "Securitate și pază", șeful "Crowd management" și directorul direcției de siguranță. Alt post, niciodată.

**Real/model/demo** Model: oamenii, suprafețele (estimate, harta nu e la scară), pragurile (de demo; textul spune că cele reale sunt ale responsabilului de siguranță). Real: confirmările, jurnalul.

**Limite** Planul și procedurile din panou sunt texte de demo, "de înlocuit cu procedura evenimentului".

### 9.7 Anunțuri către participanți

**Ce face** Organizatorul scrie un anunț care apare pe paginile participanților.

**Cum** Panoul "Anunț către participanți": titlu, text, ținta (tot festivalul, o zonă sau o scenă), "Cât de important", "Cât timp ține" (15, 30 sau 60 de minute). Apare ca banner pe "Biletul meu" și pe programul public, plus în lista "Anunțuri". Se vede cine l-a trimis și în câte sesiuni a fost arătat. Un anunț țintit pe o zonă îl vede doar cine are locația pornită și e în zonă.

**Cine** Organizatorul, Proprietarul sau QM la cererea lor vorbită (după confirmare).

**Real/model/demo** Real (decizie înregistrată). Nu pleacă nicăieri în afara aplicației.

### 9.8 Brief de tură

**Ce face** Un rezumat al ultimelor 2 ore, a ce e deschis, a ce urmează și a cine intră de tură.

**Cum** `/control/brief` se deschide cu textul făcut din șabloane ("rezumat local"). "Scrie cu Claude" (ruta `/api/brief`) trimite aceleași fapte modelului; textul se păstrează doar dacă fiecare număr din el e din fapte. Se poate tipări.

**Cine** Organizatorul, Proprietarul, posturile (în partea lor).

**Limite** Cel mult 6 pe sesiune pe oră, 600 de jetoane, 20 de secunde.

### 9.9 Locația participantului (cu acord)

**Ce face** Un participant poate da două acorduri separate: "locație" și "oferte". Cu locația pornită își vede poziția, locuri de coadă și prieteni.

**Cum funcționează**
1. `/bilet/<cod>/locatie`: pornești acordul de locație (fiecare acord se poate retrage imediat; retragerea locației retrage și ofertele). Răspunsul în vigoare la fiecare acord e marcat cu o bifă. Pagina vorbește acum și engleză: toate cuvintele ei vin din dicționar.
2. Aplicația **nu citește locul real al telefonului**. Poziția ta e **simulată** de aplicație: ești într-o celulă aleasă după unde se așteaptă oamenii cu locația pornită; un comutator de demo "am ieșit pe poartă" te mută în afara perimetrului.
3. Prieteni: primești un cod de 6 caractere; adaugi codul unui prieten; îl vezi doar dacă și el te-a adăugat și are locația pornită. Trei prieteni simulați (DEMOAN, DEMOTU, DEMOIR; doi cu locația pornită).
4. Organizatorul vede **doar celule** cu cel puțin 20 de oameni; nimeni nu e arătat, nici nume, nici cod (un tip special împiedică la compilare să se adauge un câmp care numește o persoană).
5. Perimetrul: festivalul, campingul, cele două parcări, stația de autocare și drop-off. Nimic în afară.

**Cine** Doar cumpărătorul biletului (și Proprietarul). Organizatorul nu poate deschide pagina unui participant.

**Real/model/demo** Model (pozițiile; 35% până la 55% din public are locația pornită, după oră). Real: acordurile (în jurnal, sub codul participantului, nu sub adresă). Texte de consimțământ "de demo, neverificat juridic".

**Limite** Nu există GPS real. Cu evenimentele Live, pingurile de locație ar veni de la "aplicația participant" (producător), dar aici nu există o astfel de aplicație.

### 9.10 Pagini de detaliu din consolă

- **Ce arde azi** (`/consola/semnale`): "Pe scurt" (un rezumat al zilei; cu Claude, dacă există cheie, rescris, dar fără numere noi), "Azi, în cifre" (Bilete vândute, Întrebări primite, Oferte acceptate, Clipuri citite, numărate din jurnalul de azi) și lista de "Semnale" (de la Juridic, Suport, Clipuri, Recomandări, Anti-fraudă, Logistică, Lansare), cu gravitate, termen și link "Rezolvă în ...". Real: numărate pe loc; nimic nu se stochează. Doar Organizator și Proprietar.
- **Registrul deciziilor** (`/consola/decizii`): "Cine a propus, cine a hotărât și ce s-a înlocuit. O decizie nu se șterge și nu se modifică." "Propune o decizie" (ce, unde, pe ce bază, opțiuni), "Hotărăște" (hotărâtorul trebuie să fie deasupra propunătorului sau numit de procedura vie; nu poți aproba propria propunere), "Înlocuiește" (vechea rămâne, o nouă o înlocuiește). Real.
- **Pagina unui post** (`/consola/post/<id>`): titlu, titular (demo), "Raportare și escaladare", "Decizii", "Lanțul de comandă", "Subordonați direcți". Doar Organizator și Proprietar.
- **Pagina unui punct de lucru** (`/consola/punct/<id>`): "Redenumește și mută" (nume, poziția pe hartă); schimbarea trece în jurnal. Formularul e acum strâns sub un rând pe care îl deschizi, iar o secțiune fără nimic în ea nu se mai desenează: un singur rând le numește pe cele goale. Doar Organizator și Proprietar.
- **Jurnal de incident** (`/consola/jurnal`, `/consola/jurnal/<cheie>`, `/consola/jurnal/<cheie>/csv`): "Cine a văzut, cine a decis, cine a fost trimis, ce a răspuns fiecare și când s-a închis", pentru fiecare problemă și evacuare ale zilei curente; descărcabil (exportul CSV e un buton). Lista arată ziua fiecărui incident, iar pagina unui incident are sus drumul înapoi spre listă. Cifrele din simulare sunt marcate "simulat". Real (jurnalul), model (cifrele).
- **Incident al artistului** (`/consola/incident/<id>`): vezi 19.2.

---

## 10. Ingestia de date live ("Surse de date")

**Ce face** O ușă prin care sisteme reale (porți, terminale de plată, o aplicație) trimit evenimente către Event Control. Fără ea, Event Control rămâne pe simulare.

**Cum funcționează**
1. Un producător trimite `POST /api/ingest/events` cu antetul `X-Scena-Producer` (numele lui) și `Authorization: Bearer <cheie>`. Serverul compară SHA-256 al cheii cu cel din `SCENA_INGEST_KEYS`, în timp constant. Fără chei configurate, ruta răspunde 503.
2. Producătorii cunoscuți: `demo-emitter` (emițătorul demo), `porti`, `cashless`, `aplicatie`, `teren` și `ticketing` (platforma de bilete, neconectată în demo). Fiecare poate trimite doar tipurile lui.
3. Zece tipuri de eveniment: șase de teren (`gate_scan`, `payment`, `stock_move`, `location_ping`, `staff_checkin`, `staff_gate`) și patru de la platforma de bilete (`order_placed`, `ticket_issued`, `ticket_updated`, `order_refunded`). O versiune de schemă (`v`) alta decât 1 e refuzată cu motivul `unsupported_version`, iar fiecare răspuns poartă antetul `X-Scena-Schema: 1`. Schema e strictă: un câmp care nu e în listă (un e-mail, un nume, un telefon) face refuzul evenimentului. Oamenii nu apar: o brățară sau un acord e un hash opac de 32 până la 64 de caractere hex; o locație e o celulă sau o zonă, nu o coordonată.
4. Un lot are cel mult 500 de evenimente și 256 KB. Un eveniment are două momente: `ts` al producătorului (păstrat ca instant în UTC) și `received_at`, ora Scenei la ușă, citită o dată pe server și niciodată din cerere sau din ceasul demo. `ts` se judecă față de `received_at`: cu peste 10 minute în viitor e refuzat (`ts_future`), cu peste 24 de ore în trecut la fel (`ts_past`), limitele incluse. Ordinea sosirii nu contează: numărătoarea e pe minutul din `ts`. Ceasul simulării, comutatorul „Ceasul simulării oprit” și cursorul de timp nu mută ora primirii. Ziua de festival se taie la 06:00 ora Bucureștiului (vară și iarnă). Același `id` trimis a doua oară nu schimbă nimic. Fiecare eveniment e judecat separat: cele bune intră, cele rele sunt listate cu indexul și motivul.
5. `GET /api/ingest/health` spune dacă depozitul de evenimente se poate atinge și când a sosit ultima dată un eveniment. `GET /api/ingest/reference` dă identificatorii pe care îi poate folosi un producător (porți, baruri, standuri cu produse, celule, posturi).
6. Evenimentele de teren se păstrează ca agregate pe minut (Supabase, `supabase/scena_events.sql`; în dezvoltare, în memorie). Event Control, Venituri și Raportul le citesc când alegi "Live". Evenimentele de bilete nu intră în aceste cifre: ele alimentează o oglindă a comenzilor și biletelor (colecțiile `platform` și `platformJournal`, jurnal doar de adăugat, cu id-ul evenimentului drept cheie de idempotență). Niciun ecran nu citește încă oglinda; poarta, Frontrow și restul citesc tot magazinul stand-in.
7. `/consola/surse` ("Surse de date") arată starea, producătorii înregistrați (inclusiv "Platforma de bilete") și cât de proaspete sunt datele, "Cum trimiți evenimente", motivele de respingere și schema fiecărui tip, cele zece. Rândul producătorului `ticketing` arată "niciodată" la ultimul eveniment: contoarele de acolo vin din magazia de evenimente de teren, nu din oglindă.

**Emițătorul demo** (`/api/regie/emitator`, apelat din `/regie`, panoul "Emițător de evenimente"): cu "start", "stop", "tick", "status". Fiecare tick transformă simularea în evenimente individuale (scanări la porți, plăți, mișcări de stoc, pinguri de locație doar pentru cei cu acord, pontaje) și le trimite prin aceeași rută reală. Nu există cronometre pe server: pagina `/regie` cheamă tick-ul la ritmul ei cât timp e deschisă. Un tick trimite cel mult 2000 de evenimente; evenimentele identice se îmbină cu "greutate" (`n`), pe care o poate trimite numai emițătorul demo. La fiecare tick, comenzile și biletele făcute în magazinul stand-in în ultimele 23 de ore, pe care oglinda nu le are încă, pleacă și ele prin aceeași rută, ca `demo-emitter` (nu intră în contorul "trimise"). Magazinul stand-in nu rambursează și nu transferă, deci nu trimite `order_refunded`; un bilet citit la poartă pleacă ca `ticket_updated` cu `checked_in`. Se poate face același lucru pentru evenimentele de teren din linia de comandă cu `tools/emit-events.mjs`.

**Cine** Proprietarul și Organizatorul (pagina și emițătorul); producătorii (ruta).

**Real/model/demo** Ruta și schema sunt reale. Evenimentele din demo sunt inventate de aplicație (model); doar un sistem real conectat le face reale. Evenimentele de bilete din demo vin de la magazinul stand-in (`source: demo-emitter`); producătorul `ticketing` nu este conectat la nicio platformă. Contractul complet, pentru un inginer de partea lor, este în `docs/CONTRACT-INTEGRARE.md`.

**Unde** `/consola/surse`, `/api/ingest/events`, `/api/ingest/health`, `/api/ingest/reference`, `/api/regie/emitator`.

**Limite** Ecranele Live citesc încă ora reală ca UTC drept „ora de perete” (2 sau 3 ore în urma Bucureștiului fără decalajul ceasului demo); evenimentele în sine sunt păstrate cu instantul exact. Pagina „Integrare” spune asta la „Ce nu este conectat”. Baza de date Supabase trebuie să ruleze din nou `supabase/scena_events.sql` înaintea aplicației, ca ziua să se taie la 06:00 ora Bucureștiului și în trigger. Limitele de rată sunt per instanță, nu per deployment. Dacă emițătorul nu e pornit și nu vine nimic, "Live" arată "fără date".

---

## 11. Logistică, stoc, firme, contracte, facturi, salarizare, bugete

### 11.1 Logistică

**Ce face** Programul pe zile și scene (cel de test), transporturile, furnizorii și sarcinile din contracte; mută un concert după ce vezi ce atinge.

**Cum funcționează**
1. `/consola/logistica` ("Logistică"): "Concerte", "Transporturi", "Sarcini deschise", "Furnizori"; "Programul" cu fiecare act la scena lui; "Transporturi și furnizori"; "Magazinul biletelor de o zi".
2. **Mută**: alegi un interval nou; o previzualizare spune ce atinge (transporturi, sarcini deschise, bilete de o zi, fani, materiale de campanie). Aplicarea mută concertul, mută transporturile și sarcinile legate și anunță fanii care au bilet doar pentru ziua aceea ("Mutarea spune ce s-a mutat și când, nu spune nimic despre bani").
3. **Sarcinile** apar din regulile de termen confirmate din documentele "Contract..." (Juridic): "cu N zile înainte" se numără înapoi din startul evenimentului, "în termen de N zile" înainte din data documentului. Se bifează "Făcută" sau "Redeschide".

**Cine** Organizatorul, Proprietarul.

**Real/model/demo** Real: previzualizarea, mutarea, anunțurile, sarcinile. Demo: programul ("Program de test": trei zile inventate, patru scene, nume de acte inventate), furnizorii, transporturile (șase), cumpărătorii (cinci), contractul de furnizor.

**Unde** `/consola/logistica`.

**Limite** Există **două programe** în aplicație și acum fiecare pagină spune care e: programul real din presă (ediția 2026, 8 până la 12 iulie 2026) este în Event Control, ca reluare ("program reluat, ediția 2026"), iar acesta, inventat, e programul demo al ediției 2027 (cea din magazin), pe care îl arată `/program`, `/artist/<act>`, "Biletul meu" și pagina Logistică. Fiecare act de aici poartă marca "Act demo, inventat", iar niciun act inventat nu are numele unui artist real. Nu sunt legate între ele.

### 11.2 Stoc la baruri și standuri

**Ce face** Nivelul pe fiecare produs, ce se termină primul și cereri de reaprovizionare.

**Cum**
1. `/consola/stoc` ("Stoc la baruri și standuri"): alegi un loc și vezi nivelul pe produse (capacitate, prag la o cincime din capacitate, ritm pe oră, minute rămase; când ar ajunge pentru 999 de minute sau mai mult, scrie "peste 16 h" în loc de minute).
2. "Cere reaprovizionare" (postul care aprovizionează barurile sau standurile) scrie o propunere în registrul deciziilor; **o aprobă un post deasupra**, niciodată același om. Aprobarea scrie o livrare care ajunge după 30 de minute.
3. Poți nota o "pierdere" sau o "corecție" (o ladă spartă, o numărătoare diferită).

**Real/model/demo** Model: nivelurile (din mulțimea din jurul locului și programul zilei; textul spune "simulate"). Real: cererile, aprobările, livrările.

**Cine** Organizatorul și Proprietarul (cererea și aprobarea le fac în numele postului pe care îl numește regula; nu aceeași persoană la cerere și la aprobare).

**Unde** `/consola/stoc`.

### 11.3 Firme, contracte, facturi

**Ce face** Cele 15 firme contractoare inventate, contractele lor și facturile.

**Cum**
1. `/consola/firme` ("Firme contractoare"): firma, tipul (pază, curățenie, catering, tehnic, medical, transport), codul fiscal (`DEMO-0001` și așa mai departe), cine o administrează, oamenii ei din structură.
2. `/consola/contracte`: contracte de tip "prestări" (organizatorul plătește) sau "concesiune" (organizatorul încasează), cu număr (`CTR-2026-033`), valoare, perioadă, stare (ciornă, semnat, în derulare, încheiat) și data semnării. Numărul duce la **pagina contractului** `/consola/contracte/<id>` (de exemplu `ctr-033`): numărul, firma, obiectul, valoarea, perioada, termenele, responsabilul, **data semnării și cine a semnat pentru organizator și pentru firmă** (nume și funcție; semnatarul organizatorului e un om din organigramă: șeful departamentului, iar pentru un contract de peste 700.000 de lei directorul direcției; al firmei e persoana ei de contact), plus facturile contractului. O ciornă are număr și nu are dată de semnare. Data semnării e un număr de demo, calculat din contract (cu câteva săptămâni înainte de începutul lui, niciodată după ziua de referință), nu un câmp scris în stocare. Butonul de pe rândul contractului mută starea cu un pas (doar șeful departamentului care îl are sau Financiar) și poartă numele pasului: "Marchează semnat", "Pune în derulare", "Încheie". **"Încheie" întreabă întâi**: dialogul "Închei contractul <număr>?" spune că acel contract trece în „Încheiat” și nu mai poate fi pus înapoi în derulare, cu "Renunț" și "Încheie contractul". Pagina contractului își ia acum toate cuvintele din dicționar, deci se citește și în engleză, cu termenele numite în engleză.
3. `/consola/facturi`: facturi cu stări emisă, aprobată, plătită; "restantă" nu se scrie, se calculează pentru o factură neplătită după scadență. **Două aprobări**: întâi șeful departamentului contractului, apoi Financiar (și numai după prima). Apoi "Plătește" (doar Financiar). În demo nu se mișcă bani: se scrie o înregistrare și o decizie.
4. Facturile restante și bugetele depășite apar în Event Control, fila "Financiar", cu gravitate din cât de veche e cea mai veche.
5. Antetul paginilor de conturi (firme, contracte, facturi, bugete, stoc, salarizare) stă pe un rând, cu explicația strânsă sub un rând pe care îl deschizi, și nu mai iese din lățimea unui telefon. Toate aceste pagini vorbesc și engleză.
6. Ceasul conturilor e același ca al Event Control (ziua demo), mutat pe calendarul datelor: ziua de referință e 26.11.2026.

**Cine** Paginile sunt ale Organizatorului și ale Proprietarului. Aprobările și plata le dă Organizatorul (sau Proprietarul) **în numele postului pe care îl numește regula**: șeful departamentului contractului la primul pas, trezorierul-șef sau directorul financiar la al doilea; decizia se scrie în registru sub numele acelui post. Un post de teren sau un șef de alt departament nu deschide aceste pagini (cade la poartă); contractele și conturile unui departament le vede un șef doar prin QM sau prin casa departamentului.

**Real/model/demo** Demo: firmele, codurile, sumele, contractele, numerele și datele de semnare, facturile. Real: aprobările, plățile notate.

**Unde** `/consola/firme`, `/consola/contracte`, `/consola/contracte/<id>`, `/consola/facturi`. Pagina contractului o deschid Organizatorul, Proprietarul, Financiar și șeful departamentului căruia îi aparține contractul; pentru oricine altcineva dă 404.

**Limite** Șase din cele 15 firme nu au oameni legați în structură (după raportul din 27.11; nu am verificat numărul în cod acum).

### 11.4 Bugete

`/consola/bugete` ("Bugete pe departament"): alocat, angajat (contractele care nu sunt ciornă), plătit (facturile plătite), rămas. Sume demo; calculele sunt reale. Doar Organizatorul și Proprietarul.

### 11.5 Salarizare

**Ce face** O **ciornă** de calcul pentru zilele festivalului.

**Cum** `/consola/salarizare`: pentru fiecare post, ore pe tură (8 ore pe tura A, B sau C, 9 pe "birou") × tarif orar demo pe nivel × supliment de 25% pentru tura de noapte (C); totaluri pe departament și pe firma angajatoare. "Descarcă" dă un CSV cu `;` și virgulă zecimală, cu primele linii care spun că e "ciornă de demo, nu este stat de plată".

**Cine** Organizatorul, Proprietarul. Același tarif apare și în dosarul persoanei (5.3), la „Baza de plată”: nu există o a doua sursă pentru plată.

**Real/model/demo** Model: tarifele ("nu e o scară de salarizare, nu e sfat juridic sau contabil"). Demo: oamenii.

**Unde** `/consola/salarizare`, `/consola/salarizare/export`.

---

## 12. Juridic

**Ce face** Citește documente (regulamente, contracte) și scoate **reguli** cu sursa lor; găsește contradicții între documente; arată câți oameni atinge o schimbare.

**Cum funcționează**
1. `/consola/juridic` ("Juridic"). Cifre: reguli în așteptare, confirmate, contradicții, documente.
2. "Încarcă document": nume, text, set ("inventat" sau "real"). Un extractor propune reguli (cu Claude dacă există cheie, altfel cu tipare fixe: "maxim 4 bilete", ore, taxe, rate...). O propunere se păstrează doar dacă propoziția-sursă e într-adevăr în text. Regulile noi așteaptă confirmarea.
3. "Reguli în așteptare": "Confirmă" sau "Respinge" (respinsa dispare din magazie, jurnalul păstrează urma).
4. "Contradicții": două reguli confirmate, valabile în același timp, cu valori diferite pe aceeași cheie (de exemplu două termene de rambursare). Regulamentele noilor organizatori (set "lansare") se arată în Lansare, nu aici.
5. "Reguli confirmate": tabelul cu cheia, valoarea, sursa, cine a confirmat. O regulă se poate schimba: întâi o previzualizare (câte bilete și comenzi atinge), apoi aplicarea; valoarea veche rămâne vizibilă și decizia intră în registrul deciziilor.
6. Regulile confirmate sunt singura sursă pentru răspunsurile din Suport, pentru limita de bilete din Anti-fraudă și pentru ofertele de cazare.

**Cine** Organizatorul, Proprietarul.

**Real/model/demo** Real: extragerea, contradicțiile, previzualizarea. Demo: cele trei documente de pornire (regulamentul festivalului, regulamentul campaniei, contractul unui furnizor de sunet) sunt scrise pentru demo; jurnalul pune actorul "jurist:demo".

**Unde** `/consola/juridic`.

**Limite** Extractorul de tipare cunoaște doar câteva teme (check-in, personalizare, vârstă, rate, rambursare, taxe, brățări, limită de bilete). Fără cheie nu înțelege o frază fără aceste cuvinte.

---

## 13. Suport și asistentul de bilete

**Ce face** Cumpărătorul întreabă ceva despre bilet; aplicația răspunde din bilet și din regulile confirmate sau trimite cazul la un om.

**Cum funcționează**
1. În "Biletul meu", "Întreabă ceva despre bilet": întrebări rapide sau textul tău (cel mult 500 de caractere). "Trimite întrebarea".
2. O **intenție** se alege din 13: check-in (termen), taxa de check-in, personalizare, rambursare, bilet pierdut, upgrade, rate, brățară (sold), eveniment anulat, transfer, vârstă, "n-am primit răspuns", altceva. O alege Claude (dacă există cheie, maximum 100 de jetoane) sau o listă de cuvinte-cheie; prima potrivire contează.
3. Răspunsul se **calculează** din bilet, din comandă, din planul de rate, din brățara de demo și din regulile confirmate. Clasificatorul alege doar intenția; scriitorul poate doar să **rescrie** (cel mult 600 de jetoane); niciunul nu pune o valoare.
4. Dacă regula lipsește (rambursare, vârstă), dacă două reguli se contrazic sau dacă intenția e a unui om (transfer, eveniment anulat, nu s-a răspuns), cazul se **escaladează**: apare în Suport, deschis, cu faptele lui. Aceeași întrebare pe același bilet nu face două cazuri.
5. `/consola/suport` ("Suport"): cazurile deschise (întrebarea, intenția, motivul escaladării, faptele), "Închide cazul", numărul de întrebări pe intenție azi și "N fani anunțați" pentru anunțurile de program.
6. Bilet pierdut: răspunsul spune că se descarcă din nou din pagină ("Descărcare simulată").

**Cine** Cumpărătorul întreabă; Organizatorul și Proprietarul văd și închid cazurile.

**Real/model/demo** Real: răspunsurile și escaladările. Demo: brățara (un singur serial `DEMO-0001`, cu șase tranzacții inventate), bilete, documente.

**Unde** "Biletul meu" (`/bilet/<cod>`), `/consola/suport`.

**Limite** Nu am găsit în cod o limită de întrebări pe sesiune pentru asistentul de bilet (spre deosebire de QM, brief și Jackpot). Cu cheie, fiecare întrebare poate face până la două cereri către Claude.

---

## 14. Recomandări (oferte pentru fani)

**Ce face** Nu recomandă produse: completează planul fanului. Un fan cu bilet poate lipsi de drum, somn, intrare rapidă sau upgrade.

**Cum**
1. `/consola/recomandari` ("Recomandări"): "Prioritățile săptămânii" (activ sau nu și o pondere pe fiecare gol), "Oferte arătate, acceptate, refuzate" (numărate din jurnal; pe telefon, un număr care e zero nu se mai afișează), "Stoc care nu se vinde" (cu câți fani încă ar avea golul). Pagina vorbește și engleză.
2. Pe "Biletul meu", "Îți lipsește": până la 3 oferte, fiecare cu motivul scris din date (de exemplu orașul și numărul de prieteni din comandă). Fiecare se acceptă sau se refuză; una refuzată nu mai e arătată aceluiași fan. Acceptarea pune produsul într-un coș nou.
3. Un fan cu scor de risc de 60 sau mai mult n-are oferte deloc. Golul "cazare" e blocat cât timp regula de vârstă are două valori contradictorii în Juridic.
4. Cu Claude, motivul se rescrie, dar textul se păstrează doar dacă nu adaugă numere noi.

**Cine** Fanul (pe bilet); Organizatorul și Proprietarul (consola).

**Real/model/demo** Real: potrivirea, numărătoarea, regula. Demo: autocarele, fast lane și creditul sunt **exemple**, cu stoc și preț inventate și marcate așa (organizatorii nu le vând astăzi). Cazarea arată produse reale din catalog.

**Unde** `/consola/recomandari`, "Biletul meu".

**Limite** Fiecare afișare a paginii biletului cheamă scriitorul pentru fiecare ofertă, adică până la 3 cereri Claude per afișare în română; nu am văzut în cod un cache sau o limită.

---

## 15. Studio (scanarea artistului, consimțământ, model)

**Ce face** Un artist își dă acordul și trimite trei imagini; organizatorul aprobă; apare un "model de demo" gata de folosit la clipuri.

**Cum funcționează**
1. Artistul deschide `/artist/<act>` și citește textul de consimțământ (versiunea `studio-demo-2026-11-26`, "text de demo, neverificat juridic"). Apasă acordul; se păstrează scopul, textul exact, versiunea și data. O versiune mai veche a textului e refuzată.
2. Trimite **trei imagini** (din fișiere sau "din cameră"). **Imaginile rămân în browser**: se trimit doar numele, mărimea și o amprentă (hash) a fiecăreia.
3. Organizatorul, la `/consola/studio` ("Studio pentru artiști"), în "Scanări de aprobat", apasă "Aprobă scanarea" sau "Respinge" (respingerea cere motiv, pe care artistul îl vede).
4. La aprobare apare un model (un identificator și un nume) și un "antrenament" **simulat**: o scurtă pauză de 6 secunde, apoi 45 de secunde de antrenare, apoi modelul e gata. Nimic nu se antrenează cu adevărat și nu se folosește nicio față.
5. Artistul poate **retrage acordul** oricând: modelul se retrage, clipurile neaprobate și cele doar programate se opresc, un clip aprobat nu mai poate fi programat, linkurile urmărite ale clipurilor ies din numărătoare. Înregistrările rămân.
6. Un clip poate fi cerut doar pentru un model gata și un acord în vigoare.

**Cine** Artistul (doar al lui), Organizatorul (aprobă scanări și citește tot), echipa de conținut (vede doar numele artistului, nu fișierele). Proprietarul poate face tot fluxul.

**Real/model/demo** Model: antrenamentul și clipul-machetă ("machetă de demo · conținut generat cu AI", desenate din text și forme abstracte). Real: acordul, aprobările, retragerea, jurnalul, deciziile. Demo: artiștii.

**Unde** `/consola/studio`, `/artist/<act>`.

**Limite** Nu există motor propriu (se alege doar `simulatedEngine`; `ownEngine` e un loc gol care ar da eroare, nu o prefăcătorie). Pe un cont de artist nu există la pornire niciun model gata: trebuie parcurs fluxul sau scenariul "De la scanare la clip aprobat". Camera la scanare nu a fost încercată de un om (raportul din 27.11).

### 15.1 Cererea de clip, aprobarea, programarea

1. În Studio, "Artiști cu model gata": alegi artistul, piesa, formatul (TikTok sau Instagram), stilul (UGC, live, versuri, minimal) și textul (cel mult 200 de caractere); "Fă ciorna" face o **ciornă**.
2. "Trimite la aprobare": ciorna devine o sarcină pentru șeful Social Media (șeful departamentului 74, "Social și creatori"; cei care fac clipuri sunt posturile echipei "Creatori" din același departament).
3. Șeful aprobă sau respinge; respingerea cere motiv și se întoarce creatorului ca mesaj în firul clipului. Fiecare decizie e în registrul deciziilor, cu creatorul ca propunător și cu acordul pe care se sprijină.
4. "Programează publicarea (simulat)": scrie o înregistrare și o linie de jurnal (cel mult 30 de zile înainte). **Nu se atinge niciun cont**, nu pleacă nicio cerere din aplicație. Starea "Programat (simulat)" și "Publicat (simulat)".
5. Un clip aprobat se poate lega de o campanie ca "material oficial".

**Cine** Creatorii (fac), șeful Social Media (aprobă, programează), Organizatorul (citește), Proprietarul (toate, ca postul "birou").

---

## 16. Jackpot și montaj (clip real în browser)

### 16.1 Jackpot UGC (idei de clipuri)

**Ce face** Dintr-o piesă și un brief scurt, 3 până la 6 variante de clip vertical (9 până la 20 de secunde) în stil UGC.

**Cum funcționează**
1. `/consola/studio/jackpot`: "Brief pentru o piesă": artistul (doar numele), titlul piesei, mood, numărul de variante, o frază despre piesă (fără versuri, cel mult 200 de caractere), platforma (TikTok sau Instagram), limba descrierilor (română sau engleză), tonul (POV, Reacție, Trend, Povestea piesei, Behind the scenes, Fan edit). "Nu cerem și nu păstrăm versuri sau audio."
2. "Generează variantele": `POST /api/jackpot/generate`. Cu Claude, o cerere cu toate variantele (și una a doua dacă primul răspuns n-a fost valid), în cel mult 12 secunde (plus 4 pe fiecare variantă peste 3). Fără cheie, la eroare sau la depășirea timpului, **generatorul local** dă același număr de variante, marcate "variantă locală".
3. Fiecare variantă: un "hook" (primele 2 secunde, 60 de caractere), 3 până la 6 "secvențe" cu text pe ecran, descriere, 3 până la 8 hashtaguri, durata și stilul vizual (Pulsații, Benzi, Rețea, Orbite, Hârtie). Textele trec o verificare: fără link, fără @mențiune, fără cuvinte interzise (politică, sănătate, arme, droguri), numele artistului scris exact.
4. Poți "Edita" o variantă (zonele roșii sunt acoperite de aplicația de social media; textul rămâne în cadrul verde) și "Trimite" una sau toate la aprobare. Unele se pot "Corecta întâi" dacă nu trec verificarea.
5. Clipul se desenează în browser (canvas), **fără sunet, fără fotografii și fără chipul artistului**; sunetul oficial se atașează la publicare, în TikTok sau Instagram.

**Cine** Echipa de conținut și Proprietarul. Organizatorul **nu** poate genera (403).

**Real/model/demo** Real: verificările și fluxul. Model: ideile (Claude sau generator local). Clipurile sunt machete.

**Unde** `/consola/studio/jackpot`, `/consola/studio/jackpot/clip/<id>` (un clip de montaj trimis).

**Limite** Cel mult 6 cereri de generare pe sesiune la 10 minute; cererea are cel mult 4000 de octeți.

### 16.2 Montaj (clipul video făcut în browser)

**Ce face** Alegi o piesă (sau sunetul de demo) și imagini; browserul găsește ritmul, taie pe bătăi, pune textul și face un fișier video.

**Cum funcționează**
1. `/consola/studio/jackpot/montaj` ("Montaj Jackpot"): "Titlul piesei", fișier audio (MP3 sau WAV) sau "Sunet de demo", imagini sau clipuri scurte sau cele șase imagini abstracte de demo, un șablon (Reacție, Înainte și după, Versul zilei), rânduri de text.
2. Browserul decodează piesa, calculează ritmul (BPM între 70 și 180, cu un grad de încredere), găsește cea mai energică secțiune și bătăile și face un **plan** (ce imagine la ce bătaie, ce text când); clipul are 15 până la 30 de secunde (țintă 22), 30 de cadre pe secundă, raport 9:16. Mai multe variante, fiecare cu alt șablon sau altă secțiune; două variante nu sunt niciodată același plan.
3. Textul: "Propune textul" cere Claude (sau generatorul local, fără model) rânduri; **fiecare cuvânt** dintr-un rând trebuie să fie dintre titlu, artist, rândurile tale sau o listă scurtă de cuvinte neutre. Claude nu scrie niciodată versurile unei piese.
4. Fișierul se face în browser: cu **WebCodecs** (MP4, H.264 sau VP9 plus AAC sau Opus, mai repede decât timp real) sau cu **MediaRecorder** (WebM, în timp real); dacă browserul nu poate nici una, se arată doar o previzualizare animată și o spune.
5. "Descarcă ciorna": ciorna e doar a ta, pe dispozitiv. "Trimite" trimite la aprobare **doar faptele clipului** (șablon, sămânță, secțiune, durate, text, planșa cu numele imaginilor), niciodată fișierul, piesa sau imaginile (limite din cod: fișier de cel mult 200 MB, 90 de cadre-secvență, 24 de materiale, 8 texte).
6. Fișierul unui clip se poate descărca din aplicație doar după ce un om l-a aprobat. Pe alt dispozitiv se vede "planșa", nu videoul.

**Cine** Echipa de conținut, Proprietarul; șeful Social Media citește. Artistul vede, doar citire, montajele aprobate despre piesa lui.

**Real/model/demo** Real: analiza ritmului, planul, fișierul video făcut în browser. Demo: sunetul (120 BPM, făcut din calcule în proiect) și cele șase imagini ("ale nimănui").

**Unde** `/consola/studio/jackpot/montaj`.

**Limite**
- **Fișierul video trăiește doar în browserul celui care l-a făcut.** Dacă schimbi dispozitivul sau golești datele site-ului, planșa rămâne, videoul nu.
- Pe un browser fără WebCodecs și MediaRecorder nu iese fișier.
- Textul clipului nu face versuri.

---

## 17. Clipuri și campanii

### 17.1 Campania de clipuri (Top 10)

**Ce face** O campanie în care fanii postează clipuri cu hashtag-uri; aplicația citește vizualizările, clasează și propune premii.

**Cum funcționează**
1. `/campanii/<id>` (campania de pornire "Beach, Please! 2027 · Clipuri"), în ordinea de pe ecran: butonul "Participă" (pe telefon rămâne fixat în josul ecranului), "Premii" (acum înaintea regulilor), "Regulile, pe scurt", "Top 10 după views" (rânduri pe două linii) și "Materialul de la organizator" (trei linkuri de exemplu). Butonul care ținea locul unei funcții ce nu există a fost scos. Pagina campaniei, înscrierea și pagina participantului vorbesc și engleză.
2. `/campanii/<id>/inscriere`: Pasul 1 înscrie-te (e-mail, nume, an de naștere, acord cu regula de etichetare; vârsta minimă din regulile campaniei); primești un **cod personal** care urmărește biletele aduse de tine și **nu dă reducere**. Pasul 2 conectezi un cont (YouTube, TikTok sau Instagram) și, la YouTube, pui codul în descrierea unui clip ca să fie verificat. Pasul 3 înregistrezi un clip după link.
3. Citirea vizualizărilor: "Citește acum" în consolă sau ruta `/api/cron/clipuri` (o cheamă un planificator extern cu `CRON_SECRET`; aplicația nu are cronometru propriu). Fiecare citire adaugă o instantanee; instantaneele nu se șterg.
4. Un clip e **eligibil** dacă are hashtag-ul cerut, e în fereastra campaniei, pe o platformă permisă, pe un cont verificat și peste minimul de vizualizări (5000 în campania de pornire). Un salt suspect (vizualizările s-au triplat și au crescut cu cel puțin 3000, iar aprecierile și comentariile cu sub 0,2% din ce s-a câștigat) pune clipul pe "de verificat". Un om îl lasă ("clear") sau îl scoate ("remove"). În consolă, butonul "Scoate" întreabă întâi: dialogul "Scoți clipul din clasament?" spune că acel clip iese definitiv din clasament și că nu se poate anula, cu "Renunț" și "Scoate clipul".
5. Clasamentul are Top 10 și toți participanții; premiile pe locuri: 1 backstage cu artistul, 2 backstage, 3 brățări VIP, 4 upgrade, 5 și 6 fast lane, 7 și 8 credit, 9 și 10 merch (șapte premii, exemple). Un fan cu scor de risc de 60 sau mai mult nu primește loc și premiu până nu îl scoate un om.
6. `/campanii/<id>/participant/<fanId>`: locul, vizualizările eligibile, codul, biletele aduse, conturile, clipurile și motivul pentru care un clip nu contează (motivele se citesc acum și în engleză); sub "Clipuri oficiale, cu linkul tău" fanul poate cere "Ia-mi linkul" (vezi 18).
7. `/consola/clipuri` ("Clipuri"): creezi o campanie, schimbi regulile, "Citește acum", vezi participanții și lista de verificat. În consolă scrie acum "Vizualizări" în loc de "Views" (de exemplu "Vizualizări simulate pentru demo"); pagina publică a campaniei a rămas cu "views".

**Cine** Fanul (Client) vede campania și pagina lui; Organizatorul și Proprietarul administrează.

**Real/model/demo**
- Real: regulile, eligibilitatea, clasamentul, verificarea de cont (la YouTube, **doar** cu `YOUTUBE_API_KEY`, prin YouTube Data API).
- Model: **vizualizările TikTok și Instagram sunt inventate** pentru conturi inventate; la YouTube sunt simulate dacă nu există cheie. Pe pagină apare "Views simulate pentru demo".
- Demo: 14 participanți inventați, adrese `example.test`, trei citiri (20, 23 și 26 noiembrie 2026) cu o creștere falsă intenționată.

**Unde** `/campanii/<id>`, `/campanii/<id>/inscriere`, `/campanii/<id>/participant/<fanId>`, `/consola/clipuri`, `/api/cron/clipuri`.

**Limite** Fără `CRON_SECRET` ruta de citire programată răspunde 503. Un participant nou intră cu un e-mail scris de el, nu e legat automat de un bilet.

---

## 18. Bucla (linkuri urmărite, pâlnie, recompense)

**Ce face** Numără drumul de la un clip aprobat la o comandă, cu un link urmărit pe fiecare clip.

**Cum funcționează**
1. Când un om aprobă un clip, primește un **link urmărit** `/c/<cod>` (10 caractere, fără litere confundabile). Un participant poate cere propriul link pentru un clip legat de o campanie la care s-a înscris.
2. Cine deschide `/c/<cod>` e trimis la magazin. Deschiderea se numără **o dată pe sesiune de browser, pe clip, pe oră** (sesiunea e un id aleatoriu într-un cookie al aplicației). Cel mult 120 de deschideri noi pe clip pe oră; cel mult 1000 de deschideri păstrate în total (peste, nu se mai numără și pagina o spune).
3. Prima dată când se pune ceva în coș după deschidere, coșul primește atribuirea; comanda o păstrează cât clipul încă "contează" (aprobat, neoprit, acordul artistului în vigoare). Un cod greșit, un clip neaprobat sau retras duce la magazin fără să numere.
4. `/consola/bucla` ("Bucla"): pâlnia pas cu pas (posesori de bilet, înscriși, clipuri făcute și aprobate, deschideri, coșuri, comenzi) și "pe clip", "pe piesă", "pe artist", "pe campanie", plus **clasamentul fanilor după comenzi aduse**. Primii 3 sunt **propuși** pentru un avantaj de demo ("acces prioritar"); **un om hotărăște** (șeful Social Media, Organizatorul sau Proprietarul), cu nume și motiv, iar decizia păstrează cifrele fanului la acel moment. Nimic nu se acordă singur.
5. "Creează linkurile lipsă" dă un link fiecărui clip aprobat care nu are (o singură dată, fără duplicate).
6. Fiecare tabel se descarcă; fiecare rând spune de unde vine cifra.
7. Comutatorul "istoric de demo" adaugă un bloc **separat**, cu cifre scrise în cod, marcat "seed demo (nu sunt urmărite)", niciodată adunat cu cel numărat.

**Cine** Organizatorul, Proprietarul și posturile departamentului "Social și creatori". Fanul își vede propriile cifre pe pagina lui de participant.

**Real/model/demo**
- **Real:** deschiderile, coșurile și comenzile numărate de aplicație prin linkuri, pe sesiuni.
- **Demo:** istoricul din spatele comutatorului.
- Posesorii de bilet vin din bilete de test; deci totalul tabloului e real ca numărătoare, dar pe date inventate.

**Unde** `/consola/bucla`, `/c/<cod>`, export `/consola/export/bucla/<tabel>`.

**Limite** Sesiunile sunt cookie-uri; același om cu alt browser e o altă sesiune. Tabloul numără ce se întâmplă în aplicație, nu ce se întâmplă pe TikTok sau Instagram.

---

## 18b. Frontrow (misiuni pentru fani, cu puncte)

**Pe scurt, în limbaj simplu:** un om are **un singur cont**. Cine a cumpărat un bilet intră în Frontrow direct cu contul lui de client, fără alt cod; punctele lui și biletul lui sunt acum legate. Cine a intrat la început doar cu nume și cod își poate lega punctele de cont, fără să piardă nimic. Organizatorul vede, la fiecare fan, dacă are bilet sau nu, și poate hotărî ca un premiu să fie doar pentru cei cu bilet (punctul 17).

**Ce face** Fanii primesc de la artiști misiuni (un TikTok pe o piesă, un prieten adus), trimit linkul postării lor, un om de la label aprobă, iar fanul primește puncte. Punctele se schimbă pe premii. Separat, în feed, fanul deschide postări de pe rețele și primește puncte când răspunde la ele. Aplicația nu postează nimic pe rețele reale și nu citește nimic de pe ele.

**Cum funcționează**
1. **Intrarea.** Pe `/frontrow/intra` fanul scrie un nume (2 până la 40 de caractere) și primește un **cod de o singură folosire**, de 16 caractere în patru grupe (de exemplu `ABCD-EFGH-JKLM-NPQR`, fără 0, 1, I, O). Codul se vede o dată; aplicația ține doar amprenta lui, deci nu se poate recupera: cine îl pierde intră din nou ca fan nou. Cu codul fanul se întoarce. Maximum **5 coduri greșite în 10 minute** pe browser și **30 pe minut** pentru toată aplicația; după aceea intrarea se oprește un timp. Sesiunea fanului ține 12 ore. Numele nu sunt unice și nu se caută. **Cine e deja conectat ca cumpărător nu are nevoie de cod**: pagina de intrare îl trimite la `/frontrow` (vezi punctul 17).
2. **Misiunile** (`/frontrow/misiuni`, pot fi citite și fără intrare). Fiecare are titlu, piesă, termen, puncte de bază și un tip: **creare** (faci un conținut; ai trei căi, dar doar "Conținut propriu" merge acum, "Cu AI" și "Clipuri tăiate automat" apar ca mai târziu și nu pot fi alese), și **invitație** (aduci un prieten). Tipul **interacțiune** a fost scos pe 1 decembrie (hotărârea lui Lucas: interacțiunea ușoară stă doar în feed): nu mai poate fi creat sau propus, iar misiunile vechi de acest tip apar ca "Scoasă". Punctele de bază sunt un număr întreg de la 1 la 1000, iar titlul are 3 până la 80 de caractere.
3. **Dovada.** Fanul lipește linkul postării lui (http sau https, cel mult 500 de caractere, orice site; TikTok, Instagram și YouTube sunt recunoscute). Aplicația **nu deschide și nu verifică linkul**: omul de la label îl deschide. O singură dovadă pe misiune și pe fan; una respinsă eliberează locul. Butonul "Trimite dovada" e singurul buton plin al paginii unei misiuni; pe telefon rămâne fixat în josul ecranului, deasupra barei de file. În listă, misiunile sunt rânduri, cu punctele în dreapta.
4. **Aprobarea** (consolă, "Coada"). Organizatorul vede postările în ordinea sosirii și apasă aprobă sau respinge. Respingerea cere un motiv de 3 până la 280 de caractere, pe care fanul îl citește. Aprobarea scrie în jurnal **punctele de bază ale misiunii, o singură dată** (a doua apăsare nu mai adaugă nimic). La **interacțiune** punctele de bază sunt **0**: misiunea e marcată "De confirmat cu regulile rețelei" și nu dă puncte automate.
5. **Vizualizările sunt un MODEL.** La aprobare, postarea primește un număr de vizualizări inventat de o formulă (o mărime între 2.000 și 18.000, la care ajunge treptat; crește cu orele de la aprobare, niciodată în jos). Pe ecran scrie "(model)". Fiecare **1.000 de vizualizări dau 10 puncte, cel mult 200 pe postare**. Butonul "Actualizează vizualizările (model)" aduce numărul la ora de acum și scrie diferența în jurnal; apăsat de două ori la rând nu adaugă nimic.
6. **Jurnalul de puncte.** Un registru în care se doar adaugă: aprobare de postare, vizualizări, răspuns la o postare din feed, bonus, invitație, premiu cerut (cu minus) și o ajustare. Soldul e suma liniilor, iar aceeași întâmplare (aceeași cauză și aceeași referință) nu poate fi plătită de două ori. Fanul vede de unde vine fiecare punct, pe ultimele 20 de linii. Liniile vechi de apreciere și comentariu rămân în istoric, nu se șterg și nu se rescriu.
7. **Feedul** (`/frontrow/feed`). Un șir de **linkuri** spre postări de pe TikTok, Instagram și YouTube: postările artiștilor, adăugate de organizator din consolă, și postările aprobate ale fanilor de la misiuni. Nu e o rețea a noastră: nimic nu se copiază și nu se încarcă de pe rețele, cardul arată numele, rețeaua și textul ținut de noi, iar butonul deschide postarea într-o filă nouă. Se derulează pe verticală, câte un card, iar **pagina feedului este exact cât ecranul**: cadrul în care derulezi ia tot ce rămâne între antet și bara de file, un card încape întreg în el și nimic nu se derulează în interiorul unui card. Sus sunt filtrul pe artist ("Toți artiștii" și fiecare artist), contorul zilei (de forma "Azi 0/10 · 0 p") și un buton care deschide "Despre feed"; pe card scrie a câta postare e ("Postarea 1 din 6") și, jos, "Trage în sus pentru următoarea postare." Un card are **un singur buton principal**, după ce mai e de făcut pe el: să intri, să legi contul rețelei ("Leagă contul"), să deschizi postarea ("Deschide pe YouTube", de exemplu) sau să confirmi răspunsul ("Am răspuns"); celelalte butoane ale cardului sunt secundare. **5 puncte când răspunzi la postare**, o singură dată pe postare, cel mult **10 postări punctate pe zi** (50 de puncte), pe ziua calendaristică din București; peste plafon gestul merge și dă 0. Pe card scrie "5 puncte când răspunzi la postare. Dă și like și repost, îl ajută pe artist." și "Verificăm doar răspunsul." (hotărârea lui Andru din 1 decembrie: regula spusă cinstit). Aprecierea, comentariul și salvarea din aplicație au fost scoase. Consola primește doar linkuri `https` de pe `tiktok.com`, `instagram.com`, `youtube.com` sau `youtu.be`; restul sunt refuzate.
7b. **"Leagă contul"** (în "Panoul meu"). Fanul leagă separat un cont de TikTok, Instagram sau YouTube, scriind numele contului. Fără contul rețelei respective, răspunsul la o postare e refuzat cu "Leagă mai întâi un cont de pe rețeaua postării". **Model:** legătura e simulată și scrie asta pe ecran ("legătură simulată în demo: niciun cont real nu e legat, nicio cifră reală nu e citită"). După ce deschide postarea, fanul apasă "Am răspuns", iar verificarea e și ea simulată ("verificare simulată în demo").
8. **Nivelurile.** Se calculează din punctele câștigate în total (nu din sold, deci cheltuitul nu coboară nivelul): **Fan** de la 0, **Superfan** de la **1.000**, **Crew** de la **5.000**. Panoul fanului arată câte puncte mai lipsesc până la următorul.
9. **Clasamentul** (`/frontrow/clasament`). Pe fiecare artist, "Săptămâna asta" și "Tot timpul", primii 20 și locul fanului chiar dacă e mai jos. Contează doar punctele câștigate pentru acel artist (postări, vizualizări, reacții la postările lui); invitațiile, bonusul și cheltuielile nu urcă un loc. La egalitate câștigă fanul mai vechi.
10. **Bonusul de săptămână.** Organizatorul îl acordă, o dată pe artist și pe săptămână (săptămână ISO, ora din București): **500, 300 și 150 de puncte** pentru locurile 1, 2 și 3. Apăsat din nou nu adaugă nimic; o săptămână în viitor sau fără clasament e refuzată.
11. **Shop-ul** (`/frontrow/shop`). Patru premii de demo: **Tricou Frontrow, 100 de puncte** (8 pe stoc, se dă pe loc), **Bilet la festival, 800** (3 pe stoc, doar de la Superfan, cerere), **Meet and greet, 500** (2 pe stoc, doar de la Superfan, cerere), **Acces backstage, 600** (2 pe stoc, cerere). Biletul, meet and greet-ul și backstage-ul aprobate dau fanului o **acreditare de demo în Scena** (vezi punctul 16); merch-ul nu. La o **cerere** punctele sunt **blocate**: rămân în sold, dar nu se pot cheltui a doua oară; un om de la label aprobă (punctele ies atunci din sold) sau refuză cu motiv (punctele și locul de pe stoc se eliberează). Un fan are cel mult o cerere în așteptare pe premiu. Ecranul spune de ce nu poți cere: stoc, nivel, cerere în așteptare, puncte puține sau, la un premiu pe care organizatorul l-a făcut „doar pentru posesori de bilet”, lipsa biletului (punctul 17). Prețurile, stocul și nivelurile nu s-au schimbat. Nota de demo de sus s-a scurtat la două rânduri simple: "Demo: nu se emite niciun bilet sau acces real. Ce se aprobă apare pe panoul tău ca acreditare de demo."
12. **Invitația.** Fiecare fan are un link personal `/frontrow/r/<cod>` (7 caractere). În "Panoul meu", sub "Linkul tău de invitație", butonul **"Copiază linkul"** îl pune în clipboard; butonul devine "Copiat" și o linie spune "Linkul a fost copiat." pentru câteva secunde. Dacă browserul refuză copierea, linkul e selectat pe ecran și linia spune "Nu am putut copia. Linkul e selectat: copiază-l manual." Nu se trimite nimic nicăieri. Prietenul care intră prin el ca fan nou rămâne legat de cine l-a invitat (doar primul link contează; până intră prietenul, linkul se ține o săptămână într-un cookie). Când prima lui postare e aprobată, cel care l-a invitat primește **150 de puncte, o singură dată pe prieten**. Nu te poți invita singur.
13. **Artistul** (`/artist/<act>/misiuni`). Vede doar actul lui: misiunile, postările aprobate cu vizualizările (model) și poate **propune o misiune**, pe care organizatorul o deschide sau o refuză. Postările în așteptare sau respinse rămân la organizator.
14. **Consola organizatorului** (`/consola/frontrow`), patru vederi: **Coada** (postări de aprobat și propuneri ale artiștilor), **Misiuni** (creează și închide), **Rezultate** (pe misiune: postări, aprobate, de aprobat, respinse, vizualizări model; apoi, sub "Pe fiecare artist", **un singur card pentru fiecare artist**, cu răspunsurile din feed la postările lui (postări în feed, răspunsuri cu verificare simulată, puncte) și cu "Bonus de clasament" pentru cele două săptămâni care se pot acorda, cea de acum și cea dinainte, fiecare cu primii trei și butonul ei; înainte erau carduri separate care repetau numele artistului; la urmă, exportul) și **Premii** (cererile de decis, stocul, ultimele decizii).
15. **Exportul CSV.** Din "Rezultate", două fișiere: `/consola/export/frontrow/pe-misiune` și `/consola/export/frontrow/pe-artist`. Pe misiune: artist, tip, stare, termen, postări, aprobate, de aprobat, respinse, vizualizări, puncte date și cei mai activi trei fani. Pe artist: aceleași sume pe toate misiunile lui și bonusul acordat. În ambele fișiere există o coloană **„Au bilet”**: pentru aceiași trei fani de pe rând, doar „da” sau „nu” (niciodată e-mailul). `;` între câmpuri, UTF-8 cu BOM (diacriticele se deschid bine în Excel), orice text care începe cu `=`, `+`, `-` sau `@` primește un apostrof în față, ca numele unui fan să nu poată rula ca formulă. Antetul coloanei de vizualizări spune "MODEL", iar fiecare rând spune că datele sunt de demo.

16. **Acreditarea de demo a premiului** (legătura cu Scena). Când organizatorul apasă "Aprobă" la un bilet, un meet and greet sau un acces backstage, aplicația face în Scena o insignă de demo pentru fan (zonele și valabilitatea: vezi 6.1, punctul 6). Pe `/frontrow/eu`, la cererea aprobată, fanul vede **codul QR și codul scris** `ACR-XXXX-XXXX-XXXX`, zonele, până când e valabilă și eticheta "Acreditare de demo din Frontrow"; se citește pe un telefon de 390 de pixeli lățime și nu are nevoie de pagina `/eu/acreditare` de staff. Fanul arată codul la `/consola/poarta`, unde primește răspunsul obișnuit, "Permis" sau "Refuzat", după zonă. Organizatorul poate **retrage** insigna din `/consola/acreditari` (butonul "Retrage" de pe rândul marcat "Frontrow · demo"): poarta o refuză de atunci, iar panoul fanului spune "Retrasă" și "Organizatorul a retras această acreditare". Punctele nu se întorc la retragere. Dacă o aprobare mai veche nu are insignă (aprobată înainte să existe legătura), panoul spune "Acreditarea de demo nu a fost emisă pentru această cerere".

17. **Un om, un cont** (legătura dintre Frontrow și contul de client).
    - **Cumpărătorul intră fără cod.** Cine e conectat ca cumpărător deschide `/frontrow` și face **un singur pas**: alege numele care se vede în feed și în clasament (completat cu numele de pe comandă, dacă există; e-mailul nu apare niciodată). Profilul se face legat de contul lui, **fără cod de intrare**. La următoarele vizite `/frontrow` îl duce direct în panou. Legarea e unu la unu și se poate repeta fără efect: un profil are un singur cont, un cont are un singur profil.
    - **Fanul de modă veche** (nume și cod, fără bilet) merge ca înainte. Dacă în același browser cumpără un bilet sau intră ca client, aplicația îi **oferă o singură dată** „Leagă punctele de contul tău” (apare pe `/frontrow` și pe cardul din pagina clientului; „Nu acum” oprește oferta). Poate lega și cu codul vechi, scris pe `/frontrow`. **Legarea nu mută și nu pierde nimic**: jurnalul de puncte, postările, premiile, invitația și acreditările rămân pe același profil, care doar capătă legătura cu contul.
    - **Dacă amândouă părțile au deja un profil cu puncte**: aplicația **refuză** și spune de ce. Punctele a două profiluri **nu se unesc** (ar fi o mutare de puncte pe care nimeni n-a cerut-o) și **nu se șterg**: fiecare rămâne la profilul lui. Contul rămâne pe profilul lui; profilul vechi se deschide în continuare cu codul lui, într-o fereastră separată. Panoul contului spune acest lucru când browserul a intrat și ca fan vechi. Un profil deja legat de alt cont este refuzat la fel, cu mesaj clar.
    - **Panoul fanului** (`/frontrow/eu`) are blocul **„Contul tău”**: profilul e legat de contul de client (e-mail mascat, de forma `a***@example.test`) și biletele contului, ca legături spre „Biletul meu”. Un fan fără cont vede cum își leagă punctele.
    - **Consola** (`/consola/frontrow`): la fiecare fan, în Coadă, Rezultate și Premii, scrie **„Are bilet”** sau **„Fără bilet”**. Se calculează din comenzile reale din magazin ale contului legat; fanul nu îl poate scrie. Fiecare fan fără cont legat e „Fără bilet”. Eticheta e și în cele două CSV (coloana „Au bilet”).
    - **Premiu doar pentru posesori de bilet.** În „Premii”, fiecare premiu are un comutator, **oprit implicit** (așa că demo-ul de până acum nu se schimbă). Pornit, un fan fără bilet vede pe premiu „Doar cu bilet” și motivul pentru care nu îl poate cere; cererile deja făcute rămân.
    - **Ieșirea.** Fanul care a intrat cu cod iese ca înainte. Un cumpărător care apasă „Înapoi la contul de client” **nu e deconectat din magazin** și își găsește profilul la următoarea vizită. O sesiune de personal, de artist sau de organizator nu devine niciodată fan (aceeași respingere ca înainte).
    - **Confidențialitate.** E-mailul nu apare în feed, în clasament, pe pagina artistului sau în CSV; cu legătura se păstrează doar perechea profil și cont, separat de fan. Codul de intrare se păstrează tot doar ca amprentă, cu aceeași blocare după încercări greșite.
    - **Pornește de la zero** aduce legăturile la început: rămân două, cu cumpărătorii inventați ai magazinului (Corina D. cu Ioana Vasilescu și Sasha P. cu Matei Drăgan, amândoi cu bilet; ceilalți fani sunt „Fără bilet”).

**Cine**
- **Fanul**: sesiune de tip Client, după ce a intrat cu nume și cod sau ca cumpărător cu profil. Fără intrare poți citi misiunile, feedul, clasamentul și shop-ul, dar nu poți trimite, reacționa sau cere premii. Proprietarul poate intra și el ca fan, ca să încerce.
- **Organizatorul și Proprietarul**: consola `/consola/frontrow` și exportul. Alt rol primește 403 sau e trimis înapoi, fără niciun octet din fișier.
- **Artistul**: doar actul lui.
- Un fan vede doar propriile postări în așteptare; ceilalți le văd abia după aprobare, în feed.

**Real/model/demo**
- **Real:** logica punctelor, jurnalul, aprobările, stocul, coada, cifrele din CSV (numărate din ce s-a făcut în aplicație).
- **Model:** vizualizările și punctele care vin din ele.
- **Demo:** doi artiști inventați (Sera Voinic, Matei Zorilă), cinci fani inventați, patru misiuni (una propusă de artist), cele patru premii, patru postări inventate ale artiștilor, câteva conturi legate și răspunsuri în feed (linkurile au nume ca `.demo` și `DEMO...`; nu a verificat nimeni că nu există conturi reale cu aceste nume) și un fan cu 1.200 de puncte de pornire, toate marcate demo. Termenele misiunilor se numără de la prima pornire. "Pornește de la zero" aduce Frontrow la acest început, șterge fanii intrați între timp și insignele de demo făcute de premii, iar lista de dinainte de resetare le numără.

**Unde** `/frontrow`, `/frontrow/intra`, `/frontrow/misiuni`, `/frontrow/misiuni/<id>`, `/frontrow/eu`, `/frontrow/feed`, `/frontrow/clasament`, `/frontrow/shop`, `/frontrow/r/<cod>`, `/artist/<act>/misiuni`, `/consola/frontrow`, export `/consola/export/frontrow/<tabel>`. Pe telefon, drumul prin Frontrow e bara de cinci file de jos (2.7). Drumuri spre el: o legătură pe `/start`, cardul de pe `/demo/client` și de pe „Biletul meu”, "Frontrow" în meniul consolei și ultimul pas al turului. Pagina artistului `/artist/<act>` nu mai are un card Frontrow (nu se afișa niciodată, pentru că actele cu misiuni Frontrow nu sunt în program); un act din afara programului, dar cu misiuni, e trimis de acolo la `/artist/<act>/misiuni`.

**Limite**
- **Nimic nu se postează pe rețele reale.** Fanul postează singur, în afara aplicației, și lipește linkul; aplicația nu îl citește și nu poate ști dacă postarea există.
- **Interacțiunea se face pe rețelele din afară, iar punctele vin la răspuns.** Dacă regulile TikTok și Instagram permit puncte pentru interacțiune nu a fost verificat, iar acum că feedul trimite direct pe rețele riscul e mai mare decât înainte. Nici afirmația că rețelele dau prin API doar răspunsul, nu și aprecierea sau repostul, nu a fost verificată pe documentația lor. De citit înainte de orice lansare reală.
- **Feedul pe telefon** umple acum ecranul (înainte un card ocupa cam 55% din înălțime): rămân doar antetul sus și bara de file cu banda "Demo" jos. Am văzut asta în cod și pe capturi făcute la lățime de telefon; nu am putut stabili dacă a fost încercat pe un telefon real.
- **Niciun bilet și niciun acces real.** La un premiu aprobat de tip bilet, meet and greet sau backstage apare o acreditare de demo, marcată "Frontrow · demo", pe panoul fanului și în lista de acreditări a Scenei. Poarta de demo o citește, dar nu deschide nimic în afara aplicației, nu e un bilet și nu intră în comenzi, venituri, bilete vândute, anti-fraudă sau în cifra de staff.
- **Vizualizările nu sunt măsurate.** Cifre reale s-ar putea citi doar dacă fanul și-ar lega contul prin calea oficială a rețelei; aici nu există.
- "Cu AI" și "Clipuri tăiate automat" nu sunt încă pornite.
- Un cont de fan intrat cu cod e doar un nume și un cod: nu are e-mail, nu are telefon și codul nu poate fi recuperat. Cine vrea siguranță își leagă punctele de contul de client; profilul făcut direct din cont nu are cod și se deschide doar cu contul.
- Legarea unui profil vechi se face din browserul în care s-a intrat (sau cu codul vechi). Dacă browserul nu mai are sesiunea și codul s-a pierdut, profilul vechi nu mai poate fi legat.
- Un fan poate lipi orice link, deci verificarea e a omului de la label. Plafonul zilnic, o recompensă pe prieten invitat, aprobarea umană la premii și jurnalul sunt singurele frâne împotriva conturilor false.
- Nu se trimite niciun e-mail sau SMS, nu se plătește nimic.

---

## 19. Artist, Echipă, Teren (/eu), Program

### 19.1 Pagina artistului

`/artist/<act>`: "Programul tău" (scena, orele, "Modificat: înainte era ..." sau "Concertul a fost anulat"), "Drumul tău" (transportul legat de interval), "Ce așteaptă organizatorul de la tine" (sarcini, cu fraza din contract), "Fanii tăi" (campania, materialele, vizualizări simulate, premiul "Timp cu artistul preferat" și cine îl are), cardul Studio (vezi 15) și "Montaje Jackpot despre tine" (doar citire). **Anunțul tău**: "Întârzii" (cu minute) sau "Nu mai pot ajunge" (cu motiv), plus o notă. Până răspunde organizatorul, un mesaj nou îl înlocuiește pe cel vechi; după ce echipele lucrează, mesajul nu se mai schimbă. Doar artistul actului (sau Proprietarul) poate trimite. Date inventate.

### 19.2 Incident: de la anunțul artistului la sarcinile echipelor

**Cum funcționează**
1. Anunțul apare ca semnal în "Ce arde azi" și la `/consola/incident/<id>`, cu starea "Așteaptă hotărârea ta".
2. Aplicația propune **variante cu efectul lor**: "Mută cu N minute" (sau cel mai apropiat interval liber dacă s-ar suprapune), "Mută în alt interval liber" (până la două, în alte zile), "Înlocuiește cu" alt act, "Anulează". Fiecare spune ce atinge: transporturi, sarcini, bilete de o zi, fani, materiale de campanie.
3. Organizatorul alege o variantă și ce alegeri oferă fanilor (altă zi, un beneficiu, o cerere de rambursare) și apasă "Hotărăște" (doar Organizatorul și Proprietarul). Înainte de buton, o singură propoziție spune ce se trimite: ce primesc echipele și ce pot alege fanii cu bilet de o zi (sau că nu au nimic de ales). Când există o singură cale de ieșire, ea e spusă ca atare, nu oferită ca alegere.
4. Se întâmplă, într-o singură mișcare: programul se schimbă (transporturile și sarcinile se mută), se scrie o decizie în registru, se fac **sarcini pentru patru echipe** (transport, tehnic, comunicare, suport; cel puțin una fiecare) și se trimite o **notificare pe fiecare bilet** al zilei respective, cu alegerea oferită.
5. Fanul alege pe "Biletul meu": "altă zi" (biletul devine valabil în ziua aleasă), "un beneficiu" (stocul scade cu unu) sau "rambursare" (deschide un caz la Suport; **nu se mișcă bani**).
6. Incidentul trece "Așteaptă hotărârea ta" → "În lucru la echipe" → "Rezolvat" când ultima sarcină e "Gata".

**Cine** Artistul (anunță), Organizatorul și Proprietarul (hotărăsc), Echipa (execută), fanul (alege).

**Real/model/demo** Real: tot fluxul, alegerile și efectele în program. Demo: actele, fanii, transporturile.

### 19.3 Echipa

`/echipa` ("Echipa"): sarcinile pe cele patru echipe (cu "N din N gata"), butoanele "Am preluat" și "Gata". Se actualizează singură. Cine: rolul Echipă, Organizatorul, Proprietarul. Programul public: `/program` ("Programul"), cu "Modificat" și "Anulat", banner de anunțuri și bara LIVE; Clientul, Organizatorul și Proprietarul îl văd.

### 19.4 Postul meu (`/eu`)

**Ce face** Pagina de telefon a unui om de pe post.

**Cum funcționează**
1. Se deschide doar dintr-un link sau cod de post. Fără sesiune de post spune "Scanează codul primit de la șeful tău".
2. File: "Acum", "Sarcini", "Mesaje", "Hartă", "Raport" (fila s-a numit "Raportează"). Când nu ți se cere nimic, fila "Acum" arată un singur bloc liniștit care o spune, iar butonul stă pe cardul turei, dedesubt. "Tura mea" (A, B, C sau birou; "de tură acum" sau nu).
3. **Sunt la post** (pontaj): trimite un eveniment `staff_checkin` prin ingestie, în numele postului, cu cheia serverului (cel mult o dată pe minut). Locul este cel al postului, nu locația telefonului.
4. **Cereri**: când cineva îți cere să mergi undeva, apare mare cu "Am primit, plec" sau "Nu pot" (cu motiv: ocupat, la un incident, în pauză, prea departe, alt motiv) și un termen de 60 de secunde. Apoi "Am ajuns".
5. **Raport** (fila de raportare): "Coadă mare", "Lipsă stoc", "Incident", "Am nevoie de ajutor" (mereu gravitate mare, anunță șeful și Event Control); gravitate 1 până la 3 și notă. Același tip la același loc în 5 minute e "+1 confirmare"; cel mult 5 rapoarte la 10 minute; un raport rămâne problemă 45 de minute.

**Cine** Postul legat de link. Un link oprit sau expirat nu mai merge.

**Real/model/demo** Real: răspunsurile, rapoartele, pontajul (se numără ca prezență). Demo: persoana.

**Unde** `/eu`, `/eu/eveniment`, `/eu/acreditare`.

**Limite** Fără pagina `/eu` deschisă, răspunsul la o cerere vine de la ceas și e marcat simulat. Din raportul din 27.11, "oamenii trimiși mergând pe hartă" nu i-a privit nimeni.

---

## 20. Regie și scenarii

**Ce face** Un ecran al regizorului: pornești un **scenariu**, iar ecranele tuturor rolurilor se mișcă odată cu el.

**Cum funcționează**
1. `/regie` ("Regie"): sus, butonul turului și, dacă un scenariu rulează sau a rulat, cardul "Rulează acum" sau "Ultimul scenariu". Dedesubt, patru secțiuni: "Scenarii" (pentru Proprietar, cu legătura "Deschide peretele" pe fiecare scenariu), "Emițător de evenimente", "Comutatoare de urgență" (vezi 2.6; doar Proprietarul le vede, ceilalți citesc că sunt ale proprietarului) și "Înainte de un scenariu nou" (Pornește de la zero).
    - **Pe ecran lat** secțiunile stau una sub alta, cu legături de salt deasupra.
    - **Pe telefon** aceleași secțiuni sunt **file** ("Scenarii", "Emițător", "Comutatoare", "De la zero"): pe ecran e una singură, iar celelalte rămân pornite în spate (emițătorul continuă să lucreze cât ești pe altă filă).
    - Lista de scenarii e compactă: fiecare scenariu e un rând cu numărul și titlul lui, iar descrierea se deschide la cerere. Nota "Cum rulează un scenariu" e și ea strânsă sub un rând. Pe telefon se văd **primele 6 din cele 19 scenarii**, iar butonul "Arată toate cele 19 scenarii" le arată pe restul ("Arată mai puține" le strânge la loc); pe ecran lat lista e întreagă.
    - Pe fiecare rând, "Pornește automat" e un buton cu fond colorat discret, iar "Pornește pas cu pas" unul și mai discret, ca lista să nu aibă un buton plin pe fiecare rând.
2. Un scenariu se pornește **automat** sau **pas cu pas**; rulează un singur scenariu odată. Fiecare pas folosește aceleași funcții ca oamenii, cu oameni inventați. Pașii automați avansează la fiecare interogare `scena_live` (2 secunde) a oricărui ecran deschis; fără ecran deschis, scenariul stă pe loc.
3. **19 scenarii**: șapte "povești" (Artistul nu mai poate ajunge, Artistul întârzie două ore, Lansare cu boți, Un clip explodează, Se schimbă o regulă, Autocarul se umple, Val de întrebări), **opt proceduri vii** din organigramă (Procedura: ... cu cinci pași: un post observă, primul responsabil propune, coordonarea e informată, hotărăște postul numit, înregistrarea se arată), apoi "Sectorul din fața scenei mari se aglomerează" (Event Control), "De la scanare la clip aprobat" (Studio), "Jackpot: de la piesă la șase clipuri aprobate" și "Evacuare parțială a sectorului scenei mari" (exercițiu accelerat, două confirmări la pornire și la oprire, nu rămâne nimic activ).
Un scenariu refuză să pornească, cu mesaj, dacă datele nu se potrivesc (de exemplu "Artistul a anunțat deja ceva... Apasă Pornește de la zero").
4. **Peretele** (`/regie/perete`): pune pe un ecran paginile fiecărui rol din scenariu (clientul ca telefon, restul ca ferestre), cu pasul, decizia și pasul următor scrise mare. Ferestrele sunt chiar paginile aplicației și se pot folosi: ce face omul în ele se socotește pas făcut. A doua dispunere "Eveniment și organizator" pune pagina publică a evenimentului lângă consolă.

**Cine** `/regie`: Organizatorul și Proprietarul (butoanele „Pornește de la zero” și „Adu înapoi” de aici sunt doar ale Proprietarului, vezi 2.5; comutatoarele de urgență și `/regie/stare`, 2.6, la fel). **Peretele: doar Proprietarul** (cu parola), pentru că deschide pagini pe care niciun rol singur nu le poate deschide împreună; Organizatorul vede un mesaj care o spune.

**Real/model/demo** Tot ce fac scenariile e sintetic, dar trece prin funcțiile reale (deci schimbă datele comune; de aceea "Pornește de la zero" între scenarii).

**Unde** `/regie`, `/regie/perete`.

**Limite** Scenariile schimbă programul și datele pentru toată lumea. Un scenariu cu artistul poate fi jucat o singură dată până la un reset.

---

## 21. Turul pentru juriu ("Prezentare în 5 minute")

**Ce face** O plimbare ghidată de **14 pași**, în ordinea celor trei părți, fără să scrie nimic în date.

**Cum funcționează**
1. Pornește din butonul "Prezentare în 5 minute" de pe `/start` (acum primul lucru de pe pagină), din `/regie` și din meniul "…" din antetul Event Control (pentru cine poate schimba ceasul).
2. Un card în colțul care nu acoperă ținta spune titlul și textul, cu "Înainte", "Înapoi", "Oprește", "Încheie", "Automat" (trece singur după **21 de secunde**, deci cam 5 minute), tastele ← → și Esc și "3 din 14".
3. Pașii: **Bilete:** Magazinul de demo (`/magazin`), Un bilet (`/demo/bilet`), Cum se leagă (`/consola/integrare`). **Organizare:** Un eveniment nou (`/consola/evenimente/nou`), Oamenii (`/consola/oameni`), Cititorul de la poartă (`/consola/poarta`), Event Control (pe tot ecranul), Întreabă QM (Event Control, cu întrebarea "Ce probleme avem?" scrisă în câmp; o trimite prezentatorul cu Enter, răspunde și fără cheie), Casa unui departament (`/consola/departament/dep-74`). **Engagement:** Montajul Jackpot, Aprobarea (`/consola/studio`), Linkul urmărit (`/consola/studio`), Tabloul Bucla, Frontrow (`/consola/frontrow`, coada de aprobare a organizatorului; dacă nicio postare sau propunere nu așteaptă, cardul spune asta).
4. Dacă un element nu e pe ecran, cardul spune "Elementul nu e pe ecran acum" și poți continua. Dacă nu există date (niciun artist cu model gata, niciun clip în aprobare, niciun clip aprobat), pasul spune ce lipsește în loc să inventeze ceva.
5. Starea turului stă în sesiunea filei (browser), nu în date.

**Cine** Proprietarul și Organizatorul văd butonul în Event Control; din cod rezultă că pașii 1 și 2 merg doar cu parola (vezi 2.2).

**Real/model/demo** Texte fixe, nu citesc cifre.

**Unde** `/start` (cu tabelul "Ce e real, ce e model și ce sunt date de demo"), `/regie`, `/control`.

**Limite** Codul are 14 pași (în ritmul automat, 14 pași de 21 de secunde fac 294 de secunde). Textele pașilor Magazin și Bilet spun acum că magazinul ține locul platformei. Pașii Montaj, Aprobare și Link urmărit nu au ce arăta pe date proaspete: cer să fi parcurs fluxul Studio (sau un scenariu) înainte, iar cardul o spune. Pasul Frontrow arată coada de demo (două postări și o propunere de artist după "Pornește de la zero") și spune "nicio postare nu așteaptă" numai dacă coada chiar e goală.

**`/start`**: întâi cardul turului, cu butonul de pornire, apoi textul "De aici începe prezentarea": trei paragrafe, tabelul real / model / demo (4 / 4 / 5 rânduri), șapte ecrane de început (Magazinul de demo, Eveniment nou în cinci pași, Cititorul de la poartă, Event Control pe tot ecranul, Montajul Jackpot, Tabloul Bucla, Frontrow), "Înapoi la începutul demo-ului" și "După autentificare" (arătat prima dată sau nu). Preferința e un cookie, nu se scrie nimic pe server. Doar Proprietar.

---

## 21b. Integrare, meniul pe grupuri, eticheta de stand-in

**Ce face** Arată fără explicații că Scena stă peste platforma de bilete care rulează deja.

**Pagina Integrare** (`/consola/integrare`, proprietar și organizator, ca `/consola/surse`; orice alt rol primește 403). Secțiuni: drumul în trei casete (platforma lor, ușa de evenimente, Scena); *Ce vine de la platforma voastră* (catalog, comenzi, bilete, rambursări, clienți și login, fiecare cu starea "Stand-in de demo" sau "Neconectat" și cu numere; la clienți și login, trecerea semnată de la platformă merge, dar o semnează doar stand-in-ul); *Ce adaugă Scena* (Event Control și QM, oameni și acreditări, decizii și jurnal, Bucla, Frontrow); *Ce ține locul platformei azi*; *Ce nu este conectat* (cinci rânduri); *Ce am trimite platformei* (outbox); *Ultimele evenimente de bilete primite*. Numerele sunt numărate din magazie, prin port (ce servește stand-in-ul) și prin oglindă (ce a intrat pe ușă, împărțit în stand-in `demo-emitter` și platformă); un lucru fără valoare arată 0 sau "nimic", niciodată o cifră făcută. Banda "Nicio platformă reală nu este conectată" devine "Primește evenimente de la o platformă" abia după un eveniment de la un producător care nu e stand-in-ul. Calculul e în `src/domain/platform/overview.ts`. Textele paginii au fost rescrise în cuvinte simple: rândurile spun "vestea „Comandă plasată”", "„Bilet emis”", "„Bilet schimbat”", "„Comandă rambursată”" în loc de numele tehnice ale evenimentelor, nu mai pomenesc webhook, OIDC sau `customer_ref`, iar adresa pentru programatori (`/api/ingest/events`) apare o singură dată, la ușa de evenimente.

**Outbox** (`outbox`): ce ar cere Scena platformei, scris odată cu decizia. Azi o singură decizie scrie: aprobarea unui bilet la festival în Frontrow (`grant_ticket`, o dată pe cerere, fără persoană). `issue_coupon` și `open_refund_case` sunt numite, dar niciun ecran nu le produce încă, iar pagina o spune. Nimic nu pleacă din Scena: nu există webhook.

**Meniul** are cinci grupuri care se pliază, nicio cale schimbată: **Acum** (Event Control, Ce arde azi, Mesaje, Jurnal incidente, Decizii; mereu deschis), **Oameni și acces** (Structura, Oameni, Acreditări, Poartă, Evenimente), **Bani** (Financiar, Venituri, Parteneri, Raport, Logistică), **Fani și conținut** (Studio, Clipuri, Bucla, Frontrow, Recomandări, Suport), **Platformă** (Integrare, Lansare, Anti-fraudă, Juridic, Creierul, Jurnal QM). Grupul paginii curente se deschide singur. Poarta a trecut din "Instrumente" în "Oameni și acces". **Pe telefon** meniul nu mai e un rând de legături: e o bară fixată jos cu patru file ("Event Control", "Ce arde azi", "Mesaje", "Mai mult"), iar "Mai mult" deschide o foaie cu aceleași cinci grupuri, uneltele și limba (vezi 2.7). Paginile `/start`, `/echipa` și `/program` păstrează meniul consolei pentru o sesiune care îl are.

**Eticheta de stand-in** pe `/magazin`, `/cos`, `/plata-simulata` și `/comanda`: "Stand-in de demo. În producție acest pas rămâne pe platforma de bilete; Scena doar îl ascultă." Banda "Demo" rămâne.

**Surse de date**: coloana "Ultimul eveniment" a producătorului `ticketing` (și a emițătorului demo) citește acum și jurnalul oglinzii, nu doar magazia de evenimente de teren.

**Limite** Oglinda e numărată, dar niciun ecran în afară de Integrare nu o citește. Aliasurile de id și ceasul nu sunt făcute. Hand-off-ul de identitate este făcut cu stand-in-ul ca emitent (2.3b); cu o platformă reală, cu `customer_ref` ca cheie de sesiune și cu OIDC, nu.

---

## 22. Raport, venituri, parteneri

### 22.1 Venituri

`/consola/venituri` ("Venituri"): cât au încasat barurile și standurile azi (sumă și număr de plăți, coș mediu), pe ore, pe loc, pe produs (unități ieșite din stoc), față de ziua dinainte la aceeași oră, plus bilete (comenzi de test) și **recomandări** ("Fiecare are cifrele din care vine. Nimic nu se aplică singur: confirmi tu, iar decizia intră în registru"; de exemplu "niciun produs nu se termină în patru ore" ca stare goală). Alimentările de brățară sunt un **model** (112% din ce încasează barurile și standurile) și nu există în Live. **Cine:** Organizatorul, Proprietarul, șeful unui departament financiar. **Real/model:** în Simulare totul e model, în Live vine din plățile primite. Export CSV.

### 22.2 Parteneri și sponsori

`/consola/parteneri` ("Parteneri și sponsori"): standurile și magazinele din teren, cu oamenii cu locația pornită în raza de 8 unități, numărați din celulele de căldură (celulele sub 20 de oameni nu se arată). `/consola/parteneri/<id>`: raportul unui partener, cu orele lui, tipărit sau exportat. **Nu e numit niciun sponsor real.** Model.

### 22.3 Raportul de după eveniment

`/consola/raport` ("Raportul de după eveniment"): prezență pe zile și ziua cea mai aglomerată, probleme (câte, rezolvate, în medie în cât timp), venituri, lecții (fiecare legată de o cifră care a depășit un prag) și un rezumat. Pagina spune: "Toate cifrele din raport sunt simulate din modelul zilei; biletele vin din comenzi de test. Nimic de aici nu e o cifră reală", iar în Live "vin din evenimentele primite". Rezumatul poate fi scris de Claude (`/api/raport`, 6 pe oră, 600 de jetoane, 20 de secunde) doar dacă fiecare cifră e din fapte; altfel rămâne "rezumat local". Aceleași roluri.

---

## 23. Ce folosește AI și cu ce cost

Modelul Claude folosit peste tot în cod: `claude-sonnet-5-5`. Vocea și transcrierea: ElevenLabs. Chei: `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY` (și, opțional, `ELEVENLABS_VOICE_ID` pentru româna, `ELEVENLABS_VOICE_ID_EN` pentru engleza).

**Un singur loc pentru model:** toate apelurile către Claude trec acum prin același constructor (`src/lib/claude.ts`), care pune un timp limită, cel mult o reîncercare, numără apelurile (pagina de stare le arată), ascultă de comutatorul „Fără model” și refuză să cheme modelul cât timp datele sunt blocate de o altă operație. Când modelul nu răspunde, ecranul spune că răspunsul vine din reguli și de ce (timp depășit, serviciu aglomerat, oprit de proprietar).

**Regula comună:** Claude nu hotărăște nimic. Unde scrie text, textul se păstrează doar dacă **nu adaugă numere** care nu sunt în fapte; altfel se folosește un șablon sau un generator local. Fără cheie, fiecare loc de mai jos merge pe varianta locală.

| Unde | Pentru ce | Limite din cod | Fără cheie |
|---|---|---|---|
| QM, `/api/qm/ask` | Răspunde și cheamă unelte în Event Control | 30 de ture pe sesiune și 30 pe IP, la 10 minute; intrare cel mult 400 de caractere (istoric: ultimele 6 mesaje); cel mult 4 runde de model pe tură; 700 de jetoane pe rundă; timp 8 secunde; răspuns cel mult 60 de cuvinte; numerele verificate | motor local cu fraze fixe |
| QM voce, `/api/qm/voce` | Text în vorbire (ElevenLabs): în engleză `eleven_multilingual_v2`, vocea "Daniel"; în română `eleven_flash_v2_5`, vocea "Andrei" | cel mult 400 de caractere; 10 secunde; 30 pe sesiune la 10 minute | vocea browserului |
| QM ureche, `/api/qm/asculta` | Transcriere (ElevenLabs, `scribe_v1`, recunoaște singur româna sau engleza), doar când browserul nu recunoaște vorbirea | 20 de secunde, 1 MB; 12 secunde; 30 la 10 minute | scrii |
| Brief de tură, `/api/brief` | Scrie rezumatul turei | 6 pe sesiune pe oră (și pe IP); 600 de jetoane; 20 de secunde | șablon "rezumat local" |
| Raport, `/api/raport` | Scrie rezumatul raportului | aceleași: 6 pe oră, 600 de jetoane, 20 de secunde | șablon |
| Jackpot, `/api/jackpot/generate` | 3 până la 6 variante de clip | 6 cereri pe sesiune la 10 minute; cerere cel mult 4000 de octeți; jetoane 700 plus 380 pe variantă; 12 secunde (plus 4 pe variantă peste 3), cu un retry în același termen | generator local ("variantă locală") |
| Montaj, `/api/jackpot/captions` | Propune rândurile de text ale clipului | 500 de jetoane; 10 secunde; același contor de 6 la 10 minute; fiecare cuvânt verificat față de lista permisă | rânduri locale |
| Juridic și Lansare | Scoate reguli din documente | 16.000 de jetoane pe document; propoziția-sursă verificată | extractor de tipare |
| Suport, "Biletul meu" | Alege intenția (100 de jetoane) și rescrie răspunsul (600) | 10 întrebări pe sesiune și bilet la 10 minute (aceeași limită și pe GraphQL); apoi mesaj „Prea multe întrebări într-un timp scurt” | cuvinte-cheie și șabloane |
| Recomandări, "Îți lipsește" | Rescrie motivul unei oferte (300 de jetoane) | 20 de cereri pe sesiune la 10 minute (pe GraphQL); până la 3 oferte pe afișare, doar în română | șabloane |
| Ce arde azi | Rescrie rezumatul zilei (300 de jetoane) | rezumatul se păstrează 60 de secunde, deci încărcări repetate ale paginii nu mai cheamă modelul de fiecare dată | rezumat din numere |
| Anti-fraudă (doar GraphQL `scena_networks`) | Rescrie propoziția unei rețele (300 de jetoane) | 20 de cereri pe sesiune la 10 minute | propoziție deterministă |

**Alte servicii externe care nu sunt AI:** YouTube Data API (doar cu `YOUTUBE_API_KEY`), Supabase (date, dacă `SCENA_STORE=supabase`).

**Cost:** în cod nu există un plafon de cheltuială, doar limitele de mai sus. Raportul din 27.11 spune că aproximativ 15 apeluri reale au costat "câțiva cenți", nu a folosit GPU și niciun credit HeyGen. Același raport cere rotirea cheilor după demo (au fost lipite în chat) și o limită de cheltuială pe contul Anthropic.

**Ce se întâmplă fără chei:** aplicația merge întreagă. QM e un motor cu fraze fixe și voce de browser, textele vin din șabloane, ideile Jackpot dintr-un generator local etichetat, regulile din tipare. Pe ecrane apar etichete ("variantă locală", "rezumat local", "voce browser"), ca să se vadă ce a lucrat.

**Planul B pe laptop** (`npm run scena:plan-b`, `tools/plan-b.mjs`; mersul pe scenă și pașii în `docs/REPETITIE-SI-PLAN-B.md`): aplicația construită, pornită pe adresa `http://localhost:4410`, doar pe acest calculator, fără nicio cheie (Claude, ElevenLabs, Supabase, cheia magaziei și secretul de cron sunt goale), deci QM răspunde din reguli, vocea e a browserului și datele sunt un fișier. Datele sunt o **copie** a unui instantaneu cu nume (`seed` e cel din program, ce dă „Pornește de la zero”; altele se păstrează cu `npm run scena:plan-b -- save <nume>` și se pornesc cu `--snapshot <nume>`), puse în `.plan-b/run/` (folder ignorat de git, cu `SCENA_DATA_DIR`); `.data/store.json` nu se citește și nu se scrie niciodată, iar comanda verifică asta la oprire. Un paznic (`tools/offline-guard.mjs`) refuză orice conexiune spre alt calculator și o trece în `.plan-b/run/refused.log`. Parola e cea de la online (din `.secrets/SCENA_PASSWORD`, niciodată afișată).

---

## 24. Ce NU face aplicația

- **Nu încasează bani.** Nu există câmpuri de card și niciun furnizor de plăți. "Plătește" face o comandă. Un cupon scade din total, dar plata rămâne simulată. "Rambursare" deschide un caz pentru un om; nu se mișcă nimic.
- **Nu trimite e-mail și nu trimite SMS.** Invitațiile sunt linkuri de copiat sau QR. "Biletele ajung la ..." e doar text. Nu există nicio bibliotecă de e-mail sau SMS în aplicație.
- **Nu postează nimic pe rețele sociale.** "Programează publicarea" scrie o înregistrare. "Distribuirea" înseamnă descărcarea unui fișier și un link în aplicație.
- **Nu generează video cu GPU și nu antrenează fețe.** Modelul artistului e simulat; clipurile Studio și Jackpot sunt machete desenate din text și forme abstracte, "conținut generat cu AI". Cele trei imagini ale artistului nu se încarcă nicăieri (doar nume, mărime, amprentă).
- **Fișierele video de montaj trăiesc doar în browserul celui care le-a făcut.** Aplicația ține planul și faptele, nu videoul.
- **Nu citește locația reală a nimănui.** Pozițiile participanților sunt simulate.
- **Nu atinge platforma de bilete.** Starea "înăuntru" a biletelor e ținută numai aici.
- **Nu are conturi personale.** Rolurile vin din parolă sau din coduri QR; acțiunile apar în jurnal sub nume fixe ("organizator:demo", "jurist:demo", "proprietar").
- **Nu are cronometre pe server.** Coada de la lansare, scenariile automate, emițătorul demo și citirea clipurilor avansează doar cât timp un ecran sau un planificator extern le cheamă.
- **Nu e pregătită pentru trafic.** Starea e un singur rând; acces simultan = reluare, apoi eroare.
- **Descărcarea biletului nu face fișier** ("Descărcare simulată").
- **Un singur program real:** programul din presă (ediția 2026, 8 până la 12 iulie 2026) conduce Event Control și se arată ca reluare; programul din Logistică, `/program` și paginile de artist e inventat, marcat demo, și e în 2027, ca magazinul, care vinde bilete cu "2027" în nume. Cele două ediții nu au putut fi aduse pe aceleași date: programul real e din 2026, iar biletele reale sunt pentru 2027.
- **Orele porților, capacitățile parcărilor și ale campingului** nu sunt publicate; demoul le înlocuiește cu "oră de demo" sau le scrie "nepublicate".
- **Textele juridice** (consimțământul artistului, consimțământul de locație) sunt de demo, neverificate juridic.
- **Planul de evacuare și procedurile** din panou sunt texte de demo; textul însuși spune că procedurile reale sunt ale responsabilului de siguranță.
- **Salarizarea** e o ciornă cu tarife inventate.
- **Nu ține CNP-ul sau alt număr de identitate, adresa de acasă, date despre sănătate sau despre familie ale nimănui.** Dosarele oamenilor (5.3) au doar date de serviciu inventate; QM spune acest lucru dacă e întrebat.
- **Frontrow nu postează, nu citește și nu verifică nimic pe rețele.** Fanul postează singur și lipește un link pe care aplicația nu îl deschide; vizualizările sunt un model; premiile (bilet, meet and greet, backstage) sunt de demo, fără bilet sau acces real. Un fan are doar nume și cod, fără e-mail.
- **Atribuirea e pe sesiune de browser**, nu pe persoană; nu numără ce se întâmplă pe TikTok sau Instagram.

**Aspectul pe telefon** (barele de file, foile, butoanele fixate jos, feedul cât ecranul) l-am verificat în cod și pe capturi de ecran făcute la lățime de telefon în browser; nu am putut stabili dacă l-a încercat cineva pe un telefon real.

**Ce nu a încercat nimeni, după raportul din 27.11** (poate depășit; nu am o notă mai nouă în repo): microfonul la QM, cum sună vocea, oamenii trimiși de QM mergând pe hartă, camera la scanarea artistului, constructorul văzut ca șef de departament. README spune și că aspectul, ritmul animațiilor, mersul oamenilor, apa și greutatea 3D "nu se verifică în teste: se judecă cu ochiul". Testele automate sunt multe (cifra din raport: 1571 la acea dată), dar ele nu înlocuiesc un om care apasă.

---

## 25. Tabel rapid

R = real (calculat sau citit din pagina organizatorilor), M = model (simulat), D = date de demo (inventate). Rolurile: P = Proprietar (parola), O = Organizator, C = Client, A = Artist (al actului), E = Echipă, Post = om legat de un post.

### Pagini publice și de magazin

| Cale | Ce e, în 6 cuvinte | Roluri | R / M / D |
|---|---|---|---|
| `/` | Ghid de testare pas cu pas | P | R (texte) |
| `/parola` | Intrare cu parolă | toți | R |
| `/parola/intra` | Primește parola, dă sesiune | toți | R |
| `/start` | Pagina de început pentru juriu | P | R |
| `/intra/<jeton>` | Intrare cu cod QR semnat | cine are codul | R |
| `/intra/platforma` | Trecere semnată de la platformă (POST) | cine are un jeton bun | R, D |
| `/magazin` | Catalogul real, două coloane pe telefon | P, C | R, D |
| `/cos` | Coș, e-mail, plată în rate | P, C | R, D |
| `/plata-simulata` | Plată fără încasare | P, C | M |
| `/comanda/<număr>` | Comanda și biletele ei | cumpărătorul, O, P | R, D |
| `/bilete` | Lista biletelor de test | P | D |
| `/bilet/<cod>` | Biletul meu, rate, asistent | cumpărătorul, O, P | R, D |
| `/bilet/<cod>/locatie` | Locația mea, doar cu acord | cumpărătorul, P | M |
| `/demo/client` | Clientul cumpără un bilet de test, card Frontrow | C, P | D |
| `/demo/bilet` | Scurtătură spre biletul demo | P | D |
| `/lansare` | Sala de așteptare la lansare | C, P | R |
| `/program` | Programul public de test | C, O, P | D |
| `/campanii/<id>` | Campania de clipuri, Top 10 | C, P | R, M, D |
| `/campanii/<id>/inscriere` | Înscriere, conturi, clipuri | C, P | R, D |
| `/campanii/<id>/participant/<fanId>` | Pagina unui participant | C (al lui), P | R, M, D |
| `/c/<cod>` | Link urmărit spre magazin | C, O, P | R |
| `/artist/<act>` | Pagina artistului, anunț, Studio | A (al lui), P | R, D |
| `/artist/<act>/misiuni` | Misiunile actului, propunere | A (al lui), P | R, M, D |
| `/echipa` | Sarcinile echipelor | E, O, P | R, D |
| `/eu` | Telefonul postului | Post | R, D |
| `/eu/eveniment` | Postul meu în eveniment | Post invitat | R, D |
| `/eu/acreditare` | Insigna mea digitală | Post | D |

### Organizare, control, regie

| Cale | Ce e, în 6 cuvinte | Roluri | R / M / D |
|---|---|---|---|
| `/qr` | Coduri QR și linkuri de post | O, P | R |
| `/regie` | Scenarii, emițător, comutatoare; file pe telefon | O, P | M |
| `/regie/perete` | Peretele regiei, pe un ecran | P | M |
| `/regie/stare` | Starea scenei, comutatoare de urgență, limba lui QM | P | M |
| `/control` | Event Control, harta și QM | O, P, Post (partea lui) | M, R (program) |
| `/control/brief` | Brief de tură, cu Claude | O, P, Post | M |
| `/consola` | Trimite la Event Control | O, P | |
| `/consola/semnale` | Ce arde azi | O, P | R |
| `/consola/decizii` | Registrul deciziilor | O, P | R |
| `/consola/jurnal` | Lista problemelor și evacuărilor | O, P | R, M |
| `/consola/jurnal/<cheie>` | Un incident, pas cu pas | O, P | R, M |
| `/consola/jurnal/<cheie>/csv` | Incidentul ca fișier | O, P | R, M |
| `/consola/incident/<id>` | Decizia la anunțul artistului | O, P | R, D |
| `/consola/structura` | Organizația pe niveluri | O, P | R, D |
| `/consola/structura/constructor` | Editor de organigramă și șabloane | O, P, șef departament | R |
| `/consola/structura/constructor/ciorna/<id>` | O ciornă de structură | O, P | R |
| `/consola/oameni` | Oameni, foaia "Adaugă oameni", invitații | O, P, șef, director | R, D |
| `/consola/oameni/<cod post>` | Dosarul persoanei (naștere, contract, plată) | O, P, șef, director (în partea lui, fără naștere și plată) | D |
| `/consola/acreditari` | Insigne, reguli, acreditări lipsă | O, P, șef | R, D |
| `/consola/poarta` | Cititorul de la poartă | O, P, Post la poartă | R, D |
| `/consola/evenimente` | Lista evenimentelor pregătite | O, P | R |
| `/consola/evenimente/nou` | Eveniment nou, pasul unu | O, P | R |
| `/consola/evenimente/<id>` | Cei cinci pași ai evenimentului | O, P | R |
| `/consola/evenimente/<id>/structura` | Redenumește, șterge, adaugă posturi | O, P | R |
| `/consola/departament/<id>` | Casa unui departament | O, P, Post (al lui) | R, M, D |
| `/consola/mesaje` | Mesaje și predări | O, P | R, D |
| `/consola/post/<id>` | Pagina unui post | O, P | R, D |
| `/consola/punct/<id>` | Redenumește și mută un loc | O, P | R |
| `/consola/surse` | Producători de evenimente, schemă | O, P | R |
| `/consola/integrare` | Cum stă Scena peste platformă | O, P | R, D |
| `/consola/creierul` | Căutare în tot ce știe aplicația | O, P | R, D |
| `/consola/creierul/export` | Exportul zip pentru Obsidian | O, P | D |
| `/consola/qm` | Jurnalul întrebărilor către QM | O, P | R |
| `/consola/qm/export` | Jurnalul QM ca fișier CSV | O, P | R |
| `/consola/export/<pagină>/<tabel>` | Orice tabel ca CSV (inclusiv `frontrow/pe-misiune`, `frontrow/pe-artist`) | după pagină | R, M, D |

### Bani, logistică, juridic, suport

| Cale | Ce e, în 6 cuvinte | Roluri | R / M / D |
|---|---|---|---|
| `/consola/logistica` | Program, transporturi, sarcini, mutări | O, P | R, D |
| `/consola/stoc` | Stoc la baruri și standuri | O, P | M, R |
| `/consola/firme` | Cele 15 firme contractoare | O, P | D |
| `/consola/contracte` | Contracte și stări | O, P | D |
| `/consola/contracte/<id>` | Contractul: număr, semnare, semnatari, facturi | O, P, Financiar, șeful departamentului | D |
| `/consola/facturi` | Facturi, două aprobări, plată | O, P | D, R |
| `/consola/bugete` | Bugete pe departament | O, P | D, R |
| `/consola/salarizare` | Ciornă de salarizare, nu stat | O, P | M, D |
| `/consola/salarizare/export` | Ciorna de salarizare, CSV | O, P | M, D |
| `/consola/venituri` | Încasări bar și stand, recomandări | O, P, șef financiar | M (sau Live) |
| `/consola/parteneri` | Standuri și magazine, oameni aproape | O, P, șef financiar | M |
| `/consola/parteneri/<id>` | Raportul unui partener | O, P, șef financiar | M |
| `/consola/raport` | Raport de după eveniment | O, P, șef financiar | M, D |
| `/consola/juridic` | Reguli, contradicții, schimbări | O, P | R, D |
| `/consola/suport` | Cazuri escaladate din bilet | O, P | R, D |
| `/consola/recomandari` | Priorități și oferte pentru fani | O, P | R, D |
| `/consola/anti-frauda` | Lansare, scoruri, rețele, simulare | O, P | R, M |
| `/consola/lansare` | Un organizator nou, într-o zi | O, P | R, D |

### Studio, clipuri, Bucla

| Cale | Ce e, în 6 cuvinte | Roluri | R / M / D |
|---|---|---|---|
| `/consola/studio` | Scanări, clipuri, aprobări, programare | O, P, creatori, șef Social | R, M, D |
| `/consola/studio/jackpot` | Idei de clipuri dintr-o piesă | creatori, P | M |
| `/consola/studio/jackpot/montaj` | Clip video făcut în browser | creatori, P | R, D |
| `/consola/studio/jackpot/clip/<id>` | Planșa unui clip de montaj | creatori, șef Social, O, P | R, D |
| `/consola/clipuri` | Campanii de clipuri, citire, verificare | O, P | R, M, D |
| `/consola/bucla` | De la clip la comandă | O, P, posturi Social | R (numărat), D |

### Frontrow

| Cale | Ce e, în 6 cuvinte | Roluri | R / M / D |
|---|---|---|---|
| `/frontrow` | Ce e Frontrow, trei pași, intrarea | C, P | D |
| `/frontrow/intra` | Intri cu nume sau cu cod | C, P | R |
| `/frontrow/misiuni` | Lista misiunilor deschise | C, P | D |
| `/frontrow/misiuni/<id>` | O misiune și trimiterea dovezii | C, P | R, D |
| `/frontrow/eu` | Puncte, nivel, cereri, linkul de invitație | fanul, P | R, M, D |
| `/frontrow/feed` | Feed cât ecranul, 5 puncte la răspuns | C, P | R, D |
| `/frontrow/clasament` | Clasament pe artist, săptămâna și total | C, P | R, D |
| `/frontrow/shop` | Premii pe puncte, cereri | C, P | R, D |
| `/frontrow/r/<cod>` | Linkul personal de invitație | C, P | R |
| `/consola/frontrow` | Coadă, misiuni, rezultate, premii, CSV | O, P | R, M, D |

### API

| Cale | Ce e, în 6 cuvinte | Roluri | R / M / D |
|---|---|---|---|
| `/api/graphql` | Toate operațiile aplicației | orice sesiune, pe operații | R |
| `/api/qm/ask` | Întrebări către QM | P, O, Post | R, M |
| `/api/qm/voce` | Voce pentru QM | P, O, Post | R |
| `/api/qm/asculta` | Transcriere pentru QM | P, O, Post | R |
| `/api/qm/cameras` | Camerele simulate ale lui QM | P, O, Post | M |
| `/api/brief` | Brief de tură, text | P, O, Post | R |
| `/api/raport` | Rezumatul raportului, text | P, O, șef financiar | R |
| `/api/jackpot/generate` | Variante de clip | creatori, P | M |
| `/api/jackpot/captions` | Rânduri de text pentru montaj | creatori, P | M |
| `/api/regie/emitator` | Pornește evenimentele demo | O, P | M |
| `/api/regie/stare` | Starea scenei (fără chei și fără nume) | P | M |
| `/api/regie/modul` | Doar dacă scena e în modul doar-citire (pentru banner) | orice sesiune | M |
| `/api/ingest/events` | Primește evenimente de la producători | producători cu cheie | R |
| `/api/ingest/health` | Starea ingestiei | producători cu cheie | R |
| `/api/ingest/reference` | Ce identificatori există | producători cu cheie | R |
| `/api/cron/clipuri` | Citire programată a clipurilor | planificator cu `CRON_SECRET` | R |

Totalul căilor, numărat din nou pe 2 decembrie 2026: 85 de pagini (`page.tsx`) și 27 de rute (`route.ts`), adică 112 fișiere sub `src/app`. Curățenia de interfață nu a adăugat și nu a scos nicio cale. Cifra de dinainte (79 și 21) era rămasă în urmă: lipseau din tabel paginile Integrare, Creierul și Jurnal QM, exporturile lor și ruta camerelor, trecute acum mai sus.

---

## 26. Adăugat între 3 și 4 decembrie 2026

Secțiune adăugată pe 4 decembrie 2026, la sfârșit. Restul documentului e cel din 2 decembrie și nu a fost rescris. Ce scrie aici vine din cod, din istoricul modificărilor și din `docs/titanium/RAPORT-FINAL.md` și `docs/ux-master/00-DESCOPERIRE.md`. Nimic nu a fost rulat pentru această secțiune. PDF-ul nu a fost refăcut.

Etichetele sunt aceleași: **Real**, **Model**, **Demo**.

### 26.1 Mesajul artistului (baza, adăugată pe 3 decembrie)

**Ce face** Un clip scurt în care artistul îi spune cumpărătorului pe nume și îl așteaptă la eveniment. Clipul e făcut de un serviciu din afară (HeyGen) din portretul și vocea artistului.

**Cum funcționează**
1. **Acordul.** Pe `/artist/<act>`, artistul bifează acordul. Se păstrează cine a apăsat, când, versiunea (`mesaj-artist-2026-12-03`) și textul exact de pe ecran.
2. **Portretul.** Se micșorează în browser și pleacă la HeyGen. La noi rămâne doar identificatorul primit, nu imaginea.
3. **Textul.** Între 20 și 280 de caractere. Trebuie să conțină `{nume}`. Sunt permise doar `{nume}`, `{eveniment}` și `{data}`.
4. **Proba.** „Generează proba” cere un clip de probă, cu un prenume inventat („Maria”).
5. **Aprobarea.** Organizatorul, pe `/consola/mesaj-artist`, aprobă sau respinge cu motiv. Aprobă textul exact; AI completează doar numele, evenimentul și data.
6. **Cumpărarea.** Cumpărătorul alege artistul la cumpărare. Clipul lui apare pe „Biletul meu”.
7. **Retragerea.** Artistul poate retrage acordul oricând. De atunci nu se mai generează și nu se mai arată niciun mesaj.

**Cine** Artistul (doar al lui), Organizatorul și Proprietarul (aprobă), Clientul (își vede clipul).

**Real/model/demo**
- **Real:** acordul, aprobarea, cererile către HeyGen și clipurile, când există cheia HeyGen.
- **Demo:** un singur artist poate fi ales, „Andru”. Lista mai arată un nume, „Playboi Carti”, marcat ca fără acord și imposibil de ales. Nicio poză, voce sau clip al unui artist real nu există în aplicație.

**Limite** Implicit, cel mult 30 de generări pe zi (zi socotită în UTC). Fără cheie HeyGen pagina scrie „HeyGen nu este legat” și nu se face niciun clip. Un clip al cărui pornire s-a pierdut e abandonat după 2 minute.

### 26.2 Mostra de voce a artistului

- **Ce face:** artistul înregistrează câteva secunde de voce chiar pe pagină.
- **Cum:** „Înregistrează vocea”, se vede nivelul microfonului, se oprește singură la 10 secunde, o asculți, „Trimite organizatorului”.
- **Condiția:** se trimite doar după ce acordul e bifat. Se păstrează doar cât acordul e în vigoare.
- **Mărimea:** cel mult 10 secunde și 400.000 de octeți. Formatul e cel făcut de browser (webm, mp4 sau ogg).
- **Important:** înregistrarea rămâne ca **mostră** pentru organizator. Clipurile sunt vorbite cu vocea pregătită dinainte, cu acordul artistului. Pagina o spune: „Pentru demo folosim vocea pregătită dinainte”.
- **Neîncercat:** microfonul pe un telefon adevărat, în Safari.

### 26.3 Notificările organizatorului

- **Ce face:** ecranele organizatorului află singure ce s-a întâmplat, fără reîncărcare.
- **Ce anunță:** artistul a trimis materialele, proba e gata, proba a fost aprobată, clipul unui cumpărător e gata.
- **Unde:** pe `/consola/mesaj-artist`, cu blocul „Ce a trimis artistul” (portretul, mostra de voce, cu data și ora).

### 26.4 Destinațiile probei aprobate

- **Ce face:** după aprobare, organizatorul bifează unde merge proba. Poate bifa mai multe.
- **Cele trei:** „Mesajele de mulțumire pentru cumpărători”, „Echipa de conținut”, „Promovare”.
- **Ce înseamnă fiecare:** doar prima face ca un cumpărător să primească un clip. Celelalte două notează alegerea și arată proba acelor echipe, în lista „Proba aprobată, la echipe”.
- **Real:** alegerea și jurnalul. **Nimic nu se publică, nicăieri**, și ecranul o spune.
- **Atenție:** dacă prima e debifată, cumpărătorii nu mai primesc clipuri noi.

### 26.5 Puntea cu sesiunea

- **Ce face:** organizatorul poate alege ca textul clipului unui cumpărător să fie scris de asistentul AI din sesiunea de lucru a proprietarului, în loc de textul aprobat cu numele completat.
- **Cum:** două scripturi pe Mac-ul proprietarului: unul așteaptă un cumpărător, unul trimite textul înapoi. Două rute proprii, păzite de cheia lor (`SCENA_BRIDGE_KEY`).
- **Limitele textului:** un singur rând, între 20 și 280 de caractere, spune prenumele cumpărătorului și data exact ca pe bilet, fără „@”, fără adrese web, fără alte cifre decât cele din dată.
- **Dacă sesiunea nu răspunde:** clipul așteaptă 40 de secunde, apoi folosește textul aprobat. Biletul nu rămâne niciodată în așteptare.
- **Fără cheie:** se folosește textul aprobat, orice ar spune comutatorul.
- **Pe ecran:** un clip cu text scris așa poartă „Text scris de asistentul AI, în limitele aprobate de organizator”.

### 26.6 Telecomanda de pe telefon și ecranul de scenă

**Ce face** Proprietarul conduce prezentarea de pe telefon, iar laptopul de pe scenă urmează singur.

**Cum funcționează**
1. Pe laptop, `/prezentare/ecran`: „Acest ecran urmează telecomanda”. Pagina are și un cod QR spre telecomandă. Telefonul cere parola o dată.
2. Pe telefon, `/telecomanda`: pasul de acum, ce spui, butoanele pasului, „Înainte” și „Înapoi”, lungimea („Întreagă” sau „Scurtă”), „Toți pașii” și „Oprește prezentarea”.
3. Prezentarea are **18 pași în 7 mișcări**. Varianta scurtă are 8 pași.
4. Ecranul de scenă întreabă serverul la fiecare 700 de milisecunde și deschide ce i s-a trimis. Paginile următoare sunt aduse dinainte.
5. Telefonul arată dacă ecranul a urmat: „Ecranul a urmat”, „Ecranul nu a răspuns încă”, „Nimic trimis încă” sau „Telefonul nu ajunge la server”.
6. „Spune-i lui QM”: o propoziție scrisă pe telefon (cel mult 400 de caractere) ajunge în fereastra lui QM de pe laptop, ca și cum ar fi fost scrisă acolo. Răspunsul se aude din laptop. Întrebarea lui QM se poate confirma de pe telefon („Da, confirmă”, „Nu, renunță”).
7. La pașii cu artistul, telefonul arată „Unde s-a ajuns”: portretul, vocea, proba, ultimul bilet cumpărat și clipul lui.
8. Butoanele pașilor: pornesc un scenariu, trimit o frază lui QM, deschid o pagină pe scenă, deschid pagina artistului pe telefon, aprobă proba, bifează o destinație, arată biletul cumpărat.

**Cine** Doar Proprietarul. Altcineva primește „Doar proprietarul poate folosi telecomanda”.

**Siguranță** Ecranul de scenă poate fi trimis doar la adresele din lista pașilor și la pagina celui mai nou bilet cumpărat în prezentare. Fiecare apăsare scrie o linie în jurnal.

**Limite**
- Ecranul rămâne al celui de la laptop: poate da clic oriunde, iar la următoarea apăsare pe telefon urmează din nou.
- Un buton marcat „urmează” e dezactivat, nu prefăcut.
- Neîncercat pe un telefon adevărat și pe rețeaua unei săli. Testele automate au folosit două browsere pe același calculator.
- Funcțiile serverului rulează acum la Frankfurt, lângă datele aplicației, ca o apăsare să nu traverseze oceanul.

**Unde** `/telecomanda`, `/prezentare/ecran`, legături pe `/start` și în Regie (doar pentru proprietar).

### 26.7 Slide-urile

- **Ce sunt:** șase pagini, câte o idee pe fiecare, la `/prezentare/s/<slide>`.
- **Care:** „Seara grea” (21:45, joi, trei rânduri), „O frază”, „Ce am construit” (cinci cuvinte: Control, Organizare, Artiști, Fani, Integrare), „Stratul”, „Roata” (material, clip, postare, bilet nou) și „Cererea”.
- **Numele produsului** de pe slide-uri stă într-un singur loc din texte.
- **Cererea** e un text de umplutură: „De completat înainte de prezentare.”
- **Demo:** slide-ul „Seara grea” spune singur „O seară imaginată, pentru prezentare.”

### 26.8 Seara grea, pregătită

**Ce face** Un singur buton pune Event Control într-o joi seara, la 21:45, cu festivalul plin și trei probleme deodată.

**Cum funcționează**
1. **Coada:** 2000 de oameni la Intrarea de nord-vest, cu un singur scanner (un om cu scanner trece 20 de oameni pe minut).
2. **Barul:** barul 6 are 14% din stoc.
3. **Raportul:** un steward de pe teren raportează un scandal în mulțime. Raportul spune ce se întâmplă, niciodată cine.
4. **În plus:** un alt sector se umple, iar o echipă de intervenție de 5 agenți stă pregătită.
5. **Rezolvarea** o face prezentatorul, cu QM. Când cei trimiși ajung la poartă, jurnalul scrie că a început să scadă coada. Când echipa de securitate ajunge, raportul se închide, echipa se întoarce la posturi, iar QM spune singur raportul scurt.
6. **Pornit din nou,** o ia de la capăt. **Oprit,** dispar coada, numărătoarea de stoc, raportul, echipa și tot ce s-a comandat în timpul ei, iar ceasul demo revine unde era.
7. **Sursa și ceasul:** are nevoie de sursa simulată și de un ceas care merge. Dacă sursa era Live sau ceasul era oprit, le schimbă singură și le pune la loc la oprire.

**Cine** Proprietarul, din telecomandă (pasul 4) sau din Regie.

**Real/model/demo**
- **Model:** mulțimea, coada, stocul, scandalul.
- **Demo:** numele celor cinci agenți sunt inventate.
- **Real:** comenzile date în timpul ei, mersul oamenilor pe hartă, jurnalul.
- Ecranul poartă eticheta de simulare cât timp seara grea e pornită.

**Limite** Dacă structura nu e încărcată, refuză și spune „Apasă „Pornește de la zero””.

### 26.9 QM execută pe loc comenzile complete ale proprietarului

- **Regula:** o comandă completă a **proprietarului** (ce, câți, unde), care mută doar oamenii sau stocul festivalului, se execută în aceeași tură. Răspunsul spune cine a plecat, că au primit și au acceptat sarcina, și cât durează drumul.
- **Ce intră:** trimite oameni, mută oameni, întărește un loc, recheamă oameni, comandă de aprovizionare.
- **Ce nu intră niciodată, nici pentru proprietar:** pornirea și oprirea unei evacuări și orice anunț, către participanți sau pe ecrane. Acestea cer mereu confirmare, pentru că ajung la public.
- **Ce rămâne ca înainte:** o comandă incompletă primește o întrebare scurtă. Mai multe comenzi într-un mesaj păstrează un singur „Da” comun. O propunere făcută de QM după ce se uită printr-o cameră rămâne propunere. Volumul unei scene și trecerile păstrează „Confirmi?”.
- **Ceilalți:** pentru orice altă sesiune, nimic nu s-a schimbat.
- **Reguli întâi:** QM încearcă întâi motorul de reguli și întreabă modelul doar pentru ce regulile nu rezolvă. Cele patru fraze ale serii grele merg și fără model.
- **Jurnal:** fiecare execuție directă e scrisă ca `qm.direct`.
- **Model:** oamenii care „acceptă” sarcina sunt simulați.

### 26.10 Noul aspect, Titanium Dark

- **Ce s-a schimbat:** toată aplicația are aspectul întunecat din Figma: fond negru-albăstrui, carduri gri închis, acțiunile principale în cyan, un singur font (Inter).
- **Ce nu s-a schimbat:** ce face aplicația. Paginile, butoanele, permisiunile și confirmările merg ca înainte.
- **Meniul și bara de sus:** logo-ul „scena.” cu pulsul, cele cinci grupe de meniu, un singur „unde sunt”, căutarea „Caută în Scena… ⌘K”, comutatorul RO/EN.
- **Pe telefon:** meniul e o bară jos, cardurile cu cifre stau câte două pe rând, butoanele au cel puțin 44 px.
- **Abateri voite de la design:** text închis pe butoanele cyan (se citește mai bine), fără grafice mici inventate, fără vreme, fără cifre în meniu.
- **Paginile publice** (magazin, bilet, aplicația fanilor, pagina artistului, campanii) au doar culorile și fonturile noi.
- **Unde e:** unit în ramura principală pe 4 decembrie. Raportul Titanium spune că la data lui nimic nu era pe siteul public. Dacă e acum online: nu am putut stabili.
- **Neverificat:** un telefon adevărat, un cititor de ecran, harta 3D pe mai multe calculatoare.
- **Cunoscut:** mesajul scurt din colț acoperă câteva secunde cardurile cu cifre de sus.

### 26.11 Repararea derulării

- **Ce era:** după o vizită în Event Control, pe un ecran mare, nicio altă pagină nu mai mergea derulată în jos.
- **De ce:** aplicația ține Event Control ascuns în fundal, iar blocarea derulării rămânea activă.
- **Acum:** blocarea ține doar cât Event Control e chiar pe ecran. Verificat la 1920x1080, din Event Control în Venituri și în Program.

### 26.12 Reparația de stoc și cea de anunțuri

- **Stocul:** panoul unui loc citea stocul la alt moment decât restul ecranului, așa că același bar putea arăta două niveluri. Acum citește la momentul real, iar un bar arată același nivel peste tot.
- **Anunțurile:** un anunț către participanți trimis de două ori din greșeală pleacă o singură dată. Același titlu, text, public și gravitate, în 60 de secunde, e refuzat, cu o linie în jurnal. Un cuvânt, o zonă sau o gravitate schimbată pleacă imediat. Evacuarea și QM nu trec prin această frână.
- **Permisiunea:** oferta din Venituri trimisă participanților cere acum aceeași permisiune ca un anunț (proprietar sau organizator). Un șef financiar poate confirma sfatul de aprovizionare, dar nu poate trimite o ofertă participanților.

### 26.13 Cifrele de azi

- **Pagini și rute:** 89 de pagini și 34 de rute de server (numărate pe 4 decembrie, în `00-DESCOPERIRE.md`). Tabelul din secțiunea 25 are încă cifrele din 2 decembrie.
- **Pagini noi față de tabel:** `/telecomanda`, `/prezentare/ecran`, `/prezentare/s/<slide>`, `/consola/mesaj-artist`. Rute noi: `/api/prezentare` (și `fapte`), `/api/mesaj-artist/portret`, `voce`, `status`, `/api/punte/mesaj` (și `<id>`).
- **Teste:** 4042 de teste rapide trecute din 4042 și, în rularea finală, 278 plus 6 teste de folosire trecute, 0 picate (din `RAPORT-FINAL.md`). Toate fără chei de servicii externe.

### 26.14 Ce NU fac lucrurile noi

- Telecomanda nu a fost încercată pe un telefon adevărat.
- Mostra de voce nu e vocea clipurilor.
- Destinațiile „Echipa de conținut” și „Promovare” nu publică nimic.
- Seara grea e o simulare, de la un capăt la altul.
- QM nu pornește niciodată singur o evacuare sau un anunț.
- Niciun artist real nu are acord, portret, voce sau clip în aplicație.
