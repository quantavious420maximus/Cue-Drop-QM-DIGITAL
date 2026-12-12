# HACKSTAGE 2026 · Raport de cercetare și strategie de produs

**Autor:** Andru Botezatu · **Data cercetării:** 25 noiembrie 2026 · **Document de lucru pentru echipă** · **Punct de plecare:** https://hackstage.ai/ · **Versiunea 2**, rescrisă după o recenzie independentă și după infirmarea conceptului recomandat inițial.

**Cum am lucrat.** Cercetarea am făcut-o cu agenți AI, pe care i-am coordonat eu: doisprezece pe organizații, cinci pe industrie și pe produsele existente, nouă pe verificare, infirmare și idei independente. Au urmat două runde de recenzie independentă a raportului și încă o rundă de infirmare, pe conceptul pe care îl recomandasem inițial. Valorile exacte din paginile oficiale marcate „verificat direct” au fost citite pe textul brut al paginilor, nu prin rezumate.

**Cum citim dovezile**

- **A** = problemă confirmată de organizație sau vizibilă într-un document operațional al ei. Include declarații ale organizației relatate de presă. Unde un detaliu vine de la jurnalist sau de la un terț, rândul o spune.
- **B** = problemă arătată la nivel de industrie sau relatată de terți, cu relevanță plauzibilă, dar nedovedită, pentru organizație.
- **C** = ipoteză. Are nevoie de interviu, date interne sau experiment.
- **Verificat direct** = valoarea exactă a fost citită azi pe textul brut al paginii.
- **Verificat de agent** = un agent a deschis pagina printr-un instrument care rezumă, iar un al doilea a reverificat afirmația, cu instrucțiunea de a răspunde „nesusținut” când nu vede pasajul.
- **Citit de agent** = un singur agent a deschis sursa. Afirmația nu a trecut prin a doua verificare.
- O contradicție între două documente dovedește contradicția. Nu dovedește bani pierduți. Unde lipsesc date despre cost sau frecvență, scriu cum s-ar măsura.

---

## 0. Recomandarea

**Ce aș construi: „Regula”** (nume de lucru).
Regulile unui eveniment, ținute ca date, astfel încât fiecare bilet își știe singur termenele, taxele și opțiunile, iar când organizatorul schimbă o regulă sau programul, vede câți oameni sunt afectați și fiecare află ce înseamnă schimbarea pentru biletul lui.

**La ce challenge aș înscrie echipa: 04 · Live & Festivals.** Pagina cere o singură alegere.

**Cum am ajuns aici, spus cinstit.** Am testat cinci concepte. Fiecare a primit un agent cu sarcina de a-l infirma și un test real. Niciunul n-a rezistat ca produs de sine stătător. Trei verdicte merg în aceeași direcție, fără să spună același lucru. La copilot: doar ca un canal al unui sistem care deține regulile și versiunile lor. La registrul de reguli: un strat de bază într-un sistem mai mare, nenumit. La Plan B: un modul al platformei de ticketing, adică al unui sistem pe care îl deține operatorul, nu noi. Că e vorba de același sistem e lectura mea. Regula este felia pe care o putem construi din afară. În conținut, e Plan B din prima versiune a raportului, cu prioritățile inversate, deci verdictul „doar ca modul” i se aplică și ei. Nimic din ea nu e nou în lume. Pariul e pe potrivirea cu ce le lipsește organizatorilor, nu pe noutate.

**Cele mai puternice dovezi locale**

1. **Un bilet vine cu termene și taxe pe care cumpărătorul trebuie să le afle singur.** La Beach, Please! 2027: personalizare în 7 zile, care nu mai poate fi modificată; check-in online gratuit în 30 de zile; apoi 15 € pentru personalizare întârziată, 10 € pentru check-in online întârziat și 15 € pentru check-in la fața locului, taxe care se cumulează; plată în cel mult 8 rate ([regulament, art. 3.19 și 4.2 până la 4.8](https://beach-please.ro/rules?lang=ro), verificat direct). Întrebările despre acești pași lipsesc din paginile de întrebări frecvente ale ambelor branduri (citit de agent). În schimb, pagina NIBIRU conține întrebarea „Am scris pe mail și încă nu am primit răspuns. Ce fac?” și spune că rambursările pot dura mai mult în perioadele aglomerate, cu termen final 1 octombrie ([întrebări frecvente NIBIRU](https://nibiru.net/intrebari-frecvente), verificat direct).
2. **Documentele oficiale se contrazic, iar asta se repetă de la o ediție la alta.** Regulamentul Beach, Please! 2027 și pagina lui de rambursări dau ore și ferestre diferite pentru aceeași operațiune: luni, 12 iulie 2027, între 12:00 și 20:00 într-un loc și între 08:00 și 21:00 în celălalt; online, 12 până la 17 iulie într-un loc și 13 până la 18 iulie în celălalt ([regulament, art. 14.10 și 14.13](https://beach-please.ro/rules?lang=ro); [politica de rambursare](https://beach-please.ro/refund-policy?lang=ro); verificat direct). Pe 12 iunie 2026, cu patru săptămâni înainte de ediția 2026, copia arhivată a paginii de rambursări arăta încă datele din 2025 ([arhivă, rambursări](https://web.archive.org/web/20260612085432/https://beach-please.ro/refund-policy); [arhivă, regulament](https://web.archive.org/web/20260612081231/https://beach-please.ro/rules); verificat direct, cu valorile exacte consemnate în indexul dovezilor). Deschidem cele două linkuri de arhivă într-un browser înainte să folosim argumentul în fața organizatorilor.
3. **Organizatorul spune singur ce caută.** Anunțul de CTO de pe nibiru.net spune că platforma de ticketing e deja live pentru Beach, Please! și NIBIRU, că trebuie să devină alegerea tuturor evenimentelor din țară și că rolul presupune AI în recomandări, pricing, suport, detectarea fraudelor și automatizarea muncii interne ([nibiru.net/cariere/cto](https://nibiru.net/cariere/cto), anunț de job, verificat direct). Selly a scris pe LinkedIn, pe 24.11.2026, că HACKSTAGE e organizat de Nibiru, Selly Media Network, Global Records Group și Beach, Please! și că invitația e pentru ceva care chiar poate fi folosit în industrie ([postarea](https://ro.linkedin.com/posts/andreiselaru_hackstage-hackathon-ai-activity-7530903297856212992-TriL), verificat direct).

**Care a fost recomandarea mea inițială și de ce am retras-o.** Prima versiune a acestui raport recomanda „Plan B”: un instrument pentru noaptea în care se schimbă programul, pornind de la seara din iulie 2026 în care headlinerul n-a ajuns, iar posesorii de bilet de o zi au primit trei variante. Plan B a picat testul de frecvență: în cinci ediții Beach, Please! și un sezon NIBIRU, agentul a găsit o singură schimbare de program cu ofertă care cere o alegere pe fiecare bilet (secțiunea 6.5). Plan B rămâne în raport ca scenariu de demo, nu ca produs.

**Ce am respins**

- **Doar un detector de contradicții între documente.** După aprecierea agentului de infirmare, partea vizibilă se reproduce în circa zece minute cu un asistent AI generic, iar unele produse de helpdesk o vând deja. Pe scenă ar arăta ca un audit făcut gazdei.
- **Un radar de drepturi neîncasate la organismele de gestiune colectivă.** Testul pe listele publice a dat 21 de rânduri plauzibile din 13.239 la CREDIDAM. Sumele nu sunt publicate, iar pasul de revendicare aparține societăților.
- **Un registru de livrabile pentru branduri.** Aproape tot ce face există deja în produse aflate pe piață, iar prototipul ar avea nevoie de contracte pe care nu le avem.
- **Un copilot pentru ziua de lansare a biletelor.** Protecția la trafic există deja. Ce rămâne e un asistent de reguli, pe care îl vor construi și alții.
- **Plan B ca produs.** Explicația e mai sus.

**Ce nu știu și contează**

- Despre ce sunt, de fapt, mesajele care ajung la suport și câte comenzi plătesc taxe de întârziere. Sunt date interne.
- Dacă organizatorul vrea mai puține taxe de întârziere. Fricțiunea poate fi intenționată.
- Regulamentul, juriul și criteriile de jurizare. Nu sunt publice. Proprietatea asupra proiectului nu e confirmată nicăieri pe site.
- Dacă juriul premiază unelte interne. La singurul hackathon de media creativă din 2026 pentru care am găsit criterii publicate (online, alt organizator, relatat într-un articol cu ton promoțional) au câștigat doar produse orientate spre public sau spre creatori (B).

**Intrăm sau nu**

Raportul răspunde mai ales la „cum”. La „dacă”, părerea mea:

- **Intrăm dacă** regulamentul de pe Discord sau un răspuns scris confirmă că proiectul și codul rămân ale noastre, dacă echipa e completă până pe 3 decembrie și dacă ne asumăm drumul și cazarea pentru o șansă la premiu și pentru întâlnirea cu oamenii care construiesc platforma de ticketing.
- **Nu intrăm dacă** regulamentul îi cedează organizatorului ce construim, dacă echipa nu e completă sau dacă reiese că mesajele lor de suport nu sunt despre reguli și nici nu primim un set de date cu care să lucrăm.

Oferta de job de pe pagină nu numește angajatorul, rolul sau tipul de contract. N-o punem în calcul până nu aflăm mai mult.

**De făcut până joi, 3 decembrie, la 23:59**

1. Intrăm pe Discordul lor și citim canalul „regulament”. Invitația de pe site duce direct acolo, dar textul nu se vede fără cont.
2. Confirmăm cine vine: toată echipa trebuie să fie fizic la București pe 7 și 8 decembrie, iar singur nu se poate înscrie nimeni.
3. Punem pe Discord, de pe acum, întrebările 1 și 2 din secțiunea 8.6 și întrebarea despre proprietatea codului. Întrebarea 3, despre noaptea din iulie, o păstrăm pentru un mentor, față în față, în prima oră a evenimentului.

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

- **Regulament, termeni, confidențialitate, juriu, criterii.** Au fost probate 14 adrese posibile (regulament, rules, terms, termeni, privacy, faq, jury și altele). Toate dau 404.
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

