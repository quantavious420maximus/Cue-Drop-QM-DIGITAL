# Scena · planul platformei

Documentul descrie ce construim pentru HACKSTAGE 2026: cum arată platforma organizatorilor, arhitectura noastră, cele șapte funcții, felul în care se leagă între ele și ordinea în care le construim. Diagramele sunt numerotate și explicate sub fiecare.

## 1. Pe scurt

Construim o singură aplicație, cu șapte funcții, care se așază peste platforma de bilete a organizatorilor HACKSTAGE și le aduce bani și timp. Nu e încă o unealtă lângă a lor: vorbește aceeași limbă ca sistemul lor, cu aceleași operații și aceleași nume de câmpuri.

- **Pentru cine:** organizatorii Beach, Please! și NIBIRU, apoi orice organizator care folosește aceeași platformă de ticketing.
- **Până când:** totul construit și repetat până la închiderea înscrierilor, luni 7 decembrie 2026, ora 23:59. Evenimentul are loc sâmbătă 12 și duminică 13 decembrie 2026, la București; cele 24 de ore de acolo rămân pentru cizelat și demo.
- **Challenge:** Fans & Audience, cu funcția de clipuri în față.
- **Stare azi, 26 noiembrie:** cercetarea e făcută, designul e aprobat, planul primei bucăți e scris. Niciun cod nu e scris încă.

> Ideea într-o frază: fanii promovează evenimentul pe conturile lor, platforma le măsoară rezultatul și îi premiază, iar tot restul (suport, oferte, reguli, protecție) lucrează pe aceleași date.

## 2. Ce știm despre platforma lor

Am citit platforma din exterior, doar din ce primește orice vizitator: pagini publice, codul livrat în browser, anteturi. Fără cont, fără formulare trimise, fără apeluri către sistemele lor. Detaliile sunt în notele de cercetare 50, 51 și 52.

| Ce am aflat | De ce contează pentru noi |
|---|---|
| Biletele se vând printr-un magazin Magento cu un modul propriu, operat de Event Platform Systems | Știm forma exactă a datelor și o putem reproduce |
| Beach, Please! și NIBIRU stau pe același sistem | O funcție construită o dată merge pe toate evenimentele grupului |
| Fiecare bilet are deja termene și taxe ca date: personalizare, check-in, upgrade, rate | Suportul și ofertele pot porni de la biletul omului, nu de la texte generale |
| Check-in 75 RON, personalizare 75 RON, upgrade cu taxă de 30%, abonament cu taxă fixă de 100 RON | Știm unde fac bani după vânzarea biletului |
| Au cupoane în coș și urmărire a coșurilor abandonate | Codul unui participant se poate lega de vânzări fără nimic nou |
| Nu au: recomandări pe om, asistent de suport, sală de așteptare vizibilă | Sunt golurile pe care le acoperim |

Ce nu se poate afla din exterior: serverele din spatele Cloudflare, baza de date, cum rezistă la vârf, pașii de după autentificare.

## 3. Arhitectura

Aplicația are patru straturi. Fiecare strat vorbește doar cu cel de sub el.

{{FIG:layers}}

### 3.1 Geamănul

Nu avem acces la platforma lor și nici nu o atingem. Construim în schimb un geamăn: un sistem mic, al nostru, care răspunde la aceleași întrebări ca al lor, cu aceleași nume. Îl umplem cu catalogul lor public real (26 de produse, cu prețuri și taxe). Comenzile și cumpărătorii sunt de test și sunt etichetați așa.

{{FIG:twin}}

Am ales geamănul în locul unei copii reale a sistemului lor. Copia ne-ar fi costat zile de instalare înainte de prima funcție. Dacă rămâne timp, adăugăm la final un adaptor către un sistem real, ca dovadă.

### 3.2 Coloana comună

Patru magazii de date pe care le folosesc toate funcțiile. Ele fac din șapte funcții o singură aplicație.

| Magazie | Ce ține | Regula ei |
|---|---|---|
| **Jurnalul de evenimente** | tot ce se întâmplă: coș, cupon, comandă, bilet, clip, regulă schimbată, concert mutat | doar se adaugă, nu se modifică niciodată |
| **Profilul fanului** | o fișă pe om: bilete, grup, oraș, conturi sociale, scor de risc | un om, o fișă, oricâte e-mailuri ar scrie diferit |
| **Regulile ca date** | termene, taxe și condiții, cu documentul și fraza din care vin | fără frază-sursă și fără confirmarea unui om, regula nu contează |
| **Catalogul de beneficii** | tot ce se poate oferi sau câștiga: upgrade, camping, autocar, backstage | același catalog pentru oferte și pentru premii |

### 3.3 Drumul unui bilet

Exemplul de mai jos arată de ce contează jurnalul. O comandă se scrie o singură dată, iar fiecare funcție află de ea fără să o întrebe pe alta.

{{FIG:ticket}}

## 4. Cele șapte funcții

### 4.1 Clipuri

Funcția din față, pentru challenge-ul Fans & Audience. Merge ca o platformă de clipping: organizatorul pune materialul și regulile, participanții fac și postează clipuri pe conturile lor, iar cei mai buni câștigă.

{{FIG:wheel}}

**Campania.** Orice organizator de pe platforma de ticketing poate deschide una. O campanie are:

- materialul-sursă: interviuri, momente de pe scenă; opțional, voie pentru filmări făcute de fani la eveniment;
- regulile: platforme acceptate, hashtaguri, perioadă, prag minim de views pe clip;
- premiile pe locuri.

**Participantul.** Își conectează conturile de Instagram, YouTube și TikTok. Poate conecta oricâte conturi, iar views din toate se adună la totalul lui. Are o pagină proprie, cu clipurile lui și locul în clasament.

{{FIG:views}}

**Premiile, ca punct de pornire:**

| Loc | Premiu |
|---|---|
| 1 | acces backstage și timp cu artistul preferat |
| 2 | acces backstage |
| 3 | brățări VIP pentru grupul tău |
| 4 până la 10 | upgrade de bilet, fast lane, credit pe brățară, merch (propunere) |

**Legătura cu banii.** Fiecare participant are și un cod personal, care e un cupon în coș. Clasamentul rămâne pe views, dar organizatorul vede lângă fiecare nume câte bilete a adus. Codul doar urmărește vânzarea, fără reducere, până hotărâm altfel.

**De verificat înainte de orice:** ce date dă fiecare rețea pentru un cont conectat și în ce condiții. Pentru demo ne ajung conturile noastre și ale echipei. Pentru orice organizator, în producție, fiecare rețea trebuie să aprobe aplicația, iar asta durează.

### 4.2 Anti-fraudă la lansare

- **Sală de așteptare:** fiecare vizitator primește un loc la coadă. Fără el nu ajungi la plată.
- **Scor de risc, de la 0 la 100,** din reguli care se pot explica: ritm, conturi pe același dispozitiv sau card, limită de bilete pe persoană.
- **Trei decizii:** trece, verificare suplimentară, coadă lentă. Nimeni nu e blocat definitiv de un automat.
- **Păzește și clipurile:** views cumpărate, conturi false, coduri folosite de același om.

Platforma lor are deja o primă linie de apărare (Cloudflare, verificări anti-bot, cod la înregistrare). Noi acoperim ce nu se vede la ei: coada, limitele pe persoană, rețelele de conturi.

### 4.3 Recomandări

Nu recomandă produse, ci completează planul fanului. Fanul are un bilet; îi lipsesc drumul, somnul, intrarea rapidă.

- **Știe de grup:** comandă de patru, ofertă pentru patru.
- **Spune motivul:** fiecare ofertă are o propoziție care explică de ce e pentru tine.
- **Ține minte refuzul:** ce ai respins nu mai apare.
- **Are limite:** nu oferă ce e epuizat, ce contrazice o regulă sau nimic unui cont suspect.

Organizatorul stabilește prioritățile săptămânii, iar sistemul le potrivește pe oameni.

### 4.4 Suport

- **Răspunsul se calculează, nu se inventează:** pornește de la biletul omului și de la reguli. AI-ul doar îl formulează.
- **Fiecare răspuns citează articolul și documentul.**
- **Când două surse oficiale se contrazic, nu alege:** le arată pe amândouă și trimite cazul la un om, cu tot contextul pregătit.

Punctul de pornire sunt întrebările reale din pagina lor de întrebări frecvente: bilet pierdut, e-mail fără răspuns, eveniment anulat, rambursare întârziată.

### 4.5 Juridic

- Se încarcă un regulament sau un contract. AI-ul scoate regulile, fiecare cu fraza din care vine. Un om confirmă.
- Un detector găsește contradicțiile dintre documente.
- O regulă schimbată arată câte bilete atinge, înainte de a fi publicată.

Juridicul hrănește Suportul, Recomandările și Lansarea. De aceea se construiește imediat după fundație.

### 4.6 Logistică

- Program pe zile și scene, furnizori și transport, cu sarcini și termene care vin din contracte.
- Un concert mutat arată în lanț ce atinge: transporturi, sarcini, bilete de o zi, clipuri programate.

### 4.7 Lansare într-o zi

Un organizator nou urcă regulamentul, lista de bilete și lista de produse. Platforma își pregătește singură evenimentul: produsele, regulile, pragurile de fraudă, catalogul de beneficii și lista de contradicții de rezolvat. Nimic nu se publică fără confirmarea unui om.

E piesa care răspunde la „platforma pe care o poate folosi orice eveniment”.

## 5. Cum se leagă între ele

{{FIG:links}}

Patru legături trebuie să se vadă în demo, fiindcă ele arată că e o singură aplicație:

| Ce se întâmplă | Ce se vede în altă parte |
|---|---|
| O regulă se schimbă în Juridic | răspunsul din Suport se schimbă pe loc |
| Un cont e marcat suspect de Anti-fraudă | nu mai primește oferte și iese din clasament |
| Un concert e mutat în Logistică | fanii atinși sunt anunțați prin Suport |
| Un clip trece pragul de views | participantul urcă în top, iar biletele aduse apar în consolă |

## 6. Ce vede fiecare

**Fanul, pe telefon: „Biletul meu”.** Un singur ecran: biletul cu termenele lui, ce îi lipsește din plan, campania de clipuri cu locul lui și un câmp de întrebări.

```
BEACH PLEASE 2027 · General Access, 5 zile
Personalizare până la 12 iunie · Check-in: nefăcut
---------------------------------------------------
Îți lipsește: drumul
Autocar din Cluj, mai sunt 12 locuri
---------------------------------------------------
Campanie: 48.200 views · locul 7
Codul tău: ANDRU27 · 3 bilete aduse
---------------------------------------------------
Întreabă ceva despre biletul tău
```

**Organizatorul: consola.**

- **Ce arde azi:** semnale din toate funcțiile, ordonate după gravitate și termen.
- **Lansare live:** coadă, bilete vândute, sesiuni oprite și motivul.
- **Clasament:** campania curentă, views pe participant și bilete aduse.
- **Reguli:** lista, sursa fiecăreia, contradicții.
- **Evenimente:** program, sarcini, urmările unei schimbări.

## 7. Rolul AI

AI-ul nu decide nimic care atinge banii sau drepturile unui cumpărător. Citește, explică și propune.

| Unde | Ce face | Ce nu face |
|---|---|---|
| Juridic, Lansare | scoate reguli din text, cu fraza-sursă | nu publică fără confirmare |
| Suport | înțelege întrebarea și formulează răspunsul | nu inventează valori |
| Recomandări | scrie motivul ofertei | nu alege prețul |
| Anti-fraudă | grupează conturile în rețele și explică | nu dă scorul și nu blochează |
| Clipuri | propune momente și texte | nu postează în numele nimănui |
| Consolă | rezumă ziua pentru organizator | |

## 8. Ce e real și ce e de test în demo

| Parte | Stare |
|---|---|
| Catalog, prețuri, taxe | reale, din pagina lor publică, cu data citirii |
| Views la clipuri | reale, citite de la rețele pentru conturile noastre |
| Coada, scorul, clasamentul, răspunsurile, ofertele | reale, calculate pe loc |
| Comenzi, cumpărători, mesaje | de test, etichetate pe ecran |
| Boți la lansare | simulați de noi, spus deschis |
| Plată | simulată |
| Regulamentul cu contradicții | inventat; nu le arătăm pe scenă greșelile din documentele lor |
| Creștere de vânzări | nedemonstrată; nu afișăm procente inventate |

## 9. Ordinea de construcție

Planul e împărțit în zece bucăți. Fiecare produce ceva care merge de sine stătător și poate fi arătat.

{{FIG:sequence}}

| Plan | Ce produce | Stare |
|---|---|---|
| 0 | Test pe Instagram, YouTube și TikTok: ce date dau pentru un cont conectat | de făcut, în paralel cu planul 1 |
| 1 | Fundația: geamănul și coloana comună | plan scris |
| 2 | Juridic | de scris |
| 3 | Suport și „Biletul meu” | de scris |
| 4 | Clipuri | de scris |
| 5 | Recomandări | de scris |
| 6 | Anti-fraudă și sala de așteptare | de scris |
| 7 | Logistică | de scris |
| 8 | Lansare într-o zi | de scris |
| 9 | Consola, legăturile dintre funcții, repetiția demo-ului | de scris |

Planurile 2 până la 9 se scriu pe rând, fiecare după ce bucata dinaintea lui merge. Dacă rămânem în urmă, se subțiază întâi Lansare într-o zi, apoi Logistică. Ultimele care se ating sunt Clipuri, Suport și Juridic.

### 9.1 Planul 1, în detaliu

Nouă sarcini. La fiecare, testele se scriu înaintea codului.

| # | Sarcină | Ce dovedește că merge |
|---|---|---|
| 1 | Proiectul, banii și tipurile de date | de trei ori 875,55 plus taxele dă exact 2.926,65 |
| 2 | Magazia de date și jurnalul | un eveniment scris nu mai poate fi modificat |
| 3 | Catalogul, din pagina lor publică | 26 de produse, cu prețurile și taxele lor |
| 4 | Coș, cupoane și totaluri | cantități greșite și cupoane inexistente sunt refuzate curat |
| 5 | Comenzi și bilete | aceeași comandă plasată de două ori nu dă bilete duble |
| 6 | Rate și brățară | ratele adunate dau exact totalul; ultima rată până la 21 iunie 2027 |
| 7 | Profilul fanului, regulile, beneficiile | o regulă fără frază-sursă e refuzată |
| 8 | Interfața GraphQL, cu numele lor | o cerere greșită primește un mesaj, nu o eroare de sistem |
| 9 | Pagina de stare și proba cap-coadă | coș, comandă și bilete, doar prin interfață |

Datele stau la început în memorie. Baza de date vine ca pas separat, fiindcă înseamnă proiect nou și are nevoie de aprobare.

## 10. Cum construim

Construcția o fac agenți de cod, sub conducerea unui orchestrator. Fiecare sarcină merge la modelul potrivit dificultății ei.

{{FIG:models}}

- **Un agent proaspăt pe fiecare sarcină,** ca să nu care după el greșelile celei dinainte.
- **Un recenzor separat** verifică fiecare sarcină înainte de următoarea.
- **Nimic nu e declarat gata** fără teste trecute și fără dovada văzută.

Claude Code nu alege singur modelul după dificultate. Treptele se configurează o dată, prin definiții de agenți, iar orchestratorul trimite fiecare sarcină la treapta ei.

## 11. Riscuri și ce rămâne deschis

| Risc | Ce facem |
|---|---|
| Regulamentul hackathonului e necitit; s-ar putea să nu fie voie cu cod scris dinainte | îl citim din canalul de Discord; dacă nu e voie, refacem în 24 de ore, cu aceeași arhitectură |
| Rețelele sociale nu dau datele de care avem nevoie, sau le dau doar după aprobare | planul 0 lămurește asta înainte de a construi Clipurile |
| Regulile rețelelor despre stimulente pentru vizualizări | conținut marcat ca atare, premii în experiențe, nu bani pe view; risc asumat |
| Views cumpărate strică topul | Anti-frauda scoate clipul din top până îl vede un om |
| Tăierea video nu iese stabil | clipurile se pregătesc dinainte, iar asta se spune |
| Șapte funcții în unsprezece zile | ordinea de subțiere e hotărâtă de la început |

**Decizii care te așteaptă:**

1. Codul participantului dă reducere cumpărătorului, sau doar urmărește vânzarea?
2. E cod de aruncat după demo sau început de produs?
3. Numele: „Scena” e doar o propunere.
4. Cine e în echipă și ce știe fiecare.
5. Ce spune regulamentul de pe Discord despre codul scris dinainte.
