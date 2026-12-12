# Completare la SCENA_Full_UI_UX_Audit_Report.md

Fișierul .md descărcat se oprește la începutul secțiunii 10. Mai jos sunt secțiunile 10, 11 și 13 din conversația ChatGPT partajată de Andru (4 decembrie 2026), copiate ca date. Secțiunea 12 din conversație e chiar promptul salvat în `PROMPT-MASTER-UX.md`.

Notă: criteriile de acceptare ale fiecărei sarcini erau ascunse în elemente care se deschid în pagina ChatGPT și nu apar în text. Ele trebuie scrise la descoperirea din repo.

## 10. Backlog (22 de sarcini)

Rezumat: P0 3 · P1 14 · P2 5 · P3 0. Efort: S mic, M mediu, L mare.

| ID | Prioritate | Efort | Sarcină |
|---|---|---|---|
| UX-001 | P0 | L | Validate and unify operational snapshots |
| UX-002 | P0 | L | Validate isolation of simulation and live actions |
| UX-003 | P0 | M | Audit emergency action authorization |
| UX-004 | P1 | M | Create persistent operational context bar |
| UX-005 | P1 | S | Separate system health from operational health |
| UX-006 | P1 | M | Reorganize information architecture |
| UX-007 | P1 | M | Group related operational alerts |
| UX-008 | P1 | M | Implement entity-specific resolution links |
| UX-009 | P1 | L | Create unified entity inspector |
| UX-010 | P1 | L | Refactor Event Control workspace |
| UX-011 | P2 | M | Consolidate map controls and layers |
| UX-012 | P1 | M | Clarify temporal state and playback |
| UX-013 | P2 | M | Standardize UX terminology and localization |
| UX-014 | P2 | L | Consolidate shared design components |
| UX-015 | P1 | L | Implement role-aware workspaces |
| UX-016 | P1 | L | Standardize QM proposal lifecycle |
| UX-017 | P1 | L | Create field-first mobile workspace |
| UX-018 | P2 | M | Extend command palette to entities |
| UX-019 | P1 | M | Freeze reporting snapshots |
| UX-020 | P1 | L | Validate WCAG 2.2 AA accessibility |
| UX-021 | P1 | M | Validate degraded connectivity and data freshness |
| UX-022 | P2 | L | Conduct usability and regression testing |

Durata exactă, riscul și dependențele se stabilesc după inspecția repo-ului.

## 11. Plan de validare cu utilizatori

Ținte propuse (nu există măsurători de bază):

| Măsură | Țintă |
|---|---|
| Finalizarea sarcinii la prima folosire | ≥90% |
| Finalizarea sarcinii la revenire | ≥95% |
| Fluxuri critice în scenarii de test | 100% |
| Descoperirea funcțiilor de bază | ≥90% |
| Reducerea timpului pe fluxurile de rutină | ≥40% |
| Timp până înțelegi evenimentul și modul | sub 5 s |
| Timp până găsești problema prioritară | sub 10 s |
| Timp până găsești o sarcină atribuită | sub 15 s |
| Acțiuni live accidentale în simulare | zero |
| Acțiuni neautorizate | zero |
| Date critice învechite fără avertizare | zero |
| System Usability Scale | 85+ |
| Accesibilitate | țintă WCAG 2.2 AA |
| Regresii funcționale | zero blocante nerezolvate |

Scenarii de test: director la prima folosire (problema cea mai importantă); manager care revine (departament fără oameni sau lipsă de resurse); coordonator logistică (aprobă o reaprovizionare); coordonator securitate (incident simulat și responsabilități); om de pe teren (găsește, confirmă și actualizează o sarcină); manager financiar (contractul sau factura exactă din alertă); utilizator avansat (istoric și întoarcere sigură la prezent); operator QM (propunere AI și starea execuției); utilizator pe telefon (sarcină cu întrerupere de rețea); utilizator doar cu tastatura.

## 13. Evaluare finală și limite

- Acoperire: conținutul autentificat din Event Control, semnale, navigația, un sector selectat, cronologia, activitatea QM și raportul din instanța în engleză.
- Limite: acces doar în citire; fără capturi randate, contrast, teste pe mărimi de ecran sau acces la repo. Instanța în engleză poate fi alt build. Nicio înregistrare modificată.
- Navigația, schițele, culorile, rolurile, scorurile și țintele sunt recomandări, nu specificații existente.
- Direcția: de la „o platformă care conține tot ce îi trebuie unei organizații” la „o platformă care înțelege ce îi trebuie fiecărui om, exact când îi trebuie”.
