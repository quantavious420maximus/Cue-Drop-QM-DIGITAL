# Harta fișierelor Cue Drop: unde sunt departamentele, butoanele și paginile

Verificat pe disc la 12 decembrie 2026. Căile sunt relative la `~/Desktop/Proiecte/hackstage-2026/`, în afară de cele scrise întregi.

## Ce poți da asistentului și ce nu

| Sursă | Ce e | Se dă asistentului? |
|---|---|---|
| `arhitectura-cue-drop/` | dosarul de arhitectură: 9 fișiere de bază și 37 de module, fără cod | **Da.** E făcut exact pentru asta. |
| Figma, https://www.figma.com/design/WoX6lxt9fSYeIr89FUHNVB (local: `~/Downloads/Cue Drop UI (design pentru HACKSTAGE).fig`) | 10 pagini, 303 cadre | **Da**, pentru comparația vizuală. |
| `prompturi-make/` | prompturile vechi pentru Figma Make, câte unul pe grup de pagini | Doar ca idee. Culorile din `00-PROMPT-BAZA.md` sunt vechi (#10171F în loc de #141b24). |
| `app/` (repo `cue-drop`) | aplicația veche: 601 commituri, 93 de pagini, cod | **Nu.** E cod scris înainte. Îl folosești doar tu, ca să compari. |
| `~/Desktop/Proiecte/cue-drop-import-proba/` | proba de import a fișierului Figma într-un Next.js (6 dec.) | **Nu**, din același motiv. Folosește doar lista de cadre de mai jos. |

## Departamentele

| Ce cauți | Fișier | Ce conține |
|---|---|---|
| Tabelul complet al departamentelor | `arhitectura-cue-drop/module/10-qm.md`, secțiunea 4.8, „2b. Direcții și departamente” | 12 direcții (cu șeful fiecăreia) și 84 de departamente, de la `dep-01` „Direcție generală” la `dep-84` „Date și evaluare”, cu șeful, direcția și locul |
| Pagina unui departament și arborele echipei | `arhitectura-cue-drop/module/13-departamente-echipa.md` | casa departamentului `/consola/departament/[id]`: filele, butoanele cererilor (3.2), formularul „Trimite o cerere” (3.3), arborele (3.4), `/echipa` (3.5), datele demo exacte (4.9) |
| Structura, harta plată, constructorul de organigramă | `arhitectura-cue-drop/module/06-structura-decizii.md` | `/consola/structura`, constructorul, registrul deciziilor |
| Entitățile (direcție, departament, subdepartament, post) | `arhitectura-cue-drop/04-date.md` | câmpurile și relațiile |
| Organigrama descrisă pe larg | `ORG-Scena.md` | treptele de decizie și logica structurii. Atenție: e o versiune mai veche (5 direcții, 22 de departamente); numerele valabile sunt cele din modulele 10 și 13. |
| Datele brute | `app/seed/organigrama-100k.json` | 12 direcții, 84 de departamente, 168 de subdepartamente, 959 de posturi, 8 decizii live. E în repo-ul vechi. |

## Butoanele și textele de pe ecran

Fiecare modul are în **secțiunea 3 („Ecrane”)** fiecare element de pe pagină: textul exact în română (și în engleză, după „/ EN:”), poziția, ce face un clic și stările (gol, încărcare, eroare, telefon). Acolo sunt butoanele.

| Ce cauți | Fișier |
|---|---|
| Componenta buton (variante, stări, focus) | `arhitectura-cue-drop/03-design.md`, secțiunea 6.1; restul componentelor în 6.2 până la 6.11 |
| Meniul consolei (5 grupuri și 5 unelte, RO și EN) | `arhitectura-cue-drop/module/03-cadru-limba-tur.md`, secțiunea 4.4 |
| Butoanele din Event Control (Evacuare, Anunț, Mesaje, meniul „…”, filele) | `arhitectura-cue-drop/module/08-event-control.md`, secțiunea 3 |
| Comenzile lui QM (trimite oameni, cere marfă, anunță) | `arhitectura-cue-drop/module/10-qm.md` |
| Cine vede ce buton | `arhitectura-cue-drop/05-roluri-si-acces.md` (are prioritate față de module) |
| Descrierile pe grupuri, scrise pentru un generator de UI | `prompturi-make/01-01-event-control-acum.md` până la `10-10-public-si-altele.md` |

## Paginile

| Ce cauți | Fișier |
|---|---|
| Harta celor 37 de module, cu prioritatea și dependențele | `arhitectura-cue-drop/00-START-AICI.md`, secțiunea 4 |
| Rutele fiecărui modul | secțiunea 3 din fiecare `arhitectura-cue-drop/module/NN-*.md` |
| Ce se construiește întâi și cum se împarte munca | `arhitectura-cue-drop/90-ordine-de-constructie.md` |
| Lista tuturor cadrelor Figma, cu ruta și dimensiunea fiecăruia | `/Users/qmpro/Desktop/Proiecte/cue-drop-import-proba/public/fig/index.json` (JSON, nu cod) |
| Ce a rămas nehotărât | `arhitectura-cue-drop/91-intrebari-deschise.md` |

Cadrele Figma, pe pagini:

| Pagina Figma | Cadre |
|---|---|
| 01 Event Control (Acum) | 29 |
| 02 Oameni și acces | 17 |
| 03 Bani | 21 |
| 04 Fani și conținut | 10 |
| 05 Platformă | 11 |
| 06 Instrumente | 11 |
| 07 Frontrow | 17 |
| 08 Studio și Creație | 142 |
| 09 Magazin și bilete | 18 |
| 10 Public și altele | 27 |
| **Total** | **303** |

## Ordinea prompturilor

1. `01-PROMPT-UI-FUNDATIE.md`: tokenii, componentele, cadrul, limba, rutele goale.
2. Modulul 02 (magazia de date) și modulul 01 (poarta cu parolă și roluri): secțiunea 8 din fiecare fișier.
3. Modulele obligatorii, în ordinea din `90-ordine-de-constructie.md`: 04, 06, 12, 24, 08, apoi 10, 14, 37.
