## 6. Concepte de produs și încercarea de a le infirma

**Metoda.** Fiecare dintre cele cinci concepte de mai jos a primit un agent cu sarcina de a-l infirma, un test real ieftin și o căutare sistematică a produselor care îl fac redundant. Separat, doi agenți au primit indexul dovezilor și câte cinci note brute, fără conceptele mele, și au propus idei proprii. Amândoi au propus și o variantă de Plan B, fiecare pe locul al doilea din trei. Cel cu unghi de operator a pus pe primul loc registrul de reguli. Cel orientat spre public a pus pe primul loc radarul CREDIDAM, pe care testul l-a slăbit apoi. Toți agenții de infirmare au dat același verdict: „merită doar ca modul”. Verdictele de mai jos sunt ale mele.

La fiecare concept, „întrebarea incomodă” este aceeași: se poate obține cea mai mare parte din valoare cu unelte pe care echipa le are deja?

### 6.1 Registrul de reguli cu detector de contradicții

- **Problema și utilizatorul.** Rândurile 4 până la 11. Omul care răspunde la suport și cine publică regulamentele.
- **Fluxul.** Intră adresele paginilor publice. Sistemul extrage fapte tipizate (dată, interval orar, sumă, plafon, vârstă, canal de vânzare), fiecare cu fraza din care provine. Listează conflictele dintre pagini și ofertele expirate. Un om alege valoarea corectă. Ies textul corectat pentru fiecare pagină, în română și engleză, și răspunsul de suport cu articolul citat.
- **Cine beneficiază și cine ar plăti.** Organizatorul sau operatorul de ticketing, ca funcție oferită oricărui eveniment de pe platformă.
- **Ce e indispensabil.** Lista completă a locurilor în care se repetă o regulă și un responsabil pentru fiecare document.
- **Prototip fără acces privilegiat.** Rulează numai pe pagini publice. Testul de acceptanță: să regăsească singur contradicțiile din rândurile 4, 5, 6, 7 și 9. Rândul 8 e istoric și se vede doar în arhivă.
- **Ce există deja.** Intercom scanează săptămânal articole și pagini web, caută conținut duplicat și contradictoriu și propune corecturi pe care le acceptă un om ([documentația Intercom](https://www.intercom.com/help/en/articles/11394959-use-ai-powered-content-suggestions-to-improve-fin), afirmație comercială, citit de agent). Zendesk descrie ceva similar ([admin copilot](https://support.zendesk.com/hc/en-us/articles/10013995711386-About-admin-copilot), afirmație comercială). Un mare promotor a pus un ghid AI în aplicația unui festival, alimentat dintr-un tabel, care refuză să răspundă când informația nu e în sursele aprobate ([studiu de caz Salesforce, 17.07.2026](https://www.salesforce.com/customer-stories/live-nation/agentic-guide-bottlerock-festival/), afirmație comercială).
- **Întrebarea incomodă.** Da, în mare parte. Un tabel partajat și un asistent generic acoperă registrul și textele. Rămân neacoperite paginile pe care organizatorul nu le controlează, refuzul public când sursele se contrazic și jurnalul schimbărilor.
- **Testul real.** Agentul a refăcut auditul cu un asistent generic. O cerere simplă pe o singură pagină a dat 9 semnalări, din care 2 false. Comparația nu a fost oarbă: știa deja trei dintre contradicții.
- **De ce ar eșua.** Partea care se poate arăta e marfă comună. După ce cele câteva valori sunt corectate, demo-ul rămâne fără obiect. Iar a pune pe ecran, în fața juriului, termenele contradictorii ale gazdei arată a audit.
- **Verdict.** Nu ca produs. Da ca fundație.

### 6.2 Radar · drepturi neîncasate la organismele de gestiune colectivă

- **Problema și utilizatorul.** Administratorul de drepturi al casei de discuri și artistul interpret. CREDIDAM publică listele de fonograme neidentificate ca fișiere Excel, iar titularii le verifică singuri.
- **Fluxul.** Intră catalogul (artist, titlu, cod ISRC) și listele publice. Sistemul normalizează numele, propune potriviri aproximative și le explică. Un om confirmă. Ies rândurile care sunt probabil ale tale, fișa de revendicare după procedura societății și calendarul termenelor.
- **Cine beneficiază și cine ar plăti.** Artiștii primesc banii. Ar plăti casa de discuri, ca serviciu pentru artiștii ei.
- **Ce e indispensabil.** Catalogul cu coduri ISRC și mandatul fiecărui artist.
- **Prototip fără acces privilegiat.** Toate cele trei surse se deschid fără cont. Catalogul se poate reconstitui din pagina publică de artiști.
- **Ce există deja.** UPFR le dă deja caselor de discuri un Excel trimestrial și primește același fișier înapoi prin portal. UCMR-ADA are căutare în platforma de membri. În spatele UPFR stă un furnizor de monitorizare cu amprente audio ([UPFR](https://upfr.ro/lista-fonogramelor-si-videogramelor-in-curs-de-identificare/), document oficial, citit de agent).
- **Întrebarea incomodă.** Da pentru UPFR: e un filtru pe un Excel, de patru ori pe an. În mare parte da pentru UCMR-ADA.
- **Testul real.** Agentul a deschis cele mai noi patru fișiere CREDIDAM: 13.239 de rânduri. Coloana de artist nu are informație în niciun rând. În 24 de rânduri apare în titlu un nume din rosterul casei de discuri, din care 21 sunt plauzibile. La UPFR, 21 din 76.679 de rânduri numesc casa de discuri. Pe cinci liste UCMR-ADA de spectacole live, 60 din 2.742 de rânduri țin de un artist din roster sau de casa de discuri. Nicio societate nu publică sume. Un rând pe listă înseamnă că o utilizare n-a fost asociată cu un repertoriu. Nu dovedește bani datorați sau pierduți ([CREDIDAM](https://credidam.ro/wp/artisti-interpreti/piese-neidentificate/), document oficial, citit de agent în 25.11.2026).
- **De ce ar eșua.** Valoare nedovedită și, din ce se vede, mică. Revendicarea trece prin portalul și hârtiile fiecărei societăți, cu semnătură de mână. Un instrument nou poate doar să anunțe, nu să depună.
- **Verdict.** Nu. Testul a costat o oră și a evitat 24.

### 6.3 Registrul de brand · un contract, mai multe unități

- **Problema și utilizatorul.** Oamenii de parteneriate. Rândurile 22 până la 25 și dovezile de industrie despre măsurare.
- **Fluxul.** Intră contractul sau regulamentul de campanie. Sistemul extrage ce s-a promis, cu responsabil și termen. Pe parcurs se atașează dovezile: linkuri, fotografii, scanări. La fiecare postare plătită se verifică dacă are eticheta de reclamă. Iese un raport pentru brand.
- **Cine beneficiază și cine ar plăti.** Brandul primește dovada. Ar plăti grupul, pentru reînnoiri mai ușoare.
- **Ce e indispensabil.** Contractele. Sunt private și împărțite între cel puțin patru entități juridice.
- **Prototip fără acces privilegiat.** Doar cu un contract fictiv. Regulamentele publice de campanie conțin promisiuni către consumatori, nu ce i se datorează sponsorului.
- **Ce există deja.** Un produs livrează deja bucla întreagă: livrabile sugerate de AI din contractul semnat, dovadă foto cu oră și raport pe sponsor ([Ticket Fairy](https://www.ticketfairy.com/event-operating-system/exhibitors-and-sponsors/sponsor-deliverables-and-proof), afirmație comercială, verificat de agent). La fel [SponsorCX](https://www.sponsorcx.com/) și un [șablon Airtable](https://www.airtable.com/use-cases/partnership-sales-campaign-tracking-sports-entertainment) cu raport redactat de AI (afirmații comerciale).
- **Întrebarea incomodă.** Da, pentru aproape tot: o bază de date simplă și un asistent generic care transformă un contract într-un tabel de livrabile.
- **Testul real.** Agentul a citit textul oficial al Deciziei CNA 116/2026. Este o procedură de notificare: obligația îi revine titularului canalului, o singură dată, iar agențiile nu au o obligație proprie. Cum se marchează reclama e reglementat în altă parte, în Codul audiovizualului. De recitit pe sursa oficială înainte de a folosi asta într-un pitch.
- **De ce ar eșua.** Acces la date, la hackathon și după. Singura parte care rulează pe date publice, verificarea etichetelor, ar însemna pe scenă să audităm talentele gazdei.
- **Ce a supraviețuit.** O verificare înainte de publicare pentru video sponsorizat, după regulile românești. Nicio pagină de produs deschisă nu o acoperă.
- **Verdict.** Nu în 24 de ore.

### 6.4 Copilot de lansare · AI pe platforma de ticketing

- **Problema și utilizatorul.** Echipa platformei de ticketing. Rândurile 2, 3 și 12.
- **Fluxul.** Trei părți. Întâi, un asistent: întrebarea cumpărătorului intră, iese răspunsul din reguli și din comanda lui. Apoi, protecția la lansare: traficul intră, ies coada și semnalele de comportament automat. La urmă, atribuirea: un link marcat sau un cod de reducere intră, iese vânzarea pe creator.
- **Cine beneficiază și cine ar plăti.** Platforma de ticketing a celor două branduri, pentru care se caută primul CTO. Anunțul e pe site-ul stațiunii și nu numește firma care angajează.
- **Ce e indispensabil.** Jurnale de trafic și comenzi reale.
- **Prototip fără acces privilegiat.** Doar asistentul, pe regulile publice, cu data cumpărării tastată de utilizator.
- **Ce există deja.** Ambele magazine stau deja în spatele unui furnizor care oferă și sală de așteptare, pe planurile lui superioare; planul lor nu se vede din afară ([documentația furnizorului](https://developers.cloudflare.com/waiting-room/plans/), citit de agent). Termenii operatorului spun că poate limita stocul și că detectează comportamentul automat ([termenii](https://event-platform-systems.ro/terms.html), document oficial, citit de agent). Evenimentele de cumpărare ajung deja în instrumentele de analiză. Pentru asistent, cel puțin un produs de helpdesk cu AI documentează calculul unui termen pornind de la data cumpărării (secțiunea 3.4).
- **Întrebarea incomodă.** Da pentru protecție și pentru atribuire: o setare și niște linkuri marcate. Pentru asistent, parțial: câteva întrebări noi în pagina de întrebări frecvente acoperă mult.
- **Testul real.** Site-ul operatorului e o singură pagină, fără funcții, clienți sau API. Două căutări n-au găsit niciun raport public despre o lansare eșuată. Asta nu dovedește că nu a existat.
- **De ce ar eșua.** Fără jurnale și comenzi reale, nimic din ce l-ar diferenția nu se poate arăta cinstit. Ce rămâne e un asistent de reguli, pe care mă aștept să-l construiască mai multe echipe. Estimarea agentului, fără date: cam o echipă din patru sau cinci.
- **Ce a supraviețuit.** Răspunsuri care țin cont de comanda ta, pentru două branduri cu reguli diferite, și afișarea ambelor valori când două pagini oficiale se contrazic.
- **Verdict.** Doar asistentul, și numai ca un canal al unui sistem care deține regulile.

### 6.5 Plan B · oferta de incident

Aceasta a fost recomandarea mea din prima versiune. A trecut prin aceeași încercare de infirmare ca restul abia după ce un recenzor a observat că o scutisem.

- **Problema și utilizatorul.** Rândurile 13 până la 18. Operațiunile și suportul, în noaptea schimbării și în dimineața de după. Posesorul de bilet de o zi.
- **Fluxul.** Operatorul, adică omul care lucrează în panou, introduce schimbarea și oferta, scrisă ca reguli: cine se califică, ce variante are, până când. Vede pe câți posesori îi acoperă oferta și cât costă în cel mai rău caz. Publică un link și un cod QR. Fiecare posesor alege o variantă. Echipa primește o coadă de cereri și trei fișiere de export. Conceptul dat agenților includea și un mod de zi cu zi: aceleași reguli răspund la întrebările cumpărătorului, calculat din data cumpărării, cu articolul citat. Verdictul lor îl privește și pe acesta.
- **Cine beneficiază și cine ar plăti.** Organizatorul sau operatorul de ticketing, ca modul de platformă.
- **Ce e indispensabil.** Biletele și scanările de la intrare, care sunt la operatorul de ticketing, și voința organizatorului de a scrie oferta într-un instrument.
- **Prototip fără acces privilegiat.** Reguli reale, scenariu real din presă, bilete și scanări sintetice.
- **Ce există deja.** Cel mai periculos substitut e chiar platforma lor: în cont există deja un buton de cerere de rambursare a soldului de pe brățară, care apare într-o fereastră fixă și strânge datele bancare (rândul din 2.3). Un operator din Chile a făcut exact asta pentru un festival în 2023: rambursare sau schimbarea zilei, din cont, într-o fereastră anunțată ([comunicatul operatorului](https://www.puntoticket.com/lollapalooza-comunicado-cliente-2023), document oficial, citit de agent). Alți organizatori au ocolit cu totul cererea din cont: au lăsat biletele de o zi să fie scanate în altă zi ([Catalan News, 02.06.2022](https://www.catalannews.com/culture/item/the-strokes-cancel-june-3-primavera-sound-appearance-due-to-covid-19)) sau au rulat cererile printr-un formular generic ([Patch, 13.05.2024](https://patch.com/california/redondobeach/beachlife-refunds-open-after-high-wind-cancellation)). Operatorii mari lasă decizia organizatorului și arată în cont un buton de cerere ([Ticketmaster](https://help.ticketmaster.com/hc/en-us/articles/9672063923345-How-do-I-know-if-my-order-is-eligible-for-refunds), [Eventbrite](https://support.eventbrite.com/hc/en-us/articles/34821364165650-Request-a-refund), documentație de produs, citit de agent).
- **Întrebarea incomodă.** Da, în mare parte: aceeași cerere din cont, refolosită pentru un tip de bilet și o zi, plus un formular și un tabel. Nu acoperă trei lucruri: pregătirea din noaptea respectivă; numărul de bilete afectate și costul, văzute înainte de anunț de un om care nu e inginer; o singură alegere pe bilet.
- **Testul real.** În cinci ediții de festival și un sezon de stațiune, o singură schimbare de program a venit cu o ofertă care cere o alegere pe fiecare bilet (rândul 16). Biletele de o zi sunt un produs târziu: pentru 2027 nu sunt încă în vânzare, deci pe 7 decembrie nimeni nu are unul ([regulament, art. 3.2](https://beach-please.ro/rules?lang=ro), verificat direct).
- **De ce ar eșua.** E rar. Fricțiunea e scrisă în regulile organizatorului. Datele sunt la operatorul de ticketing. În niciunul dintre cele opt cazuri găsite la alte festivaluri nu apare un instrument dedicat; în două, canalul nu e descris deloc.
- **Ce a supraviețuit.** O singură piesă pe care nicio pagină deschisă nu o arată: o ofertă de incident definită după tipul biletului, zi și scanare, cu numărul de bilete acoperite și costul maxim văzute înainte de anunț. E un modul al platformei de ticketing, nu un produs.
- **Verdict.** Nu ca produs. Da ca scenariu de demo și ca modul.

### 6.6 Un al șaselea concept, lăsat deoparte

Unul dintre cei doi agenți a propus felicitări audio cu vocea AI a unui artist, generate doar în limitele pe care artistul le setează singur. Se leagă de rândurile 21 și 30 și ar fi cel mai ușor de distribuit. În tot ce am strâns nu există însă nicio dovadă de cerere din partea fanilor, iar fără modelele de voce ale casei de discuri rămâne un demo cu o voce de împrumut.

### 6.7 Ce rămâne când pun verdictele cap la cap

Trei agenți de infirmare, fiecare pe alt concept, au ajuns la formulări apropiate:

- la registrul de reguli: e de păstrat ca strat de bază într-un sistem mai mare, pe care agentul nu l-a numit;
- la copilot: asistentul e de păstrat doar ca un canal al unui sistem care deține regulile și versiunile lor;
- la Plan B: e un modul al platformei de ticketing, adică al unui sistem pe care îl deține operatorul, nu noi; pagina fanului e de păstrat cât mai simplă, iar utilizarea zilnică e de redus la un card de reguli care citează articolul.

Citesc cele trei verdicte ca trimițând la același sistem: **regulile unui eveniment ca date, cu trei utilizări**. Cardul biletului, pentru zi de zi. Modificarea unei reguli sau a programului, cu numărul de oameni afectați. Oferta de incident, rar. Aceasta e Regula. Că e vorba de același sistem e lectura mea; doar al doilea verdict îl numește așa.

Trei lucruri de spus limpede:

- **Regula nu e un concept nou.** Este Plan B din prima versiune, cu prioritățile inversate: cardul întâi, incidentul la urmă. Conceptul dat celor doi agenți care au atacat Plan B era deja „regulile festivalului ca date”, cu un mod de incident și un mod de zi cu zi calculat din data cumpărării. Ordinea nouă e cea propusă chiar de agentul testului de frecvență.
- **Verdictele lor i se aplică deci și Regulii.** Ca produs de sine stătător a fost infirmată: cardul și pagina de cerere sunt marfă comună, iar datele sunt la operatorul de ticketing. Rămâne ca modul al platformei lor. Doar ordinea nouă a priorităților nu a mai trecut printr-o încercare de infirmare.
- **Dovezile arată o nevoie de zi cu zi, nu o piață.**

**Întrebarea incomodă, pusă și Regulii.** Da, în mare parte. Pentru card, cel mai ieftin substitut e deja la îndemâna lor: câteva întrebări noi în pagina de întrebări frecvente și un e-mail de reamintire înaintea fiecărui termen, trimis din platforma existentă. Pentru cineva care își tastează singur data cumpărării, un asistent generic cu paginile de reguli lipite face același calcul. Ce nu acoperă aceste substitute: o singură sursă din care citesc toate paginile, numărul de comenzi afectate de o modificare și afișarea ambelor valori când două documente oficiale se contrazic. Ultima e singura comportare pe care agenții n-au găsit-o descrisă la niciun produs. E și ușor de copiat.

### 6.8 Comparația, în cuvinte

| Criteriu | Registrul de reguli | Radarul | Registrul de brand | Copilotul | Plan B | Regula |
|---|---|---|---|---|---|---|
| Soliditatea dovezilor | Documente oficiale citite direct | Documente oficiale, dar testul a ieșit slab | Declarații și studii de industrie | Un anunț de job și paginile de întrebări frecvente | O relatare de presă a poziției organizatorilor | Documente oficiale citite direct. Cererea pentru card e dedusă din ce lipsește în paginile lor, nu măsurată |
| Utilitatea pentru utilizator | Continuă, dar mică | Mică, din ce se vede | Reală, dar deja acoperită de produse | Continuă pentru asistent | Mare într-o noapte rară | Continuă, dacă mesajele de suport sunt despre reguli. Nemăsurat |
| Acoperirea celor cinci challenge-uri | 04 direct, 03 parțial | Doar 02 | Doar 03 | 04 și 01 | 04 și 01 | 04 și 01 direct, 03 ca modul |
| Diferențierea | Mică | Mică | Mică | Mică | Un gol îngust, de modul | Mică. O singură comportare nedescrisă la alții, ușor de copiat |
| Accesibilitatea datelor | Date publice | Date publice | Date private | Date private | Date private, simulabile | Reguli publice, comenzi simulate |
| Forța demo-ului | Dispare când paginile sunt corectate | Rezultat real, dar subțire | Doar pe un contract fictiv | Un asistent, ca la alte echipe | Cel mai bun moment de scenă, după părerea mea | Un calcul de termene, o modificare în direct și un conflict arătat cinstit. Momentul cel mai spectaculos e cel pe care îl tăiem primul |

---

