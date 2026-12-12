# Prompt 01 · Fundația UI pentru Cue Drop QM DIGITAL

**Unde se lipește:** în Claude Code (sau Apex Harness), cu directorul de lucru `~/Desktop/Proiecte/hackstage-2026/cue-drop-qm-digital`.
**Ce construiește:** sistemul de design, componentele comune, cadrul consolei și al aplicației de fan, limba RO/EN și toate rutele principale ca pagini goale. Nu construiește conținutul paginilor.
**Următorul prompt:** modulul 01 (poarta cu parolă și roluri) și modulul 02 (magazia de date), apoi paginile, modul cu modul.

Tot ce e între cele două linii de mai jos se copiază întocmai.

---

Construiești fundația de interfață pentru **Cue Drop**, o platformă de operare pentru festivaluri de muzică. Ea are trei fețe: consola organizatorului (Event Control), aplicațiile publicului (bilete și Frontrow) și instrumentele pentru artiști și marketing. Acum faci doar fundația pe care vor sta toate paginile: tokenii de design, componentele comune, cadrul consolei, cadrul de telefon, limba și rutele goale. Paginile reale vin în prompturile următoare, câte un modul pe rând. De aceea contează cel mai mult ca fundația să fie consecventă și ușor de extins, nu cât de multe ecrane are.

## Contextul pe care trebuie să-l știi

Repo-ul acesta (`cue-drop-qm-digital`) este nou și aproape gol: are doar `README.md`, `.gitignore` și un script `.command`. Pornești de la zero.

Specificația completă există deja, în cuvinte și fără cod, în dosarul de arhitectură:
`/Users/qmpro/Desktop/Proiecte/hackstage-2026/arhitectura-cue-drop/`

Citește-le în ordinea asta înainte să scrii cod:

1. `00-START-AICI.md`: ce e produsul, harta celor 37 de module, regulile dosarului.
2. `02-stack-si-conventii.md`: stack-ul, straturile proiectului, convențiile de nume, limba și testarea.
3. `03-design.md`: **sursa de adevăr pentru aspect.** Secțiunile 1 până la 4 (principii, culori, tipografie, spațiere, raze, umbre, straturi, puncte de rupere), 6 (componente), 7.1 și 7.3 (tiparele de ecran pentru consolă și telefon), 8 (mișcare).
4. `module/03-cadru-limba-tur.md`: cadrul aplicației. Secțiunile 1 până la 3 (ecrane), 4.4 (meniul cu textele RO și EN), 5 (regulile `CAD-*`), 7 (criteriile de acceptare) și 9 (nivelurile).
5. `05-roluri-si-acces.md`, secțiunea care spune ce vede fiecare rol în antet și în meniu.

Figma, pentru comparație vizuală (valorile se iau tot din `03-design.md`): https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB. Cadrul de referință pentru consolă este `/control · desktop`.

**Ordinea de prioritate când sursele nu se potrivesc:** `03-design.md` > `module/03-cadru-limba-tur.md` > Figma. Nu folosi folderul `prompturi-make/`: valorile de culoare de acolo (de exemplu fundalul #10171F) sunt dintr-o versiune mai veche și sunt greșite.

**Next.js:** versiunea instalată poate avea schimbări care nu sunt în ce știi tu. După instalare, citește ghidurile relevante din `node_modules/next/dist/docs/` (App Router, layout-uri, cookies, fonturi, `proxy`) înainte să scrii codul care le folosește și ține cont de avertismentele de învechire.

## Ce nu ai voie să faci și de ce

- **Nu citi și nu copia nimic din `../app/` sau din `~/Desktop/Proiecte/cue-drop-import-proba/`.** Acolo e aplicația veche și o probă de import. Proiectul acesta trebuie să aibă cod și istoric proprii, iar dosarul de arhitectură e făcut tocmai ca să nu ai nevoie de ele.
- **Nu inventa texte de interfață.** Fiecare text vizibil vine din dosar, literă cu literă, în română cu ș și ț cu virgulă dedesubt și cu ghilimele „ ”. Dacă un text lipsește din dosar, scrie-l în raportul final, nu-l născoci.
- **Nu folosi linia lungă de pauză (—) în niciun text**, nici în română, nici în engleză. Folosește punct, virgulă sau „·”.
- **Nu scrie culori hex, durate sau curbe direct în componente.** Totul vine din tokeni, pentru că `03-design.md` cere asta și pentru că paginile din prompturile următoare trebuie să arate la fel fără efort.
- **Nu adăuga temă luminoasă, autentificare, bază de date sau apeluri către servicii externe.** Nu sunt în acest pas.
- **Nu scrie cifre inventate pe ecran.** O valoare care lipsește se desenează ca „–” și se citește „n/a”.

## Stack

Next.js (App Router), React 19, TypeScript în mod strict, Tailwind CSS 4 cu `@tailwindcss/turbopack`, plus variabile CSS proprii pentru tokeni. Fontul Inter din `next/font`. Vitest pentru testele unitare, Playwright pentru un test de browser. Node 24 sau mai nou. Nu adăuga alte biblioteci fără să le treci în README (vezi pasul 6).

## Ce construiești, în ordine

Oprește-te după fiecare pas, rulează verificarea de tipuri, lint-ul și testele, și treci la pasul următor doar când trec toate.

### Pasul 1 · Proiectul

Creează aplicația Next.js în acest repo, fără să ștergi `README.md`, `.gitignore` și `Conecteaza-Harness.command`. Organizează folderele pe straturile din `02-stack-si-conventii.md`, secțiunea 2: domeniu, pagini și componente, dicționar, teste. Domeniul și magazia rămân goale deocamdată, dar folderele lor există, ca modulele următoare să aibă unde să intre.

### Pasul 2 · Tokenii „Titanium Dark”

Transformă în variabile CSS tot ce e în `03-design.md`, secțiunile 2 până la 4 și 8: culorile primitive și semantice (cu numele din tabele: `canvas`, `surface`, `sunken`, `raised`, `ink`, `ink-2`, `ink-3`, `brand`, `brand-ink`, `brand-tint`, `scarlet`, `ok`, `warn` și restul), materialele translucide, tipografia, spațierea, razele, umbrele (cel mult trei niveluri), straturile, punctele de rupere, înălțimile cadrului, duratele și curbele de mișcare, plus regulile pentru mișcare redusă, transparență redusă și contrast mai mare. Expune-le în Tailwind cu aceleași nume semantice.

Valorile de control: solul paginii #141b24, cardul #202a35 cu margine #384758, acțiunea principală #00b8eb cu etichetă #04202b. Dacă tokenii tăi dau altceva, ai citit greșit.

### Pasul 3 · Componentele comune

Din `03-design.md`, secțiunea 6, construiește o singură dată, cu toate variantele și stările descrise acolo:
butonul (principal, secundar, pericol, fantomă, pictogramă, mic), insigna și punctul de stare, linkul, cardul și panoul, câmpul (text, căutare, selectare), caseta bifabilă, comutatorul, controlul segmentat, filele, tabelul (cu comportamentul de pe telefon), foaia, dialogul de confirmare (`alertdialog`, cu focusul pe butonul sigur), popoverul, sugestia (tooltip), notificarea (toast), starea goală, scheletul, bara de progres, cifra mare (StatCard), antetul de pagină și firimitura.

Accesibilitatea din `03-design.md`, secțiunea 1.2, e obligatorie de la început: inel de focus cyan, ținte de atingere de 44 px pe ecran atins, nume accesibile pe butoanele cu pictogramă, contrast de cel puțin 4,5:1 pentru textul mic.

Adaugă o pagină internă `/dev/componente` care arată fiecare componentă în fiecare stare. Pe ea se verifică vizual tot ce urmează.

### Pasul 4 · Limba RO/EN

După `module/03-cadru-limba-tur.md` (secțiunile 4.1, 4.2 și regulile `CAD-02` până la `CAD-10`):
- limba se ține în cookie-ul `scena_lang`, se citește pe server, iar prima afișare e deja în limba aleasă; implicit e româna;
- dicționarul are perechi RO/EN, câte un fișier pe zonă; tipurile nu lasă o cheie românească fără pereche engleză, iar un test verifică asta;
- engleza nu are diacritice românești; textul scris de oameni și numele proprii nu se traduc;
- o cheie de dicționar nu ajunge niciodată pe ecran;
- atributul `lang` al documentului urmează limba cererii;
- formatele de număr, bani, dată și oră folosesc fusul București.

### Pasul 5 · Cadrul aplicației

**Rădăcina** (secțiunea 3.0 din modulul 03): fundalul și textul din tokeni, fontul Inter, titlul paginii „<Nume> · Cue Drop”, banda de jos „Demo HACKSTAGE · nu este magazinul oficial” pe toate paginile, cu spațiul ei rezervat jos.

**Cadrul consolei** (pentru `/control`, `/control/*` și `/consola/*`):
- bara laterală, lățime 248 px: marca „cue·drop” (pictograma și cuvântul, exact ca în secțiunea 3.2 a modulului 03), cardul evenimentului curent, cele cinci grupuri pliabile și uneltele, iar jos sesiunea. Evenimentul și sesiunea vin deocamdată din date demo fixe, într-un singur fișier;
- grupul „Acum” e mereu deschis, grupul paginii curente se deschide singur, celelalte sunt pliate; intrarea curentă are `aria-current="page"`, fundal `brand-tint` și text `brand-ink`;
- meniul nu are cifre și nici insigne de numărare;
- bara de sus: „Cue Drop / <pagina>”, câmpul de salt rapid „Caută în Cue Drop…” cu ⌘K, care deocamdată găsește doar pagini, după nume, și comutatorul RO | EN;
- pe telefon (sub punctul de rupere din `03-design.md`): bara de file jos, cu primele trei intrări din „Acum” plus „Mai mult”, care deschide o foaie de jos cu toate grupurile, uneltele și limba;
- linkul „Sari la conținut” e primul stop al tastei Tab.

Meniul, exact așa (textele în engleză le iei din secțiunea 4.4 a modulului 03):

| Grup | Intrări, cu rutele lor |
|---|---|
| ACUM | Event Control `/control` · Ce arde azi `/consola/semnale` · Mesaje `/consola/mesaje` · Jurnal incidente `/consola/jurnal` · Decizii `/consola/decizii` |
| OAMENI ȘI ACCES | Structura `/consola/structura` · Oameni `/consola/oameni` · Acreditări `/consola/acreditari` · Poartă `/consola/poarta` · Evenimente `/consola/evenimente` |
| BANI | Financiar `/consola/firme` · Venituri `/consola/venituri` · Parteneri `/consola/parteneri` · Raport `/consola/raport` · Logistică `/consola/logistica` |
| FANI ȘI CONȚINUT | Studio `/consola/studio` · Studio fani `/consola/studio/fani` · Clipuri `/consola/clipuri` · Bucla `/consola/bucla` · Frontrow `/consola/frontrow` · Mesajul artistului `/consola/mesaj-artist` · Recomandări `/consola/recomandari` · Suport `/consola/suport` |
| PLATFORMĂ | Integrare `/consola/integrare` · Lansare `/consola/lansare` · Anti-fraudă `/consola/anti-frauda` · Juridic `/consola/juridic` · Creierul `/consola/creierul` · Jurnal QM `/consola/qm` |
| INSTRUMENTE | Start `/start` · Regie `/regie` · Coduri QR `/qr` · Echipa `/echipa` · Program `/program` |

Meniul se definește într-un singur loc, ca date, și din el se desenează și bara laterală, și foaia de pe telefon, și saltul rapid.

**Antetul de site** (pentru paginile din afara consolei): marca, „Start” și „Consola” și comutatorul RO | EN, după regula `CAD-12`.

**Rolul.** Poarta cu parolă vine abia în promptul următor. Până atunci rolul vine dintr-o singură funcție de server, `getSession()`, care întoarce deocamdată mereu proprietarul. Cadrul întreabă doar funcția asta ce legături arată, după `05-roluri-si-acces.md`, ca poarta să se poată lega mai târziu fără să atingi cadrul.

**Cadrul de telefon pentru Frontrow** (`/frontrow/*`, după `03-design.md` 7.3): antetul cu marca, „Start”, „Consola” și RO | EN, iar jos navigarea cu șase intrări: Misiuni, Feed, Studio, Clasament, Shop, Eu.

**Pagina „nu există”** (secțiunea 3.9 și `CAD-29`): o singură pagină pentru orice adresă necunoscută, cu textele din dosar.

### Pasul 6 · Rutele goale

Creează câte o pagină goală pentru fiecare rută de mai jos. Fiecare are cadrul ei, titlul corect, firimitura și o stare goală cu textul „Urmează · modulul NN” / „Coming next · module NN”. Acesta e singurul text de interfață care nu vine din dosar: e temporar și dispare când modulul paginii e construit. Numărul modulului îl găsești în secțiunea 3 a fișierelor din `module/`; dacă nu-l găsești, scrie „modul nestabilit” și treci ruta în raportul final.

- toate rutele din meniul de mai sus;
- `/control/brief`, `/consola/structura/constructor`, `/consola/evenimente/nou`, `/consola/bugete`, `/consola/contracte`, `/consola/facturi`, `/consola/salarizare`, `/consola/stoc`, `/consola/surse`, `/consola/studio/jackpot`;
- publicul: `/magazin`, `/cos`, `/plata-simulata`, `/bilete`, `/lansare`, `/parola`, `/demo/client`, `/eu`, `/telecomanda`, `/prezentare/ecran`, `/regie/stare`, `/regie/perete`;
- Frontrow: `/frontrow`, `/frontrow/misiuni`, `/frontrow/feed`, `/frontrow/studio`, `/frontrow/clasament`, `/frontrow/shop`, `/frontrow/eu`.

Rutele cu parametri (de exemplu `/consola/departament/[id]` sau `/bilet/[barcode]`) le lași pentru modulele lor.

`/` trimite la `/start`. Pe `/start` pune doar titlul și o listă de legături spre cele cinci grupuri, ca să se poată verifica navigarea.

În README adaugă: cum se pornește local, comenzile (dev, test, typecheck, build) și secțiunea „Biblioteci de declarat” din `02-stack-si-conventii.md`, completată cu ce ai instalat efectiv și cu versiunile instalate.

## Cum verifici că e gata

Scrie teste automate pentru criteriile din `module/03-cadru-limba-tur.md`, secțiunea 7, care țin de nivelul „Minim” din secțiunea 9, plus acestea:

1. Dacă se deschide orice rută din meniu, atunci pagina are cadrul consolei, intrarea ei e marcată curentă, iar grupul ei e deschis.
2. Dacă se schimbă limba în EN, atunci după reîncărcare toate textele cadrului sunt în engleză, fără diacritice, iar `lang` e `en`.
3. Dacă se compară dicționarele, atunci fiecare cheie RO are pereche EN.
4. Dacă se calculează contrastul perechilor de culori din `03-design.md` 1.2, atunci textul mic are cel puțin 4,5:1, iar elementele grafice cel puțin 3:1.
5. Dacă se caută în sursă culori hex în afara fișierului de tokeni, atunci nu se găsește niciuna.
6. Dacă se caută „—” în dicționare și în pagini, atunci nu se găsește niciunul.
7. Dacă se deschide o adresă inexistentă, atunci apare pagina „nu există”.
8. Un test Playwright, pe Chrome 1280 × 720 și apoi pe 390 × 844: trece prin cele cinci grupuri și deschide câte o pagină din fiecare; pe telefon deschide „Mai mult” și navighează din foaie.

Apoi pornește serverul local, deschide `/control`, `/dev/componente` și `/frontrow` și compară-le cu cadrul `/control · desktop` din Figma.

## Raportul de la final

Când termini, scrie scurt, în română:
- ce ai construit, pas cu pas, și ce teste trec (cu numărul lor);
- ce nu ai făcut sau ce ai făcut altfel decât scrie aici, și de ce;
- textele de interfață care lipseau din dosar și rutele fără modul stabilit;
- orice nepotrivire găsită între `03-design.md`, modulul 03 și Figma;
- bibliotecile instalate, cu versiunile lor.

Nu spune că e gata dacă un test pică. Spune care pică și de ce.

---
