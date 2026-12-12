# 03 · Backlog UX-001 … UX-022, mapped to the code

The audit's 22 tasks, with the files, routes and tests they touch, acceptance criteria written for this repository (the audit's were not exported), dependencies, a size, a status, and whether they touch the **stage demo of 12 December**.

Sizes: S ≤ ½ day, M 1-2 days, L 3+ days, for one engineer who knows the repo, tests included. Status: **Pending**, **Partly satisfied**, **Already satisfied**, **Not applicable**, **Product decision**.

Demo flag („Pitch”): **YES** = touches the remote `/telecomanda`, `/prezentare/*`, the prepared hard evening on `/control` (`domain/scenarii/seara-grea.ts`, `components/control/evening.tsx`, the room's stage follower in `control-room.tsx:537-560`), or the artist message flow (`/consola/mesaj-artist`, `/artist/[act]`, `/bilet/[barcode]`, `/api/punte/*`, `/api/mesaj-artist/*`). Schedule after the demo, or do it with a run of `e2e/29-repetitie`, `e2e/34-telecomanda`, `e2e/35-telecomanda-artist` before and after. Several e2e specs assert Romanian labels of `/control` (e.g. `e2e/30-actiuni-in-simulare.spec.ts` asserts „Vizualizezi 17:”, „Lucrează de aici”): a label change is a spec change.

## Overview

| ID | Prio | Task | Size | Status | Pitch | Depends on |
|---|---|---|---|---|---|---|
| UX-001 | P0 | Snapshot consistency | S (fixes) | Validated; 3 small fixes pending | YES (bar-6 sheet) | none |
| UX-002 | P0 | Simulation vs live isolation | S + M | Validated; 4 small steps pending, 1 product decision | YES (hard evening) | none |
| UX-003 | P0 | Emergency authorization | S | Validated; evacuation satisfied, announcement guard pending | partial | none |
| UX-004 | P1 | Persistent context bar | M | Partly satisfied (simplify, do not add) | YES | 005, 012 |
| UX-005 | P1 | System vs operational health | S | Partly satisfied | no | none |
| UX-006 | P1 | Reorganize navigation | S (reduced scope) | Pending, scope cut | no | none |
| UX-007 | P1 | Group related alerts | M | Pending | no | 008 |
| UX-008 | P1 | Exact resolution links | M | Partly satisfied | no | none |
| UX-009 | P1 | Unified entity inspector | L | Pending | YES | 001 |
| UX-010 | P1 | Event Control workspace | L | Pending | YES | 004, 009 |
| UX-011 | P2 | Map controls and layers | M | Partly satisfied | YES (map on stage) | 010 |
| UX-012 | P1 | Time state and playback clarity | M | Partly satisfied | YES (spec 30) | 002 |
| UX-013 | P2 | Terminology and localization | M | Pending | YES (labels in specs) | none |
| UX-014 | P2 | Shared design components | M | Largely satisfied by Titanium Dark | no | none |
| UX-015 | P1 | Role-aware workspaces | L → S | Largely satisfied; do not build new | no | 006 |
| UX-016 | P1 | QM proposal lifecycle | M | Partly satisfied | YES (QM on stage) | 002 |
| UX-017 | P1 | Field-first mobile | M | Largely satisfied (`/eu`) | no | none |
| UX-018 | P2 | Command palette to entities | M | Pending, low value | no | 008 |
| UX-019 | P1 | Freeze report snapshot | S | Pending | no | none |
| UX-020 | P1 | WCAG 2.2 AA validation | M | Partly satisfied (contrast tests) | no | 010 |
| UX-021 | P1 | Degraded connectivity and freshness | S | Partly satisfied | no | none |
| UX-022 | P2 | Usability and regression testing | — | Not applicable to an agent; regression part continuous | — | all |

---

## P0 · validation gates (detail in 02-P0.md)

### UX-001 · Validate and unify operational snapshots
- **Files:** `twin/financiar-resolvers.ts:17`, `domain/financiar/panel.ts:41-67`, `components/control/control-room.tsx:180-200` (ZonePanel), `components/control/frames.ts:45-72`, `components/control/animated-number.tsx`. Tests: `tests/ux/p0-snapshot.test.ts`, `tests/financiar/stock.test.ts`, `tests/control/view.test.ts`.
- **Acceptance criteria:**
  1. For any place and any real instant, with or without the demo clock, the stock level in the place sheet equals the stock level in the right column and in QM's answer (the two skipped tests in `p0-snapshot.test.ts` pass un-skipped).
  2. On the prepared hard evening, bar 6 reads the same percentage in the board, the place sheet and QM.
  3. With a zone open, the zone KPI, the sector row and any sheet text that repeats the figure show the same number after each poll; in cursor mode they show the same instant.
  4. The figures carry the instant they describe (HH:MM:SS) where two surfaces can legitimately differ.
- **Status:** gate passed (causes known); fixes pending. **Pitch: YES** (the place sheet of bar 6). Recommended: do fix 1 before the demo only if the presenter will click bar 6; it is a one-call-site change with a test.

### UX-002 · Validate isolation of simulation and live actions
- **Files:** `domain/control/take.ts:126-152, 194-240`, `twin/control-resolvers.ts:126-145`, `domain/scenarii/seara-grea.ts:99-125`, `domain/qm/turn.ts:104-125`, `domain/structura/decisions.ts`. Tests: `tests/ux/p0-isolation.test.ts`, `tests/scenarii/seara-grea.test.ts`, `tests/control/anchor.test.ts`, `e2e/30-actiuni-in-simulare.spec.ts`.
- **Acceptance criteria:**
  1. Every decision, journal line and announcement written while the source is Simulare carries `source: 'simulator'` (or the hard-evening id) and the decisions page shows it.
  2. Stopping the hard evening leaves no decision or task of it in the views used with Live (the skipped test passes, or the records are flagged and filtered).
  3. `scena_setDemoClock` and `scena_setControlClock` are refused while the source is Live.
  4. Owner decision recorded on QM's implicit anchor; the code and spec 30 match it.
  5. No mutation takes a past instant (already true; keep a test).
- **Status:** gate passed; steps pending. **Pitch: YES** (criterion 2 changes what „Oprește seara grea” does).

### UX-003 · Audit emergency action authorization
- **Files:** `domain/siguranta/*.ts`, `twin/siguranta-resolvers.ts`, `twin/teren-resolvers.ts:101-105`, `domain/teren/announcements.ts:75-91`, `domain/bani/advice.ts:192`, `components/control/safety-panel.tsx`, `components/control/announce-panel.tsx`, `domain/qm/direct.ts`. Tests: `tests/siguranta/*.test.ts`, `tests/ux/p0-emergency.test.ts`, `tests/teren/*.test.ts`.
- **Acceptance criteria:**
  1. (met) Evacuation start/end: server-side role check, signed 2-minute single-use token, `ALREADY_ACTIVE`/`NOT_ACTIVE`, decision + journal for ask/start/end.
  2. Sending the same announcement twice within 60 s is refused server-side with a clear message.
  3. An urgent announcement to all participants asks one confirmation in the panel; info/attention to a zone stays one click.
  4. The evacuation „Da” button is disabled while the time cursor is off „acum”.
  5. Owner decision on whether a finance head may reach participants through revenue advice.
  6. At least one e2e walks the evacuation ask/confirm/end on the throwaway server, muted.
- **Status:** evacuation satisfied; announcement items pending. **Pitch: partial** (only if the demo sends an announcement; the pitch script does not list one).

## P1

### UX-004 · Create persistent operational context bar
- **Files:** `control-room.tsx:652-711` (room header), `components/shell/shell-topbar.tsx`, `components/shell/event-bar.tsx`, `components/control/data-source.tsx`, `components/control/ops-chip.tsx`.
- **What exists:** event name in the sidebar header, scope + layout in the room title, source picker/chip, clock + day + replay/demo badges, ops chip.
- **Acceptance criteria:** one line in the room header answers, in this order: event, scope (whole festival / zone / my part), environment (Simulare / Live), time (acum / HH:MM viewed / demo day), freshness. Each item appears once on the page. At 1280 px no item of that line wraps or hides; secondary items (gate hours, location %) move to the „…” menu or the sheet. Nothing new is added to the header without something leaving it.
- **Size:** M. **Status:** partly satisfied; the work is consolidation. **Pitch: YES** (the header is on the projector; `e2e/29-repetitie`).

### UX-005 · Separate system health from operational health
- **Files:** `components/control/ops-chip.tsx`, `lib/i18n/dict/ops.ts:32-41`, `app/regie/stare/*`.
- **Acceptance criteria:** the chip reads as technical („Sistem: OK / atenție / problemă”), never „Totul merge”; operational state is the issue count and severity already in the KPI strip; the two never share a colour without a label.
- **Size:** S. **Status:** partly satisfied (owner-only chip labelled „Stare”). **Pitch:** no (owner chip only, but visible if the owner presents; check the projector screenshot).

### UX-006 · Reorganize information architecture
- **Files:** `lib/nav.ts`, `components/ds/app-sidebar.tsx`, `components/shell/shell-topbar.tsx`, `domain/structura/nav.ts`, `tests/ui/*`, `e2e/15-fum.spec.ts` (every static page).
- **Acceptance criteria (reduced scope):** Logistică moves to an operations group; Evenimente leaves „Oameni și acces” (it is reachable from the event name); Juridic and Anti-fraudă sit together; Bucla, Frontrow, Creierul, Regie get a one-line description in the menu and in ⌘K; demo-production tools (Regie, Start, Coduri QR, Prezentare) are grouped under one „Demo” heading for the owner. Every existing URL still answers 200 (`e2e/15-fum`). No new top-level group beyond five or six.
- **Size:** S. **Status:** pending, scope cut on purpose (see „Items to drop or reduce”). **Pitch:** no, but the presenter's muscle memory: check `/telecomanda` steps do not open via the menu.

### UX-007 · Group related operational alerts
- **Files:** `domain/consola/signals.ts:118-138`, `domain/control/take.ts:148` (tasks per person sent, `applyAction`), `domain/logistica/tasks.ts`, `app/consola/semnale/page.tsx`.
- **Acceptance criteria:** tasks created by one control decision carry the decision id; the signals page shows one row per decision with „N sarcini, M întârziate”, expandable to each person with their own status and deadline; the counters show parent and child counts separately; a critical row is never hidden by a filter.
- **Size:** M (needs the parent id on tasks; old tasks without it stay single rows). **Status:** pending. **Pitch:** no.

### UX-008 · Implement entity-specific resolution links
- **Files:** `domain/consola/signals.ts` (`href` at l. 34, 50, 69, 100, 113, 132, 152, 170, 193), target pages `app/consola/juridic`, `logistica`, `anti-frauda`, `suport`, `lansare`, `recomandari`.
- **Acceptance criteria:** each signal links to the record (`/consola/juridic?regula=<id>`, `/consola/logistica?sarcina=<id>`, `/consola/suport?caz=<id>`, …) and the target page scrolls to and highlights it; an unknown id falls back to the list with a note. Existing URLs unchanged.
- **Size:** M (6 pages need a query param). **Status:** partly satisfied (clips and incidents already exact). **Pitch:** no.

### UX-009 · Create unified entity inspector
- **Files:** left sheet in `control-room.tsx:774-811`, `components/control/org-explorer.tsx`, `finance-panel.tsx`, `programme-panel.tsx` (StageProgramme), `dispatch-chips.tsx`, `domain/control/explorer.ts`.
- **Acceptance criteria:** one sheet with tabs „Pe scurt / Oameni / Resurse / Activitate”, only the tabs that apply to the entity kind (sector, stage, gate, bar, stand, post); the default tab shows at most 4 figures and the open issues; contracts and invoices live under „Resurse” and follow `finViewOf`; Escape and the breadcrumb go up one level as today; URL `?zona=&loc=` unchanged; keyboard tab order and `aria-selected` tested.
- **Size:** L. **Status:** pending. **Pitch: YES** (step 7 opens the incident report from the map; the sheet opens on clicks). After the demo.

### UX-010 · Refactor Event Control workspace
- **Files:** `components/control/control-room.tsx` (whole), `control.css`, `map-screen.ts`, `right-panel.ts`, `use-overlay-insets.ts`.
- **Acceptance criteria:** default view = header line (UX-004) + 4-5 KPIs + map + one right column showing only „Ce cere atenție” (issues, handoffs, forecasts that need a decision); the boards Sectoare/Porți/Stoc/Prognoză/Problemele zilei move behind one „Cifre” toggle or into the inspector; the time band starts folded with a one-line summary; collapsing a panel never hides an active evacuation, an urgent issue count or the Evacuează button; layout holds at 1280×720 and 1920×1080 (`e2e/29-repetitie` timing still passes).
- **Size:** L. **Status:** pending. **Pitch: YES.** After the demo.

### UX-012 · Clarify temporal state and playback
- **Files:** `components/control/time-cursor.tsx`, `use-cursor.ts`, `control-room.tsx:713-723` (banner), `components/control/programme-panel.tsx` (ClockPicker), `lib/i18n/dict/control.ts:81-86, 192-217`.
- **Acceptance criteria:** the screen states one of four combinations in words (Simulare·acum, Simulare·moment privit, Live·acum, Live·istoric) in the header line; „Lucrează de aici” reads „Continuă simularea de la HH:MM” and appears only in Simulare; Live·viitor is impossible and says so; the demo clock picker shows that it changes the time for every screen. Spec 30 updated with the new labels.
- **Size:** M. **Status:** partly satisfied (gates exist, words are unclear). **Pitch: YES** (spec 30, the presenter may scrub the timeline).

### UX-015 · Implement role-aware workspaces
- **What exists:** a `post` session gets its scoped control room and no menu (`console-shell.tsx:24-29`, `domain/control/scope.ts`); `/echipa` for the `echipa` role; `/eu` for a post on a phone; `/artist/[act]` for artists; `/bilet/[barcode]` for fans; department home `/consola/departament/[id]`; the owner can look as a post with `?ca=<post>` (`app/control/page.tsx:37-44`).
- **Acceptance criteria (reduced):** a department head lands on `/consola/departament/<own>` with a link to their control room; nothing else new. Server-side checks unchanged (`decideOperation`, `requireView`, resolvers).
- **Size:** S. **Status:** largely satisfied. **Pitch:** no.

### UX-016 · Standardize QM proposal lifecycle
- **Files:** `components/control/use-qm.ts`, `qm-bubble.tsx`, `lib/qm-server.ts`, `domain/qm/turn.ts`, `domain/qm/direct.ts`, `domain/qm/confirm.ts`. Tests: `tests/qm/*`, `e2e/23-qm.spec.ts`, `e2e/26-dosar-qm.spec.ts`.
- **Acceptance criteria:** each QM write shows one of: „Propun” (with Confirmi?), „Trimis”, „Confirmat de <post>” (from the dispatch answer), „Eșuat: <motiv>”, „Anulat”, „Expirat” (token past 2 min); the state comes from the domain result, never from the model text; a retry reuses the same pending token or asks again, never runs twice; the owner's direct orders show „Trimis” then the acknowledgment when the post answers.
- **Size:** M. **Status:** partly satisfied (confirm tokens, `did` list, journal). **Pitch: YES** (steps 5-7 are QM voice orders). After the demo.

### UX-017 · Create field-first mobile workspace
- **What exists:** `/eu` („Postul meu”): heartbeat, arrive, answer a dispatch, report an incident (`app/eu/page.tsx`, `components/eu/eu-app.tsx`, `twin/teren-resolvers.ts`), entry links per post with expiry. `e2e/16-telefon.spec.ts`.
- **Acceptance criteria:** at 390 px a post sees, without scrolling, its current request, its next task and the report button; an answer sent offline is queued once and sent once (no duplicate on reconnect); connectivity shown in words.
- **Size:** M (mostly the offline queue). **Status:** largely satisfied. **Pitch:** no.

### UX-019 · Freeze reporting snapshots
- **Files:** `lib/report-server.ts:36-41`, `components/bani/report-summary.tsx`, `app/consola/raport/page.tsx:57`, `domain/bani/report.ts`, `domain/bani/report-text.ts`.
- **Acceptance criteria:** the page sends the facts it rendered (or their hash and instant) with „Scrie cu Claude”; the server writes from those facts and refuses if they differ; the KPI tiles and the summary show the same numbers; the server fallback is in the page language; the fallback note says „Rezumatul automat nu a putut fi folosit; afișăm rezumatul local” without „cheia”.
- **Size:** S. **Status:** pending. **Pitch:** no.

### UX-020 · Validate WCAG 2.2 AA accessibility
- **What exists:** contrast test of every semantic pair (`tests/ui/tokens-contrast.test.ts`), focus handling in sheets (`components/ds/use-modal-focus.ts`), aria labels throughout the room.
- **Acceptance criteria:** axe (or Playwright accessibility snapshot) on `/control`, `/consola/semnale`, `/eu`, `/consola/raport` with zero serious/critical violations; keyboard-only walk of the room (map focus, issue actions, evacuation dialog) recorded in a spec; touch targets ≥ 24 px. No compliance claim without these.
- **Size:** M. **Status:** partly satisfied. **Pitch:** no.

### UX-021 · Validate degraded connectivity and data freshness
- **Files:** `components/control/use-control.ts` (`online`), `control-room.tsx:688`, `data-source.tsx` (`DataNotice`), `components/live/live-bar.tsx`.
- **Acceptance criteria:** when the poll fails twice the room shows a visible „Fără conexiune · ultimele date HH:MM:SS” (today only a screen-reader line), action buttons say they will not send; on reconnect a single refresh; an action that failed is not retried silently. Spec with the network cut in Playwright.
- **Size:** S. **Status:** partly satisfied (stale state exists for Live). **Pitch:** no (but helps on a venue Wi-Fi).

## P2

### UX-011 · Consolidate map controls and layers
- **Files:** `components/control/control-map.tsx:77-110, 277-296, 333-394`, `components/harta3d/legend.tsx`, `location-layer.tsx`.
- **Acceptance criteria:** frequent controls (zoom, overview, 2D/3D, full screen) always visible; tour, quality, heat, legend in one „Hartă” menu at every width; the heat layer shows its coverage („53% din cei din incintă, simulat”) inside the legend; no layer is invented beyond what the data has.
- **Size:** M. **Status:** partly satisfied (width-based „…”). **Pitch: YES** (map on the projector, tour button). After the demo.

### UX-013 · Standardize UX terminology and localization
- **Files:** `lib/i18n/dict/control.ts`, `ops.ts`, `registre.ts`, `pages.ts`, glossaries `lib/i18n/glossary-*.ts`, `lib/i18n/rule-name.ts`, `domain/consola/signals.ts:30`.
- **Acceptance criteria:** the audit's label table applied where the owner agrees (Cursorul de timp → Cronologie, Vizualizezi … → Moment privit · HH:MM, Înapoi la acum → Revino la prezent, Lucrează de aici → Continuă simularea de la HH:MM); legal keys go through `rule-name.ts` on the signals page; duplicated „Termen” removed; every changed key has its English pair; Romanian two-pass review; no em dash in UI copy; specs updated.
- **Size:** M. **Status:** pending. **Pitch: YES** (labels on the projector, labels in specs 29/30/34). After the demo.

### UX-014 · Consolidate shared design components
- **What exists:** `components/ds/*` (30 files: button, badge, card, kpi-tile, sheet, popover, segmented, table, toast, tooltip, skeleton, empty-state, confirm-dialog, …), `styles/tokens.css` (3-layer tokens, dark only).
- **Acceptance criteria:** only gaps found while doing UX-009/010 are added (StatusIndicator with label + icon, ConnectivityBanner); no parallel component set.
- **Size:** M at most. **Status:** largely satisfied. **Pitch:** no.

### UX-018 · Extend command palette to entities
- **Files:** `components/shell/shell-topbar.tsx`.
- **Acceptance criteria:** ⌘K also finds work points, posts and open issues the session may see (same scope predicate as the server), each opening its exact link.
- **Size:** M. **Status:** pending, low value for a demo app. **Depends on:** UX-008. **Pitch:** no.

### UX-022 · Conduct usability and regression testing
- **Status:** not applicable to an engineering agent (needs real users, SUS, timings). The regression part is continuous: `npx tsc --noEmit`, `npx eslint`, `npx vitest run`, `npm run e2e` after every task, md5 of `.data/store.json` unchanged.

---

## Items to drop or reduce (and why)

1. **UX-006 as an 8-domain navigation.** The proposal adds three headings to a 33-item menu whose problem is density, not taxonomy. Moving three items and adding descriptions answers NAV-01/02/03/07 at S size; a bigger tree adds clicks, which is the opposite of the owner's complaint.
2. **UX-015 role-aware workspaces (L).** The roles it lists (finance manager, content manager, zone manager…) are not in the RBAC (`domain/acces/roles.ts`: client, artist, organizator, echipa, post) and scoped post sessions already give each department its own room. Building new workspaces would be a second product.
3. **UX-017 field-first mobile (L).** `/eu` already is the field-first phone page; only the offline queue is missing.
4. **UX-014 design system (L).** Titanium Dark delivered it; reopening it risks the brand the owner approved.
5. **UX-002 full environment split.** Separate live and simulation stores is L and buys nothing for a demo running on one store; recording the source on records and cleaning the hard evening is enough.
6. **UX-018 entity search.** Nice, not needed for the owner's complaint.
7. **UX-022 usability study.** Not something code can deliver; keep the regression part.
8. **UX-004 as a new bar.** The room already has a header with every piece of context; the task should remove and order, not add a bar.

## Suggested order

Before 12 December, only if the presenter needs it: UX-001 fix 1 (stock instant), with `e2e/29` and `e2e/34`.
After the demo: UX-001 rest, UX-002 steps, UX-003 announcement guard, UX-005, UX-013 (labels, with specs), UX-008 → UX-007, UX-019, UX-021, then the big one UX-004 + UX-010 + UX-009 + UX-012 + UX-011 together (one redesign of the room), then UX-016, UX-020, UX-006 (reduced), UX-017 offline queue.
