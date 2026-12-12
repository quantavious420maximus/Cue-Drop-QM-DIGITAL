# Raportul nopții, 4 decembrie 2026

Tot ce e mai jos e publicat pe https://scena-demo.vercel.app (ultima publicare: 11:07), în afară de ce scrie la „Nepublicat”.

## Pe scurt

- **Aplicația e mai simplă pe toate paginile din meniu.** O propoziție sus, restul sub „Despre această pagină”. Cel mult patru cifre. Secțiunile secundare în file.
- **Camera de control e mai liniștită.** Un singur ceas, un singur panou „Ce cere atenție”, un inspector cu file pentru locul selectat.
- **Trei defecte reale reparate:** stocul barului care arăta două valori, anunțul trimis de două ori, urmele lăsate de seara grea.
- **Lucruri noi:** arborele echipei, căutarea care găsește oameni și locuri, telefonul de teren fără semnal, pașii lui QM vizibili.
- **Pentru demo:** film de rezervă, pitch v2, repetiția v2, lista de verificat pe aparatele tale.

## Verificări

- **Teste de cod:** 4203, toate trecute, pe codul publicat.
- **Teste în browser:** 294 plus 6, toate trecute, pe exact codul publicat (rulare încheiată după publicare, singură pe Mac).
- **Probă online după fiecare publicare:** derularea paginilor și seara grea condusă din telefon (poarta, barul 6, securitatea, raportul de închidere).
- **Depozitul local de date:** neatins.

## Ce s-a schimbat, pe bucăți

### Camera de control
- **Sus:** titlul, un singur control de timp (Simulare sau Live, plus ceasul), apoi Mesaje, Evacuare, Anunț participanți. Restul e în meniul „…”.
- **Starea tehnică e separată:** „actualizat acum X s” și „Sistem”. Nu mai scrie „Totul merge”.
- **Dreapta:** un panou „Ce cere atenție”. Fiecare problemă e locul și o linie scurtă, de exemplu „Bar 6 · stoc 14%, cam 83 min”. Propoziția întreagă apare când deschizi cardul.
- **Sub el:** file pentru Sectoare, Porți, Stocuri, Ziua.
- **Locul selectat:** un inspector cu file: Pe scurt, Oameni, Resurse, Activitate.
- **Cifrele de sus:** doar cifra și eticheta. Explicația apare la trecerea cu mouse-ul.
- **Harta:** butoanele dese rămân pe hartă. Calitatea, turul, harta de căldură și legenda sunt în „Setări hartă”.
- **QM:** o comandă are acum o linie de stare deasupra răspunsului: Propus, Aprobat, Trimis, Confirmat de oameni (simulat), Pe drum, Ajuns sau Rezolvat. Stările vin din înregistrări reale, nu din textul lui QM.

### „Ce arde azi”
- **Un rând pe decizie,** cu oamenii ei dedesubt. Înainte era un rând urgent pentru fiecare om.
- **Nume în română** în loc de chei tehnice: „Contradicție · Vârsta minimă”.
- **Termenul scris o singură dată.** Linkuri la înregistrarea exactă, unde pagina o permite.

### Celelalte pagini
- **Start:** de la 19 paragrafe la 4. Trei intrări clare: prezentarea ghidată, Event Control, telecomanda.
- **Regie:** de la o pagină de 4237 px la una de 960 px, cu patru file. De la 51 de butoane la 19.
- **Departament:** de la 13 carduri la 6. **Oameni:** de la 598 de cuvinte la 103. **Venituri:** de la 13 carduri la 6.
- **Coduri QR:** de la 629 de cuvinte la 87.
- Lista completă pe pagini e în rapoartele agenților, rezumată în conversație.

### Defecte reparate
- **Stocul barului:** panoul barului citea altă zi și oră. Acum barul 6 arată 14% peste tot.
- **Anunțul către participanți:** același anunț trimis din nou în 60 de secunde e refuzat. Un șef financiar nu mai poate trimite anunțuri ocolind permisiunea.
- **Seara grea:** la oprire dispar sarcinile, mesajele și echipele ei. Deciziile scriu „date live” sau „date simulate” după sursa reală.
- **Raportul:** cifrele și textul vin din aceeași copie a datelor, cu ora ei afișată.
- **Derularea blocată** după Event Control (reparată ieri dimineață).
- **Harta 3D fără placă grafică:** coboară singură calitatea. Prima comandă QM lentă venea de aici, nu din QM.

### Funcții noi
- **Arborele echipei:** în Structura, la „Arbore”. Direcții, departamente, subdepartamente, apoi „Cunoaște echipa”.
- **Căutarea ⌘K:** găsește oameni, posturi, departamente, locuri de pe hartă, contracte, parteneri, decizii. Fiecare sesiune vede doar ce are voie.
- **Telefonul de teren (`/eu`):** o acțiune făcută fără semnal așteaptă și se trimite singură.
- **Starea conexiunii:** „actualizat acum X s”, „se reconectează…”, „date vechi de X min”.
- **Accesibilitate:** 233 de butoane arată acum focusul la tastatură. Există un link „sari la conținut”.

## Documente și fișiere noi

- `docs/PITCH-SCENARIU-v2.md`: pitch-ul cu AI și clipping ca funcții separate.
- `docs/REPETITIE-SI-PLAN-B-v2.md` și `docs/VERIFICARE-APARATE.md`.
- `docs/NUME-PROPUNERI.md`: 12 nume, recomandate Kulisa, Zarva, Ropot. Doar o privire rapidă pe web, nu o căutare de marcă.
- `docs/film-rezerva/scena-ecran.mp4`: filmul de rezervă, 4 minute și 40 de secunde, fără sunet.
- `docs/ux-master/`: promptul tău, raportul de audit și cele patru rapoarte ale fazei 0.
- `docs/noapte-4-dec/inainte` și `dupa`: capturi.

## Ce nu e bine sau nu e verificat

- **Pe telefonul și laptopul tău reale nu a încercat nimeni.** Vezi `VERIFICARE-APARATE.md`.
- **Două teste le-am relaxat eu,** amândouă în testul telecomenzii. Unul cerea ca adresa să rămână exact aceeași după o comandă QM. Celălalt compara toată lista de probleme între două porniri ale serii grele, deși ceasul simulării merge între ele. Acum compară doar ce pune seara grea. Sunt schimbări de test, nu reparații în aplicație.
- **Refuzul anunțului dublu** nu a fost încercat într-un browser, doar prin teste de cod.
- **Filmul de rezervă** nu l-am privit eu. Agentul i-a verificat cadrele. E filmat fără model, fără voce și fără clip real.
- **Accesibilitatea nu e „conformă”.** Nu s-a folosit un cititor de ecran. Au rămas 10 ținte prea mici pe telefon, 2 texte cu contrast slab și câteva id-uri duplicate în magazin.
- **Linkuri încă generale:** semnalele din Juridic, Suport, Anti-fraudă și Recomandări duc la pagina modulului.
- **Un șef de departament nu poate deschide arborele echipei.** Pagina Structura îi era deja interzisă și nu am lărgit accesul.
- **Ecranul arată cam 76 de mii de oameni,** nu peste 100 de mii.

## Nepublicat sau nefăcut, cu motiv

- **Parola demo:** neschimbată, cum ai cerut. Linkul ChatGPT public o conține în continuare.
- **Numele nou:** doar propuneri. Alegerea e a ta.
- **Clipuri reale HeyGen și limite de cheltuială:** neatinse.
- **Rotirea cheilor:** după demo.
- **Meniul cu 8 grupuri din audit:** nefăcut. Faza 0 a arătat că ar adăuga clicuri.
- **Separarea completă Live față de Simulare în baza de date:** nefăcută. Pentru un demo cu o singură bază nu e necesară.

## Ordine pe disc

- Am șters 15 copii de lucru, toate unite deja în ramura principală. Folderul proiectului a scăzut de la 27 GB la 8,8 GB.
- Ramurile lor rămân în istoricul git, deci nu s-a pierdut nimic.

## Ce aștept de la tine

1. **Încearcă aplicația** și spune-mi ce mai e greoi. Tiparul e aplicat peste tot, dar gustul e al tău.
2. **Proba pe aparatele tale,** cu `VERIFICARE-APARATE.md`.
3. **Cererea către juriu, modelul de bani, echipa.** Ultimul slide încă spune „De completat înainte de prezentare”.
4. **Numele.**
5. **Parola,** când vrei să o schimbăm.
