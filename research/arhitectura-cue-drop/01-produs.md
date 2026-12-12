# 01. Produsul: scop, utilizatori, roluri, glosar

Depinde de: [00-START-AICI.md](00-START-AICI.md). Detaliile de acces sunt în [05-roluri-si-acces.md](05-roluri-si-acces.md), datele în [04-date.md](04-date.md).

## 1. Scopul

Cue Drop este o platformă pentru un festival de muzică mare (zeci de mii de oameni pe zi, mai multe scene, câteva zile). Ține într-un singur loc trei lucruri care la un festival real stau în zeci de unelte separate:

1. **Operațiunile din timpul festivalului.** Organizatorul vede pe hartă ce se întâmplă (aglomerație, cozi, stoc, probleme deschise), hotărăște, trimite oameni și ține evidența deciziilor. QM, asistentul vocal, răspunde și execută comenzi.
2. **Relația cu publicul.** Bilete, „Biletul meu”, sala de așteptare la lansare, apărarea împotriva boților și Frontrow, aplicația în care fanii fac misiuni și strâng puncte.
3. **Conținutul artiștilor și al marketingului.** Studio, Creație (imagini, video și audio generate), clipuri cu clasament, Bucla (un clip urmărit până la comandă) și mesajul video al artistului.

Platforma este o demonstrație pentru HACKSTAGE. Toate datele sunt inventate, nimic nu se încasează și nimic nu pleacă în afara aplicației. Calculele sunt însă reale: clasamentele, scorurile, contradicțiile juridice, prognozele și răspunsurile lui QM se calculează pe loc din date.

### Ce problemă arătăm juriului

La un festival, informația despre o problemă (o coadă la poartă, un bar fără bere, un incident) trece prin stații radio, grupuri de chat și oameni care nu știu cine hotărăște. Cue Drop arată un drum scurt: semnal pe hartă, o întrebare pusă vocal, un răspuns cu cifre verificabile, o decizie înregistrată pe numele cuiva, oameni trimiși care se văd mergând pe hartă.

### Ce nu este

- Nu este magazinul oficial al vreunui festival real. Catalogul și prețurile au fost citite public pe 26.11.2026 și sunt folosite ca date de test.
- Nu este o rețea socială: feedul Frontrow e un șir de linkuri spre postări de pe TikTok, Instagram și YouTube.
- Nu procesează plăți reale, nu trimite mesaje reale și nu urmărește persoane. Camerele lui QM sunt simulate și nu au imagini.

## 2. Utilizatorii

| Utilizator | Cine este în realitate | Ce vrea de la Cue Drop | Unde lucrează mai ales |
|---|---|---|---|
| Proprietarul | cine prezintă demonstrația (în concurs, Andru) | să arate totul, să pornească de la zero, să conducă scenariile | ghidul de testare `/`, Regie, Event Control |
| Organizatorul | directorul festivalului și biroul de control | să vadă ce arde, să hotărască, să trimită oameni, să țină banii și contractele în ordine | consola (`/consola/...`) și Event Control (`/control`) |
| Omul de pe teren (rolul „post”) | șef de departament, șef de echipă, steward, barman, agent de pază | să știe unde trebuie să fie, să primească cereri și să raporteze | pagina proprie `/eu`, cu un link de post |
| Echipa | o echipă care primește sarcini din deciziile de incident | lista de sarcini | `/echipa` |
| Clientul (fanul) | cine cumpără bilet | să cumpere, să-și vadă biletul, să intre la festival, să facă misiuni | magazinul, `/bilet/<cod>`, `/frontrow` |
| Artistul | un artist din program | să-și facă materialele, să trimită un mesaj fanilor, să raporteze de pe scenă | `/artist/<act>` |
| Marketingul | echipa de comunicare | clipuri, campanii, Creație, Bucla | Studio și consola de conținut |

## 3. Rolurile, pe scurt

Matricea completă (cine ce deschide și ce poate face) este în [05-roluri-si-acces.md](05-roluri-si-acces.md); mecanismul porții este în [module/01-poarta-roluri-qr.md](module/01-poarta-roluri-qr.md).

| Rol | Cum intră | Pagina de pornire |
|---|---|---|
| proprietar | parola site-ului | magazinul, cu acces la tot |
| organizator | link semnat sau cod QR | consola |
| post | link semnat legat de un post din organigramă | `/eu` |
| echipa | link semnat | `/echipa` |
| client | trecerea de la platforma de bilete sau clientul de demo | biletul sau magazinul |
| artist | link semnat pentru un act | `/artist/<act>` |
| marketing | link semnat | Studio |

## 4. Momentele demonstrației

Ordinea de mai jos este firul poveștii. Turul ghidat („Prezentare în 5 minute”, 14 pași) o urmează (vezi [module/03-cadru-limba-tur.md](module/03-cadru-limba-tur.md)); scenariile din Regie o pot rula fără mâini (vezi [module/37-regie-scenarii.md](module/37-regie-scenarii.md)).

1. Un fan cumpără un bilet și își vede „Biletul meu”.
2. La poartă, biletul e scanat.
3. Organizatorul creează un eveniment nou dintr-un șablon de organigramă și invită oameni.
4. Event Control pe tot ecranul: harta, problemele, cursorul de timp.
5. Organizatorul întreabă vocal: „Ce probleme avem?”, apoi cere „Trimite doi oameni de la securitate la poarta de nord-vest”; oamenii se văd mergând pe hartă.
6. Un artist trimite un mesaj video; fanii îl văd pe bilet.
7. Clipurile fanilor intră în clasament; un link urmărit duce la o comandă (Bucla).
8. Frontrow: coada de aprobare a organizatorului.

## 5. Glosar

| Termen | Sens în Cue Drop |
|---|---|
| Magazia | documentul unic în care stau toate datele aplicației, cu versiune și jurnal de evenimente |
| Gemenul digital | reprezentarea festivalului în date: locuri, oameni, public, stoc; ruta GraphQL îl expune |
| Event Control | camera de control: harta, problemele, timpul, siguranța, QM (`/control`) |
| QM | asistentul operațional, vocal și scris, din colțul hărții |
| Unealtă (a lui QM) | o funcție prin care QM citește sau schimbă date; singurul lui drum spre date |
| Simulare / Live | sursa cifrelor: generate de simulare sau venite din sisteme reale prin ingestie |
| Cursorul de timp | controlul cu care ecranul privește alt moment (trecut sau prognoză) |
| Ceasul festivalului | ora reală plus un decalaj setat din Regie |
| Seara grea | scenariul pregătit: poarta de nord-vest aglomerată, un bar cu stoc mic, un incident raportat de pe teren |
| Loc | un punct de pe hartă: poartă, scenă, bar, stand, bloc sanitar, sector, zonă |
| Post | un loc de muncă din organigramă, cu titlu, titular, departament și loc |
| Organigrama | direcții, departamente, subdepartamente, echipe și posturi (959 de posturi la festivalul demo) |
| Problemă | o situație deschisă la un loc, cu gravitate și lanț de responsabili |
| Lanțul unei probleme | cine observă, cine răspunde primul, cine decide, cine coordonează, cine e informat |
| Decizie | o înregistrare în registrul deciziilor: ce, unde, cine a propus, cine a decis, pe ce se bazează |
| Pârghie | un efect temporar asupra cifrelor: volum redus, trecere deschisă, anunț, oameni desfășurați |
| Cerere către om | o sarcină trimisă unui om de pe teren, cu stările ei (cerut, primit, pe drum, ajuns, încheiat) |
| Predare | o sarcină pasată de la un post la altul, cu termen |
| Acreditare | dreptul de acces al unei persoane (echipă, presă, artist) |
| Poarta de acces | cititorul de la intrare: bilete, acreditări |
| Poarta cu parolă | protecția întregului site și rutarea pe roluri |
| Link de post | un link semnat care deschide sesiunea unui post |
| „Ce arde azi” | lista de semnale din toate modulele care cer atenție acum |
| Creierul | căutarea în tot ce știe aplicația, cu export pentru Obsidian |
| Regie | pagina din care proprietarul conduce demonstrația: scenarii, emițător, stare |
| Emițătorul | sursa de evenimente „live” inventate, trimise prin ruta reală de ingestie |
| Sala de așteptare | coada de la lansarea biletelor, cu apărare împotriva boților |
| Frontrow | aplicația fanului: misiuni, puncte, clasament, feed, magazin de premii |
| Misiune | o sarcină pentru fani, cu puncte |
| Studio | instrumentele pentru artiști și marketing |
| Creație | generarea de imagini, video și audio pe o placă video închiriată |
| Jackpot UGC | idei de clipuri făcute de fani și montajul lor în browser |
| Bucla | drumul măsurat de la un clip, prin linkul urmărit, până la comandă |
| Puntea | legătura dintre mesajul artistului și sesiunea de prezentare |
| Telecomanda | pagina de pe telefon care conduce ecranul de scenă și QM în timpul prezentării |
| Demo / simulat | eticheta obligatorie pe orice cifră sau persoană inventată |
