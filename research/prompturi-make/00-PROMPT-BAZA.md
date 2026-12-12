# Prompt 0 · Baza aplicației (trimite-l primul în Figma Make)

Construiește o aplicație web React numită **Cue Drop**: o platformă de operare pentru festivaluri de muzică (Event Control pentru organizatori, aplicația Frontrow pentru fani, un studio de creație AI, magazin de bilete). Toată interfața e în **limba română**, cu diacritice corecte (ș, ț cu virgulă). În acest prompt construiești doar **baza**: sistemul de design, layoutul comun și navigarea. Paginile vin în prompturile următoare, câte un grup pe rând. Fără backend: datele sunt demo, scrise direct în componente, iar butoanele care nu duc la altă pagină arată o notificare scurtă „Demo: acțiunea nu e conectată încă”.

## 1. Sistem de design (folosește exact valorile acestea, ca variabile CSS sau tokens)
Temă întunecată, numită „Titanium Dark”.
- **Fundal pagină:** #10171F. **Fundal bara laterală:** #0F161E.
- **Suprafețe (carduri, panouri):** #18212B (principal), #1C2531, #202A35. **Suprafață ridicată / hover:** #303B47. **Bordură:** rgba(255,255,255,0.08).
- **Accent principal (cyan):** #00B8EB pentru butoane principale, cu text #04202B pe ele. **Accent text / linkuri active:** #4FD0F5. **Fundal accent discret:** #1A4659 și #1C3C4D (pastile, tab activ).
- **Succes / stabil:** #66D6AA. **Atenție:** #F4C784 (fundal pastilă: rgba(244,199,132,0.12)). **Pericol (Evacuare):** roșu închis cu bordură roșie, text roșu deschis.
- **Text:** principal #F2F5FA, secundar #C5D0DD, discret #A4B3C5, foarte discret #6B7C90.
- **Font:** Inter (Google Fonts), greutăți 400, 500, 600, 700. Mărimi: 11, 12, 12.5, 13 (text de bază), 13.5, 14, 15, 16, 19, 22, 24, 31 (titluri de pagină). Studioul de creație folosește și **Anton** pentru titluri mari, cu majuscule.
- **Colțuri:** butoane și câmpuri 8px, carduri 12px, pastile complet rotunjite. **Umbre:** foarte discrete; butonul principal are o strălucire cyan ușoară.
- Componente comune, făcute o singură dată și refolosite peste tot: Button (principal cyan, secundar întunecat cu bordură, alertă roșie, fantomă), Card, StatCard (etichetă mică + cifră mare), Pill/Badge (important, de urmărit, stabil), Tabs (tab activ cu fundal accent discret), SegmentedControl (ex. Simulare | Live, RO | EN), Input cu iconiță de căutare, Table, Modal (fereastră peste pagină), Toast.

## 2. Layout comun al consolei (toate paginile /control și /consola/*)
- **Bara laterală stânga, lățime 248px:** sus logo „cue·drop” cu subtitlul „EVENT OPERATIONS”; sub el selectorul de eveniment (inițiale „BP”, „Beach, Please!”, „NIBIRU, Costinești”, săgeată). Apoi grupuri pliabile:
  - **ACUM:** Event Control (/control), Ce arde azi (/consola/semnale), Mesaje (/consola/mesaje), Jurnal incidente (/consola/jurnal), Decizii (/consola/decizii).
  - **OAMENI ȘI ACCES:** Structura (/consola/structura), Oameni (/consola/oameni), Acreditări (/consola/acreditari), Poartă (/consola/poarta), Evenimente (/consola/evenimente).
  - **BANI:** Financiar (/consola/firme), Venituri (/consola/venituri), Parteneri (/consola/parteneri), Raport (/consola/raport), Logistică (/consola/logistica).
  - **FANI ȘI CONȚINUT:** Studio (/consola/studio), Studio fani (/consola/studio/fani), Clipuri (/consola/clipuri), Bucla (/consola/bucla), Frontrow (/consola/frontrow), Mesajul artistului (/consola/mesaj-artist), Recomandări (/consola/recomandari), Suport (/consola/suport).
  - **PLATFORMĂ:** Integrare (/consola/integrare), Lansare (/consola/lansare), Anti-fraudă (/consola/anti-frauda), Juridic (/consola/juridic), Creierul (/consola/creierul), Jurnal QM (/consola/qm).
  - **INSTRUMENTE** (mereu deschis): Start, Regie, Coduri QR, Echipa, Program.
  - Jos: avatar, „Proprietar” și „Date de test”. Grupul paginii curente e deschis, celelalte pliate; elementul activ are fundal accent discret și text #4FD0F5.
- **Bara de sus:** breadcrumb „Cue Drop / <pagina>”; în dreapta căutare „Caută în Cue Drop...” cu scurtătura ⌘K, comutator RO | EN, indicator verde „actualizat acum 0 s”.
- **Jos pe toate paginile:** o bandă mică centrată „Demo HACKSTAGE · nu este magazinul oficial”.
- Rute cu React Router; fiecare pagină din prompturile următoare are ruta ei exactă.

## 3. Layoutul aplicației de fani (Frontrow, pe telefon, 375px)
Antet cu logo Cue Drop, linkuri Start și Consola, comutator RO | EN; navigare jos cu 6 iconițe: Misiuni, Feed, Studio, Clasament, Shop, Eu.

## 4. Reguli pentru toate prompturile următoare
- Fiecare pagină e identică vizual cu descrierea: aceleași texte (cuvânt cu cuvânt), aceeași ordine a secțiunilor, aceleași culori.
- Butoanele marcate „deschide <pagina>” navighează la acea rută sau deschid acea fereastră (modal). Restul arată toast-ul demo.
- Taburile schimbă conținutul în aceeași pagină.
- Nu inventa pagini sau texte care nu sunt descrise.

Construiește acum baza (design system, componentele comune, cele două layouturi și navigarea cu pagini goale care au doar titlul), apoi așteaptă următorul prompt.
