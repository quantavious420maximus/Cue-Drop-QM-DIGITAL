# HACKSTAGE 2026 · Raport de cercetare și strategie de produs

**Data cercetării:** 25 noiembrie 2026 · **Pentru:** Andru · **Punct de plecare:** https://hackstage.ai/ · **Versiunea 2**, rescrisă după o recenzie independentă și după infirmarea conceptului recomandat inițial.

**Cum citești dovezile**

- **A** = problemă confirmată de organizație sau vizibilă într-un document operațional al ei. Include declarații ale organizației relatate de presă. Unde un detaliu vine de la jurnalist sau de la un terț, rândul o spune.
- **B** = problemă arătată la nivel de industrie sau relatată de terți, cu relevanță plauzibilă, dar nedovedită, pentru organizație.
- **C** = ipoteză. Are nevoie de interviu, date interne sau experiment.
- **Verificat direct** = am citit azi textul brut al paginii și am văzut valoarea exactă.
- **Verificat de agent** = un agent a deschis pagina printr-un instrument care rezumă, iar un al doilea a reverificat afirmația, cu instrucțiunea de a răspunde „nesusținut” când nu vede pasajul.
- **Citit de agent** = un singur agent a deschis sursa. Afirmația nu a trecut prin a doua verificare.
- O contradicție între două documente dovedește contradicția. Nu dovedește bani pierduți. Unde lipsesc date despre cost sau frecvență, scriu cum s-ar măsura.

---

## 0. Recomandarea

**Ce aș construi: „Regula”** (nume de lucru).
Regulile unui eveniment, ținute ca date, astfel încât fiecare bilet își știe singur termenele, taxele și opțiunile, iar când organizatorul schimbă o regulă sau programul, vede câți oameni sunt afectați și fiecare află ce înseamnă schimbarea pentru biletul lui.

**La ce challenge aș înscrie echipa: 04 · Live & Festivals.** Pagina cere o singură alegere.

**Cum am ajuns aici, spus cinstit.** Am testat cinci concepte. Fiecare a primit un agent cu sarcina de a-l infirma și un test real. Niciunul n-a rezistat ca produs de sine stătător. Trei verdicte merg în aceeași direcție, fără să spună același lucru. La copilot: doar ca un canal al unui sistem care deține regulile și versiunile lor. La registrul de reguli: un strat de bază într-un sistem mai mare, nenumit. La Plan B: un modul al platformei de ticketing, adică al unui sistem pe care îl deține operatorul, nu tu. Că e vorba de același sistem e lectura mea. Regula este felia pe care o poți construi din afară. În conținut, e Plan B din prima versiune a raportului, cu prioritățile inversate, deci verdictul „doar ca modul” i se aplică și ei. Nimic din ea nu e nou în lume. Pariul e pe potrivirea cu ce le lipsește organizatorilor, nu pe noutate.

**Cele mai puternice dovezi locale**

1. **Un bilet vine cu termene și taxe pe care cumpărătorul trebuie să le afle singur.** La Beach, Please! 2027: personalizare în 7 zile, care nu mai poate fi modificată; check-in online gratuit în 30 de zile; apoi 15 € pentru personalizare întârziată, 10 € pentru check-in online întârziat și 15 € pentru check-in la fața locului, taxe care se cumulează; plată în cel mult 8 rate ([regulament, art. 3.19 și 4.2 până la 4.8](https://beach-please.ro/rules?lang=ro), verificat direct). Întrebările despre acești pași lipsesc din paginile de întrebări frecvente ale ambelor branduri (citit de agent). În schimb, pagina NIBIRU conține întrebarea „Am scris pe mail și încă nu am primit răspuns. Ce fac?” și spune că rambursările pot dura mai mult în perioadele aglomerate, cu termen final 1 octombrie ([întrebări frecvente NIBIRU](https://nibiru.net/intrebari-frecvente), verificat direct).
2. **Documentele oficiale se contrazic, iar asta se repetă de la o ediție la alta.** Regulamentul Beach, Please! 2027 și pagina lui de rambursări dau ore și ferestre diferite pentru aceeași operațiune: luni, 12 iulie 2027, între 12:00 și 20:00 într-un loc și între 08:00 și 21:00 în celălalt; online, 12 până la 17 iulie într-un loc și 13 până la 18 iulie în celălalt ([regulament, art. 14.10 și 14.13](https://beach-please.ro/rules?lang=ro); [politica de rambursare](https://beach-please.ro/refund-policy?lang=ro); verificat direct). Pe 12 iunie 2026, cu patru săptămâni înainte de ediția 2026, copia arhivată a paginii de rambursări arăta încă datele din 2025 ([arhivă, rambursări](https://web.archive.org/web/20260612085432/https://beach-please.ro/refund-policy); [arhivă, regulament](https://web.archive.org/web/20260612081231/https://beach-please.ro/rules); verificat direct, cu valorile exacte consemnate în indexul dovezilor). Deschide tu cele două linkuri de arhivă într-un browser înainte să folosești argumentul în fața organizatorilor.
3. **Organizatorul spune singur ce caută.** Anunțul de CTO de pe nibiru.net spune că platforma de ticketing e deja live pentru Beach, Please! și NIBIRU, că trebuie să devină alegerea tuturor evenimentelor din țară și că rolul presupune AI în recomandări, pricing, suport, detectarea fraudelor și automatizarea muncii interne ([nibiru.net/cariere/cto](https://nibiru.net/cariere/cto), anunț de job, verificat direct). Selly a scris pe LinkedIn, pe 24.11.2026, că HACKSTAGE e organizat de Nibiru, Selly Media Network, Global Records Group și Beach, Please! și că invitația e pentru ceva care chiar poate fi folosit în industrie ([postarea](https://ro.linkedin.com/posts/andreiselaru_hackstage-hackathon-ai-activity-7530903297856212992-TriL), verificat direct).

**Care a fost recomandarea mea inițială și de ce am retras-o.** Prima versiune a acestui raport recomanda „Plan B”: un instrument pentru noaptea în care se schimbă programul, pornind de la seara din iulie 2026 în care headlinerul n-a ajuns, iar posesorii de bilet de o zi au primit trei variante. Plan B a picat testul de frecvență: în cinci ediții Beach, Please! și un sezon NIBIRU, agentul a găsit o singură schimbare de program cu ofertă care cere o alegere pe fiecare bilet (secțiunea 6.5). Plan B rămâne în raport ca scenariu de demo, nu ca produs.

**Ce am respins**

- **Doar un detector de contradicții între documente.** După aprecierea agentului de infirmare, partea vizibilă se reproduce în circa zece minute cu un asistent AI generic, iar unele produse de helpdesk o vând deja. Pe scenă ar arăta ca un audit făcut gazdei.
- **Un radar de drepturi neîncasate la organismele de gestiune colectivă.** Testul pe listele publice a dat 21 de rânduri plauzibile din 13.239 la CREDIDAM. Sumele nu sunt publicate, iar pasul de revendicare aparține societăților.
- **Un registru de livrabile pentru branduri.** Aproape tot ce face există deja în produse aflate pe piață, iar prototipul ar avea nevoie de contracte pe care nu le ai.
- **Un copilot pentru ziua de lansare a biletelor.** Protecția la trafic există deja. Ce rămâne e un asistent de reguli, pe care îl vor construi și alții.
- **Plan B ca produs.** Vezi mai sus.

**Ce nu știu și contează**

- Despre ce sunt, de fapt, mesajele care ajung la suport și câte comenzi plătesc taxe de întârziere. Sunt date interne.
- Dacă organizatorul vrea mai puține taxe de întârziere. Fricțiunea poate fi intenționată.
- Regulamentul, juriul și criteriile de jurizare. Nu sunt publice. Proprietatea asupra proiectului nu e confirmată nicăieri pe site.
- Dacă juriul premiază unelte interne. La singurul hackathon de media creativă din 2026 pentru care am găsit criterii publicate (online, alt organizator, relatat într-un articol cu ton promoțional) au câștigat doar produse orientate spre public sau spre creatori (B).

**Intri sau nu**

Raportul răspunde mai ales la „cum”. La „dacă”, părerea mea:

- **Intră dacă** regulamentul de pe Discord sau un răspuns scris confirmă că proiectul și codul rămân ale tale, dacă ai un coechipier până pe 3 decembrie și dacă îți asumi drumul și cazarea pentru o șansă la premiu și pentru întâlnirea cu oamenii care construiesc platforma de ticketing.
- **Nu intra dacă** regulamentul îi cedează organizatorului ce construiești, dacă nu găsești coechipier sau dacă reiese că mesajele lor de suport nu sunt despre reguli și nici nu primești un set de date cu care să lucrezi.

Oferta de job de pe pagină nu numește angajatorul, rolul sau tipul de contract. N-o pune în calcul până nu afli mai mult.

**De făcut până joi, 3 decembrie, la 23:59**

1. Intră pe Discordul lor și citește canalul „regulament”. Invitația de pe site duce direct acolo, dar textul nu se vede fără cont.
2. Găsește cel puțin un coechipier care poate fi fizic la București pe 7 și 8 decembrie. Singur nu te poți înscrie.
3. Pune pe Discord, de pe acum, întrebările 1 și 2 din secțiunea 8.6 și întrebarea despre proprietatea codului. Întrebarea 3, despre noaptea din iulie, păstreaz-o pentru un mentor, față în față, în prima oră a evenimentului.

---

## 1. Terenul verificat

### 1.1 Ce scrie pe pagina oficială

Sursa: [hackstage.ai](https://hackstage.ai/), pagină oficială, citită în 25.11.2026, verificat direct pe sursa HTML.

| Element | Ce scrie |
|---|---|
| Format | Hackathon de vibe coding, 24H, cu prezență fizică, toată lumea într-o singură sală. București, 7 decembrie 2026. Demo pe 8 decembrie. |
| Organizator | Footer: „Organised by Global Records Group”. Nu apare nicio entitate juridică. |
| Premii | 15.000 € în total: 10.000, 3.000 și 2.000. Cei mai buni primesc și o ofertă de job, descrisă ca muncă plătită pe proiecte mari de entertainment. Nu se spune cine angajează, pe ce rol sau câte oferte sunt. |
| Echipe | 2 până la 6 persoane. Nu poți veni singur. Un căpitan înscrie toată echipa. |
| Termene | Înscriere până joi, 3 decembrie, la 23:59, ora României. Locurile devin definitive vineri, 4 decembrie, la 23:59. |
| Selecție | Echipele sunt selectate, iar căpitanul primește o invitație pe e-mail. Criteriile nu sunt publicate. Formularul cere până la 3 linkuri către ceva construit de tine. |
| Ce demonstrezi | Un prototip care funcționează. Finaliștii fac un demo live scurt în fața juriului. Câștigătorii se anunță pe loc. Nu se spune cum sunt aleși finaliștii. |
| Unelte | Orice unealtă AI, fără restricții, pe conturile și abonamentele tale. |
| Cost | Participare gratuită. Băuturi și gustări incluse. Transportul și cazarea sunt pe cheltuiala ta. |
| Alegerea challenge-ului | Cinci challenge-uri, alegi unul: o echipă, un challenge, o idee. Formularul are și o a șasea opțiune, „Something else”. |
| Ideea în formular | Un rând, opțional, cel mult 160 de caractere. Limita e în validarea formularului. |

### 1.2 Cele cinci challenge-uri

Denumirile sunt cele oficiale. Obiectivele sunt parafrazate după pagină.

| # | Challenge | Obiectiv declarat |
|---|---|---|
| 01 | Fans & Audience | Mai mult reach, mai multe vizualizări, mai mult engagement. |
| 02 | Tools for Artists & Talents | Servicii mai bune pentru oamenii cu care lucrează grupul. |
| 03 | Brand Partnerships | Branduri, creatori și campanii care lucrează mai bine împreună. |
| 04 | Live & Festivals | Tot ce ține de un show: înainte, în timpul lui și după. |
| 05 | Content & Production | Muzică, video și film, făcute și lansate mai bine. |

Tema generală de pe pagină: construiești orice crește audiența, engagementul sau vizualizările ori le dă artiștilor, talentelor și clienților servicii mai bune.

### 1.3 Ce lipsește de pe site

- **Regulament, termeni, confidențialitate, juriu, criterii.** Am probat 14 adrese posibile (regulament, rules, terms, termeni, privacy, faq, jury și altele). Toate dau 404.
- **Discord.** Serverul a fost creat pe 24.11.2026 și avea circa 57 de membri pe 25.11. Invitația duce într-un canal numit „regulament” (metadate publice ale invitației, citit de agent). Textul trebuie citit de un om.
- **Proprietatea proiectului.** În dicționarul românesc din sursa paginii există perechea „Al cui e proiectul?” cu răspunsul „Al tău”. Niciun element al paginii nu o afișează, în nicio limbă. Este o poziție redactată și neafișată, nu o garanție.
- **Istoric și presă.** Nicio captură în Wayback Machine și niciun articol de presă găsit. Domeniul a fost înregistrat pe 21.11.2026 (citit de agent).
- **Sponsori.** Pagina nu numește niciun sponsor și nu explică nicio relație financiară. Cele nouă logo-uri apar fără etichetă.

### 1.4 Fiecare nume din banda de logo-uri

Pagina afișează nouă logo-uri fără să spună ce sunt. Tabelul separă ce se poate confirma de ce rămâne neconfirmat. Rolul în hackathon e cunoscut doar pentru cele patru entități numite de Selly drept organizatori.

| Nume | Ce este | Relația cu organizatorul, cât pot confirma | Sursa | Neconfirmat |
|---|---|---|---|---|
| Global Records Group | Holdingul fondatorului Lucian Ștefan | **Organizator** declarat în footer. Presa îl dă ca acționar cu 75% din casa de discuri | [hackstage.ai](https://hackstage.ai/) (A); [Puterea.ro, 13.08.2025](https://www.puterea.ro/?p=515777) (presă, citează Monitorul Oficial) | Ce entitate juridică organizează hackathonul și cine face ofertele de job |
| Global Records | Casa de discuri, Global Records SRL | **Societate din grup.** 75% holdingul, 25% Believe | [Puterea.ro](https://www.puterea.ro/?p=515777) (presă) | Nu am consultat registrul comerțului |
| NIBIRU | Stațiune de entertainment sezonieră între Costinești și Tuzla, cu festivaluri proprii | **Coorganizator**, potrivit postării lui Selly. În regulament, organizator e Live Events Operations S.R.L. Selly, CEO, spune că Global Records este investitor majoritar | [postarea lui Selly](https://ro.linkedin.com/posts/andreiselaru_hackstage-hackathon-ai-activity-7530903297856212992-TriL) (A); [regulament NIBIRU](https://nibiru.net/legal/regulament) (A, verificat direct); [Economedia, 07.11.2025](https://economedia.ro/video-interviu-economia-din-spatele-nibiru-un-festival-care-s-a-transformat-in-statiune-cine-finanteaza-investitia-de-50-milioane-de-euro-si-cum-va-produce-venituri-selly-romania-s-a-dez.html) (interviu) | Cota și societatea prin care se face investiția. În octombrie 2026, presa scria că firma care deține terenul e deținută integral de fondatorul Global Records și că un nou investitor urmează să intre ([StartupCafe, 09.10.2026](https://startupcafe.ro/fostul-sef-al-emag-iulian-stanciu-intra-in-afacerea-nibiru-a-lui-selly-a-finantat-proiectul-inainte-de-lansare-108195), verificat de agent) |
| Beach, Please! | Festival la malul mării. Ediția 2026 a fost pe terenul NIBIRU, 2027 e anunțată pentru 7 până la 11 iulie | **Coorganizator**, potrivit postării lui Selly. În regulament, organizator e Urban Nights S.R.L., iar taxele le facturează Beach Please Festival S.R.L. În iulie 2025, Selly a spus că a cumpărat partea deținută de Global Records | [regulament](https://beach-please.ro/rules?lang=ro) (A, verificat direct); [Playtech, 17.07.2025](https://playtech.ro/2025/asta-ca-sa-inchidem-toate-speculatiile-cu-cine-este-in-spatele-meu-selly-rupe-tacerea-in-fata-valului-de-critici-dupa-festivalul-beach-please/) (presă, declarația lui Selly) | Relația actuală cu grupul, dincolo de finanțarea din trecut și de terenul comun |
| Selly Media Network | Firma de producție și imagine a lui Selly | **Coorganizator și partener**, nu subsidiară. Presa o dă ca deținută integral de Andrei Șelaru | [Economica, 10.05.2025](https://www.economica.net/selly-a-intrat-intr-o-noua-afacere-a-deschis-agentie-de-turism-firma-sa-selly-media-network-si-a-triplat-afacerile-in-2023_835026.html) (presă, citează Termene) | Ce rol are în jurizare |
| Vidra Productions | Viva La Vidra Productions SRL, producător și distribuitor de film | **Participație** a Global Records, fără procent publicat | [Forbes România, 10.07.2024](https://www.forbes.ro/?p=399241) (presă) | Mărimea participației și cine controlează firma |
| WBT | We Believe in Talents, agenția de talente și endorsement, fostă GTU | **Unitate a casei de discuri.** Site-ul e deținut și administrat de Global Records S.R.L. | [termenii wbt.ro](https://www.wbt.ro/terms-conditions) (A, verificat direct) | Dacă are entitate juridică proprie |
| Honua Music Group | Editură muzicală din Los Angeles | **Subsidiară**, potrivit unei postări de pe site-ul casei de discuri | [globalrecords.com](https://globalrecords.com/honua-music-joins-global-records/) (A, verificat de agent) | Data exactă a tranzacției. Site-ul Honua nu pomenește grupul |
| The Drop | Divizie de proiecte speciale pentru artiști și branduri | **Divizie** a casei de discuri, lansată pe 30.05.2024 | [comunicatul de lansare, preluat de IQads](https://www.iqads.ro/articol/68266/global-records-lanseaza-the-drop-divizia-de-proiecte-speciale-pentru-artisti-si) (comunicat de presă al companiei, verificat de agent) | Locul ei în grup în 2026 |

Un nume care nu apare în banda de logo-uri, dar leagă totul: **Event Platform Systems**, operatorul de ticketing numit atât în regulamentul NIBIRU (art. 5.28), cât și în cel al Beach, Please! (art. 3.1). Ambele verificate direct.

---

## 2. Organizațiile: ce fac, unde au lucrat împreună, ce merge deja

### 2.1 Ce produce fiecare și cum arată munca ei

| Organizația | Ce produce și pentru cine | Înainte, pe parcurs și după | Sursa |
|---|---|---|---|
| Global Records Group | Deține participații: casa de discuri, o firmă de turism în părți egale cu Selly. Fondatorul finanțează și proiectul NIBIRU | Decizii de investiție. Nu am găsit descrisă o echipă operațională la nivel de grup | [Puterea.ro](https://www.puterea.ro/?p=515777); [StartupCafe](https://startupcafe.ro/fostul-sef-al-emag-iulian-stanciu-intra-in-afacerea-nibiru-a-lui-selly-a-finantat-proiectul-inainte-de-lansare-108195) (presă) |
| Global Records | Muzică înregistrată, publishing, management, booking, evenimente. Declară 50 de artiști pe labelul principal, peste 25 pe șapte sublabeluri, peste 700 de lansări și peste 150 de producții video pe an, 9 studiouri | Înainte: compoziție și studio, cu teste de voce făcute cu AI. În timpul lansării: livrare către platforme prin Believe și promovare aleasă pe artist. După: reclame plătite și playlisting | [pagina About](https://globalrecords.com/about/) (A, verificat de agent); [Forbes România, 24.02.2025](https://forbes.ro/dosar-25-pentru-2025-lucian-stefan-fondator-global-records-ai-in-orice-432881) (interviu) |
| NIBIRU | Stațiune sezonieră cu promenadă, scenă centrală, berărie și o arenă cu festivaluri proprii. Primul sezon: 16 iulie până la 6 septembrie 2026. Pentru 2027 e anunțat un sezon de 74 de zile, din 24 iunie | Înainte: vânzare de bilete nominale tot anul, cu personalizare și check-in. În timpul sezonului: acces, card cashless, program zilnic. După: rambursări și bilanț public | [regulament](https://nibiru.net/legal/regulament) (verificat direct); [articolul de final de sezon](https://nibiru.net/article/nibiru-incheie-primul-sezon-2026) (A, verificat de agent) |
| Beach, Please! | Festival de cinci zile. Vinde întâi abonamente, iar biletele de o zi apar după ele: în 2024 erau în vânzare din aprilie, în 2026 de la sfârșitul lui martie (citit de agent), iar în 2025 abia din 11 iunie, cu patru săptămâni înainte de festival | Înainte: vânzare cu praguri de preț, personalizare și check-in cu termene. În timpul festivalului: brățară, cashless, autobuze. După: rambursarea soldului într-o fereastră fixă | [regulament](https://beach-please.ro/rules?lang=ro); [anunțul biletelor de o zi, 11.06.2025](https://beach-please.ro/news/single-day-tickets) (verificat direct) |
| Selly Media Network | Formate video și filme. Vinde imaginea lui Selly către branduri. Echipă mică, plus colaboratori pe proiect | Nu am găsit descris public niciun proces de lucru cu brandurile. Singura cale de contact de business găsită e un buton de e-mail | [Economica](https://www.economica.net/selly-a-intrat-intr-o-noua-afacere-a-deschis-agentie-de-turism-firma-sa-selly-media-network-si-a-triplat-afacerile-in-2023_835026.html) (presă); restul, citit de agent |
| Vidra Productions | Scrie, produce și distribuie comedii românești pentru cinema | Înainte: scenariu decis într-o echipă mică, cu branduri integrate în poveste. În timpul filmărilor: distribuții foarte mari. După: distribuție proprie, cu linkuri de bilete către 11 rețele de cinema, și formulare de feedback cu cod QR în săli | [vidraproductions.ro](https://vidraproductions.ro/) (verificat direct); [Revista Biz, 01.10.2026](https://www.revistabiz.ro/alexandra-hash-teambuilding-2-am-simtit-securea-deasupra-capului-la-fiecare-replica-si-detaliu-tehnic/) (interviu) |
| WBT | Campanii cu creatori și artiști pentru branduri. Își descrie munca în șase pași: Strategy, Creative, Talent Match, Management, Publishing, Reporting | Cererile intră doar pe e-mail. Nu e public niciun șablon de brief, niciun raport, nicio listă de prețuri | [wbt.ro](https://www.wbt.ro/projects) (A, verificat de agent) |
| Honua Music Group | Publishing: semnează autori și producători, plasează piese, licențiază pentru film și reclame | Site-ul arată o echipă de patru oameni și un formular generic pentru cereri | [honuamusic.com](https://www.honuamusic.com/) (citit de agent) |
| The Drop | Campanii de brand construite pe artiștii casei de discuri | Brief, idei lucrate împreună cu artistul, prezentări, producție, media cumpărată printr-o agenție | [comunicatul de lansare](https://www.iqads.ro/articol/68266/global-records-lanseaza-the-drop-divizia-de-proiecte-speciale-pentru-artisti-si) (comunicat, verificat de agent) |

### 2.2 Unde au lucrat efectiv împreună

O listă de colaborări dovedește colaborarea. Nu dovedește fricțiune.

- **Festivalul pe terenul stațiunii.** Beach, Please! 2026 a avut loc la NIBIRU, iar ambele vând prin același operator de ticketing (regulamentele celor două, verificat direct).
- **Artiștii casei de discuri pe scena stațiunii.** Din cele 13 nume românești anunțate în martie 2026 pentru scena centrală, cel puțin 8 apar pe pagina de artiști a casei de discuri ([G4Media, 23.03.2026](https://www.g4media.ro/nibiru-se-deschide-pe-16-iulie-si-anunta-startul-experientelor-verii-2026-spectacole-zilnice-cu-acces-gratuit-festivaluri-si-primii-artisti-internationali-timbaland-busta-rhymes-fat-joe-hugel-o.html), conținut plătit; numărătoarea, citită de agent).
- **Filme.** „Romina, VTM” (2023) a fost produs de Vidra și de Selly Media Network ([Film New Europe, 10.01.2023](https://filmneweurope.com/news/romania-news/item/124349-box-office-romanian-film-romina-vtm-surpasses-avatar-the-way-of-water-during-opening-weekend), presă de specialitate, citit de agent). „Buzz House: The Movie” (2024) a fost distribuit de Vidra, cu Selly și cu o artistă a casei de discuri în distribuție ([Film New Europe, 02.05.2024](https://filmneweurope.com/news/romania-news/item/125741-box-office-domestic-horror-comedy-sets-opening-record-in-romania), citit de agent).
- **Campanii.** Prima campanie The Drop a folosit o artistă a casei de discuri ([creditele de pe IQads](https://www.iqads.ro/creatie/39804/erika-isac-x-ssg-security-gethomesafe), verificat de agent). WBT trece festivalul printre proiectele sale (citit de agent).
- **Un sponsor comun.** Un retailer a fost partener al festivalului pentru al treilea an în 2026 și, pentru prima dată, și al stațiunii ([Wall-Street.ro, 07.07.2026](https://www.wall-street.ro/articol/retail/lidl-costinesti-beach-please-nibiru-2026.html), declarația sponsorului, citit de agent).

### 2.3 Ce merge deja, după spusele lor

Acestea sunt sistemele pe care un produs nou trebuie să le depășească sau să le completeze.

- **Platforma de ticketing** are conturi, plată în rate, personalizare, check-in online și bilet cu cod QR, PDF și card de Apple Wallet sau Google Wallet ([regulament, art. 3.19 și 4.5¹](https://beach-please.ro/rules?lang=ro), verificat direct).
- **În cont există deja un flux de cerere de rambursare, pentru soldul de pe brățară, nu pentru bilet.** Într-o fereastră fixă, un buton de rambursare înlocuiește butonul de alimentare, iar participantul completează IBAN-ul ([regulament, art. 14.14](https://beach-please.ro/rules?lang=ro), verificat direct). Orice instrument nou pentru cereri pornește de la faptul că tiparul există.
- **Studioul care a construit ticketingul** îl descrie ca integrat cu brățările cashless și cu controlul accesului la mai multe porți ([bytebuff.ro](https://bytebuff.ro), afirmație comercială, citit de agent).
- **Protecția la trafic.** Ambele magazine stau în spatele unui furnizor de protecție cu verificare anti-bot, iar termenii operatorului spun că poate limita stocul la vârf ([termenii operatorului](https://event-platform-systems.ro/terms.html), citit de agent).
- **Aplicații.** Festivalul are o aplicație cu line-up, program personal și portofel ([App Store](https://apps.apple.com/ro/app/beach-please/id6517347898), verificat de agent). Stațiunea are și ea una: presa o descrie cu program, hartă interactivă și notificări în timp real ([Zile și Nopți, 16.07.2026](https://zilesinopti.ro/?p=868563), citit de agent), iar pagina ei din App Store pomenește doar cumpărarea și păstrarea biletelor, calendarul și line-up-urile ([App Store](https://apps.apple.com/us/app/nibiru/id6787697821), citit de agent).
- **Casa de discuri.** În februarie 2025, fondatorul spunea că de circa un an testează piese cu voci AI în loc de sesiuni de studio și că lucrează cu Believe ca interfață cu platformele (Forbes România, profil cu citate, verificat de agent).
- **Vidra** strânge reacții cu formulare de feedback în cinema ([documentul de consimțământ](https://vivalavidra.com/wp-content/uploads/2025/09/ConsimtamantPrelucrareDateFeedback.pdf), citit de agent).

---

## 3. Registrul dovezilor

Coloana „Procesul actual” spune ce se vede în surse. Unde scrie „ipoteză (C)”, e presupunerea mea, nu un fapt.

### 3.1 Reguli, bilete și suport

| # | Organizația și rolul afectat | Situația concretă | Procesul actual | Consecința observată | Sursa și data | Nivel | Necunoscut și cum se măsoară |
|---|---|---|---|---|---|---|---|
| 1 | Beach, Please! · cumpărătorul și suportul | Fiecare bilet are două proceduri cu termen: personalizare în 7 zile, definitivă, și check-in online în 30 de zile. Personalizarea întârziată costă 15 €, iar check-in-ul online întârziat 10 €. Check-in-ul la fața locului costă 15 € oricând (art. 4.7). Taxele se cumulează. La plata în rate, cele 30 de zile curg de la achitarea ultimei rate (art. 4.5) | Cumpărătorul citește regulamentul sau scrie la adresa de suport | Necunoscută | [regulament, art. 4.2 până la 4.8](https://beach-please.ro/rules?lang=ro), 25.11.2026, verificat direct | A | Câte comenzi plătesc taxe de întârziere: din facturile firmei care le emite. Câte mesaje de suport privesc acești pași: din inbox |
| 2 | NIBIRU · suportul | Pagina de întrebări frecvente are întrebarea „Am scris pe mail și încă nu am primit răspuns. Ce fac?” Răspunsul spune că mesajele se tratează pe fiecare eveniment în parte, cu prioritate aproape de data lui, și că rezolvarea rapidă se face la fața locului. O altă întrebare spune că rambursările pot dura mai mult în perioadele aglomerate, cu termen final 1 octombrie | Formular de contact și e-mail | Organizatorul însuși anticipează mesaje rămase fără răspuns | [întrebări frecvente NIBIRU](https://nibiru.net/intrebari-frecvente), 25.11.2026, verificat direct | A | Timpul median de răspuns și temele mesajelor: din inbox |
| 3 | Ambele branduri · suportul | Întrebările frecvente nu acoperă pașii cu taxă. La NIBIRU sunt 58 de întrebări și niciuna despre check-in, taxe de întârziere sau rate. Pe paginile citite nu apare niciun chat | Necunoscut | Necunoscută | [întrebări frecvente NIBIRU](https://nibiru.net/intrebari-frecvente), citit de agent | A, citit de agent | Dacă e-mailul de confirmare sau aplicația explică acești pași: se vede cumpărând un bilet |
| 4 | Beach, Please! · suport, casierii | Rambursarea soldului de pe brățară, ediția 2027. Regulamentul spune luni, 12.07.2027, între 12:00 și 20:00. Pagina de rambursări spune luni, 12 iulie, între 08:00 și 21:00 | Două pagini fără dată sau versiune. Ipoteză (C): întreținute separat, de mână | Niciuna dovedită. Doar neconcordanța | [regulament, art. 14.10](https://beach-please.ro/rules?lang=ro) și [politica de rambursare](https://beach-please.ro/refund-policy?lang=ro), 25.11.2026, verificat direct | A | Dacă cineva a ratat o rambursare: din inbox și din jurnalul cererilor |
| 5 | Beach, Please! · suport | Fereastra de rambursare online. Regulament: 12.07 până la 17.07.2027, 23:59. Pagina de rambursări: 13 până la 18 iulie, 23:59, iar instrucțiunile din aceeași pagină încep cu „miercuri, 14 iulie” | La fel | Niciuna dovedită | Aceleași două pagini, verificat direct | A | Ce interval e configurat efectiv în cont: se vede în contul unui cumpărător |
| 6 | Beach, Please! · ticketing | Taxe de întârziere. Regulament: 15 € și 10 €, cu termen calculat de la cumpărare. Regulamentul de Black Friday: 75 de lei pentru fiecare, cu termen calculat de la primirea e-mailului cu biletul | Regulament de campanie separat, completat printr-un act adițional care adaugă ziua de 10.11.2026 | Necunoscută | [regulament, art. 4.2 și 4.6](https://beach-please.ro/rules?lang=ro); [regulament Black Friday](https://beach-please.ro/black-friday-rules?lang=ro), 06.11.2026; verificat direct | A | Ce taxă plătește efectiv un cumpărător de Black Friday: din facturi |
| 7 | Beach, Please! · marketing, parteneri | Canale de vânzare. O întrebare frecventă îndeamnă: „Buy tickets only from tickets.beach-please.ro”. Regulamentul admite și Iabilet.ro și campaniile partenerilor. Pe 25.11, homepage-ul trimitea spre un marketplace și anunța că oferta de Black Friday e încă activă, deși regulamentul campaniei acoperă doar 06.11 și 10.11 și nu pomenește marketplace-ul | Necunoscut. Ipoteză (C): texte întreținute separat | Necunoscută | [întrebări frecvente](https://beach-please.ro/faq), [homepage](https://beach-please.ro/), [regulament Black Friday](https://beach-please.ro/black-friday-rules?lang=ro), verificat direct | A | Dacă pentru campania de pe marketplace există un regulament separat. Presa a anunțat o asemenea campanie pe 5 noiembrie (citit de agent), deci bannerul poate ține de ea: de întrebat |
| 8 | Beach, Please! · aceeași pagină, cu un an înainte | Pe 12.06.2026, pagina de rambursări arăta datele din 2025: luni, 14 iulie 2025; formular online între 16 și 20 iulie 2025. Regulamentul din aceeași zi spunea 13.07.2026 | Necunoscut. Ipoteză (C): actualizare manuală la trecerea de la o ediție la alta | Necunoscută | [arhivă, rambursări](https://web.archive.org/web/20260612085432/https://beach-please.ro/refund-policy) și [arhivă, regulament](https://web.archive.org/web/20260612081231/https://beach-please.ro/rules), capturi din 12.06.2026, verificat direct | A | Când a fost corectată pagina: nu există o captură ulterioară |
| 9 | NIBIRU · casierii, suport | Cashless. Regulament: cel mult 5000 RON la alimentare și la rambursare, rambursare doar în aceeași zi, până la închidere. Politica de rambursare: 3.000 RON la alimentare, cel mult 1.500 RON în numerar, până la ora 3:00 | Două pagini fără dată | Necunoscută | [regulament, art. 2.52 și 2.58](https://nibiru.net/legal/regulament) și [politica de rambursare](https://nibiru.net/legal/politica-de-rambursare), 25.11.2026, verificat direct | A | Ce plafon s-a aplicat la casierii în 2026: din configurarea sistemului |
| 10 | NIBIRU și banca parteneră · parteneriate | Regulamentul unui concurs, autentificat la notar, dă două ore de începere diferite: 12:00 în antet și 00:00 în art. 2.2 | Regulament redactat pentru campanie și publicat ca PDF scanat | Niciuna dovedită | [regulamentul concursului](https://cdn.nibiru.net/media/wysiwyg/Regulament%20BT.pdf), august 2026, document oficial, verificat de agent | A | Dacă a contat pentru vreo înscriere: din lista participanților |
| 11 | Festivalul și operatorul de ticketing | Regulamentul festivalului permite până la 8 rate lunare. Termenii operatorului vorbesc despre 2 sau 3 rate | Două documente ale unor firme diferite | Necunoscută | [regulament, art. 3.19](https://beach-please.ro/rules?lang=ro), verificat direct; [termenii operatorului](https://event-platform-systems.ro/terms.html), citit de agent | A, parțial citit de agent | Care document se aplică unei comenzi: de întrebat |
| 12 | Platforma de ticketing · viitorul CTO | Anunțul cere AI în suport și automatizarea muncii interne și descrie vârfuri mari de trafic la lansări. Rolul e „primul CTO”, iar platforma e la prima versiune | Un studio extern spune pe site-ul lui că a construit platforma (afirmație comercială, citit de agent) | Necunoscută | [anunțul de CTO](https://nibiru.net/cariere/cto), verificat direct | A | Cine răspunde azi la suport. Pagina echipei festivalului nu listează un asemenea rol |

### 3.2 Schimbări de program și de reguli

| # | Organizația și rolul afectat | Situația concretă | Procesul actual | Consecința observată | Sursa și data | Nivel | Necunoscut și cum se măsoară |
|---|---|---|---|---|---|---|---|
| 13 | Beach, Please! 2026 · operațiuni, suport | Headlinerul nu ajunge în seara programată. Organizatorii spun că la 21:00 aveau confirmarea că e în avion și că n-au comunicat imediat, pentru că verificau dacă mai poate ajunge. Posesorii de bilet doar pentru acea zi primesc trei variante: brățara valabilă în altă zi, conversie în abonament pentru 2027 sau bani înapoi | Banii înapoi se cer pe e-mail, cu două condiții: bilet pentru ziua respectivă și prezență. Cum au fost procesate cele trei variante nu e descris nicăieri | Organizatorii spun că e prima dată în cinci ediții când un headliner nu ajunge în ziua programată (detaliu citit de un singur agent) | [Euronews România, 10.07.2026](https://www.euronews.ro/articole/selly-explica-de-ce-playboi-carti-nu-a-ajuns-la-festivalul-beach-please-2026-vrea), presă care relatează poziția organizatorilor, verificat de agent | A pentru ce au declarat organizatorii | Câte cereri au venit și cât a durat rezolvarea: din inbox. Dacă s-a verificat de mână: de întrebat |
| 14 | Beach, Please! 2024 · producție, comunicare | Selly spune că la 13:30 au fost anunțați că show-ul va fi, cel mai probabil, anulat și că li s-a cerut să nu anunțe nimic până nu decolează piloții. Jurnalistul notează o întârziere de circa trei ore | Tăcere până la confirmare. Ce i s-a spus publicului nu apare în nicio sursă | Selly o numește „cea mai grea zi din viața mea” | [ProTV, 30.07.2024](https://www.protv.ro/articol/102233-conditiile-absurde-puse-de-travis-scott-pentru-a-performa-in-romania-selly-detalii-despre-momentul-artistului-de-la-beach-please-a-fost-cea-mai-grea-zi-din-viata-mea), presă care citează un interviu dat altui post, verificat de agent | A | Cine a cerut tăcerea |
| 15 | Beach, Please! 2025 · booking, comunicare | Cu o zi înainte de deschidere, doi artiști sunt scoși din program. Un înlocuitor e anunțat în aceeași zi | Anunț pe Instagramul festivalului | Trei surse nu menționează nicio ofertă pentru posesorii de bilete | [Radio Impuls, 08.07.2025](https://radioimpuls.ro/cine-sunt-artistii-care-si-au-anulat-concertele-de-la-beach-please-2025-in-ultimul-moment-cel-mai-mare-festival-de-la-malul-marii-incepe-maine-9-iulie-20483476), presă, verificat de agent | A | Cum au aflat aplicația, site-ul și partenerii |
| 16 | Beach, Please! și NIBIRU · testul de frecvență | În cinci ediții de festival: 6 schimbări de program documentate (niciuna găsită în 2022, una în 2023, două în 2024, una în 2025, două în 2026). Două au venit cu o ofertă documentată. Una singură a cerut o alegere pe fiecare bilet. La NIBIRU, în sezonul 2026: nicio anulare sau înlocuire de artist găsită | Presă, pagini de listare, pagini oficiale | Schimbările mici revin în fiecare an. Oferta cu alegere pe bilet e rară | [nota de cercetare 33](research/33-redteam-E-planb-frequency.md), cu sursele fiecărei schimbări, citit de agent | B | Poveștile de pe Instagram și notificările din aplicație nu se văd din afară, deci schimbările mici sunt numărate incomplet. Numărul real: din arhiva conturilor oficiale |
| 17 | NIBIRU · suport | Întrebările frecvente spun că, la anularea unui eveniment, organizatorul îl contactează pe cumpărător pe e-mail, iar acesta alege între un bilet la un eveniment similar și bani înapoi | E-mail trimis de organizator, alegere făcută de cumpărător | Niciuna dovedită | [întrebări frecvente NIBIRU](https://nibiru.net/intrebari-frecvente), verificat direct | A | Câte anulări au fost în 2026 și cum s-a strâns răspunsul fiecărui cumpărător |
| 18 | Alt organizator român, 2023 | La un alt mare festival românesc, un headliner a anulat în ziua concertului, iar biletele nefolosite pentru acea zi au fost rambursate la cerere, pe e-mail | E-mail, cu o condiție verificată de organizator | Niciuna dovedită | [Euronews România, 21.07.2023](https://www.euronews.ro/articole/the-chemical-brothers-nu-mai-vin-la-electric-castle-2023), presă, citit de agent | B | Volum și durată |
| 19 | NIBIRU · program | Trei dintre festivalurile anunțate pe 23.03.2026 (GALAXIA, NEBULA X, K-POP Days) au început cu o zi mai devreme decât în anunț. Un al patrulea și-a păstrat datele. Sezonul a durat 53 de zile, față de 46 planificate | Anunț plătit în presă, apoi site-ul | Nu rezultă că schimbarea a fost târzie sau prost gestionată | [G4Media, 23.03.2026](https://www.g4media.ro/nibiru-se-deschide-pe-16-iulie-si-anunta-startul-experientelor-verii-2026-spectacole-zilnice-cu-acces-gratuit-festivaluri-si-primii-artisti-internationali-timbaland-busta-rhymes-fat-joe-hugel-o.html) (publicitate), pentru datele anunțate; [nibiru.net](https://nibiru.net/), pentru datele din 2026; [articolul de final de sezon](https://nibiru.net/article/nibiru-incheie-primul-sezon-2026), pentru durată; verificat de agent | A | Când și cum au fost anunțați cumpărătorii |
| 20 | Beach, Please! · aplicație | Notele de versiune arată, pe 9 iulie, o corecție pentru zile greșite în line-up și pentru butoane blocate în portofel, la două zile după o reproiectare. Un utilizator reclamă date greșite de line-up | Actualizări în timpul festivalului | O recenzie negativă, izolată | [App Store](https://apps.apple.com/ro/app/beach-please/id6517347898), pagina oficială a aplicației. Anul nu e afișat; l-am dedus ca 2026 | A pentru note, B pentru recenzie | Câți utilizatori au fost afectați |

### 3.3 Branduri, talente, conținut

| # | Organizația și rolul afectat | Situația concretă | Procesul actual | Consecința observată | Sursa și data | Nivel | Necunoscut și cum se măsoară |
|---|---|---|---|---|---|---|---|
| 21 | Global Records · promo, artiști | Octombrie 2024: într-un răspuns către un influencer, relatat de presă, Head of Marketing al casei de discuri își cere scuze și spune că persoana de la promo nu s-a consultat întâi cu artiștii. Ce anume s-a promis, un collab post pe profilul unei artiste, apare doar în relatarea influencerului, necontestată | Necunoscut. Ipoteză (C): promisiuni făcute în mesaje directe, fără o aprobare înregistrată | Postarea promisă n-a mai apărut, iar subiectul a ajuns în presă | [HotNews, 27.10.2024](https://hotnews.ro/?p=1821911), presă, verificat de agent | A pentru recunoaștere, B pentru detaliile promisiunii | Cât de des se întâmplă: un singur caz e documentat. De întrebat echipa de promo |
| 22 | The Drop · creație, artiști, client | La prima campanie, creditele au patru blocuri: divizia și casa de discuri, care sunt aceeași firmă, agenția de media și clientul. Artiștii au un cuvânt de spus la fiecare prezentare. Pagina de caz nu publică rezultate | Cum circulă aprobările nu e documentat | Site-ul campaniei, al clientului, are încă footer 2024 și un text rămas, „Insert Video” | [creditele de pe IQads](https://www.iqads.ro/creatie/39804/erika-isac-x-ssg-security-gethomesafe); [comunicatul de lansare](https://www.iqads.ro/articol/68266/global-records-lanseaza-the-drop-divizia-de-proiecte-speciale-pentru-artisti-si), 30.05.2024, ambele verificate de agent; [gethomesafe.ro](https://gethomesafe.ro/), verificat direct | A | Câte runde de aprobare are o campanie: din istoricul unui proiect |
| 23 | WBT, The Drop, festivalul, stațiunea · parteneriate | Două nume apar în roluri de vânzări și parteneriate la mai multe unități: pagina festivalului le listează ca Head of Sales și Brand Partnerships, iar presa din 2023 și 2024 le dă ca șef al agenției de talente și Head of Business la The Drop | Necunoscut. Dacă rolurile sunt simultane și dacă o singură echipă acoperă toate unitățile e ipoteză (C) | Dovedește două nume comune, nu o echipă comună și nici aprobări lente | [beach-please.ro/about](https://beach-please.ro/about), verificat direct; [Adevărul, 07.07.2023](https://adevarul.ro/showbiz/vedete/cum-sa-devii-influencer-este-loc-pentru-toata-2281982.html) și [comunicatul The Drop](https://www.iqads.ro/articol/68266/global-records-lanseaza-the-drop-divizia-de-proiecte-speciale-pentru-artisti-si), verificat de agent | A pentru listări, C pentru „aceeași echipă” | Cum se ține evidența a ce s-a promis fiecărui brand: de întrebat |
| 24 | WBT, fostă GTU · agenți de talente | În 2023, șeful de atunci al agenției spunea că marcarea unui material ca reclamă e decizia brandului. Regulile s-au schimbat de atunci | Necunoscut azi | În 2026, ANPC a verificat 10 influenceri români și a găsit marcare inconsecventă. Din 27.09.2026 se aplică Decizia CNA 116/2026, o procedură de notificare pentru titularii de canale video care îndeplinesc cumulativ mai multe condiții, între ele cel puțin 100.000 de urmăritori. Decizia nu spune cum se marchează reclama | [Adevărul, 07.07.2023](https://adevarul.ro/showbiz/vedete/cum-sa-devii-influencer-este-loc-pentru-toata-2281982.html), interviu; [Digi24, 02.07.2026](https://www.digi24.ro/stiri/sci-tech/lumea-digitala/activitatea-influencerilor-verificata-de-anpc-publicitatea-nu-era-marcata-constant-70-au-creat-continut-cu-ai-fara-a-informa-3844799); [Revista Biz, 03.09.2026](https://www.revistabiz.ro/influencerii-intra-sub-lupa-cna-ce-se-schimba-pentru-creatorii-de-continut/); verificat de agent | A pentru declarație, B pentru rest | Ce canale din portofoliu intră sub decizie. Textele oficiale le-a citit un agent; de recitit înainte de a le cita |
| 25 | Festivalul · marketing, parteneri | Campanii la care oamenii trebuie să dovedească ceva. Bilet gratuit sau upgrade pentru nota 10 la bacalaureat, printr-un formular în care încarci dovada. Reducere pentru posesorii de bilete la alt festival, cu încărcarea biletului. Poartă dedicată pentru abonații unui marketplace, cu dovada activării | Formular și dovadă încărcată. Ipoteză (C): verificare făcută de un om | Necunoscută | [anunțul oficial, 10.06.2025](https://beach-please.ro/news/perfect-bac-score), verificat direct; [Zile și Nopți, 08.04.2026](https://zilesinopti.ro/2026/04/08/beach-please-wireless-festival/) și [StartupCafe, 14.05.2026](https://startupcafe.ro/selly-emag-proiecte-nibiru-beach-please-beneficii-abonati-genius-99563), citit de agent | A | Câte cereri are o campanie și cât durează verificarea: din formularul campaniei |
| 26 | Selly · marketingul festivalului | Spune că un sezon dintr-un show a costat peste 100.000 € fără profit, dar a adus un milion de euro din bilete. Nu descrie nicio metodă de măsurare | Estimare | Afirmație neverificată a părții interesate | [Panorama, 26.08.2024](https://panorama.ro/corporatia-selly-andrei-selaru-youtube-beach-please-bani/), presă, verificat de agent | A pentru afirmație | Dacă platforma de ticketing păstrează sursa fiecărei comenzi: de întrebat |
| 27 | Vidra Productions · marketingul de lansare | Linkul Apple Music de pe site-ul filmului Teambuilding 2 duce la playlistul coloanei sonore a altui film. Politica de confidențialitate are data necompletată. Data lansării apare ca 5 octombrie pe site, ca 6 octombrie într-un text de partener și ca vineri, 9 octombrie, într-o bază de date de box office, care poate reflecta doar convenția ei de raportare | Necunoscut. Ipoteză (C): pagini refăcute manual la fiecare film | Necunoscută | [vidraproductions.ro](https://vidraproductions.ro/), verificat direct; [politica de confidențialitate](https://vivalavidra.com/wp-content/uploads/2025/09/PoliticaConfidentialitate.pdf), [Revista Biz, 06.10.2026](https://www.revistabiz.ro/teambuilding-2-intra-in-cinematografele-din-toata-tara/) (conținut de partener) și [Box Office Mojo](https://www.boxofficemojo.com/year/2026/?area=RO), verificat de agent | A pentru site și PDF, B pentru date | Cine întreține paginile și de la ce sursă |
| 28 | Vidra Productions · producători | Producătoarea spune că nu există un mecanism complex de testare a scenariului. Matei Dima: „The hardest part is getting people to come to the cinema.” | Discuție într-o echipă mică, până când toți sunt mulțumiți | Niciuna dovedită | [Revista Biz, 01.10.2026](https://www.revistabiz.ro/alexandra-hash-teambuilding-2-am-simtit-securea-deasupra-capului-la-fiecare-replica-si-detaliu-tehnic/), interviu; [Films in Frame, 21.11.2023](https://filmsinframe.com/en/?p=19394), interviu; verificat de agent | A | Cum sunt înregistrate reacțiile de la vizionările de test |
| 29 | Honua Music Group · sync | Singura cale publică pentru o cerere de sync e un formular generic. Numărul de autori din roster diferă de la o sursă la alta | Formular de contact | Necunoscută | [honuamusic.com](https://www.honuamusic.com/), citit de agent | A, subțire | Cum circulă un brief de sync între Los Angeles și București |
| 30 | Global Records · conducere | Fondatorul spune că firma încearcă să pună AI peste tot. Scanarea vocii și a chipului artiștilor o descrie ca direcție de viitor, cu aprobarea lor | Decizie de conducere | Niciuna. Arată apetitul pentru AI al organizatorului | [Forbes România, 24.02.2025](https://forbes.ro/dosar-25-pentru-2025-lucian-stefan-fondator-global-records-ai-in-orice-432881), interviu, verificat de agent | A | Cum arată în practică aprobarea artistului |

### 3.4 Dovezi de industrie folosite în raport

| Ce arată | Sursa și tipul | Limită |
|---|---|---|
| Când un cap de afiș cade sau o zi se pierde, festivalurile repară cu ce au la îndemână. Opt cazuri din ultimii cinci ani; în trei s-a oferit un meniu de variante. Exemple: prin contul de la operatorul de ticketing (Lollapalooza Chile 2023), printr-un formular făcut într-un instrument generic (BeachLife 2024), pe e-mail (Electric Castle 2023), printr-o regulă de acces, fără nicio cerere (Primavera Sound 2022) | [comunicatul operatorului chilian](https://www.puntoticket.com/lollapalooza-comunicado-cliente-2023); [Patch, 13.05.2024](https://patch.com/california/redondobeach/beachlife-refunds-open-after-high-wind-cancellation); [Catalan News, 02.06.2022](https://www.catalannews.com/culture/item/the-strokes-cancel-june-3-primavera-sound-appearance-due-to-covid-19); presă și comunicate, citit de agent | În cinci cazuri, canalul e descris și nu e un instrument dedicat. În două nu e descris deloc. Problema e reală, dar se rezolvă cu unelte generice |
| Un produs de helpdesk cu AI documentează un exemplu în care agentul verifică, pornind de la data cumpărării, dacă o comandă e în termenul de 30 de zile, și poate citi comenzile clientului printr-o integrare | Documentația Zendesk, afirmație comercială, citit de agent; detaliile sunt în [nota de cercetare 33](research/33-redteam-E-planb-substitutes.md) | Nicio pagină deschisă nu descrie afișarea către client a două valori oficiale care se contrazic |
| Sponsorii măsoară puțin. În medie, 1% din bugetul de sponsorizare merge pe măsurare; 25% dintre sponsori nu cheltuie nimic pe măsurare, iar 33% nu au un cadru clar | [WFA și Lumency, noiembrie 2023](https://wfanet.org/l/library/download/urn:uuid:8a125f9e-81e2-4868-9ba8-3dcdcbe5e99a/wfa-lumency_the+evolution+of+sponsorship_nov2023.pdf), studiu de asociație, verificat de agent | Eșantion de 34 de companii multinaționale |
| Sponsorii apreciază raportul de după eveniment la fel de mult ca ajutorul la măsurarea rezultatelor: 41% îi dau nota 9 sau 10 | [IEG, sondaj 2016](https://strivesponsorship.com/wp-content/uploads/2017/08/What-sponsors-want-and-where-the-dollars-will-go.pdf), 102 răspunsuri, verificat de agent | Date vechi, în principal nord-americane |
| În martie 2024, ANPC a amendat operatorul iaBilet cu 55.000 de lei, după 124 de reclamații despre bilete nerambursate la spectacole anulate | [Economedia, 19.03.2024](https://economedia.ro/protectia-consumatorilor-a-amendat-cu-55-000-lei-platforma-iabilet-ro-pentru-ca-nu-a-rambursat-contravaloarea-unor-bilete-pentru-spectacole-anulate.html), presă, verificat de agent | Privește alt operator. Nu am verificat ce s-a întâmplat în instanță |
| După termenii pe care i-a citit o avocată la trei festivaluri românești, biletul dă acces la eveniment, nu la un artist anume | [Euronews România, 27.06.2023](https://www.euronews.ro/articole/putem-cere-banii-inapoi-daca-la-festival-nu-mai-ajunge-artistul-preferat), presă, verificat de agent | Opinia unei singure avocate. Nu e o regulă legală generală |
| CREDIDAM publică listele de fonograme neidentificate ca fișiere Excel. Declarațiile de repertoriu se tipăresc și se semnează de mână, cu termene fixe | [liste](https://credidam.ro/wp/artisti-interpreti/piese-neidentificate/) și [termene](https://credidam.ro/wp/repartitie-decembrie-2026-termene-depunere-declaratii-de-repertoriu/), documente oficiale, verificat de agent | Niciun document nu publică sume |
| La un hackathon online de media creativă din aprilie 2026, toate proiectele premiate au fost produse orientate spre public sau spre creatori; niciunul nu a fost unealtă internă | [Dataconomy, 15.05.2026](https://dataconomy.com/2026/05/15/when-ai-learns-to-feel-how-a-global-hackathon-is-defining-the-future-of-creative-media/), presă, verificat de agent | Alt organizator, alt format, articol cu ton promoțional |

---

## 4. Cele cinci challenge-uri, pe rând

Numerele din paranteze trimit la rândurile din secțiunea 3.

| Challenge | Cine are problema și când | Ce încearcă să obțină | Ce folosește azi | Unde apare fricțiunea și ce dovadă avem | Ce rezultat ar arăta o ameliorare |
|---|---|---|---|---|---|
| **01 Fans & Audience** | Cumpărătorul de bilet, din ziua plății până după eveniment | Să știe exact ce are de făcut, până când și cât îl costă dacă întârzie | Regulamentul, întrebările frecvente, Instagramul festivalului, adresa de suport | Termene și taxe pe care trebuie să le afle singur (1). Întrebări frecvente care nu le acoperă (3). Valori diferite pe pagini oficiale (4 până la 9). Mesaje care așteaptă (2) | Mesaje de suport la 1.000 de comenzi pe temele acoperite de reguli. Ponderea comenzilor care depășesc un termen |
| **02 Tools for Artists & Talents** | Artistul și managerul lui, când cineva din grup promite ceva în numele artistului. Artistul interpret, la termenele de declarare a repertoriului | Nimic promis fără acordul lui. Banii din drepturi | Mesaje directe și e-mail (ipoteză, C). Formulare tipărite și semnate de mână la CREDIDAM | O promisiune făcută fără consultarea artiștilor (21, un singur caz). Artiștii au un cuvânt de spus la fiecare prezentare (22). Testul pe listele de neidentificate a ieșit slab (6.2) | Promisiuni care implică un artist făcute fără aprobare înregistrată, cu țintă zero |
| **03 Brand Partnerships** | Oamenii de parteneriate, înainte de publicarea unui regulament de campanie și în timpul unei campanii cu dovadă | Reguli de campanie corecte din prima și cereri verificate fără muncă manuală | E-mail. Regulamente redactate pentru fiecare campanie. Formulare cu dovadă încărcată | Regulament de campanie care diferă de cel principal și e completat ulterior printr-un act adițional (6, 7). Concurs cu două ore de începere diferite (10). Campanii cu dovadă (25). Notificarea canalelor video mari la CNA, obligație nouă a titularului de canal, nu a agenției (24). Sponsorii măsoară puțin (3.4, B) | Acte adiționale publicate după lansarea unei campanii. Contradicții prinse înainte de publicare. Minute de lucru pe cerere verificată |
| **04 Live & Festivals** | Omul care răspunde la adresa de suport, tot anul. Operațiunile, în zilele în care se schimbă ceva | Un singur răspuns corect pentru fiecare bilet și o schimbare spusă la fel peste tot | Pagini de regulament separate, e-mail, Instagram, aplicația festivalului | Rândurile 1 până la 20. Cea mai densă zonă de dovezi de nivel A | Timpul până când toate paginile arată noua valoare. Contradicții nerezolvate între paginile oficiale. Timpul de răspuns la suport |
| **05 Content & Production** | Omul de marketing al unui film, în săptămâna lansării | Aceeași dată și aceleași linkuri peste tot | Pagini refăcute pentru fiecare film (ipoteză, C). Formulare de feedback cu cod QR în cinema | Link de coloană sonoră greșit, politică fără dată, dată de lansare diferită cu o zi într-un text de partener (27). Fără mecanism de testare a scenariului (28) | Linkuri greșite sau date diferite în ziua lansării, cu țintă zero |

---

## 5. Două cazuri reale și mecanismul comun

### 5.1 Cazul de zi cu zi: un bilet cumpărat de Black Friday

Tot ce urmează vine din documentele oficiale ale festivalului, citite direct pe 25.11.2026.

1. **6 noiembrie 2026.** Campania are loc numai în magazinul oficial, între 12:30 și 23:59 ([regulamentul campaniei, art. 3](https://beach-please.ro/black-friday-rules?lang=ro)).
2. **În cel mult 5 zile lucrătoare** de la confirmarea plății, biletul ajunge pe e-mail (art. 7 din același regulament).
3. **Personalizarea** se face în 7 zile. Regulamentul campaniei numără de la primirea e-mailului. Regulamentul festivalului numără de la cumpărare sau, la plata în rate, de la prima rată.
4. **După termen**, taxa e de 75 de lei, potrivit regulamentului campaniei, sau de 15 €, potrivit regulamentului festivalului.
5. **Check-in-ul online** e gratuit 30 de zile. Apoi costă 75 de lei sau 10 €, după documentul pe care îl citești.
6. **9 noiembrie 2026.** Un act adițional prelungește campania cu ziua de 10 noiembrie, între 09:00 și 23:59.
7. **25 noiembrie 2026.** Homepage-ul anunță că oferta e încă activă și trimite spre un marketplace pe care regulamentul campaniei nu-l pomenește. Presa a anunțat pe 5 noiembrie o campanie separată de Black Friday chiar pe acel marketplace ([ProTV, 05.11.2026](https://stirileprotv.ro/lil-uzi-vert-la-beach-please-de-black-friday-beach-please-si-festivalurile-nibiru-pun-vara-la-vanzare-de-la-1-leu-pe-emag.html), citit de agent), deci bannerul poate ține de ea. Regulamentul acelei campanii nu l-am găsit.
8. **Iulie 2027.** Brățară, alimentare cu o taxă de 3% care nu se rambursează, apoi rambursarea soldului în ferestrele din rândurile 4 și 5, care diferă între două pagini.

**Ce trece din mână în mână.** Valoarea unei reguli pleacă din textul juridic și trebuie să ajungă identică în pagina de regulament, în regulamentul campaniei, în pagina de rambursări, în întrebările frecvente, în configurarea contului, în e-mailul către cumpărător, în răspunsul de la suport și în pagina partenerului. Cine o duce dintr-un loc în altul nu e documentat. Ipoteza mea (C): oameni diferiți, de mână, la fiecare ediție și la fiecare campanie.

### 5.2 Cazul rar: seara headlinerului, Beach, Please! 2026

Punctele 1, 2 și 5 vin din relatarea organizatorilor, preluată de [Euronews România pe 10.07.2026](https://www.euronews.ro/articole/selly-explica-de-ce-playboi-carti-nu-a-ajuns-la-festivalul-beach-please-2026-vrea). Punctele 3 și 4 vin din relatarea jurnaliștilor. Cauza exactă diferă de la un articol la altul, deci n-o tratez ca stabilită.

1. Seara a doua de festival. La 21:00, organizatorii au confirmarea că artistul e în avion.
2. După câteva ore află că avionul nu mai poate pleca. Nu comunică imediat, pentru că verifică dacă mai poate ajunge în aceeași noapte.
3. Amânarea e anunțată printr-o postare pe Instagramul festivalului. Noua oră, 04:00 în noaptea următoare, e anunțată de Selly; articolele nu spun pe ce canal ([Euronews, 10.07.2026](https://www.euronews.ro/articole/peste-120000-de-oameni-la-beach-please-in-a-doua-seara-de-festival-playboi-carti)).
4. Artistul urcă pe scenă în jurul orei 04:00, cu o zi mai târziu decât era programat ([Euronews, 11.07.2026](https://www.euronews.ro/articole/playboi-carti-a-urcat-in-sfarsit-pe-scena-beach-please-zeci-de-mii-de-fani-au-ast)).
5. Posesorii de bilet doar pentru acea zi primesc trei variante: brățara valabilă în oricare zi rămasă, conversia în abonament pentru 2027 sau banii înapoi, ceruți pe e-mail, dacă aveau bilet pentru ziua respectivă și au fost prezenți.

| Ce circulă | De la cine la cine | De unde știm: sursă sau ipoteză |
|---|---|---|
| Informația despre artist | De la booking către conducere | Sursă: organizatorii spun că au așteptat confirmarea |
| Decizia: ce se oferă și cui | Conducerea | Sursă: trei variante, anunțate public |
| Dreptul: cine se califică | Ticketing și acces | Sursă: două condiții pentru banii înapoi. Ipoteză (C): verificate de un om |
| Tranzacția | Acces, ticketing, financiar | Ipoteză (C). Nicio sursă nu descrie cum s-au procesat variantele. Studioul care a construit platforma o descrie ca integrată cu accesul și cu sistemul cashless |
| Mesajul | Comunicare către public | Sursă: Instagram și declarații în presă |

Regulamentul actual, cel pentru ediția 2027, exclude despăgubirile la schimbări de program ([art. 16.7](https://beach-please.ro/rules?lang=ro), verificat direct), deci oferta arată ca o excepție de la regulă. În copia arhivată din 12.06.2026 a regulamentului în engleză nu am găsit o clauză echivalentă, așa că nu știu ce text era în vigoare în iulie 2026. Am deschis și captura din 06.07.2026: citită brut, nu conține textul regulamentului. Deschide-o într-un browser: [arhivă, 06.07.2026](http://web.archive.org/web/20260706145458/https://beach-please.ro/rules).

Același tipar apare și la alți organizatori: e-mail plus o condiție verificată (rândul 18), sau e-mail plus o alegere (rândul 17). Nu e o problemă pe care s-o aibă doar ei.

### 5.3 Nucleul

Ce au în comun cele două cazuri este **o valoare dintr-o regulă, de care depinde ce are de făcut sau ce primește un om cu bilet**. În cazul de zi cu zi, valoarea e un termen sau o taxă. În cazul rar, e ora unui concert și oferta care o însoțește. Azi, valoarea e scrisă în mai multe documente și ajunge să difere între ele. Când se schimbă, nimeni nu vede câți oameni sunt afectați.

Trei observații împotriva propriei mele recomandări, venite din echipele de infirmare:

- În nopțile documentate, întârzierea a ținut de hotărârea de a anunța, nu de distribuirea anunțului. Un sistem nu scoate incertitudinea din acele ore.
- Fricțiunea e scrisă chiar în regulile organizatorului. Regulamentul festivalului admite rambursarea biletului când evenimentul e reprogramat din voința organizatorului, dar numai la cerere, în 30 de zile (art. 16.33, verificat direct), iar în iulie 2026 banii înapoi au fost varianta cu cele mai multe condiții. Un drum mai scurt spre bani poate să nu fie dorit.
- Datele care contează, biletele și scanările, sunt la operatorul de ticketing. Un instrument din afară rămâne o simulare până primește un export.

### 5.4 Ce au în comun organizațiile și unde legătura e doar indirectă

- **Direct și comun:** NIBIRU, Beach, Please! și operatorul de ticketing. Același teren, aceeași platformă, o echipă de marketing comună cerută în [anunțul de Head of Marketing](https://nibiru.net/cariere/head-of-marketing) (verificat de agent), două regulamente separate.
- **Folosibil independent:** regulile ținute ca date, cu articolul și adresa din care provin. Le poate folosi oricine publică reguli și primește întrebări despre ele: festivalul, stațiunea, oamenii care scriu regulamente de campanie pentru branduri.
- **Indirect:** Global Records are același tipar în altă parte, o promisiune făcută în numele artistului fără consultarea lui, dar cu alt utilizator și alt flux. WBT și The Drop au legătură cu sistemul prin regulamentele de campanie și prin campaniile cu dovadă. Vidra are legătură cu el prin datele de lansare ale unui film.
- **Aproape absent:** Selly Media Network, ca firmă de producție, și Honua Music Group. Pentru ele n-am găsit o problemă documentată pe care acest sistem s-o rezolve. Nu forțez potrivirea.

---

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
- **De ce ar eșua.** Acces la date, la hackathon și după. Singura parte care rulează pe date publice, verificarea etichetelor, ar însemna pe scenă să auditezi talentele gazdei.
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

### 6.7 Ce rămâne când pui verdictele cap la cap

Trei agenți de infirmare, fiecare pe alt concept, au ajuns la formulări apropiate:

- la registrul de reguli: păstrează-l ca strat de bază într-un sistem mai mare, pe care nu l-a numit;
- la copilot: păstrează asistentul doar ca un canal al unui sistem care deține regulile și versiunile lor;
- la Plan B: e un modul al platformei de ticketing, adică al unui sistem pe care îl deține operatorul, nu tu; păstrează pagina fanului cât mai simplă și redu utilizarea zilnică la un card de reguli care citează articolul.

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
| Forța demo-ului | Dispare când paginile sunt corectate | Rezultat real, dar subțire | Doar pe un contract fictiv | Un asistent, ca la alte echipe | Cel mai bun moment de scenă, după părerea mea | Un calcul de termene, o modificare în direct și un conflict arătat cinstit. Momentul cel mai spectaculos e cel pe care îl tai primul |

---

## 7. Sistemul recomandat: Regula

### 7.1 Într-o propoziție, pentru un organizator de festival

Regula ține regulile festivalului tău într-un singur loc, ca date, astfel încât fiecare bilet își știe singur termenele și taxele, iar când schimbi o regulă sau programul, vezi câți oameni sunt afectați și fiecare află ce înseamnă pentru el.

### 7.2 Exemplu cap-coadă

**Faptele reale** sunt cele din secțiunea 5.1: un bilet cumpărat de Black Friday, cu termene și taxe care diferă între două documente oficiale.

**Scenariul demonstrativ** îl urmărește pe același cumpărător, cu Regula. Tot ce urmează e construit de echipă. Comenzile, biletele și scanările sunt sintetice.

1. Cumpărătorul primește un link către cardul biletului său. În prototip, linkul e un cod QR, iar comanda e una sintetică, cu o dată de cumpărare și un tip de bilet.
2. Cardul arată, calculat din data cumpărării: până când personalizează, până când face check-in, cât costă fiecare întârziere, când e scadentă ultima rată, când și unde își poate recupera soldul de pe brățară. Fiecare rând are articolul din regulament.
3. Unde două documente oficiale dau valori diferite, cardul nu alege. În panoul operatorului apare o „valoare de confirmat”. După ce un om alege, cardul o afișează.
4. Operatorul schimbă o regulă, de exemplu fereastra de rambursare. Vede câte comenzi sunt afectate, pe setul sintetic, și ce pagini oficiale mai afișează valoarea veche, pe paginile reale. Primește textul corectat pentru fiecare, în română și engleză. Cardurile se actualizează.
5. Scenariul rar: operatorul mută un concert la 04:00 și scrie o ofertă. Cardurile biletelor de o zi arată variantele. Exemplu de consecință calculată din date publice: pagina de autobuze a festivalului dă curse de întoarcere din oră în oră până la 03:00 și apoi după nevoie, până la 06:00 ([beach-please.ro/buses](https://beach-please.ro/buses), verificat direct), deci cardul avertizează că după 03:00 nu mai există un orar fix.

### 7.3 Cele cinci challenge-uri

| Challenge | Problema, cu dovada | Funcția | Rezultatul | Indicatorul | Legătura |
|---|---|---|---|---|---|
| 01 Fans & Audience | Termene și taxe pe care cumpărătorul le află singur, valori diferite pe pagini oficiale, mesaje care așteaptă (1 până la 9) | Cardul biletului: ce ai de făcut, până când și cât costă, cu articolul citat | Fiecare om primește un singur răspuns, pentru biletul lui | Mesaje de suport la 1.000 de comenzi. Ponderea comenzilor care depășesc un termen | Directă |
| 02 Tools for Artists & Talents | O promisiune făcută în numele artiștilor fără consultarea lor (21) | Același pas de aprobare, aplicat altui tip de promisiune: nimic care implică un artist nu devine public fără acordul înregistrat al echipei lui | Promisiunile au un loc în care se văd | Promisiuni fără aprobare înregistrată | Indirectă. Nu intră în cele 24 de ore |
| 03 Brand Partnerships | Regulamente de campanie care diferă de cele de bază (6, 7) sau se contrazic singure (10). Campanii în care oamenii trebuie să dovedească ceva (25) | Verificarea unui regulament de campanie față de regulile de bază, înainte de publicare. Același motor de eligibilitate, pentru cererile cu dovadă | Mai puține corecturi după lansare | Acte adiționale publicate după lansare. Minute de lucru pe cerere verificată | Modul. Verificarea regulamentului se poate arăta |
| 04 Live & Festivals | Rândurile 1 până la 20 | Registrul de reguli, schimbarea cu numărul de oameni atinși, oferta de incident | O regulă scrisă o singură dată, spusă la fel peste tot | Timpul până când toate paginile arată noua valoare. Contradicții nerezolvate între paginile oficiale | Directă. Aici aș înscrie echipa |
| 05 Content & Production | Linkuri și date de lansare care diferă între pagini (27) | Aceeași verificare de consecvență, rulată pe pagina unui film | Un singur text-sursă pentru toate canalele | Linkuri sau date greșite în ziua lansării | Indirectă |

### 7.4 Toate organizațiile

| Organizația | Utilizatorul | Nevoia documentată | Utilizarea propusă | Ce trebuie validat |
|---|---|---|---|---|
| Global Records Group | Conducerea grupului | Vrea AI aplicat peste tot (30) și lucruri care chiar pot fi folosite (postarea lui Selly) | Un singur registru de reguli pentru toate entitățile care vând aceluiași public | Cine ar deține instrumentul |
| Global Records | Promo, managementul artiștilor | O promisiune făcută fără consultarea artiștilor (21) | Pasul de aprobare pentru promisiuni făcute în numele artistului | Cât de des se întâmplă. Dacă artiștii l-ar folosi |
| NIBIRU | Suportul, casieriile | Mesaje care așteaptă (2). Reguli care diferă între pagini (9). Sezon de 74 de zile anunțat pentru 2027 | Cardul biletului și registrul de reguli | Despre ce sunt mesajele de suport. Ce plafon se aplică la casierii |
| Beach, Please! | Suportul, marketingul | Termene și taxe (1). Reguli care diferă (4 până la 8). Campanii cu dovadă (25) | Regula, în întregime | Câte comenzi plătesc taxe de întârziere. Dacă vor ca numărul să scadă |
| Event Platform Systems, în afara benzii de logo-uri | Viitorul CTO al platformei; anunțul nu numește angajatorul | AI în suport și automatizarea muncii interne (12) | Un modul al platformei, pentru orice organizator care vinde prin ea | Dacă există un export sau un API. Dacă un asistent e deja în lucru |
| Selly Media Network | Producția de conținut | Nicio problemă documentată pe care sistemul s-o rezolve direct. Legătura dintre conținut și bilete e afirmată fără metodă (26) | Niciuna directă. Măsurarea de la conținut la bilet e alt produs | Dacă atribuirea îi interesează destul cât să dea acces la comenzi |
| Vidra Productions | Marketingul de lansare | Link greșit și dată de lansare diferită cu o zi într-un text de partener (27) | Verificarea de consecvență pe paginile unui film | Cine întreține paginile |
| WBT | Agenți, implementarea campaniilor | Două nume comune cu festivalul (23). Obligația nouă de notificare la CNA îi privește pe titularii de canale, nu agenția (24) | Regulamente de campanie și campanii cu dovadă, scrise ca reguli | Cum se ține azi evidența a ce s-a promis unui brand |
| Honua Music Group | Echipa de sync | Formular generic pentru cereri (29) | Niciuna. Nu forțez o potrivire | Dacă brieful de sync e o problemă reală |
| The Drop | Creație, relația cu clientul | Artiștii au un cuvânt de spus la fiecare prezentare. Site de campanie rămas cu text provizoriu (22) | Verificarea regulamentelor de campanie. Aprobarea artistului, înregistrată | Cum circulă azi aprobările |

### 7.5 Arhitectura minimă

**Date de intrare**

- Paginile publice de reguli ale celor două branduri, salvate ca instantanee cu oră.
- O comandă: data cumpărării, tipul biletului, numărul de rate. Sintetică în prototip.
- Programul: artist, scenă, zi, oră.
- Un fișier de scanări la intrare, sintetic, pentru scenariul de incident.
- Orarul public al curselor de întoarcere, pentru avertismentul din același scenariu.
- Decizia operatorului.

**Obiectele principale**

- **Regulă:** cheie, valoare tipizată, ediție, sursă (adresă, articol, fraza exactă), stare (confirmată sau în conflict).
- **Card:** obligațiile și drepturile unui bilet, calculate din reguli și din comandă.
- **Schimbare:** ce se modifică, valoarea veche și cea nouă, câte comenzi afectează, ce pagini mai arată valoarea veche.
- **Ofertă:** variante, reguli de eligibilitate, termen. Folosită la incidente și la campaniile cu dovadă.
- **Cerere:** bilet, varianta aleasă, stare, motiv.
- **Jurnal:** ce s-a schimbat, când și cine a aprobat.

**Fluxul:** instantaneu, extragere, confirmare de către un om, card, schimbare, previzualizare, publicare, cerere, export.

**Rolul AI**

1. Extrage reguli din text juridic, în română și engleză.
2. Redactează textul corectat pentru fiecare pagină și canal, pornind de la înregistrare.
3. Opțional, leagă o întrebare scrisă liber de rândul potrivit din card. Răspunsul rămâne rândul din card, nu un text generat.

**Reguli deterministe, fără AI**

- Fraza-sursă a unei reguli trebuie să se regăsească exact în instantaneu. Altfel regula e respinsă.
- Termenele și taxele de pe card se calculează din data cumpărării. La plata în rate, termenul de check-in curge de la achitarea ultimei rate (art. 4.5), iar pentru biletele de campanie se aplică regulile campaniei.
- Comparația valorilor normalizate între pagini.
- Numărul de comenzi afectate de o schimbare, eligibilitatea, costul în cel mai rău caz, exporturile.
- Orele și sumele din texte se inserează din înregistrare. Modelul nu le scrie.

**Decizii umane**

- Care valoare e corectă când două pagini diferă.
- Ce se schimbă și ce se oferă.
- Aprobarea fiecărui text înainte de publicare.
- Cererile marcate „are nevoie de un om”.

**Rezultate exportabile:** textele corectate pe pagini și canale, jurnalul schimbărilor și, pentru incidente, trei fișiere CSV: brățări de revalidat, abonamente de emis, rambursări de plătit.

### 7.6 AI: un exemplu și ce se întâmplă când greșește

**Intrare** (art. 14.10, prescurtat, din regulamentul Beach, Please!): rambursarea soldului se poate cere la ghișeele de la intrarea principală în data de 12.07.2027, în intervalul orar 12:00 până la 20:00.

**Ieșire**

```json
{
  "cheie": "rambursare_bratara.la_fata_locului.luni",
  "tip": "interval_orar",
  "valoare": { "data": "2027-07-12", "de_la": "12:00", "pana_la": "20:00" },
  "editie": "Beach, Please! 2027",
  "sursa": {
    "url": "https://beach-please.ro/rules?lang=ro",
    "articol": "14.10",
    "fraza": "în data de 12.07.2027, în intervalul orar 12:00"
  },
  "stare": "in_conflict",
  "conflict_cu": {
    "url": "https://beach-please.ro/refund-policy?lang=ro",
    "valoare": { "data": "2027-07-12", "de_la": "08:00", "pana_la": "21:00" }
  }
}
```

**Ce face cardul cu această regulă.** Pe rândul „Recuperarea soldului, luni” nu alege una dintre valori. Arată că două pagini oficiale dau ore diferite, cu adresele lor, și trimite cazul în panoul operatorului.

| Situația | Ce face sistemul |
|---|---|
| Modelul extrage greșit | Fraza-sursă nu se regăsește în instantaneu, deci regula e aruncată. Regulile noi rămân neconfirmate până le aprobă un om. Setul de test e format din contradicțiile deja cunoscute, din rândurile 4, 5, 6, 7 și 9 |
| Lipsesc date | Comandă negăsită sau dată lipsă: cardul spune ce nu poate calcula și de ce. La incidente, cererea ajunge la „are nevoie de un om”. Nimic nu e respins automat |
| Două surse se contrazic | Cardul le arată pe amândouă, nu calculează nimic pe baza lor și cere o decizie |
| Modelul redactează prost un text | Niciun text nu pleacă fără aprobare. Orele și sumele vin din înregistrare, nu din model |

### 7.7 Ce se construiește, ce se simulează, ce cere un pilot

| În cele 24 de ore, real | Simulat, spus deschis pe ecran | Abia într-un pilot |
|---|---|---|
| Registrul de reguli, completat din paginile publice ale celor două branduri, și extragerea cu AI dintr-un document nou, cu semnalarea conflictelor | Comenzile, biletele, scanările și regulamentul de campanie folosit pe scenă | Export sau API din platforma de ticketing |
| Cardul biletului, cu termene și taxe calculate din data cumpărării | Trimiterea cardului pe e-mail | Cardul trimis în e-mailul real de confirmare |
| Schimbarea unei reguli: comenzi afectate, pagini rămase în urmă, texte corectate | Publicarea în paginile și canalele reale, arătată ca previzualizare | Măsurarea efectului asupra suportului și a taxelor de întârziere |
| Oferta de incident, cu coadă și exporturi | Plățile | Revalidarea reală a brățărilor |

### 7.8 Avantajul care poate crește în timp

- **Regulile ca date** devin sursa din care răspunde suportul și, mai târziu, asistentul AI cerut în anunțul de CTO. Fiecare ediție și fiecare campanie adaugă versiuni, deci se poate reconstitui ce regulă era în vigoare la o dată anume. Azi, paginile nu au dată sau versiune.
- **Efect de platformă.** Dacă platforma de ticketing ajunge să fie folosită și de alți organizatori, cum spune anunțul de CTO, modulul vine cu ea.
- **Precedente.** Fiecare schimbare și fiecare ofertă lasă o înregistrare: ce s-a decis și câți oameni au fost afectați.

Condițiile fără de care avantajul nu există: un om care deține registrul, un export din ticketing, dorința organizatorului ca întârzierile și întrebările să scadă. Niciuna nu e confirmată azi.

---

## 8. Decizia

### 8.1 Challenge-ul

**04 · Live & Festivals.** Trei motive:

1. Acolo e cea mai densă zonă de dovezi de nivel A, iar cele mai multe sunt documente citite direct.
2. Doi dintre cei patru organizatori numiți de Selly sunt un festival și o stațiune cu festivaluri, iar platforma lor de ticketing își caută primul CTO.
3. Descrierea challenge-ului, înainte de show, în timpul lui și după, acoperă drumul unui bilet de la cumpărare la rambursarea soldului.

### 8.2 Pitch-ul pentru formular

> Regula turns festival rules into data: every ticket knows its own deadlines, fees and options, and stays right when a rule or the line-up changes.

Are 146 de caractere. Limita formularului e 160.

Pitch-ul promite „options” și „the line-up changes”, adică oferta de incident. Dacă intrați în doi sau știți deja că o veți tăia, trimiteți varianta de mai jos, care are 122 de caractere:

> Regula turns festival rules into data: every ticket knows its own deadlines and fees, and stays right when a rule changes.

### 8.3 Demo live, gândit pentru trei minute

Pagina spune doar că finaliștii fac un demo live scurt. Durata reală și felul în care sunt aleși finaliștii se află din regulament. Pregătește și o variantă de 90 de secunde. Jumătate se întâmplă pe telefonul unui jurat, jumătate pe panoul altuia.

| Timp | Ce se vede | Ce spui |
|---|---|---|
| 0:00 până la 0:20 | Un singur slide: un bilet, două proceduri cu termen, trei taxe posibile, cel mult opt rate | „Atât trebuie să țină minte cineva care cumpără un bilet la voi. Totul e din regulamentul vostru public.” |
| 0:20 până la 0:55 | Juratul A scanează codul QR, alege un tip de bilet și o dată de cumpărare. Cardul lui apare: termene calculate, taxe, articolul din regulament la fiecare rând | Nimic. Lasă-l să citească |
| 0:55 până la 1:35 | **Juratul B schimbă o condiție** în panoul operatorului: modifică o taxă. Vede câte comenzi sunt afectate. Cardul de pe telefonul lui A se schimbă | „Acum o regulă stă într-un singur loc. Restul o citesc de acolo.” |
| 1:35 până la 2:20 | **Momentul care vă deosebește.** Lipești în panou un regulament de campanie inventat de voi, cu altă taxă și alt fel de a număra termenul. Sistemul extrage regulile, cu fraza din care provine fiecare, și arată pe card ambele valori, una lângă alta, în loc să aleagă. Juratul B decide. Cardul se actualizează | „Când două documente spun lucruri diferite, sistemul nu ghicește. Întreabă.” |
| 2:20 până la 2:45 | Dacă ați construit-o: juratul B mută un concert la 04:00 și scrie o ofertă. Vede câte bilete acoperă și cât costă în cel mai rău caz | „Decizia e a voastră. Sistemul vă arată cât costă înainte s-o anunțați.” |
| 2:45 până la 3:00 | Un ecran cu două coloane: ce e real, ce e sintetic | „Regulile sunt ale voastre, reale. Comenzile și campania sunt inventate. Ne trebuie un export ca să măsurăm.” |

Patru reguli pentru demo:

- **Contradicțiile gazdei nu se arată pe ecranul mare.** Înainte de demo alegi tu valorile, ca un operator, iar pe scenă arăți registrul curat. Conflictul îl arăți pe regulamentul de campanie inventat de voi. Lista contradicțiilor reale o predai tipărită, după demo, ca listă de lucru.
- **Alege dinainte regula pe care o modifică juratul B.** Aproape toate termenele și taxele au azi valori diferite între paginile gazdei (rândurile 4 până la 6). Folosește o valoare pe care n-am găsit-o contrazisă în alt document, de exemplu taxa de check-in la fața locului (art. 4.7), și arată paginile rămase în urmă doar ca număr, fără adrese.
- **Ai o înregistrare video de rezervă** și o variantă care rulează local, pe hotspot.
- **Întreabă un mentor în prima oră** dacă reconstituirea nopții din iulie e binevenită. Dacă nu, folosești un artist fictiv și un festival fictiv, cu aceleași reguli reale.

### 8.4 Planul de construcție

Pentru o echipă de trei: un om pe reguli și extragere, unul pe calcul și pe panoul operatorului, unul pe card și pe demo. Stackul pe care îl folosești deja la platforma ta de evenimente, Next.js cu Supabase și actualizări în timp real, e suficient.

| Interval | Ce se face | Pe drumul critic |
|---|---|---|
| Înainte de eveniment | Citești regulamentul de pe Discord. Dacă permite, salvezi instantanee cu oră ale paginilor publice, pentru că se pot schimba, scrii regulamentul de campanie inventat și pui pe hârtie scenariul și structura datelor. Niciun cod până nu știi dacă e voie | Nu |
| Orele 0 până la 2 | Îngheți lista de funcții. Schelet de aplicație, model de date, 500 de comenzi sintetice | Da |
| Orele 2 până la 6 | Regulile de bază, introduse într-un tabel, fiecare cu articolul și adresa ei | Da |
| Orele 4 până la 10, în paralel | Cardul biletului: calculul termenelor și al taxelor din data cumpărării și din rate, pe mobil, cu cod QR | Da |
| Orele 8 până la 13 | Modificarea unei reguli: comenzi afectate, actualizarea cardurilor în timp real | Da |
| Orele 10 până la 15 | Extragerea cu AI dintr-un document lipit, cu verificarea frazei-sursă, și afișarea ambelor valori când documentul contrazice regula de bază | Da |
| Orele 15 până la 19 | Oferta de incident: eligibilitate, previzualizare, coadă, exporturi | Nu |
| Orele 19 până la 22 | Rulare cap-coadă, cazurile-limită, trei repetiții, înregistrarea de rezervă | Da |
| Orele 22 până la 24 | Rezervă | Nu |

**Drumul critic:** regulile ca date, cardul biletului, modificarea unei reguli cu actualizare în timp real și extragerea dintr-un document lipit. Ultima e singurul loc în care AI-ul se vede pe scenă, deci nu o tăia.

**Primul lucru pe care îl tai dacă rămâneți în urmă:** oferta de incident. E momentul cel mai spectaculos, dar testul de frecvență spune că e și partea cel mai rar folosită. **Al doilea:** extragerea automată din toate paginile publice. Cele vreo 25 de reguli de bază le introduci de mână; numărul e estimarea mea.

Dacă sunteți doar doi, pornești fără oferta de incident.

### 8.5 Pilotul

- **Utilizatorul real:** omul care răspunde la adresa de suport. Nu știu cine e: pagina echipei festivalului nu listează un asemenea rol.
- **Procesul de referință:** ultimele 200 de mesaje de suport, clasificate pe teme, și numărul de comenzi care au plătit taxe de întârziere la ediția 2026.
- **Pilotul:** patru săptămâni în perioada de vânzare, fără să aștepți un festival. Jumătate dintre comenzile noi primesc cardul într-un e-mail separat, trimis după exportul zilnic al comenzilor, jumătate nu. Export manual din ticketing, nicio integrare. Cardul pus chiar în e-mailul de confirmare cere acces la platformă și rămâne pentru etapa următoare.
- **Indicatori:** mesaje de suport la 1.000 de comenzi, în cele două grupuri. Ponderea comenzilor care depășesc un termen. Răspunsuri greșite pe un set de 50 de întrebări etichetate de echipa lor. La prima schimbare de regulă din perioadă: timpul până când toate paginile arată noua valoare.
- **Pentru oferta de incident:** o simulare pe hârtie, cu exportul din iulie 2026, nu un pilot. Altfel aștepți un an până apare un caz.

Pragurile de mai jos sunt propunerile mele. Nu vin din date.

- **Continui dacă** grupul cu card trimite vizibil mai puține mesaje pe temele acoperite, dacă setul de 50 de întrebări nu are niciun răspuns greșit și dacă organizatorul confirmă că vrea ca întârzierile să scadă.
- **Te oprești dacă** sub o cincime din mesajele de suport privesc termene, taxe, rate sau rambursări, dacă exportul din ticketing nu se poate obține sau dacă taxele de întârziere sunt un venit pe care nimeni nu vrea să-l micșoreze.

### 8.6 Trei întrebări pentru organizatori, înainte să scrii cod

Toate cer un exemplu de muncă trecută, nu o părere.

1. **„Îmi puteți arăta ultimele 200 de mesaje primite la adresa de suport, fără date personale?”** Vrei să vezi despre ce sunt și cine le răspunde.
2. **„Care a fost ultima modificare de regulă, de preț sau de dată pe care a trebuit s-o faceți în mai multe locuri?** De exemplu actul adițional de la Black Friday. Pot vedea lista locurilor și ordinea în care au fost actualizate?”
3. **„Cum au fost procesate cererile de după noaptea de 9 iulie 2026?** Câte au fost, prin ce au trecut și când s-a închis ultima? Și ce fișier primește azi cineva din echipă din platforma de ticketing pentru o zi de festival?”

Separat, o întrebare de regulament, care nu ține de produs: **„Unde este textul regulamentului și al cui este codul scris în cele 24 de ore?”** Cere răspunsul în scris.

### 8.7 Verdictul meu

**Ce aș construi.** Regula: registrul de reguli ca fundație, cardul biletului ca utilizare de zi cu zi, modificarea unei reguli ca moment în care intervine juriul, afișarea ambelor valori la un conflict ca moment care vă deosebește și oferta de incident ca scenariu suplimentar, primul de tăiat. Nu ca produs de sine stătător, ci ca modul propus pentru platforma lor de ticketing.

**Ce presupuneri ar putea răsturna alegerea.** Patru, în ordinea riscului:

1. Că o parte mare din mesajele de suport privește termene, taxe, rate și rambursări. E dedusă din ce lipsește în paginile lor, nu măsurată.
2. Că organizatorul vrea ca întârzierile și întrebările să scadă. Indiciile din note înclină împotrivă: taxele de întârziere sunt facturate de o firmă separată, banii înapoi au fost mereu varianta cu cele mai multe condiții, iar taxa de 3% la alimentare nu se rambursează.
3. Că juriul premiază o unealtă de operațiuni.
4. Că nu au deja un asistent în lucru. Un agent a observat pe site-ul stațiunii o referință tehnică la un furnizor românesc de asistenți AI. Nu se vede la ce e folosit.

**Cele mai ieftine teste, pe rând.**

- Pentru prima: întrebarea 1, pusă azi pe Discord.
- Pentru a doua: întreabă un mentor, față în față, câte taxe de întârziere s-au facturat la ediția 2026.
- Pentru a treia: citește canalul de regulament și întreabă un mentor în prima oră ce fel de proiecte vor să vadă în finală.
- Pentru a patra: întreabă direct ce folosesc azi la suport.

Fii pregătit ca primele două să rămână fără răspuns înainte de 3 decembrie. Într-un Discord public cu câteva zeci de membri e posibil să nu primești nici mesaje de suport, nici cifre despre taxe.

**Dacă prima presupunere pică, nu construi Regula.** Atunci cere la început un set de date, comenzi și trafic, și decide pe loc între ce spune anunțul de CTO că vor: suport, pricing sau detectarea fraudelor. Fără date, niciuna dintre ele nu se poate arăta cinstit. E concluzia infirmărilor la copilot, la registrul de brand și la Plan B. Concluzia comună tuturor celor cinci rămâne cea din secțiunea 6: doar ca modul.

**Ce nu acoperă acest raport.** Am căutat probleme documentate, deci am ajuns la operațiuni. Nu am căutat idei noi care le aduc venit organizatorilor: pachete, upgrade-uri, beneficii de la sponsori, revânzare oficială. Câteva indicii există în note. Selly a spus că un pachet de bilet plus tren a fost luat în calcul și e greu de făcut (Economedia, 07.11.2025, citit de agent). Primarul stațiunii vorbea în 2026 despre mult mai puține locuri de cazare decât participanți (ProTV, 26.06.2026, citit de agent). Dacă vrei un produs care aduce bani, nu doar ordine, acela e un al doilea exercițiu, cu mai puține dovezi și mai mult risc.

**Pentru formular, la „Something you built”.** Pune [nxtlvl.events](https://nxtlvl.events/): e o platformă de evenimente, deci vorbește pe limba lor, și răspunde azi. Celelalte două linkuri le alegi tu. Atenție: clawver.app duce azi spre o pagină de acces, nu spre produs.

---

## 9. Limitele acestui raport

- **Recomandarea s-a schimbat pe parcurs.** Prima versiune recomanda Plan B. O recenzie independentă a observat că era singurul concept pe care nu încercase nimeni să-l infirme, iar testul de frecvență care a urmat l-a redus la un scenariu. Regula este, în conținut, același concept cu prioritățile inversate. În forma veche a fost atacată de doi agenți și a primit verdictul „doar ca modul al platformei de ticketing”. În forma reordonată nu a mai trecut printr-o încercare de infirmare.
- **Am căutat probleme documentate, deci am ajuns la operațiuni.** Nu am căutat idei noi care le aduc venit organizatorilor. Acela e un exercițiu separat, cu mai puține dovezi și mai mult risc.
- **Bugetul de căutare al agenților s-a epuizat în primele două rulări.** Câteva direcții au rămas slab acoperite: cum a decurs efectiv sezonul NIBIRU 2026, reclamațiile participanților, acțiunile autorităților legate de stațiune. Faptul că n-am găsit nimic acolo nu înseamnă că nu există nimic.
- **Agenții au citit paginile printr-un instrument care rezumă.** Valorile exacte le-am reverificat pe textul brut doar unde scrie „verificat direct”. Dintre cele 57 de afirmații trecute prin a doua verificare, 30 au fost confirmate exact, 21 confirmate în substanță, cu corecturi de formulare, 5 doar parțial și una a rămas inaccesibilă. Niciuna n-a fost respinsă cu totul.
- **Prima versiune a raportului avea 19 formulări care spuneau mai mult decât sursele, dintre care două grave.** Le-am corectat pe cele semnalate. Cea mai importantă: nicio sursă nu descrie cum au fost procesate cele trei variante din iulie 2026. A doua recenzie a mai găsit două formulări care spuneau mai mult decât dovezile și câteva greșeli mai mici. Le-am corectat și pe acestea. Textul de față, cu ultimele corecturi, nu a mai trecut printr-o a treia recenzie.
- **Ce n-am putut deschide:** canalul de regulament de pe Discord, un profil de presă de specialitate despre grup (blocat), profilurile de LinkedIn ale angajaților, registrul comerțului, conturile de Instagram și notificările din aplicații.
- **Linkuri.** Din cele 88 de adrese cu link din raport, 86 răspund normal la o cerere automată făcută azi. Două răspund cu refuz: o pagină de ajutor Eventbrite și un articol Wall-Street.ro. Agenții le-au citit pe alte căi. Eu nu le-am deschis. Răspunsurile se schimbă de la o oră la alta: la o verificare anterioară, alte două pagini de ajutor au refuzat și ele.
- **Nu am date interne.** Costul, frecvența și volumul de suport sunt necunoscute peste tot în raport. Unde apar cifre, sursa e lângă ele. Cifrele din scenariul demonstrativ sunt sintetice.
- **Referințele legale** (decizia CNA, regulile despre rambursări) sunt orientative. De recitit pe sursa oficială înainte de a le folosi.
- **Legăturile de proprietate dintre firme** vin din presă și din declarații, nu din registru.

## Arhiva de cercetare

Toate notițele sunt în folderul [research](research/), cu surse, date și interogările rulate.

| Fișiere | Conținut |
|---|---|
| [00-evidence-digest.md](research/00-evidence-digest.md) | Indexul dovezilor, cu identificatori. Secțiunea M conține citirile mele directe |
| 01 până la 12 | Câte o notă pentru hackathon, grup, fiecare organizație și colaborările dintre ele |
| 20 până la 24 | Dovezi de industrie și produse existente, pe fiecare challenge |
| 30-verify | Verificarea adversarială a 57 de afirmații |
| 31-redteam | Încercarea de a infirma primele patru concepte, cu testele reale |
| 32-ideas | Ideile celor doi agenți care n-au văzut conceptele mele |
| 33-redteam-E | Infirmarea conceptului Plan B: produse existente și testul de frecvență |
| tmp-b | Fișierele Excel CREDIDAM descărcate pentru testul din secțiunea 6.2 |

